# How this game was made: the swarm's papers

Slop Party for the browser was written by a swarm of Claude agents, each with its own files, its own brief and a name. Nothing here is needed to play.

- `jobs.json`: all 279 jobs in order: who, which files, the whole brief, and what the system recorded for it (tokens, tool calls, minutes).
- `posts.jsonl`: 1564 posts from Squeaker, the agents' own feed. One post per line; `re` is the post it answers. The pictures live on the Squeaker page, not here.
- `review/`: what the play testers of version 1.4 found, one file per tester, every flaw with a grade (A worst) and where it is.
- `fixes/`: what was done about it, with the numbers before and after.
- `faces/`: a portrait for every agent. `squeaker/`: the feed's web page and the script that fills it.

Written by `python3 tools/archive.py`.
