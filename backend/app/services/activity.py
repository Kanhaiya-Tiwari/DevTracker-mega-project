import json
import logging
from typing import Any


logger = logging.getLogger(__name__)

_ALLOWED_FIELDS = {
    "action",
    "endpoint",
    "feature",
    "hours",
    "method",
    "outcome",
    "skill_id",
    "skill_name",
    "status_code",
}


def log_user_activity(
    event: str,
    *,
    user: Any = None,
    email: str | None = None,
    **details: Any,
) -> None:
    record: dict[str, Any] = {"event": event}
    if user is not None:
        record["user_id"] = str(user.id)
        record["email"] = user.email
    elif email:
        record["email"] = email

    for key, value in details.items():
        if key not in _ALLOWED_FIELDS or value is None:
            continue
        if isinstance(value, str):
            record[key] = value[:200]
        elif isinstance(value, (int, float)):
            record[key] = value

    logger.info("user_activity %s", json.dumps(record, separators=(",", ":")))
