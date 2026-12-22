# Gemini Omni 1.2 Flash · Watch in warm rim light

Show the edge of a watch, a ring or a perfume bottle in warm rim light. The camera arcs around the product in a fixed landscape macro shot. Supply a brief and headline.

**3 seconds · 720p MP4 with sound · USD 0.79 per new completed video**

[![Watch in warm rim light — open the existing MP4](https://navitoai.com/lite-api/market/v1/omni/cover.jpg)](https://raw.githubusercontent.com/East-ES/jingchang-video-sdk/main/examples/apify/omni.mp4)

[Watch or download the 3s example](https://raw.githubusercontent.com/East-ES/jingchang-video-sdk/main/examples/apify/omni.mp4) · [Open the Apify example](https://apify.com/jingchangvideo/jingchang-omni-product-spot/examples/verify-a-gemini-omni-watch-video-with-sha-256) · [n8n workflow](https://github.com/East-ES/jingchang-video-sdk/blob/main/apify-omni.json)

The linked MP4 is a previously rendered example. Viewing it starts no Actor. A fresh render can differ.

## Choose your input

Keep `sample` to retrieve a fixed clip. This ignores the text and adds no video event. For a paid custom ad change `mode` to `generate`. Use up to 400 UTF-8 bytes for the brief and 1–28 English letters, digits, spaces, dots, ampersands or hyphens for the headline. Begin with a letter or digit. No image upload. Product appearance may vary.

```json
{
  "mode": "sample",
  "brief": "A brushed titanium watch on dark slate",
  "headline": "TIME IN DETAIL"
}
```

## Check the Actor with cURL

This read-only request returns public Actor metadata without starting a run.

```bash
curl -fsS 'https://api.apify.com/v2/actors/jingchangvideo~jingchang-omni-product-spot'
```

## Submit and download

Use the [Jingchang SDK](https://github.com/East-ES/jingchang-video-sdk) from its root directory. Save the example next to the SDK files. Both examples print the request locally by default. To submit, set **APIFY_TOKEN** on your server and **JC_RUN=yes**. For a new paid generation set **JC_PAID=yes** and **JC_ORDER_ID** to a UUID generated once per order (use Python uuid.uuid4()). Keep that UUID for all retries. Run just one example. Never expose a token in browser code.

### Python 3.10+

```python
import os
from jingchang import Client

body = {
  "mode": "sample",
  "brief": "A brushed titanium watch on dark slate",
  "headline": "TIME IN DETAIL"
}
if os.getenv("JC_RUN") != "yes" or (body["mode"] != "sample" and os.getenv("JC_PAID") != "yes"):
    print(body)
else:
    if body["mode"] != "sample": body["idempotency_key"] = os.environ["JC_ORDER_ID"]
    api = Client("apify", "omni")
    run = api.submit(body, paid=os.getenv("JC_PAID") == "yes")
    print(run, flush=True)
    video = api.download(run)
    with open(run + ".mp4", "xb") as out:
        out.write(video)
```

### Node.js 20+ (.mjs)

```js
import { client } from "./jingchang.mjs";
import { writeFile } from "node:fs/promises";

const body = {
  "mode": "sample",
  "brief": "A brushed titanium watch on dark slate",
  "headline": "TIME IN DETAIL"
};
const paid = process.env.JC_PAID === "yes";
if (process.env.JC_RUN !== "yes" || (body.mode !== "sample" && !paid)) {
  console.log(body);
} else {
  if (body.mode !== "sample") body.idempotency_key = process.env.JC_ORDER_ID;
  const api = client("apify", "omni");
  const run = await api.submit(body, { paid });
  console.log(run);
  await writeFile(run + ".mp4", await api.download(run), { flag: "wx" });
}
```

## Retrieve a verified MP4

Keep the printed run ID. The SDK polls until success and checks the stored file against its byte count and SHA-256. In Console open the run's default key-value store and download **video.mp4**. **OUTPUT** and the dataset include `job_id`, `record`, `bytes`, `sha256` and `verified`.

If the client times out, resume with the same run ID via `api.download(run)`. Allow ten minutes. For a generation retry keep the original input and account. Without an explicit key, identical Console inputs reuse the order by default. To request a different take, add a fresh UUID as `idempotency_key` and retain it for retries.

## Billing and limits

New generation requires a paid Apify plan. Allow USD 0.79 for the video event. One event is requested after verified storage of a new clip. Failed generations and repeat deliveries of that order add no video event. Platform usage rules still apply. Up to four new requests per buyer per rolling day, subject to shared availability.

Use only material you have rights to process. Keep private data out of requests. Jingchang processes generation inputs on its server using Google Vertex AI. Download your file promptly.
