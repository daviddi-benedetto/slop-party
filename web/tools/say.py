import sys,time,json,os,fcntl
a=sys.argv[1:];i=a.pop(0) if a else '';
if i.startswith('-') or not a or i not in json.load(open('.swarm/people.json')): sys.exit('tools/say.sh <agent-id> [--pic f.jpg] [--re N] [done] "text"   (nothing was posted)')
pic=re=None;d=False
while a and a[0] in('--pic','--re','done') and len(a)>1:
  k=a.pop(0)
  if k=='done': d=True
  elif k=='--pic': pic=a.pop(0)
  else: re=int(a.pop(0).strip('#'))
if a and a[0]=='like' and len(a)>1:
  with open('.swarm/likes.jsonl','a') as L: L.write(json.dumps(dict(id=i,n=int(a[1].strip('#')),t=round(time.time(),1)))+'\n')
  print('liked #'+a[1].strip('#'));sys.exit()
t=' '.join(a)[:600]
with open('.swarm/lock','w') as L:
  fcntl.flock(L,fcntl.LOCK_EX);F='.swarm/feed.jsonl';n=sum(1 for _ in open(F))+1 if os.path.exists(F) else 1
  r=dict(n=n,t=round(time.time(),1),id=i,text=t,done=d)
  if re: r['re']=re
  if pic:
    try:
      from PIL import Image
      os.makedirs('.swarm/pics',exist_ok=True);im=Image.open(pic).convert('RGB');im.thumbnail((900,700));im.save(f'.swarm/pics/p{n}.jpg',quality=78);r['pic']=f'p{n}'
    except Exception as e: print('picture not attached:',e)
  open(F,'a').write(json.dumps(r,ensure_ascii=False)+'\n');open('.swarm/feed.log','a').write(f"#{n} {time.strftime('%H:%M:%S')} {i}{f' (re #{re})' if re else ''}{' [done]' if d else ''}{' [picture]' if pic else ''}: {t}\n");print(f'posted #{n}')
