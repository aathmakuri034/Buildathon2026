"""Unit tests for the risk-score -> action mapping."""

import pytest

from app.schemas import Action
from app.services.risk import map_action


@pytest.mark.parametrize(
    "score,expected",
    [
        (0, Action.SAFE),
        (25, Action.SAFE),
        (26, Action.FLAG),
        (50, Action.FLAG),
        (51, Action.DELETE),
        (75, Action.DELETE),
        (76, Action.QUARANTINE),
        (100, Action.QUARANTINE),
    ],
    ids=[
        "min-safe",
        "safe-upper",
        "flag-lower",
        "flag-upper",
        "delete-lower",
        "delete-upper",
        "quarantine-lower",
        "max-quarantine",
    ],
)
def test_map_action_boundaries(score: int, expected: Action) -> None:
    assert map_action(score) == expected


@pytest.mark.parametrize("score", [-1, 101, 1000])
def test_map_action_rejects_out_of_range(score: int) -> None:
    with pytest.raises(ValueError, match="between 0 and 100"):
        map_action(score)
