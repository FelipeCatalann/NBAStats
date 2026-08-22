import main


def test_cron_unconfigured(client, monkeypatch):
    monkeypatch.delenv("CRON_TOKEN", raising=False)
    resp = client.get("/api/cron/refresh")
    assert resp.status_code == 403


def test_cron_requires_token(client, monkeypatch):
    monkeypatch.setenv("CRON_TOKEN", "secret123")
    resp = client.get("/api/cron/refresh")
    assert resp.status_code == 403


def test_cron_rejects_wrong_token(client, monkeypatch):
    monkeypatch.setenv("CRON_TOKEN", "secret123")
    resp = client.get("/api/cron/refresh", headers={"X-Cron-Token": "wrong"})
    assert resp.status_code == 403


def test_cron_success(client, monkeypatch):
    monkeypatch.setenv("CRON_TOKEN", "secret123")
    monkeypatch.setattr(main, "refresh_all", lambda: None)
    resp = client.get("/api/cron/refresh", headers={"X-Cron-Token": "secret123"})
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
    assert "elapsed_s" in resp.json()


def test_cron_already_running(client, monkeypatch):
    monkeypatch.setenv("CRON_TOKEN", "secret123")
    monkeypatch.setattr(main, "refresh_all", lambda: None)
    main.refresh_lock.acquire(blocking=False)
    try:
        resp = client.get("/api/cron/refresh", headers={"X-Cron-Token": "secret123"})
        assert resp.status_code == 200
        assert resp.json()["status"] == "already_running"
    finally:
        main.refresh_lock.release()


def test_cron_oidc_required_valid(client, monkeypatch):
    monkeypatch.setenv("CRON_TOKEN", "secret123")
    monkeypatch.setenv("CRON_REQUIRE_OIDC", "1")
    monkeypatch.setattr(main, "refresh_all", lambda: None)
    monkeypatch.setattr(main, "_verify_oidc_token", lambda token, audience: True)
    resp = client.get(
        "/api/cron/refresh",
        headers={"X-Cron-Token": "secret123", "Authorization": "Bearer valid.jwt.token"},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_cron_oidc_required_invalid(client, monkeypatch):
    monkeypatch.setenv("CRON_TOKEN", "secret123")
    monkeypatch.setenv("CRON_REQUIRE_OIDC", "1")
    monkeypatch.setattr(main, "_verify_oidc_token", lambda token, audience: False)
    resp = client.get(
        "/api/cron/refresh",
        headers={"X-Cron-Token": "secret123", "Authorization": "Bearer bad.token"},
    )
    assert resp.status_code == 401


def test_cron_oidc_required_missing_header(client, monkeypatch):
    monkeypatch.setenv("CRON_TOKEN", "secret123")
    monkeypatch.setenv("CRON_REQUIRE_OIDC", "1")
    resp = client.get("/api/cron/refresh", headers={"X-Cron-Token": "secret123"})
    assert resp.status_code == 401
