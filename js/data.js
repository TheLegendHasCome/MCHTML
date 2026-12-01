/* MCHTML v2.0 — data.js
   Block table, item table, recipes, and the texture atlas painter.
   Everything here is pure data + canvas painting; no THREE, no DOM. */
window.MCH = window.MCH || {};

/* ---------- block ids ---------- */
const B = {
  AIR:0, GRASS:1, DIRT:2, STONE:3, SAND:4, WATER:5, LOG:6, LEAF:7, GLASS:8,
  PLANK:9, COBBLE:10, SNOW:11, BEDROCK:12, GRAVEL:13, COAL:14, IRON:15,
  GOLD:16, DIAMOND:17, REDSTONE:18, CRAFT:19, FURNACE:20, OBSIDIAN:21,
  NETHERRACK:22, SOUL:23, GLOWSTONE:24, NBRICK:25, ENDSTONE:26, PURPUR:27,
  TORCH:28, WIRE:29, LEVER:30, LAMP:31, PORTAL:32, EFRAME:33, EFRAME_EYE:34,
  EPORTAL:35, LAVA:36,
};
const NAMES = {
  [B.GRASS]:'Grass', [B.DIRT]:'Dirt', [B.STONE]:'Stone', [B.SAND]:'Sand', [B.WATER]:'Water',
  [B.LOG]:'Log', [B.LEAF]:'Leaves', [B.GLASS]:'Glass', [B.PLANK]:'Planks', [B.COBBLE]:'Cobblestone',
  [B.SNOW]:'Snow', [B.BEDROCK]:'Bedrock', [B.GRAVEL]:'Gravel', [B.COAL]:'Coal Ore', [B.IRON]:'Iron Ore',
  [B.GOLD]:'Gold Ore', [B.DIAMOND]:'Diamond Ore', [B.REDSTONE]:'Redstone Ore', [B.CRAFT]:'Crafting Table',
  [B.FURNACE]:'Furnace', [B.OBSIDIAN]:'Obsidian', [B.NETHERRACK]:'Netherrack', [B.SOUL]:'Soul Sand',
  [B.GLOWSTONE]:'Glowstone', [B.NBRICK]:'Nether Brick', [B.ENDSTONE]:'End Stone', [B.PURPUR]:'Purpur',
  [B.TORCH]:'Torch', [B.WIRE]:'Redstone Dust', [B.LEVER]:'Lever', [B.LAMP]:'Redstone Lamp',
  [B.PORTAL]:'Nether Portal', [B.EFRAME]:'End Frame', [B.EFRAME_EYE]:'End Frame', [B.EPORTAL]:'End Portal',
  [B.LAVA]:'Lava',
};

/* hard: seconds to mine by hand; tool class that speeds it; tier gate
   (0 hand, 1 wood, 2 stone, 3 iron, 4 diamond). drop: {id,n} — id is a
   block number or an item string; default drops itself. */
