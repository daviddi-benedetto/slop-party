FINAL
# towns18: Castle, Suburb, Stadium with fresh eyes
DONE Stadium players' tunnel: cream ceiling, painted beams, lighter floor, panels with arrows and stars (blue side, red side), seen in view.html (/tmp/towns18/sc-1.jpg final, sb-1.jpg red side; before: st-0.jpg)
DONE Stadium passages and stands: own warm light from below (hemi), the undersides were dark olive before (sb-2, sb-3)
DONE Stadium street lights hang at 1.3 m and weaker: the white burnt spot on the side-street ceiling is gone, a soft warm pool lies on the track instead (before sb-4.jpg, after sc-0.jpg); light from below less green, tunnel ceiling is cream now (sc-1.jpg)
DONE Suburb rooms and drain a little brighter (hemi .72), walls less olive (sb2-0, sb2-1, sb2-4); upstairs floors stay grey
HALF Castle: haze colour blue instead of peach, sun less orange. The sky itself is still peach and lilac at the horizon (cb-0, cb-2), its colours are in js/fx/sky.js, see NEW
DONE three new menu pictures 900x310, 79 / 87 / 83 KB, no gun, no HUD (/tmp/towns18/shots.jpg). Taken before the last Stadium nudge; not seen in the menu itself
NO crowd.js not touched: no picture of the crowd in motion. My only request with the real game gave up after 300 s in the queue
CHECKS Node, 40 s with 5 rivals on each map: 0 errors (Stadium again on the final file)
NEW: [A] js/fx/sky.js: LOOKS.Castle still has an orange horizon (hor 1,.64,.31) and lilac cloud shade (.42,.43,.64), against "blue sky, no orange"; it wins over the map's own colours. Proposal, not tried: hor [.74,.86,1], shade [.46,.56,.74], lit [1.36,1.22,1.0]
NEW: [B] js/maps/Stadium.js: view.html counts 9.1 million triangles in Stadium against .32 in Castle, already before my change. It adds up every copy of the crowd at every detail level, so it is probably not what is drawn; not measured
UNSEEN: all of this in the real game; the crowd's wave and jump; night and split screen with the new light; frame time
SCORE 7/10: pretty and readable from most places; the next point needs a truly blue Castle sky and the crowd seen moving in a real match
