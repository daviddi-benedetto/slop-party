#!/usr/bin/env python3
# tools/job.py list | show <id>
import json,sys,os
J=json.load(open(os.path.join(os.path.dirname(__file__),'../.swarm/jobs.json')))
if sys.argv[1]=='list':
  for j in J: print(j['id'],'|',j['title'],'|',' '.join(j['files']))
else:
  for j in J:
    if j['id']==sys.argv[2]: print('YOU ARE:',j['id'],'\nJOB:',j['title'],'\nYOUR FILES:',' '.join(j['files']),'\n\n'+j['brief'])
