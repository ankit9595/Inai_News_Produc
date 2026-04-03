
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Optional

from db.session import get_db
from core.config import SECRET_KEY, ALGORITHM
from auth.crud.user import get_user_by_id

class AttrDict(dict):
    def __getattr__(self, item):
        try:
            return self[item]
        except KeyError as e:
            raise AttributeError(item) from e

    def __setattr__(self, key, value):
        self[key] = value

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

        user_id = payload.get("sub")
        token_version = payload.get("token_version")

        if user_id is None or token_version is None:
            raise HTTPException(status_code=401, detail="Unauthorized")

        user = await get_user_by_id(db, int(user_id))
        if not user:
            raise HTTPException(status_code=401, detail="Invalid user")

        if int(token_version) != int(user.get("token_version", 1)):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unauthorized"
            )
        
        # Convert _id to string to avoid serialization issues
        if "_id" in user:
            user["_id"] = str(user["_id"])

        return AttrDict(user)

    except JWTError:
        raise HTTPException(status_code=401, detail="Unauthorized")

async def get_optional_current_user(
    token: Optional[str] = Depends(oauth2_scheme_optional),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    if not token:
        # print("DEBUG: No token provided")
        return None
        
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

        user_id = payload.get("sub")
        token_version = payload.get("token_version")

        if user_id is None:
            # print("DEBUG: Token missing user_id (sub)")
            return None

        # We can loosely check version here or stricter. Stricter is better.
        user = await get_user_by_id(db, int(user_id))
        if not user:
            # print(f"DEBUG: User not found for ID {user_id}")
            return None

        if token_version is not None and int(token_version) != int(user.get("token_version", 1)):
            return None

        # Convert _id to string to avoid serialization issues
        if "_id" in user:
            user["_id"] = str(user["_id"])

        return AttrDict(user)

    except JWTError as e:
        # print(f"DEBUG: JWT Error: {e}")
        return None