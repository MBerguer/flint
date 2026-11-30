// scripts/generate-all-cars-glb.mjs - Builds & exports all 5 hero-grade multi-part binary .glb vehicle models

import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mkdirSync, writeFileSync } from 'node:fs';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        this.onloadend?.();
      });
    }
  };
}

function makeMats() {
  return {
    paint: new THREE.MeshStandardMaterial({ color: 0xe11d28, roughness: 0.2, metalness: 0.44, name: 'BodyPaint' }),
    tire: new THREE.MeshStandardMaterial({ color: 0x131519, roughness: 0.94, metalness: 0.02, name: 'TireRubber' }),
    tread: new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.88, metalness: 0.04, name: 'TireTread' }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xedf2f7, roughness: 0.1, metalness: 0.98, name: 'Chrome' }),
    gunmetal: new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.34, metalness: 0.86, name: 'Gunmetal' }),
    carbon: new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.42, metalness: 0.35, name: 'Carbon' }),
    spring: new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32, metalness: 0.55, name: 'SpringRed' }),
    glass: new THREE.MeshStandardMaterial({ color: 0x091326, roughness: 0.06, metalness: 0.55, name: 'Glass' }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfff0b8, emissiveIntensity: 2.2, roughness: 0.15, name: 'Headlamp' }),
    tail: new THREE.MeshStandardMaterial({ color: 0x660000, emissive: 0xff1e1e, emissiveIntensity: 1.8, roughness: 0.2, name: 'Taillamp' }),
    cyan: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x00d8ff, emissiveIntensity: 2.6, roughness: 0.14, name: 'CyanGlow' }),
    helmet: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.1, name: 'Helmet' }),
  };
}

function extrude(pts, depth, mat, name) {
  const shape = new THREE.Shape();
  pts.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 4 });
  geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat);
  if (name) m.name = name;
  return m;
}

function addMonsterWheels(root, m, wheelR, wheelW, trackHalf, axleX) {
  const wheelNames = [['wheel_fl', 'wheel_fr'], ['wheel_rl', 'wheel_rr']];
  const coilPts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, ang = t * Math.PI * 8;
    coilPts.push(new THREE.Vector3(Math.cos(ang) * 0.11, t * 0.52 - 0.26, Math.sin(ang) * 0.11));
  }
  const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 28, 0.025, 6, false);

  for (let ai = 0; ai < 2; ai++) {
    const x = axleX[ai];
    const axle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, trackHalf * 1.9), m.carbon);
    axle.position.set(x, wheelR, 0);
    root.add(axle);

    for (let si = 0; si < 2; si++) {
      const side = si === 0 ? -1 : 1;
      const spring = new THREE.Mesh(coilGeo, m.spring);
      spring.position.set(x, wheelR + 0.34, side * 0.64);
      spring.rotation.x = side * 0.2;
      root.add(spring);

      const w = new THREE.Group();
      w.name = wheelNames[ai][si];
      w.position.set(x, wheelR, side * trackHalf);
      w.rotation.order = 'YXZ';
      w.rotation.y = Math.PI / 2;

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 24), m.tire);
      tire.rotation.z = Math.PI / 2;
      w.add(tire);
      const lugGeo = new THREE.BoxGeometry(wheelW * 0.94, 0.11, 0.18);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, m.tread);
        lug.position.set(0, Math.cos(a) * wheelR, Math.sin(a) * wheelR);
        lug.rotation.x = -a;
        w.add(lug);
      }
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, wheelW + 0.04, 20), m.chrome);
      rim.rotation.z = Math.PI / 2;
      w.add(rim);
      const spokeGeo = new THREE.BoxGeometry(wheelW + 0.08, wheelR * 0.92, 0.09);
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(spokeGeo, m.chrome);
        sp.rotation.x = (s / 3) * Math.PI;
        w.add(sp);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, wheelW + 0.11, 12), m.spring);
      hub.rotation.z = Math.PI / 2;
      w.add(hub);
      root.add(w);
    }
  }
}

