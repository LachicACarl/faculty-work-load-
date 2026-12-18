from getpass import getpass
from argon2 import PasswordHasher
from sqlalchemy import func
from backend_api.core.database import SessionLocal
from backend_api.models import User

identity = input("Admin username or email: ").strip().lower()
db = SessionLocal()
try:
    user = db.query(User).filter(
        (func.lower(User.username) == identity) | (func.lower(User.email) == identity)
    ).first()
    if not user:
        raise SystemExit("No such user.")
    pw = getpass("New password (min 12 chars): ")
    if len(pw) < 12 or pw != getpass("Confirm: "):
        raise SystemExit("Too short or not matching.")
    user.hashed_password = PasswordHasher().hash(pw)
    user.active = True
    db.commit()
    print("Password reset for", user.username)
finally:
    db.close()
