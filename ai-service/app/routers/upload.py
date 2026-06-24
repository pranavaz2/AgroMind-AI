import io

import cloudinary
import cloudinary.uploader
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.core.config import get_settings
from app.core.security import get_current_user
from app.db.models import User

router = APIRouter(prefix="/upload", tags=["Upload"])
settings = get_settings()


def _configure_cloudinary():
    cloudinary.config(
        cloud_name=settings.cloudinary_cloud_name,
        api_key=settings.cloudinary_api_key,
        api_secret=settings.cloudinary_api_secret,
    )


def _ok(message: str, data=None):
    return {"success": True, "message": message, "data": data}


def _check_config():
    if not settings.cloudinary_cloud_name or not settings.cloudinary_api_key or not settings.cloudinary_api_secret:
        raise HTTPException(503, "Cloudinary is not configured on the server.")


def _upload_buffer(buf: bytes, folder: str, user_id: str) -> dict:
    _configure_cloudinary()
    _check_config()

    result = cloudinary.uploader.upload(
        buf,
        folder=f"agromind/{folder}",
        resource_type="image",
        overwrite=True,
        invalidate=True,
        transformation=[{"quality": "auto", "fetch_format": "auto"}],
        tags=["agromind", folder, f"user:{user_id}"],
        context={"uploaded_by": user_id, "app": "agromind-ai"},
    )
    return {
        "url": result["secure_url"],
        "publicId": result["public_id"],
        "width": result.get("width"),
        "height": result.get("height"),
        "format": result.get("format"),
        "bytes": result.get("bytes"),
    }


@router.post("/single", status_code=201)
async def upload_single(
    image: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    data = await image.read()
    if not data:
        raise HTTPException(400, "No file data provided.")

    result = _upload_buffer(data, "general", str(current_user.id))
    return _ok("Image uploaded successfully.", result)


@router.post("/multiple", status_code=201)
async def upload_multiple(
    images: list[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
):
    if not images:
        raise HTTPException(400, "No files provided.")

    results = []
    for img in images[:5]:
        data = await img.read()
        if data:
            results.append(_upload_buffer(data, "general", str(current_user.id)))

    return _ok("Images uploaded successfully.", {"images": results})


@router.delete("/{public_id:path}")
def delete_image(
    public_id: str,
    current_user: User = Depends(get_current_user),
):
    _configure_cloudinary()
    _check_config()

    result = cloudinary.uploader.destroy(public_id)
    if result.get("result") != "ok":
        raise HTTPException(502, f"Failed to delete image: {public_id}")

    return _ok("Image deleted successfully.", {"deleted": True, "publicId": public_id})
