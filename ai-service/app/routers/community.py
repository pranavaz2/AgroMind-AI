from datetime import datetime

import cloudinary
import cloudinary.uploader
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.security import get_current_user
from app.db.models import CommunityComment, CommunityLike, CommunityPost, User
from app.db.session import get_db

router = APIRouter(prefix="/community", tags=["Community"])
settings = get_settings()

PAGE_SIZE = 15


def _ok(message: str, data=None):
    return {"success": True, "message": message, "data": data}


def _fmt_author(user: User) -> dict:
    return {"id": str(user.id), "fullName": user.full_name, "location": user.location}


def _fmt_comment(c: CommunityComment) -> dict:
    return {
        "id": str(c.id),
        "body": c.body,
        "author": _fmt_author(c.author) if c.author else None,
        "createdAt": c.created_at.isoformat() if c.created_at else None,
    }


def _fmt_post(post: CommunityPost, current_user_id, comments=None, likes=None, like_count=0, comment_count=0) -> dict:
    is_liked = any(str(l.user_id) == str(current_user_id) for l in (likes or []))
    return {
        "id": str(post.id),
        "type": post.type,
        "title": post.title,
        "body": post.body,
        "imageUrl": post.image_url,
        "cropName": post.crop_name,
        "location": post.location,
        "isResolved": post.is_resolved,
        "author": _fmt_author(post.author) if post.author else None,
        "likeCount": like_count,
        "commentCount": comment_count,
        "isLikedByMe": is_liked,
        "recentComments": [_fmt_comment(c) for c in (comments or [])[:2]],
        "createdAt": post.created_at.isoformat() if post.created_at else None,
        "updatedAt": post.updated_at.isoformat() if post.updated_at else None,
    }


def _upload_image(buf: bytes, user_id: str) -> dict:
    cloudinary.config(
        cloud_name=settings.cloudinary_cloud_name,
        api_key=settings.cloudinary_api_key,
        api_secret=settings.cloudinary_api_secret,
    )
    result = cloudinary.uploader.upload(
        buf,
        folder="agromind/community",
        resource_type="image",
        transformation=[{"quality": "auto", "fetch_format": "auto"}],
        tags=["agromind", "community", f"user:{user_id}"],
    )
    return {"url": result["secure_url"], "publicId": result["public_id"]}


def _load_post_data(db: Session, post: CommunityPost, current_user_id, full_comments=False) -> dict:
    likes = db.query(CommunityLike).filter(CommunityLike.post_id == post.id).all()
    q = (
        db.query(CommunityComment)
        .options(joinedload(CommunityComment.author))
        .filter(CommunityComment.post_id == post.id)
    )
    if full_comments:
        comments = q.order_by(CommunityComment.created_at.asc()).all()
    else:
        comments = q.order_by(CommunityComment.created_at.desc()).limit(2).all()
    comment_count = db.query(CommunityComment).filter(CommunityComment.post_id == post.id).count()
    return _fmt_post(post, current_user_id, comments, likes, len(likes), comment_count)


# ── Schemas ─────────────────────────────────────────────────────────────

class CommentIn(BaseModel):
    body: str


class ResolveIn(BaseModel):
    isResolved: bool = True


# ── Routes ──────────────────────────────────────────────────────────────