const BINFO = {
  [B.GRASS]:   { t:'grass_top', s:'grass_side', b:'dirt',  opaque:true, solid:true,  hard:.6,  tool:'shovel', drop:{id:B.DIRT,n:1} },
  [B.DIRT]:    { t:'dirt', s:'dirt', b:'dirt',                  opaque:true, solid:true,  hard:.6,  tool:'shovel' },
  [B.STONE]:   { t:'stone', s:'stone', b:'stone',              opaque:true, solid:true,  hard:7,   tool:'pick', tier:1, drop:{id:B.COBBLE,n:1} },
  [B.SAND]:    { t:'sand', s:'sand', b:'sand',                  opaque:true, solid:true,  hard:.55, tool:'shovel', falls:true },
  [B.WATER]:   { t:'water', s:'water', b:'water',              opaque:false,solid:false, fluid:true },
  [B.LAVA]:    { t:'lava', s:'lava', b:'lava',                  opaque:true, solid:false, fluid:true, light:13, hurt:true },
  [B.LOG]:     { t:'log_top', s:'log', b:'log_top',            opaque:true, solid:true,  hard:2.8, tool:'axe' },
  [B.LEAF]:    { t:'leaf', s:'leaf', b:'leaf',                  opaque:true, solid:true,  hard:.35, drop:{id:null,n:0}, bonus:{id:'stick',n:1,p:.15} },
  [B.GLASS]:   { t:'glass', s:'glass', b:'glass',              opaque:false,solid:true,  hard:.5,  trans:true },
  [B.PLANK]:   { t:'plank', s:'plank', b:'plank',              opaque:true, solid:true,  hard:2.8, tool:'axe' },
  [B.COBBLE]:  { t:'cobble', s:'cobble', b:'cobble',           opaque:true, solid:true,  hard:7,   tool:'pick', tier:1 },
  [B.SNOW]:    { t:'snow', s:'snow', b:'snow',                  opaque:true, solid:true,  hard:.35, tool:'shovel' },
  [B.BEDROCK]: { t:'bedrock', s:'bedrock', b:'bedrock',         opaque:true, solid:true,  unbreak:true },
  [B.GRAVEL]:  { t:'gravel', s:'gravel', b:'gravel',           opaque:true, solid:true,  hard:.7,  tool:'shovel', falls:true, bonus:{id:'coal',n:1,p:.1} },
  [B.COAL]:    { t:'coal', s:'coal', b:'coal',                  opaque:true, solid:true,  hard:9,   tool:'pick', tier:1, drop:{id:'coal',n:1} },
  [B.IRON]:    { t:'iron', s:'iron', b:'iron',                  opaque:true, solid:true,  hard:9,   tool:'pick', tier:2 },
  [B.GOLD]:    { t:'gold', s:'gold', b:'gold',                  opaque:true, solid:true,  hard:9,   tool:'pick', tier:3 },
  [B.DIAMOND]: { t:'diamond', s:'diamond', b:'diamond',         opaque:true, solid:true,  hard:9,   tool:'pick', tier:3, drop:{id:'diamond',n:1} },
  [B.REDSTONE]:{ t:'rs_ore', s:'rs_ore', b:'rs_ore',            opaque:true, solid:true,  hard:9,   tool:'pick', tier:3, drop:{id:'redstone',n:4} },
  [B.CRAFT]:   { t:'craft_top', s:'craft', b:'plank',           opaque:true, solid:true,  hard:2.8, tool:'axe', interact:'craft' },
  [B.FURNACE]: { t:'furn_top', s:'furn', b:'furn_top',          opaque:true, solid:true,  hard:7,   tool:'pick', tier:1, interact:'furnace' },
  [B.OBSIDIAN]:{ t:'obsidian', s:'obsidian', b:'obsidian',      opaque:true, solid:true,  hard:25,  tool:'pick', tier:4 },
  [B.NETHERRACK]:{ t:'netherrack', s:'netherrack', b:'netherrack', opaque:true, solid:true, hard:1.2, tool:'pick', tier:1 },
  [B.SOUL]:    { t:'soul', s:'soul', b:'soul',                  opaque:true, solid:true,  hard:.6,  tool:'shovel' },
  [B.GLOWSTONE]:{ t:'glowstone', s:'glowstone', b:'glowstone',  opaque:true, solid:true,  hard:.8,  tool:'pick', tier:1, light:15, drop:{id:'glowdust',n:3} },
  [B.NBRICK]:  { t:'nbrick', s:'nbrick', b:'nbrick',            opaque:true, solid:true,  hard:7,   tool:'pick', tier:1 },
  [B.ENDSTONE]:{ t:'endstone', s:'endstone', b:'endstone',      opaque:true, solid:true,  hard:7,   tool:'pick', tier:1 },
  [B.PURPUR]:  { t:'purpur', s:'purpur', b:'purpur',            opaque:true, solid:true,  hard:7,   tool:'pick', tier:1 },
  [B.TORCH]:   { t:'torch', s:'torch', b:'torch',              opaque:false,solid:false, hard:.1,  light:14, deco:'torch' },
  [B.WIRE]:    { t:'wire_off', s:'wire_off', b:'wire_off',     opaque:false,solid:false, hard:.1,  deco:'wire', rs:'wire' },
  [B.LEVER]:   { t:'lever_off', s:'lever_off', b:'lever_off',  opaque:false,solid:false, hard:.3,  deco:'lever', rs:'lever', interact:'lever' },
  [B.LAMP]:    { t:'lamp_off', s:'lamp_off', b:'lamp_off',     opaque:true, solid:true,  hard:.6,  tool:'pick', tier:1, rs:'lamp' },
  [B.PORTAL]:  { t:'portal', s:'portal', b:'portal',           opaque:false,solid:false, deco:'cross', tele:'nether' },
  [B.EFRAME]:  { t:'eframe', s:'eframe', b:'eframe',            opaque:true, solid:true,  hard:12,  tool:'pick', tier:3, interact:'frame' },
  [B.EFRAME_EYE]:{ t:'eframe_eye', s:'eframe_eye', b:'eframe_eye', opaque:true, solid:true, hard:12, tool:'pick', tier:3 },
  [B.EPORTAL]: { t:'eportal', s:'eportal', b:'eportal',         opaque:false,solid:false, deco:'flat', tele:'end' },
};
const UNBREAKABLE = new Set([B.BEDROCK, B.PORTAL, B.EPORTAL]);
const OPAQUE = new Set(Object.keys(BINFO).filter(k => BINFO[k].opaque).map(Number));
const SOLID = new Set(Object.keys(BINFO).filter(k => BINFO[k].solid).map(Number));
const LIGHT_EMIT = new Map(Object.keys(BINFO).filter(k => BINFO[k].light).map(k => [Number(k), BINFO[k].light]));
const INTERACT = new Map(Object.keys(BINFO).filter(k => BINFO[k].interact).map(k => [Number(k), BINFO[k].interact]));
const RS_KIND = new Map(Object.keys(BINFO).filter(k => BINFO[k].rs).map(k => [Number(k), BINFO[k].rs]));

/* ---------- item registry ----------
   items are strings; block items are their numeric id. */
