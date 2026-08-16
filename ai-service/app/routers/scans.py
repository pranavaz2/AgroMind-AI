import json
from datetime import datetime, timezone

import cloudinary
import cloudinary.uploader
import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.dependencies import get_leaf_model
from app.core.security import get_current_user, get_optional_user
from app.db.models import CropScan, Farm, User
from app.db.session import get_db
from app.model.label_metadata import parse_label
from app.services.prediction_service import build_farmer_advice, normalize_prediction
from app.utils.image_preprocessing import ImageValidationError, preprocess_leaf_image

router = APIRouter(prefix="/scans", tags=["Scans"])
settings = get_settings()


def _ok(message: str, data=None):
    return {"success": True, "message": message, "data": data}


def _configure_cloudinary():
    cloudinary.config(
        cloud_name=settings.cloudinary_cloud_name,
        api_key=settings.cloudinary_api_key,
        api_secret=settings.cloudinary_api_secret,
    )


def _upload_scan_image(buf: bytes, user_id: str) -> dict:
    _configure_cloudinary()
    result = cloudinary.uploader.upload(
        buf,
        folder="agromind/crop-scans",
        resource_type="image",
        transformation=[{"quality": "auto", "fetch_format": "auto"}],
        tags=["agromind", "crop-scans", f"user:{user_id}"],
        context={"uploaded_by": user_id, "app": "agromind-ai"},
    )
    return {"url": result["secure_url"], "publicId": result["public_id"]}


def _run_prediction(image_bytes: bytes) -> dict:
    """Call TF model directly in-process and return Node.js-compatible AI result."""
    model = get_leaf_model()

    try:
        batch, _ = preprocess_leaf_image(image_bytes, settings.image_size)
    except ImageValidationError as exc:
        raise HTTPException(400, str(exc))

    started = datetime.now(tz=timezone.utc)
    raw_predictions = [
        normalize_prediction(item)
        for item in model.predict(batch, top_k=settings.top_k_predictions)
    ]

    top = raw_predictions[0]
    top_label = parse_label(top["label_details"]["raw_label"])
    advice = build_farmer_advice(top_label, top["confidence"])
    ms = int((datetime.now(tz=timezone.utc) - started).total_seconds() * 1000)

    prevention = advice.get("prevention_tips", [])
    prevention_str = "\n".join(prevention) if isinstance(prevention, list) else str(prevention)

    return {
        "diseaseName": top["label_details"]["raw_label"],
        "displayName": top["label_details"]["display_name"],
        "confidence": top["confidence"],
        "severity": advice["severity"],
        "treatment": advice["treatment_suggestion"],
        "prevention": prevention_str,
        "predictionTimeMs": ms,
        "topPredictions": [
            {"class": p["label_details"]["raw_label"], "confidence": p["confidence"]}
            for p in raw_predictions
        ],
        "cropName": top["label_details"]["crop_name"],
        "diseasCategory": top["label_details"]["category"],
        "isHealthy": top["label_details"]["is_healthy"],
        "summary": advice["summary"],
        "nextSteps": advice["next_steps"],
        "safetyNote": advice["safety_note"],
        "modelVersion": "mobilenet_v2_v1",
        "predictionSource": "tensorflow_direct",
        "predictionTimestamp": started.isoformat(),
    }


def _fmt_scan(scan: CropScan, farm=None) -> dict:
    return {
        "id": str(scan.id),
        "cropName": scan.crop_name,
        "imageUrl": scan.image_url,
        "status": scan.status,
        "confidence": float(scan.confidence) if scan.confidence is not None else None,
        "farm": {"id": str(farm.id), "name": farm.name} if farm else None,
        "analysis": json.loads(scan.ai_summary) if scan.ai_summary else None,
        "createdAt": scan.created_at.isoformat() if scan.created_at else None,
    }


# ── Routes ─────────────────────────────────────────────────────────────