function buildMarauder() {
  const m = makeMats();
  const root = new THREE.Group();
  root.name = 'Marauder_Root';
  const body = new THREE.Group();
  body.name = 'bodyGroup';
  body.position.y = 0.82;
  root.add(body);

  // Sculpted pickup lower tub + flared wheel arches + closed muscle cab
  body.add(extrude([[-1.82, 0.04], [1.7, 0.04], [1.94, 0.28], [1.82, 0.68], [-1.74, 0.7], [-1.88, 0.34]], 1.74, m.paint, 'body_paint_tub'));
  body.add(extrude([[-0.88, 0.64], [0.74, 0.64], [0.34, 1.32], [-0.72, 1.32], [-0.96, 0.92]], 1.48, m.paint, 'body_paint_cab'));

  // Tinted windscreen & side windows
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 1.4), m.glass);
  wind.position.set(0.54, 0.98, 0); wind.rotation.z = 0.62; body.add(wind);
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.42, 1.68), m.glass);
  sideWin.position.set(-0.22, 1.0, 0); body.add(sideWin);

  // Exposed chrome V8 supercharger blower with red intake butterflies
  const blower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.52), m.chrome);
  blower.position.set(1.12, 0.84, 0); body.add(blower);
  const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.46), m.spring);
  intake.position.set(1.42, 0.86, 0); body.add(intake);

  // Chrome rollbar & twin side exhaust pipes
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.48, 10), m.chrome);
  roll.rotation.x = Math.PI / 2; roll.position.set(-1.14, 1.32, 0); body.add(roll);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 8), m.chrome);
    leg.position.set(-1.14, 0.96, side * 0.68); body.add(leg);
    const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 2.2, 10), m.chrome);
    sidePipe.rotation.z = Math.PI / 2; sidePipe.position.set(-0.2, 0.14, side * 1.02); body.add(sidePipe);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.34), m.lamp);
    lamp.position.set(1.92, 0.44, side * 0.62); body.add(lamp);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.36), m.tail);
    tail.position.set(-1.92, 0.46, side * 0.62); body.add(tail);
  }
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 1.1), m.gunmetal);
  grille.position.set(1.9, 0.38, 0); body.add(grille);
  for (const x of [2.02, -1.96]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 2.04), m.chrome);
    b.position.set(x, 0.18, 0); body.add(b);
  }
  addMonsterWheels(root, m, 0.66, 0.68, 1.12, [1.02, -0.98]);
  return root;
}

function buildAirBlade() {
  const m = makeMats();
  const root = new THREE.Group();
  root.name = 'AirBlade_Root';
  const body = new THREE.Group();
  body.name = 'bodyGroup';
  root.add(body);

  // Low aerodynamic wedge supercar chassis
  body.add(extrude([[-1.92, 0.16], [1.85, 0.12], [2.04, 0.32], [1.12, 0.58], [-0.95, 0.68], [-1.9, 0.54]], 1.76, m.paint, 'body_paint_wedge'));
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.08, 1.98), m.carbon);
  splitter.position.set(0.04, 0.14, 0); body.add(splitter);

  // Fighter-jet tinted bubble canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 14), m.glass);
  canopy.scale.set(1.78, 0.56, 0.84); canopy.position.set(-0.08, 0.68, 0); body.add(canopy);

  // Sculpted high-downforce wing + side intakes + Rogue missile pods + cyan afterburners
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 1.88), m.carbon);
  wing.position.set(-1.66, 1.12, 0); wing.rotation.z = -0.14; body.add(wing);
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.58, 0.09), m.paint);
    fin.name = 'body_paint_fin';
    fin.position.set(-1.42, 0.88, side * 0.86); fin.rotation.z = 0.2; body.add(fin);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 0.26), m.carbon);
    intake.position.set(-0.22, 0.44, side * 0.98); body.add(intake);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.78, 10), m.chrome);
    pod.rotation.z = Math.PI / 2; pod.position.set(1.45, 0.44, side * 0.78); body.add(pod);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 8), m.tail);
    tip.rotation.z = -Math.PI / 2; tip.position.set(1.9, 0.44, side * 0.78); body.add(tip);
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.28, 12), m.cyan);
    burner.rotation.z = Math.PI / 2; burner.position.set(-1.98, 0.34, side * 0.44); body.add(burner);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.34), m.lamp);
    lamp.position.set(1.96, 0.32, side * 0.56); body.add(lamp);
  }

  // Low-profile 5-spoke sport wheels
  const wheelNames = [['wheel_fl', 'wheel_fr'], ['wheel_rl', 'wheel_rr']];
  const ax = [1.18, -1.16];
  for (let ai = 0; ai < 2; ai++) {
    for (let si = 0; si < 2; si++) {
      const side = si === 0 ? -1 : 1;
      const w = new THREE.Group();
      w.name = wheelNames[ai][si];
      w.position.set(ax[ai], 0.38, side * 0.98);
      w.rotation.order = 'YXZ'; w.rotation.y = Math.PI / 2;
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.38, 22), m.tire);
      tire.rotation.z = Math.PI / 2; w.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.41, 18), m.chrome);
      rim.rotation.z = Math.PI / 2; w.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.44, 10), m.spring);
      hub.rotation.z = Math.PI / 2; w.add(hub);
      root.add(w);
    }
  }
  return root;
}

