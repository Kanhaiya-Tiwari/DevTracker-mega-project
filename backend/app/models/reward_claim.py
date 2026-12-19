from sqlalchemy import Column, ForeignKey, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
import uuid


class RewardClaim(Base):
    __tablename__ = "reward_claims"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    reward_id = Column(String(50), nullable=False)

    __table_args__ = (UniqueConstraint("user_id", "reward_id", name="uq_reward_claim_user"),)
