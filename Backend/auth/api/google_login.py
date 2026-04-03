from fastapi import APIRouter, Depends, HTTPException
from db.session import get_database
from auth.schemas.google import GoogleLoginSchema
from auth.utils.google import verify_google_token
from auth.services.google_auth import get_or_create_google_user
from core.security import create_access_token, create_refresh_token

router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/google")
async def google_login(data: GoogleLoginSchema, db = Depends(get_database)):
    print(f"DEBUG: Received Google Token request. Token length: {len(data.token)}")
    try:
        # Verify the Google token
        try:
            payload = verify_google_token(data.token)
            print(f"DEBUG: Token verified. Payload keys: {payload.keys()}")
            print(f"DEBUG: Payload email: {payload.get('email')}")
            print(f"DEBUG: Payload sub: {payload.get('sub')}")
        except Exception as e:
            print(f"Google Token Verification Error: {e}")
            raise HTTPException(status_code=400, detail=f"Invalid Google token: {str(e)}")

        # Get or create user in database
        try:
            user = await get_or_create_google_user(
                db=db,
                email=payload["email"],
                name=payload.get("name"),
                google_id=payload["sub"]
            )
            print(f"DEBUG: User retrieved/created: {user.get('id')}")
        except Exception as e:
            print(f"DEBUG: get_or_create_google_user FAILED: {e}")
            raise e

        # Generate tokens using user's ID
        # IMPORTANT: create_access_token from core.security expects a dict
        token_payload = {
            "sub": str(user["id"]),
            "token_version": user.get("token_version", 1),
        }
        
        access_token = create_access_token(token_payload)
        
        refresh_token = create_refresh_token({"sub": str(user["id"])})

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "user": {
                "email": user["email"],
                "firstName": user.get("first_name"),
                "lastName": user.get("last_name"),
                "language": user.get("language_name"),
                "state": user.get("state_name"),
                "city": user.get("city_name"),
                "profilePicture": payload.get("picture")
            }
        }
    except Exception as e:
        print(f"DEBUG: UNCAUGHT ERROR in google_login: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")
