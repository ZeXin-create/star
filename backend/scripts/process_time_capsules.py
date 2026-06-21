#!/usr/bin/env python3
"""Cron entry: python -m scripts.process_time_capsules (from backend/)"""

from app.database import SessionLocal
from app.tasks.time_capsules import process_due_time_capsules


def main() -> None:
    db = SessionLocal()
    try:
        result = process_due_time_capsules(db)
        print(result)
    finally:
        db.close()


if __name__ == "__main__":
    main()
