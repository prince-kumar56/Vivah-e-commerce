import hashlib
import hmac
import logging
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import AppError, ForbiddenError, NotFoundError
from app.models import Notification, Order, Payment, User
from app.schemas.order import (
    RazorpayCreateOrderResponse,
    RazorpayVerifyRequest,
)
from app.services.order_service import OrderService, serialize_order

logger = logging.getLogger(__name__)


class PaymentService:
    """Handles Razorpay order creation and cryptographic HMAC-SHA256 verification."""

    @staticmethod
    def _is_placeholder_key(key_id: str, key_secret: str) -> bool:
        return (
            not key_id
            or not key_secret
            or "replace_with" in key_id
            or "replace_with" in key_secret
        )

    @classmethod
    def create_razorpay_order(
        cls, db: Session, user: User, order_id: int
    ) -> RazorpayCreateOrderResponse:
        settings = get_settings()
        order = db.scalar(select(Order).where(Order.id == order_id))
        if not order:
            raise NotFoundError("Order not found")
        if order.user_id != user.id:
            raise ForbiddenError("You do not have access to this order")
        if order.payment_status == "paid":
            raise AppError("This order has already been paid.")

        amount_paise = int(round(float(order.total_amount) * 100))
        is_test_mode = True

        if not cls._is_placeholder_key(
            settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET
        ):
            try:
                import razorpay

                client = razorpay.Client(
                    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
                )
                rzp_order = client.order.create(
                    {
                        "amount": amount_paise,
                        "currency": "INR",
                        "receipt": order.order_number,
                        "notes": {"order_number": order.order_number},
                    }
                )
                rzp_order_id = str(rzp_order["id"])
                gateway_payload = dict(rzp_order)
                is_test_mode = settings.RAZORPAY_KEY_ID.startswith("rzp_test_")
            except Exception as exc:
                logger.warning("Razorpay API call failed, falling back to test order: %s", exc)
                rzp_order_id = f"order_test_{uuid.uuid4().hex[:14]}"
                gateway_payload = {"mode": "test_fallback", "receipt": order.order_number}
        else:
            rzp_order_id = f"order_test_{uuid.uuid4().hex[:14]}"
            gateway_payload = {"mode": "local_test", "receipt": order.order_number}

        payment = Payment(
            order_id=order.id,
            gateway="razorpay",
            razorpay_order_id=rzp_order_id,
            amount=order.total_amount,
            currency="INR",
            status="created",
            gateway_payload=gateway_payload,
        )
        db.add(payment)
        db.commit()

        return RazorpayCreateOrderResponse(
            order_id=order.id,
            order_number=order.order_number,
            razorpay_order_id=rzp_order_id,
            razorpay_key_id=settings.RAZORPAY_KEY_ID,
            amount_paise=amount_paise,
            currency="INR",
            is_test_mode=is_test_mode,
        )

    @classmethod
    def verify_razorpay_payment(
        cls, db: Session, user: User, payload: RazorpayVerifyRequest
    ):
        settings = get_settings()
        order = db.scalar(
            OrderService._load_order_query().where(Order.id == payload.order_id)
        )
        if not order:
            raise NotFoundError("Order not found")
        if order.user_id != user.id:
            raise ForbiddenError("You do not have access to this order")

        payment = db.scalar(
            select(Payment).where(
                Payment.order_id == order.id,
                Payment.razorpay_order_id == payload.razorpay_order_id,
            )
        )
        if not payment:
            raise NotFoundError("Payment session not found")

        message = f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}".encode("utf-8")
        expected_signature = hmac.new(
            settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
            message,
            hashlib.sha256,
        ).hexdigest()

        if not hmac.compare_digest(expected_signature, payload.razorpay_signature):
            payment.status = "failed"
            order.payment_status = "failed"
            db.commit()
            raise AppError("Payment signature verification failed.")

        payment.razorpay_payment_id = payload.razorpay_payment_id
        payment.razorpay_signature = payload.razorpay_signature
        payment.status = "verified"

        order.payment_status = "paid"
        if order.status == "pending":
            order.status = "confirmed"

        db.add(
            Notification(
                user_id=user.id,
                channel="in_app",
                title=f"Payment Verified — {order.order_number}",
                message=f"Payment of ₹{order.total_amount:,.0f} confirmed. Our ateliers have begun preparing your ensemble.",
            )
        )
        db.commit()

        refreshed = db.scalar(
            OrderService._load_order_query().where(Order.id == order.id)
        )
        assert refreshed is not None
        return serialize_order(refreshed)
