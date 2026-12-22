// Node.js 20+, no third-party dependencies.
import { createHash, randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
const actors = { lite:'Bk3rA33k4uwAtyNjX', fast:'bJHxyR9WybdmwM5Jc', omni:'bGrxfU4HguvNLs2ml' };
const api = 'https://api.apify.com/v2';
export function client(platform, model, key) {
  if (!['apify','market'].includes(platform) || !Object.hasOwn(actors,model)) throw Error('Invalid platform or model');
  const ap = platform === 'apify', lite = model === 'lite';
  const token = key || process.env[ap ? 'APIFY_TOKEN' : 'API_MARKET_KEY'];
  if (!token) throw Error('Missing API credential');
  const auth = ap ? { Authorization:'Bearer '+token } : { 'x-api-market-key':token };
  const slug = lite ? 'product-video' : model+'-product-spot';
  const jobs = 'https://prod.api.market/api/v1/jingchang/'+slug+'/lite-api/market/v1/'+(lite?'':model+'/')+'jobs';
  async function request(url, body, binary=false) {
    const res = await fetch(url, { redirect:'error', signal:AbortSignal.timeout(60000),
      headers:body?{...auth,'Content-Type':'application/json'}:auth,
      method:body?'POST':'GET',body:body?JSON.stringify(body):undefined });
    if (!res.ok) throw Object.assign(Error('HTTP '+res.status),{status:res.status,retryAfter:res.headers.get('retry-after')});
    return binary ? Buffer.from(await res.arrayBuffer()) : res.json();
  }
  async function submit(input,{paid=false}={}) {
    const body = {...input};
    const sample = lite?'perfume_sample':'sample';
    const modes = lite?['generate','image_to_video','first_last_frame']:['generate'];
    if (lite && !ap) modes.push('extend');
    if (!(lite && ap)) modes.push(sample);
    if (!modes.includes(body.mode) || !body.brief) throw Error('Unsupported mode or missing brief');
    if (body.mode!==sample && paid!==true) throw Error('New videos require paid:true');
    if (body.mode===sample) body.idempotency_key ??= randomUUID();
    if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(body.idempotency_key)) throw Error('Supply a stable UUID');
    const cap = {lite:'0.29',fast:'0.99',omni:'0.79'}[model];
    return ap ? (await request(api+'/actors/'+actors[model]+'/runs?maxTotalChargeUsd='+cap,body)).data.id
              : (await request(jobs,body)).job_id;
  }
  async function status(id) {
    if (typeof id!=='string'||!/^[A-Za-z0-9-]+$/.test(id)) throw Error('Invalid ID');
    return ap ? (await request(api+'/actor-runs/'+id)).data : request(jobs+'/'+id);
  }
  async function download(id, timeout=900) {
    const end=Date.now()+timeout*1000;
    let row, data;
    for (;;) {
      row=await status(id);
      if (row.status===(ap?'SUCCEEDED':'ready')) break;
      if (!['READY','RUNNING','processing'].includes(row.status)) throw Error(id+' '+row.status);
      if (Date.now()+15000>end) throw Error('Timeout, resume with '+id);
      await sleep(15000);
    }
    if (ap) {
      if (!/^[A-Za-z0-9]+$/.test(row.defaultKeyValueStoreId)) throw Error('Invalid store');
      const root=api+'/key-value-stores/'+row.defaultKeyValueStoreId+'/records/';
      const meta=await request(root+'OUTPUT');
      data=await request(root+'video.mp4',undefined,true);
      if (meta.verified!==true || meta.bytes!==data.length || createHash('sha256').update(data).digest('hex')!==meta.sha256) throw Error('Video verification failed');
    } else data=await request(jobs+'/'+id+'/download',undefined,true);
    if (data.toString('ascii',4,8)!=='ftyp') throw Error('Expected MP4');
    return data;
  }
  return {submit,status,download};
}
