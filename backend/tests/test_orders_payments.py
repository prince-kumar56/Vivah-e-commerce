import hashlib
import hmac

from fastapi.testclient import TestClient

from app.core.config import get_settings


def test_checkout_and_razorpay_signature_verification(client: TestClient) -> None:
    # Sign in as customer
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "ananya@vivaahcouture.in", "password": "UpdatedBride#2026"},
    )
    if login.status_code != 200:
        login = client.post(
            "/api/v1/auth/login",
            json={"email": "ananya@vivaahcouture.in", "password": "VivaahBride#2026"},
        )
    assert login.status_code == 200

    prod = client.get("/api/v1/products/kesar-saffron-chanderi-sharara-set").json()
    variant_id = prod["variants"][0]["id"]
    client.post("/api/v1/cart/items", json={"variant_id": variant_id, "quantity": 1})

    order_res = client.post(
        "/api/v1/orders",
        json={
            "shipping_address": {
                "label": "Venue",
                "recipient_name": "Ananya Sharma",
                "phone": "+919811223344",
                "line1": "Taj Lake Palace Road",
                "city": "Udaipur",
                "state": "Rajasthan",
                "postal_code": "313001",
                "country": "India",
                "address_type": "both",
                "is_default": False,
            },
            "same_as_shipping": True,
        },
    )
    assert order_res.status_code == 201
    order = order_res.json()
    assert order["payment_status"] == "pending"

    rzp = client.post("/api/v1/payments/razorpay/order", json={"order_id": order["id"]})
    assert rzp.status_code == 200
    rzp_order_id = rzp.json()["razorpay_order_id"]

    # Reject forged signature
    bad_verify = client.post(
        "/api/v1/payments/razorpay/verify",
        json={
            "order_id": order["id"],
            "razorpay_order_id": rzp_order_id,
            "razorpay_payment_id": "pay_fake_001",
            "razorpay_signature": "forged_signature",
        },
    )
    assert bad_verify.status_code == 400

    # Accept genuine HMAC-SHA256 signature
    settings = get_settings()
    pay_id = "pay_valid_999"
    sig = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{rzp_order_id}|{pay_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    good_verify = client.post(
        "/api/v1/payments/razorpay/verify",
        json={
            "order_id": order["id"],
            "razorpay_order_id": rzp_order_id,
            "razorpay_payment_id": pay_id,
            "razorpay_signature": sig,
        },
    )
    assert good_verify.status_code == 200
    assert good_verify.json()["payment_status"] == "paid"
    assert good_verify.json()["status"] == "confirmed"