const ITEMS = {
  stick:        { name:'Stick', stack:64 },
  coal:         { name:'Coal', stack:64, fuel:8 },
  iron_ingot:   { name:'Iron Ingot', stack:64 },
  gold_ingot:   { name:'Gold Ingot', stack:64 },
  diamond:      { name:'Diamond', stack:64 },
  redstone:     { name:'Redstone Dust', stack:64, places:B.WIRE },
  glowdust:     { name:'Glowstone Dust', stack:64 },
  igniter:      { name:'Portal Igniter', stack:1 },
  eye:          { name:'Eye of Ender', stack:16 },
};
/* tools: tier gates mining, mult speeds pick-class blocks */
const TOOL = {
  wood_pick:    { name:'Wooden Pickaxe', kind:'pick',   tier:1, mult:2, stack:1 },
  stone_pick:   { name:'Stone Pickaxe',  kind:'pick',   tier:2, mult:4, stack:1 },
  iron_pick:    { name:'Iron Pickaxe',   kind:'pick',   tier:3, mult:6, stack:1 },
  dia_pick:     { name:'Diamond Pickaxe',kind:'pick',   tier:4, mult:8, stack:1 },
  wood_axe:     { name:'Wooden Axe',     kind:'axe',    tier:1, mult:2, stack:1 },
  stone_axe:    { name:'Stone Axe',      kind:'axe',    tier:2, mult:4, stack:1 },
  iron_axe:     { name:'Iron Axe',       kind:'axe',    tier:3, mult:6, stack:1 },
  dia_axe:      { name:'Diamond Axe',    kind:'axe',    tier:4, mult:8, stack:1 },
  wood_shovel:  { name:'Wooden Shovel',  kind:'shovel', tier:1, mult:2, stack:1 },
  stone_shovel: { name:'Stone Shovel',   kind:'shovel', tier:2, mult:4, stack:1 },
  iron_shovel:  { name:'Iron Shovel',    kind:'shovel', tier:3, mult:6, stack:1 },
  dia_shovel:   { name:'Diamond Shovel', kind:'shovel', tier:4, mult:8, stack:1 },
  wood_sword:   { name:'Wooden Sword',   kind:'sword',  tier:1, mult:1.5, stack:1 },
  stone_sword:  { name:'Stone Sword',    kind:'sword',  tier:2, mult:1.5, stack:1 },
  iron_sword:   { name:'Iron Sword',     kind:'sword',  tier:3, mult:1.5, stack:1 },
  dia_sword:    { name:'Diamond Sword',  kind:'sword',  tier:4, mult:1.5, stack:1 },
};
const TOOL_TINT = { wood:'#b07a45', stone:'#a6a6a6', iron:'#e2e2e2', dia:'#6ff0e8' };
const itemName = (id) => {
  if (typeof id === 'number') return NAMES[id] || ('Block ' + id);
  return (ITEMS[id] && ITEMS[id].name) || (TOOL[id] && TOOL[id].name) || id;
};
const stackMax = (id) => (typeof id === 'number') ? 64 : (ITEMS[id] ? ITEMS[id].stack : (TOOL[id] ? TOOL[id].stack : 64));
const itemPlacesBlock = (id) => (typeof id === 'number') ? id : ((ITEMS[id] && ITEMS[id].places != null) ? ITEMS[id].places : null);

/* ---------- recipes ---------- */
const P = B.PLANK, K = B.COBBLE, ST = 'stick', CO = 'coal', II = 'iron_ingot', DM = 'diamond';
const RECIPES = [
  { sh:[[B.LOG]],                       out:[B.PLANK,4] },
  { sh:[[P],[P]],                       out:[ST,4] },
  { sh:[[P,P],[P,P]],                   out:[B.CRAFT,1] },
  { sh:[[CO],[ST]],                     out:[B.TORCH,4] },
  { sh:[[K,K,K],[K,0,K],[K,K,K]],       out:[B.FURNACE,1] },
  { sh:[[CO,ST]],                       out:['igniter',1] },
  { sh:[['glowdust','glowdust'],['glowdust','glowdust']], out:[B.GLOWSTONE,1] },
  { ls:['redstone','glowdust','glowdust'], out:['eye',1] },
  { ls:[B.OBSIDIAN,'glowdust','glowdust',B.STONE], out:[B.EFRAME,2] },
  { sh:[['redstone',0,'redstone'],[0,'glowdust',0],['redstone',0,'redstone']], out:[B.LAMP,1] },
  { sh:[[ST],[K]],                      out:[B.LEVER,1] },
];
/* tool families × materials */
const TOOL_MATS = [[P,'wood'],[K,'stone'],[II,'iron'],[DM,'dia']];
for (const [mat, pre] of TOOL_MATS) {
  RECIPES.push({ sh:[[mat,mat,mat],[0,ST,0],[0,ST,0]],  out:[pre+'_pick',1] });
  RECIPES.push({ sh:[[mat,mat],[mat,ST],[0,ST]],        out:[pre+'_axe',1],  mirror:true });
  RECIPES.push({ sh:[[mat],[ST],[ST]],                  out:[pre+'_shovel',1] });
  RECIPES.push({ sh:[[mat],[mat],[ST]],                 out:[pre+'_sword',1] });
}
/* grid: array of {id,count}|null, size 2|3. null in patterns = empty cell. */
function matchRecipe(grid, size){
  // bounding box of filled cells
  let x0=size, x1=-1, y0=size, y1=-1;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) if (grid[y*size+x]){
    x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y);
  }
  if (x1 < 0) return null;
  const w = x1-x0+1, h = y1-y0+1;
  const cells = [];
  for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++){
    const s = grid[y*size+x]; cells.push(s ? s.id : 0);
  }
  const eq = (a, b) => a === b;
  for (const r of RECIPES){
    if (r.ls){
      // shapeless: exact multiset of item ids, count-insensitive
      const have = cells.filter(c => c !== 0);
      if (have.length !== r.ls.length) continue;
      const pool = [...r.ls];
      let ok = true;
      for (const c of have){
        const i = pool.findIndex(p => eq(p, c));
        if (i < 0){ ok = false; break; }
        pool.splice(i,1);
      }
      if (ok) return r.out;
      continue;
    }
    const pw = r.sh[0].length, ph = r.sh.length;
    if (pw !== w || ph !== h) continue;
    for (const mir of (r.mirror ? [false,true] : [false])){
      let ok = true;
      for (let y=0;y<h && ok;y++) for (let x=0;x<w && ok;x++){
        const want = r.sh[y][mir ? pw-1-x : x];
        if (!eq(want||0, cells[y*w+x])) ok = false;
      }
      if (ok) return r.out;
    }
  }
  return null;
}

