#!/usr/bin/env python3
"""Packs the swarm's timeline into the game: python3 tools/mksqueaker.py   (run it before every release)
Reads .swarm/{feed,likes}.jsonl, .swarm/people.json, .swarm/pics/ and the update notes js/ui/squeaker/updates.json (newest version first: write those by hand).
Writes js/ui/squeaker/posts.json and js/ui/squeaker/pics/pN.jpg. Picks real posts only: nothing is invented, and private words are taken out."""
import json,re,os,glob,hashlib
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
S='.swarm/';O='js/ui/squeaker/';EXTRA=16;PICS=60;WIDE=640;Q=72;PINNED='degrees to which the game recognizes'
rows=lambda f:[json.loads(l) for l in open(S+f) if l.strip()] if os.path.exists(S+f) else []
people=json.load(open(S+'people.json'));feed=rows('feed.jsonl');likes={}
for l in rows('likes.jsonl'):
  if l['id'] in people: likes.setdefault(l['n'],[]);l['id'] in likes[l['n']] or likes[l['n']].append(l['id'])
# The owner is always "the owner". Private words are kept here as hashes, so this file does not give them away either.
SECRET={'07d046d5fac12b3f82daf5035b9aae86db5adc8275ebfbf05ec83005a4a8ba3e'}
def clean(t):
  t=re.sub(r"[A-Za-z]+",lambda m:'the owner' if hashlib.sha256(m[0].lower().encode()).hexdigest() in SECRET else m[0],t)
  t=re.sub(r'(^|[.!?] )the owner',lambda m:m[1]+'The owner',t)
  return re.sub(r'\s+',' ',t).strip()
# a post that shows where things live, links, IDs or keys never ships
PRIVATE=re.compile(r'/(home|tmp|mnt|root|opt)\b|https?:|localhost|127\.0|session|token|system id|\b[0-9a-f]{12,}\b|\S+@\S+\.\w+|\bkey=',re.I)
# talk between programmers: fine in the workshop, dull on a menu
TECH=re.compile(r'\w\.[a-z]\w*[A-Z(]?\w*(?=[\s,;:)=(])|\w\(|[{}\[\]<>=_]|\b\w+/\w+\.js|\b[a-z]+[A-Z]\w+|\.js\b|\bnull\b|\bvec|\bemit\b|\bexport')
WARM=re.compile(r"wrong|ugly|changed my mind|threw|throwing|bad:|happy|love|worry|finally|smile|grin|looks? like|looked like|caught|test match|first",re.I)
by={f['n']:f for f in feed};answers={}
for f in feed:
  if f.get('re') in by: answers[f['re']]=answers.get(f['re'],0)+1
last=max(by)
haspic=lambda f:'pic' in f and os.path.exists(f"{S}pics/{f['pic']}.jpg")
def score(f):
  t=f['text'];s=4*haspic(f)+3*(f.get('re') in by)+1.5*min(2,answers.get(f['n'],0))+2*len(likes.get(f['n'],[]))+1.2*bool(f.get('done'))
  s+=min(3,1.*len(WARM.findall(t)))-1.6*min(5,len(TECH.findall(t)))-(2 if len(t)<60 else 0)-.8*(len(re.findall('@',t))>2);return s+(1.5 if last-f['n']<14 else 0)
ok=[f for f in feed if f['id'] in people and not PRIVATE.search(f['text']) and len(f['text'])>25]
pin=next((f for f in ok if PINNED in f['text']),None);pick={};pics=0
def take(f):
  global pics
  if f['n'] in pick: return
  p=haspic(f) and pics<PICS;pics+=p;pick[f['n']]=dict(f,show=p)
rank=sorted(ok,key=score,reverse=True)
if pin: take(pin)
for f in sorted(ok,key=lambda f:-f['n'])[:3]: take(f)                          # what happened last is always there
for f in [x for x in ok if x['id']=='lead'][-3:]: take(f)
one={}
for f in rank: one.setdefault(f['id'],f)                                        # everybody at least once, with their best post
for i,f in one.items():
  if haspic(f) and pics>=PICS: f=next((x for x in rank if x['id']==i and not haspic(x)),f)
  if not any(p['id']==i for p in pick.values()) or score(f)>3: take(f)
