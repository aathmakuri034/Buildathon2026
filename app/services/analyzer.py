"""The analysis seam.

``Analyzer`` is the interface the route depends on. ``StubAnalyzer`` is a
deterministic, keyword-driven implementation so the API and tests run end-to-end
without any AI provider. Developer 3's real LLM-backed analyzer implements the
same ``Analyzer`` protocol and is swapped in via the ``get_analyzer`` dependency
in ``app.routes.analyze`` — no endpoint changes required.
"""

from dataclasses import dataclass, field
from typing import Protocol, runtime_checkable


class AnalyzerError(Exception):
    """Raised when the analyzer fails to produce a result (e.g. upstream AI error)."""


@dataclass(frozen=True)
class AnalysisResult:
    """Provider-agnostic analysis output consumed by the route layer."""

    risk_score: int
    explanation: str
    detected_signals: list[str] = field(default_factory=list)


@runtime_checkable
class Analyzer(Protocol):
    """Analyzes an SMS message and returns a risk assessment."""

    async def analyze(self, message: str) -> AnalysisResult:
        """Return the risk assessment for ``message``.

        Raises:
            AnalyzerError: if the assessment cannot be produced.
        """
        ...


# Keyword -> (points, signal label). Ordered roughly by severity; the stub sums
# points (capped at 100) so demo inputs produce believable, stable scores.
_SIGNAL_RULES: tuple[tuple[tuple[str, ...], int, str], ...] = (
    (("bank", "account", "paypal", "irs"), 30, "Bank Impersonation"),
    (("urgent", "immediately", "now", "locked", "suspended", "24 hours"), 25,
     "Urgency Language"),
    (("verify", "password", "login", "ssn", "pin", "confirm your"), 25,
     "Credential Harvesting"),
    (("http://", "https://", "bit.ly", ".xyz", "click here"), 20,
     "Suspicious Domain"),
    (("won", "prize", "winner", "gift card", "free"), 20, "Financial Scam"),
)


class StubAnalyzer:
    """Deterministic stand-in analyzer used until the real LLM analyzer lands."""

    async def analyze(self, message: str) -> AnalysisResult:
        message = message.lower()
        score = 0
        signals: list[str] = []
        for keywords, points, label in _SIGNAL_RULES:
            if any(keyword in message for keyword in keywords):
                score += points
                signals.append(label)

        score = min(score, 100)
        if signals:
            explanation = (
                "Detected "
                + ", ".join(signals)
                + ". Treat links and requests for personal information with caution."
            )
        else:
            explanation = "No known scam signals detected in this message."

        return AnalysisResult(
            risk_score=score,
            explanation=explanation,
            detected_signals=signals,
        )
