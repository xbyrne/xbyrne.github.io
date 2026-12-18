import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 1200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enablePan = false;
controls.minDistance = 36;
controls.maxDistance = 150;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.8;

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const AU_KMS = 4.74047;
const SKY_RADIUS = 500;
const SYSTEM_SCALE = 1.15;
const orbit = {
  period: 79.91,
  a: 23.4,
  e: 0.519,
  incl: 79.2 * Math.PI / 180,
  node: 204.85 * Math.PI / 180,
  arg: 231.65 * Math.PI / 180,
  peri: 2035.6,
  mA: 1.0788,
  mB: 0.9092
};

function decimalYear(date) {
  const year = date.getFullYear();
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  return year + (date.getTime() - start) / (end - start);
}

// Catalog placeholder: replace these starter entries with the downloaded magnitude-4 catalog.
// Each row is [name, right ascension in hours, declination in degrees, visual magnitude].
// Proxima Centauri is included explicitly below the requested magnitude cutoff.
const stars = [
  ['Sirius',6.752,-16.72,-1.46], ['Canopus',6.399,-52.70,-.74], ['Arcturus',14.261,19.18,-.05],
  ['Vega',18.616,38.78,.03], ['Capella',5.278,45.998,.08], ['Rigel',5.242,-8.20,.13],
  ['Procyon',7.655,5.22,.34], ['Betelgeuse',5.919,7.41,.42], ['Achernar',1.629,-57.24,.46],
  ['Hadar',14.064,-60.37,.61], ['Altair',19.846,8.87,.77], ['Acrux',12.443,-63.10,.76],
  ['Aldebaran',4.599,16.51,.85], ['Spica',13.420,-11.16,.97], ['Antares',16.490,-26.43,1.06],
  ['Pollux',7.755,28.03,1.14], ['Fomalhaut',22.961,-29.62,1.16], ['Deneb',20.690,45.28,1.25],
  ['Mimosa',12.795,-59.69,1.25], ['Regulus',10.139,11.97,1.35], ['Adhara',6.977,-28.97,1.50],
  ['Castor',7.577,31.89,1.58], ['Shaula',17.560,-37.10,1.62], ['Gacrux',12.519,-57.11,1.63],
  ['Bellatrix',5.419,6.35,1.64], ['Elnath',5.438,28.61,1.65], ['Miaplacidus',9.220,-69.72,1.67],
  ['Alnilam',5.603,-1.20,1.69], ['Alnair',22.137,-46.96,1.74], ['Alioth',12.900,55.96,1.77],
  ['Dubhe',11.062,61.75,1.79], ['Kaus Australis',18.403,-34.38,1.79], ['Mirfak',3.405,49.86,1.80],
  ['Wezen',7.140,-26.39,1.84], ['Avior',8.375,-59.51,1.86], ['Alkaid',13.792,49.31,1.86],
  ['Menkalinan',6.383,44.95,1.90], ['Atria',16.811,-69.03,1.92], ['Alhena',6.629,16.40,1.93],
  ['Peacock',20.427,-56.74,1.94], ['Mirzam',6.378,-17.96,1.98], ['Polaris',2.530,89.26,1.98],
  ['Diphda',0.727,-17.99,2.02], ['Mizar',13.399,54.93,2.04], ['Nunki',18.921,-26.30,2.05],
  ['Menkent',14.111,-36.37,2.06], ['Alpheratz',0.140,29.09,2.06], ['Kochab',14.845,74.16,2.08],
  ['Rasalhague',17.582,12.56,2.08], ['Sadr',20.370,40.26,2.23], ['Eltanin',17.943,51.49,2.23],
  ['Schedar',0.675,56.54,2.24], ['Caph',0.153,59.15,2.27], ['Naos',8.060,-40.00,2.25],
  ['Aspidiske',9.285,-59.28,2.25], ['Enif',21.736,9.88,2.39], ['Aludra',7.402,-29.30,2.45],
  ['Markab',23.079,15.21,2.49], ['Muphrid',13.911,18.40,2.68], ['Ruchbah',1.430,60.24,2.68],
  ['Zubenelgenubi',14.848,-16.04,2.75], ['Algenib',0.220,15.18,2.83], ['Sadalsuud',21.526,-5.57,2.91],
  ['Sadalmelik',22.096,-0.32,2.95], ['Proxima',14.496,-62.68,4.0]
];

function celestialDirection(raHours, decDegrees) {
  const ra = raHours / 24 * TAU;
  const dec = THREE.MathUtils.degToRad(decDegrees);
  return new THREE.Vector3(
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
    Math.cos(dec) * Math.cos(ra)
  );
}

