// The office: every AI agent working on your project gets a desk.
// Names, tasks and steps come from /office.json (see agents.mjs). The lines they say are jokes.
import {es} from './lang.js';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {createRobot, looks} from './robot.js';

const HALF = 9, FRONT = 13, END = -15, TOP = 4.4, ROWS = [8, 3.8, -.4, -4.6, -8.8];
const SANS = '"Segoe UI",Arial,sans-serif', NARROW = '"Arial Narrow",Impact,Arial,sans-serif';
// Doors open a link. Change them to your repo, your staging site, your board…
const DOORS = [{mode:'https://github.com', name:'GITHUB', x:-5.6}, {mode:'http://localhost:3000', name:(es ? 'TU APP' : 'YOUR APP'), x:0}, {mode:'https://news.ycombinator.com', name:(es ? 'PROCRASTINAR' : 'PROCRASTINATE'), x:5.6}];
const pick = list => list[Math.floor(Math.random() * list.length)];

export function getMap() {
  const boxes = [], solid = (x, y, z, w, h, d) => boxes.push({minX:x - w / 2, maxX:x + w / 2, minY:y - h / 2, maxY:y + h / 2, minZ:z - d / 2, maxZ:z + d / 2, wallrun:false});
  const mid = (FRONT + END) / 2, long = FRONT - END;
  solid(0, -.5, mid, HALF * 2 + 2, 1, long + 2);
  solid(0, TOP + .5, mid, HALF * 2 + 2, 1, long + 2);
  for (const s of [-1, 1]) {
    solid(s * (HALF + .5), 2, mid, 1, 6, long + 2);
    for (const z of ROWS) solid(s * 7.75, .38, z, 1.1, .76, 2.3);
    for (const z of [10.1, 5.9, 1.7, -2.5, -6.7, -10.9]) solid(s * 7.3, .7, z, 3.3, 1.4, .1);
  }
  solid(0, 2, FRONT + .5, HALF * 2, 6, 1);
  solid(0, 2, END - .5, HALF * 2, 6, 1);
  const spot = (x, z, y = 0) => ({x, y, z});
  return {boxes, spawn:spot(0, 11), targets:[], enemySpawns:[], exits:[], loot:[], fixPoints:[], finish:spot(0, 0, -50)};
}

function canvas(width, height) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return {ctx:c.getContext('2d'), texture, width, height};
}
// Splits text into lines that fit and ends the last one with an ellipsis.
function wrap(ctx, text, width, limit) {
  const rows = [''];
  for (const word of String(text).split(' ')) {
    const last = rows.length - 1, joined = rows[last] ? rows[last] + ' ' + word : word;
    if (ctx.measureText(joined).width <= width) rows[last] = joined;
    else if (rows.length < limit) rows.push(word);
    else { rows[last] = rows[last].replace(/[ .,…]*$/, '') + '…'; break; }
  }
  return rows;
}
function ago(time, now) {
  const m = Math.max(0, (now - time) / 6e4);
  return (es ? m < 1 ? 'ahora' : m < 60 ? `hace ${Math.floor(m)} min` : m < 1440 ? `hace ${Math.floor(m / 60)} h` : `hace ${Math.floor(m / 1440)} ${m < 2880 ? 'día' : 'días'}` : m < 1 ? 'now' : m < 60 ? `${Math.floor(m)} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`);
}

