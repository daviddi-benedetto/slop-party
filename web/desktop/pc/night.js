// Runs while the benchmark plays Zombies: a crowded night at once, round 16 (up to 24 at a time).
const Z=G.Z,L=[];await new Promise(r=>setTimeout(r,800));Z.parts.rounds.begin(16);
for(let i=0;i<17;i++){await new Promise(r=>setTimeout(r,1000));L.push(Z.horde.filter(z=>z.alive).length)}
return{round:Z.round,alive:L.join(' '),phase:G.phase};
