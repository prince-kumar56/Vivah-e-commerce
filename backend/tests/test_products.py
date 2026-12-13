from fastapi.testclient import TestClient


def test_list_all_12_categories(client: TestClient) -> None:
    res = client.get("/api/v1/categories")
    assert res.status_code == 200
    cats = res.json()
    assert len(cats) == 12
    slugs = {c["slug"] for c in cats}
    assert "bridal-lehengas" in slugs
    assert "wedding-jewellery" in slugs


def test_product_search_filters_and_detail(client: TestClient) -> None:
    res = client.get("/api/v1/products?category=bridal-lehengas&sort=price_desc")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 2
    slug = data["items"][0]["slug"]

    detail = client.get(f"/api/v1/products/{slug}")
    assert detail.status_code == 200
    body = detail.json()
    assert body["slug"] == slug
    assert len(body["variants"]) >= 1
    assert len(body["images"]) >= 1

    filtered = client.get(
        "/api/v1/products?occasion=Haldi&availability=in_stock&price_max=40000"
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] >= 1
