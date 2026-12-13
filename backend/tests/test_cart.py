from fastapi.testclient import TestClient


def test_cart_with_custom_measurements_and_coupon(client: TestClient) -> None:
    prod = client.get("/api/v1/products/maharani-zardozi-crimson-bridal-lehenga").json()
    variant_id = prod["variants"][0]["id"]

    add = client.post(
        "/api/v1/cart/items",
        json={
            "variant_id": variant_id,
            "quantity": 1,
            "custom_measurement": {
                "profile_name": "Bride Pheras Fit",
                "unit": "inches",
                "bust": 34.5,
                "waist": 28.0,
                "hip": 38.0,
                "lehenga_length": 42.0,
                "blouse_notes": "Deep U back with latkans",
            },
        },
    )
    assert add.status_code == 200
    cart = add.json()
    assert cart["item_count"] == 1
    assert cart["items"][0]["custom_measurement"]["bust"] == "34.50"
    assert len(cart["items"][0]["available_variants"]) >= 1

    coupon = client.post("/api/v1/cart/coupon", json={"code": "VIVAAH10"})
    assert coupon.status_code == 200
    assert coupon.json()["coupon_code"] == "VIVAAH10"
    assert float(coupon.json()["discount_amount"]) > 0

    item_id = coupon.json()["items"][0]["id"]
    removed = client.delete(f"/api/v1/cart/items/{item_id}")
    assert removed.status_code == 200
    assert removed.json()["item_count"] == 0


def test_guest_cart_and_coupon_carryover_on_login(client: TestClient) -> None:
    prod = client.get("/api/v1/products/noor-ivory-champagne-pearl-lehenga").json()
    variant_id = prod["variants"][0]["id"]

    client.post("/api/v1/cart/items", json={"variant_id": variant_id, "quantity": 1})
    applied = client.post("/api/v1/cart/coupon", json={"code": "VIVAAH10"})
    assert applied.status_code == 200
    assert applied.json()["coupon_code"] == "VIVAAH10"

    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Meera Nair",
            "email": "meera.carryover@example.com",
            "password": "StrongPassword#99",
        },
    )
    user_cart = client.get("/api/v1/cart").json()
    assert user_cart["item_count"] == 1
    assert user_cart["coupon_code"] == "VIVAAH10"
    assert float(user_cart["discount_amount"]) > 0
