/**
 * Tiny wrapper around fetch() for talking to the BreachLens API.
 *
 * - In development the base URL is "" and Vite's proxy forwards /api to FastAPI.
 * - In production set VITE_API_URL (e.g. https://breachlens-api.onrender.com).
 * - If the user is logged in, the JWT is sent in the Authorization header.
 */
import { getToken } from "../utils/auth.jsx";

const BASE_URL = import.meta.env.VITE_API_URL || "";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = "GET", body, isForm = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }

  if (!response.ok) {
    // FastAPI puts error text in "detail" (a string, or a list for validation errors)
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data.detail === "string") message = data.detail;
      else if (Array.isArray(data.detail)) message = data.detail.map((d) => d.msg).join(", ");
      else if (data.error) message = data.error;
    } catch {
      /* response had no JSON body */
    }
    if (response.status === 429) message = "Too many requests - please wait a minute and try again.";
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return null;

  const type = response.headers.get("content-type") || "";
  return type.includes("application/json") ? response.json() : response.blob();
}

// One function per endpoint keeps the components readable
export const api = {
  analyze: (payload) => request("/api/analyze", { method: "POST", body: payload }),
  generate: (interests) => request("/api/generate", { method: "POST", body: { interests } }),
  register: (email, password) =>
    request("/api/auth/register", { method: "POST", body: { email, password } }),
  login: (email, password) => request("/api/auth/login", { method: "POST", body: { email, password } }),
  me: () => request("/api/auth/me"),
  history: () => request("/api/history"),
  clearHistory: () => request("/api/history", { method: "DELETE" }),
  modelMetrics: () => request("/api/model/metrics"),
  listAudits: () => request("/api/audit"),
  getAudit: (id) => request(`/api/audit/${id}`),
  uploadAudit: (file, checkBreaches) => {
    const form = new FormData();
    form.append("file", file);
    form.append("check_breaches", checkBreaches ? "true" : "false");
    return request("/api/audit/upload", { method: "POST", body: form, isForm: true });
  },
  downloadReport: (id, kind) => request(`/api/audit/${id}/report.${kind}`),
};
