"use strict";
/* ============================================================
   AETHERIA — Blade of the Violet Star
   Genshin-style 3D action game: open world, combat, exploration,
   and an original gacha system (visible luck meter, moon portal).
   Three.js, fully offline. Touch + keyboard/mouse.
   ============================================================ */
const $ = id => document.getElementById(id);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const lerp = (a,b,t)=>a+(b-a)*t;
const rand = (a,b)=>a+Math.random()*(b-a);
const dist2D = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

/* ---------------- Save / gacha data ---------------- */
const SAVE_KEY = "aetheria_save_v1";
const ITEMS = [
  // weapons: dmg = base attack added to hero
  {id:"w_train", type:"weapon", name:"Training Blade",      rarity:3, dmg:10, color:0xb8c4d4, glow:0x000000},
  {id:"w_ember", type:"weapon", name:"Ember Edge",          rarity:3, dmg:12, color:0xff8c42, glow:0x903c00},
  {id:"w_frost", type:"weapon", name:"Frost Fang",          rarity:3, dmg:12, color:0x8fe8ff, glow:0x0a4a66},
  {id:"w_verd",  type:"weapon", name:"Verdant Saber",       rarity:3, dmg:13, color:0x7ee787, glow:0x14532d},
  {id:"w_storm", type:"weapon", name:"Stormbrand",          rarity:4, dmg:18, color:0x60a5fa, glow:0x1d4ed8},
  {id:"w_rose",  type:"weapon", name:"Rose Thorn",          rarity:4, dmg:19, color:0xf9a8d4, glow:0x9d174d},
  {id:"w_obsid", type:"weapon", name:"Obsidian Fang",       rarity:4, dmg:20, color:0x3b3355, glow:0x6d28d9},
  {id:"w_solar", type:"weapon", name:"Solarbrand",          rarity:4, dmg:21, color:0xfcd34d, glow:0xb45309},
  {id:"w_violet",type:"weapon", name:"Violet Starblade",    rarity:5, dmg:30, color:0xc4b5fd, glow:0x8b5cf6},
  {id:"w_moon",  type:"weapon", name:"Moonfall Requiem",    rarity:5, dmg:34, color:0xe9d5ff, glow:0xa855f7},
  {id:"w_eclipse",type:"weapon",name:"Eclipse Sovereign",   rarity:5, dmg:38, color:0x1e1b2e, glow:0xd946ef},
  // companions: power = damage per shot (Luna also heals)
  {id:"c_ember", type:"companion", name:"Ember Sprite",     rarity:3, power:5,  color:0xff9a3c, kind:"sprite"},
  {id:"c_bubble",type:"companion", name:"Bubble Wisp",      rarity:3, power:5,  color:0x7dd3fc, kind:"wisp"},
  {id:"c_leaf",  type:"companion", name:"Leaf Pixie",       rarity:3, power:6,  color:0x86efac, kind:"pixie"},
  {id:"c_owl",   type:"companion", name:"Storm Owl",        rarity:4, power:11, color:0x93c5fd, kind:"owl"},
  {id:"c_rose",  type:"companion", name:"Rose Fairy",       rarity:4, power:12, color:0xfda4af, kind:"fairy"},
  {id:"c_fox",   type:"companion", name:"Frost Fox",        rarity:4, power:13, color:0xe0f2fe, kind:"fox"},
  {id:"c_luna",  type:"companion", name:"Luna, Moon Moth",  rarity:5, power:18, color:0xe9d5ff, kind:"moth", heals:true},
  {id:"c_void",  type:"companion", name:"Void Dragon Whelp",rarity:5, power:24, color:0xa855f7, kind:"dragon"},
  // skins: palette swaps {coat, trim, hair, scarf}
  {id:"s_violet", type:"skin", name:"Violet Traveler",   rarity:3, pal:{coat:0x2a1b4a,trim:0x8b5cf6,hair:0x1c1526,scarf:0x7c3aed}},
  {id:"s_crimson",type:"skin", name:"Crimson Wanderer",  rarity:3, pal:{coat:0x4a1220,trim:0xef4444,hair:0x2a0f14,scarf:0xdc2626}},
  {id:"s_azure",  type:"skin", name:"Azure Knight",      rarity:3, pal:{coat:0x12294a,trim:0x38bdf8,hair:0x101c2e,scarf:0x0284c7}},
  {id:"s_dawn",   type:"skin", name:"Golden Dawn",       rarity:4, pal:{coat:0x4a3410,trim:0xfbbf24,hair:0x3a2a12,scarf:0xf59e0b}},
  {id:"s_sakura", type:"skin", name:"Sakura Dream",      rarity:4, pal:{coat:0x4a1f38,trim:0xf9a8d4,hair:0x3a1a2e,scarf:0xec4899}},
  {id:"s_eclipse",type:"skin", name:"Eclipse King",      rarity:5, pal:{coat:0x0d0a18,trim:0xd946ef,hair:0x0a0812,scarf:0x9333ea}},
  {id:"s_star",   type:"skin", name:"Starlight Sovereign",rarity:5,pal:{coat:0xe8e4f5,trim:0x8b5cf6,hair:0xd9d2f0,scarf:0xa855f7}},
];
const itemById = id => ITEMS.find(i=>i.id===id);
const RATES = {5:0.03, 4:0.15};           // 3-star = 82%
const PITY_MAX = 50;                        // visible luck meter -> guaranteed 5-star
const COST_SINGLE = 100, COST_TEN = 900;    // Star Crystals (in-game only)

let save = loadSave();
function defaultSave(){
  return { crystals:500, pity:0, shards:0, lastFree:"",
    inv:{ w_train:{count:1,level:1}, s_violet:{count:1,level:1} },
    equipped:{ weapon:"w_train", companion:null, skin:"s_violet" } };
}
function loadSave(){
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.inv && s.equipped) return Object.assign(defaultSave(), s);
  } catch(e){}
  return defaultSave();
}
function persist(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }catch(e){} }
function weaponDamage(){
  const w = itemById(save.equipped.weapon) || itemById("w_train");
  const lvl = (save.inv[w.id]||{}).level || 1;
  return Math.round(w.dmg * (1 + 0.15*(lvl-1)));
}
function rollRarity(){
  if (save.pity + 1 >= PITY_MAX) return 5;               // luck meter full
  const r = Math.random();
  if (r < RATES[5]) return 5;
  if (r < RATES[5] + RATES[4]) return 4;
  return 3;
}
function doPull(){
  const rarity = rollRarity();
  const pool = ITEMS.filter(i=>i.rarity===rarity);
  const item = pool[Math.floor(Math.random()*pool.length)];
  save.pity = rarity===5 ? 0 : save.pity + 1;
  let isNew = false, shardsGained = 0;
  if (!save.inv[item.id]) { save.inv[item.id] = {count:1, level:1}; isNew = true; }
  else { save.inv[item.id].count++;
    shardsGained = rarity===5 ? 60 : rarity===4 ? 20 : 5;
    save.shards += shardsGained; }
  persist();
  return { item, isNew, shardsGained };
}
function doTenPull(){
  const results = [];
  for (let i=0;i<10;i++) results.push(doPull());
  if (!results.some(r=>r.item.rarity>=4)){          // guaranteed 4-star+
    // upgrade the last 3-star into a random 4-star
    const idx = results.map((r,i)=>r.item.rarity===3?i:-1).filter(i=>i>=0).pop();
    const old = results[idx];
    // refund the duplicate shards the replaced pull granted (if any)
    if (old.shardsGained) save.shards -= old.shardsGained;
    if (!old.isNew) save.inv[old.item.id].count--;
    else delete save.inv[old.item.id];
    const pool = ITEMS.filter(i=>i.rarity===4);
    const item = pool[Math.floor(Math.random()*pool.length)];
    let isNew=false, shardsGained=0;
    if (!save.inv[item.id]){ save.inv[item.id]={count:1,level:1}; isNew=true; }
    else { save.inv[item.id].count++; shardsGained=20; save.shards+=20; }
    results[idx] = { item, isNew, shardsGained, guaranteed:true };
    persist();
  }
  return results;
}

/* ---------------- Renderer / scene ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:"high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.domElement.className = "webgl";
$("game").appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ec9ee);
scene.fog = new THREE.Fog(0xa8d4f0, 90, 340);
const camera = new THREE.PerspectiveCamera(58, innerWidth/innerHeight, 0.1, 900);

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5a7a4a, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d9, 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-55; sun.shadow.camera.right=55;
sun.shadow.camera.top=55; sun.shadow.camera.bottom=-55;
sun.shadow.camera.far=260; sun.shadow.bias=-0.0006;
scene.add(sun); scene.add(sun.target);

addEventListener("resize", ()=>{
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ---------------- World shape ---------------- */
const WORLD_R = 285;
const POND = { x:64, z:52, r:26 };
const VILLAGE = { x:0, z:14, r:34 };
function smoothstep(a,b,x){ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
function groundH(x,z){
  let h = Math.sin(x*0.018)*Math.cos(z*0.015)*5.2
        + Math.sin(x*0.045+1.7)*Math.cos(z*0.04+0.6)*2.1
        + Math.sin((x+z)*0.011)*3.4;
  const dv = Math.hypot(x-VILLAGE.x, z-VILLAGE.z);
  h = lerp(0.4, h, smoothstep(16, VILLAGE.r+22, dv));            // flat village
  const dp = Math.hypot(x-POND.x, z-POND.z);
  h = lerp(-2.4, h, smoothstep(POND.r*0.55, POND.r+16, dp));     // pond basin
  const d = Math.hypot(x,z);
  h += smoothstep(215, 300, d) * 26;                              // rim hills
  return h;
}

function buildTerrain(){
  const size = 640, seg = 150;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI/2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count*3);
  const cGrass=new THREE.Color(0x63b04e), cGrass2=new THREE.Color(0x8fce62),
        cSand=new THREE.Color(0xe6d29a), cRock=new THREE.Color(0x8a8496),
        cSnow=new THREE.Color(0xf4f7ff), c = new THREE.Color();
  for (let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i), h=groundH(x,z);
    pos.setY(i,h);
    const n = 0.5+0.5*Math.sin(x*0.35)*Math.cos(z*0.31);
    c.copy(cGrass).lerp(cGrass2, n);
    if (h < 0.15) c.lerp(cSand, smoothstep(0.15,-1.2,h));
    if (h > 13) c.lerp(cRock, smoothstep(13,22,h));
    if (h > 25) c.lerp(cSnow, smoothstep(25,34,h));
    colors[i*3]=c.r; colors[i*3+1]=c.g; colors[i*3+2]=c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors:true}));
  ground.receiveShadow = true;
  scene.add(ground);

  // pond water
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(POND.r+4, 40),
    new THREE.MeshPhongMaterial({color:0x3fa7d6, transparent:true, opacity:0.78,
      shininess:160, specular:0xbfeaff}));
  water.rotation.x = -Math.PI/2;
  water.position.set(POND.x, -0.55, POND.z);
  scene.add(water);
  return water;
}
const waterMesh = buildTerrain();

