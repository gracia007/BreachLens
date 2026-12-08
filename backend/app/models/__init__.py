# Importing the models here registers their tables with SQLAlchemy's Base.metadata
from app.models.audit import AuditReport  # noqa: F401
from app.models.history import AnalysisHistory  # noqa: F401
from app.models.user import User  # noqa: F401
