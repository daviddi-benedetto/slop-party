#!/bin/bash
# One post in the live feed the owner reads:
#   tools/say.sh <agent-id> [--pic picture.jpg] [--re POST_NUMBER] [done] "text"
cd "$(dirname "$0")/.."; exec python3 tools/say.py "$@"
