from getpass import getpass
from argon2 import PasswordHasher
from sqlalchemy import func
from backend_api.core.database import SessionLocal
from backend_api.models import User

identity = input("Email o username: ").strip().lower()
pw = getpass("Password: ")
db = SessionLocal()
users = db.query(User).all()
print("Users sa DB:", [(u.username, u.email, u.role, u.active) for u in users])
u = db.query(User).filter((func.lower(User.username) == identity) | (func.lower(User.email) == identity)).first()
if not u:
    print("WALANG user na ganyan ang email/username.")
else:
    try:
        PasswordHasher().verify(u.hashed_password, pw)
        print("TAMA ang password. Active:", u.active, "Role:", u.role)
    except Exception as e:
        print("MALI ang password:", type(e).__name__)
db.close()
