# from sqlalchemy.orm import Session
# from auth.models.user import User

# def update_user_location(
#     db: Session,
#     user: User,
#     state_id: int,
#     city_id: int
# ):
#     user.state_id = state_id
#     user.city_id = city_id
#     db.commit()
#     db.refresh(user)
#     return user


