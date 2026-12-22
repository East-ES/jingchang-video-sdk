# Veo 3.1 Lite · Perfume in morning light

Turn a prompt, product photo or pair of keyframes into a portrait or landscape clip for a product page or social post.

**8 seconds · 720p MP4 with sound · USD 0.29 per new completed video**

[![Perfume in morning light — open the existing MP4](https://navitoai.com/examples/perfume-film/api-market-cover.jpg)](https://raw.githubusercontent.com/East-ES/jingchang-video-sdk/main/examples/apify/lite.mp4)

[Watch or download the 8s example](https://raw.githubusercontent.com/East-ES/jingchang-video-sdk/main/examples/apify/lite.mp4) · [Open the Apify example](https://apify.com/jingchangvideo/jingchang-product-video/examples/generate-a-portrait-perfume-video-via-veo-3-1-lite-api) · [n8n workflow](https://github.com/East-ES/jingchang-video-sdk/blob/main/apify-lite.json)

The linked MP4 is a previously rendered example. Viewing it starts no Actor. A fresh render can differ.

## Choose your input

This Actor creates a **paid** video when started. For a preview, open the clip above. There is no public sample mode on Lite. Choose `16:9` or `9:16`. For a product photo use `image_to_video` with `first_frame`. For two keyframes use `first_last_frame` and add `last_frame`. Use raw base64 JPEG or PNG, up to 2 MiB each, without a data URL prefix.

```json
{
  "mode": "generate",
  "brief": "A frosted perfume bottle catches the sunrise. Slow dolly in, ocean ambience, no lettering.",
  "aspect_ratio": "9:16"
}
```

## Check the Actor with cURL

This read-only request returns public Actor metadata without starting a run.

```bash
curl -fsS 'https://api.apify.com/v2/actors/jingchangvideo~jingchang-product-video'
```

## Submit and download

Use the [Jingchang SDK](https://github.com/East-ES/jingchang-video-sdk) from its root directory. Save the example next to the SDK files. Both examples print the request locally by default. To submit, set **APIFY_TOKEN** on your server and **JC_RUN=yes**. For a new paid generation set **JC_PAID=yes** and **JC_ORDER_ID** to a UUID generated once per order (use Python uuid.uuid4()). Keep that UUID for all retries. Run just one example. Never expose a token in browser code.

### Python 3.10+

```python
import os
from jingchang import Client

body = {
  "mode": "generate",
  "brief": "A frosted perfume bottle catches the sunrise. Slow dolly in, ocean ambience, no lettering.",
  "aspect_ratio": "9:16"
}
if os.getenv("JC_RUN") != "yes" or (body["mode"] != "sample" and os.getenv("JC_PAID") != "yes"):
    print(body)
else:
    if body["mode"] != "sample": body["idempotency_key"] = os.environ["JC_ORDER_ID"]
    api = Client("apify", "lite")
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
  "mode": "generate",
  "brief": "A frosted perfume bottle catches the sunrise. Slow dolly in, ocean ambience, no lettering.",
  "aspect_ratio": "9:16"
};
const paid = process.env.JC_PAID === "yes";
if (process.env.JC_RUN !== "yes" || (body.mode !== "sample" && !paid)) {
  console.log(body);
} else {
  if (body.mode !== "sample") body.idempotency_key = process.env.JC_ORDER_ID;
  const api = client("apify", "lite");
  const run = await api.submit(body, { paid });
  console.log(run);
  await writeFile(run + ".mp4", await api.download(run), { flag: "wx" });
}
```

## Retrieve a verified MP4

Keep the printed run ID. The SDK polls until success and checks the stored file against its byte count and SHA-256. In Console open the run's default key-value store and download **video.mp4**. **OUTPUT** and the dataset include `job_id`, `record`, `bytes`, `sha256` and `verified`.

If the client times out, resume with the same run ID via `api.download(run)`. Allow ten minutes. For a generation retry keep the original input and account. Without an explicit key, identical Console inputs reuse the order by default. To request a different take, add a fresh UUID as `idempotency_key` and retain it for retries.

## Billing and limits

New generation requires a paid Apify plan. Allow USD 0.29 for the video event. One event is requested after verified storage of a new clip. Failed generations and repeat deliveries of that order add no video event. Platform usage rules still apply. Up to four new requests per buyer per rolling day, subject to shared availability.

Use only material you have rights to process. Keep private data out of requests. Jingchang processes generation inputs on its server using Google Vertex AI. Download your file promptly.
