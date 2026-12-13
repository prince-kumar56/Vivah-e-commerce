from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.catalog import CategoryResponse
from app.services.catalog_service import CatalogService

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryResponse], summary="List all 12 active categories")
def list_categories(db: Session = Depends(get_db)) -> list[CategoryResponse]:
    return CatalogService.list_categories(db)


@router.get("/{slug}", response_model=CategoryResponse, summary="Get category by slug")
def get_category(slug: str, db: Session = Depends(get_db)) -> CategoryResponse:
    return CatalogService.get_category_by_slug(db, slug)
