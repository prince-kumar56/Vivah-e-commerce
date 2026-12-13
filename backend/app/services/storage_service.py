import uuid
from pathlib import Path

from fastapi import UploadFile

from app.core.config import get_settings
from app.core.exceptions import AppError

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def _is_valid_image_magic_bytes(data: bytes) -> bool:
    if data.startswith(b"\xff\xd8\xff"):
        return True  # JPEG
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return True  # PNG
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return True  # WEBP
    return False


async def save_validated_product_image(file: UploadFile) -> str:
    """Validate image extension, MIME signature, and size, then store safely."""
    settings = get_settings()
    filename = file.filename or "upload.jpg"
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise AppError("Unsupported image format. Allowed: JPG, PNG, WEBP.")

    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if not content or len(content) > max_bytes:
        raise AppError(
            f"Image file must be non-empty and under {settings.MAX_UPLOAD_SIZE_MB} MB."
        )

    if not _is_valid_image_magic_bytes(content):
        raise AppError("Invalid image file signature detected.")

    if (
        settings.STORAGE_PROVIDER == "cloudinary"
        and settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
        and settings.CLOUDINARY_API_SECRET
    ):
        import cloudinary
        import cloudinary.uploader

        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET,
            secure=True,
        )
        result = cloudinary.uploader.upload(
            content,
            folder="vivaah-couture/products",
            resource_type="image",
        )
        return str(result["secure_url"])

    upload_root = Path(settings.UPLOAD_DIR)
    upload_root.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    dest = upload_root / safe_name
    dest.write_bytes(content)
    return f"{settings.BACKEND_URL}/uploads/{safe_name}"
