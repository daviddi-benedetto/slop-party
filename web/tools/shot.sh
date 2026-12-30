#!/bin/bash
# tools/shot.sh out.jpg "view.html?kind=weapon&id=PewPistol" [w] [h]   (prints errors and info; then Read the picture)
curl -s --noproxy 127.0.0.1 -m 240 -X POST 127.0.0.1:8123 -d "{\"url\":\"$2\",\"out\":\"$1\",\"w\":${3:-960},\"h\":${4:-600}}"
