from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin

if TYPE_CHECKING:
    from app.models.user import User


class CustomMeasurement(Base, TimestampMixin):
    __tablename__ = "custom_measurements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    profile_name: Mapped[str] = mapped_column(
        String(120), default="Bridal Custom Fit", nullable=False
    )
    unit: Mapped[str] = mapped_column(String(10), default="inches", nullable=False)
    bust: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    waist: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    hip: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    shoulder: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    lehenga_length: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    sleeve_length: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    blouse_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    user: Mapped[Optional["User"]] = relationship(
        "User", back_populates="custom_measurements"
    )