function buildBattleTrak() {
  const m = makeMats();
  const root = new THREE.Group();
  root.name = 'BattleTrak_Root';
  const body = new THREE.Group();
  body.name = 'bodyGroup';
  root.add(body);

  // Sloped armored assault tank hull + reactive armor side skirts + commander turret with hatch
  body.add(extrude([[-1.82, 0.34], [1.72, 0.34], [1.98, 0.62], [1.35, 0.98], [-1.62, 1.02], [-1.88, 0.68]], 1.62, m.paint, 'body_paint_hull'));
  body.add(extrude([[-0.98, 0.98], [0.76, 0.98], [0.54, 1.5], [-0.82, 1.5]], 1.24, m.paint, 'body_paint_turret'));

  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.14, 12), m.gunmetal);
  hatch.position.set(-0.22, 1.56, 0); body.add(hatch);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.92), m.cyan);
  slit.position.set(0.68, 1.26, 0); body.add(slit);

  // Twin heavy front assault cannons + reactive armor blocks
  for (const side of [-1, 1]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.15, 10), m.chrome);
    barrel.rotation.z = Math.PI / 2; barrel.position.set(1.22, 1.22, side * 0.48); body.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 10), m.gunmetal);
    muzzle.rotation.z = Math.PI / 2; muzzle.position.set(1.8, 1.22, side * 0.48); body.add(muzzle);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), m.lamp);
    lamp.position.set(1.88, 0.66, side * 0.54); body.add(lamp);

    // Real multi-link armored tank tracks + 5 road-wheel rollers + drive sprocket per side!
    const belt = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.68, 0.48), m.tire);
    belt.position.set(0, 0.36, side * 1.04); root.add(belt);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.24, 0.56), m.gunmetal);
    skirt.position.set(0, 0.72, side * 1.04); body.add(skirt);
    for (let k = -4; k <= 4; k++) {
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.52), m.tread);
      cleat.position.set(k * 0.38, 0.36, side * 1.04); root.add(cleat);
    }
    const rollerXs = [-1.32, -0.66, 0, 0.66, 1.32];
    rollerXs.forEach((rx, idx) => {
      const rw = new THREE.Group();
      rw.name = idx === 0 || idx === 4 ? `wheel_${idx === 4 ? 'f' : 'r'}${side < 0 ? 'l' : 'r'}` : `roller_${idx}`;
      rw.position.set(rx, 0.34, side * 1.06);
      rw.rotation.order = 'YXZ'; rw.rotation.y = Math.PI / 2;
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.54, 14), m.gunmetal);
      wheel.rotation.z = Math.PI / 2; rw.add(wheel);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.58, 10), m.chrome);
      cap.rotation.z = Math.PI / 2; rw.add(cap);
      root.add(rw);
    });
  }
  return root;
}

function buildHavac() {
  const m = makeMats();
  const root = new THREE.Group();
  root.name = 'Havac_Root';
  const body = new THREE.Group();
  body.name = 'bodyGroup';
  body.position.y = 0.28;
  root.add(body);

  // Sculpted futuristic saucer/hovercraft hull (LatheGeometry + aerodynamic fins)
  const hullPts = [
    new THREE.Vector2(0.01, 0.02), new THREE.Vector2(1.48, 0.04), new THREE.Vector2(1.84, 0.22),
    new THREE.Vector2(1.74, 0.46), new THREE.Vector2(1.18, 0.62), new THREE.Vector2(0.01, 0.64),
  ];
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(hullPts, 28), m.paint);
  saucer.name = 'body_paint_saucer';
  saucer.scale.set(1.14, 1.0, 0.98);
  body.add(saucer);

  // Glowing cyan antigrav thruster ring underneath (casts strong visual glow against road!)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.14, 10, 28), m.cyan);
  ring.rotation.x = Math.PI / 2; ring.scale.set(1.12, 0.96, 1); ring.position.y = 0.06; body.add(ring);
  const coreGlow = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.08, 22), m.cyan);
  coreGlow.position.y = 0.02; body.add(coreGlow);

  // Tinted glass bubble cockpit dome + metallic rim
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.92, 22, 16), m.glass);
  dome.scale.set(1.16, 0.64, 0.94); dome.position.set(0.06, 0.64, 0); body.add(dome);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.06, 8, 24), m.chrome);
  trim.rotation.x = Math.PI / 2; trim.scale.set(1.14, 0.92, 1); trim.position.set(0.06, 0.62, 0); body.add(trim);

  // Side stabilizer pods, twin Sundog Beam emitters & rear thrust vents
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.55, 14), m.gunmetal);
    pod.rotation.z = Math.PI / 2; pod.position.set(-0.35, 0.48, side * 1.38); body.add(pod);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.55), m.paint);
    fin.name = 'body_paint_wing';
    fin.position.set(-0.92, 0.44, side * 1.52); body.add(fin);
    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.62, 10), m.chrome);
    emitter.rotation.z = Math.PI / 2; emitter.position.set(1.62, 0.34, side * 0.68); body.add(emitter);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), m.tail);
    tip.position.set(1.94, 0.34, side * 0.68); body.add(tip);
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 12), m.cyan);
    vent.rotation.z = Math.PI / 2; vent.position.set(-1.15, 0.48, side * 1.38); body.add(vent);
  }
  return root;
}

const exporter = new GLTFExporter();
mkdirSync('public/assets/models', { recursive: true });

const jobs = [
  ['marauder', buildMarauder()],
  ['air_blade', buildAirBlade()],
  ['battle_trak', buildBattleTrak()],
  ['havac', buildHavac()],
];

for (const [name, model] of jobs) {
  const glb = await new Promise((resolve, reject) => {
    exporter.parse(model, (res) => resolve(res), (err) => reject(err), { binary: true });
  });
  const outPath = `public/assets/models/${name}.glb`;
  writeFileSync(outPath, Buffer.from(glb));
  console.log(`Exported ${outPath} (${Buffer.from(glb).byteLength} bytes)`);
}