@router.get("")
def get_feed(
    cursor: str = Query(None),
    type: str = Query(None),
    search: str = Query(None, description="Filter posts by title or body"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filters = []
    if type in ("POST", "QUESTION"):
        filters.append(CommunityPost.type == type)
    if cursor:
        try:
            cursor_dt = datetime.fromisoformat(cursor.replace("Z", "+00:00"))
            filters.append(CommunityPost.created_at < cursor_dt)
        except ValueError:
            pass
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        from sqlalchemy import or_
        filters.append(
            or_(
                CommunityPost.title.ilike(pattern),
                CommunityPost.body.ilike(pattern),
                CommunityPost.crop_name.ilike(pattern),
            )
        )

    posts_q = (
        db.query(CommunityPost)
        .options(joinedload(CommunityPost.author))
        .filter(*filters)
        .order_by(CommunityPost.created_at.desc())
        .limit(PAGE_SIZE + 1)
        .all()
    )

    has_more = len(posts_q) > PAGE_SIZE
    page = posts_q[:PAGE_SIZE]

    result = [_load_post_data(db, post, current_user.id) for post in page]
    next_cursor = result[-1]["createdAt"] if has_more and result else None

    return _ok("Feed fetched.", {"posts": result, "nextCursor": next_cursor, "hasMore": has_more})


@router.post("", status_code=201)
async def create_post(
    body: str = Form(...),
    title: str = Form(None),
    type: str = Form("POST"),
    cropName: str = Form(None),
    location: str = Form(None),
    image: UploadFile = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body or not body.strip():
        raise HTTPException(400, "Post text is required.")
    if type not in ("POST", "QUESTION"):
        raise HTTPException(400, "Post type must be POST or QUESTION.")
    if type == "QUESTION" and not (title and title.strip()):
        raise HTTPException(400, "Questions need a short title.")

    image_url = None
    image_public_id = None
    if image:
        buf = await image.read()
        if buf:
            upload_result = _upload_image(buf, str(current_user.id))
            image_url = upload_result["url"]
            image_public_id = upload_result["publicId"]

    post = CommunityPost(
        author_id=current_user.id,
        type=type,
        title=title.strip() if title else None,
        body=body.strip(),
        crop_name=cropName.strip() if cropName else None,
        location=location.strip() if location else None,
        image_url=image_url,
        image_public_id=image_public_id,
    )
    db.add(post)
    db.commit()
    db.refresh(post)

    post.author = db.query(User).filter(User.id == post.author_id).first()
    return _ok("Post created.", _load_post_data(db, post, current_user.id))


@router.get("/{post_id}")
def get_post(
    post_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = (
        db.query(CommunityPost)
        .options(joinedload(CommunityPost.author))
        .filter(CommunityPost.id == post_id)
        .first()
    )
    if not post:
        raise HTTPException(404, "Community post not found.")
    return _ok("Post fetched.", _load_post_data(db, post, current_user.id, full_comments=True))


@router.post("/{post_id}/like")
def toggle_like(
    post_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not db.query(CommunityPost).filter(CommunityPost.id == post_id).first():
        raise HTTPException(404, "Community post not found.")

    existing = db.query(CommunityLike).filter(
        CommunityLike.post_id == post_id,
        CommunityLike.user_id == current_user.id,
    ).first()

    if existing:
        db.delete(existing)
        liked = False
    else:
        db.add(CommunityLike(post_id=post_id, user_id=current_user.id))
        liked = True

    db.commit()
    like_count = db.query(CommunityLike).filter(CommunityLike.post_id == post_id).count()
    return _ok("Like toggled.", {"liked": liked, "likeCount": like_count})


@router.post("/{post_id}/comments", status_code=201)
def add_comment(
    post_id: str,
    comment: CommentIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not comment.body or not comment.body.strip():
        raise HTTPException(400, "Comment text is required.")

    if not db.query(CommunityPost).filter(CommunityPost.id == post_id).first():
        raise HTTPException(404, "Community post not found.")

    c = CommunityComment(
        post_id=post_id,
        author_id=current_user.id,
        body=comment.body.strip(),
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    c.author = db.query(User).filter(User.id == c.author_id).first()
    return _ok("Comment added.", _fmt_comment(c))


@router.patch("/{post_id}/resolve")
def resolve_question(
    post_id: str,
    body: ResolveIn = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    post = (
        db.query(CommunityPost)
        .options(joinedload(CommunityPost.author))
        .filter(CommunityPost.id == post_id, CommunityPost.author_id == current_user.id)
        .first()
    )
    if not post:
        raise HTTPException(404, "Question not found or not owned by you.")
    if post.type != "QUESTION":
        raise HTTPException(400, "Only questions can be marked as resolved.")

    post.is_resolved = body.isResolved if body else (not post.is_resolved)
    db.commit()
    db.refresh(post)
    return _ok("Question resolved status updated.", _load_post_data(db, post, current_user.id))
