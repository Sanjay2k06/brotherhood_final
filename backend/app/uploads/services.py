import asyncio
import io
import os
import re
import uuid
import boto3
from botocore.config import Config as BotoConfig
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

SAFE_S3_KEY_RE = re.compile(r"^[0-9a-f-]{32,40}\.(jpg|jpeg|png|webp|gif)$", re.IGNORECASE)
EXT_TO_MIME = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
}


def _build_s3_client():
    return boto3.client(
        "s3",
        endpoint_url=settings.AWS_ENDPOINT_URL_S3,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.AWS_REGION or "ap-southeast-1",
        config=BotoConfig(s3={"addressing_style": "path"}),
    )


if settings.s3_enabled:
    logger.info("S3-compatible object storage service initialized successfully.")
elif not CLOUDINARY_ENABLED:
    logger.info("External media credentials missing. Defaulting to local storage upload service.")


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

        unique_name = f"{uuid.uuid4()}{ext}"

        if settings.s3_enabled:
            content_type = EXT_TO_MIME.get(ext, "application/octet-stream")
            try:
                def _put():
                    client = _build_s3_client()
                    client.put_object(
                        Bucket=settings.S3_BUCKET,
                        Key=unique_name,
                        Body=content,
                        ContentType=content_type,
                    )

                await asyncio.to_thread(_put)
                logger.info(f"Validated image '{safe_filename}' uploaded to S3 storage as '{unique_name}'.")
                base_url = (
                    os.environ.get("RENDER_EXTERNAL_URL")
                    or os.environ.get("BACKEND_PUBLIC_URL")
                    or "http://localhost:8000"
                ).rstrip("/")
                return f"{base_url}/api/media/s3/{unique_name}"
            except Exception as e:
                logger.error(f"S3 upload failed: {str(e)}. Falling back to local storage.")

        upload_dir = os.path.join(os.getcwd(), "uploads")
        os.makedirs(upload_dir, exist_ok=True)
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

    @staticmethod
    async def fetch_s3_object(object_key: str) -> tuple[bytes, str]:
        cleaned = (object_key or "").strip()
        if not SAFE_S3_KEY_RE.match(cleaned):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid media object key.",
            )
        if not settings.s3_enabled:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Object storage is not configured.",
            )
        ext = os.path.splitext(cleaned)[1].lower()
        fallback_mime = EXT_TO_MIME.get(ext, "application/octet-stream")

        def _get():
            client = _build_s3_client()
            resp = client.get_object(Bucket=settings.S3_BUCKET, Key=cleaned)
            body = resp["Body"].read()
            mime = resp.get("ContentType") or fallback_mime
            return body, mime

        try:
            return await asyncio.to_thread(_get)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Media object not found.",
            )