@router.post("", status_code=201)
async def create_scan(
    image: UploadFile = File(...),
    farmId: str = Form(None),
    localPrediction: str = Form(None),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(400, "No image provided.")

    ai_result = None
    if localPrediction:
        try:
            local_pred = json.loads(localPrediction)
            crop = local_pred.get("crop_name") or "Unknown"
            disease = local_pred.get("disease_name") or "Healthy"
            conf = local_pred.get("confidence_score") or 1.0

            crop_clean = crop.replace(" ", "_")
            disease_clean = disease.replace(" ", "_")
            if crop != "Unknown":
                raw_label = f"{crop_clean}___{disease_clean}"
            else:
                raw_label = disease_clean

            top_label = parse_label(raw_label)
            advice = build_farmer_advice(top_label, conf)

            ms = 1
            prevention = advice.get("prevention_tips", [])
            prevention_str = "\n".join(prevention) if isinstance(prevention, list) else str(prevention)

            ai_result = {
                "diseaseName": raw_label,
                "displayName": top_label.display_name,
                "confidence": conf,
                "severity": advice["severity"],
                "treatment": advice["treatment_suggestion"],
                "prevention": prevention_str,
                "predictionTimeMs": ms,
                "topPredictions": [
                    {"class": raw_label, "confidence": conf}
                ],
                "cropName": top_label.crop_name,
                "diseasCategory": top_label.category,
                "isHealthy": top_label.is_healthy,
                "summary": advice["summary"],
                "nextSteps": advice["next_steps"],
                "safetyNote": advice["safety_note"],
                "modelVersion": "on-device_sync",
                "predictionSource": "on-device",
                "predictionTimestamp": datetime.now(tz=timezone.utc).isoformat(),
            }
        except Exception as err:
            print(f"[Scans] Failed to parse localPrediction JSON: {err}")
            ai_result = None

    if not ai_result:
        # Step 1: Run TF prediction directly (no HTTP hop)
        ai_result = _run_prediction(image_bytes)

    # Step 2: Validate farm ownership if farmId provided
    farm_id = None
    if farmId and current_user:
        farm = db.query(Farm).filter(Farm.id == farmId, Farm.owner_id == current_user.id).first()
        if not farm:
            raise HTTPException(404, "Farm not found or does not belong to you.")
        farm_id = farm.id

    # Step 3: Save scan to DB immediately (with placeholder image URL)
    scan = CropScan(
        crop_name=ai_result.get("diseaseName") or "Unknown",
        image_url=None,  # Will be filled by background upload
        ai_summary=json.dumps(ai_result),
        status="COMPLETED",
        confidence=ai_result.get("confidence"),
        user_id=current_user.id if current_user else None,
        farm_id=farm_id,
    )
    if current_user:
        db.add(scan)
        db.commit()
        db.refresh(scan)
        scan_id = scan.id

        # Step 4: Upload to Cloudinary in the background (non-blocking)
        if settings.cloudinary_cloud_name:
            user_id_str = str(current_user.id)

            def _do_upload():
                try:
                    upload_result = _upload_scan_image(image_bytes, user_id_str)
                    # Re-open a DB session for the background task
                    from app.db.session import SessionLocal
                    bg_db = SessionLocal()
                    try:
                        s = bg_db.query(CropScan).filter(CropScan.id == scan_id).first()
                        if s:
                            s.image_url = upload_result["url"]
                            bg_db.commit()
                    finally:
                        bg_db.close()
                except Exception as exc:
                    print(f"[Background] Cloudinary upload failed: {exc}")

            background_tasks.add_task(_do_upload)

    return _ok("Scan completed successfully.", {
        "scan": {
            "id": str(scan.id) if current_user else None,
            "cropName": scan.crop_name,
            "imageUrl": scan.image_url,
            "status": scan.status,
            "confidence": float(scan.confidence) if scan.confidence is not None else None,
            "createdAt": scan.created_at.isoformat() if scan.created_at else None,
        },
        "analysis": ai_result,
    })


@router.get("")
def get_scans(
    search: str = Query(None, description="Filter by crop/disease name"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        db.query(CropScan)
        .options(joinedload(CropScan.farm))   # B1: single JOIN, eliminates N+1
        .filter(CropScan.user_id == current_user.id)
    )

    # B3: server-side search
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(CropScan.crop_name.ilike(pattern))

    total = query.count()
    scans = query.order_by(CropScan.created_at.desc()).offset(offset).limit(limit).all()

    results = [_fmt_scan(scan, scan.farm) for scan in scans]

    return _ok("Scans fetched successfully.", {
        "scans": results,
        "total": total,
        "limit": limit,
        "offset": offset,
        "hasMore": offset + limit < total,
    })


@router.get("/{scan_id}")
def get_scan(
    scan_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scan = db.query(CropScan).filter(CropScan.id == scan_id, CropScan.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(404, "Scan not found.")

    farm = db.query(Farm).filter(Farm.id == scan.farm_id).first() if scan.farm_id else None
    return _ok("Scan fetched successfully.", {"scan": _fmt_scan(scan, farm)})


@router.post("/{scan_id}/retry")
async def retry_scan(
    scan_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scan = db.query(CropScan).filter(CropScan.id == scan_id, CropScan.user_id == current_user.id).first()
    if not scan:
        raise HTTPException(404, "Scan not found.")
    if scan.status == "COMPLETED":
        raise HTTPException(400, "This scan has already been analyzed successfully.")
    if not scan.image_url:
        raise HTTPException(400, "No image found for this scan. Please create a new scan.")

    # Download the existing Cloudinary image
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(scan.image_url)
        image_bytes = resp.content
    except Exception:
        raise HTTPException(502, "Could not retrieve the scan image. Please create a new scan.")

    if not image_bytes:
        raise HTTPException(502, "Could not retrieve the scan image. Please create a new scan.")

    ai_result = _run_prediction(image_bytes)

    scan.crop_name = ai_result.get("diseaseName") or scan.crop_name
    scan.ai_summary = json.dumps(ai_result)
    scan.status = "COMPLETED"
    scan.confidence = ai_result.get("confidence")
    db.commit()
    db.refresh(scan)

    return _ok("Scan re-analyzed successfully.", {
        "scan": {
            "id": str(scan.id),
            "cropName": scan.crop_name,
            "imageUrl": scan.image_url,
            "status": scan.status,
            "confidence": float(scan.confidence) if scan.confidence is not None else None,
            "createdAt": scan.created_at.isoformat() if scan.created_at else None,
        },
        "analysis": ai_result,
    })


@router.delete("/{scan_id}", status_code=200)
def delete_scan(
    scan_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a scan from the user's history."""
    scan = db.query(CropScan).filter(
        CropScan.id == scan_id,
        CropScan.user_id == current_user.id
    ).first()

    if not scan:
        raise HTTPException(404, "Scan not found.")

    # Attempt to remove image from Cloudinary (non-fatal if it fails)
    if scan.image_url and settings.cloudinary_cloud_name:
        try:
            _configure_cloudinary()
            # Extract public_id from URL — last two segments before extension
            parts = scan.image_url.split("/")
            public_id = "/".join(parts[-2:]).rsplit(".", 1)[0]
            cloudinary.uploader.destroy(public_id)
        except Exception as exc:
            print(f"[Delete scan] Cloudinary cleanup failed (non-fatal): {exc}")

    db.delete(scan)
    db.commit()
    return _ok("Scan deleted successfully.")