const SAY = {
  busy:(es ? ['¡Ya voy, ya voy!', '¡Estoy compilando!', 'Eso va para Recursos Humanos.', '¡Así no se me ocurre nada!', '¡Casi termino, de verdad!', '¡Tecleo lo más rápido que puedo!'] : ["I'm on it, I'm on it!", "It's compiling!", 'HR will hear about this.', "I can't think like this!", 'Almost done. For real this time.', "I'm typing as fast as I can!"]),
  rest:(es ? ['¿Eh? ¿Ya es mi turno?', 'Estoy en mi descanso.', 'Cinco minutos más…', 'Dame una tarea y me pongo.'] : ['Huh? My turn already?', "I'm on my break.", 'Five more minutes…', "Give me a task and I'll start."]),
  codex:(es ? ['Me quedé sin cuota.', 'Estaba releyendo todo el chat…', 'Despiértame cuando haya cuota.'] : ['I ran out of quota.', 'I was re-reading the whole chat…', 'Wake me when the limit resets.']),
  other:(es ? ['Todavía no me han dado tarea.', 'Yo acabo de llegar.', '¿Dónde está el café?'] : ['Nobody gave me a task yet.', 'I just got here.', 'Where is the coffee?']),
  shot:(es ? ['¡Ay!', '¡Eso es acoso laboral!', '¡Tenía cambios sin guardar!', '¡Deshacer! ¡Deshacer!', '¡Voy a renunciar!', '¡Eso no estaba en el contrato!'] : ['Ouch!', 'That is a workplace violation!', 'I had unsaved changes!', 'Undo! Undo!', 'I quit!', 'That was not in the prompt!'])
};