function scatterPos(minD=0, maxD=WORLD_R-14){
  for (let tries=0; tries<40; tries++){
    const a = Math.random()*Math.PI*2, d = rand(minD, maxD);
    const x = Math.cos(a)*d, z = Math.sin(a)*d;
    if (Math.hypot(x-VILLAGE.x,z-VILLAGE.z) < 24) continue;
    if (Math.hypot(x-POND.x,z-POND.z) < POND.r+3) continue;
    return {x,z};
  }
  return {x:40,z:-40};
}
const dummy = new THREE.Object3D();
function instanced(geo, mat, transforms, colors){
  const m = new THREE.InstancedMesh(geo, mat, transforms.length);
  transforms.forEach((t,i)=>{
    dummy.position.copy(t.p); dummy.rotation.set(t.rx||0, t.ry||0, t.rz||0);
    dummy.scale.setScalar(t.s||1); dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    if (colors) m.setColorAt(i, colors[i]);
  });
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m); return m;
}
function buildNature(){
  const trees = [], trunks = [], rocks = [], flowers = [], fCols = [], grass = [];
  const flowerPalette = [0xf9a8d4,0xfbbf24,0xe879f9,0xffffff,0x93c5fd].map(h=>new THREE.Color(h));
  for (let i=0;i<340;i++){
    const {x,z} = scatterPos(30); const s = rand(0.8,1.7), y = groundH(x,z);
    trunks.push({p:new THREE.Vector3(x,y+1.1*s,z), s, ry:rand(0,6.28)});
    trees.push({p:new THREE.Vector3(x,y+(2.2+1.5)*s,z), s, ry:rand(0,6.28)});
  }
  for (let i=0;i<130;i++){
    const {x,z} = scatterPos(18);
    rocks.push({p:new THREE.Vector3(x,groundH(x,z)+0.3,z), s:rand(0.5,2.2),
      rx:rand(0,3), ry:rand(0,3), rz:rand(0,3)});
  }
  for (let i=0;i<420;i++){
    const {x,z} = scatterPos(8);
    flowers.push({p:new THREE.Vector3(x,groundH(x,z)+0.32,z), s:rand(0.7,1.3)});
    fCols.push(flowerPalette[i%flowerPalette.length]);
  }
  for (let i=0;i<650;i++){
    const {x,z} = scatterPos(6);
    grass.push({p:new THREE.Vector3(x,groundH(x,z)+0.35,z), s:rand(0.7,1.5), ry:rand(0,6.28)});
  }
  instanced(new THREE.CylinderGeometry(0.22,0.34,2.4,6),
    new THREE.MeshLambertMaterial({color:0x6b4a2f}), trunks);
  instanced(new THREE.ConeGeometry(1.9,4.6,8),
    new THREE.MeshLambertMaterial({color:0x2f7d43}), trees);
  instanced(new THREE.DodecahedronGeometry(0.9,0),
    new THREE.MeshLambertMaterial({color:0x8d8798, flatShading:true}), rocks);
  const fl = instanced(new THREE.SphereGeometry(0.17,6,5),
    new THREE.MeshLambertMaterial({color:0xffffff}), flowers, fCols);
  fl.castShadow = false;
  const gr = instanced(new THREE.ConeGeometry(0.32,0.85,5),
    new THREE.MeshLambertMaterial({color:0x4c9a3f}), grass);
  gr.castShadow = false;

  // rim mountains with snow caps
  const mMat = new THREE.MeshLambertMaterial({color:0x7d7694, flatShading:true});
  const sMat = new THREE.MeshLambertMaterial({color:0xf4f7ff, flatShading:true});
  for (let i=0;i<26;i++){
    const a = i/26*Math.PI*2 + rand(-0.08,0.08), d = rand(305,355);
    const x=Math.cos(a)*d, z=Math.sin(a)*d, hgt=rand(46,88), rad=rand(34,58);
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad,hgt,6), mMat);
    m.position.set(x,hgt/2-4,z); m.rotation.y=rand(0,3); scene.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(rad*0.34,hgt*0.34,6), sMat);
    cap.position.set(x,hgt-4-hgt*0.17,z); cap.rotation.y=m.rotation.y; scene.add(cap);
  }
  // drifting clouds
  window.__clouds = [];
  const cloudMat = new THREE.MeshLambertMaterial({color:0xffffff, transparent:true, opacity:0.88});
  for (let i=0;i<16;i++){
    const g = new THREE.Group();
    const n = 3+Math.floor(Math.random()*3);
    for (let j=0;j<n;j++){
      const s = new THREE.Mesh(new THREE.SphereGeometry(rand(4,8),10,8), cloudMat);
      s.position.set(j*rand(4,6)-n*2.4, rand(-1,1), rand(-2.5,2.5));
      s.scale.y = 0.45; g.add(s);
    }
    g.position.set(rand(-300,300), rand(58,86), rand(-300,300));
    scene.add(g); window.__clouds.push(g);
  }
}
buildNature();

const colliders = [];   // {x,z,r}
function buildVillage(){
  const wallM = new THREE.MeshLambertMaterial({color:0xf3e5cf});
  const roofM = new THREE.MeshLambertMaterial({color:0x8a4b3a});
  const woodM = new THREE.MeshLambertMaterial({color:0x6b4a2f});
  const winM  = new THREE.MeshBasicMaterial({color:0xffd98a});
  const spots = [[-13,2],[12,-4],[-8,26],[15,24],[0,-14],[-20,14],[21,10]];
  spots.forEach(([x,z],i)=>{
    const g = new THREE.Group(), y = groundH(x,z);
    const w=rand(5,7), d=rand(5,6.5), h=rand(3.2,4);
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), wallM);
    walls.position.y = h/2; walls.castShadow = walls.receiveShadow = true; g.add(walls);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.78, 2.6, 4), roofM);
    roof.position.y = h+1.3; roof.rotation.y = Math.PI/4;
    roof.scale.set(1,1,d/w); roof.castShadow = true; g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1,2.1,0.12), woodM);
    door.position.set(0,1.05,d/2+0.05); g.add(door);
    [-1,1].forEach(s=>{
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95,0.95,0.1), winM);
      win.position.set(s*w*0.28, h*0.58, d/2+0.05); g.add(win);
    });
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7,1.6,0.7),
      new THREE.MeshLambertMaterial({color:0x9a8f8a}));
    chim.position.set(w*0.28, h+1.6, 0); chim.castShadow = true; g.add(chim);
    g.position.set(x,y,z); g.rotation.y = rand(0,Math.PI*2);
    scene.add(g);
    colliders.push({x, z, r:Math.max(w,d)*0.62});
  });
  // village lamp posts with violet glow
  const lampM = new THREE.MeshBasicMaterial({color:0xd8b4fe});
  [[-6,10],[7,16],[0,2],[-15,20],[16,2]].forEach(([x,z])=>{
    const y = groundH(x,z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,3.4,6), woodM);
    pole.position.set(x,y+1.7,z); pole.castShadow=true; scene.add(pole);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.34,10,8), lampM);
    orb.position.set(x,y+3.55,z); scene.add(orb);
  });
  // a stone well at the village heart
  const well = new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.65,1.1,10,1,true),
    new THREE.MeshLambertMaterial({color:0x9a93a8, side:THREE.DoubleSide}));
  well.position.set(2, groundH(2,12)+0.55, 12); well.castShadow=true; scene.add(well);
  colliders.push({x:2,z:12,r:1.9});
}
buildVillage();

