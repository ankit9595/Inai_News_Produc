from fastapi import APIRouter
from .google_login import router as google_router
from .signup import router as signup_router

router = APIRouter()

from .google_login import router as google_router
router.include_router(google_router, prefix="/auth", tags=["Auth"])



from .profile import router as profile_router
from .login import router as login_router
from .signup import router as signup_router

all_routers = [
    profile_router,
    login_router,
    signup_router,
]
