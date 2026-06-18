"""Endpoint tests for POST /api/v1/analyze and GET /health."""

import pytest

from app.services.analyzer import AnalysisResult
from tests.conftest import FailingAnalyzer, FixedAnalyzer

ENDPOINT = "/api/v1/analyze"


def test_health(client) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_analyze_success_shape(client, override_analyzer) -> None:
    override_analyzer(
        FixedAnalyzer(
            AnalysisResult(
                risk_score=91,
                explanation="Looks like phishing.",
                detected_signals=["Bank Impersonation", "Urgency Language"],
            )
        )
    )

    response = client.post(ENDPOINT, json={"message": "verify your bank now"})

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["risk_score"] == 91
    assert data["action"] == "quarantine"
    assert data["detected_signals"] == ["Bank Impersonation", "Urgency Language"]
    assert data["explanation"] == "Looks like phishing."


@pytest.mark.parametrize(
    "score,expected_action",
    [(10, "safe"), (40, "flag"), (60, "delete"), (90, "quarantine")],
)
def test_analyze_action_reflects_score(
    client, override_analyzer, score, expected_action
) -> None:
    override_analyzer(
        FixedAnalyzer(AnalysisResult(risk_score=score, explanation="x"))
    )

    response = client.post(ENDPOINT, json={"message": "hi"})

    assert response.status_code == 200
    assert response.json()["data"]["action"] == expected_action


def test_analyze_uses_default_stub_analyzer(client) -> None:
    """Without an override, the wired StubAnalyzer flags an obvious scam."""
    response = client.post(
        ENDPOINT,
        json={"message": "URGENT: your bank account is locked, verify now http://x.xyz"},
    )

    assert response.status_code == 200
    data = response.json()["data"]
    assert data["risk_score"] > 50
    assert data["detected_signals"]


@pytest.mark.parametrize(
    "body",
    [{}, {"message": ""}, {"wrong": "field"}],
    ids=["missing", "empty", "wrong-field"],
)
def test_analyze_validation_error(client, body) -> None:
    response = client.post(ENDPOINT, json=body)
    assert response.status_code == 422


def test_analyze_upstream_failure_returns_502(client, override_analyzer) -> None:
    override_analyzer(FailingAnalyzer())

    response = client.post(ENDPOINT, json={"message": "anything"})

    assert response.status_code == 502
    error = response.json()["error"]
    assert error["code"] == "analysis_failed"
    assert "boom" not in error["message"].lower()  # no internal details leaked