/* ---------------- Hero (procedural anime swordsman) ---------------- */
const skinMats = {};   // materials recoloured by skins
function lam(color, extra){ return new THREE.MeshLambertMaterial(Object.assign({color}, extra||{})); }
function box(w,h,d,mat,x=0,y=0,z=0){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
  m.position.set(x,y,z); m.castShadow = true; return m;
}
function buildHero(){
  const g = new THREE.Group();
  skinMats.coat = lam(0x2a1b4a); skinMats.trim = lam(0x8b5cf6);
  skinMats.hair = lam(0x1c1526); skinMats.scarf = lam(0x7c3aed);
  const skin = lam(0xf2c9a4), dark = lam(0x17121f), boot = lam(0x241a33);

  const hips = new THREE.Group(); hips.position.y = 1.02; g.add(hips);
  // coat skirt (open cone)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.58,0.85,10,1,true),
    new THREE.MeshLambertMaterial({color:0x2a1b4a, side:THREE.DoubleSide}));
  skirt.material = skinMats.coat; skirt.position.y = -0.28; skirt.castShadow = true;
  hips.add(skirt);
  // torso
  const torso = box(0.62,0.78,0.36, skinMats.coat, 0,0.42,0); hips.add(torso);
  const chest = box(0.5,0.34,0.4, skinMats.trim, 0,0.62,0.01); hips.add(chest);
  const belt = box(0.66,0.13,0.4, lam(0xd9a441), 0,0.06,0); hips.add(belt);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11),
    new THREE.MeshBasicMaterial({color:0xc084fc}));
  gem.position.set(0,0.62,0.24); hips.add(gem);
  // scarf
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27,0.13,8,16), skinMats.scarf);
  scarf.rotation.x = Math.PI/2.25; scarf.position.y = 0.88; scarf.castShadow=true; hips.add(scarf);
  const scarfTail = box(0.2,0.62,0.06, skinMats.scarf, 0.16,0.55,-0.26);
  scarfTail.rotation.x = 0.25; hips.add(scarfTail);

  // head + anime hair
  const headG = new THREE.Group(); headG.position.y = 1.18; hips.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31,18,14), skin);
  head.scale.y = 1.08; head.castShadow = true; headG.add(head);
  const eyeM = new THREE.MeshBasicMaterial({color:0x2a1245});
  [-0.11,0.11].forEach(x=>{
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045,8,8), eyeM);
    eye.position.set(x,0.02,0.285); eye.scale.set(0.8,1.5,0.5); headG.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016,6,6),
      new THREE.MeshBasicMaterial({color:0xd8b4fe}));
    glint.position.set(x+0.015,0.06,0.31); headG.add(glint);
  });
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.345,18,12,0,Math.PI*2,0,Math.PI*0.62),
    skinMats.hair);
  hairTop.position.y = 0.07; hairTop.castShadow = true; headG.add(hairTop);
  for (let i=0;i<9;i++){                       // spiky fringe + back spikes
    const a = (i/8-0.5)*Math.PI*1.25;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11,0.42,5), skinMats.hair);
    spike.position.set(Math.sin(a)*0.3, 0.16-Math.abs(Math.sin(a))*0.1, Math.cos(a)*0.3);
    spike.rotation.set(Math.cos(a)*0.85, 0, -Math.sin(a)*0.85);
    spike.castShadow = true; headG.add(spike);
  }
  const ahoge = new THREE.Mesh(new THREE.TorusGeometry(0.13,0.035,6,10,Math.PI*0.9), skinMats.hair);
  ahoge.position.set(0.05,0.44,0); ahoge.rotation.z = -0.5; headG.add(ahoge);

  // arms (shoulder pivots)
  function arm(side){
    const sh = new THREE.Group(); sh.position.set(0.4*side, 0.74, 0); hips.add(sh);
    const upper = box(0.2,0.52,0.22, skinMats.coat, 0,-0.24,0); sh.add(upper);
    const cuff = box(0.24,0.16,0.26, skinMats.trim, 0,-0.5,0); sh.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11,10,8), skin);
    hand.position.y = -0.66; hand.castShadow = true; sh.add(hand);
    sh.rotation.z = 0.14*side;
    return sh;
  }
  const armL = arm(-1), armR = arm(1);
  // sword in right hand
  const sword = new THREE.Group(); sword.position.set(0,-0.66,0.05); armR.add(sword);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.34,8), dark);
  grip.position.y = -0.05; sword.add(grip);
  const guard = box(0.34,0.07,0.12, lam(0xd9a441), 0,0.15,0); sword.add(guard);
  const bladeMat = new THREE.MeshPhongMaterial({color:0xb8c4d4, shininess:120,
    specular:0xffffff, emissive:0x000000});
  const blade = box(0.11,1.35,0.035, bladeMat, 0,0.86,0); sword.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.078,0.3,4), bladeMat);
  tip.position.y = 1.68; tip.rotation.y = Math.PI/4; tip.scale.z = 0.32;
  tip.castShadow = true; sword.add(tip);
  sword.rotation.x = Math.PI;                  // blade points down at rest
  // slash trail
  const trail = new THREE.Mesh(
    new THREE.RingGeometry(0.7,2.15,24,1,0,Math.PI*0.95),
    new THREE.MeshBasicMaterial({color:0xc084fc, transparent:true, opacity:0,
      side:THREE.DoubleSide, depthWrite:false}));
  trail.rotation.x = -Math.PI/2.4; trail.position.y = 1.25; g.add(trail);

  // legs (hip pivots)
  function leg(side){
    const hip = new THREE.Group(); hip.position.set(0.17*side,-0.05,0); hips.add(hip);
    hip.add(box(0.23,0.62,0.26, dark, 0,-0.34,0));
    hip.add(box(0.25,0.34,0.3, boot, 0,-0.78,0.03));
    return hip;
  }
  const legL = leg(-1), legR = leg(1);
  g.traverse(o=>{ if(o.isMesh) o.castShadow = true; });
  return { group:g, hips, headG, armL, armR, legL, legR, sword, bladeMat, trail, scarfTail };
}
const hero = buildHero();
scene.add(hero.group);

function applySkin(){
  const s = itemById(save.equipped.skin) || itemById("s_violet");
  skinMats.coat.color.setHex(s.pal.coat);
  skinMats.trim.color.setHex(s.pal.trim);
  skinMats.hair.color.setHex(s.pal.hair);
  skinMats.scarf.color.setHex(s.pal.scarf);
}
function applyWeapon(){
  const w = itemById(save.equipped.weapon) || itemById("w_train");
  hero.bladeMat.color.setHex(w.color);
  hero.bladeMat.emissive.setHex(w.glow);
  const s = w.rarity===5 ? 1.22 : w.rarity===4 ? 1.1 : 1;
  hero.sword.scale.setScalar(s);
}

/* ---------------- Companion (gacha follower) ---------------- */
let companion = null;   // {group, body, wingL, wingR, item, shootT}
function buildCompanion(){
  if (companion){ scene.remove(companion.group); companion = null; }
  const item = itemById(save.equipped.companion);
  if (!item) return;
  const g = new THREE.Group();
  const bodyM = new THREE.MeshPhongMaterial({color:item.color, shininess:90,
    emissive:item.color, emissiveIntensity:0.35});
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34,16,12), bodyM);
  body.castShadow = true; g.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24,12,10),
    lam(0xffffff)); belly.position.set(0,-0.1,0.14); g.add(belly);
  const eyeM = new THREE.MeshBasicMaterial({color:0x1c1030});
  [-0.12,0.12].forEach(x=>{
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.05,8,8), eyeM);
    e.position.set(x,0.06,0.3); e.scale.y=1.4; g.add(e);
  });
  const wingM = new THREE.MeshLambertMaterial({color:0xffffff, transparent:true,
    opacity:0.75, side:THREE.DoubleSide});
  function wing(side){
    const w = new THREE.Group(); w.position.set(0.3*side,0.14,-0.05);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.34,10,0,Math.PI), wingM);
    m.position.x = 0.3*side; m.rotation.z = side>0?0:Math.PI;
    w.add(m); g.add(w); return w;
  }
  const wingL = wing(-1), wingR = wing(1);
  if (item.kind==="owl" || item.kind==="fox" || item.kind==="dragon"){
    [-1,1].forEach(s=>{
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11,0.3,5), bodyM);
      ear.position.set(0.18*s,0.36,0); ear.rotation.z=-0.25*s; g.add(ear);
    });
  }
  if (item.kind==="dragon"){
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14,0.7,6), bodyM);
    tail.position.set(0,-0.05,-0.55); tail.rotation.x = -Math.PI/2.3; g.add(tail);
  }
  if (item.rarity===5){
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.3,0.035,8,24),
      new THREE.MeshBasicMaterial({color:0xfde68a}));
    halo.rotation.x = Math.PI/2.4; halo.position.y = 0.48; g.add(halo);
  }
  scene.add(g);
  companion = { group:g, body, wingL, wingR, item, shootT:1.2,
    pos:new THREE.Vector3(2,3,18) };
}
const projectiles = [];
function companionShoot(target){
  const item = companion.item;
  const lvl = (save.inv[item.id]||{}).level || 1;
  const dmg = Math.round(item.power * (1 + 0.2*(lvl-1)));
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8),
    new THREE.MeshBasicMaterial({color:item.color}));
  mesh.position.copy(companion.group.position);
  scene.add(mesh);
  projectiles.push({ mesh, target, dmg, heals:!!item.heals, t:0 });
  sfx("shoot");
}

/* ---------------- Enemies: shadow slimes ---------------- */
const enemies = [];
function buildSlime(x,z,boss=false){
  const g = new THREE.Group();
  const col = boss ? 0x4c1d95 : [0x5b21b6,0x166534,0x9d174d][Math.floor(Math.random()*3)];
  const bodyM = new THREE.MeshPhongMaterial({color:col, shininess:70,
    transparent:true, opacity:0.92, emissive:col, emissiveIntensity:0.18});
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.85,18,14), bodyM);
  body.scale.y = 0.78; body.position.y = 0.62; body.castShadow = true; g.add(body);
  const eyeM = new THREE.MeshBasicMaterial({color:0xfde047});
  [-0.3,0.3].forEach(ex=>{
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8), eyeM);
    e.position.set(ex,0.78,0.72); e.scale.set(0.75,1.25,0.5); g.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.055,8,8),
      new THREE.MeshBasicMaterial({color:0x12081f}));
    p.position.set(ex,0.78,0.84); g.add(p);
  });
  [-1,1].forEach(s=>{                       // little horns
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16,0.5,6), lam(0xe9d5ff));
    horn.position.set(0.45*s,1.32,0); horn.rotation.z = -0.4*s;
    horn.castShadow = true; g.add(horn);
  });
  if (boss) g.scale.setScalar(1.9);
  g.position.set(x, groundH(x,z), z);
  scene.add(g);
  // HP bar sprites
  const bg = new THREE.Sprite(new THREE.SpriteMaterial({color:0x14081f, depthTest:false}));
  bg.scale.set(1.7,0.2,1); bg.position.y = boss?2.15:1.95; g.add(bg);
  const fg = new THREE.Sprite(new THREE.SpriteMaterial({color:0xa3e635, depthTest:false}));
  fg.scale.set(1.62,0.13,1); fg.position.set(0,bg.position.y,0.01); g.add(fg);
  const hp = boss ? 420 : Math.round(rand(55,95));
  const e = { group:g, body, hp, maxHp:hp, boss, home:{x,z},
    state:"wander", t:rand(0,3), dir:rand(0,6.28), atkT:0, hitT:0, fg, alive:true };
  enemies.push(e); return e;
}
function spawnEnemies(){
  for (let i=0;i<13;i++){
    const {x,z} = scatterPos(46, 240);
    buildSlime(x,z,false);
  }
  buildSlime(-120,-105,true);              // boss far north-west
  buildSlime(150,-70,true);                // boss north-east
}
spawnEnemies();

/* ---------------- Pickups: stars & chests ---------------- */
const stars = [], chests = [];
function buildPickups(){
  const starGeo = new THREE.OctahedronGeometry(0.55);
  const starMat = new THREE.MeshPhongMaterial({color:0xfbbf24, emissive:0xb45309,
    shininess:120, specular:0xffffff});
  for (let i=0;i<12;i++){
    const {x,z} = i===0 ? {x:6,z:26} : scatterPos(28,255);
    const m = new THREE.Mesh(starGeo, starMat);
    m.position.set(x, groundH(x,z)+1.5, z); m.castShadow = true;
    scene.add(m);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.34,7,8,1,true),
      new THREE.MeshBasicMaterial({color:0xfcd34d, transparent:true, opacity:0.3,
        side:THREE.DoubleSide, depthWrite:false}));
    beam.position.set(x, groundH(x,z)+4.6, z); scene.add(beam);
    stars.push({ mesh:m, beam, taken:false, phase:rand(0,6.28) });
  }
  const chestSpots = [[18,34],[-34,-18],[58,18],[-72,66],[96,-42],[-110,-60]];
  chestSpots.forEach(([x,z])=>{
    const g = new THREE.Group(); const y = groundH(x,z);
    const base = box(1.5,0.85,1.05, lam(0x7a4a26), 0,0.43,0); g.add(base);
    const lid = new THREE.Group(); lid.position.set(0,0.85,-0.52);
    const lidMesh = box(1.56,0.42,1.1, lam(0x93592e), 0,0.2,0.52); lid.add(lidMesh);
    g.add(lid);
    const band = box(0.24,0.95,1.12, lam(0xd9a441), 0,0.5,0); g.add(band);
    const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.2),
      new THREE.MeshBasicMaterial({color:0xfcd34d}));
    lock.position.set(0,0.85,0.58); g.add(lock);
    g.position.set(x,y,z); g.rotation.y = rand(0,6.28);
    scene.add(g);
    chests.push({ group:g, lid, opened:false, openT:0 });
  });
}
buildPickups();

