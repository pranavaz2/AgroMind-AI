from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import get_optional_user
from app.db.models import Feedback, User
from app.db.session import get_db

router = APIRouter(prefix="/feedback", tags=["Feedback"])


def _ok(message: str, data=None):
    return {"success": True, "message": message, "data": data}


class FeedbackCreate(BaseModel):
    rating: float = Field(..., ge=1.0, le=5.0)
    category: str
    subject: str = Field(..., min_length=1)
    description: str = Field(..., min_length=1)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_feedback(
    body: FeedbackCreate,
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    feedback = Feedback(
        user_id=current_user.id if current_user else None,
        rating=body.rating,
        category=body.category.strip(),
        subject=body.subject.strip(),
        description=body.description.strip(),
    )
    try:
        db.add(feedback)
        db.commit()
        db.refresh(feedback)
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to submit feedback due to a database error: {exc}",
        )

    return _ok(
        "Feedback submitted successfully.",
        {
            "id": str(feedback.id),
            "rating": float(feedback.rating),
            "category": feedback.category,
            "subject": feedback.subject,
            "description": feedback.description,
            "createdAt": feedback.created_at.isoformat() if feedback.created_at else None,
        },
    )


@router.get("")
def get_all_feedback(
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    # Future Admin use: allows viewing all feedbacks
    feedbacks = db.query(Feedback).order_by(Feedback.created_at.desc()).all()
    data = [
        {
            "id": str(fb.id),
            "userId": str(fb.user_id) if fb.user_id else None,
            "rating": float(fb.rating),
            "category": fb.category,
            "subject": fb.subject,
            "description": fb.description,
            "createdAt": fb.created_at.isoformat() if fb.created_at else None,
        }
        for fb in feedbacks
    ]
    return _ok("Feedbacks fetched successfully.", {"feedbacks": data})
