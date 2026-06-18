"""Pure risk-score -> action mapping.

This policy is owned by the backend (response formatting) so the action a client
takes stays under our control even if the upstream scoring model changes. The
thresholds come from demo-backend-plan.md.
"""

from app.schemas import Action


def map_action(score: int) -> Action:
    """Map a 0–100 risk score to a recommended action.

    Thresholds (inclusive):
        0–25   -> SAFE
        26–50  -> FLAG
        51–75  -> DELETE
        76–100 -> QUARANTINE

    Raises:
        ValueError: if ``score`` is outside the 0–100 range.
    """
    if not 0 <= score <= 100:
        raise ValueError(f"risk score must be between 0 and 100, got {score}")

    if score <= 25:
        return Action.SAFE
    if score <= 50:
        return Action.FLAG
    if score <= 75:
        return Action.DELETE
    return Action.QUARANTINE
