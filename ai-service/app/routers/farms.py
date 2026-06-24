from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.db.models import CropScan, Farm, User
from app.db.session import get_db

router = APIRouter(prefix="/farms", tags=["Farms"])


def _ok(message: str, data=None):
    return {"success": True, "message": message, "data": data}


def _fmt(farm: Farm, scan_count: int = 0) -> dict:
    return {
        "id": str(farm.id),
        "name": farm.name,
        "location": farm.location,
        "size": float(farm.size) if farm.size is not None else None,
        "unit": farm.unit,
        "scanCount": scan_count,
        "createdAt": farm.created_at.isoformat() if farm.created_at else None,
        "updatedAt": farm.updated_at.isoformat() if farm.updated_at else None,
    }


class FarmBody(BaseModel):
    name: str
    location: str | None = None
    size: float | None = None
    unit: str | None = None


class FarmUpdateBody(BaseModel):
    name: str | None = None
    location: str | None = None
    size: float | None = None
    unit: str | None = None


@router.post("", status_code=201)
def create_farm(
    body: FarmBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.name or not body.name.strip():
        raise HTTPException(400, "Farm name is required.")

    farm = Farm(
        name=body.name.strip(),
        location=body.location.strip() if body.location else None,
        size=body.size,
        unit=body.unit or "ACRE",
        owner_id=current_user.id,
    )
    db.add(farm)
    db.commit()
    db.refresh(farm)
    return _ok("Farm created successfully.", {"farm": _fmt(farm, 0)})


@router.get("")
def get_farms(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Farm, func.count(CropScan.id).label("scan_count"))
        .outerjoin(CropScan, CropScan.farm_id == Farm.id)
        .filter(Farm.owner_id == current_user.id)
        .group_by(Farm.id)
        .order_by(Farm.created_at.desc())
        .all()
    )
    farms = [_fmt(farm, count) for farm, count in rows]
    return _ok("Farms fetched successfully.", {"farms": farms})


@router.patch("/{farm_id}")
def update_farm(
    farm_id: str,
    body: FarmUpdateBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    farm = db.query(Farm).filter(Farm.id == farm_id, Farm.owner_id == current_user.id).first()
    if not farm:
        raise HTTPException(404, "Farm not found.")

    if body.name is not None:
        farm.name = body.name.strip()
    if body.location is not None:
        farm.location = body.location.strip() or None
    if body.size is not None:
        farm.size = body.size
    if body.unit is not None:
        farm.unit = body.unit

    db.commit()
    db.refresh(farm)
    return _ok("Farm updated successfully.", {"farm": _fmt(farm)})


@router.delete("/{farm_id}")
def delete_farm(
    farm_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    farm = db.query(Farm).filter(Farm.id == farm_id, Farm.owner_id == current_user.id).first()
    if not farm:
        raise HTTPException(404, "Farm not found.")

    db.delete(farm)
    db.commit()
    return _ok("Farm deleted successfully.", {"deleted": True})
