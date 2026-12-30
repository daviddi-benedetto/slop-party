// Runs while the benchmark plays Zombies: a full night at once, round 8.
await new Promise(r=>setTimeout(r,1500));G.Z.parts.rounds.begin(8);await new Promise(r=>setTimeout(r,9000));
return{round:G.Z.round,alive:G.Z.horde.filter(z=>z.alive).length,phase:G.phase};