goal=max(90,len(one)+EXTRA)
for f in rank:
  if len(pick)>=goal: break
  if (f.get('re') in by or not haspic(f) or pics<PICS) and sum(p['id']==f['id'] for p in pick.values())<3: take(f)
os.makedirs(O+'pics',exist_ok=True)
for f in glob.glob(O+'pics/*.jpg'): os.remove(f)
posts=[];size=0
for n in sorted(pick,reverse=True):
  f=pick[n];r=dict(n=n,t=int(f['t']),id=f['id'],text=clean(f['text']))
  if f.get('done'): r['done']=1
  if likes.get(n): r['likes']=likes[n]
  if answers.get(n): r['ans']=answers[n]
  q=by.get(f.get('re'))
  if q and q['id'] in people and not PRIVATE.search(q['text']): r['re']=dict(n=q['n'],id=q['id'],text=(lambda t:t if len(t)<181 else t[:178].rsplit(' ',1)[0]+'…')(clean(q['text'])))
  if f['show']:
    im=Image.open(f"{S}pics/{f['pic']}.jpg").convert('RGB');im.thumbnail((WIDE,WIDE));p=f'{O}pics/p{n}.jpg';im.save(p,quality=Q,optimize=True,progressive=True);r['pic']=[im.width,im.height];size+=os.path.getsize(p)
  posts.append(r)
who={p['id'] for p in posts}|{p['re']['id'] for p in posts if 're' in p}|{i for p in posts for i in p.get('likes',[])}
who|={m for p in posts for m in re.findall(r'@(\w+)',p['text']) if m in people}
mine=lambda i:[f for f in feed if f['id']==i]
P={i:dict(name=people[i][0],role=people[i][1],posts=len(mine(i)),pics=sum(map(haspic,mine(i))),hearts=sum(len(likes.get(f['n'],[])) for f in mine(i)),**({'done':1} if i=='lead' or any(f.get('done') for f in mine(i)) else {})) for i in sorted(who)}
# portraits: one picture with everybody on it (made by tools/portraits.mjs)
faces=None
if os.path.exists(O+'faces.json') and os.path.exists(O+'faces.jpg'):
  F=json.load(open(O+'faces.json'));cell=next((F[k] for k in('cell','size','cellSize') if isinstance(F.get(k),(int,float))),96);at=F.get('faces') or F.get('at') or F;w,h=Image.open(O+'faces.jpg').size
  faces=dict(cols=round(w/cell),rows=round(h/cell),at={i:at[i] for i in P if isinstance(at.get(i),list)})
ups=json.load(open(O+'updates.json'));hero={}
for u in ups:                                                                    # "pic":"p495" (from .swarm/pics) or any path: the big picture of an update
  f=u.get('pic') and (u['pic'] if '/' in u['pic'] else S+'pics/'+u['pic']+'.jpg')
  if f and os.path.exists(f): im=Image.open(f).convert('RGB');im.thumbnail((960,960));im.save(f"{O}pics/v{u['version']}.jpg",quality=78,optimize=True,progressive=True);hero[u['version']]=[im.width,im.height]
  elif f: print('update picture not found:',f)
json.dump(dict(version=ups[0]['version'],total=sum(f['id'] in people for f in feed),makers=len({f['id'] for f in feed}&set(people)),pin=pin and pin['n'],people=P,faces=faces,hero=hero,posts=posts),open(O+'posts.json','w'),ensure_ascii=False,separators=(',',':'))
left=[p['n'] for p in posts if any(hashlib.sha256(w.lower().encode()).hexdigest() in SECRET for w in re.findall('[A-Za-z]+',p['text']+p.get('re',{}).get('text','')))]
assert not left,f'private word left in {left}'
print(f"version {ups[0]['version']}: {len(posts)} posts of {len(feed)}, {len({p['id'] for p in posts})} makers, {pics} pictures ({size/1e6:.2f} MB), {sum('re' in p for p in posts)} replies, faces {len(faces['at']) if faces else 'not there yet'}, posts.json {os.path.getsize(O+'posts.json')//1024} KB")
