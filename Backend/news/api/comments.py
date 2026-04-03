from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from auth.api.dependencies import get_current_user

from db.session import get_db
from news.schemas.comment import CommentCreate, CommentResponse
from news.services.comment_service import add_comment_service


router = APIRouter(tags=["Comments"])

@router.post("/", response_model=CommentResponse)
async def add_comment(
    payload: CommentCreate,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user = Depends(get_current_user)
):
    # Token mathi user name
    user_name = current_user.first_name

    return await add_comment_service(
        db=db,
        news_id=payload.news_id,
        user_name=user_name,
        user_comment=payload.user_comment
    )

@router.get("/{news_id}", response_model=list[CommentResponse])
async def get_comments(
    news_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    from news.services.comment_service import get_comments_service
    return await get_comments_service(db, news_id)