/* ---------------- Particles & damage numbers ---------------- */
const particles = [];
const particleGeo = new THREE.SphereGeometry(0.09,6,5);
function burst(pos, color, n=16, speed=4.5, up=3.4, life=0.65, size=1){
  for (let i=0;i<n;i++){
    const m = new THREE.Mesh(particleGeo,
      new THREE.MeshBasicMaterial({color, transparent:true}));
    m.position.copy(pos); m.scale.setScalar(size*rand(0.6,1.5));
    scene.add(m);
    particles.push({ mesh:m, life:life*rand(0.6,1.15), t:0,
      vel:new THREE.Vector3(rand(-1,1)*speed, rand(0.2,1)*up, rand(-1,1)*speed) });
  }
}
const dmgPool = [];
function damageNumber(worldPos, text, crit=false){
  let el = dmgPool.find(d=>!d.active);
  if (!el){
    if (dmgPool.length>24) return;
    const div = document.createElement("div"); div.className="dmg";
    document.body.appendChild(div);
    el = { div, active:false }; dmgPool.push(el);
  }
  el.active = true; el.t = 0;
  el.pos = worldPos.clone(); el.pos.x += rand(-0.4,0.4);
  el.div.textContent = text;
  el.div.className = "dmg" + (crit?" crit":"");
  el.div.style.opacity = "1";
}
const _v = new THREE.Vector3();
function updateDamageNumbers(dt){
  dmgPool.forEach(d=>{
    if (!d.active) return;
    d.t += dt; d.pos.y += dt*1.7;
    if (d.t > 0.95){ d.active=false; d.div.style.opacity="0"; return; }
    _v.copy(d.pos).project(camera);
    d.div.style.left = ((_v.x*0.5+0.5)*innerWidth)+"px";
    d.div.style.top  = ((-_v.y*0.5+0.5)*innerHeight)+"px";
    d.div.style.opacity = String(1 - d.t/0.95);
  });
}

/* ---------------- Audio (all synthesised) ---------------- */
let AC = null, masterGain = null, musicTimer = null;
function initAudio(){
  if (AC) { if (AC.state==="suspended") AC.resume(); return; }
  try {
    AC = new (window.AudioContext||window.webkitAudioContext)();
    masterGain = AC.createGain(); masterGain.gain.value = 0.85;
    masterGain.connect(AC.destination);
    startMusic();
  } catch(e){ AC = null; }
}
function tone(freq, dur, type="sine", vol=0.2, slideTo=null, delay=0){
  if (!AC) return;
  const t = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30,slideTo), t+dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g); g.connect(masterGain); o.start(t); o.stop(t+dur+0.02);
}
function noiseBurst(dur, vol, freq){
  if (!AC) return;
  const n = Math.floor(AC.sampleRate*dur);
  const buf = AC.createBuffer(1,n,AC.sampleRate);
  const d = buf.getChannelData(0);
  for (let i=0;i<n;i++) d[i] = (Math.random()*2-1)*(1-i/n);
  const src = AC.createBufferSource(); src.buffer = buf;
  const f = AC.createBiquadFilter(); f.type="bandpass"; f.frequency.value=freq; f.Q.value=0.8;
  const g = AC.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(masterGain); src.start();
}
function sfx(name){
  if (!AC) return;
  switch(name){
    case "swing": noiseBurst(0.16,0.16,1900); break;
    case "hit":   noiseBurst(0.12,0.22,420); tone(150,0.14,"triangle",0.2,70); break;
    case "crit":  noiseBurst(0.18,0.26,900); tone(880,0.2,"square",0.08,1320); break;
    case "hurt":  tone(220,0.22,"sawtooth",0.14,110); break;
    case "jump":  tone(320,0.18,"sine",0.12,640); break;
    case "pickup":[880,1174,1568].forEach((f,i)=>tone(f,0.22,"sine",0.14,null,i*0.07)); break;
    case "chest": [523,659,784,1046].forEach((f,i)=>tone(f,0.3,"triangle",0.15,null,i*0.09)); break;
    case "shoot": tone(980,0.14,"sine",0.07,520); break;
    case "die":   tone(300,0.5,"triangle",0.18,55); noiseBurst(0.3,0.14,300); break;
    case "pull":  tone(196,1.1,"sine",0.12,392); tone(294,1.1,"sine",0.08,587,0.1); break;
    case "reveal3": tone(659,0.25,"triangle",0.14); break;
    case "reveal4": [659,880].forEach((f,i)=>tone(f,0.3,"triangle",0.15,null,i*0.1)); break;
    case "reveal5": [523,659,784,1046,1318].forEach((f,i)=>tone(f,0.5,"triangle",0.16,null,i*0.11)); break;
  }
}
function startMusic(){
  // gentle fantasy arpeggio: Am – F – C – G
  const chords = [[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,294]];
  let step = 0;
  const tick = ()=>{
    if (!AC) return;
    const chord = chords[Math.floor(step/8)%4];
    const note = chord[step%3] * (step%8>=6 ? 2 : 1);
    tone(note, 0.9, "triangle", 0.045);
    if (step%8===0) tone(chord[0]/2, 3.4, "sine", 0.05);
    step++;
    musicTimer = setTimeout(tick, 420);
  };
  tick();
}

