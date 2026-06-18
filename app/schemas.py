"""Pydantic request/response models and the public Action enum."""

from enum import Enum

from pydantic import BaseModel, Field

from app.config import get_settings


class Action(str, Enum):
    """Recommended action for a message, derived from its risk score."""

    SAFE = "safe"
    FLAG = "flag"
    DELETE = "delete"
    QUARANTINE = "quarantine"


class AnalyzeRequest(BaseModel):
    """Incoming request: a single SMS message to analyze."""

    message: str = Field(
        ...,
        min_length=1,
        max_length=get_settings().max_message_length,
        description="The raw SMS message body to analyze.",
        examples=["Your bank account is locked. Verify now: http://secure-bank.xyz"],
    )


class AnalysisData(BaseModel):
    """The analysis result returned to clients."""

    risk_score: int = Field(..., ge=0, le=100, description="Risk score from 0–100.")
    action: Action = Field(..., description="Recommended protective action.")
    detected_signals: list[str] = Field(
        default_factory=list,
        description="Human-readable scam techniques detected in the message.",
    )
    explanation: str = Field(
        ...,
        description="Plain-language explanation of why the message scored as it did.",
    )


class AnalyzeResponse(BaseModel):
    """Success envelope for the analyze endpoint."""

    data: AnalysisData


class ErrorDetail(BaseModel):
    """Machine-readable error code plus a human-readable message."""

    code: str
    message: str


class ErrorResponse(BaseModel):
    """Standard error envelope."""

    error: ErrorDetail
