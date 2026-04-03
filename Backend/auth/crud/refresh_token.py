from auth.models.refresh_token import RefreshToken

def create_refresh_token(db, user_id, token):
    db.add(RefreshToken(user_id=user_id, token=token))
    db.commit()

def delete_refresh_tokens(db, user_id):
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user_id
    ).delete()
    db.commit()

def is_refresh_token_valid(db, token):
    return db.query(RefreshToken).filter(
        RefreshToken.token == token
    ).first()
