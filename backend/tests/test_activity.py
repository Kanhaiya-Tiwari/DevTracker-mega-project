import json
from types import SimpleNamespace

from app.routers.analytics import FeatureView
from app.services.activity import log_user_activity
from pydantic import ValidationError
import pytest


def test_activity_log_contains_only_allowlisted_metadata(caplog):
    user = SimpleNamespace(id="user-123", email="learner@example.com")
    caplog.set_level("INFO", logger="app.services.activity")

    log_user_activity(
        "skill_created",
        user=user,
        feature="skills",
        skill_name="Python",
        password="must-not-be-recorded",
        notes="private notes",
    )

    message = next(record.message for record in caplog.records if "user_activity " in record.message)
    record = json.loads(message.split("user_activity ", 1)[1])
    assert record == {
        "event": "skill_created",
        "user_id": "user-123",
        "email": "learner@example.com",
        "feature": "skills",
        "skill_name": "Python",
    }


def test_feature_view_rejects_unrecognized_feature():
    with pytest.raises(ValidationError):
        FeatureView(feature="private_data")
