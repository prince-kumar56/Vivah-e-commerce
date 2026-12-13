from fastapi.testclient import TestClient


def test_register_login_me_and_logout(client: TestClient) -> None:
    email = "priya.bridal@example.com"
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Priya Kapoor",
            "email": email,
            "phone": "+919800001122",
            "password": "StrongPassword#123",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["user"]["email"] == email
    assert "vc_access_token" in reg.cookies

    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["full_name"] == "Priya Kapoor"
    assert me.json()["role"] == "customer"

    out = client.post("/api/v1/auth/logout")
    assert out.status_code == 200

    login_bad = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "WrongPassword"},
    )
    assert login_bad.status_code == 401

    login_ok = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "StrongPassword#123"},
    )
    assert login_ok.status_code == 200
    assert login_ok.json()["user"]["email"] == email


def test_forgot_and_reset_password(client: TestClient) -> None:
    forgot = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "ananya@vivaahcouture.in"},
    )
    assert forgot.status_code == 200
    token = forgot.json()["reset_token"]
    assert token

    reset = client.post(
        "/api/v1/auth/reset-password",
        json={"token": token, "new_password": "UpdatedBride#2026"},
    )
    assert reset.status_code == 200

    relogin = client.post(
        "/api/v1/auth/login",
        json={"email": "ananya@vivaahcouture.in", "password": "UpdatedBride#2026"},
    )
    assert relogin.status_code == 200
