import io
import os
import uuid
from fastapi import HTTPException, UploadFile, status
import cloudinary
import cloudinary.uploader
from app.core.config import settings
from app.core.logging import logger

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
}


def _has_valid_image_magic_bytes(data: bytes, ext: str) -> bool:
    if len(data) < 12:
        return False
    if ext in {".jpg", ".jpeg"}:
        return data.startswith(b"\xff\xd8\xff")
    if ext == ".png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if ext == ".gif":
        return data.startswith((b"GIF87a", b"GIF89a"))
    if ext == ".webp":
        return data.startswith(b"RIFF") and data[8:12] == b"WEBP"
    return False


if settings.CLOUDINARY_CLOUD_NAME and settings.CLOUDINARY_API_KEY and settings.CLOUDINARY_API_SECRET:
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )
    CLOUDINARY_ENABLED = True
    logger.info("Cloudinary storage service initialized successfully.")
else:
    CLOUDINARY_ENABLED = False
    logger.info("Cloudinary credentials missing. Defaulting to local storage upload service.")


class UploadService:
    @staticmethod
    async def upload_file(file: UploadFile) -> str:
        safe_filename = os.path.basename((file.filename or "").strip())
        if not safe_filename:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file must have a valid filename.",
            )

        ext = os.path.splitext(safe_filename)[1].lower()
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported file type. Only JPG, PNG, WEBP, and GIF images are permitted.",
            )

        if file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid content type. Only raster image MIME types are permitted.",
            )

        max_bytes = settings.MAX_UPLOAD_SIZE_BYTES
        content = await file.read(max_bytes + 1)
        if not content:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )
        if len(content) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail=f"File exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB.",
            )

        if not _has_valid_image_magic_bytes(content, ext):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File contents do not match a valid JPG, PNG, WEBP, or GIF image.",
            )

        if CLOUDINARY_ENABLED:
            try:
                result = cloudinary.uploader.upload(
                    io.BytesIO(content),
                    folder="school_cms",
                    resource_type="image",
                    allowed_formats=["jpg", "jpeg", "png", "webp", "gif"],
                )
                logger.info(f"Validated image '{safe_filename}' uploaded to Cloudinary.")
                return result.get("secure_url")
            except Exception as e:
                logger.error(f"Cloudinary upload failed: {str(e)}. Falling back to local storage.")

        upload_dir = os.path.join(os.getcwd(), "uploads")
        os.makedirs(upload_dir, exist_ok=True)

        unique_name = f"{uuid.uuid4()}{ext}"
        dest_path = os.path.join(upload_dir, unique_name)

        try:
            with open(dest_path, "wb") as buffer:
                buffer.write(content)

            logger.info(f"Validated image '{safe_filename}' saved locally as '{unique_name}'.")
            base_url = (
                os.environ.get("RENDER_EXTERNAL_URL")
                or os.environ.get("BACKEND_PUBLIC_URL")
                or "http://localhost:8000"
            ).rstrip("/")
            return f"{base_url}/uploads/{unique_name}"
        except Exception as err:
            logger.error(f"Failed to save upload locally: {str(err)}")
            raise err
