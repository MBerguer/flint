// scripts/generate-dirt-devil-glb.mjs - Builds & exports a high-density multi-part binary dirt_devil.glb asset

import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mkdirSync, writeFileSync } from 'node:fs';

// Minimal FileReader polyfill for Node binary GLTFExporter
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

function buildHighPolyDirtDevil() {
  const root = new THREE.Group();
  root.name = 'DirtDevil_Root';

  const paintMat = new THREE.MeshStandardMaterial({ color: 0xe11d28, roughness: 0.22, metalness: 0.42, name: 'BodyPaint' });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x131519, roughness: 0.94, metalness: 0.02, name: 'TireRubber' });
  const treadMat = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.88, metalness: 0.04, name: 'TireTread' });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xedf2f7, roughness: 0.12, metalness: 0.98, name: 'Chrome' });
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.36, metalness: 0.85, name: 'Gunmetal' });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.42, metalness: 0.35, name: 'Carbon' });
  const springMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32, metalness: 0.55, name: 'SpringRed' });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfff0b8, emissiveIntensity: 2.2, roughness: 0.15, name: 'Headlamp' });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x660000, emissive: 0xff1e1e, emissiveIntensity: 1.8, roughness: 0.2, name: 'Taillamp' });
  const plasmaMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 2.0, roughness: 0.18, name: 'PlasmaTip' });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.1, name: 'Helmet' });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x091224, roughness: 0.06, metalness: 0.5, name: 'Visor' });

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'bodyGroup';
  bodyGroup.position.y = 0.80;
  root.add(bodyGroup);

  // 1. Compact, squat & muscular beveled buggy chassis tub (faithful to SNES Dirt Devil)
  const shape = new THREE.Shape();
  const pts = [[-1.68, 0.04], [1.62, 0.04], [1.9, 0.28], [1.76, 0.68], [0.5, 0.72], [-0.95, 0.72], [-1.68, 0.66], [-1.82, 0.32]];
  pts.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const tubGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.72, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.11, bevelSegments: 4 });
  tubGeo.translate(0, 0, -0.86);
  const tub = new THREE.Mesh(tubGeo, paintMat);
  tub.name = 'body_paint_tub';
  bodyGroup.add(tub);

  // Broad muscular hood cowl (covers x=1.3 at world z=1.5 for crisp painted silhouette)
  const hoodGeo = new THREE.BoxGeometry(1.18, 0.16, 1.22);
  const hood = new THREE.Mesh(hoodGeo, paintMat);
  hood.name = 'body_paint_hood';
  hood.position.set(1.12, 0.72, 0);
  hood.rotation.z = -0.05;
  bodyGroup.add(hood);

  // Exposed chrome V8 supercharger blower bursting out of the center hood
  const blowerBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.56), gunmetalMat);
  blowerBase.position.set(0.68, 0.82, 0);
  bodyGroup.add(blowerBase);
  const hoodBlower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.48), chromeMat);
  hoodBlower.position.set(0.68, 0.96, 0);
  bodyGroup.add(hoodBlower);
  const blowerScoop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.42), springMat);
  blowerScoop.position.set(0.92, 0.98, 0);
  bodyGroup.add(blowerScoop);

  // Undertray skid chassis
  const undertray = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.18, 1.54), carbonMat);
  undertray.position.set(-0.04, -0.06, 0);
  bodyGroup.add(undertray);

  // Flared wheel-arch fenders
  const fenderGeo = new THREE.BoxGeometry(1.24, 0.16, 0.28);
  for (const x of [1.02, -0.98]) {
    for (const side of [-1, 1]) {
      const f = new THREE.Mesh(fenderGeo, carbonMat);
      f.position.set(x, 0.5, side * 1.04);
      bodyGroup.add(f);
    }
  }

  // 2. Low, compact tubular chrome roll cage (sleek, never tall/boxy)
  for (const side of [-1, 1]) {
    const z = side * 0.68;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, 0.68, z),
      new THREE.Vector3(0.18, 1.24, z),
      new THREE.Vector3(-0.72, 1.26, z),
      new THREE.Vector3(-1.08, 0.68, z),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.06, 10, false), chromeMat));
  }
  for (const x of [0.16, -0.68]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 10), chromeMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(x, 1.26, 0);
    bodyGroup.add(bar);
  }

  // Compact roof off-road lightbar
  const barHousing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 1.04), gunmetalMat);
  barHousing.position.set(0.18, 1.35, 0);
  bodyGroup.add(barHousing);
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, 0.92), lampMat);
  ledStrip.position.set(0.26, 1.35, 0);
  bodyGroup.add(ledStrip);

  // Cockpit, bucket seat & driver helmet
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 1.12), carbonMat);
  seat.position.set(-0.34, 0.84, 0);
  bodyGroup.add(seat);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), helmetMat);
  helmet.position.set(-0.22, 1.1, 0);
  bodyGroup.add(helmet);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.32), visorMat);
  visor.position.set(-0.04, 1.1, 0);
  bodyGroup.add(visor);

  // 3. Rear V8 deck & curved twin chrome exhaust headers (no tall spoiler)
  const v8 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.82), gunmetalMat);
  v8.position.set(-1.18, 0.78, 0);
  bodyGroup.add(v8);
  const rearBlower = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.52), chromeMat);
  rearBlower.position.set(-1.16, 0.94, 0);
  bodyGroup.add(rearBlower);
  for (const side of [-1, 1]) {
    const exhCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.08, 0.74, side * 0.46),
      new THREE.Vector3(-1.32, 0.86, side * 0.78),
      new THREE.Vector3(-1.44, 1.24, side * 0.84),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(exhCurve, 14, 0.072, 10, false), chromeMat));
  }

  // Front bash plate, bumpers, grille, headlights, taillights & twin VK Plasma cannons
  const skid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 1.28), gunmetalMat);
  skid.position.set(1.9, 0.06, 0);
  skid.rotation.z = 0.45;
  bodyGroup.add(skid);
  for (const x of [2.0, -1.96]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 2.04), chromeMat);
    b.position.set(x, 0.18, 0);
    bodyGroup.add(b);
  }
  for (const z of [-0.62, 0.62]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), lampMat);
    lamp.position.set(1.92, 0.42, z);
    bodyGroup.add(lamp);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.36), tailMat);
    tail.position.set(-1.95, 0.42, z);
    bodyGroup.add(tail);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.2), gunmetalMat);
    pod.position.set(1.56, 0.48, z * 1.32);
    bodyGroup.add(pod);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.68, 10), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(1.94, 0.48, z * 1.32);
    bodyGroup.add(bar);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.1, 10), plasmaMat);
    tip.rotation.z = Math.PI / 2;
    tip.position.set(2.26, 0.48, z * 1.32);
    bodyGroup.add(tip);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.028, 8, 12), springMat);
    hook.position.set(2.12, 0.22, z * 0.72);
    bodyGroup.add(hook);
  }

  // 4. Oversized knobby monster tires + bright deep-dish chrome rims + coil-over helical springs
  const wheelR = 0.66;
  const wheelW = 0.68;
  const wheelNames = [['wheel_fl', 'wheel_fr'], ['wheel_rl', 'wheel_rr']];
  const axleX = [1.02, -0.98];

  // Helical coil-over spring curve
  const coilPts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const ang = t * Math.PI * 8;
    coilPts.push(new THREE.Vector3(Math.cos(ang) * 0.11, t * 0.56 - 0.28, Math.sin(ang) * 0.11));
  }
  const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 36, 0.026, 6, false);

  for (let ai = 0; ai < 2; ai++) {
    const x = axleX[ai];
    const axle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 2.02), carbonMat);
    axle.position.set(x, wheelR, 0);
    root.add(axle);

    for (let si = 0; si < 2; si++) {
      const side = si === 0 ? -1 : 1;
      const spring = new THREE.Mesh(coilGeo, springMat);
      spring.position.set(x, wheelR + 0.36, side * 0.64);
      spring.rotation.x = side * 0.22;
      root.add(spring);

      const w = new THREE.Group();
      w.name = wheelNames[ai][si];
      w.position.set(x, wheelR, side * 1.12);
      w.rotation.order = 'YXZ';
      w.rotation.y = Math.PI / 2;

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 28), tireMat);
      tire.rotation.z = Math.PI / 2;
      w.add(tire);
      const lugGeo = new THREE.BoxGeometry(wheelW * 0.94, 0.11, 0.18);
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, treadMat);
        lug.position.set(0, Math.cos(a) * wheelR, Math.sin(a) * wheelR);
        lug.rotation.x = -a;
        w.add(lug);
      }
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, wheelW + 0.04, 22), chromeMat);
      rim.rotation.z = Math.PI / 2;
      w.add(rim);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.48, wheelR * 0.48, wheelW + 0.06, 18), chromeMat);
      dish.rotation.z = Math.PI / 2;
      w.add(dish);
      const spokeGeo = new THREE.BoxGeometry(wheelW + 0.08, wheelR * 0.92, 0.09);
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(spokeGeo, chromeMat);
        sp.rotation.x = (s / 3) * Math.PI;
        w.add(sp);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, wheelW + 0.11, 14), springMat);
      hub.rotation.z = Math.PI / 2;
      w.add(hub);
      root.add(w);
    }
  }

  return root;
}

const model = buildHighPolyDirtDevil();
const exporter = new GLTFExporter();
const glb = await new Promise((resolve, reject) => {
  exporter.parse(model, (res) => resolve(res), (err) => reject(err), { binary: true });
});

mkdirSync('public/assets/models', { recursive: true });
const outPath = 'public/assets/models/dirt_devil.glb';
writeFileSync(outPath, Buffer.from(glb));
console.log(`Exported ${outPath} (${Buffer.from(glb).byteLength} bytes)`);
