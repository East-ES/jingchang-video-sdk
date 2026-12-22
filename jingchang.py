"""Jingchang client. Python 3.10+ standard library."""
import hashlib, json, os, re, time, urllib.request, uuid

ACTORS = dict(lite="Bk3rA33k4uwAtyNjX", fast="bJHxyR9WybdmwM5Jc", omni="bGrxfU4HguvNLs2ml")
APIFY = "https://api.apify.com/v2"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

class Client:
    def __init__(self, platform, model, key=None):
        if platform not in ("apify","market") or model not in ACTORS:
            raise ValueError("Unknown platform or model")
        self.ap = platform == "apify"
        self.model = model
        token = key or os.environ["APIFY_TOKEN" if self.ap else "API_MARKET_KEY"]
        self.headers = {"Authorization":"Bearer "+token} if self.ap else {"x-api-market-key":token}
        slug = "product-video" if model=="lite" else model+"-product-spot"
        suffix = "" if model=="lite" else model+"/"
        self.jobs = f"https://prod.api.market/api/v1/jingchang/{slug}/lite-api/market/v1/{suffix}jobs"
        self.http = urllib.request.build_opener(NoRedirect())

    def _request(self, url, body=None, binary=False):
        data = None if body is None else json.dumps(body).encode()
        headers = dict(self.headers)
        if data is not None:
            headers["Content-Type"]="application/json"
        with self.http.open(urllib.request.Request(url,data,headers),timeout=60) as r:
            raw = r.read()
            return raw if binary else json.loads(raw)

    def submit(self, body, *, paid=False):
        body = dict(body)
        lite = self.model=="lite"
        sample = "perfume_sample" if lite else "sample"
        modes = ["generate"] + (["image_to_video","first_last_frame"] if lite else [])
        if lite and not self.ap:
            modes.append("extend")
        if not (lite and self.ap):
            modes.append(sample)
        if body.get("mode") not in modes or not body.get("brief"):
            raise ValueError("Unsupported mode or missing brief")
        if body["mode"]!=sample and paid is not True:
            raise ValueError("New videos require paid=True")
        if body["mode"]==sample:
            body.setdefault("idempotency_key",str(uuid.uuid4()))
        uuid.UUID(body["idempotency_key"])
        if self.ap:
            price = dict(lite="0.29",fast="0.99",omni="0.79")[self.model]
            url = f"{APIFY}/actors/{ACTORS[self.model]}/runs?maxTotalChargeUsd={price}"
            return self._request(url,body)["data"]["id"]
        return self._request(self.jobs,body)["job_id"]

    def status(self, ref):
        if not re.fullmatch(r"[A-Za-z0-9-]+",ref):
            raise ValueError("Invalid ID")
        return self._request(APIFY+"/actor-runs/"+ref)["data"] if self.ap else self._request(self.jobs+"/"+ref)

    def download(self, ref, timeout=900):
        end = time.monotonic()+timeout
        while True:
            row = self.status(ref)
            if row["status"]==("SUCCEEDED" if self.ap else "ready"):
                break
            if row["status"] not in ("READY","RUNNING","processing"):
                raise RuntimeError((ref,row["status"]))
            if time.monotonic()+15>end:
                raise TimeoutError(ref)
            time.sleep(15)
        if self.ap:
            store = row["defaultKeyValueStoreId"]
            if not re.fullmatch("[A-Za-z0-9]+",store):
                raise ValueError("Invalid store")
            root = APIFY+"/key-value-stores/"+store+"/records/"
            meta = self._request(root+"OUTPUT")
            data = self._request(root+"video.mp4",binary=True)
            if meta["verified"] is not True or meta["bytes"]!=len(data) or hashlib.sha256(data).hexdigest()!=meta["sha256"]:
                raise ValueError("Video verification failed")
        else:
            data = self._request(self.jobs+"/"+ref+"/download",binary=True)
        if data[4:8]!=b"ftyp":
            raise ValueError("Expected MP4")
        return data
