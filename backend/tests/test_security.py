import asyncio
import os
import sys
import tempfile
import uuid
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient
from jose import jwt

# Configure isolated temporary database & strong test secret before importing app
_TEST_DIR = Path(tempfile.mkdtemp(prefix="brotherhood_sec_test_"))
_BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

os.environ["ENVIRONMENT"] = "development"
os.environ["DATABASE_URL"] = f"sqlite:///{(_TEST_DIR / 'sec_test.db').as_posix()}"
os.environ["SECRET_KEY"] = "test-suite-strong-secret-key-at-least-48-characters-long-999"
os.environ["ADMIN_SEED_NAME"] = "Super Admin Test"
os.environ["ADMIN_SEED_USERNAME"] = "superadmin_test"
os.environ["ADMIN_SEED_EMAIL"] = "superadmin@brotherhoodschool.edu.in"
os.environ["ADMIN_SEED_PASSWORD"] = "Str0ng!AdminPass#2026"
os.environ["FRONTEND_URL"] = "https://brotherhoodschool.edu.in"
os.environ["LOGIN_ALERT_EMAIL"] = "info@brotherhoodschool.edu.in"

from app.core.config import Settings, _KNOWN_INSECURE_SECRET  # noqa: E402
from app.core.rate_limit import rate_limiter  # noqa: E402
from app.database.base import Base  # noqa: E402
from app.database.connection import engine  # noqa: E402
from app.main import app, startup_db_setup  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_isolated_db():
    async def _init():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
            await conn.run_sync(Base.metadata.create_all)
        await startup_db_setup()

    asyncio.run(_init())
    yield
    asyncio.run(engine.dispose())


@pytest.fixture(autouse=True)
def clear_rate_limits():
    asyncio.run(rate_limiter.reset())


def _run(coro):
    return asyncio.run(coro)


def test_production_config_rejects_weak_or_known_secret():
    with pytest.raises(RuntimeError):
        Settings(ENVIRONMENT="production", SECRET_KEY=_KNOWN_INSECURE_SECRET).validate_production_safety()
    with pytest.raises(RuntimeError):
        Settings(ENVIRONMENT="production", SECRET_KEY="too-short").validate_production_safety()
    Settings(
        ENVIRONMENT="production",
        SECRET_KEY="a" * 40,
    ).validate_production_safety()

    neon_async_url = Settings(
        DATABASE_URL="postgresql://user:pass@ep-test-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
    ).ASYNC_DATABASE_URL
    assert neon_async_url.startswith("postgresql+asyncpg://")
    assert "sslmode=" not in neon_async_url
    assert "channel_binding=" not in neon_async_url
    assert "ssl=require" in neon_async_url


def test_unauthenticated_endpoints_require_auth():
    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            protected = [
                ("POST", "/api/events/"),
                ("PUT", f"/api/events/{uuid.uuid4()}/"),
                ("DELETE", f"/api/events/{uuid.uuid4()}/"),
                ("POST", "/api/announcements/"),
                ("POST", "/api/latest-news/"),
                ("POST", "/api/teachers/"),
                ("POST", "/api/student-achievements/"),
                ("PUT", "/api/student-achievements/reorder/"),
                ("POST", "/api/school-uniforms/"),
                ("POST", "/api/student-houses/"),
                ("POST", "/api/student-leaders/"),
                ("POST", "/api/gallery-images/"),
                ("POST", "/api/vacancies/"),
                ("POST", "/api/pages/"),
                ("PUT", "/api/settings/"),
                ("POST", "/api/media/upload/"),
                ("GET", "/api/admission-queries/"),
                ("GET", "/api/admission-queries/export/csv/"),
                ("GET", "/api/contact-messages/"),
                ("GET", "/api/contact-messages/export/csv/"),
                ("GET", "/api/job-applications/"),
                ("GET", "/api/auth/users/"),
                ("GET", "/api/auth/alert-config/"),
                ("POST", "/api/auth/logout/"),
                ("POST", "/api/auth/change-password/"),
            ]
            for method, path in protected:
                resp = await client.request(method, path, json={})
                assert resp.status_code == 401, f"{method} {path} returned {resp.status_code}"

    _run(_case())