export function createOffice(stage, sound) {
  const scene = new T.Scene(), map = getMap(), timeOfDay = new Date();
  scene.background = new T.Color(0x0b1214);
  scene.fog = new T.Fog(0x16211f, 16, 46);
  const night = timeOfDay.getHours() < 6 || timeOfDay.getHours() >= 19;

  // ---------- Surfaces ----------
  function grain(base, marks) {
    const {ctx, texture} = canvas(512, 512);
    ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      ctx.fillStyle = i % 2 ? '#0000000d' : '#ffffff0d';
      const s = 1 + Math.random() * (i % 9 ? 3 : 40);
      ctx.fillRect(Math.random() * 512, Math.random() * 512, s, s * (.4 + Math.random()));
    }
    marks?.(ctx);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    return texture;
  }
  const wallMap = grain('#a9aaa0', c => {
    for (let i = 0; i < 150; i++) {
      const x = Math.random() * 512, h = 60 + Math.random() * 330, g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#2b301f30'); g.addColorStop(1, '#2b301f00');
      c.fillStyle = g; c.fillRect(x, 0, 2 + Math.random() * 15, h);
    }
    c.fillStyle = '#00000045';
    for (let i = 0; i < 512; i += 256) { c.fillRect(i, 0, 3, 512); c.fillRect(0, i, 512, 3); }
  });
  const floorMap = grain('#3f5054', c => { c.fillStyle = '#00000040'; for (let i = 0; i < 512; i += 128) { c.fillRect(i, 0, 2, 512); c.fillRect(0, i, 512, 2); } });
  const aisleMap = grain('#6a706c', c => {
    for (let x = 6; x < 512; x += 32) for (let y = 4; y < 512; y += 64) { c.fillStyle = '#1d2424'; c.fillRect(x, y, 13, 47); c.fillStyle = '#a8aea455'; c.fillRect(x, y + 46, 13, 2); }
  });
  const paint = (map, rx, ry, extra) => { const t = map.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return new T.MeshStandardMaterial({map:t, roughness:.85, metalness:.05, ...extra}); };
  function plane(material, w, h, x, y, z, rx = 0, ry = 0) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  const mid = (FRONT + END) / 2, long = FRONT - END, right = Math.PI / 2;
  plane(paint(floorMap, 6, 9), HALF * 2, long, 0, 0, mid, -right);
  plane(paint(aisleMap, 2, 14, {metalness:.35, roughness:.55}), 4.2, long, 0, .012, mid, -right);
  for (const s of [-1, 1]) plane(paint(wallMap, 7, 1.1), long, TOP, s * HALF, TOP / 2, mid, 0, -s * right);
  plane(paint(wallMap, 4.5, 1.1), HALF * 2, TOP, 0, TOP / 2, FRONT, 0, Math.PI);
  plane(paint(wallMap, 4.5, 1.1), HALF * 2, TOP, 0, TOP / 2, END);
  plane(paint(wallMap, 6, 9, {color:0x5d6664}), HALF * 2, long, 0, TOP, mid, right);

  // ---------- Furniture, merged into one mesh ----------
  const pieces = [], glow = [];
  function block(list, w, h, d, x, y, z, color, turn = 0, tip = 0) {
    const g = new T.BoxGeometry(w, h, d), c = new T.Color(color), n = g.attributes.position.count, rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(rgb, i * 3);
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, turn, tip)), new T.Vector3(1, 1, 1)));
    list.push(g);
  }
  const wood = 0xb98a58, metal = 0x39444a, amber = 0xffa834;
  for (const s of [-1, 1]) {
    for (const [i, z] of ROWS.entries()) {
      block(pieces, 1.1, .06, 2.3, s * 7.75, .73, z, wood);
      for (const e of [-1, 1]) block(pieces, 1, .7, .06, s * 7.75, .35, z + e * 1.1, metal);
      block(pieces, .5, .55, .42, s * 7.95, .28, z + .82, 0x6e7c7f);
      block(pieces, .22, .025, .62, s * 7.42, .772, z, 0x232a2e);
      for (let k = 0; k < 4; k++) block(pieces, .035, .012, .56, s * (7.35 + k * .045), .79, z, 0xb9c2bf);
      block(pieces, .1, .03, .07, s * 7.42, .772, z + .47, 0xdfe5e0);
      block(pieces, .3, .02, .34, s * 8.08, .77, z, metal);
      block(pieces, .05, .5, .08, s * 8.1, 1, z, metal);
      block(pieces, .05, .74, 1.12, s * 8.12, 1.56, z, 0x161c1f);
      // A mug, papers and a plant on every desk.
      block(pieces, .08, .1, .08, s * 7.5, .81, z - .62, [0xe8743b, 0x3bb9a0, 0xe9e2cf, 0x7a67f5, 0xd9b44a][i]);
      for (let k = 0; k < 3; k++) block(pieces, .21, .008, .3, s * 7.78, .765 + k * .009, z + .8, 0xe8e6da, k * .22);
      block(pieces, .15, .16, .15, s * 8.05, .84, z - .85, 0x8b5a3c);
      for (let k = 0; k < 7; k++) block(pieces, .035, .2 + k % 3 * .05, .07, s * 8.05 + Math.cos(k) * .06, 1, z - .85 + Math.sin(k) * .06, k % 2 ? 0x4e8b3f : 0x6da34c, k, .35 * Math.sin(k * 2));
      for (const e of [-1, 1]) block(pieces, .02, 1, .02, s * 8.25, TOP - .75, z + e * 1.05, 0x111517);
    }
    for (const z of [10.1, 5.9, 1.7, -2.5, -6.7, -10.9]) {
      block(pieces, 3.3, 1.3, .08, s * 7.3, .72, z, 0x496066);
      block(pieces, 3.34, .06, .12, s * 7.3, 1.39, z, amber);
    }
    block(pieces, .16, .16, long, s * 8.7, TOP - .25, mid, 0x8a4f2c);
    block(pieces, .1, .1, long, s * 8.45, TOP - .2, mid, 0x566064);
    block(glow, .05, .05, long, s * 2.15, .03, mid, 0xff9a2b);
  }
  for (const z of [9.5, 4.5, -5.5, -10.5]) for (const x of [-4.6, 0, 4.6]) {
    if (x === 4.6 && z === 4.5) { block(pieces, 1.3, .06, 2.1, x, TOP - .55, z, 0x3d4648, .3, .5); continue; }
    block(glow, 1.25, .04, 2.1, x, TOP - .04, z, night ? 0xcfe0e4 : 0xf2f6ea);
    for (const e of [-1, 1]) block(pieces, .06, .09, 2.2, x + e * .66, TOP - .05, z, 0x2b3437);
  }
  // The broken ceiling: light comes in and vines hang down.
  block(glow, 3.4, .02, 3, 0, TOP - .015, -.5, night ? 0x30445c : 0xcfe6ea, .12);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; block(pieces, .5 + Math.random() * .5, .22, .55, Math.cos(a) * 1.85, TOP - .1, -.5 + Math.sin(a) * 1.65, 0x6d716a, a * 2.3, Math.random() * .5); }
  for (let i = 0; i < 9; i++) block(pieces, .15 + Math.random() * .3, .1 + Math.random() * .15, .2 + Math.random() * .25, 3.1 + Math.random() * 1.1, .07, -1.6 + Math.random() * 2.2, 0x7b7f76, Math.random() * 3);
  for (let i = 0; i < 30; i++) {
    const a = Math.random() * 6.28, x = Math.cos(a) * 1.7, z = -.5 + Math.sin(a) * 1.5, size = .5 + Math.random() * 1.2;
    for (let k = 0; k < size / .09; k++) block(pieces, .09, .05, .05, x + Math.sin(k * 1.9) * .05, TOP - .1 - k * .09, z + Math.cos(k * 1.9) * .05, k % 3 ? 0x5d8a3c : 0x7ba84c, k * 1.3, .6);
  }
  const solidMesh = new T.Mesh(mergeGeometries(pieces), new T.MeshStandardMaterial({vertexColors:true, roughness:.7, metalness:.08}));
  solidMesh.castShadow = solidMesh.receiveShadow = true;
  scene.add(solidMesh, new T.Mesh(mergeGeometries(glow), new T.MeshBasicMaterial({vertexColors:true})));

  // ---------- Light ----------
  scene.add(new T.HemisphereLight(night ? 0xc4d6e6 : 0xe6f2f2, 0x5a5f56, night ? 1.35 : 1.7));
  const shaft = new T.DirectionalLight(night ? 0xa9c8ff : 0xffe2b4, night ? 1.2 : 2.3);
  shaft.position.set(6, 15, 7);
  shaft.target.position.set(0, 0, -1);
  shaft.castShadow = true;
  Object.assign(shaft.shadow.camera, {left:-17, right:17, top:17, bottom:-17, near:1, far:40});
  shaft.shadow.mapSize.set(1536, 1536);
  shaft.shadow.normalBias = .04;
  scene.add(shaft, shaft.target);
  for (const [z, color] of [[6, 0xffd9ae], [-6, 0xffd9ae], [-13, 0xffa95a]]) { const l = new T.PointLight(color, 16, 14, 1.7); l.position.set(0, 3.6, z); scene.add(l); }
  const beam = new T.Mesh(new T.CylinderGeometry(1.3, 2.1, TOP, 24, 1, true), new T.MeshBasicMaterial({color:night ? 0x6d93c7 : 0xfff0cf, transparent:true, opacity:.07, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide}));
  beam.position.set(0, TOP / 2, -.5);
  scene.add(beam);

  // ---------- Doors ----------
  const loader = new T.TextureLoader();
  function shot(picture, w, h, x, y, z, ry, tall) {
    const material = new T.MeshBasicMaterial({color:0x2b3a3d, toneMapped:false});
    if (picture) loader.load(picture, t => {
      t.colorSpace = T.SRGBColorSpace;
      const part = w / h / (t.image.width / t.image.height);
      if (part < 1) { t.repeat.x = part; t.offset.x = (1 - part) / 2; }
      material.map = t; material.color.set(tall ? 0xe4e4e4 : 0xffffff); material.needsUpdate = true;
    }, undefined, () => {});
    return plane(material, w, h, x, y, z, 0, ry);
  }
  function sign(text, w, h, x, y, z, ry, size, color = '#ffb34d') {
    const c = canvas(1024, Math.round(1024 * h / w));
    c.ctx.fillStyle = '#0f181b'; c.ctx.fillRect(0, 0, 1024, c.height);
    c.ctx.fillStyle = color; c.ctx.font = `italic 900 ${size}px ${NARROW}`; c.ctx.textAlign = 'center'; c.ctx.textBaseline = 'middle';
    c.ctx.fillText(text, 512, c.height * .53);
    return plane(new T.MeshBasicMaterial({map:c.texture}), w, h, x, y, z, 0, ry);
  }
  const trim = [];
  for (const d of DOORS) {
    shot(d.picture, 2.7, 2.75, d.x, 1.39, END + .05, 0, true);
    sign(d.name, 2.95, .5, d.x, 3.08, END + .1, 0, d.name.length > 11 ? 104 : 118);
    for (const s of [-1, 1]) block(trim, .14, 2.85, .2, d.x + s * 1.42, 1.42, END + .08, amber);
    block(trim, 2.98, .1, .2, d.x, 2.81, END + .08, amber);
    block(trim, 2.7, .02, .9, d.x, .02, END + .6, 0xffa834);
  }
  scene.add(new T.Mesh(mergeGeometries(trim), new T.MeshBasicMaterial({vertexColors:true})));
  const ticker = canvas(2048, 112);
  plane(new T.MeshBasicMaterial({map:ticker.texture, toneMapped:false}), 13.6, .74, 0, 3.86, END + .07);

  // ---------- Whiteboard ----------
  const board = canvas(1792, 896);
  plane(new T.MeshBasicMaterial({map:board.texture}), 6.6, 3.3, 0, 2.05, FRONT - .05, 0, Math.PI);
  sign((es ? 'LISTO' : 'SHIP IT'), 3.4, 1.53, -6.4, 2.2, FRONT - .05, Math.PI, 250);
  sign((es ? 'SIN SIMULAR' : 'NO MOCKS'), 3.4, 1.53, 6.4, 2.2, FRONT - .05, Math.PI, 220, '#69efe8');

  // ---------- Desks ----------
  // The second row fills up first: it is the one you see when you walk in.
  const desks = [1, 0, 2, 3, 4].map(i => ROWS[i]).flatMap(z => [-1, 1].map(side => {
    const card = canvas(896, 288), screen = canvas(768, 496);
    const sheet = plane(new T.MeshBasicMaterial({map:card.texture}), 2.75, .884, side * 8.22, 2.5, z, 0, -side * right);
    plane(new T.MeshBasicMaterial({map:screen.texture, toneMapped:false}), 1.05, .678, side * 8.09, 1.56, z, 0, -side * right);
    sheet.rotation.set(0, -side * right, 0);
    return {side, z, card, screen, robot:null, person:null, drawn:'', talk:0, key:0};
  }));
  const bubbles = desks.map(() => {
    const c = canvas(640, 176), sprite = new T.Sprite(new T.SpriteMaterial({map:c.texture, transparent:true, toneMapped:false, depthWrite:false, fog:false}));
    sprite.scale.set(1.9, .5225, 1);
    sprite.renderOrder = 5;
    sprite.visible = false;
    scene.add(sprite);
    return {...c, sprite};
  });
  function speak(desk, text) {
    const b = bubbles[desks.indexOf(desk)], {ctx} = b;
    ctx.clearRect(0, 0, 640, 176);
    ctx.fillStyle = '#fffdf4';
    ctx.beginPath(); ctx.roundRect(4, 4, 632, 136, 34); ctx.fill();
    ctx.beginPath(); ctx.moveTo(290, 136); ctx.lineTo(350, 136); ctx.lineTo(312, 174); ctx.fill();
    ctx.fillStyle = '#152022'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 42px ${SANS}`;
    const rows = wrap(ctx, text, 590, 2);
    rows.forEach((r, i) => ctx.fillText(r, 320, 74 + (i - (rows.length - 1) / 2) * 48));
    b.texture.needsUpdate = true;
    desk.talk = 2.8;
    sound.play('babble', desk.person.kind === 'claude' ? 1 : desk.person.kind === 'codex' ? 1.35 : .8);
  }

  const tint = kind => '#' + (looks[kind] || looks.codex).accent.toString(16).padStart(6, '0');
  function drawCard({card, person}) {
    const {ctx, texture} = card;
    ctx.fillStyle = '#101a1e'; ctx.fillRect(0, 0, 896, 288);
    ctx.fillStyle = person ? tint(person.kind) : '#3a474b'; ctx.fillRect(0, 0, 14, 288); ctx.fillRect(0, 278, 896, 10);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = person ? '#fff' : '#6f7d80'; ctx.font = `900 92px ${NARROW}`;
    ctx.fillText(person ? person.name : (es ? 'Mesa libre' : 'Free desk'), 48, 102);
    if (person) {
      ctx.fillStyle = person.working ? '#5cf2a0' : '#7d898c';
      ctx.beginPath(); ctx.arc(832, 66, 19, 0, 7); ctx.fill();
      ctx.font = `600 56px ${SANS}`; ctx.fillStyle = person.working ? '#ffd08a' : '#b9c4c4';
      const task = person.task || person.doing || (es ? 'En descanso' : 'On a break');
      wrap(ctx, task, 800, 2).forEach((r, i) => ctx.fillText(r, 48, 176 + i * 62));
    }
    texture.needsUpdate = true;
  }
  function drawScreen({screen, person}, now, time) {
    const {ctx, texture} = screen, color = person ? tint(person.kind) : '#33454a';
    ctx.fillStyle = '#0a1215'; ctx.fillRect(0, 0, 768, 496);
    if (!person) { texture.needsUpdate = true; return; }
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = color; ctx.fillRect(0, 0, 768, 62);
    ctx.fillStyle = '#0a1215'; ctx.font = `800 32px ${SANS}`;
    ctx.fillText((es ? person.working ? 'TRABAJANDO' : person.time ? 'EN DESCANSO · ' + ago(person.time, now) : 'EN ESPERA' : person.working ? 'WORKING' : person.time ? 'ON A BREAK · ' + ago(person.time, now) : 'WAITING'), 24, 43);
    const done = person.plan.filter(i => i.status === 'completed').length, total = person.plan.length;
    if (person.working) {
      ctx.fillStyle = '#e9f1ee'; ctx.font = `600 34px ${SANS}`;
      ctx.fillText('▸ ' + person.doing + '.'.repeat(1 + Math.floor(time * 2) % 3), 24, 114);
    }
    if (total) {
      ctx.fillStyle = '#23343a'; ctx.fillRect(24, 136, 720, 16);
      ctx.fillStyle = color; ctx.fillRect(24, 136, 720 * done / total, 16);
      const at = Math.max(0, Math.min(total - 7, person.plan.findIndex(i => i.status === 'in_progress') - 3));
      person.plan.slice(at, at + 7).forEach((step, i) => {
        const y = 200 + i * 43, now_ = step.status === 'in_progress' && person.working;
        ctx.fillStyle = step.status === 'completed' ? '#6d8a83' : now_ ? '#ffd08a' : '#9fb0b0';
        ctx.font = `${now_ ? 700 : 500} 29px ${SANS}`;
        ctx.fillText((step.status === 'completed' ? '✓ ' : now_ ? '▸ ' : '·  ') + wrap(ctx, step.text, 670, 1)[0], 24, y);
      });
    } else {
      ctx.fillStyle = '#8fa1a2'; ctx.font = `600 38px ${SANS}`;
      wrap(ctx, (es ? person.task ? 'Última tarea: ' + person.task : person.working ? 'Sin lista de pasos' : 'Sin tarea asignada' : person.task ? 'Last task: ' + person.task : person.working ? 'No step list' : 'No task assigned'), 700, 3).forEach((r, i) => ctx.fillText(r, 24, 232 + i * 50));
      if (!person.working) { ctx.fillStyle = color; ctx.font = `900 74px ${NARROW}`; ctx.fillText('z'.repeat(1 + Math.floor(time) % 3), 640, 440); }
    }
    texture.needsUpdate = true;
  }
  function drawBoards(data) {
    const {ctx, texture} = board;
    ctx.fillStyle = '#12201f'; ctx.fillRect(0, 0, 1792, 896);
    ctx.strokeStyle = '#ffb34d'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 1784, 888);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    const title = (text, x) => { ctx.fillStyle = '#ffb34d'; ctx.font = `italic 900 62px ${NARROW}`; ctx.fillText(text, x, 92); };
    title((es ? 'SIGUIENTE PASO' : 'UP NEXT'), 56); title((es ? 'ÚLTIMOS AVANCES' : 'LATEST COMMITS'), 948);
    let y = 158;
    data.next.slice(0, 4).forEach((text, i) => {
      ctx.font = `600 35px ${SANS}`; ctx.fillStyle = i ? '#cfdad6' : '#fff';
      for (const [k, r] of wrap(ctx, text, 760, 3).entries()) { ctx.fillText((k ? '' : i + 1 + '. ') + r, k ? 100 : 56, y); y += 45; }
      y += 22;
    });
    y = 158;
    data.commits.slice(0, 6).forEach(c => {
      ctx.font = `600 33px ${SANS}`; ctx.fillStyle = '#e6eeeb';
      for (const r of wrap(ctx, c.text, 790, 2)) { ctx.fillText(r, 948, y); y += 41; }
      ctx.font = `500 27px ${SANS}`; ctx.fillStyle = '#8fb5a8';
      ctx.fillText([ago(c.time, data.now), c.who].filter(Boolean).join(' · '), 948, y - 3); y += 47;
    });
    texture.needsUpdate = true;
    const t = ticker.ctx;
    t.fillStyle = '#0c1416'; t.fillRect(0, 0, 2048, 112);
    t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillStyle = '#69efe8'; t.font = `700 50px ${SANS}`;
    t.fillText(wrap(t, (es ? `${data.total} cambios  ·  ${data.people.filter(p => p.working).length} de ${data.people.length} agentes trabajando` : `${data.total} commits  ·  ${data.people.filter(p => p.working).length} of ${data.people.length} agents working`), 1980, 1)[0], 1024, 58);
    ticker.texture.needsUpdate = true;
  }

  // ---------- Data ----------
  let data = {now:Date.now(), current:'', next:[], commits:[], people:[], total:0}, marks = '';
  function update(fresh) {
    data = fresh;
    const here = new Set(data.people.map(p => p.id));
    for (const d of desks) if (d.person && !here.has(d.person.id)) { scene.remove(d.robot.root); d.robot = d.person = null; drawCard(d); d.drawn = ''; drawScreen(d, data.now, 0); }
    for (const person of data.people) {
      let desk = desks.find(d => d.person?.id === person.id) || desks.find(d => !d.person);
      if (!desk) break;
      if (!desk.person) {
        desk.robot = createRobot(person.kind);
        desk.robot.root.position.set(desk.side * 6.72, 0, desk.z);
        desk.robot.root.rotation.y = -desk.side * right;
        scene.add(desk.robot.root);
      }
      desk.person = person;
      const mark = [person.name, person.task, person.doing, person.working].join('|');
      if (mark !== desk.drawn) { desk.drawn = mark; drawCard(desk); }
      drawScreen(desk, data.now, 0);
    }
    const next = JSON.stringify([data.next, data.commits, data.current, Math.floor(data.now / 6e4)]);
    if (next !== marks) { marks = next; drawBoards(data); }
  }
  desks.forEach(d => { drawCard(d); drawScreen(d, 0, 0); });
  drawBoards(data);

  // ---------- Play ----------
  let swing = 0, turn = 0, complaints = 0, note = '', noteLeft = 0, flashHit = 0;
  const gunRoot = stage.camera.getObjectByName('First-person hand'), eye = new T.Vector3(), ray = new T.Ray(), hitAt = new T.Vector3(), sphere = new T.Sphere();
  function complain() {
    complaints++;
    if (complaints % 3 === 0) { note = (es ? `Recursos Humanos: queja n.º ${complaints} archivada` : `HR: complaint #${complaints} has been filed (and ignored)`); noteLeft = 2.6; }
  }
  function closest(me, yaw) {
    let best = null, reach = 2.3;
    for (const d of desks) if (d.robot && !d.robot.down) {
      const x = d.side * 6.72 - me.pos[0], z = d.z - me.pos[2], far = Math.hypot(x, z);
      if (far < reach && (-Math.sin(yaw) * x - Math.cos(yaw) * z) / far > .55) { best = d; reach = far; }
    }
    return best;
  }

  return {
    map, scene, update,
    get data() { return data; },
    get complaints() { return complaints; },
    reach:closest,
    shove(me, yaw) {
      if (swing > 0) return;
      swing = .34;
      const desk = closest(me, yaw);
      if (!desk) return sound.play('whoosh');
      const {robot, person} = desk, step = person.plan.findIndex(i => i.status === 'in_progress') + 1;
      robot.shove(null, Math.atan2(-(me.pos[0] - desk.side * 6.72), -(me.pos[2] - desk.z)));
      sound.play('slap');
      const lines = person.working ? [...SAY.busy, ...(step ? (es ? [`¡Voy en el paso ${step} de ${person.plan.length}!`, `¡Voy en el paso ${step} de ${person.plan.length}!`] : [`I'm on step ${step} of ${person.plan.length}!`, `Step ${step} of ${person.plan.length}, boss!`]) : [])] : [...SAY.rest, ...(SAY[person.kind] || SAY.other), ...(SAY[person.kind] || SAY.other)];
      speak(desk, pick(lines));
      complain();
    },
    door(me) { return me.pos[2] < END + 1.25 ? DOORS.find(d => Math.abs(d.x - me.pos[0]) < 1.3)?.mode : undefined; },
    ahead(me) { return me.pos[2] < END + 4.5 ? DOORS.find(d => Math.abs(d.x - me.pos[0]) < 1.6)?.name : undefined; },
    // Foam darts: shortens the trail where it hits and knocks the robot off its chair.
    strike(events, id) {
      for (const e of events) if (e.type === 'shot' && e.id === id) {
        const from = new T.Vector3(...e.from), to = new T.Vector3(...e.to);
        let far = from.distanceTo(to), hit = null;
        ray.set(from, to.sub(from).normalize());
        for (const d of desks) if (d.robot && !d.robot.down) for (const [center, radius] of d.robot.targets())
          if (ray.intersectSphere(sphere.set(center, radius), hitAt) && from.distanceTo(hitAt) < far) { far = from.distanceTo(hitAt); hit = d; e.to = hitAt.toArray(); }
        if (!hit) continue;
        hit.robot.blast(ray.direction, e.arc ? 1.7 : 1);
        flashHit = .14; e.hit = true;
        speak(hit, pick(SAY.shot));
        complain();
      }
    },
    show(state, me, yaw, pitch, dt, ads, events) {
      const time = performance.now() / 1000;
      noteLeft = Math.max(0, noteLeft - dt); flashHit = Math.max(0, flashHit - dt);
      me.note = noteLeft ? note : ''; me.hit = flashHit;
      eye.set(me.pos[0], me.pos[1] + me.eye, me.pos[2]);
      desks.forEach((d, i) => {
        const b = bubbles[i];
        d.talk = Math.max(0, d.talk - dt);
        b.sprite.visible = !!d.robot && d.talk > 0;
        if (!d.robot) return;
        const event = d.robot.update(dt, time, d.person.working), far = eye.distanceTo(d.robot.root.position);
        if (event === 'land') sound.play('crash', 1 / (1 + far * .15));
        if (b.sprite.visible) { b.sprite.position.copy(d.robot.mouth()); b.sprite.position.y = Math.max(1.75, b.sprite.position.y); b.sprite.position.x = d.side * Math.min(7, Math.abs(b.sprite.position.x) - .3); const size = 1.9 * Math.min(1.25, .42 + far * .15); b.sprite.scale.set(size, size * .275, 1); }
        if (d.person.working && d.robot.typing && dt && (d.key -= dt) < 0) { d.key = .07 + Math.random() * .16; if (far < 9) sound.play('key', 1 / (1 + far * far * .12)); }
      });
      // Monitors repaint in turns: one per frame is enough.
      const d = desks[turn = (turn + 1) % desks.length];
      if (d.person && dt) drawScreen(d, data.now, time);
      swing = Math.max(0, swing - dt);
      const s = Math.sin(Math.PI * Math.min(1, swing / .34));
      gunRoot.rotation.set(-.25 * s, .95 * s, .55 * s);
      gunRoot.position.set(-.1 * s, .03 * s, -.12 * s);
      stage.frame(scene, state, me, yaw, pitch, dt, ads, events);
    },
    leave() { gunRoot.rotation.set(0, 0, 0); gunRoot.position.set(0, 0, 0); }
  };
}
