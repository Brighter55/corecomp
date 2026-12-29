#!/usr/bin/env python3
"""Seed or inspect the dedicated verification account's portfolio.

Used only by .opencode/skills/verify/control.mjs under a MOCK=True environment.
The verify account is separate from the developer's account and from the
Playwright e2e account, so a verification run never mutates real data.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DJANGO_DIR = ROOT / "server" / "corecomp"

sys.path.insert(0, str(DJANGO_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "corecomp.settings")

import django  # noqa: E402

django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from portfolio.models import Split, Transaction  # noqa: E402

SEED = [
    {
        "symbol": "IBM",
        "days_ago": 90,
        "kind": "BUY",
        "amount": Decimal("1000.0000"),
        "shares": Decimal("10"),
        "price": Decimal("100"),
    },
    {
        "symbol": "AAPL",
        "days_ago": 60,
        "kind": "BUY",
        "amount": Decimal("600.0000"),
        "shares": Decimal("5"),
        "price": Decimal("120"),
    },
]


def require_verify_env() -> None:
    if os.getenv("MOCK") != "True" or os.getenv("AUTH_COOKIE_SECURE") != "False":
        sys.exit(
            "[verify/seed_portfolio] refusing outside the verification environment "
            "(needs MOCK=True and AUTH_COOKIE_SECURE=False)."
        )


def find_user(email: str):
    User = get_user_model()
    return User.objects.filter(username=email).first()


def ensure_user(email: str):
    User = get_user_model()
    user, _ = User.objects.get_or_create(
        username=email, defaults={"email": email, "is_active": True}
    )
    return user


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--email", required=True)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--reset", action="store_true")
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--clear", action="store_true")
    args = parser.parse_args()

    require_verify_env()

    user = find_user(args.email)

    if args.check:
        print(
            json.dumps(
                {
                    "email": args.email,
                    "exists": user is not None,
                    "transactions": (
                        Transaction.objects.filter(user=user).count() if user else 0
                    ),
                    "splits": Split.objects.filter(user=user).count() if user else 0,
                }
            )
        )
        return 0

    if args.clear:
        deleted = 0
        if user is not None:
            deleted = user.delete()[0]
        print(json.dumps({"email": args.email, "deleted": deleted}))
        return 0

    user = ensure_user(args.email)
    Transaction.objects.filter(user=user).delete()
    Split.objects.filter(user=user).delete()

    today = date.today()
    created = []
    for row in SEED:
        tx = Transaction.objects.create(
            user=user,
            symbol=row["symbol"],
            trade_date=today - timedelta(days=row["days_ago"]),
            kind=row["kind"],
            amount=row["amount"],
            shares=row["shares"],
            price=row["price"],
        )
        created.append({"id": tx.id, "symbol": tx.symbol, "amount": str(tx.amount)})

    print(
        json.dumps(
            {
                "email": args.email,
                "transactions": len(created),
                "splits": 0,
                "seeded": created,
            }
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
