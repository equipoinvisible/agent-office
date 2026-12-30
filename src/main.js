// First-person walk around the office. Moves the camera, plays sounds and feeds fresh data to office.js.
import {es, localize} from './lang.js';
import * as T from 'three';
import {createOffice} from './office.js';
import {createSound} from './sound.js';
import {demo} from './demo.js';

const $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches;
const renderer = new T.WebGLRenderer({canvas:$('view'), antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.outputColorSpace = T.SRGBColorSpace;

const camera = new T.PerspectiveCamera(74, 1, .05, 80);
camera.rotation.order = 'YXZ';
// office.js swings this group when you slap someone.
const hand = new T.Group(), glove = new T.Group();
hand.name = 'First-person hand';
const skin = new T.MeshStandardMaterial({color:0xffb34d, roughness:.6}), sleeve = new T.MeshStandardMaterial({color:0x27343a, roughness:.8});
const part = (g, m, x, y, z) => { const mesh = new T.Mesh(g, m); mesh.position.set(x, y, z); glove.add(mesh); };
part(new T.BoxGeometry(.11, .04, .13), skin, 0, 0, 0);
for (let i = 0; i < 4; i++) part(new T.BoxGeometry(.022, .03, .1), skin, -.041 + i * .027, 0, -.11);
part(new T.BoxGeometry(.03, .032, .08), skin, -.07, 0, -.03);
part(new T.BoxGeometry(.1, .08, .3), sleeve, 0, -.01, .21);
glove.position.set(.3, -.26, -.5);
glove.rotation.set(.35, .25, -.25);
hand.add(glove);
camera.add(hand);

const darts = [];
const stage = {camera, frame(scene, state, me, yaw, pitch, dt, ads, events) {
  if (camera.parent !== scene) scene.add(camera);
  for (const e of events) if (e.type === 'shot') {
    const mesh = new T.Mesh(new T.CapsuleGeometry(.025, .12, 4, 8), new T.MeshStandardMaterial({color:0xff7a33, emissive:0x552200}));
    const to = new T.Vector3(...e.to);
    mesh.position.set(...e.from); mesh.lookAt(to); mesh.rotateX(Math.PI / 2);
    scene.add(mesh);
    darts.push({mesh, from:mesh.position.clone(), to, far:mesh.position.distanceTo(to), gone:0, life:2.5});
  }
  for (const d of darts) {
    d.gone += 38 * dt; d.life -= dt;
    d.mesh.position.lerpVectors(d.from, d.to, Math.min(1, d.gone / Math.max(.01, d.far)));
    if (d.life < 0) scene.remove(d.mesh);
  }
  for (let i = darts.length; i--;) if (darts[i].life < 0) darts.splice(i, 1);
  camera.position.set(me.pos[0], me.pos[1] + me.eye + Math.sin(bob * 9) * .022, me.pos[2]);
  camera.rotation.set(pitch, yaw, 0);
  renderer.render(scene, camera);
}};

const sound = createSound(), office = createOffice(stage, sound);
const me = {pos:[0, 0, 11], eye:1.62, note:'', hit:0}, keys = new Set(), shots = [];
let yaw = 0, pitch = -.03, bob = 0, playing = false, last = 0, stick = null, look = null;

// ---------- Input ----------
const forward = () => new T.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
function slap() {
  const door = office.ahead(me);
  if (door && !office.reach(me, yaw)) { const link = office.door({pos:[me.pos[0], 0, -99]}); if (link) open(link, '_blank', 'noopener'); return; }
  office.shove(me, yaw);
}
function dart() {
  const from = new T.Vector3(...me.pos).add(new T.Vector3(0, me.eye - .08, 0)), aim = forward();
  let far = 30;
  const ray = new T.Ray(from, aim), at = new T.Vector3(), box = new T.Box3();
  for (const b of office.map.boxes) if (ray.intersectBox(box.set(new T.Vector3(b.minX, b.minY, b.minZ), new T.Vector3(b.maxX, b.maxY, b.maxZ)), at)) far = Math.min(far, at.distanceTo(from));
  shots.push({type:'shot', id:0, from:from.addScaledVector(aim, .3).toArray(), to:from.clone().addScaledVector(aim, Math.max(.1, far - .3)).toArray()});
  sound.play('whoosh');
}
function start() { sound.wake(); playing = true; $('menu').hidden = true; if (!touch) $('view').requestPointerLock?.()?.catch?.(() => {}); }
$('go').addEventListener('click', start);
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !touch) { playing = false; keys.clear(); $('menu').hidden = false; } });
addEventListener('keydown', e => { if (!playing || e.repeat) return; keys.add(e.code); if (e.code === 'KeyE') slap(); if (e.code === 'KeyF') dart(); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('mousemove', e => { if (document.pointerLockElement) turn(e.movementX * .0022, e.movementY * .0022); });
addEventListener('mousedown', e => { if (document.pointerLockElement) e.button === 2 ? dart() : slap(); });
addEventListener('contextmenu', e => e.preventDefault());
function turn(x, y) { yaw -= x; pitch = Math.max(-1.35, Math.min(1.35, pitch - y)); }
// Touch: left half walks, right half looks. A quick tap slaps.
$('view').addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch' || !playing) return;
  const spot = {id:e.pointerId, x:e.clientX, y:e.clientY, px:e.clientX, py:e.clientY, at:performance.now()};
  if (e.clientX < innerWidth / 2 && !stick) stick = {...spot, dx:0, dy:0}; else look = spot;
});
addEventListener('pointermove', e => {
  if (stick?.id === e.pointerId) { stick.dx = Math.max(-1, Math.min(1, (e.clientX - stick.x) / 60)); stick.dy = Math.max(-1, Math.min(1, (e.clientY - stick.y) / 60)); }
  if (look?.id === e.pointerId) { turn((e.clientX - look.px) * .006, (e.clientY - look.py) * .006); look.px = e.clientX; look.py = e.clientY; }
});
for (const name of ['pointerup', 'pointercancel']) addEventListener(name, e => {
  if (stick?.id === e.pointerId) stick = null;
  if (look?.id === e.pointerId) { if (performance.now() - look.at < 220 && Math.hypot(e.clientX - look.x, e.clientY - look.y) < 12) slap(); look = null; }
});
$('dart').hidden = !touch;
$('dart').addEventListener('click', dart);

