from fastapi import APIRouter, Depends, File, UploadFile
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
