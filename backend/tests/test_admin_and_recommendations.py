from fastapi.testclient import TestClient


def test_admin_rbac_and_analytics(client: TestClient) -> None:
    # Unauthenticated blocked
    unauth = client.get("/api/v1/admin/analytics")
    assert unauth.status_code == 401

    # Customer blocked
    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Regular Shopper",
            "email": "shopper.rbac@example.com",
            "password": "ShopperPassword#1",
        },
    )
    forbidden = client.get("/api/v1/admin/analytics")
    assert forbidden.status_code == 403

    # Admin permitted
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@vivaahcouture.in", "password": "VivaahAdmin#2026"},
    )
    assert admin_login.status_code == 200

    analytics = client.get("/api/v1/admin/analytics")
    assert analytics.status_code == 200
    payload = analytics.json()
    assert payload["total_products"] >= 13
    assert payload["low_stock_count"] >= 1

    customers = client.get("/api/v1/admin/customers")
    assert customers.status_code == 200
    first_cust_id = customers.json()[0]["id"]
    cust_orders = client.get(f"/api/v1/admin/customers/{first_cust_id}/orders")
    assert cust_orders.status_code == 200


def test_recommendations_endpoints(client: TestClient) -> None:
    trending = client.get("/api/v1/recommendations/trending?limit=4")
    assert trending.status_code == 200
    assert len(trending.json()) >= 1

    budget = client.get("/api/v1/recommendations/budget?max_budget=50000")
    assert budget.status_code == 200
    assert len(budget.json()) >= 1

    occasion = client.get("/api/v1/recommendations/occasion/Bridal")
    assert occasion.status_code == 200
    assert len(occasion.json()) >= 1
