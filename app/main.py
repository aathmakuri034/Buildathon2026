"""FastAPI application entry point for the SentinelSMS backend."""

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.routes import analyze

# Maps HTTP status codes raised via HTTPException to stable error codes returned
# in the error envelope. Unmapped statuses fall back to "error".
_ERROR_CODES: dict[int, str] = {
    status.HTTP_404_NOT_FOUND: "not_found",
    status.HTTP_502_BAD_GATEWAY: "analysis_failed",
}

app = FastAPI(
    title="SentinelSMS API",
    version=__version__,
    description="AI-powered SMS scam detection.",
)

# Permissive CORS for the hackathon SwiftUI client. Tighten before any real use.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze.router)


@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException) -> JSONResponse:
    """Render HTTPExceptions using the standard error envelope."""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": _ERROR_CODES.get(exc.status_code, "error"),
                "message": exc.detail,
            }
        },
    )


@app.get("/health", tags=["health"], summary="Liveness check")
async def health() -> dict[str, str]:
    """Return service liveness for client connectivity checks."""
    return {"status": "ok"}
