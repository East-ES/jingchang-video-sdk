import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {client} from './jingchang.mjs';
const data=Buffer.from('0000ftypisomtest');
const sha256=createHash('sha256').update(data).digest('hex');
for (const platform of ['apify','market']) for(const m of ['lite','fast','omni']){
 const ap=platform==='apify', name=platform+'-'+m;
 const wf=JSON.parse(readFileSync(name+'.json'));
 const n=Object.fromEntries(wf.nodes.map(x=>[x.name,x.parameters]));
 assert(!wf.active && wf.nodes.every(x=>!x.credentials));
 assert.equal(wf.connections.Ready.main[1][0].node,'Pause');
 assert.equal(n.Download.options.response.response.responseFormat,'file');
 assert.throws(()=>Function(n.Order.jsCode)());
 const input=Function(n.Order.jsCode.replace('const paid = false','const paid = true').replace('"idempotency_key": ""','"idempotency_key": "'+randomUUID()+'"'))()[0].json;
 const guard=Function('$json','$runIndex',n.Guard.jsCode);
 const status=s=>ap?{data:{status:s,defaultKeyValueStoreId:'Store'}}:{status:s};
 const done=status(ap?'SUCCEEDED':'ready'), running=status(ap?'RUNNING':'processing');
 assert.equal(guard(done,1)[0].json.done,true);
 assert.equal(guard(running,0)[0].json.done,false);
 assert.throws(()=>guard(running,59));
 assert.throws(()=>guard(status('failed'),1));
 let bad=false, calls=0;
 global.fetch=async (url,opt)=>{
  calls++;assert.equal(opt.redirect,'error');
  assert.equal(opt.headers[ap?'Authorization':'x-api-market-key'],ap?'Bearer fake':'fake');
  if(opt.method==='POST'){
    assert.equal(url,n.Submit.url);
    return Response.json(ap?{data:{id:'ref'}}:{job_id:'ref'});
  }
  if(url.endsWith('/ref'))return Response.json(done);
  if(url.endsWith('/OUTPUT'))return Response.json({verified:true,bytes:data.length,sha256:bad?'wrong':sha256});
  assert(url.endsWith(ap?'/Store/records/video.mp4':'/ref/download'));
  return new Response(bad&&!ap?'bad':data);
 };
 const c=client(platform,m,'fake');
 await assert.rejects(c.submit({...input,mode:'generate'}));assert.equal(calls,0);
 const ref=await c.submit(input,{paid:true});
 assert((await c.download(ref)).equals(data));
 bad=true;await assert.rejects(c.download(ref));
 console.log(name,'guard, SDK, video and rejection OK');
}