function makeTextSprite(text, color = '#fff', fontSize = 72) {
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512;
  labelCanvas.height = 96;
  const context = labelCanvas.getContext('2d');
  context.font = `500 ${fontSize}px Nunito, sans-serif`;
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.shadowColor = color;
  context.shadowBlur = 8;
  context.fillText(text, 8, 48);
  const texture = new THREE.CanvasTexture(labelCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false
  }));
  sprite.scale.set(15, 2.82, 1);
  return sprite;
}

const skyLabels = [];

function addSkyLabel(text, direction, color = '#fff', size = 15) {
  const sprite = makeTextSprite(text, color, 64);
  sprite.center.set(0, 0.5);
  sprite.position.copy(direction).multiplyScalar(SKY_RADIUS + 8);
  sprite.scale.set(size * 3.7, size * 0.75, 1);
  scene.add(sprite);
  skyLabels.push({ sprite, direction: direction.clone() });
}

// Render star points with magnitude-based sizes; the sphere is an implied backdrop, not a visible shell.
const starPositions = [];
const starSizes = [];
for (const [name, ra, dec, magnitude] of stars) {
  if (magnitude > 4 || name === 'Proxima' || name === 'Proxima Centauri') continue;
  starPositions.push(...celestialDirection(ra, dec).multiplyScalar(SKY_RADIUS).toArray());
  starSizes.push(1.2 + Math.max(0, 2.3 - magnitude) * 0.72);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
starGeometry.setAttribute('aSize', new THREE.Float32BufferAttribute(starSizes, 1));
const starMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute float aSize;
    varying float vAlpha;
    void main() {
      vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * viewPosition;
      gl_PointSize = clamp(aSize * (1300.0 / -viewPosition.z), 2.0, 14.0);
      vAlpha = 0.55 + aSize * 0.12;
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord - vec2(0.5));
      if (d > 0.5) discard;
      float core = 1.0 - smoothstep(0.08, 0.5, d);
      gl_FragColor = vec4(vec3(1.0), core * vAlpha);
    }
  `
});
scene.add(new THREE.Points(starGeometry, starMaterial));

for (const [name, ra, dec, magnitude] of stars) {
  if (magnitude <= 4 && name !== 'Proxima') {
    addSkyLabel(name, celestialDirection(ra, dec), '#ffede6', 13);
  }
}

// Mark Alpha Centauri, Proxima, and the Sun's antipodal direction on the celestial sphere.
const alphaDirection = celestialDirection(14.660, -60.84);
const proximaDirection = celestialDirection(14.496, -62.68);
const sunDirection = celestialDirection((14.660 + 12) % 24, 60.84);
function addDirectionMarker(direction, color, radius) {
  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8),
    new THREE.MeshBasicMaterial({ color, toneMapped: false })
  );
  marker.position.copy(direction).multiplyScalar(SKY_RADIUS);
  scene.add(marker);
}
addDirectionMarker(proximaDirection, 0xcc88ff, 0.95);
addDirectionMarker(sunDirection, 0xffffff, 1.2);
addSkyLabel('Proxima', proximaDirection, '#CC88FF', 18);
addSkyLabel('Sun', sunDirection, '#fff', 15);

// Look toward Alpha Centauri initially so its sky region and the central orbit are both in view.
camera.position.copy(alphaDirection).multiplyScalar(-88);
camera.up.set(0, 1, 0);
controls.target.set(0, 0, 0);
controls.update();

const system = new THREE.Group();
scene.add(system);
function addComponentOrbit(massShare, direction, color) {
  const points = [];
  for (let i = 0; i <= 360; i++) {
    const eccentricAnomaly = i / 360 * TAU;
    const x = orbit.a * (Math.cos(eccentricAnomaly) - orbit.e) * massShare * direction;
    const y = orbit.a * Math.sqrt(1 - orbit.e * orbit.e) * Math.sin(eccentricAnomaly) * massShare * direction;
    points.push(rotateOrbital(x, y).multiplyScalar(SYSTEM_SCALE));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.LineLoop(geometry, new THREE.LineDashedMaterial({
    color,
    dashSize: 0.65,
    gapSize: 0.5,
    transparent: true,
    opacity: 0.62
  }));
  line.computeLineDistances();
  system.add(line);
}
const totalMass = orbit.mA + orbit.mB;
addComponentOrbit(orbit.mB / totalMass, -1, 0xffede6);
addComponentOrbit(orbit.mA / totalMass, 1, 0xffdab8);

function makeBody(radius, color) {
  const material = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), material);
  system.add(body);
  return body;
}
const bodyA = makeBody(0.85, 0xffede6);
const bodyB = makeBody(0.68, 0xffdab8);
const labelA = makeTextSprite('α Cen A', '#ffede6', 68);
const labelB = makeTextSprite('α Cen B', '#ffdab8', 68);
labelA.center.set(0, 0.5);
labelB.center.set(0, 0.5);
labelA.scale.set(14, 2.65, 1);
labelB.scale.set(14, 2.65, 1);
system.add(labelA, labelB);

const separationGeometry = new THREE.BufferGeometry();
separationGeometry.setAttribute('position', new THREE.Float32BufferAttribute(6, 3));
const separationLine = new THREE.Line(separationGeometry, new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.42
}));
system.add(separationLine);

function rotateOrbital(x, y) {
  const co = Math.cos(orbit.node), so = Math.sin(orbit.node);
  const cw = Math.cos(orbit.arg), sw = Math.sin(orbit.arg);
  const ci = Math.cos(orbit.incl), si = Math.sin(orbit.incl);
  const u = x * cw - y * sw;
  const v = x * sw + y * cw;
  return new THREE.Vector3(
    co * u - so * v * ci,
    so * u + co * v * ci,
    v * si
  );
}

function positionAt(year) {
  const meanAnomaly = TAU * (year - orbit.peri) / orbit.period;
  let eccentricAnomaly = meanAnomaly;
  for (let i = 0; i < 10; i++) {
    eccentricAnomaly -= (eccentricAnomaly - orbit.e * Math.sin(eccentricAnomaly) - meanAnomaly)
      / (1 - orbit.e * Math.cos(eccentricAnomaly));
  }
  const cosine = Math.cos(eccentricAnomaly);
  const sine = Math.sin(eccentricAnomaly);
  const factor = 1 - orbit.e * cosine;
  const meanMotion = TAU / orbit.period;
  const x = orbit.a * (cosine - orbit.e);
  const y = orbit.a * Math.sqrt(1 - orbit.e * orbit.e) * sine;
  const vx = -orbit.a * meanMotion * sine / factor;
  const vy = orbit.a * meanMotion * Math.sqrt(1 - orbit.e * orbit.e) * cosine / factor;
  const relative = rotateOrbital(x, y);
  const relativeVelocity = rotateOrbital(vx, vy);
  const totalMass = orbit.mA + orbit.mB;
  const aShare = orbit.mB / totalMass;
  const bShare = orbit.mA / totalMass;
  return {
    a: relative.clone().multiplyScalar(-aShare),
    b: relative.clone().multiplyScalar(bShare),
    separation: relative.length(),
    speed: relativeVelocity.length() * AU_KMS
  };
}

function update() {
  const year = decimalYear(new Date());
  const current = positionAt(year);
  const aPosition = current.a.multiplyScalar(SYSTEM_SCALE);
  const bPosition = current.b.multiplyScalar(SYSTEM_SCALE);
  bodyA.position.copy(aPosition);
  bodyB.position.copy(bPosition);
  const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  for (const { sprite, direction } of skyLabels) {
    let right = cameraRight.clone().addScaledVector(direction, -cameraRight.dot(direction));
    if (right.lengthSq() < 1e-6) {
      right = cameraUp.clone().addScaledVector(direction, -cameraUp.dot(direction));
    }
    right.normalize();
    sprite.position.copy(direction)
      .multiplyScalar(SKY_RADIUS + 8)
      .addScaledVector(right, 5);
  }
  labelA.position.copy(aPosition).addScaledVector(cameraRight, 1.2).addScaledVector(cameraUp, 1.2);
  labelB.position.copy(bPosition).addScaledVector(cameraRight, 1.2).addScaledVector(cameraUp, -1.2);
  separationGeometry.attributes.position.setXYZ(0, aPosition.x, aPosition.y, aPosition.z);
  separationGeometry.attributes.position.setXYZ(1, bPosition.x, bPosition.y, bPosition.z);
  separationGeometry.attributes.position.needsUpdate = true;
  $('epoch').textContent = year.toFixed(7);
  $('sep').textContent = `${current.separation.toFixed(8)} AU`;
  $('relSpeed').textContent = `${current.speed.toFixed(8)} km/s`;
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

renderer.domElement.addEventListener('pointerdown', () => renderer.domElement.classList.add('dragging'));
window.addEventListener('pointerup', () => renderer.domElement.classList.remove('dragging'));
window.addEventListener('pointercancel', () => renderer.domElement.classList.remove('dragging'));
window.addEventListener('resize', resize);

function animate() {
  requestAnimationFrame(animate);
  update();
  controls.update();
  renderer.render(scene, camera);
}
animate();
