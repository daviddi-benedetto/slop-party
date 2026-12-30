// Every weapon, loaded once at startup. A broken or missing file only removes that weapon.
export const WEAPON_IDS=['PewPistol','BananaBlaster','PopcornSMG','Zapper','ThrowingKnives','PlasmaRifle','GumballCannon','Flamethrower','Twins','Magnum','Tripler','PumpShotgun','LaserKatana','Longshot','Minigun','Sticky','Ripper','Spear','Cluster','AssaultRifle','PirateCannon','WarHammer','RocketLauncher','RayGun','FrostStaff','FlameStaff','StormStaff','Vortex'];
export const WEAPONS={};
export async function loadWeapons(){const r=await Promise.all(WEAPON_IDS.map(id=>import(`./${id}.js`).then(m=>m.default).catch(e=>(console.warn('weapon '+id,e.message),null))));r.forEach((d,i)=>{if(d)WEAPONS[WEAPON_IDS[i]]=d});return WEAPONS}
export const TIERS=[{name:'Basic',c:'#8d97a5'},{name:'Rare',c:'#3a98e8'},{name:'Epic',c:'#a85cda'},{name:'Ultimate',c:'#ff8a2b'},{name:'Magical',c:'#ff5fa8'}];
