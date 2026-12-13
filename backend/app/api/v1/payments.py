import hashlib
import hmac
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.exceptions import AppError
from app.middleware.auth import get_current_user
from app.models import User
from app.schemas.order import (
    OrderResponse,
    RazorpayCreateOrderRequest,
    RazorpayCreateOrderResponse,
    RazorpayVerifyRequest,
)
from app.services.payment_service import PaymentService

router = APIRouter(prefix="/payments", tags=["Payments"])


class TestPaymentSimulateRequest(BaseModel):
    order_id: int
    razorpay_order_id: str


@router.post(
    "/razorpay/order",
    response_model=RazorpayCreateOrderResponse,
    summary="Initialize Razorpay payment order",
)
def create_razorpay_order(
    payload: RazorpayCreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RazorpayCreateOrderResponse:
    return PaymentService.create_razorpay_order(db, current_user, payload.order_id)


@router.post(
    "/razorpay/verify",
    response_model=OrderResponse,
    summary="Verify Razorpay payment signature on backend",
)
def verify_razorpay_payment(
    payload: RazorpayVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    return PaymentService.verify_razorpay_payment(db, current_user, payload)


@router.post(
    "/razorpay/simulate-test",
    response_model=OrderResponse,
    summary="Complete local test-mode payment when placeholder Razorpay keys are active",
)
def simulate_test_payment(
    payload: TestPaymentSimulateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderResponse:
    settings = get_settings()
    if settings.APP_ENV == "production" or not PaymentService._is_placeholder_key(
        settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET
    ):
        raise AppError("Test simulation is disabled when live/real gateway keys are configured.")

    test_payment_id = f"pay_test_{uuid.uuid4().hex[:14]}"
    message = f"{payload.razorpay_order_id}|{test_payment_id}".encode("utf-8")
    sig = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"), message, hashlib.sha256
    ).hexdigest()

    return PaymentService.verify_razorpay_payment(
        db,
        current_user,
        RazorpayVerifyRequest(
            order_id=payload.order_id,
            razorpay_order_id=payload.razorpay_order_id,
            razorpay_payment_id=test_payment_id,
            razorpay_signature=sig,
        ),
    )
