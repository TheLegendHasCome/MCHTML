/* MCHTML v2.1 — viewmodel.js
   First-person hand and held block/tool, rendered in a second pass so it
   never clips into terrain. Swings on mine/place, bobs while walking. */
window.MCH = window.MCH || {};
(function(){
const M = MCH;
const B = M.B;

let renderer = null, atlasTex = null;
let vmScene = null, vmCam = null, hand = null, itemHolder = null;
let itemMesh = null, itemKey = '';
let ready = false;
const iconTex = new Map();

let swingT = 1;                 // 0..1 = swing in progress, 1 = idle
let bobT = 0, hurtT = 0;
const bp = { x: .34, y: -.30, z: -.60 };
const br = { x: -.34, y: -.55, z: .12 };
const SKIN = '#c98a63', SKIN_D = '#9d6a47', SLEEVE = '#4c86b8', SLEEVE_D = '#33627f';

/* six-sided shaded box: cheap fake lighting without a light rig */
function colorBox(w, h, d, cols){
  const geo = new THREE.BoxGeometry(w, h, d);
  const n = geo.attributes.position.count;
  const colors = new Float32Array(n * 3);
  const order = [0, 1, 0, 1, 0, 1];        // box groups: +x,-x,+y,-y,+z,-z
  for (let f=0; f<6; f++){
    const c = new THREE.Color(cols[order[f]]);
    for (let i=0;i<4;i++){
      const k = (f*4 + i) * 3;
      colors[k] = c.r; colors[k+1] = c.g; colors[k+2] = c.b;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
}

function buildHand(){
  const g = new THREE.Group();
  const sleeve = colorBox(.19, .19, .32, [SLEEVE, SLEEVE_D]);
  sleeve.position.set(0, 0, .38);
  g.add(sleeve);
  const arm = colorBox(.155, .155, .36, [SKIN, SKIN_D]);
  arm.position.set(0, 0, .08);
  g.add(arm);
  const fist = colorBox(.185, .16, .19, [SKIN, SKIN_D]);
  fist.position.set(0, .006, -.13);
  g.add(fist);
  return g;
}

/* cube with the block's atlas tiles on each face, plus face shading */
function makeBlockMesh(id){
  const inf = M.BINFO[id] || M.BINFO[B.STONE];
  // only sample tiles that actually exist in the atlas; unknown names would
  // silently fall back to tile 0 (grass_top) via tileUV -> no stray artifacts
  const idx = M.TILE_INDEX || {};
  const tex = (n) => (n && idx[n] != null) ? n : (idx[inf.s] != null ? inf.s : 'stone');
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const uv = geo.attributes.uv;
  const groups = geo.groups;
  const names = [inf.s, inf.s, inf.t, inf.b, inf.s, inf.s].map(tex);
  const s = 1 / M.ACOLS;
  for (let f=0; f<6; f++){
    const group = groups[f];
    const [u0, v0] = M.tileUV(names[f]);
    const t = 1 - v0 - s;
    for (let i=0; i<group.count; i++){
      const idx = group.start + i;
      uv.setXY(idx, u0 + uv.getX(idx)*s, t + uv.getY(idx)*s);
    }
  }
  const sh = [.9, .7, 1, .52, .82, .74];
  const colors = new Float32Array(geo.attributes.position.count * 3);
  for (let f=0; f<6; f++) for (let i=0;i<4;i++){
    const k = (f*4 + i)*3;
    colors[k] = colors[k+1] = colors[k+2] = sh[f];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const trans = !!inf.trans || id === B.WATER;
  const mat = new THREE.MeshBasicMaterial({
    map: atlasTex, vertexColors: true, depthWrite: true,
    transparent: trans, opacity: trans ? .82 : 1,
    alphaTest: trans ? 0 : .5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(.27, .27, .27);
  mesh.rotation.set(.16, .62, .05);
  mesh.position.set(0, .035, -.17);
  return mesh;
}

/* flat tool/item sprite, drawn from the same pixel icons as the inventory */
function makeSpriteMesh(id){
  let tex = iconTex.get(id);
  if (!tex){
    const c = M.itemIconCanvas(id);
    tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    iconTex.set(id, tex);
  }
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .35, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  mesh.scale.set(.46, .46, .46);
  mesh.rotation.set(0, .22, -.60);
  mesh.position.set(0, .075, -.22);
  return mesh;
}

function clearItem(){
  if (!itemMesh) return;
  itemHolder.remove(itemMesh);
  itemMesh.geometry.dispose();
  itemMesh.material.dispose();          // textures are cached (icons) or the shared atlas
  itemMesh = null;
}

function syncItem(){
  const inv = M.game && M.game.inv;
  if (!inv) return;
  const s = inv[M.game.selected];
  const key = s ? (typeof s.id) + ':' + s.id : 'none';
  if (key === itemKey) return;
  itemKey = key;
  clearItem();
  if (!s) return;
  itemMesh = (typeof s.id === 'number') ? makeBlockMesh(s.id) : makeSpriteMesh(s.id);
  itemHolder.add(itemMesh);
}

function visible(){
  const g = M.game;
  if (!g || !g.started || g.paused) return false;
  if (!g.player || g.player.dead) return false;
  if (g.settings && g.settings.vm === false) return false;
  if (M.ui && M.ui.overlayOpen && M.ui.overlayOpen()) return false;
  return true;
}

function update(dt){
  // swing curve; a continuous swing chain while mining
  if (swingT < 1) swingT = Math.min(1, swingT + dt*4.8);
  const g = M.game;
  if (g && g.mining && swingT >= 1) swingT = 0;
  const a = swingT < 1 ? Math.sin(swingT * Math.PI) : 0;
  const ease = a * a * (3 - 2*a);

  // walk bob
  let speed = 0;
  if (g && g.player && g.player.vel) speed = Math.hypot(g.player.vel.x, g.player.vel.z);
  const moving = Math.min(1, speed / 5);
  bobT += dt * (2 + moving * 9);
  const bobX = Math.sin(bobT) * .012 * moving;
  const bobY = Math.abs(Math.cos(bobT)) * .016 * moving;

  const kick = hurtT > 0 ? hurtT : 0;
  hurtT = Math.max(0, hurtT - dt*3.2);

  hand.position.set(
    bp.x + bobX - ease * .035 + (Math.random()-.5) * .02 * kick,
    bp.y + bobY - ease * .18 + (Math.random()-.5) * .02 * kick,
    bp.z + ease * .10
  );
  hand.rotation.set(
    br.x - ease * .95,
    br.y + ease * .18,
    br.z + ease * .34
  );
}

function setup(ctx){
  if (ready) return;
  renderer = ctx.renderer;
  atlasTex = ctx.atlasTex;
  vmScene = new THREE.Scene();
  vmCam = new THREE.PerspectiveCamera(70, innerWidth / Math.max(1, innerHeight), .01, 8);
  hand = buildHand();
  hand.position.set(bp.x, bp.y, bp.z);
  hand.rotation.set(br.x, br.y, br.z);
  itemHolder = new THREE.Group();
  hand.add(itemHolder);
  vmScene.add(hand);
  ready = true;
  syncItem();
}

function render(dt){
  if (!ready || !visible()) return;
  syncItem();
  update(dt || .016);
  const auto = renderer.autoClear;
  renderer.autoClear = false;          // keep the world pass under the hand
  renderer.clearDepth();
  renderer.render(vmScene, vmCam);
  renderer.autoClear = auto;
}

function resize(w, h){
  if (vmCam){ vmCam.aspect = w / Math.max(1, h); vmCam.updateProjectionMatrix(); }
}

/* QA surface: render the hand pass on demand and sample the pixels it drew */
function itemKind(){
  if (!itemMesh) return 'none';
  return itemMesh.geometry.type === 'BoxGeometry' ? 'block' : 'sprite';
}
function probe(){
  if (!ready) return { ready: false };
  if (!visible()) return { ready: true, visible: false, itemKind: itemKind() };
  syncItem();
  update(.016);
  const auto = renderer.autoClear;
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(vmScene, vmCam);
  renderer.autoClear = auto;
  const gl = renderer.getContext();
  const w = renderer.domElement.width, h = renderer.domElement.height;
  const sw = Math.min(96, w), sh = Math.min(96, h);
  const px = new Uint8Array(sw * sh * 4);
  gl.readPixels(Math.floor(w * .58), Math.floor(h * .06), sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let lit = 0, sum = 0;
  for (let i = 0; i < px.length; i += 4){
    const v = px[i] + px[i+1] + px[i+2];
    sum += v;
    if (v > 30) lit++;
  }
  return {
    ready: true, visible: true, itemKind: itemKind(),
    swing: +swingT.toFixed(3), tris: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
    lit: +(lit / (sw * sh)).toFixed(3), avg: +(sum / (sw * sh) / 3).toFixed(1),
  };
}
M.vm = {
  get ready(){ return ready; }, get scene(){ return vmScene; }, get camera(){ return vmCam; },
  get itemKind(){ return itemKind(); }, get swing(){ return swingT; },
  probe,
};

M.vmSetup = setup;
M.vmRender = render;
M.vmResize = resize;
M.vmSwing = (kind) => { if (kind === 'place') swingT = .12; else swingT = 0; };
M.vmHurt = () => { hurtT = 1; };
})();
