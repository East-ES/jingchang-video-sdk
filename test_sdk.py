import sys,json,io,uuid,hashlib
from pathlib import Path


from jingchang import Client
mp4=b'\x00\x00\x00\x10ftypisomtest'
for platform in ('market','apify'):
 for m in ('lite','fast','omni'):
  c=Client(platform,m,'fake')
  calls=[]
  def fake(req,timeout):
   url=req.full_url
   calls.append(url)
   assert req.get_header('Authorization' if c.ap else 'X-api-market-key')==('Bearer fake' if c.ap else 'fake')
   if req.data:
    assert json.loads(req.data)['idempotency_key']
    reply={'data':{'id':'ref'}} if c.ap else {'job_id':'ref'}
   elif url.endswith('/ref'):
    reply={'data':{'status':'SUCCEEDED','defaultKeyValueStoreId':'Store'}} if c.ap else {'status':'ready'}
   elif url.endswith('/OUTPUT'):reply=dict(verified=True,bytes=len(mp4),sha256=hashlib.sha256(mp4).hexdigest())
   else:
    assert url.endswith('/Store/records/video.mp4' if c.ap else '/ref/download')
    return io.BytesIO(mp4)
   return io.BytesIO(json.dumps(reply).encode())
  c.http.open=fake
  body=dict(mode='generate',brief='Test',idempotency_key=str(uuid.uuid4()))
  if m!='lite':body['headline']='TEST'
  try:c.submit(body)
  except ValueError:pass
  else:raise AssertionError
  assert not calls
  assert c.download(c.submit(body,paid=True))==mp4
  assert calls[0]==next(n for n in json.loads(Path(platform+'-'+m+'.json').read_text())['nodes'] if n['name']=='Submit')['parameters']['url']
  print(platform,m,'OK')