/* ---------- atlas ----------
   16×16 tiles on a 16×16 grid (256×256), painted procedurally with layered
   palettes. Surfaces carry material detail: chipped stone, bark grain,
   mortar courses, gem clusters, glowing cells and better fracture overlays. */
const TS = 16, ACOLS = 16;
const TILE_INDEX = {};
const atlasPainters = {};

/* painter helpers */
function mkRng(seed){ let s = seed|0 || 1; return () => { s ^= s<<13; s ^= s>>>17; s ^= s<<5; return ((s>>>0) % 100000) / 100000; }; }
function shade(hex, f){
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n>>16)&255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n>>8)&255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n&255) * f)));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function tilePixels(g, ox, oy, cb, seed){
  const rng = mkRng(seed);
  for (let y=0;y<TS;y++) for (let x=0;x<TS;x++){
    const c = cb(x, y, rng);
    if (!c) continue;
    g.fillStyle = c; g.fillRect(ox+x, oy+y, 1, 1);
  }
}
/* gentle per-pixel value noise keeps flat fills from looking like plastic */
const NOISE = (base, rng, amp=.12) => shade(base, 1 - amp/2 + rng()*amp);

/* shared stone base, reused by ores and furnaces */
function stonePx(x, y, r){
  const v = r();
  let c = v<.14 ? '#9d9d9d' : v<.38 ? '#8f8f8f' : v<.68 ? '#858585' : v<.9 ? '#7a7a7a' : '#6f6f6f';
  if ((x*5 + y*7) % 19 === 0) c = '#a6a6a6';
  if ((x*3 + y*11) % 31 === 0) c = '#686868';
  return c;
}

/* --- ground & stone --- */
atlasPainters.grass_top = (x,y,r) => {
  const n = (x*7 + y*13 + x*x + y*3) % 13;
  let c = n<3 ? '#7cba49' : n<8 ? '#6daa3d' : n<11 ? '#5f9834' : '#88c653';
  if ((x*3 + y*5) % 17 === 0) c = '#98d861';
  if ((x*11 + y*7) % 47 === 0) c = '#568a2e';
  return NOISE(c, r, .14);
};
atlasPainters.dirt = (x,y,r) => {
  const p = (x*11 + y*7 + x*y) % 29;
  let c = p<2 ? '#5c4128' : p<6 ? '#6b4c30' : p<10 ? '#896441' : '#7a5637';
  if (p === 17) c = '#98724b';
  if (p === 24) c = '#4f3721';
  return NOISE(c, r, .13);
};
atlasPainters.stone = (x,y,r) => {
  let c = stonePx(x,y,r);
  const crack = (x===4 && y>=3 && y<=8) || (y===8 && x>=4 && x<=10) ||
                (x===10 && y>=8 && y<=12) || (y===3 && x>=11 && x<=14);
  if (crack && r() < .7) c = '#6d6d6d';
  return NOISE(c, r, .07);
};
atlasPainters.cobble = (x,y,r) => {
  const row = y >> 2, ox = (row & 1) * 3;
  const lx = (x + ox) % 5, ly = y & 3;
  if (lx === 0 || ly === 0 || (lx === 1 && ly === 1)) return NOISE('#4f5359', r, .1);
  const tones = ['#9aa0a6','#8c9298','#b0b6bb','#848a90','#a3a9ae'];
  const idx = ((((x+ox)/5)|0)*7 + row*13) % tones.length;
  return NOISE(tones[idx], r, .1);
};
atlasPainters.sand = (x,y,r) => {
  const ripple = (Math.sin((x + y*.6)*1.4) + 1) * .5;
  let c = ripple>.66 ? '#e9dfab' : ripple>.33 ? '#ded197' : '#d2c489';
  if ((x*5 + y*9) % 23 === 0) c = '#c7b77a';
  if ((x*7 + y*3) % 37 === 0) c = '#f4ebc0';
  return NOISE(c, r, .07);
};
atlasPainters.gravel = (x,y,r) => {
  const p = (x*7 + y*11 + x*y*3) % 17;
  let c = p<3 ? '#9a948e' : p<6 ? '#837b74' : p<9 ? '#6e655e' : p<12 ? '#b0a9a2' : '#5d554f';
  if ((x + y*3) % 11 === 0) c = '#c2bcb5';
  if ((x*3 + y*5) % 23 === 0) c = '#4e4742';
  return NOISE(c, r, .12);
};
atlasPainters.snow = (x,y,r) => {
  let c = (x*3 + y*7) % 13 < 2 ? '#dce8f3' : '#eff5fb';
  if ((x*5 + y*11) % 29 === 0) c = '#ffffff';
  return NOISE(c, r, .045);
};
atlasPainters.water = (x,y,r) => {
  const w = Math.sin(x*1.1 + y*2.2)*.5 + .5;
  let c = w>.66 ? '#5b8df0' : w>.33 ? '#3f6fd8' : '#2f57bd';
  if ((x + y*2) % 9 === 0) c = '#7aa6fa';
  return NOISE(c, r, .1);
};
atlasPainters.lava = (x,y,r) => {
  const blob = Math.sin(x*.9 + y*1.3) + Math.cos(x*1.7 - y*.8);
  let c = blob>1.1 ? '#ffd25a' : blob>.4 ? '#ff9a24' : blob>-.4 ? '#e86810' : '#a83406';
  if ((x*3 + y*5) % 23 === 0) c = '#5e1a04';
  return NOISE(c, r, .1);
};


