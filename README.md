# Jingchang Video API SDK · Veo 3.1 and Gemini Omni

Python 3.10+ · Node.js 20+ · n8n · No third-party runtime dependencies

**Apify video examples** · [Lite perfume](examples/apify/lite.md) · [Fast sneaker](examples/apify/fast.md) · [Omni watch](examples/apify/omni.md)

Each guide opens with an existing MP4. Viewing it requires no account and starts no Actor. The sample videos are demonstration assets, separate from the SDK code license.

**Try it offline** with `python -B test_sdk.py` and `node test_sdk.mjs`. Both suites use synthetic bytes and mocked HTTP. They make no API calls and need no credentials.

Use the [fixed perfume example](#first-request--fixed-perfume-sample) for an API.market integration or [download a sample with Apify](#apify--fixed-sneaker-sample). For automated pipelines, [import a workflow](#n8n-workflows).

Integrate text-to-video, image animation and product ads from a server or n8n workflow. Submit once, persist the reference, then retrieve one MP4. Jingchang runs the model through its own server. Use only your marketplace credential.

[Download this repository](https://github.com/East-ES/jingchang-video-sdk/archive/refs/heads/main.zip) · [Python](jingchang.py) · [Node.js](jingchang.mjs) · [Hosted API guide](https://navitoai.com/examples/product-video-api/sdk/)

## Check prices without a key

[Download the n8n price check](video-price-check.json) and import it from file. Execute manually to read the public pricing records for Lite, Fast and Omni. No prompt or payment credential is required. Prices above your per-video limit go to **Flag blocked rows**. The workflow stops if the API is unreachable. It never starts an Actor or reserves funds.

### Test your download pipeline

- [Veo 3.1 Fast delivery example](https://apify.com/jingchangvideo/jingchang-fast-product-spot/examples/test-veo-3-1-fast-mp4-delivery-with-a-sneaker-splash-ad) uses a fixed sneaker clip.
- [Gemini Omni integrity example](https://apify.com/jingchangvideo/jingchang-omni-product-spot/examples/verify-a-gemini-omni-watch-video-with-sha-256) shows how to check a watch clip against the SHA-256 in OUTPUT. [Agent-readable instructions](https://apify.com/jingchangvideo/jingchang-omni-product-spot/examples/verify-a-gemini-omni-watch-video-with-sha-256.md).

Leave the tasks in sample mode to avoid a new video order. Apify platform terms apply.

## Choose an endpoint

Prices in USD per new successful video. Use the same platform, model and account throughout an order. Marketplace plan requirements apply. Capacity is limited, with up to four new requests per buyer in a rolling 24-hour window subject to availability.

| Model | Input and result | Apify | API.market |
|---|---|---|---|
| Veo 3.1 Lite | Text or keyframes, landscape or portrait | [8s · $0.29](https://apify.com/jingchangvideo/jingchang-product-video) | [4–8s or extension · $0.19](https://api.market/store/jingchang/product-video) |
| Veo 3.1 Fast | Brief and headline, tracking shot through a splash | [4s · $0.99](https://apify.com/jingchangvideo/jingchang-fast-product-spot) | $0.99 · pending approval |
| Gemini Omni 1.2 Flash | Brief and headline, macro camera arc with rim light | [3s · $0.79](https://apify.com/jingchangvideo/jingchang-omni-product-spot) | $0.79 · pending approval |

Fast and Omni deliver a 1280 × 720 H.264 MP4 with AAC audio. The camera style is fixed. Neither accepts a product image. Use Lite for image input. Leave private data out of prompts and use only assets you have the right to process.

## First request · fixed perfume sample

Select the API.market Lite **Sample** plan. Set `API_MARKET_KEY` in your server environment. The following examples retrieve a previously rendered clip. They do not create a new video. Run one example from the extracted SDK directory. Use a new output path if the file already exists.

### Python 3.10+

```python
from pathlib import Path
from jingchang import Client

api = Client("market", "lite")
ref = api.submit({"mode": "perfume_sample", "brief": "Amber perfume bottle in the rain"})
print(ref, flush=True)
with Path("perfume.mp4").open("xb") as output:
    output.write(api.download(ref))
```

### Node.js 20+

Save as `example.mjs` alongside `jingchang.mjs` and run `node example.mjs`.

```javascript
import { client } from './jingchang.mjs';
import { writeFile } from 'node:fs/promises';

const api = client('market', 'lite');
const ref = await api.submit({mode:'perfume_sample', brief:'Amber perfume bottle in the rain'});
console.log(ref);
await writeFile('perfume.mp4', await api.download(ref), {flag:'wx'});
```

### cURL · API.market

Use Bash, Python 3 and jq. The following script checks the job state before downloading. Save the printed reference if interrupted.

```bash
set -eu
JOBS=https://prod.api.market/api/v1/jingchang/product-video/lite-api/market/v1/jobs
AUTH="x-api-market-key: ${API_MARKET_KEY:?Set API_MARKET_KEY}"
KEY=$(python3 -c "import uuid; print(uuid.uuid4())")
BODY=$(jq -nc --arg key "$KEY" '{mode:"perfume_sample",brief:"Amber perfume bottle in the rain",idempotency_key:$key}')
ID=$(curl -fsS -H "$AUTH" -H 'Content-Type: application/json' -d "$BODY" "$JOBS" | jq -er .job_id)
echo "$ID"
for i in {1..60}; do
  state=$(curl -fsS -H "$AUTH" "$JOBS/$ID" | jq -er .status)
  case "$state" in
    ready) curl -fsS -H "$AUTH" "$JOBS/$ID/download" -o perfume-curl.mp4; break ;;
    processing) sleep 15 ;;
    *) echo "$state" >&2; exit 1 ;;
  esac
done
test "$state" = ready
```

### Apify · fixed sneaker sample

Use `APIFY_TOKEN` instead. This example creates an Actor run. The fixed sample has no completed-video charge. Your Apify usage terms still apply.

```python
from jingchang import Client
api = Client("apify", "fast")
ref = api.submit({"mode":"sample","brief":"Red running shoe","headline":"MOVE YOUR WAY"})
print(ref, flush=True)
with open("splash.mp4", "xb") as output:
    output.write(api.download(ref))
```

For Omni change `fast` to `omni`. The sample ignores custom text. Apify Lite has no public sample mode. Custom generation requires a paid Apify plan.

## New orders and retries

The SDK rejects paid modes unless explicitly enabled. Generate a UUID once per order, store it with the request **before** submitting and include it as `idempotency_key`. Reuse that exact UUID and body after a timeout. A new UUID or switching platforms may create another billable order. A successful generation can be charged even if you stop polling.

- Python uses `api.submit(body, paid=True)` and Node uses `await api.submit(body, {paid:true})`.
- Both expose `status(ref)` and `download(ref, timeout)`. Await both in Node. The polling interval is 15 seconds and the default polling budget is 900 seconds. Network timeouts are separate. Resume with the same reference.
- For API.market the reference is a job ID. For Apify it is a run ID. SDK downloads check the MP4 header and, on Apify, the byte count and SHA-256 from OUTPUT.
- The SDK never automatically resubmits an order. On a lost submission response, inspect existing runs before resubmitting. Keep API keys in server-side secrets. Never put them in public URLs.

### Request fields

| Mode | Required in addition to brief and UUID |
|---|---|
| Lite · generate | English motion and audio prompt in brief, up to 2,000 characters |
| Lite · image_to_video | first_frame |
| Lite · first_last_frame | first_frame and last_frame |
| Lite · extend | API.market only. source_job_id of your own ready original 720p clip, matching aspect_ratio. Adds 7s with sound. No chained extensions |
| Fast or Omni · generate | brief up to 400 UTF-8 bytes and headline matching `^[A-Za-z0-9][A-Za-z0-9 .&-]{0,27}$` |

Frames are raw base64 JPEG or PNG, up to 2 MiB each without a data URL prefix. Respect the gateway's total request size. Lite supports `aspect_ratio` of `16:9` or `9:16`. Apify Lite is fixed at 8s, 720p with audio. For API.market Lite the defaults are 8s, 720p and audio enabled. Choose `duration_seconds` 4, 6 or 8. At `resolution` 1080p select 4s with audio or set `audio` to false. Optional `seed` is an unsigned 32-bit integer and `negative_prompt` accepts up to 1,000 characters.

### REST lifecycle

API.market accepts `x-api-market-key`. POST JSON to the jobs URL above. GET the same URL with `/{job_id}` appended. Poll while processing, stop on failed and append `/download` only on ready. The two pending adapters use product slugs fast-product-spot and omni-product-spot with /fast/jobs and /omni/jobs under /lite-api/market/v1. Wait for approval before using them.

Apify uses `Authorization: Bearer <token>` at `https://api.apify.com/v2`. POST to `/actors/{actorId}/runs`, then GET `/actor-runs/{data.id}`. When SUCCEEDED, read OUTPUT and video.mp4 from `/key-value-stores/{defaultKeyValueStoreId}/records/{key}`. The SDK caps each run at the listed video price. Download promptly.

| Actor | ID |
|---|---|
| Lite | Bk3rA33k4uwAtyNjX |
| Fast | bJHxyR9WybdmwM5Jc |
| Omni | bGrxfU4HguvNLs2ml |

## n8n workflows

Download a JSON file and use Import from File. Every workflow is inactive with a manual trigger. In Submit, Status and Download select the same HTTP Header Auth credential. Set its name to `x-api-market-key` and value to your API.market key, or `Authorization` with value `Bearer YOUR_APIFY_TOKEN` on Apify. Never mix credentials.

| Platform | Lite | Fast | Omni |
|---|---|---|---|
| Apify | [Paid mode locked](apify-lite.json) | [Splash sample](apify-fast.json) | [Macro sample](apify-omni.json) |
| API.market | [Perfume sample](market-lite.json) | [Pending approval](market-fast.json) | [Pending approval](market-omni.json) |

Edit Order to enter a UUID once. Keep paid set to false for samples. For a custom order deliberately set paid to true and choose a paid mode. The workflow stops on failure or after 60 checks. The Download node returns `binary.video`. Attach your own storage node for persistence. Avoid saving sensitive inputs in execution logs.

## Troubleshooting

| Response | Action |
|---|---|
| 400 or 422 | Check fields, frame size, UUID and headline |
| 401 or 403 | Check the credential, subscription and permitted modes |
| 404 | Verify the platform, product approval, account and reference |
| 409 | Check whether the UUID was used with a different body |
| 429 | Respect Retry-After and buyer limits |
| 503 | Wait for capacity. Retain the UUID and original payload |
| FAILED, TIMED-OUT, ABORTED or failed | Stop polling. Inspect the job or run log before retrying |

Keep the reference and timestamp for support. Omit API keys and private images.


## Contributing

Report bugs with the platform, model, SDK runtime and a minimal redacted example. Keep credentials, prompt contents, order IDs and customer assets private. Run both offline suites before submitting changes.

## License

The SDK, documentation and templates in this repository are available under the [MIT license](LICENSE). Hosted generation and marketplace access have their own terms and fees. This independent integration is maintained by Jingchang Studio.
