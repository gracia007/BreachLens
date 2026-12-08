"""
Company Audit endpoints - ADMIN ONLY (enforced by the require_admin dependency).
"""
import secrets

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import require_admin
from app.core.limiter import limiter
from app.models.audit import AuditReport
from app.models.user import User
from app.schemas.audit import AuditListItem, AuditResult
from app.services.audit import (MAX_FILE_BYTES, AuditError, parse_csv, report_csv, report_pdf,
                                run_audit)

router = APIRouter(prefix="/api/audit", tags=["audit"])


def _get_report(audit_id: str, db: Session) -> AuditReport:
    report = db.get(AuditReport, audit_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Audit not found")
    return report


@router.post("/upload", response_model=AuditResult)
@limiter.limit("10/minute")
async def upload_audit(
    request: Request,
    file: UploadFile = File(...),
    check_breaches: bool = Form(True),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    content = await file.read(MAX_FILE_BYTES + 1)
    try:
        rows, invalid = parse_csv(content)
    except AuditError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    # run_audit makes blocking network calls (HIBP). Running it in a worker thread
    # keeps this async server free to answer other users meanwhile.
    use_hibp = check_breaches and get_settings().hibp_enabled
    result = await run_in_threadpool(run_audit, rows, invalid, use_hibp)
    report = AuditReport(
        id=secrets.token_urlsafe(16),
        created_by=admin.id,
        filename=(file.filename or "upload.csv")[:255],
        summary=result["summary"],
        rows=result["rows"],  # employee IDs + flags only, NOT the hashes
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get("", response_model=list[AuditListItem])
def list_audits(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return db.query(AuditReport).order_by(AuditReport.created_at.desc()).limit(50).all()


@router.get("/{audit_id}", response_model=AuditResult)
def get_audit(audit_id: str, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return _get_report(audit_id, db)


@router.get("/{audit_id}/report.csv")
def download_csv(audit_id: str, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    report = _get_report(audit_id, db)
    return Response(
        content=report_csv(report.rows),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="breachlens-audit-{audit_id}.csv"'},
    )


@router.get("/{audit_id}/report.pdf")
def download_pdf(audit_id: str, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    report = _get_report(audit_id, db)
    return Response(
        content=report_pdf(report.filename, report.summary, report.rows),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="breachlens-audit-{audit_id}.pdf"'},
    )
