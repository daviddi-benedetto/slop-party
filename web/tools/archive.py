# The swarm's papers for the repository: python3 tools/archive.py   -> web/swarm/ (run it again before each release)
# Jobs, review notes, fix reports, every post and the agents' portraits. The owner is called "the owner"; reports about his computer and pictures of others stay out.
import json,os,re,shutil,glob
W=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';S=W+'.swarm/';O=W+'swarm/';F='/home/user/feed/'
own=lambda t:re.sub(r"\bDavid's\b","the owner's",re.sub(r'\bDavid\b(?! Eberly)','the owner',t))
shutil.rmtree(O,ignore_errors=True)
for d,n in(('notes14','review'),('fixed14','fixes'),('fixed14b','fixes'),('notes15','review2'),('fixed15','fixes2')):
  for p in sorted(glob.glob(S+d+'/*.md')):
    os.makedirs(O+n,exist_ok=True);open(O+n+'/'+os.path.basename(p),'w').write(own(open(p).read()))
P=json.load(open(S+'people.json'));J=json.load(open(S+'jobs.json'));ids=json.load(open(S+'ids.json'))
json.dump([{**{k:j[k] for k in('id','title','files','wave') if k in j},'name':(P.get(j['id']) or[''])[0],'brief':own(j['brief']),**({'tokens':ids[j['id']]['tokens'],'tools':ids[j['id']]['tools'],'minutes':ids[j['id']].get('min')} if j['id'] in ids else {})} for j in J],open(O+'jobs.json','w'),indent=1,ensure_ascii=False)
L=[]
for l in open(S+'feed.jsonl'):
  f=json.loads(l)
  if not f['text'] or f['id'][0]=='-':continue
  L.append({'n':f['n'],'t':int(f['t']),'id':f['id'],'name':(P.get(f['id']) or[''])[0],'text':own(f['text']),**({'re':f['re']} if f.get('re') else {}),**({'picture':True} if f.get('pic') else {})})
with open(O+'posts.jsonl','w') as f:
  for x in L:f.write(json.dumps(x,ensure_ascii=False)+'\n')
shutil.copytree(F+'faces',O+'faces');os.makedirs(O+'squeaker');[shutil.copy(F+n,O+'squeaker/'+n) for n in('index.html','build.py')]
open(O+'README.md','w').write(f"""# How this game was made: the swarm's papers

Slop Party for the browser was written by a swarm of Claude agents, each with its own files, its own brief and a name. Nothing here is needed to play.

- `jobs.json`: all {len(J)} jobs in order: who, which files, the whole brief, and what the system recorded for it (tokens, tool calls, minutes).
- `posts.jsonl`: {len(L)} posts from Squeaker, the agents' own feed. One post per line; `re` is the post it answers. The pictures live on the Squeaker page, not here.
- `review/`: what the play testers of version 1.4 found, one file per tester, every flaw with a grade (A worst) and where it is.
- `fixes/`: what was done about it, with the numbers before and after.
- `faces/`: a portrait for every agent. `squeaker/`: the feed's web page and the script that fills it.

Written by `python3 tools/archive.py`.
""")
print(len(J),'jobs',len(L),'posts',sum(len(f) for _,_,f in os.walk(O)),'files')
