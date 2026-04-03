from news.utils.firebase import send_fcm_notification


# def send_news_notification(
#     db: Session,
#     user_id: int,
#     fcm_token: str,
#     title: str,
#     body: str
# ):
#     # 1️⃣ Firebase push
#     send_fcm_notification(
#         token=fcm_token,
#         title=title,
#         body=body,
#         data={"type": "news"}
#     )

#     # 2️⃣ Save in DB
#     return create_notification(
#         db=db,
#         title=title,
#         body=body,
#         user_id=user_id
#     )

def send_news_notification(fcm_token: str, title: str, body: str):
    return send_fcm_notification(
        token=fcm_token,
        title=title,
        body=body
    )