/* --- wood & foliage --- */
atlasPainters.log = (x,y,r) => {
  const knot = (x>=6 && x<=9 && y>=5 && y<=8);
  const bark = (x % 4 === 1) || (x % 7 === 5);
  let c = knot ? '#4b3218' : bark ? '#523618' : '#71502b';
  if (!knot && (x*3 + y*7) % 17 === 0) c = '#805c33';
  if ((x*5 + y*3) % 29 === 0) c = '#3e2812';
  return NOISE(c, r, .12);
};
atlasPainters.log_top = (x,y,r) => {
  const d = Math.hypot(x-7.5, y-7.5);
  if (d > 6.4) return NOISE('#523618', r, .14);
  const ring = Math.floor(d) % 2 === 0;
  let c = ring ? '#b08b57' : '#8d6a3c';
  if (d < 1.8) c = '#c7a56a';
  return NOISE(c, r, .08);
};
atlasPainters.leaf = (x,y,r) => {
  const v = (x*5 + y*7 + x*y) % 19;
  let c = v<3 ? '#2e5f1e' : v<7 ? '#3c7a28' : v<13 ? '#4f9434' : v<17 ? '#61aa42' : '#76bd52';
  if ((x*7 + y*3) % 23 === 0) c = '#8bcf62';
  return NOISE(c, r, .1);
};
atlasPainters.plank = (x,y,r) => {
  const row = y >> 2;
  const seam = (y % 4 === 3) || (row % 2 === 0 ? x === 0 : x === 8);
  if (seam) return NOISE('#7a5530', r, .1);
  let c = row % 2 === 0 ? '#b98a51' : '#ad7d46';
  if ((x*3 + y*5) % 13 === 0) c = '#c69a63';
  if ((x*7 + y*11) % 29 === 0) c = '#97683a';
  return NOISE(c, r, .08);
};
atlasPainters.grass_side = (x,y,r) => {
  const fringe = 2 + ((x*5 + (x*x >> 1)) % 3);
  if (y < fringe){
    const p = (x*3 + y*7) % 9;
    return NOISE(p<3 ? '#79b847' : p<7 ? '#6aa93c' : '#5f9834', r, .12);
  }
  if (y === fringe && (x*7) % 3 === 0) return NOISE('#5f9834', r, .1);
  return atlasPainters.dirt(x, y, r);
};
atlasPainters.glass = (x,y,r) => {
  const border = x===0 || y===0 || x===TS-1 || y===TS-1;
  if (border) return 'rgba(205,232,244,0.92)';
  if (x===1 || y===1) return 'rgba(160,205,225,0.3)';
  const glint = (x-y+16) % 11 < 2 || (x+y) % 13 === 0;
  return glint ? 'rgba(232,249,255,0.5)' : 'rgba(170,215,235,0.15)';
};
atlasPainters.bedrock = (x,y,r) => {
  const p = (x*7 + y*11 + x*y) % 23;
  let c = p<4 ? '#26282c' : p<8 ? '#3b3e44' : p<12 ? '#4d5158' : p<15 ? '#5c6068' : '#1b1d21';
  return NOISE(c, r, .14);
};

/* --- ores: stone base + outlined gem clusters --- */
function orePainter(colors, spots){
  return (x,y,r) => {
    let c = stonePx(x,y,r);
    if ((x===3 && y>4 && y<11) || (y===11 && x>3 && x<10)){
      if (r() < .55) c = '#6b6b6b';
    }
    for (const [sx,sy,rad] of spots){
      const dx = x-sx, dy = y-sy;
      if (Math.abs(dx) + Math.abs(dy) <= rad){
        c = (dx+dy < -rad+1) ? colors[0] : (dx+dy > rad-1) ? colors[2] : colors[1];
        if (dx === -1 && dy === -1) c = colors[0];
      }
    }
    return NOISE(c, r, .05);
  };
}
atlasPainters.coal    = orePainter(['#4c4c4c','#303030','#191919'], [[4,4,2],[11,10,2],[9,3,1]]);
atlasPainters.iron    = orePainter(['#f1c8a3','#d9a97a','#a67a52'], [[4,5,2],[11,4,1],[8,11,2]]);
atlasPainters.gold    = orePainter(['#ffef8a','#f0cf45','#b8911f'], [[3,3,1],[10,5,2],[7,11,2]]);
atlasPainters.diamond = orePainter(['#b9fffa','#5fe8e0','#2fa39b'], [[4,4,1],[11,9,2],[8,3,2]]);
atlasPainters.rs_ore  = orePainter(['#ff8a72','#e03838','#8f1c1c'], [[4,5,2],[11,4,2],[8,11,1]]);

