// Un robot de oficina: teclea, duerme, gira si lo empujan y sale volando si le disparan.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const looks = {
  claude:{shell:0xefe4d6, accent:0xdf7448, eyes:'#ffc09a', tag:'CLAUDE'},
  codex:{shell:0xdde7e8, accent:0x26bd93, eyes:'#8dffdc', tag:'CODEX'},
  antigravity:{shell:0xdedcf0, accent:0x7a67f5, eyes:'#c3b8ff', tag:'ANTIGRAVITY'}
};
const SEAT = .5, GRAPHITE = 0x272e33;
const box = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 3, r);
const spring = (s, dt, k, c) => { s.v += (-k * s.x - c * s.v) * dt; s.x += s.v * dt; };
const near = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

export function createRobot(kind) {
  const look = looks[kind] || looks.codex, root = new T.Group(), chair = new T.Group(), body = new T.Group();
  const shell = new T.MeshStandardMaterial({color:look.shell, roughness:.42, metalness:.06});
  const accent = new T.MeshStandardMaterial({color:look.accent, roughness:.5, metalness:.1});
  const dark = new T.MeshStandardMaterial({color:GRAPHITE, roughness:.7, metalness:.25});
  const put = (parent, geometry, material, x, y, z, rx = 0) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  root.add(chair, body);

  // Silla con ruedas.
  put(chair, box(.5, .08, .48), dark, 0, SEAT - .06, 0);
  put(chair, box(.46, .5, .07), dark, 0, SEAT + .27, .27, .08);
  put(chair, new T.CylinderGeometry(.03, .03, .36, 8), dark, 0, .26, 0);
  for (let i = 0; i < 5; i++) {
    const leg = put(chair, box(.05, .04, .3, .015), dark, Math.sin(i * 1.257) * .15, .07, Math.cos(i * 1.257) * .15);
    leg.rotation.y = i * 1.257;
  }

  // Cuerpo: el origen queda en la cadera.
  body.position.y = SEAT;
  const torso = new T.Group(), head = new T.Group(), arms = [], legs = [];
  body.add(torso);
  put(torso, box(.34, .16, .26), dark, 0, .06, 0);
  put(torso, box(.46, .42, .32, .09), shell, 0, .31, 0);
  put(torso, box(.475, .07, .335, .03), accent, 0, .2, 0);
  put(torso, box(.16, .1, .03, .02), accent, 0, .37, -.165);
  const plate = document.createElement('canvas');
  plate.width = 256; plate.height = 96;
  const ink = plate.getContext('2d');
  ink.fillStyle = '#' + look.accent.toString(16).padStart(6, '0');
  ink.fillRect(0, 0, 256, 96);
  ink.fillStyle = '#fff';
  ink.font = `900 ${look.tag.length > 7 ? 34 : 56}px "Arial Narrow",Arial,sans-serif`;
  ink.textAlign = 'center'; ink.textBaseline = 'middle';
  ink.fillText(look.tag, 128, 51);
  const badge = new T.CanvasTexture(plate);
  badge.colorSpace = T.SRGBColorSpace;
  const back = put(torso, new T.PlaneGeometry(.34, .13), new T.MeshStandardMaterial({map:badge, roughness:.6}), 0, .385, .163);
  back.rotation.y = Math.PI;
  back.rotation.set(0, 0, 0);
  put(torso, new T.CylinderGeometry(.06, .07, .08, 12), dark, 0, .55, 0);
  torso.add(head);
  head.position.y = .58;
  put(head, box(.48, .37, .38, .1), shell, 0, .2, 0);
  put(head, box(.49, .07, .39, .03), accent, 0, .33, 0);
  put(head, box(.4, .26, .04, .05), new T.MeshStandardMaterial({color:0x0c1417, roughness:.25}), 0, .185, -.185);
  for (const side of [-1, 1]) put(head, new T.CylinderGeometry(.075, .075, .06, 16), accent, side * .255, .2, 0).rotation.z = Math.PI / 2;
  put(head, new T.CylinderGeometry(.008, .008, .16, 6), dark, .13, .45, .05);
  const bulb = put(head, new T.SphereGeometry(.028, 10, 8), new T.MeshBasicMaterial({color:look.accent}), .13, .54, .05);

  const paper = document.createElement('canvas');
  paper.width = 160; paper.height = 100;
  const pen = paper.getContext('2d'), screen = new T.CanvasTexture(paper);
  screen.colorSpace = T.SRGBColorSpace;
  put(head, new T.PlaneGeometry(.36, .225), new T.MeshBasicMaterial({map:screen, transparent:true, toneMapped:false}), 0, .185, -.207).rotation.y = Math.PI;
  let shown = '';
  function face(mood) {
    if (mood === shown) return;
    shown = mood;
    pen.clearRect(0, 0, 160, 100);
    pen.strokeStyle = pen.fillStyle = mood === 'angry' ? '#ff6a4d' : look.eyes;
    pen.lineWidth = 11; pen.lineCap = 'round';
    for (const x of [48, 112]) {
      const s = x < 80 ? 1 : -1;
      pen.beginPath();
      if (mood === 'sleep') { pen.moveTo(x - 16, 52); pen.quadraticCurveTo(x, 64, x + 16, 52); }
      else if (mood === 'blink') { pen.moveTo(x - 12, 50); pen.lineTo(x + 12, 50); }
      else if (mood === 'dizzy') { pen.moveTo(x - 13, 37); pen.lineTo(x + 13, 63); pen.moveTo(x + 13, 37); pen.lineTo(x - 13, 63); }
      else if (mood === 'angry') { pen.moveTo(x - 16 * s, 36); pen.lineTo(x + 14 * s, 50); pen.moveTo(x, 60); pen.lineTo(x, 61); }
      else { pen.moveTo(x, 40); pen.lineTo(x, 60); }
      pen.stroke();
    }
    screen.needsUpdate = true;
  }

  for (const side of [-1, 1]) {
    const shoulder = new T.Group(), elbow = new T.Group();
    shoulder.position.set(side * .275, .45, 0);
    put(shoulder, new T.SphereGeometry(.075, 14, 10), accent, 0, 0, 0);
    put(shoulder, box(.09, .27, .1, .04), shell, 0, -.14, 0);
    elbow.position.y = -.27;
    put(elbow, box(.085, .24, .09, .035), dark, 0, -.11, 0);
    put(elbow, box(.11, .1, .12, .04), shell, 0, -.25, 0);
    shoulder.add(elbow);
    torso.add(shoulder);
    arms.push({side, shoulder, elbow});
    const thigh = new T.Group(), knee = new T.Group();
    thigh.position.set(side * .12, .02, -.04);
    put(thigh, box(.14, .36, .15, .05), shell, 0, -.17, 0);
    knee.position.y = -.35;
    put(knee, box(.11, .34, .12, .04), dark, 0, -.16, 0);
    put(knee, box(.15, .09, .25, .035), accent, 0, -.35, -.05);
    thigh.add(knee);
    body.add(thigh);
    legs.push({side, thigh, knee});
  }

  // ---------- Movimiento ----------
  const seed = Math.random() * 9, nod = {x:0, v:0}, tilt = {x:0, v:0}, spin = new T.Vector3(), speed = new T.Vector3();
  const home = new T.Vector3(0, SEAT, 0), upright = new T.Quaternion(), from = new T.Vector3(), turned = new T.Quaternion(), step = new T.Quaternion();
  let state = 'seat', clock = 0, yaw = 0, wanted = 0, rush = 0, mad = 0, awake = 0, flop = 0, hits = 0, bounced = false;
  const point = new T.Vector3();

  return {
    root, kind,
    get down() { return state !== 'seat'; },
    get typing() { return state === 'seat' && !mad && !wanted; },
    // Puntos donde se le puede dar: cabeza y pecho, en el mundo.
    targets() { return [[head.localToWorld(point.clone().set(0, .19, 0)), .3], [torso.localToWorld(point.clone().set(0, .28, 0)), .33]]; },
    mouth() { return head.localToWorld(new T.Vector3(0, .62, 0)); },
    // Empujón: gira la silla hacia quien lo dio y luego teclea más rápido.
    shove(away, worldYaw) {
      if (state !== 'seat') return;
      nod.v += 9; tilt.v += (Math.random() < .5 ? -1 : 1) * 8;
      wanted = Math.atan2(Math.sin(worldYaw - root.rotation.y), Math.cos(worldYaw - root.rotation.y));
      mad = 2.4; rush = 9; awake = 9; hits++;
    },
    // Disparo: se cae de la silla en la dirección del tiro.
    blast(direction, power = 1) {
      const local = direction.clone().applyAxisAngle(new T.Vector3(0, 1, 0), -root.rotation.y);
      if (state === 'seat') body.position.copy(home);
      state = 'fall'; clock = 0; bounced = false; flop = 1;
      speed.set(local.x * 3.4 * power, 3.3 + power, local.z * 3.4 * power);
      spin.set(local.z * 7, (Math.random() - .5) * 7, -local.x * 7);
      hits++;
    },
    // Devuelve 'land' en el momento del golpe contra el suelo.
    update(dt, time, working) {
      let event = '';
      clock += dt; rush = Math.max(0, rush - dt); awake = Math.max(0, awake - dt);
      if (mad && (mad = Math.max(0, mad - dt)) === 0) wanted = 0;
      spring(nod, dt, 130, 9); spring(tilt, dt, 110, 8);
      yaw = near(yaw, wanted, 9, dt);
      chair.rotation.y = yaw;
      const busy = working && !mad, asleep = !working && !awake && !mad, t = time + seed;
      if (state === 'fall') {
        speed.y -= 15 * dt;
        body.position.addScaledVector(speed, dt);
        step.setFromEuler(new T.Euler(spin.x * dt, spin.y * dt, spin.z * dt));
        body.quaternion.premultiply(step);
        // La mesa queda delante (-Z): se cae encima, y rebota en el monitor y en los paneles.
        const p = body.position, over = p.z < -.4, ground = over && p.y > .7 ? .95 : .22;
        if (over && ground < .5) { p.z = -.4; speed.z = Math.abs(speed.z) * .3; }
        if (p.z < -1.05) { p.z = -1.05; speed.z = Math.abs(speed.z) * .35; }
        if (Math.abs(p.x) > 1.75) { p.x = Math.sign(p.x) * 1.75; speed.x *= -.35; }
        if (p.y < ground) {
          p.y = ground;
          if (!bounced) { bounced = true; event = 'land'; }
          speed.set(speed.x * .55, Math.abs(speed.y) > 1.2 ? -speed.y * .32 : 0, speed.z * .55);
          spin.multiplyScalar(.45);
        }
        flop = near(flop, bounced ? .15 : 1, 4, dt);
        if (clock > 2.9) { state = 'rise'; clock = 0; from.copy(body.position); turned.copy(body.quaternion); }
      } else if (state === 'rise') {
        const k = Math.min(1, clock / .75), ease = k * k * (3 - 2 * k);
        body.position.lerpVectors(from, home, ease);
        body.position.y += Math.sin(Math.PI * k) * .5;
        body.quaternion.slerpQuaternions(turned, upright, ease);
        flop = 0;
        if (k === 1) { state = 'seat'; mad = 1.6; rush = 10; awake = 9; event = 'back'; }
      } else {
        body.position.set(0, SEAT + (rush && busy ? Math.sin(t * 60) * .006 : 0), 0);
        body.rotation.set(0, yaw, 0);
      }
      const rate = rush ? 34 : 15, limp = state === 'fall' ? flop : 0;
      torso.rotation.set(state !== 'seat' ? 0 : asleep ? -.3 + Math.sin(t * 1.3) * .02 : busy ? -.1 : .03, 0, tilt.x * .35);
      head.rotation.set(-nod.x * .6 + (asleep ? -.55 + Math.sin(t * 1.3) * .03 : busy ? -.06 + Math.sin(t * .9) * .05 : 0) + limp * Math.sin(t * 21) * .5,
        busy ? Math.sin(t * .53) * .16 : 0, tilt.x + limp * Math.sin(t * 17) * .4);
      for (const {side, shoulder, elbow} of arms) {
        const tap = busy && state === 'seat' ? Math.sin(t * rate + side * 1.6) : 0;
        shoulder.rotation.x = near(shoulder.rotation.x, limp ? Math.sin(t * 19 + side) * 2.2 : state !== 'seat' ? 1.1 : asleep ? .55 : busy ? .82 : .25, 14, dt);
        shoulder.rotation.z = near(shoulder.rotation.z, side * (limp ? 1.1 + Math.sin(t * 13) * .6 : mad ? .55 : .1), 14, dt);
        elbow.rotation.x = near(elbow.rotation.x, limp ? .6 : asleep ? .9 : busy ? .78 : mad ? 1.7 : .7, 14, dt) + tap * (rush ? .09 : .05);
      }
      for (const {side, thigh, knee} of legs) {
        thigh.rotation.x = near(thigh.rotation.x, limp ? .5 + Math.sin(t * 16 + side * 2) * 1.1 : 1.45, 12, dt);
        knee.rotation.x = near(knee.rotation.x, limp ? -.8 + Math.sin(t * 14 + side) * .7 : -1.4, 12, dt);
      }
      face(state !== 'seat' ? 'dizzy' : mad ? 'angry' : asleep ? 'sleep' : Math.sin(t * 1.7) > .985 ? 'blink' : 'open');
      bulb.visible = working ? Math.sin(t * 7) > -.3 : awake > 0;
      return event;
    }
  };
}