/* ---------------- Gacha UI (injected DOM/CSS) ---------------- */
const gachaCSS = document.createElement("style");
gachaCSS.textContent = `
  #crystals{position:absolute;top:calc(56px + env(safe-area-inset-top));left:16px;
    background:rgba(16,10,34,.6);border:1px solid rgba(196,181,253,.55);border-radius:999px;
    padding:5px 14px;font-weight:800;font-size:15px;color:#e9d5ff}
  #crystals b{color:#fcd34d}
  .hudbtn{position:absolute;pointer-events:auto;cursor:pointer;border:none;color:#fff;
    font-weight:800;letter-spacing:.08em;border-radius:999px;padding:11px 20px;font-size:15px;
    box-shadow:0 6px 22px rgba(0,0,0,.45)}
  #btnWish{right:16px;bottom:calc(150px + env(safe-area-inset-bottom));
    background:linear-gradient(180deg,#c084fc,#7c3aed);border:2px solid #e9d5ff}
  #btnBag{right:16px;bottom:calc(204px + env(safe-area-inset-bottom));
    background:rgba(30,20,58,.8);border:2px solid rgba(196,181,253,.6)}
  body:not(.touch) #btnWish{bottom:96px} body:not(.touch) #btnBag{bottom:150px}
  .overlay{position:fixed;inset:0;z-index:15;display:none;flex-direction:column;align-items:center;
    justify-content:center;padding:20px;background:rgba(8,4,20,.78);backdrop-filter:blur(5px)}
  .overlay.on{display:flex}
  .panel{width:min(560px,94vw);max-height:92vh;overflow-y:auto;border-radius:24px;padding:22px;
    background:linear-gradient(180deg,#1d1238,#120a26);border:2px solid #6d28d9;
    box-shadow:0 18px 60px rgba(0,0,0,.7),0 0 44px rgba(139,92,246,.35);text-align:center}
  .panel h2{font-size:26px;letter-spacing:.16em;
    background:linear-gradient(180deg,#fff,#c4b5fd);-webkit-background-clip:text;
    background-clip:text;color:transparent}
  .moon{width:118px;height:118px;margin:10px auto 4px;border-radius:50%;position:relative;
    background:radial-gradient(circle at 38% 34%,#f5f0ff,#c4b5fd 45%,#7c3aed 78%,#3b1470);
    box-shadow:0 0 44px #8b5cf6,0 0 110px rgba(139,92,246,.55);animation:pulse 2.6s infinite}
  .moon::after{content:"✦";position:absolute;inset:0;display:flex;align-items:center;
    justify-content:center;font-size:44px;color:#fff;text-shadow:0 0 18px #fff}
  .rates{font-size:13px;color:#cbbcf5;line-height:1.6;margin:8px 0}
  .rates .r5{color:#e879f9;font-weight:800}.rates .r4{color:#fbbf24;font-weight:800}
  .rates .r3{color:#93c5fd;font-weight:800}
  #pitywrap{margin:12px 4px 4px;text-align:left;font-size:13px;color:#ddd6fe;font-weight:700}
  #pitybar{height:16px;border-radius:9px;background:rgba(255,255,255,.1);
    border:1px solid rgba(196,181,253,.6);overflow:hidden;margin-top:5px}
  #pityfill{height:100%;width:0%;border-radius:9px;transition:width .6s;
    background:linear-gradient(90deg,#7c3aed,#d946ef,#f0abfc)}
  .pullrow{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:18px}
  .pullbtn{cursor:pointer;border:none;border-radius:16px;padding:14px 22px;color:#fff;
    font-weight:800;font-size:16px;letter-spacing:.04em;line-height:1.35;
    background:linear-gradient(180deg,#a855f7,#6d28d9);
    box-shadow:0 8px 26px rgba(124,58,237,.55)}
  .pullbtn small{display:block;font-size:12.5px;color:#fde68a;font-weight:700}
  .pullbtn:disabled{filter:grayscale(.8) brightness(.6);cursor:not-allowed}
  .pullbtn.free{background:linear-gradient(180deg,#34d399,#047857)}
  .closebtn{margin-top:16px;background:none;border:1px solid rgba(196,181,253,.6);
    color:#ddd6fe;border-radius:999px;padding:9px 30px;font-weight:700;cursor:pointer;font-size:14px}
  #balance{font-size:17px;font-weight:800;color:#e9d5ff;margin-top:6px}
  #balance b{color:#fcd34d}
  /* pull animation */
  #pullAnim{background:radial-gradient(ellipse at center,rgba(46,16,101,.55),rgba(4,2,12,.96) 75%)}
  #portal{width:210px;height:210px;border-radius:50%;position:relative;transform:scale(0);
    background:radial-gradient(circle at 42% 36%,#fff,#e9d5ff 26%,#a855f7 58%,#3b1470 88%);
    box-shadow:0 0 70px #a855f7,0 0 180px rgba(168,85,247,.7)}
  #portal.open{animation:portalOpen 1.15s cubic-bezier(.2,1.4,.4,1) forwards}
  @keyframes portalOpen{0%{transform:scale(0) rotate(-40deg)}60%{transform:scale(1.14) rotate(8deg)}
    100%{transform:scale(1) rotate(0)}}
  #portal::before,#portal::after{content:"";position:absolute;border-radius:50%;
    border:3px solid rgba(216,180,254,.75)}
  #portal::before{inset:-26px;animation:spin 7s linear infinite;border-style:dashed}
  #portal::after{inset:-52px;animation:spin 12s linear infinite reverse;
    border-color:rgba(168,85,247,.4)}
  @keyframes spin{to{transform:rotate(360deg)}}
  #beam{position:absolute;left:50%;top:0;width:90px;height:62vh;transform:translateX(-50%) scaleY(0);
    transform-origin:top;border-radius:0 0 50% 50%;opacity:0;pointer-events:none}
  #beam.fire{animation:beamFire 1.3s ease-out forwards}
  @keyframes beamFire{0%{transform:translateX(-50%) scaleY(0);opacity:0}
    25%{opacity:1}55%{transform:translateX(-50%) scaleY(1);opacity:1}
    100%{transform:translateX(-50%) scaleY(1);opacity:.25}}
  #pullCards{display:none;flex-wrap:wrap;gap:12px;justify-content:center;max-width:640px;
    margin-top:8px;perspective:900px}
  #pullCards.on{display:flex}
  .pcard{width:104px;min-height:148px;border-radius:16px;padding:12px 8px;text-align:center;
    background:linear-gradient(180deg,#2a1b4a,#160d30);border:2px solid #555;
    transform:rotateY(90deg);opacity:0;animation:flipIn .55s forwards}
  @keyframes flipIn{to{transform:rotateY(0);opacity:1}}
  .pcard .icon{font-size:40px;line-height:1.25}
  .pcard .nm{font-size:13px;font-weight:800;line-height:1.3;min-height:34px}
  .pcard .st{font-size:14px;letter-spacing:2px}
  .pcard .tag{font-size:11px;font-weight:800;margin-top:5px;color:#fde68a}
  .pcard.r3{border-color:#60a5fa}.pcard.r3 .st{color:#93c5fd}
  .pcard.r4{border-color:#f59e0b;box-shadow:0 0 22px rgba(245,158,11,.5)}.pcard.r4 .st{color:#fbbf24}
  .pcard.r5{border-color:#e879f9;box-shadow:0 0 34px rgba(217,70,239,.85)}.pcard.r5 .st{color:#f0abfc}
  /* collection */
  .tabs{display:flex;gap:8px;justify-content:center;margin:14px 0}
  .tab{cursor:pointer;border:1px solid rgba(196,181,253,.6);background:rgba(255,255,255,.06);
    color:#ddd6fe;border-radius:999px;padding:8px 18px;font-weight:800;font-size:14px}
  .tab.sel{background:linear-gradient(180deg,#a855f7,#6d28d9);color:#fff}
  #collGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:11px}
  .ccard{border-radius:15px;padding:11px 7px;background:rgba(255,255,255,.05);
    border:2px solid #4b3a75;cursor:pointer;text-align:center}
  .ccard.locked{opacity:.38;filter:grayscale(.9)}
  .ccard.equipped{border-color:#34d399;box-shadow:0 0 16px rgba(52,211,153,.45)}
  .ccard.selected{outline:2px solid #e9d5ff}
  .ccard .icon{font-size:34px}.ccard .nm{font-size:12px;font-weight:800;line-height:1.3;min-height:31px}
  .ccard .st{font-size:12px;letter-spacing:1px}
  .ccard.r3 .st{color:#93c5fd}.ccard.r4{border-color:#b45309}.ccard.r4 .st{color:#fbbf24}
  .ccard.r5{border-color:#c026d3}.ccard.r5 .st{color:#f0abfc}
  .ccard .lv{font-size:11px;color:#cbbcf5;font-weight:700}
  #collDetail{margin-top:15px;font-size:14.5px;line-height:1.6;color:#ede9fe;min-height:52px}
  #collDetail .row{display:flex;gap:10px;justify-content:center;margin-top:9px;flex-wrap:wrap}
  .actbtn{cursor:pointer;border:none;border-radius:12px;padding:11px 24px;font-weight:800;
    font-size:14.5px;color:#fff;background:linear-gradient(180deg,#34d399,#047857)}
  .actbtn.up{background:linear-gradient(180deg,#f59e0b,#b45309)}
  .actbtn:disabled{filter:grayscale(.8) brightness(.6);cursor:not-allowed}
`;
document.head.appendChild(gachaCSS);

const ITEM_ICON = { weapon:"⚔️", companion:"🐾", skin:"👕" };
const COMPANION_ICON = { sprite:"🔥", wisp:"🫧", pixie:"🍃", owl:"🦉",
  fairy:"🌹", fox:"🦊", moth:"🌙", dragon:"🐲" };
function itemIcon(it){
  return it.type==="companion" ? (COMPANION_ICON[it.kind]||"🐾") : ITEM_ICON[it.type];
}
function starsHTML(r){ return "★".repeat(r); }

const hudEl = $("hud");
const crystalsEl = document.createElement("div");
crystalsEl.id = "crystals"; hudEl.appendChild(crystalsEl);
const btnWish = document.createElement("button");
btnWish.className = "hudbtn"; btnWish.id = "btnWish"; btnWish.textContent = "✦ WISH";
hudEl.appendChild(btnWish);
const btnBag = document.createElement("button");
btnBag.className = "hudbtn"; btnBag.id = "btnBag"; btnBag.textContent = "🎒 BAG";
hudEl.appendChild(btnBag);

function refreshCrystals(){
  crystalsEl.innerHTML = `💎 <b>${save.crystals}</b> &nbsp;·&nbsp; ✨ ${save.shards}`;
}
function earnCrystals(n, why){
  save.crystals += n; persist(); refreshCrystals();
  toast(`+${n} 💎 ${why||""}`, 1400);
}

const wishOverlay = document.createElement("div");
wishOverlay.className = "overlay"; wishOverlay.id = "wish";
wishOverlay.innerHTML = `
  <div class="panel">
    <div class="moon"></div>
    <h2>MOON PORTAL WISH</h2>
    <div id="balance"></div>
    <div class="rates">
      <span class="r5">★★★★★ 3%</span> · <span class="r4">★★★★ 15%</span> ·
      <span class="r3">★★★ 82%</span><br>
      10-pull guarantees a ★★★★ or better · weapons, companions &amp; skins
    </div>
    <div id="pitywrap">🌙 Luck Meter — guaranteed ★★★★★ when full
      <span id="pityNum" style="float:right"></span>
      <div id="pitybar"><div id="pityfill"></div></div>
    </div>
    <div class="pullrow">
      <button class="pullbtn" id="pull1">Wish ×1<small>💎 ${COST_SINGLE}</small></button>
      <button class="pullbtn" id="pull10">Wish ×10<small>💎 ${COST_TEN} · save 100</small></button>
      <button class="pullbtn free" id="pullFree">Free Wish<small>once a day</small></button>
    </div>
    <button class="closebtn" id="wishClose">Close</button>
  </div>`;
document.body.appendChild(wishOverlay);

const pullOverlay = document.createElement("div");
pullOverlay.className = "overlay"; pullOverlay.id = "pullAnim";
pullOverlay.innerHTML = `<div id="beam"></div><div id="portal"></div>
  <div id="pullCards"></div>
  <button class="closebtn" id="pullOk" style="display:none">Collect ✦</button>`;
document.body.appendChild(pullOverlay);

const collOverlay = document.createElement("div");
collOverlay.className = "overlay"; collOverlay.id = "collection";
collOverlay.innerHTML = `
  <div class="panel">
    <h2>🎒 COLLECTION</h2>
    <div id="balance2" style="font-size:15px;font-weight:800;color:#e9d5ff;margin-top:4px"></div>
    <div class="tabs">
      <button class="tab sel" data-tab="weapon">⚔️ Weapons</button>
      <button class="tab" data-tab="companion">🐾 Companions</button>
      <button class="tab" data-tab="skin">👕 Skins</button>
    </div>
    <div id="collGrid"></div>
    <div id="collDetail">Tap an item to see details.</div>
    <button class="closebtn" id="collClose">Close</button>
  </div>`;
document.body.appendChild(collOverlay);

let uiOpen = false;
function setOverlay(el, on){
  el.classList.toggle("on", on);
  uiOpen = document.querySelectorAll(".overlay.on").length > 0;
}
function refreshWish(){
  $("balance").innerHTML = `💎 <b>${save.crystals}</b> Star Crystals &nbsp;·&nbsp; ✨ ${save.shards} shards`;
  $("pityNum").textContent = `${save.pity} / ${PITY_MAX}`;
  $("pityfill").style.width = (save.pity/PITY_MAX*100) + "%";
  $("pull1").disabled = save.crystals < COST_SINGLE;
  $("pull10").disabled = save.crystals < COST_TEN;
  const today = new Date().toDateString();
  const freeReady = save.lastFree !== today;
  $("pullFree").disabled = !freeReady;
  $("pullFree").querySelector("small").textContent =
    freeReady ? "once a day — ready!" : "come back tomorrow";
  refreshCrystals();
}
btnWish.addEventListener("click", ()=>{ initAudio(); refreshWish(); setOverlay(wishOverlay,true); });
$("wishClose").addEventListener("click", ()=>setOverlay(wishOverlay,false));
btnBag.addEventListener("click", ()=>{ initAudio(); renderCollection(); setOverlay(collOverlay,true); });
$("collClose").addEventListener("click", ()=>setOverlay(collOverlay,false));