/* --- nether, end & crafted blocks --- */
atlasPainters.obsidian = (x,y,r) => {
  const p = (x*5 + y*7) % 17;
  let c = p<3 ? '#2a1d3e' : p<7 ? '#1a1228' : p<12 ? '#120c1c' : '#0a0710';
  if ((x===3 && y>2 && y<12) || (y===12 && x>3 && x<11)) c = '#372552';
  if ((x*7 + y*5) % 31 === 0) c = '#4a326b';
  return NOISE(c, r, .1);
};
atlasPainters.netherrack = (x,y,r) => {
  const vein = ((x*7 + y*3) % 21) < 3;
  let c = vein ? '#8f4a44' : ((x*5 + y*11) % 17 < 4) ? '#5c2626' : '#6e3232';
  if ((x*3 + y*13) % 23 === 0) c = '#a15a52';
  return NOISE(c, r, .12);
};
atlasPainters.soul = (x,y,r) => {
  const swirl = Math.sin(x*.8 + y*.5) + Math.cos(y*.9 - x*.4);
  let c = swirl>.8 ? '#7d6a52' : swirl<-.8 ? '#423427' : '#5c4c3a';
  if ((x*3 + y*7) % 19 === 0) c = '#8d7a5f';
  return NOISE(c, r, .1);
};
atlasPainters.glowstone = (x,y,r) => {
  const gx = x % 5, gy = y % 5;
  if (gx === 0 || gy === 0) return NOISE('#8a6420', r, .1);
  const core = (gx === 2 && gy === 2) || (x*3 + y*5) % 11 === 0;
  let c = core ? '#fff4b0' : ((gx+gy) % 2 ? '#ffd45e' : '#e8b33e');
  return NOISE(c, r, .06);
};
atlasPainters.nbrick = (x,y,r) => {
  const row = y >> 2, off = (row & 1) * 4;
  const lx = (x + off) % 8;
  if ((y & 3) === 3 || lx === 0) return NOISE('#211014', r, .08);
  const tone = (((x+off) >> 3) + row*3) % 3;
  let c = tone===0 ? '#54262c' : tone===1 ? '#4a2026' : '#5c2b31';
  if ((x*7 + y*3) % 17 === 0) c = '#6a343a';
  return NOISE(c, r, .08);
};
atlasPainters.endstone = (x,y,r) => {
  const p = (x*7 + y*5 + x*y) % 19;
  let c = p<3 ? '#c6cc92' : p<9 ? '#dbe2a6' : p<15 ? '#e5ecb0' : '#f0f6c0';
  if ((x*3 + y*7) % 29 === 0) c = '#b8bf86';
  return NOISE(c, r, .06);
};
atlasPainters.purpur = (x,y,r) => {
  if (x<1 || y<1 || x>14 || y>14) return NOISE('#7d5486', r, .1);
  if (x>=3 && x<=12 && y>=3 && y<=12){
    const p = (x*5 + y*7) % 13;
    return NOISE(p<3 ? '#b98cbc' : p<8 ? '#a97eae' : '#9a6f9f', r, .07);
  }
  return NOISE('#8e6394', r, .08);
};
atlasPainters.craft_top = (x,y,r) => {
  const grid = x===0 || y===0 || x===15 || y===15 || x===5 || x===10 || y===5 || y===10;
  if (grid) return NOISE('#6b4a26', r, .08);
  let c = (x+y) % 2 ? '#c89058' : '#bd844c';
  if ((x*7 + y*3) % 13 === 0) c = '#d6a66c';
  return NOISE(c, r, .08);
};
atlasPainters.craft = (x,y,r) => {
  let c = atlasPainters.plank(x, y, r);
  const saw = (x>=2 && x<=7 && y>=3 && y<=4) || (x>=2 && x<=7 && y===5 && x%2===0);
  const hammer = (x>=10 && x<=12 && y>=9 && y<=12);
  if (saw || hammer) c = NOISE('#7c8288', r, .08);
  if (saw && y===3) c = '#aeb4ba';
  return c;
};
atlasPainters.furn = (x,y,r) => {
  let c = stonePx(x,y,r);
  const arch = x>=4 && x<=11 && y>=8 && (y>9 || (x>=6 && x<=9));
  if (arch){
    const glow = y>=12 && x>=6 && x<=9;
    c = glow ? (y===14 ? '#ffb24a' : y===13 ? '#e8720f' : '#8a3a08') : '#1a1a1c';
  }
  if ((x===3 || x===12) && y>=7 && y<=14) c = '#5e5e5e';
  return NOISE(c, r, .06);
};
atlasPainters.furn_top = (x,y,r) => {
  const rim = x<2 || y<2 || x>13 || y>13;
  let c = rim ? '#6e6e6e' : stonePx(x,y,r);
  if (!rim && x>=6 && x<=9 && y>=6 && y<=9) c = '#5a5a5a';
  return NOISE(c, r, .06);
};


