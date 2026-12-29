from django.urls import path

from . import views

urlpatterns = [
    # No trailing slash: APPEND_SLASH would 301 a POST and fetch follows a 301
    # as a GET, turning it into a 405.
    path("transactions", views.transactions, name="portfolio_transactions"),
    path(
        "transactions/delete",
        views.delete_transaction,
        name="portfolio_transaction_delete",
    ),
    path("splits", views.splits, name="portfolio_splits"),
    path(
        "splits/delete",
        views.delete_split,
        name="portfolio_split_delete",
    ),
    path("analysis", views.analysis_view, name="portfolio_analysis"),
    path("import", views.import_transactions, name="portfolio_import"),
    path("share", views.share_view, name="portfolio_share"),
    path(
        "shared/<uuid:token>",
        views.shared_portfolio,
        name="portfolio_shared",
    ),
]