def test_default_admin123_rejected():
    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            resp = await client.post(
                "/api/auth/token/",
                json={"email": "admin@brotherhoodschool.edu.in", "password": "admin123"},
            )
            assert resp.status_code == 401

    _run(_case())


def test_jwt_type_separation_rotation_logout_and_login_alert(monkeypatch):
    sent_alerts = []

    async def _fake_alert(**kwargs):
        sent_alerts.append(kwargs)
        return True

    import app.auth.services as auth_services_mod
    monkeypatch.setattr(auth_services_mod, "send_login_alert_email", _fake_alert)

    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            login = await client.post(
                "/api/auth/token/",
                json={
                    "email": "superadmin@brotherhoodschool.edu.in",
                    "password": "Str0ng!AdminPass#2026",
                },
            )
            assert login.status_code == 200
            tokens = login.json()
            assert tokens["access"] != tokens["refresh"]
            assert len(sent_alerts) == 1
            assert sent_alerts[0]["admin_email"] == "superadmin@brotherhoodschool.edu.in"
            assert sent_alerts[0]["admin_name"] == "Super Admin Test"

            # Refresh token must NOT work as Bearer access token
            r1 = await client.get(
                "/api/auth/profile/",
                headers={"Authorization": f"Bearer {tokens['refresh']}"},
            )
            assert r1.status_code == 401

            # Access token must NOT work on /refresh/
            r2 = await client.post(
                "/api/auth/refresh/",
                json={"refresh": tokens["access"]},
            )
            assert r2.status_code == 401

            # Forged token with wrong secret must fail
            forged = jwt.encode(
                {"sub": "superadmin@brotherhoodschool.edu.in", "type": "access", "ver": 0},
                "wrong-secret",
                algorithm="HS256",
            )
            r3 = await client.get(
                "/api/auth/profile/",
                headers={"Authorization": f"Bearer {forged}"},
            )
            assert r3.status_code == 401

            # Valid refresh rotates tokens
            refreshed = await client.post(
                "/api/auth/refresh/",
                json={"refresh": tokens["refresh"]},
            )
            assert refreshed.status_code == 200
            new_tokens = refreshed.json()
            assert new_tokens["refresh"] != tokens["refresh"]

            # Logout revokes active access + refresh tokens immediately
            out = await client.post(
                "/api/auth/logout/",
                headers={"Authorization": f"Bearer {new_tokens['access']}"},
            )
            assert out.status_code == 200

            after_logout_profile = await client.get(
                "/api/auth/profile/",
                headers={"Authorization": f"Bearer {new_tokens['access']}"},
            )
            assert after_logout_profile.status_code == 401

            after_logout_refresh = await client.post(
                "/api/auth/refresh/",
                json={"refresh": new_tokens["refresh"]},
            )
            assert after_logout_refresh.status_code == 401

    _run(_case())


def test_rbac_admin_access_add_delete_and_strong_password_policy():
    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            admin_login = await client.post(
                "/api/auth/token/",
                json={
                    "email": "superadmin@brotherhoodschool.edu.in",
                    "password": "Str0ng!AdminPass#2026",
                },
            )
            admin_token = admin_login.json()["access"]

            # Weak password rejected
            weak = await client.post(
                "/api/auth/users/",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={
                    "name": "Editor One",
                    "email": "editor1@brotherhoodschool.edu.in",
                    "password": "password",
                    "role": "Editor",
                },
            )
            assert weak.status_code == 422

            # Create Editor staff account using name, email, password
            created = await client.post(
                "/api/auth/users/",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={
                    "name": "Editor One",
                    "email": "editor1@brotherhoodschool.edu.in",
                    "password": "Ed1tor!Pass#2026",
                    "role": "Editor",
                },
            )
            assert created.status_code == 201
            ed_id = created.json()["id"]
            assert created.json()["name"] == "Editor One"

            ed_login = await client.post(
                "/api/auth/token/",
                json={"email": "editor1@brotherhoodschool.edu.in", "password": "Ed1tor!Pass#2026"},
            )
            assert ed_login.status_code == 200
            ed_token = ed_login.json()["access"]

            # Editor cannot list/create/delete admin users (Super Admin only)
            forbidden = await client.get(
                "/api/auth/users/",
                headers={"Authorization": f"Bearer {ed_token}"},
            )
            assert forbidden.status_code == 403

            # Super Admin can delete another admin account
            deleted = await client.delete(
                f"/api/auth/users/{ed_id}/",
                headers={"Authorization": f"Bearer {admin_token}"},
            )
            assert deleted.status_code == 200

            # Deleted admin cannot log in anymore
            ed_after = await client.post(
                "/api/auth/token/",
                json={"email": "editor1@brotherhoodschool.edu.in", "password": "Ed1tor!Pass#2026"},
            )
            assert ed_after.status_code == 401

            # Unauthenticated Gatekeeper register-admin MUST be blocked with 403 once any Super Admin exists!
            unauth_gk = await client.post(
                "/api/auth/register-admin/",
                json={
                    "name": "Attacker Admin",
                    "email": "attacker@evil.example.com",
                    "password": "Gate!AdminPass#2026",
                },
            )
            assert unauth_gk.status_code == 403

            # Bootstrap status reports false once an admin exists
            boot = await client.get("/api/auth/bootstrap-status/")
            assert boot.status_code == 200
            assert boot.json()["bootstrap_required"] is False

            # Authenticated Super Admin calling register-admin succeeds (with validation)
            weak_gk = await client.post(
                "/api/auth/register-admin/",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={
                    "name": "Weak Admin",
                    "email": "weak_gk@brotherhoodschool.edu.in",
                    "password": "password",
                },
            )
            assert weak_gk.status_code == 422

            dup_gk = await client.post(
                "/api/auth/register-admin/",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={
                    "name": "Duplicate Admin",
                    "email": "superadmin@brotherhoodschool.edu.in",
                    "password": "Gate!AdminPass#2026",
                },
            )
            assert dup_gk.status_code == 400

            gk_ok = await client.post(
                "/api/auth/register-admin/",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={
                    "name": "Sanjay Admin",
                    "email": "gatekeeper_admin@brotherhoodschool.edu.in",
                    "password": "Gate!AdminPass#2026",
                },
            )
            assert gk_ok.status_code == 201
            gk_tokens = gk_ok.json()
            assert gk_tokens["access"] and gk_tokens["refresh"]

            # Verify stored name, email, and role in profile + ability to sign in cleanly
            gk_prof = await client.get(
                "/api/auth/profile/",
                headers={"Authorization": f"Bearer {gk_tokens['access']}"},
            )
            assert gk_prof.status_code == 200
            assert gk_prof.json()["name"] == "Sanjay Admin"
            assert gk_prof.json()["email"] == "gatekeeper_admin@brotherhoodschool.edu.in"

            gk_login = await client.post(
                "/api/auth/token/",
                json={
                    "email": "gatekeeper_admin@brotherhoodschool.edu.in",
                    "password": "Gate!AdminPass#2026",
                },
            )
            assert gk_login.status_code == 200

            # Clean up temporary gatekeeper test user using original Super Admin
            gk_id = gk_prof.json()["id"]
            await client.delete(
                f"/api/auth/users/{gk_id}/",
                headers={"Authorization": f"Bearer {admin_token}"},
            )

    _run(_case())


def test_upload_validation_blocks_xss_spoof_and_oversized():
    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            login = await client.post(
                "/api/auth/token/",
                json={
                    "email": "superadmin@brotherhoodschool.edu.in",
                    "password": "Str0ng!AdminPass#2026",
                },
            )
            tok = login.json()["access"]
            headers = {"Authorization": f"Bearer {tok}"}

            # Block SVG XSS
            r_svg = await client.post(
                "/api/media/upload/",
                headers=headers,
                files={"file": ("evil.svg", b"<svg onload=alert(1)></svg>", "image/svg+xml")},
            )
            assert r_svg.status_code == 400

            # Block HTML spoofed as .jpg
            r_spoof = await client.post(
                "/api/media/upload/",
                headers=headers,
                files={"file": ("payload.jpg", b"<html><script>alert(1)</script></html>", "image/jpeg")},
            )
            assert r_spoof.status_code == 400

            # Block oversized > 5MB
            huge = b"\x89PNG\r\n\x1a\n" + (b"0" * (5 * 1024 * 1024 + 100))
            r_big = await client.post(
                "/api/media/upload/",
                headers=headers,
                files={"file": ("big.png", huge, "image/png")},
            )
            assert r_big.status_code == 413

            # Allow valid PNG header
            valid_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
            r_ok = await client.post(
                "/api/media/upload/",
                headers=headers,
                files={"file": ("valid.png", valid_png, "image/png")},
            )
            assert r_ok.status_code == 200
            assert r_ok.json()["url"].endswith(".png")

    _run(_case())


def test_csv_injection_open_redirect_and_url_validation():
    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            login = await client.post(
                "/api/auth/token/",
                json={
                    "email": "superadmin@brotherhoodschool.edu.in",
                    "password": "Str0ng!AdminPass#2026",
                },
            )
            tok = login.json()["access"]
            headers = {"Authorization": f"Bearer {tok}"}

            # Submit enquiry with formula payload
            adm = await client.post(
                "/api/admissions/",
                json={
                    "student_name": "=CMD|' /C calc'!A0",
                    "parent_name": "+SUM(1,2)",
                    "phone": "9884204848",
                    "class_applied": "Class I",
                    "message": "@HYPERLINK(\"http://evil\")",
                },
            )
            assert adm.status_code == 201
            assert adm.json()["status"] == "New"

            csv_resp = await client.get("/api/admissions/export/csv/", headers=headers)
            assert csv_resp.status_code == 200
            csv_text = csv_resp.text
            assert "'=CMD" in csv_text
            assert "'+SUM" in csv_text
            assert "'@HYPERLINK" in csv_text

            # Reject javascript: URL in event registration_link
            bad_news = await client.post(
                "/api/latest-news/",
                headers=headers,
                json={
                    "title": "Latest Update",
                    "news_date": "2026-12-18",
                    "image": "javascript:alert(1)",
                },
            )
            assert bad_news.status_code == 422

            bad_ev = await client.post(
                "/api/events/",
                headers=headers,
                json={
                    "title": "Sports Day",
                    "description": "Annual meet",
                    "event_date": "2026-08-15",
                    "registration_link": "javascript:alert(1)",
                },
            )
            assert bad_ev.status_code == 422

            # Reject javascript: URL in job application resume
            vac = await client.post(
                "/api/vacancies/",
                headers=headers,
                json={
                    "title": "Math Teacher",
                    "description": "Teach math",
                    "department": "Mathematics",
                    "status": "Open",
                },
            )
            assert vac.status_code == 201
            vid = vac.json()["id"]

            bad_app = await client.post(
                "/api/job-applications/",
                json={
                    "name": "Applicant",
                    "email": "app@example.com",
                    "phone": "9884204848",
                    "vacancy_id": vid,
                    "resume": "javascript:alert(document.cookie)",
                },
            )
            assert bad_app.status_code == 422

            good_app = await client.post(
                "/api/job-applications/",
                json={
                    "name": "Applicant",
                    "email": "app@example.com",
                    "phone": "9884204848",
                    "vacancy_id": vid,
                    "resume": "https://res.cloudinary.com/demo/resume.pdf",
                },
            )
            assert good_app.status_code == 201
            aid = good_app.json()["id"]

            dl = await client.get(f"/api/job-applications/{aid}/download/", headers=headers)
            assert dl.status_code == 200
            assert dl.json()["resume_url"] == "https://res.cloudinary.com/demo/resume.pdf"

    _run(_case())


def test_rate_limiting_and_cors_and_security_headers():
    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            # CORS blocks untrusted origin
            evil_opt = await client.options(
                "/api/events/",
                headers={
                    "Origin": "https://evil.example.com",
                    "Access-Control-Request-Method": "DELETE",
                },
            )
            assert "access-control-allow-origin" not in evil_opt.headers

            # CORS allows configured school domain
            good_opt = await client.options(
                "/api/events/",
                headers={
                    "Origin": "https://brotherhoodschool.edu.in",
                    "Access-Control-Request-Method": "GET",
                },
            )
            assert good_opt.headers.get("access-control-allow-origin") == "https://brotherhoodschool.edu.in"

            # Security headers present on health check
            health = await client.get("/health")
            assert health.status_code == 200
            assert health.headers.get("x-content-type-options") == "nosniff"
            assert health.headers.get("x-frame-options") == "DENY"
            assert health.headers.get("referrer-policy") == "strict-origin-when-cross-origin"

            # Brute-force login rate limiting triggers 429
            statuses = []
            for _ in range(11):
                r = await client.post(
                    "/api/auth/token/",
                    json={"email": "nonexistent@brotherhoodschool.edu.in", "password": "wrong"},
                )
                statuses.append(r.status_code)
            assert 429 in statuses

    _run(_case())


def test_60_concurrent_readers_and_3_admin_writers():
    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            login = await client.post(
                "/api/auth/token/",
                json={
                    "email": "superadmin@brotherhoodschool.edu.in",
                    "password": "Str0ng!AdminPass#2026",
                },
            )
            tok = login.json()["access"]
            auth_headers = {"Authorization": f"Bearer {tok}"}

            read_paths = [
                "/api/events/",
                "/api/announcements/",
                "/api/teachers/",
                "/api/student-achievements/",
            ]
            read_tasks = [client.get(read_paths[i % len(read_paths)]) for i in range(60)]
            write_tasks = [
                client.post(
                    "/api/events/",
                    headers=auth_headers,
                    json={
                        "title": f"Concurrent Event {idx}",
                        "description": "Concurrency check",
                        "event_date": "2026-09-01",
                    },
                )
                for idx in range(3)
            ]
            responses = await asyncio.gather(*(read_tasks + write_tasks))
            read_codes = [r.status_code for r in responses[:60]]
            write_codes = [r.status_code for r in responses[60:]]
            assert all(c == 200 for c in read_codes), f"Read failure codes: {set(read_codes)}"
            assert all(c == 201 for c in write_codes), f"Write failure codes: {set(write_codes)}"

    _run(_case())


def test_full_endpoint_security_matrix_and_attack_vectors():
    """Verify every backend route, RBAC boundary, input bound, XSS/SQLi safety, and spoof defenses."""

    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            login = await client.post(
                "/api/auth/token/",
                json={
                    "email": "superadmin@brotherhoodschool.edu.in",
                    "password": "Str0ng!AdminPass#2026",
                },
            )
            assert login.status_code == 200
            admin_token = login.json()["access"]
            auth_h = {"Authorization": f"Bearer {admin_token}"}

            # 1. Verify ALL public GET endpoints return 200 and include CSP + nosniff headers
            public_gets = [
                "/health",
                "/api/version",
                "/api/v1/version",
                "/api/auth/bootstrap-status/",
                "/api/announcements/",
                "/api/alerts/",
                "/api/latest-news/",
                "/api/events/",
                "/api/teachers/",
                "/api/student-achievements/",
                "/api/school-uniforms/",
                "/api/student-houses/",
                "/api/student-leaders/",
                "/api/gallery-images/",
                "/api/vacancies/",
                "/api/settings/",
                "/api/pages/",
            ]
            for path in public_gets:
                r = await client.get(path)
                assert r.status_code == 200, f"GET {path} returned {r.status_code}"
                assert r.headers.get("x-content-type-options") == "nosniff"
                if path.startswith("/api"):
                    assert r.headers.get("content-security-policy") == "default-src 'none'; frame-ancestors 'none'"

            # 2. Verify private/PII GET & CSV & user endpoints reject unauthenticated requests (401)
            private_gets = [
                "/api/auth/profile/",
                "/api/auth/users/",
                "/api/auth/alert-config/",
                "/api/admission-queries/",
                "/api/admissions/",
                "/api/admission-queries/export/csv/",
                "/api/contact-messages/",
                "/api/contact/",
                "/api/contact-messages/export/csv/",
                "/api/job-applications/",
            ]
            for path in private_gets:
                r = await client.get(path)
                assert r.status_code == 401, f"Unauthenticated GET {path} returned {r.status_code}"

            # 3. Verify all PUT/DELETE mutations reject unauthenticated requests (401)
            fake_id = str(uuid.uuid4())
            unauth_mutations = [
                ("PUT", f"/api/announcements/{fake_id}/"),
                ("DELETE", f"/api/announcements/{fake_id}/"),
                ("PUT", f"/api/latest-news/{fake_id}/"),
                ("DELETE", f"/api/latest-news/{fake_id}/"),
                ("PUT", f"/api/events/{fake_id}/"),
                ("DELETE", f"/api/events/{fake_id}/"),
                ("PUT", f"/api/teachers/{fake_id}/"),
                ("DELETE", f"/api/teachers/{fake_id}/"),
                ("PUT", f"/api/student-achievements/{fake_id}/"),
                ("DELETE", f"/api/student-achievements/{fake_id}/"),
                ("PUT", f"/api/school-uniforms/{fake_id}/"),
                ("DELETE", f"/api/school-uniforms/{fake_id}/"),
                ("PUT", f"/api/student-houses/{fake_id}/"),
                ("DELETE", f"/api/student-houses/{fake_id}/"),
                ("PUT", f"/api/student-leaders/{fake_id}/"),
                ("DELETE", f"/api/student-leaders/{fake_id}/"),
                ("PUT", f"/api/gallery-images/{fake_id}/"),
                ("DELETE", f"/api/gallery-images/{fake_id}/"),
                ("PUT", f"/api/vacancies/{fake_id}/"),
                ("DELETE", f"/api/vacancies/{fake_id}/"),
                ("PUT", f"/api/pages/{fake_id}/"),
                ("DELETE", f"/api/pages/{fake_id}/"),
                ("PUT", f"/api/admission-queries/{fake_id}/"),
                ("DELETE", f"/api/admission-queries/{fake_id}/"),
                ("PUT", f"/api/contact-messages/{fake_id}/"),
                ("DELETE", f"/api/contact-messages/{fake_id}/"),
                ("PUT", f"/api/job-applications/{fake_id}/"),
                ("DELETE", f"/api/job-applications/{fake_id}/"),
            ]
            for method, path in unauth_mutations:
                r = await client.request(method, path, json={})
                assert r.status_code == 401, f"Unauthenticated {method} {path} returned {r.status_code}"

            # 4. Verify Editor RBAC cannot call Super Admin user/alert endpoints (403)
            ed_res = await client.post(
                "/api/auth/users/",
                headers=auth_h,
                json={
                    "name": "Audit Editor",
                    "email": "audit_editor@brotherhoodschool.edu.in",
                    "password": "Ed1tor!AuditPass#26",
                    "role": "Editor",
                },
            )
            assert ed_res.status_code == 201
            ed_id = ed_res.json()["id"]
            ed_tok = (
                await client.post(
                    "/api/auth/token/",
                    json={"email": "audit_editor@brotherhoodschool.edu.in", "password": "Ed1tor!AuditPass#26"},
                )
            ).json()["access"]
            ed_h = {"Authorization": f"Bearer {ed_tok}"}

            for method, path, body in [
                ("GET", "/api/auth/users/", None),
                ("POST", "/api/auth/users/", {"name": "X", "email": "x@x.com", "password": "Str0ng!Pass#26"}),
                ("DELETE", f"/api/auth/users/{ed_id}/", None),
                ("GET", "/api/auth/alert-config/", None),
                ("POST", "/api/auth/register-admin/", {"name": "X", "email": "x2@x.com", "password": "Str0ng!Pass#26"}),
            ]:
                r = await client.request(method, path, headers=ed_h, json=body)
                assert r.status_code == 403, f"Editor {method} {path} should be 403, got {r.status_code}"

            # 5. End-to-end authenticated CRUD verification across newer modules
            # 5a. Latest News CRUD
            ln = await client.post(
                "/api/latest-news/",
                headers=ed_h,
                json={
                    "title": "Security Audit Highlight",
                    "summary": "Verified news flow",
                    "category": "School News",
                    "news_date": "2026-12-18",
                    "status": "Published",
                },
            )
            assert ln.status_code == 201
            ln_id = ln.json()["id"]
            assert (await client.put(f"/api/latest-news/{ln_id}/", headers=ed_h, json={"title": "Updated News"})).status_code == 200
            assert (await client.delete(f"/api/latest-news/{ln_id}/", headers=ed_h)).status_code == 200

            # 5b. School House CRUD with wing + captain + vice captain
            house = await client.post(
                "/api/student-houses/",
                headers=ed_h,
                json={
                    "name": "Audit House",
                    "motto": "Integrity First",
                    "wing": "Secondary",
                    "captain": "Student A",
                    "captain_class": "Class XII - A",
                    "vice_captain": "Student B",
                    "vice_captain_class": "Class XI - B",
                    "points": 120,
                },
            )
            assert house.status_code == 201
            house_id = house.json()["id"]
            assert house.json()["captain"] == "Student A"
            assert (await client.delete(f"/api/student-houses/{house_id}/", headers=ed_h)).status_code == 200

            # 5c. Nested Gallery path + Pages gallery-folders-config CRUD
            gal = await client.post(
                "/api/gallery-images/",
                headers=ed_h,
                json={
                    "title": "Annual Day Stage",
                    "description": "Stage performance",
                    "category": "Annual Day / Annual Day 2026",
                    "image": "https://res.cloudinary.com/demo/stage.jpg",
                },
            )
            assert gal.status_code == 201
            gal_id = gal.json()["id"]
            assert (await client.delete(f"/api/gallery-images/{gal_id}/", headers=ed_h)).status_code == 200

            # 5d. Contact submission + CSV formula injection defense
            cm = await client.post(
                "/api/contact/",
                json={
                    "name": "=1+1",
                    "phone": "9884204848",
                    "subject": "Inquiry",
                    "message": "-2+3;cmd",
                },
            )
            assert cm.status_code == 201
            cm_id = cm.json()["id"]
            cm_csv = await client.get("/api/contact-messages/export/csv/", headers=ed_h)
            assert cm_csv.status_code == 200
            assert "'=1+1" in cm_csv.text
            assert "'-2+3" in cm_csv.text
            assert (await client.delete(f"/api/contact-messages/{cm_id}/", headers=ed_h)).status_code == 200

            # 5e. Student Achievements POST at pos=1 + reorder (regression test for SQLite UUID StaleDataError)
            ach = await client.post(
                "/api/student-achievements/",
                headers=ed_h,
                json={
                    "title": "Athletics - Test Runner",
                    "description": "Under-17 100m",
                    "category": "sports",
                    "student_name": "Test Runner",
                    "award": "Gold",
                    "grade": "Sports & Athletics",
                    "sort_order": 1,
                },
            )
            assert ach.status_code == 201
            ach_id = ach.json()["id"]
            reord = await client.put(
                "/api/student-achievements/reorder/",
                headers=ed_h,
                json={
                    "items": [
                        {
                            "id": ach_id,
                            "title": "Athletics - Test Runner",
                            "description": "Under-17 100m",
                            "category": "sports",
                            "student_name": "Test Runner",
                            "award": "Gold",
                            "grade": "Sports & Athletics",
                            "sort_order": 1,
                        }
                    ]
                },
            )
            assert reord.status_code == 200
            assert (await client.delete(f"/api/student-achievements/{ach_id}/", headers=ed_h)).status_code == 200

            # 6. Attack vector tests: obfuscated XSS schemes, SQLi payloads, invalid UUIDs, oversized bounds
            for bad_url in [
                "java\nscript:alert(1)",
                "javascript\t:alert(1)",
                "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
                "//evil.example.com/phish.jpg",
                "vbscript:msgbox(1)",
            ]:
                bad_r = await client.post(
                    "/api/events/",
                    headers=ed_h,
                    json={
                        "title": "Bad Link Event",
                        "description": "Desc",
                        "event_date": "2026-12-20",
                        "cover_image": bad_url,
                    },
                )
                assert bad_r.status_code == 422, f"Unsafe URL '{bad_url!r}' was accepted!"

            # Unbounded announcement payload rejected
            too_long = await client.post(
                "/api/announcements/",
                headers=ed_h,
                json={"title": "A" * 500, "message": "Hello"},
            )
            assert too_long.status_code == 422

            # SQLi string in teacher search / admission message does not error or leak
            sqli_r = await client.get("/api/teachers/", params={"subject": "' OR 1=1 --; DROP TABLE teachers;"})
            assert sqli_r.status_code == 200

            # Invalid UUID on endpoints returns 404/422 cleanly, never 500
            for bad_path in ["/api/events/not-a-uuid/", "/api/latest-news/not-a-uuid/", "/api/student-houses/not-a-uuid/"]:
                r_inv = await client.get(bad_path)
                assert r_inv.status_code in (404, 422)

            # 7. X-Forwarded-For left-side spoofing cannot bypass login rate limit
            await rate_limiter.reset()
            spoof_codes = []
            for i in range(12):
                r_spoof = await client.post(
                    "/api/auth/token/",
                    headers={"X-Forwarded-For": f"10.0.0.{i + 1}, 203.0.113.50"},
                    json={"email": "nobody@brotherhoodschool.edu.in", "password": "wrong"},
                )
                spoof_codes.append(r_spoof.status_code)
            assert 429 in spoof_codes, "Left-most X-Forwarded-For spoofing bypassed rate limit!"

            # Invalid S3 object keys must be rejected cleanly (no path traversal)
            r_bad_s3 = await client.get("/api/media/s3/..etc..passwd")
            assert r_bad_s3.status_code == 400
            r_missing_s3 = await client.get(f"/api/media/s3/{uuid.uuid4()}.png")
            assert r_missing_s3.status_code == 404

            # Cleanup Audit Editor
            assert (await client.delete(f"/api/auth/users/{ed_id}/", headers=auth_h)).status_code == 200

    _run(_case())


def test_analytics_security_and_tracking():
    async def _case():
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://testserver") as client:
            # 1. Summary endpoint requires authentication
            unauth = await client.get("/api/analytics/summary/")
            assert unauth.status_code == 401

            # 2. Invalid paths rejected; /admin excluded
            bad_path = await client.post(
                "/api/analytics/track/",
                json={"path": "no-leading-slash", "visitor_id": "v-test-1234"},
            )
            assert bad_path.status_code == 422

            admin_skip = await client.post(
                "/api/analytics/track/",
                json={"path": "/admin", "visitor_id": "v-test-1234"},
            )
            assert admin_skip.status_code == 202
            assert admin_skip.json().get("tracked") is False

            # 3. Track valid visits
            for p, vid in [
                ("/", "visitor-a1"),
                ("/gallery", "visitor-a1"),
                ("/", "visitor-b2"),
                ("/admissions", "visitor-b2"),
            ]:
                r = await client.post(
                    "/api/analytics/track/",
                    json={"path": p, "visitor_id": vid, "device_type": "Desktop"},
                )
                assert r.status_code == 202
                assert r.json().get("tracked") is True

            # 4. Authenticated admin can read analytics summary
            login = await client.post(
                "/api/auth/token/",
                json={
                    "email": "superadmin@brotherhoodschool.edu.in",
                    "password": "Str0ng!AdminPass#2026",
                },
            )
            assert login.status_code == 200
            token = login.json()["access"]
            summary_resp = await client.get(
                "/api/analytics/summary/",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert summary_resp.status_code == 200
            data = summary_resp.json()
            assert data["total_visits"] >= 4
            assert data["unique_visitors"] >= 2
            assert any(item["path"] == "/" and item["visits"] >= 2 for item in data["top_pages"])
            assert not any(item["path"].startswith("/admin") for item in data["top_pages"])

    _run(_case())