function runPullAnimation(results){
  setOverlay(wishOverlay,false);
  setOverlay(pullOverlay,true);
  const portal = $("portal"), beam = $("beam"), cards = $("pullCards"), ok = $("pullOk");
  cards.className = ""; cards.innerHTML = ""; ok.style.display = "none";
  portal.style.display = "block";
  portal.classList.remove("open"); beam.classList.remove("fire");
  void portal.offsetWidth;                        // restart CSS animations
  const maxR = Math.max(...results.map(r=>r.item.rarity));
  beam.style.background = maxR===5
    ? "linear-gradient(180deg,#f0abfc,#a855f7 55%,transparent)"
    : maxR===4 ? "linear-gradient(180deg,#fde68a,#f59e0b 55%,transparent)"
               : "linear-gradient(180deg,#bfdbfe,#60a5fa 55%,transparent)";
  beam.style.boxShadow = `0 0 60px ${maxR===5?"#d946ef":maxR===4?"#f59e0b":"#60a5fa"}`;
  portal.classList.add("open");
  sfx("pull");
  setTimeout(()=>beam.classList.add("fire"), 420);
  setTimeout(()=>{
    portal.style.display = "none";
    cards.className = "on";
    results.forEach((r,i)=>{
      const card = document.createElement("div");
      card.className = `pcard r${r.item.rarity}`;
      card.style.animationDelay = (i*0.14)+"s";
      card.innerHTML = `<div class="icon">${itemIcon(r.item)}</div>
        <div class="nm">${r.item.name}</div>
        <div class="st">${starsHTML(r.item.rarity)}</div>
        <div class="tag">${r.isNew ? "✦ NEW!" : `duplicate → +${r.shardsGained} ✨`}</div>`;
      cards.appendChild(card);
      setTimeout(()=>sfx("reveal"+r.item.rarity), i*140);
    });
    ok.style.display = "block";
    refreshCrystals();
  }, 1550);
}
$("pullOk").addEventListener("click", ()=>{
  setOverlay(pullOverlay,false);
  refreshWish(); setOverlay(wishOverlay,true);
});
$("pull1").addEventListener("click", ()=>{
  if (save.crystals < COST_SINGLE) return;
  save.crystals -= COST_SINGLE; persist();
  runPullAnimation([doPull()]);
});
$("pull10").addEventListener("click", ()=>{
  if (save.crystals < COST_TEN) return;
  save.crystals -= COST_TEN; persist();
  runPullAnimation(doTenPull());
});
$("pullFree").addEventListener("click", ()=>{
  const today = new Date().toDateString();
  if (save.lastFree === today) return;
  save.lastFree = today; persist();
  runPullAnimation([doPull()]);
});

/* collection screen */
let collTab = "weapon", collSel = null;
document.querySelectorAll(".tab").forEach(t=>{
  t.addEventListener("click", ()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.remove("sel"));
    t.classList.add("sel"); collTab = t.dataset.tab; collSel = null;
    renderCollection();
  });
});
function itemStatText(it){
  const lvl = (save.inv[it.id]||{}).level || 1;
  if (it.type==="weapon")
    return `⚔️ Attack <b>${Math.round(it.dmg*(1+0.15*(lvl-1)))}</b> (base ${it.dmg})`;
  if (it.type==="companion")
    return `🐾 Power <b>${Math.round(it.power*(1+0.2*(lvl-1)))}</b> per shot` +
      (it.heals ? " · also heals you 🌙" : "");
  return `👕 Outfit palette swap for Kael`;
}
function renderCollection(){
  $("balance2").innerHTML = `💎 ${save.crystals} &nbsp;·&nbsp; ✨ ${save.shards} upgrade shards`;
  const grid = $("collGrid"); grid.innerHTML = "";
  ITEMS.filter(i=>i.type===collTab)
    .sort((a,b)=>b.rarity-a.rarity)
    .forEach(it=>{
      const owned = !!save.inv[it.id];
      const equipped = save.equipped[it.type]===it.id;
      const card = document.createElement("div");
      card.className = `ccard r${it.rarity}` + (owned?"":" locked") +
        (equipped?" equipped":"") + (collSel===it.id?" selected":"");
      card.innerHTML = `<div class="icon">${itemIcon(it)}</div>
        <div class="nm">${it.name}</div>
        <div class="st">${starsHTML(it.rarity)}</div>
        <div class="lv">${owned ? `Lv.${save.inv[it.id].level} · ×${save.inv[it.id].count}` : "not owned"}</div>
        ${equipped?'<div class="lv" style="color:#6ee7b7">EQUIPPED</div>':""}`;
      card.addEventListener("click", ()=>{ collSel = it.id; renderCollection(); });
      grid.appendChild(card);
    });
  const detail = $("collDetail");
  const it = itemById(collSel);
  if (!it){ detail.innerHTML = "Tap an item to see details."; return; }
  const owned = !!save.inv[it.id];
  const equipped = save.equipped[it.type]===it.id;
  const lvl = owned ? save.inv[it.id].level : 1;
  const upCost = 20*lvl;
  detail.innerHTML = `<b>${it.name}</b> ${starsHTML(it.rarity)}<br>${itemStatText(it)}
    ${owned?"":"<br><span style='color:#fca5a5'>Not owned yet — wish for it at the Moon Portal!</span>"}
    <div class="row">
      <button class="actbtn" id="btnEquip" ${(!owned||equipped)?"disabled":""}>
        ${equipped?"Equipped ✓":"Equip"}</button>
      ${it.type!=="skin" ? `<button class="actbtn up" id="btnLevel"
        ${(!owned||lvl>=5||save.shards<upCost)?"disabled":""}>
        ${lvl>=5?"MAX LEVEL":`Level Up · ✨${upCost}`}</button>` : ""}
    </div>`;
  const be = $("btnEquip");
  if (be) be.addEventListener("click", ()=>{
    save.equipped[it.type] = it.id; persist();
    applyWeapon(); applySkin(); buildCompanion();
    sfx("pickup"); renderCollection();
  });
  const bl = $("btnLevel");
  if (bl) bl.addEventListener("click", ()=>{
    if (save.shards < upCost || save.inv[it.id].level>=5) return;
    save.shards -= upCost; save.inv[it.id].level++; persist();
    sfx("chest"); refreshCrystals(); renderCollection();
  });
}

/* ---------------- Player state & input ---------------- */
const player = {
  pos:new THREE.Vector3(2,0,26), velY:0, facing:Math.PI, hp:100, maxHp:100,
  walkPhase:0, atkT:0, atkCd:0, hurtT:0, dead:false, grounded:true,
};
let starsGot = 0, monstersDown = 0;
const TOTAL_STARS = 12, TOTAL_MON = 10;
let gameState = "title";       // title -> sweep -> play
let sweepT = 0;

const keys = {};
addEventListener("keydown", e=>{
  keys[e.code] = true;
  if (e.code==="Space"){ e.preventDefault(); tryJump(); }
  if (e.code==="KeyJ") tryAttack();
});
addEventListener("keyup", e=>keys[e.code]=false);

let camYaw = Math.PI, camPitch = 0.42, camDist = 11;
let dragging = false, lastPX = 0, lastPY = 0, dragMoved = 0;
const joyVec = { x:0, y:0, mag:0 };
let joyId = null, camTouchId = null;

if ("ontouchstart" in window){
  document.body.classList.add("touch");
  $("ctrlHint").textContent = "Left stick move · drag right side camera · ATK / JUMP buttons";
}
const joyEl = $("joy"), knob = $("joyknob");
function joyCenter(){ const r = joyEl.getBoundingClientRect();
  return { x:r.left+r.width/2, y:r.top+r.height/2, r:r.width/2 }; }
addEventListener("touchstart", e=>{
  initAudio();
  for (const t of e.changedTouches){
    const c = joyCenter();
    if (Math.hypot(t.clientX-c.x, t.clientY-c.y) < c.r+34 && joyId===null){
      joyId = t.identifier;
    } else if (camTouchId===null && t.clientX > innerWidth*0.38 &&
               !e.target.closest(".overlay") && !e.target.closest(".btn") &&
               !e.target.closest(".hudbtn")){
      camTouchId = t.identifier; lastPX = t.clientX; lastPY = t.clientY;
    }
  }
}, {passive:true});
addEventListener("touchmove", e=>{
  for (const t of e.changedTouches){
    if (t.identifier===joyId){
      const c = joyCenter();
      let dx = (t.clientX-c.x)/c.r, dy = (t.clientY-c.y)/c.r;
      const m = Math.hypot(dx,dy);
      if (m>1){ dx/=m; dy/=m; }
      joyVec.x = dx; joyVec.y = dy; joyVec.mag = Math.min(1,m);
      knob.style.transform = `translate(calc(-50% + ${dx*38}px), calc(-50% + ${dy*38}px))`;
    } else if (t.identifier===camTouchId){
      camYaw   -= (t.clientX-lastPX)*0.0052;
      camPitch  = clamp(camPitch + (t.clientY-lastPY)*0.004, 0.06, 1.25);
      lastPX = t.clientX; lastPY = t.clientY;
    }
  }
}, {passive:true});
function endTouch(e){
  for (const t of e.changedTouches){
    if (t.identifier===joyId){
      joyId = null; joyVec.x = joyVec.y = joyVec.mag = 0;
      knob.style.transform = "translate(-50%,-50%)";
    }
    if (t.identifier===camTouchId) camTouchId = null;
  }
}
addEventListener("touchend", endTouch); addEventListener("touchcancel", endTouch);

renderer.domElement.addEventListener("mousedown", e=>{
  initAudio(); dragging = true; dragMoved = 0; lastPX = e.clientX; lastPY = e.clientY;
});
addEventListener("mousemove", e=>{
  if (!dragging) return;
  const dx = e.clientX-lastPX, dy = e.clientY-lastPY;
  dragMoved += Math.abs(dx)+Math.abs(dy);
  camYaw -= dx*0.0052;
  camPitch = clamp(camPitch + dy*0.004, 0.06, 1.25);
  lastPX = e.clientX; lastPY = e.clientY;
});
addEventListener("mouseup", e=>{
  if (dragging && dragMoved < 6 && gameState==="play" && !uiOpen) tryAttack();
  dragging = false;
});
addEventListener("wheel", e=>{ camDist = clamp(camDist + e.deltaY*0.02, 6, 18); }, {passive:true});
$("btnAtk").addEventListener("touchstart", e=>{ e.preventDefault(); initAudio(); tryAttack(); }, {passive:false});
$("btnJump").addEventListener("touchstart", e=>{ e.preventDefault(); initAudio(); tryJump(); }, {passive:false});

