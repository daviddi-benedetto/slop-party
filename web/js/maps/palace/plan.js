// Slop Palace, the plan: a family fun centre where the birthday party never ended. Rooms, doors, windows and the places of everything you can use (shape: js/game/zombies/state.js).
//            z -30 ┌ fence ───────┬── backstage ──┐
//                  │   car park   │  power, dark  ├── z -18 ───┐
//            z -12 │  (outside)   ├── party hall ─┤  kitchen    │      doors: the numbers are tickets
//            z   4 ├─ arcade ─────┤  stage, tables├─ play zone ─┤      loops: lobby, arcade, hall · lobby, play zone, kitchen, hall · hall, backstage, car park, arcade
//            z  12 │              ├── lobby ──────┤             │
//            z  30 └──────────────┴───(start)─────┴─────────────┘
//               x -40           -14              14            40
const H=Math.PI/2,PI=Math.PI;
export const WALL=.6;
export const ROOMS=[
 {id:'lobby',name:'Lobby',x0:-14,z0:12,x1:14,z1:30,y0:-1,y1:9,h:5.5},{id:'hall',name:'Party hall',x0:-14,z0:-12,x1:14,z1:12,y0:-1,y1:12,h:9},{id:'arcade',name:'Arcade',x0:-40,z0:4,x1:-14,z1:30,y0:-1,y1:9,h:6},
 {id:'play',name:'Play zone',x0:14,z0:4,x1:40,z1:30,y0:-1,y1:11,h:8},{id:'kitchen',name:'Kitchen',x0:14,z0:-18,x1:40,z1:4,y0:-1,y1:9,h:5},{id:'stage',name:'Backstage',x0:-14,z0:-30,x1:14,z1:-12,y0:-1,y1:9,h:6.5},{id:'yard',name:'Car park',x0:-40,z0:-30,x1:-14,z1:4,y0:-3,y1:40,h:0}];
const door=(id,x,z,ry,cost,name,a,b,junk=false,w=4)=>({id,x,y:0,z,w,h:3.4,ry,cost,name,rooms:[a,b],junk});
const win=(id,x,z,ry,room,w=1.9)=>({id,x,y:.9,z,w,h:1.8,ry,room,out:{x:x+Math.sin(ry)*2.6,y:0,z:z+Math.cos(ry)*2.6}});       // out: behind the wall, seen from the room
const gun=(id,x,y,z,ry,cost,room)=>({id,x,y,z,ry,cost,room}),drink=(id,x,z,ry,room)=>({id,x,y:0,z,ry,room});
export const PLAN={
 start:[[-3,24],[3,24],[-6,20],[6,20],[0,27],[0,18]].map(([x,z])=>({x,y:0,z,yaw:0})),
 rooms:ROOMS,
 doors:[door('hall',0,12,0,750,'Party hall','lobby','hall'),door('arcade',-14,22,H,750,'Arcade','lobby','arcade'),door('play',14,22,H,750,'Play zone','lobby','play'),door('arcadehall',-14,8,H,1000,'Party hall','arcade','hall',true),
  door('playkitchen',28,4,0,1000,'Kitchen','play','kitchen'),door('hallkitchen',14,-4,H,1000,'Kitchen','hall','kitchen'),door('backstage',9,-12,0,1250,'Backstage','hall','stage'),door('arcadeyard',-27,4,0,1250,'Car park','arcade','yard',true),
  door('yardstage',-14,-22,H,1000,'Backstage','yard','stage',true),door('kitchenstage',14,-15,H,1000,'Backstage','kitchen','stage',true)],
 windows:[win('l1',-8,30,0,'lobby'),win('l2',8,30,0,'lobby'),win('a1',-40,12,-H,'arcade'),win('a2',-40,24,-H,'arcade'),win('a3',-27,30,0,'arcade'),win('p1',40,12,H,'play'),win('p2',40,24,H,'play'),win('p3',27,30,0,'play'),
  win('k1',40,-8,H,'kitchen'),win('k2',27,-18,PI,'kitchen'),win('b1',-7,-30,PI,'stage'),win('b2',7,-30,PI,'stage')],
 spawns:[['yard',-34,-20,'dirt'],['yard',-20,-8,'dirt'],['yard',-30,-3,'dirt'],['yard',-37,-10,'dirt'],['yard',-22,-27,'dirt'],['hall',-4,-9.6,'hatch',1],['hall',11,9,'hatch'],['kitchen',36,-14,'hatch'],['stage',-11,-27,'hatch'],['arcade',-18,27,'hatch'],['play',18,8,'hatch']].map(([room,x,z,how,y=0])=>({room,x,y,z,how})),
 guns:[gun('Magnum',-13.6,1.5,16,-H,500,'lobby'),gun('PopcornSMG',13.6,1.5,16,H,750,'lobby'),gun('PumpShotgun',-13.6,1.5,2,-H,1200,'hall'),gun('Zapper',-24,1.5,29.6,0,1000,'arcade'),gun('Tripler',39.6,1.5,18,H,1000,'play'),gun('PlasmaRifle',20,1.5,-17.6,PI,1500,'kitchen'),gun('AssaultRifle',-2,1.5,-12.4,0,2000,'stage'),gun('Longshot',-14.4,1.5,-6,H,1500,'yard')],
 drinks:[drink('buddy',-5,29.2,0,'lobby'),drink('tank',38.9,-2,H,'kitchen'),drink('slick',-39,18,-H,'arcade'),drink('double',12.9,-20,H,'stage'),drink('zoom',-38.6,-4,-H,'yard'),drink('pocket',12.9,2,H,'hall'),drink('splash',38.9,8,H,'play'),drink('eagle',-12.9,-8,-H,'hall')],
 slop:{x:-34,y:0,z:-27,ry:PI},                          // the Slopinator, in the car park
 power:{x:0,y:1.4,z:-29.6,ry:PI},                       // the big switch, backstage
 boxes:[{room:'play',x:36,z:27,ry:0},{room:'arcade',x:-37,z:7,ry:PI},{room:'hall',x:-11,z:-10.6,ry:PI},{room:'kitchen',x:17,z:-15,ry:-H},{room:'stage',x:-12,z:-14,ry:-H},{room:'yard',x:-17,z:1.6,ry:0}].map(b=>({y:0,...b})),
 traps:[{id:'zap',kind:'zap',x:0,y:0,z:12,w:4,d:1.6,ry:0,cost:1000,panel:{x:3.2,y:1.4,z:12.4,ry:PI},room:'hall'},{id:'spin',kind:'spin',x:0,y:0,z:0,w:9,d:9,ry:0,cost:1250,panel:{x:-13.6,y:1.4,z:-3,ry:-H},room:'hall'},{id:'oven',kind:'oven',x:14,y:0,z:-4,w:4,d:3,ry:H,cost:1000,panel:{x:14.4,y:1.4,z:-7.4,ry:-H},room:'kitchen'}],
 boss:{x:0,y:1,z:-9}};
