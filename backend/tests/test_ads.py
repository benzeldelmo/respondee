import time

from app import ads
from conftest import DEFAULT_PROFILE, h, signup


def watch(client, user, ad_id, seconds_ago=ads.SECONDS + 1):
    assert client.post(f"/api/ads/{ad_id}/start", headers=h(user)).status_code == 200
    client.app.state.store.ad_starts[(ad_id, user["id"])] = time.time() - seconds_ago
    return client.post(f"/api/ads/{ad_id}/claim", headers=h(user))


def test_list_ads_same_for_everyone(client):
    a = signup(client, "Ana")
    b = signup(client, "Bea", profile_data={**DEFAULT_PROFILE, "sex": "M", "year_level": 1})
    la, lb = client.get("/api/ads", headers=h(a)).json(), client.get("/api/ads", headers=h(b)).json()
    assert [x["id"] for x in la["ads"]] == [x["id"] for x in lb["ads"]]
    assert la["daily_cap"] == ads.DAILY_CAP and la["claimed_today"] == 0
    assert all(x["reward"] == ads.REWARD and x["seconds"] == ads.SECONDS and x["claimed"] is False for x in la["ads"])


def test_watch_full_ad_pays_one_token(client):
    me = signup(client, "Ana")
    before = client.get("/api/me", headers=h(me)).json()["balance"]
    ad_id = ads.SAMPLE_ADS[0]["id"]
    r = watch(client, me, ad_id)
    assert r.status_code == 200, r.text
    assert r.json()["reward"] == ads.REWARD and r.json()["balance"] == before + ads.REWARD
    listed = client.get("/api/ads", headers=h(me)).json()
    assert listed["claimed_today"] == 1 and listed["ads"][0]["claimed"] is True
    assert client.get("/api/wallet", headers=h(me)).json()["transactions"][0]["kind"] == "ad"


def test_claim_needs_start_and_full_watch(client):
    me = signup(client, "Ana")
    ad_id = ads.SAMPLE_ADS[0]["id"]
    r = client.post(f"/api/ads/{ad_id}/claim", headers=h(me))
    assert r.status_code == 400 and "Start the ad first" in r.json()["detail"]
    r = watch(client, me, ad_id, seconds_ago=3)
    assert r.status_code == 400 and "Watch the full ad" in r.json()["detail"]


def test_one_claim_per_ad_per_day(client):
    me = signup(client, "Ana")
    ad_id = ads.SAMPLE_ADS[0]["id"]
    assert watch(client, me, ad_id).status_code == 200
    assert watch(client, me, ad_id).status_code == 409


def test_daily_cap(client):
    me = signup(client, "Ana")
    assert len(ads.SAMPLE_ADS) > ads.DAILY_CAP
    for ad in ads.SAMPLE_ADS[: ads.DAILY_CAP]:
        assert watch(client, me, ad["id"]).status_code == 200
    r = watch(client, me, ads.SAMPLE_ADS[ads.DAILY_CAP]["id"])
    assert r.status_code == 429 and "Daily limit" in r.json()["detail"]


def test_needs_profile_and_known_ad(client):
    me = signup(client, "Ana", profile=False)
    assert client.post(f"/api/ads/{ads.SAMPLE_ADS[0]['id']}/start", headers=h(me)).status_code == 409
    done = signup(client, "Bea")
    assert client.post("/api/ads/nope/start", headers=h(done)).status_code == 404
