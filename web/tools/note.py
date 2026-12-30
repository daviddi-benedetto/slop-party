#!/usr/bin/env python3
# The review notes of wave 10 by file: tools/note.py js/ui/hud.js [more files]  or by finding: tools/note.py hud15#3 dress14#1  (add --list for titles only)
import re,glob,sys,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));A=[a for a in sys.argv[1:] if a!='--list'];ALT={'combat.js':['js/game/combat.js'],'banners.js':['js/ui/banners.js'],'move.js':['js/sfx/move.js']}
for p in sorted(glob.glob('.swarm/notes14/*.md')):
  w=os.path.basename(p)[:-3];t=open(p).read()
  for i,m in enumerate(re.finditer(r'^### \[([ABC])\] (.*?)\n(.*?)(?=^### |^## |^`?KEEP|\Z)',t,re.S|re.M),1):
    f=set(re.findall(r'[\w./-]*\.(?:js|css|html|json|py|mjs)',' '.join(re.findall(r'File[s]?\W[^\n]*',m[3]))));f|={g for x in list(f) for g in ALT.get(x,[]) if not (w=='sound14' and x=='combat.js')}
    if w=='sound14' and 'combat.js' in f:f.add('js/sfx/combat.js')
    if any(a==f'{w}#{i}' or a in f or a==w for a in A): print(f'\n=== {w}#{i} [{m[1]}] {m[2]}   (by @{w}; files {" ".join(sorted(x for x in f if "/" in x))})'+('' if '--list' in sys.argv else '\n'+m[3].strip()))
  if any(a==w for a in A):
    k=re.search(r'^`?KEEP.*',t,re.S|re.M);print(k[0] if k else '')
