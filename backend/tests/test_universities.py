from app import universities
from conftest import h, signup

BSU = "Batangas State University – The National Engineering University"


def test_lookup_batstateu_subdomain(client):
    r = client.post("/api/universities/lookup", json={"email": "ana@g.batstate-u.edu.ph"})
    assert r.status_code == 200
    assert r.json() == {"recognized": True, "domain": "batstate-u.edu.ph", "name": BSU, "short": "BatStateU",
                        "logo": "/logos/batstateu.png", "official": False}


def test_lookup_unrecognized_and_non_university(client):
    r = client.post("/api/universities/lookup", json={"email": "bo@dlsu.edu.ph"})
    assert r.json()["recognized"] is False and r.json()["domain"] == "dlsu.edu.ph"
    assert client.post("/api/universities/lookup", json={"email": "bo@gmail.com"}).status_code == 400


def test_unrecognized_university_cannot_sign_up(client):
    r = client.post("/api/signup", json={"email": "bo@dlsu.edu.ph", "name": "Bo"})
    assert r.status_code == 403 and "isn't on Respondee yet" in r.json()["detail"]


def test_request_university(client):
    body = {"email": "bo@dlsu.edu.ph", "university_name": "De La Salle University", "note": "Manila"}
    assert client.post("/api/university-requests", json=body).status_code == 200
    assert client.post("/api/university-requests", json=body).status_code == 409
    assert client.post("/api/university-requests", json={**body, "email": "bo@gmail.com"}).status_code == 400
    assert client.post("/api/university-requests", json={**body, "email": "x@g.batstate-u.edu.ph"}).status_code == 409
    req = next(iter(client.app.state.store.uni_requests.values()))
    assert (req.domain, req.status) == ("dlsu.edu.ph", "pending")


def test_catalog_has_batstateu_campuses(client):
    cat = universities.catalog(client.app.state.store, "batstate-u.edu.ph")
    assert len(cat) == 11
    alangilan = next(c for c in cat if c["name"] == "Alangilan")
    cics = next(c for c in alangilan["colleges"] if c["name"] == "College of Informatics and Computing Sciences")
    assert "BS Information Technology" in cics["programs"]
    assert all(c["colleges"] for c in cat)


def test_me_shows_university_name(client):
    me = signup(client, "Ana")
    out = client.get("/api/me", headers=h(me)).json()
    assert out["community_name"] == "BatStateU" and out["university"]["name"] == BSU
