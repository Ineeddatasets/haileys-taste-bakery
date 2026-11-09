"""Admin tasks from the command line, for whoever runs the server.

    python -m app.manage create-manager --email owner@example.com --name "Hailey Marquez"
    python -m app.manage reset-password --email rico@example.com
    python -m app.manage list-staff

Passwords are asked for at the prompt and never echoed. They are never taken
from the command line, where they would end up in shell history.
"""

import argparse
import getpass
import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import Base, engine
from .models import User
from .security import hash_password


def ask_password() -> str:
    while True:
        first = getpass.getpass("New password (8 or more characters): ")
        if len(first) < 8:
            print("Too short. Use at least 8 characters.")
            continue
        if len(first.encode("utf-8")) > 72:
            print("Too long. Use at most 72 bytes.")
            continue
        if getpass.getpass("Repeat it: ") != first:
            print("Those did not match. Try again.")
            continue
        return first


def create_manager(email: str, name: str) -> None:
    email = email.strip().lower()
    with Session(engine) as db:
        user = db.scalar(select(User).where(User.email == email))
        if user is not None:
            if user.role == "manager" and user.active:
                sys.exit(f"{email} is already an active manager.")
            answer = input(f"{email} exists as {user.role}. Make them an active manager? [y/N] ")
            if answer.strip().lower() != "y":
                sys.exit("Nothing changed.")
            user.role, user.active = "manager", True
        else:
            db.add(User(name=name.strip(), email=email, role="manager", shift="Open",
                        password_hash=hash_password(ask_password())))
        db.commit()
    print(f"{email} can now sign in as a manager.")


def reset_password(email: str) -> None:
    email = email.strip().lower()
    with Session(engine) as db:
        user = db.scalar(select(User).where(User.email == email))
        if user is None:
            sys.exit(f"No account uses {email}.")
        user.password_hash = hash_password(ask_password())
        db.commit()
    print(f"Password changed for {email}.")


def list_staff() -> None:
    with Session(engine) as db:
        staff = db.scalars(select(User).where(User.role != "customer").order_by(User.role, User.name))
        for user in staff:
            state = "active" if user.active else "suspended"
            print(f"{user.role:<9} {state:<10} {user.email:<36} {user.name}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Hailey's Taste Bakery admin tasks.")
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("create-manager", help="add a manager account")
    create.add_argument("--email", required=True)
    create.add_argument("--name", default="Store Manager")
    reset = commands.add_parser("reset-password", help="set a new password for any account")
    reset.add_argument("--email", required=True)
    commands.add_parser("list-staff", help="show the staff roster")
    args = parser.parse_args()

    Base.metadata.create_all(bind=engine)
    if args.command == "create-manager":
        create_manager(args.email, args.name)
    elif args.command == "reset-password":
        reset_password(args.email)
    else:
        list_staff()


if __name__ == "__main__":
    main()