/* --- decoration tiles (transparent outside the shape) --- */
atlasPainters.torch = (x,y,r) => {
  if (x>=7 && x<=8 && y<=6){
    if (y<=3) return '#fff4b8';
    if (y===4) return '#ffe066';
    return '#ffc83a';
  }
  if (x>=7 && x<=8 && y>=7 && y<=14) return NOISE(y%3===0 ? '#8a6238' : '#6e4a26', r, .1);
  if ((x===6 || x===9) && y>=8 && y<=13) return NOISE('#6e4a26', r, .1);
  return null;
};
function dust(on){
  return (x,y,r) => {
    const arm = (x>=7 && x<=8) || (y>=7 && y<=8);
    if (!arm) return null;
    if (on){
      if ((x===7 || x===8) && (y===7 || y===8)) return '#ffd6c0';
      return NOISE((x+y)%3 ? '#ff4a36' : '#c82020', r, .1);
    }
    return NOISE((x+y)%3 ? '#7a1414' : '#5a0e0e', r, .08);
  };
}
atlasPainters.wire_off = dust(false);
atlasPainters.wire_on  = dust(true);
atlasPainters.lever_off = (x,y,r) => {
  if (x>=5 && x<=10 && y>=11 && y<=14) return NOISE('#8f8f8f', r, .12);
  if (x>=7 && x<=8 && y>=3 && y<=11) return NOISE('#9a6b3f', r, .12);
  if (x>=6 && x<=9 && y===2) return '#5a4028';
  return null;
};
atlasPainters.lever_on = (x,y,r) => {
  if (x>=5 && x<=10 && y>=11 && y<=14) return NOISE('#8f8f8f', r, .12);
  if (x>=7 && x<=8 && y>=8 && y<=14) return NOISE('#9a6b3f', r, .12);
  if (x>=6 && x<=9 && y===7) return '#5a4028';
  return null;
};
atlasPainters.lamp_off = (x,y,r) => {
  if (x<2 || y<2 || x>13 || y>13) return NOISE('#5a4028', r, .1);
  const cell = (x>>2) + (y>>2);
  return NOISE(cell % 2 ? '#6e5636' : '#61492e', r, .08);
};
atlasPainters.lamp_on = (x,y,r) => {
  if (x<2 || y<2 || x>13 || y>13) return NOISE('#8a6a30', r, .1);
  const cell = (x>>2) + (y>>2);
  const hot = (x%4===2 && y%4===2);
  return NOISE(hot ? '#fff0a0' : cell % 2 ? '#ffd76e' : '#eec254', r, .06);
};
atlasPainters.portal = (x,y,r) => {
  const s = Math.sin(x*.8 + y*1.4) + Math.cos(x*1.7 - y*.6);
  const a = .6 + Math.max(0,s)*.3;
  const rr = 72 + Math.max(0,s)*80, gg = 20 + Math.max(0,-s)*40, bb = 152 + Math.max(0,s)*80;
  return 'rgba(' + (rr|0) + ',' + (gg|0) + ',' + (bb|0) + ',' + a.toFixed(2) + ')';
};
atlasPainters.eportal = (x,y,r) => {
  const star = ((x*17 + y*31 + x*y*7) % 37) < 2;
  if (star) return 'rgba(242,240,255,0.95)';
  const rr = 8 + (r()*10|0), gg = 8 + (r()*8|0), bb = 24 + (r()*18|0);
  return 'rgba(' + rr + ',' + gg + ',' + bb + ',0.9)';
};
atlasPainters.eframe = (x,y,r) => {
  const border = x<2 || y<2 || x>13 || y>13;
  if (border) return NOISE('#4a5e3a', r, .08);
  if (x===2 || y===2 || x===13 || y===13) return NOISE('#728c5e', r, .08);
  const center = x>=6 && x<=9 && y>=6 && y<=9;
  return NOISE(center ? '#c9d6a2' : '#a9bd8a', r, .06);
};
atlasPainters.eframe_eye = (x,y,r) => {
  const d = Math.hypot(x-7.5, y-7.5);
  if (d < 3.8){
    if (d < 1.2) return '#0e4a48';
    return Math.floor(d) % 2 ? NOISE('#54e0d0', r, .08) : NOISE('#1fa89a', r, .08);
  }
  const border = x<2 || y<2 || x>13 || y>13;
  if (border) return NOISE('#4a5e3a', r, .08);
  return NOISE('#a9bd8a', r, .06);
};

/* --- mining fracture overlays: branching cracks, denser by stage --- */
function crackPainter(stage){
  const rng = mkRng(713 + stage*97);
  const branches = [];
  const n = 2 + stage*2;
  for (let i=0;i<n;i++){
    let ax = 2 + rng()*12, ay = 2 + rng()*12;
    const segs = 2 + stage;
    for (let j=0;j<segs;j++){
      const bx = ax + (rng()-.5)*7, by = ay + (rng()-.5)*7;
      branches.push([ax, ay, bx, by]);
      ax = bx; ay = by;
    }
  }
  const width = stage > 1 ? .85 : .7;
  return (x,y,r) => {
    for (const [ax,ay,bx,by] of branches){
      const dx = bx-ax, dy = by-ay, len2 = dx*dx + dy*dy || 1;
      const t = Math.max(0, Math.min(1, ((x-ax)*dx + (y-ay)*dy) / len2));
      const px = ax + dx*t, py = ay + dy*t;
      if (Math.hypot(x-px, y-py) < width) return 'rgba(8,8,10,0.62)';
    }
    return null;
  };
}
for (let s=0;s<4;s++) atlasPainters['crack'+s] = crackPainter(s);

let ATLAS_CANVAS = null;
function buildAtlas(){
  if (ATLAS_CANVAS) return ATLAS_CANVAS;
  const c = document.createElement('canvas');
  c.width = ACOLS*TS; c.height = ACOLS*TS;
  const g = c.getContext('2d');
  let i = 0;
  for (const name of Object.keys(atlasPainters)){
    const ox = (i%ACOLS)*TS, oy = ((i/ACOLS)|0)*TS;
    tilePixels(g, ox, oy, atlasPainters[name], 0x9e37 + i*7919);
    TILE_INDEX[name] = i;
    i++;
  }
  ATLAS_CANVAS = c;
  return c;
}
const tileUV = (name) => {
  const i = TILE_INDEX[name];
  if (i == null) return [0,0];
  return [(i%ACOLS)/ACOLS, ((i/ACOLS)|0)/ACOLS];
};