/* ---------------- Combat ---------------- */
function tryJump(){
  if (gameState!=="play" || uiOpen || player.dead || !player.grounded) return;
  player.velY = 8.6; player.grounded = false; sfx("jump");
}
function tryAttack(){
  if (gameState!=="play" || uiOpen || player.dead || player.atkCd>0) return;
  player.atkT = 0.34; player.atkCd = 0.42; sfx("swing");
  // face nearest enemy in reach (soft lock-on)
  let best=null, bd=4.6;
  enemies.forEach(e=>{ if(!e.alive) return;
    const d = dist2D(player.pos, e.group.position);
    if (d<bd){ bd=d; best=e; } });
  if (best) player.facing = Math.atan2(
    best.group.position.x-player.pos.x, best.group.position.z-player.pos.z);
  setTimeout(()=>{
    if (player.dead) return;
    enemies.forEach(e=>{
      if (!e.alive) return;
      const d = dist2D(player.pos, e.group.position);
      const reach = e.boss ? 4.6 : 3.4;
      if (d > reach) return;
      const ang = Math.atan2(e.group.position.x-player.pos.x,
                             e.group.position.z-player.pos.z);
      let diff = Math.abs(((ang-player.facing+Math.PI*3)%(Math.PI*2))-Math.PI);
      if (diff > 1.25 && d > 1.6) return;
      const crit = Math.random() < 0.18;
      const dmg = Math.round((weaponDamage() + rand(-3,5)) * (crit?1.8:1));
      hurtEnemy(e, dmg, crit);
    });
  }, 130);
}
function hurtEnemy(e, dmg, crit=false){
  if (!e.alive) return;
  e.hp -= dmg; e.hitT = 0.18; e.state = "chase";
  const p = e.group.position.clone(); p.y += e.boss?2.6:1.7;
  damageNumber(p, String(dmg), crit);
  burst(p, crit?0xf472b6:0xc084fc, crit?22:13, 4, 3.4, 0.55);
  sfx(crit?"crit":"hit");
  // knockback
  const dx = e.group.position.x-player.pos.x, dz = e.group.position.z-player.pos.z;
  const m = Math.hypot(dx,dz)||1, kb = e.boss?0.25:0.85;
  e.group.position.x += dx/m*kb; e.group.position.z += dz/m*kb;
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e){
  e.alive = false; monstersDown++;
  const p = e.group.position.clone(); p.y += 1;
  burst(p, 0xa855f7, 42, 6, 5.5, 0.9, 1.5);
  burst(p, 0xfcd34d, 20, 4, 4.5, 0.8);
  scene.remove(e.group); sfx("die");
  updateObjective();
  earnCrystals(e.boss?220:Math.round(rand(25,42)), e.boss?"BOSS DOWN!":"monster defeated");
  if (monstersDown===TOTAL_MON) toast("⚔ Valley cleared of shadow slimes!", 3200);
  checkVictory();
}
function hurtPlayer(dmg){
  if (player.dead || gameState!=="play") return;
  player.hp -= dmg; player.hurtT = 0.35;
  $("vignette").style.opacity = "1";
  setTimeout(()=>$("vignette").style.opacity="0", 180);
  sfx("hurt"); updateHP();
  if (player.hp <= 0){
    player.hp = 0; player.dead = true; updateHP();
    $("death").style.display = "flex";
  }
}
function updateHP(){
  $("hpfill").style.width = clamp(player.hp/player.maxHp*100,0,100)+"%";
}
function updateObjective(){
  $("objStars").textContent = `${starsGot}/${TOTAL_STARS}`;
  $("objMon").textContent = `${Math.min(monstersDown,TOTAL_MON)}/${TOTAL_MON}`;
}
let toastTimer = null;
function toast(msg, ms=2200){
  const t = $("toast"); t.textContent = msg; t.style.opacity = "1";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.style.opacity="0", ms);
}
function checkVictory(){
  if (starsGot>=TOTAL_STARS && monstersDown>=TOTAL_MON)
    toast("✦ AETHERIA IS SAVED! You are the Violet Star hero! ✦", 5200);
}
$("btnRespawn").addEventListener("click", ()=>{
  player.hp = player.maxHp; player.dead = false;
  player.pos.set(2,0,26); player.velY = 0;
  $("death").style.display = "none"; updateHP();
  toast("✦ You rise again in the village", 2000);
});

/* ---------------- Minimap ---------------- */
const mm = $("minimap").getContext("2d");
let mmT = 0;
function drawMinimap(){
  const S = 236, c = S/2, scale = S/640;
  mm.clearRect(0,0,S,S);
  mm.fillStyle = "rgba(46,94,52,.85)";
  mm.beginPath(); mm.arc(c,c,c-3,0,6.29); mm.fill();
  const dot = (x,z,color,r)=>{
    mm.fillStyle = color; mm.beginPath();
    mm.arc(c+x*scale, c+z*scale, r, 0, 6.29); mm.fill();
  };
  dot(POND.x, POND.z, "#38bdf8", POND.r*scale);
  dot(VILLAGE.x, VILLAGE.z, "#fbbf24", 7);
  stars.forEach(s=>{ if(!s.taken) dot(s.mesh.position.x, s.mesh.position.z, "#fde047", 3.4); });
  chests.forEach(ch=>{ if(!ch.opened) dot(ch.group.position.x, ch.group.position.z, "#f59e0b", 3.4); });
  enemies.forEach(e=>{ if(e.alive) dot(e.group.position.x, e.group.position.z,
    e.boss?"#e879f9":"#f87171", e.boss?5:3.2); });
  // player arrow
  mm.save();
  mm.translate(c+player.pos.x*scale, c+player.pos.z*scale);
  mm.rotate(Math.atan2(Math.sin(player.facing), -Math.cos(player.facing)) + Math.PI);
  mm.fillStyle = "#fff"; mm.strokeStyle = "#7c3aed"; mm.lineWidth = 2;
  mm.beginPath(); mm.moveTo(0,-8); mm.lineTo(5.5,6); mm.lineTo(-5.5,6);
  mm.closePath(); mm.fill(); mm.stroke();
  mm.restore();
  mm.fillStyle = "#e9d5ff"; mm.font = "bold 15px sans-serif";
  mm.fillText("N", c-5, 19);
}

/* ---------------- Main loop ---------------- */
const clock = new THREE.Clock();
let elapsed = 0;
applySkin(); applyWeapon(); buildCompanion();
refreshCrystals(); updateHP(); updateObjective();
player.pos.y = groundH(player.pos.x, player.pos.z);

$("btnStart").addEventListener("click", ()=>{
  initAudio();
  $("title").style.display = "none";
  gameState = "sweep"; sweepT = 0;
  $("hud").classList.add("on");
});
addEventListener("pointerdown", ()=>{
  if (gameState==="sweep") sweepT = Math.max(sweepT, 4.2);
});

function animate(){
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  const t = elapsed;

  // ambient world life (always, even on title)
  waterMesh.position.y = -0.55 + Math.sin(t*1.3)*0.05;
  (window.__clouds||[]).forEach((c,i)=>{
    c.position.x += dt*(1.1+i*0.06);
    if (c.position.x > 340) c.position.x = -340;
  });
  stars.forEach(s=>{
    if (s.taken) return;
    s.mesh.rotation.y += dt*2.4;
    s.mesh.position.y += Math.sin(t*2.4+s.phase)*dt*0.55;
    s.beam.material.opacity = 0.22 + 0.12*Math.sin(t*3+s.phase);
  });

  if (gameState==="title"){
    const a = t*0.07;
    camera.position.set(Math.cos(a)*46, 21+Math.sin(t*0.3)*2.5, 14+Math.sin(a)*46);
    camera.lookAt(0,3,14);
    hero.group.position.copy(player.pos);
    hero.group.rotation.y = player.facing;
    idlePose(t);
  }
  else if (gameState==="sweep"){
    sweepT += dt;
    const k = clamp(sweepT/4.6, 0, 1), e = k*k*(3-2*k);
    const from = new THREE.Vector3(-70, 52, 95);
    const behind = new THREE.Vector3(
      player.pos.x - Math.sin(camYaw)*camDist,
      player.pos.y + 5.2, player.pos.z - Math.cos(camYaw)*camDist);
    camera.position.lerpVectors(from, behind, e);
    camera.lookAt(lerp(0,player.pos.x,e), lerp(4,player.pos.y+2,e), lerp(14,player.pos.z,e));
    hero.group.position.copy(player.pos);
    hero.group.rotation.y = player.facing;
    idlePose(t);
    if (k>=1){ gameState="play"; toast("✦ Gather the 12 Violet Star shards!", 3000); }
  }
  else if (!uiOpen) {
    updatePlayer(dt, t);
    updateEnemies(dt, t);
    updateCompanion(dt, t);
    updatePickups(dt, t);
  }

  // particles + projectiles + damage numbers always tick
  for (let i=particles.length-1;i>=0;i--){
    const p = particles[i]; p.t += dt;
    if (p.t >= p.life){ scene.remove(p.mesh); particles.splice(i,1); continue; }
    p.vel.y -= 9*dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.material.opacity = 1 - p.t/p.life;
  }
  for (let i=projectiles.length-1;i>=0;i--){
    const pr = projectiles[i]; pr.t += dt;
    if (!pr.target.alive){ scene.remove(pr.mesh); projectiles.splice(i,1); continue; }
    const tp = pr.target.group.position.clone(); tp.y += 0.9;
    pr.mesh.position.lerp(tp, clamp(dt*7,0,1));
    if (pr.mesh.position.distanceTo(tp) < 0.85 || pr.t>2.5){
      hurtEnemy(pr.target, pr.dmg, false);
      if (pr.heals && player.hp<player.maxHp){
        player.hp = Math.min(player.maxHp, player.hp+4); updateHP();
        damageNumber(player.pos.clone().add(new THREE.Vector3(0,2.6,0)), "+4 ❤");
      }
      scene.remove(pr.mesh); projectiles.splice(i,1);
    }
  }
  updateDamageNumbers(dt);

  // sun + shadow follow player
  sun.position.set(player.pos.x+70, 95, player.pos.z+38);
  sun.target.position.copy(player.pos);

  mmT += dt;
  if (mmT > 0.12 && gameState==="play"){ mmT = 0; drawMinimap(); }

  renderer.render(scene, camera);
}

function idlePose(t){
  const b = Math.sin(t*1.9)*0.035;
  hero.hips.position.y = 1.02 + b;
  hero.armL.rotation.x = Math.sin(t*1.9)*0.07;
  hero.armR.rotation.x = -Math.sin(t*1.9)*0.07;
  hero.legL.rotation.x = hero.legR.rotation.x = 0;
  hero.headG.rotation.y = Math.sin(t*0.55)*0.22;
}

