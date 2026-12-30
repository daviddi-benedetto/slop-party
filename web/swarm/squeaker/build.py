# merges the agents' own log lines and the files on disk into one JSON document for the page
import json,os,time,sys
W='/home/user/slop-party/web/';J=json.load(open(W+'.swarm/jobs.json'))
F=[f for f in map(json.loads,open(W+'.swarm/feed.jsonl')) if f['text'] and f['id'][0]!='-']
PE=json.load(open(W+'.swarm/people.json'))
ids=json.load(open(W+'.swarm/ids.json')) if os.path.exists(W+'.swarm/ids.json') else {}
A=[]
for j in J:
  m=[f for f in F if f['id']==j['id']];sz=0;mt=0
  for p in j['files']:
    p=W+p
    if os.path.isfile(p): sz+=os.path.getsize(p);mt=max(mt,os.path.getmtime(p))
  A.append(dict(id=j['id'],title=j['title'],files=j['files'],state='done' if j['id'] in ids or any(x['done'] for x in m) else 'working' if m else 'waiting',start=m[0]['t'] if m else None,end=next((x['t'] for x in m if x['done']),None) or (m[0]['t']+(ids[j['id']].get('min') or 0)*60 if m and j['id'] in ids else None),bytes=sz,mtime=mt,**({'sys':ids[j['id']]} if j['id'] in ids else {})))
LK={}
if os.path.exists(W+'.swarm/likes.jsonl'):
  for l in open(W+'.swarm/likes.jsonl'):
    x=json.loads(l);LK.setdefault(x['n'],[]);x['id'] in LK[x['n']] or LK[x['n']].append(x['id'])
for f in F:
  if f['n'] in LK: f['likes']=LK[f['n']]
ev=[];
for a in A:
  if a['start']: ev+= [(a['start'],1),(a['end'] or time.time(),-1)]
c=pk=0
for t,d in sorted(ev): c+=d;pk=max(pk,c)
pin=next((f for f in F if f['n']==203),None);S=F[-340:]
if pin and pin not in S: S=[pin]+S
AV=json.load(open('/home/user/feed/av.json')) if os.path.exists('/home/user/feed/av.json') else {}
D='/home/user/feed/pics';os.makedirs(D,exist_ok=True);import base64,io
new=[]
def face(im,i):  # cut one good square out of a picture sheet: the biggest thing on a plain background, the head for animals
  import numpy as np
  w,h=im.size;s=im.resize((w//4,h//4));P=np.asarray(s).astype(int);M=np.abs(P-P[1,1]).sum(2)>42
  if M.mean()>.6: return im.crop((0,0,w//2,h//2)) if i.startswith(('map','surf')) else im
  lab=np.zeros(M.shape,int);best=(0,None);k=0
  for y,x in zip(*np.nonzero(M)):
    if lab[y,x]: continue
    k+=1;st=[(y,x)];lab[y,x]=k;c=[]
    while st:
      a,b=st.pop();c.append((a,b))
      for d,e in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
        if 0<=d<M.shape[0] and 0<=e<M.shape[1] and M[d,e] and not lab[d,e]: lab[d,e]=k;st.append((d,e))
    if len(c)>best[0]*1.15: best=(len(c),c)
  if not best[1]: return im
  c=np.array(best[1]);y0,x0=c.min(0)*4;y1,x1=c.max(0)*4+4
  if i in('Bear','Cat','Bunny','Fox','Panda','Frog','Duck','Croc'): y1=y0+(y1-y0)*.5
  r=max(x1-x0,y1-y0)*.56;cx,cy=(x0+x1)/2,(y0+y1)/2;o=Image.new('RGB',(int(2*r),int(2*r)),tuple(int(v) for v in P[1,1]));o.paste(im,(int(r-cx),int(r-cy)));return o
for a in A:
  P=[f for f in F if f['id']==a['id'] and f.get('pic')];p=next((f for f in P if f['done']),None) or (P[-1] if P and a['state']=='done' else None)
  if p and a['id'] not in AV:
    from PIL import Image,ImageOps
    im=ImageOps.fit(face(Image.open(W+f'.swarm/pics/{p["pic"]}.jpg').convert('RGB'),a['id']),(128,128));o=io.BytesIO();im.save(o,'JPEG',quality=72)
    AV[a['id']]='av_'+a['id'];json.dump({'d':base64.b64encode(o.getvalue()).decode()},open(f"{D}/av_{a['id']}.json",'w'));new.append('av_'+a['id'])
  if a['id'] in AV: a['av']=AV[a['id']]
for i in PE:  # unique portraits win over the cut-outs, as soon as they exist
  g=f'/home/user/feed/faces/{i}.jpg'
  if os.path.exists(g):
    n='face_'+i
    if not os.path.exists(f'{D}/{n}.json') and time.time()-os.path.getmtime(g)>3: json.dump({'d':base64.b64encode(open(g,'rb').read()).decode()},open(f'{D}/{n}.json','w'));new.append(n)
    if os.path.exists(f'{D}/{n}.json'): AV[i]=n
for a in A:
  if a['id'] in AV: a['av']=AV[a['id']]
json.dump(AV,open('/home/user/feed/av.json','w'))
O=json.dumps(dict(at=time.time(),peak=pk,pin=203,people={i:v+([AV[i]] if i in AV else []) for i,v in PE.items()},agents=A,feed=S,total=len(F)),ensure_ascii=False)
import re;O=re.sub(r'(^|[.!?:]\s+|")David\b',r'\1The owner',O);O=re.sub(r'\bDavid\b','the owner',O);open('/home/user/feed/live.json','w').write(O)   # the page is public: no names of real people
for f in F:
  if f.get('pic'):
    o=f"{D}/{f['pic']}.json"
    if not os.path.exists(o):
      json.dump({'d':base64.b64encode(open(W+f'.swarm/pics/{f["pic"]}.jpg','rb').read()).decode()},open(o,'w'));new.append(f['pic'])
if new: print('NEW PICTURES:',' '.join(new))
print(len(F),'lines',sum(a['state']=='done' for a in A),'done',sum(a['state']=='working' for a in A),'working; all done' if all(a['state']=='done' for a in A if a['id'] not in sys.argv[1:] and not a['id'].startswith('critic') and not a['id'].startswith('feedrelay')) else '; not finished')
