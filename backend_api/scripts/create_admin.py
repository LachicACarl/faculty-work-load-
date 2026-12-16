"""Interactively create the first local OFWAS administrator."""
from getpass import getpass

from argon2 import PasswordHasher
from sqlalchemy import func

from backend_api.core.database import SessionLocal, init_db
from backend_api.models import User


def main():
    init_db()
    db = SessionLocal()

    try:
        existing = db.query(User).filter(
            func.lower(User.role) == "admin"
        ).count()

        if existing:
            print("An administrator already exists. No account was changed.")
            return

        username = input("Administrator username: ").strip()
        email = input("Administrator email: ").strip().lower()
        full_name = input("Administrator full name: ").strip()

        if not username or not email or not full_name:
            raise SystemExit("Username, email, and full name are required.")

        if db.query(User).filter(
            (func.lower(User.username) == username.lower()) |
            (func.lower(User.email) == email)
        ).first():
            raise SystemExit("That username or email is already registered.")

        password = getpass("Create administrator password (minimum 12 characters): ")
        confirmation = getpass("Confirm administrator password: ")

        if len(password) < 12:
            raise SystemExit("Password must be at least 12 characters.")
        if password != confirmation:
            raise SystemExit("Passwords do not match.")

        user = User(
            username=username,
            email=email,
            full_name=full_name,
            hashed_password=PasswordHasher().hash(password),
            role="admin",
            active=True,
        )

        db.add(user)
        db.commit()

        print("Administrator account created successfully.")
        print("You can now sign in using your username or email.")

    finally:
        db.close()


if __name__ == "__main__":
    main()