function updatePlayer(dt, t){
  // movement input (camera-relative)
  let ix = 0, iz = 0;
  if (keys.KeyW||keys.ArrowUp) iz += 1;
  if (keys.KeyS||keys.ArrowDown) iz -= 1;
  if (keys.KeyA||keys.ArrowLeft) ix -= 1;
  if (keys.KeyD||keys.ArrowRight) ix += 1;
  if (joyVec.mag > 0.12){ ix += joyVec.x; iz += -joyVec.y; }
  const mag = Math.min(1, Math.hypot(ix,iz));
  const sprint = keys.ShiftLeft || keys.ShiftRight || joyVec.mag > 0.92;
  const speed = (sprint ? 11.5 : 7.2) * mag;
  let moving = false;
  if (mag > 0.05 && !player.dead){
    const moveAng = Math.atan2(ix, iz) + camYaw;
    let diff = ((moveAng - player.facing + Math.PI*3) % (Math.PI*2)) - Math.PI;
    player.facing += diff * clamp(dt*13,0,1);
    player.pos.x += Math.sin(moveAng) * speed * dt;
    player.pos.z += Math.cos(moveAng) * speed * dt;
    moving = true;
  }
  // world bounds + house colliders
  const dc = Math.hypot(player.pos.x, player.pos.z);
  if (dc > WORLD_R){
    player.pos.x *= WORLD_R/dc; player.pos.z *= WORLD_R/dc;
  }
  colliders.forEach(c=>{
    const dx = player.pos.x-c.x, dz = player.pos.z-c.z;
    const d = Math.hypot(dx,dz);
    if (d < c.r && d > 0.001){
      player.pos.x = c.x + dx/d*c.r;
      player.pos.z = c.z + dz/d*c.r;
    }
  });
  // gravity / ground
  const gy = groundH(player.pos.x, player.pos.z);
  if (!player.grounded || player.pos.y > gy){
    player.velY -= 24*dt;
    player.pos.y += player.velY*dt;
    if (player.pos.y <= gy){ player.pos.y = gy; player.velY = 0; player.grounded = true; }
  } else player.pos.y = gy;

  player.atkCd = Math.max(0, player.atkCd-dt);
  player.hurtT = Math.max(0, player.hurtT-dt);

  // pose / animation
  hero.group.position.copy(player.pos);
  hero.group.rotation.y = player.facing;
  if (player.atkT > 0){
    player.atkT -= dt;
    const k = 1 - player.atkT/0.34;                    // 0..1 swing
    const sweep = Math.sin(k*Math.PI);
    hero.armR.rotation.x = -2.5*sweep + 0.4;
    hero.armR.rotation.z = 0.14 - 1.15*sweep;
    hero.hips.rotation.y = -0.55*sweep;
    hero.trail.material.opacity = 0.55*sweep;
    hero.trail.rotation.z = -2.4*k + 0.6;
    hero.armL.rotation.x = 0.7*sweep;
  } else {
    hero.hips.rotation.y = 0;
    hero.trail.material.opacity = 0;
    hero.armR.rotation.z = 0.14;
    if (moving){
      player.walkPhase += dt * (sprint?13.5:9.5);
      const s = Math.sin(player.walkPhase), amp = sprint?0.95:0.72;
      hero.legL.rotation.x = s*amp; hero.legR.rotation.x = -s*amp;
      hero.armL.rotation.x = -s*amp*0.85;
      hero.armR.rotation.x = s*amp*0.55;
      hero.hips.position.y = 1.02 + Math.abs(Math.cos(player.walkPhase))*0.09;
      hero.hips.rotation.x = sprint ? 0.16 : 0.07;
    } else if (!player.grounded){
      hero.legL.rotation.x = 0.55; hero.legR.rotation.x = -0.35;
      hero.armL.rotation.x = -0.9; hero.armR.rotation.x = -0.5;
      hero.hips.rotation.x = 0.05;
    } else { idlePose(t); hero.hips.rotation.x = 0; }
  }
  hero.scarfTail.rotation.x = 0.25 + (moving?0.55:0) + Math.sin(t*3.1)*0.08;
  hero.group.visible = !(player.hurtT>0 && Math.floor(t*18)%2===0);

  // third-person camera
  const camTarget = new THREE.Vector3(player.pos.x, player.pos.y+2.6, player.pos.z);
  const desired = new THREE.Vector3(
    player.pos.x - Math.sin(camYaw)*Math.cos(camPitch)*camDist,
    player.pos.y + 2.6 + Math.sin(camPitch)*camDist,
    player.pos.z - Math.cos(camYaw)*Math.cos(camPitch)*camDist);
  const minY = groundH(desired.x, desired.z) + 0.7;
  if (desired.y < minY) desired.y = minY;
  camera.position.lerp(desired, clamp(dt*7.5,0,1));
  camera.lookAt(camTarget);
}

function updateEnemies(dt, t){
  enemies.forEach(e=>{
    if (!e.alive) return;
    const p = e.group.position;
    const d = dist2D(p, player.pos);
    e.t -= dt; e.atkT -= dt; e.hitT = Math.max(0, e.hitT-dt);
    if (d < (e.boss?30:19) && !player.dead) e.state = "chase";
    else if (d > 42) e.state = "wander";
    let sp = 0;
    if (e.state==="chase" && !player.dead){
      const ang = Math.atan2(player.pos.x-p.x, player.pos.z-p.z);
      e.group.rotation.y = ang;
      if (d > (e.boss?3.1:2.15)){ sp = e.boss?3.4:4.3;
        p.x += Math.sin(ang)*sp*dt; p.z += Math.cos(ang)*sp*dt; }
      else if (e.atkT <= 0){
        e.atkT = 1.15;
        hurtPlayer(e.boss?17:Math.round(rand(7,12)));
        burst(player.pos.clone().add(new THREE.Vector3(0,1.4,0)), 0xf87171, 10, 3, 2.6, 0.45);
      }
    } else {
      if (e.t <= 0){ e.t = rand(1.6,3.6); e.dir = rand(0,Math.PI*2); }
      const dh = Math.hypot(p.x-e.home.x, p.z-e.home.z);
      if (dh > 17) e.dir = Math.atan2(e.home.x-p.x, e.home.z-p.z);
      sp = 1.25;
      p.x += Math.sin(e.dir)*sp*dt; p.z += Math.cos(e.dir)*sp*dt;
      e.group.rotation.y = e.dir;
    }
    // hop + squash
    const hop = Math.abs(Math.sin(t*(e.state==="chase"?7.5:4.2) + e.home.x));
    p.y = groundH(p.x,p.z) + hop*(e.state==="chase"?0.5:0.28);
    const sq = 1 + Math.sin(t*9+e.home.z)*0.07 + (e.hitT>0?0.22:0);
    e.body.scale.set(sq, 0.78/sq, sq);
    e.body.material.emissiveIntensity = e.hitT>0 ? 0.85 : 0.18;
    // hp bar
    const frac = clamp(e.hp/e.maxHp,0,1);
    e.fg.scale.x = 1.62*frac;
    e.fg.position.x = -0.81*(1-frac);
    e.fg.material.color.setHex(frac>0.5?0xa3e635:frac>0.25?0xfbbf24:0xf87171);
    const showBar = d < 34 && e.hp < e.maxHp;
    e.fg.visible = showBar;
    e.group.children.forEach(c=>{ if(c.isSprite) c.visible = showBar; });
  });
}

function updateCompanion(dt, t){
  if (!companion) return;
  const back = new THREE.Vector3(
    player.pos.x - Math.sin(player.facing)*1.5 - Math.cos(player.facing)*1.1,
    player.pos.y + 2.75 + Math.sin(t*2.6)*0.22,
    player.pos.z - Math.cos(player.facing)*1.5 + Math.sin(player.facing)*1.1);
  companion.pos.lerp(back, clamp(dt*4.2,0,1));
  companion.group.position.copy(companion.pos);
  companion.group.rotation.y = player.facing;
  const flap = Math.sin(t*16)*0.75;
  companion.wingL.rotation.z =  flap;
  companion.wingR.rotation.z = -flap;
  companion.body.scale.setScalar(1 + Math.sin(t*3.4)*0.05);
  companion.shootT -= dt;
  if (companion.shootT <= 0 && !player.dead){
    let best=null, bd=17;
    enemies.forEach(e=>{ if(!e.alive) return;
      const d = dist2D(player.pos, e.group.position);
      if (d<bd){ bd=d; best=e; } });
    if (best){ companionShoot(best); companion.shootT = 2.2; }
    else companion.shootT = 0.5;
  }
}

function updatePickups(dt, t){
  stars.forEach(s=>{
    if (s.taken) return;
    if (dist2D(player.pos, s.mesh.position) < 2.1 &&
        Math.abs(player.pos.y+1.4 - s.mesh.position.y) < 2.6){
      s.taken = true; starsGot++;
      burst(s.mesh.position.clone(), 0xfcd34d, 30, 5, 5, 0.85, 1.3);
      scene.remove(s.mesh); scene.remove(s.beam);
      sfx("pickup"); updateObjective();
      earnCrystals(50, "Violet Star shard!");
      if (starsGot===TOTAL_STARS) toast("✦ All 12 shards gathered!", 3400);
      checkVictory();
    }
  });
  chests.forEach(ch=>{
    const d = dist2D(player.pos, ch.group.position);
    if (!ch.opened && d < 2.6){
      ch.opened = true; sfx("chest");
      burst(ch.group.position.clone().add(new THREE.Vector3(0,1.4,0)),
        0xfcd34d, 34, 4.5, 5.5, 0.9, 1.3);
      player.hp = Math.min(player.maxHp, player.hp+35); updateHP();
      earnCrystals(200, "treasure chest! +35 ❤");
    }
    if (ch.opened && ch.openT < 1){
      ch.openT = Math.min(1, ch.openT + dt*2.2);
      ch.lid.rotation.x = -1.85 * ch.openT*ch.openT;
    }
  });
  // slow regen when safe
  if (!player.dead && player.hp>0 && player.hp<player.maxHp &&
      !enemies.some(e=>e.alive && e.state==="chase")){
    player.hp = Math.min(player.maxHp, player.hp + dt*1.6);
    updateHP();
  }
}

animate();
setTimeout(()=>{ $("loading").style.display = "none"; }, 350);
