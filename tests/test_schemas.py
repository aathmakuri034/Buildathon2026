"""Schema validation and StubAnalyzer behavior tests."""

import pytest
from pydantic import ValidationError

from app.config import get_settings
from app.schemas import Action, AnalyzeRequest
from app.services.analyzer import StubAnalyzer


def test_action_enum_values() -> None:
    assert {a.value for a in Action} == {"safe", "flag", "delete", "quarantine"}


def test_request_accepts_valid_message() -> None:
    req = AnalyzeRequest(message="hello")
    assert req.message == "hello"


def test_request_rejects_empty_message() -> None:
    with pytest.raises(ValidationError):
        AnalyzeRequest(message="")


def test_request_rejects_oversized_message() -> None:
    too_long = "a" * (get_settings().max_message_length + 1)
    with pytest.raises(ValidationError):
        AnalyzeRequest(message=too_long)


def test_stub_analyzer_detects_scam() -> None:
    import asyncio

    result = asyncio.run(
        StubAnalyzer().analyze("Your bank account is locked, verify now http://x.xyz")
    )
    assert result.risk_score > 0
    assert "Bank Impersonation" in result.detected_signals


def test_stub_analyzer_clean_message() -> None:
    import asyncio

    result = asyncio.run(StubAnalyzer().analyze("hey, see you at lunch tomorrow"))
    assert result.risk_score == 0
    assert result.detected_signals == []
    assert "No known scam signals" in result.explanation