// ---------- Walking ----------
const R = .32;
const blocked = (x, z) => office.map.boxes.some(b => b.maxY > .3 && b.minY < 1.5 && x > b.minX - R && x < b.maxX + R && z > b.minZ - R && z < b.maxZ + R);
function walk(dt) {
  const down = (...codes) => codes.some(c => keys.has(c)) ? 1 : 0;
  let side = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + (stick?.dx || 0), ahead = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') - (stick?.dy || 0);
  const size = Math.hypot(side, ahead);
  if (size < .05) return;
  if (size > 1) { side /= size; ahead /= size; }
  const speed = (down('ShiftLeft', 'ShiftRight') ? 5.6 : 3.4) * dt, sin = Math.sin(yaw), cos = Math.cos(yaw);
  const x = me.pos[0] + (cos * side - sin * ahead) * speed, z = me.pos[2] + (-sin * side - cos * ahead) * speed;
  if (!blocked(x, me.pos[2])) me.pos[0] = x;
  if (!blocked(me.pos[0], z)) me.pos[2] = z;
  bob += dt * Math.min(1, size);
}

// ---------- Loop ----------
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);
resize();
function loop(time) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (time - last) / 1000 || 0);
  last = time;
  if (playing) walk(dt);
  else if (!$('menu').hidden) yaw = Math.sin(time / 6000) * .35;
  const events = shots.splice(0);
  office.strike(events, 0);
  office.show({}, me, yaw, pitch, dt, 0, events);
  const near = playing && office.reach(me, yaw), door = playing && office.ahead(me);
  $('hint').textContent = me.note || (near ? es ? `${touch ? 'Toca' : 'E o clic'}: motivar a ${near.person.name}` : `${touch ? 'Tap' : 'E or click'}: motivate ${near.person.name}` : door ? es ? `${touch ? 'Toca' : 'E'}: abrir ${door}` : `${touch ? 'Tap' : 'E'}: open ${door}` : '');
  $('hr').textContent = office.complaints ? es ? `Quejas a RR. HH.: ${office.complaints}` : `HR complaints: ${office.complaints}` : '';
}

// ---------- Data ----------
let live = true;
async function follow() {
  try {
    if (!live) throw 0;
    const reply = await fetch('office.json');
    if (!reply.ok) throw 0;
    office.update(localize(await reply.json()));
  } catch { live = false; $('demo').hidden = false; office.update(localize(demo(Date.now()))); }
  setTimeout(follow, live ? 1500 : 2500);
}
// ?shot: fixed view used by the screenshots in the README.
globalThis.view = {me, office, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, dart, slap, play() { playing = true; $('menu').hidden = true; }};
follow();
requestAnimationFrame(loop);
