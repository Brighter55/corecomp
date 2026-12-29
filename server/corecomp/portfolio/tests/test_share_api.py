import uuid
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient
from services import financial_data_service

from portfolio.models import PortfolioShare, Split, Transaction

User = get_user_model()

pytestmark = pytest.mark.django_db

SHARE_URL = reverse("portfolio_share")


@pytest.fixture
def user():
    return User.objects.create_user(username="alice", password="pw", is_active=True)


@pytest.fixture
def other_user():
    return User.objects.create_user(username="bob", password="pw", is_active=True)


def client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def fake_batches(monkeypatch):
    def fake_eod(symbols, start, end):
        return {
            symbol: [
                ("2024-01-02", 100.0 + index, 100.0 + index),
                ("2024-06-03", 120.0 + index, 120.0 + index),
            ]
            for index, symbol in enumerate(sorted(symbols))
        }

    def fake_dividends(symbols, start, end):
        return {symbol: [] for symbol in symbols}

    def fake_live(symbols):
        return {symbol: None for symbol in symbols}

    monkeypatch.setattr(financial_data_service, "get_eod_daily_batch", fake_eod)
    monkeypatch.setattr(
        financial_data_service, "get_dividends_batch", fake_dividends
    )
    monkeypatch.setattr(financial_data_service, "get_live_price_batch", fake_live)


def _trade(user, symbol="AAPL"):
    return Transaction.objects.create(
        user=user,
        symbol=symbol,
        trade_date="2024-01-02",
        kind="BUY",
        amount=Decimal("1000.00"),
        shares=Decimal("10"),
        price=Decimal("100.00"),
    )


def _shared_url(token):
    return reverse("portfolio_shared", kwargs={"token": token})


def test_share_requires_login(api_client):
    assert api_client.get(SHARE_URL).status_code == 401
    assert (
        api_client.post(SHARE_URL, {"hide_money": False}, format="json").status_code
        == 401
    )


def test_share_get_returns_no_link_until_one_is_created(user):
    response = client_for(user).get(SHARE_URL)

    assert response.status_code == 200
    assert response.json() == {"token": None, "hide_money": False}


def test_share_creates_a_stable_token_and_updates_hide_money(user):
    created = client_for(user).post(
        SHARE_URL, {"hide_money": False}, format="json"
    )
    assert created.status_code == 201
    token = created.json()["token"]
    uuid.UUID(token)
    assert created.json()["hide_money"] is False

    updated = client_for(user).post(
        SHARE_URL, {"hide_money": True}, format="json"
    )
    assert updated.status_code == 200
    assert updated.json() == {"token": token, "hide_money": True}
    assert PortfolioShare.objects.filter(user=user).count() == 1

    fetched = client_for(user).get(SHARE_URL)
    assert fetched.status_code == 200
    assert fetched.json() == {"token": token, "hide_money": True}


def test_posting_without_hide_money_keeps_the_existing_setting(user):
    created = client_for(user).post(
        SHARE_URL, {"hide_money": True}, format="json"
    ).json()

    updated = client_for(user).post(SHARE_URL, {}, format="json")

    assert updated.status_code == 200
    assert updated.json() == created


def test_each_user_gets_a_different_token(user, other_user):
    first = client_for(user).post(SHARE_URL, {}, format="json").json()
    second = client_for(other_user).post(SHARE_URL, {}, format="json").json()

    assert first["token"] != second["token"]


def test_shared_portfolio_is_public_and_returns_the_owners_data(
    user, other_user, fake_batches
):
    _trade(user, "AAPL")
    _trade(other_user, "MSFT")
    Split.objects.create(
        user=user,
        symbol="AAPL",
        effective_date="2024-05-01",
        numerator=2,
        denominator=1,
    )
    token = client_for(user).post(
        SHARE_URL, {"hide_money": False}, format="json"
    ).json()["token"]

    response = APIClient().get(_shared_url(token))

    assert response.status_code == 200
    body = response.json()
    assert body["hide_money"] is False
    assert body["benchmark"] == "SPY"
    assert body["positions"][0]["symbol"] == "AAPL"
    assert body["summary"]["invested"] == 1000.0
    assert [row["symbol"] for row in body["transactions"]] == ["AAPL"]
    assert [row["symbol"] for row in body["splits"]] == ["AAPL"]


def test_shared_portfolio_carries_the_share_stealth_setting(user):
    token = client_for(user).post(
        SHARE_URL, {"hide_money": True}, format="json"
    ).json()["token"]

    response = APIClient().get(_shared_url(token))

    assert response.status_code == 200
    assert response.json()["hide_money"] is True


def test_shared_portfolio_unknown_token_is_not_found():
    response = APIClient().get(_shared_url(uuid.uuid4()))

    assert response.status_code == 404


def test_shared_portfolio_accepts_a_benchmark(user, fake_batches):
    _trade(user)
    token = client_for(user).post(SHARE_URL, {}, format="json").json()["token"]

    response = APIClient().get(_shared_url(token), {"benchmark": "VOO"})

    assert response.status_code == 200
    assert response.json()["benchmark"] == "VOO"


def test_shared_portfolio_rejects_an_unknown_benchmark(
    user, fake_batches, monkeypatch
):
    def eod_without_unknown(symbols, start, end):
        return {
            symbol: [("2024-01-02", 100.0, 100.0), ("2024-06-03", 120.0, 120.0)]
            for symbol in symbols
            if symbol != "NOPE"
        }

    monkeypatch.setattr(
        financial_data_service, "get_eod_daily_batch", eod_without_unknown
    )
    _trade(user)
    token = client_for(user).post(SHARE_URL, {}, format="json").json()["token"]

    response = APIClient().get(_shared_url(token), {"benchmark": "NOPE"})

    assert response.status_code == 400
    assert response.json()["error"] == "unknown benchmark"
