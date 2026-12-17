from fastapi import APIRouter, Depends, File, Response, UploadFile
from app.core.dependencies import require_editor_or_above
from app.core.rate_limit import rate_limit
from app.uploads.services import UploadService

router = APIRouter()


@router.post(
    "/upload/",
    dependencies=[Depends(rate_limit("media_upload", limit=20, window_seconds=60))],
)
async def upload_media(
    file: UploadFile = File(...),
    current_user=Depends(require_editor_or_above),
):
    url = await UploadService.upload_file(file)
    return {"url": url}


@router.get("/s3/{object_key}")
async def get_s3_media(object_key: str):
    data, media_type = await UploadService.fetch_s3_object(object_key)
    return Response(
        content=data,
        media_type=media_type,
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )
