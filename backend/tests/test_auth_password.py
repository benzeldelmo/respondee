UNI = "ana@g.batstate-u.edu.ph"
BODY = {"email": UNI, "password": "longpass1", "name": "Ana"}


def test_signup_then_login(client):
    r = client.post("/api/auth/signup", json=BODY)
    assert r.status_code == 200 and r.json()["token"]
    r = client.post("/api/auth/login", json={"email": UNI, "password": "longpass1"})
    assert r.status_code == 200


def test_login_errors_are_identical(client):
    client.post("/api/auth/signup", json=BODY)
    wrong = client.post("/api/auth/login", json={"email": UNI, "password": "nope"})
    unknown = client.post("/api/auth/login", json={"email": "bo@g.batstate-u.edu.ph", "password": "nope"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_non_university_email_refused(client):
    r = client.post("/api/auth/signup", json={**BODY, "email": "ana@gmail.com"})
    assert r.status_code in (400, 403)


def test_duplicate_signup_409(client):
    client.post("/api/auth/signup", json=BODY)
    assert client.post("/api/auth/signup", json=BODY).status_code == 409


def test_short_password_422(client):
    assert client.post("/api/auth/signup", json={**BODY, "password": "short"}).status_code == 422


def test_forgot_same_response_for_unknown_email(client):
    a = client.post("/api/auth/forgot", json={"email": "nobody@g.batstate-u.edu.ph"})
    assert a.status_code == 200 and "reset_link" not in a.json()


def test_reset_changes_password_and_ends_sessions(client):
    old = client.post("/api/auth/signup", json=BODY).json()["token"]
    link = client.post("/api/auth/forgot", json={"email": UNI}).json()["reset_link"]
    token = link.split("token=")[1]
    assert client.post("/api/auth/reset", json={"token": token, "password": "newpass123"}).status_code == 200
    assert client.get("/api/me", headers={"Authorization": f"Bearer {old}"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": UNI, "password": "newpass123"}).status_code == 200
    assert client.post("/api/auth/reset", json={"token": token, "password": "again1234"}).status_code == 400