/* ---------- item icons ---------- */
/* pixel-art item shapes, 16×16. X = body, D = dark, H = highlight, S = stick. */
const ICON_SHAPES = {
  pick: [
    "................", "....HHHHHH......", "...HXXXXXXH.....", "..HXX....XXH....",
    "..XX..SS..XX....", "......SS...X....", ".....SS.........", "....SS..........",
    "...SS...........", "..SS............", ".SS.............", "SS..............",
    "................", "................", "................", "................",
  ],
  axe: [
    "................", "....XXXX........", "...HXXXXX.......", "...HXX.XXX......",
    "...HX...XX......", "...HX..SXX......", "....XX.SX.......", ".....XSS........",
    "......SS........", ".....SS.........", "....SS..........", "...SS...........",
    "..SS............", ".SS.............", "................", "................",
  ],
  shovel: [
    "................", "......HHH.......", ".....HXXXH......", ".....XXXXX......",
    ".....XXXXX......", ".....DXXXD......", "......DXD.......", "......SS........",
    "......SS........", "......SS........", "......SS........", "......SS........",
    "......SS........", "......SS........", "................", "................",
  ],
  sword: [
    "................", "............XX..", "...........XHX..", "..........XHX...",
    ".........XHX....", "........XHX.....", ".......XHX......", "......XHX.......",
    "..S..XHX........", "...S.XHX........", "...SSSX.........", "....SS..........",
    "...S.S..........", "................", "................", "................",
  ],
  stick: [
    "................", "...........XX...", "..........XX....", ".........XX.....",
    "........XX......", ".......XX.......", "......XX........", ".....XX.........",
    "....XX..........", "...XX...........", "..XX............", ".XX.............",
    "XX..............", "................", "................", "................",
  ],
  lump: [
    "................", "................", ".....HHHH.......", "....HXXXXH......",
    "...HXXXXXXH.....", "..HXXXXXXXXH....", "..DXXXXXXXXD....", "..DXXXXXXXXD....",
    "...DXXXXXXD.....", "....DXXXXD......", ".....DDDD.......", "................",
    "................", "................", "................", "................",
  ],
  ingot: [
    "................", "................", "................", ".....HHHHH......",
    "....HXXXXXH.....", "...HXXXXXXXH....", "..HXXXXXXXXXH...", "..DXXXXXXXXXD...",
    "...DDDDDDDDD....", "................", "................", "................",
    "................", "................", "................", "................",
  ],
  gem: [
    "................", "................", "......HHHH......", ".....HXXXXH.....",
    "....HXXXXXXH....", "...HXXXXXXXXH...", "...DXXXXXXXXD...", "....DXXXXXXD....",
    ".....DXXXXD.....", "......DXXD......", ".......DD.......", "................",
    "................", "................", "................", "................",
  ],
  dust: [
    "................", "................", ".......X........", "....X..X...X....",
    ".....X.X.X......", "......XXX.......", "...X..XXX..X....", "....X.X.X.X.....",
    ".....X...X......", "................", "................", "................",
    "................", "................", "................", "................",
  ],
  eye: [
    "................", "................", ".....HHHHHH.....", "...HXXXXXXXXH...",
    "..HXXDDDDDDXXH..", "..XXDDDDDDDDXX..", "..XXDDDDDDDDXX..", "..XXDDDXXDDDDX..",
    "..XXDDDXXDDDDX..", "..XXDDDDDDDDXX..", "..HXXDDDDDDXXH..", "...HXXXXXXXXH...",
    ".....HHHHHH.....", "................", "................", "................",
  ],
  igniter: [
    "................", "................", ".......XX.......", "......XXXX......",
    ".....XXXXXX.....", ".....XXDDXX.....", "....XSSSXX......", "...SSSS.........",
    "...SS...........", "..SS............", "..S.............", "................",
    "................", "................", "................", "................",
  ],
};
function itemIconCanvas(id){
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d');
  const draw = (shape, body, dark, light) => {
    const rows = ICON_SHAPES[shape];
    for (let y=0;y<16;y++) for (let x=0;x<16;x++){
      const ch = rows[y][x];
      if (ch === '.') continue;
      g.fillStyle = ch === 'S' ? '#a7743f' : ch === 'D' ? dark : ch === 'H' ? (light || body) : body;
      g.fillRect(x, y, 1, 1);
    }
  };
  if (TOOL[id]){
    const pre = id.split('_')[0];
    const shape = { pick:'pick', axe:'axe', shovel:'shovel', sword:'sword' }[TOOL[id].kind];
    const tint = TOOL_TINT[pre];
    draw(shape, tint, shade(tint, .58), shade(tint, 1.28));
    return c;
  }
  switch (id){
    case 'stick':      draw('stick', '#a7743f', '#7a4f26', '#c48d50'); break;
    case 'coal':       draw('lump', '#37373a', '#17171a', '#5a5a60'); break;
    case 'iron_ingot': draw('ingot', '#dcdcdc', '#a0a0a0', '#f6f6f6'); break;
    case 'gold_ingot': draw('ingot', '#f5d64a', '#c8a820', '#fff0a0'); break;
    case 'diamond':    draw('gem', '#5fe8e0', '#2f9e98', '#b8fffa'); break;
    case 'redstone':   draw('dust', '#e03838', '#8f1c1c', '#ff7a6a'); break;
    case 'glowdust':   draw('dust', '#f7dd85', '#c8a840', '#fff6c0'); break;
    case 'igniter':    draw('igniter', '#d0d0d0', '#3a3a3a', '#f4f4f4'); break;
    case 'eye':        draw('eye', '#3fd8c8', '#0e4a48', '#b8fffa'); break;
    default: break;
  }
  return c;
}

/* hotbar shown in creative */
const CREATIVE_PALETTE = [
  B.GRASS, B.DIRT, B.STONE, B.COBBLE, B.SAND, B.GRAVEL, B.LOG, B.PLANK, B.LEAF,
  B.GLASS, B.SNOW, B.SAND, B.CRAFT, B.FURNACE, B.TORCH, B.LAMP, B.WIRE, B.LEVER,
  B.OBSIDIAN, B.NETHERRACK, B.SOUL, B.GLOWSTONE, B.NBRICK, B.ENDSTONE, B.PURPUR,
  B.WATER, B.LAVA, B.EFRAME, B.EPORTAL, B.PORTAL,
];

Object.assign(MCH, {
  B, BINFO, NAMES, ITEMS, TOOL, RECIPES, matchRecipe, itemName, stackMax, itemPlacesBlock,
  UNBREAKABLE, OPAQUE, SOLID, LIGHT_EMIT, INTERACT, RS_KIND,
  buildAtlas, tileUV, TILE_INDEX, TS, ACOLS, itemIconCanvas, CREATIVE_PALETTE,
});
