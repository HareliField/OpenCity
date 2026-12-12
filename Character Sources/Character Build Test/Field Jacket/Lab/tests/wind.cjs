// Run the shipped worker, manually scheduling each callback. This harness is
// independent of DOM, WebGL and presentation frame rate. Use an extracted lab.
'use strict';
const fs = require('fs'),
  z = require('zlib'),
  path = require('path');
const base = process.argv[2],
  out = process.argv[3];
if (!base || !out) throw new Error('Usage: node tests/wind.cjs <extracted> <new-output-dir> [test ...]');
fs.mkdirSync(out, { recursive: false });
const cfg = JSON.parse(fs.readFileSync(path.join(base, 'data/geometry.json')));
const load = (p) => new Uint8Array(fs.readFileSync(path.join(base, p))).buffer;
const geo = new Uint8Array(z.inflateSync(load('data/geometry.bin'))).buffer;
const first = new Float32Array(geo, cfg.layout.start[0], cfg.layout.start[1] / 4);
let next,
  rec,
  results,
  finished = false,
  failure = 0;
const emit = (m) => {
  if (m.kind !== 'pose') {
    finished = true;
    failure = 1;
    console.error('Held', m);
    return;
  }
  rec.push(m.frame);
  results.push([m.clock, m.used, m.ms, m.peak, m.attempt, m.grip ?? -1, m.newtons ?? 0, m.heading]);
};
const controller = new Function(
  'postMessage',
  'setTimeout',
  'let onmessage;' + fs.readFileSync(path.join(base, 'web/worker.js'), 'utf8') + ';return onmessage'
)(emit, (fn) => (next = fn));
const send = (data) => controller({ data: { seq: 1, ...data } });
send({ kind: 'init', ...cfg, binary: load('web/kernel.wasm'), geometry: geo });
if (finished) throw new Error('Worker initialization failed');
const zones = {
  hem: [
    [0.1, -0.19, -0.2],
    [0.24, -0.15, 0.06],
  ],
  collar: [
    [0.06, -0.12, 0.53],
    [0.18, -0.15, 0.046],
  ],
  pocket: [
    [-0.15, -0.17, 0.04],
    [-0.21, -0.18, 0.06],
  ],
  sleeve: [
    [0.4, -0.04, 0.245],
    [0.09, -0.15, 0.06],
  ],
  back: [
    [-0.06, 0.24, 0.32],
    [-0.09, 0.2, 0.06],
  ],
  cuff: [
    [0.45, -0.06, 0.1],
    [0.05, -0.14, -0.14],
  ],
  shoulder: [
    [-0.213, 0, 0.591],
    [-0.15, -0.1, 0.12],
  ],
};
function closest([x, y, z]) {
  let d = Infinity,
    id = -1;
  for (let i = 0; i < first.length; i += 3) {
    const l = (x - first[i]) ** 2 + (y - first[i + 1]) ** 2 + (z - first[i + 2]) ** 2;
    if (l < d) {
      d = l;
      id = i / 3;
    }
  }
  return id;
}
let list = process.argv.slice(4);
if (!list.length) list = ['blast', 'turn', '0', '1', '2', '3', ...Object.keys(zones)];
for (const name of list) {
  if (!/^(?:[0123]|turn|blast|calm|combined|endurance)$/.test(name) && !Object.hasOwn(zones, name))
    throw new Error('Unknown test ' + name);
  rec = [];
  results = [];
  finished = false;
  const mixed = name === 'turn' || name === 'blast',
    grab = name === 'combined' ? zones.hem : zones[name];
  const angle =
    mixed || grab || name === 'calm' || name === 'endurance' ? 0 : (Number(name) * Math.PI) / 2;
  const speed = name === 'combined' ? 5 : grab || name === 'calm' || name === 'blast' ? 0 : 6;
  send({ kind: 'reset', angle, speed, run: true });
  const point = grab ? closest(grab[0]) : -1;
  const samples = Number(process.env.COUNT) || (name === 'endurance' ? 600 : grab ? 75 : 120);
  for (let i = 0; i < samples && !finished; i++) {
    if (mixed && i % 24 === 0)
      send({ kind: 'flow', speed: name === 'blast' ? i % 5 : 6, angle: (i * Math.PI) / 48 });
    if ((i === 12 || i === 76) && name === 'blast') send({ kind: 'gust' });
    if (grab && i >= 7 && i <= 20) {
      const f = Math.min(1, (i - 7) / 10),
        [x, y, z] = grab[1].map((v) => f * v);
      send({ kind: 'pinch', start: i === 7, id: point, x, y, z });
    }
    if (grab && i === 26) send({ kind: 'release' });
    if (name === 'combined' && i === 20) send({ kind: 'gust' });
    if (name === 'endurance') {
      // Run well beyond the history length. Change directions, pull the
      // panel during a lull and finish in still air without a reset.
      const controls = {
        0: [0, 0],
        15: [6, 0],
        113: [3.5, 1],
        155: [6, 2],
        225: [0, 2],
        290: [2.5, 3],
        335: [4, 0],
        388: [5, 2],
        450: [4.5, 1],
        515: [0, 1],
      };
      if (Object.hasOwn(controls, i)) {
        const [speed, k] = controls[i];
        send({ kind: 'flow', speed, angle: (k * Math.PI) / 2 });
      }
      if ([75, 182, 369, 417].includes(i)) send({ kind: 'gust' });
      if (i >= 243 && i <= 265) {
        const f = Math.min(1, (i - 243) / 11);
        send({
          kind: 'pinch',
          start: i === 243,
          id: closest(zones.pocket[0]),
          x: -0.17 * f,
          y: -0.08 * f,
          z: 0.08 * f,
        });
      }
      if (i === 266) send({ kind: 'release' });
    }
    next();
  }
  const peak = (k) => Math.max(...results.map((a) => a[k]));
  const displacement = (frame) =>
    Math.hypot(...[0, 1, 2].map((k) => frame[3 * point + k] - rec[6][3 * point + k]));
  const details = {
    name,
    accepted: rec.length,
    expected: samples,
    simulatedSeconds: results.at(-1)?.[0],
    peak: peak(3),
    retried: results.filter((a) => a[4] > 0).length,
    ms: results.reduce((a, b) => a + b[2], 0) / results.length,
  };
  if (grab && rec.length > 26)
    Object.assign(details, {
      point,
      maxForceN: peak(6),
      travelMM: 1000 * Math.max(...rec.slice(7, 27).map(displacement)),
      endOffsetMM: displacement(rec.at(-1)) * 1000,
    });
  console.log(JSON.stringify(details));
  if (rec.length !== samples || details.peak > 0.06 || (grab && !(details.maxForceN > 0))) failure = 1;
  const stem = path.join(out, 'qa-' + name);
  fs.writeFileSync(stem + '.raw', Buffer.concat(rec.map((f) => Buffer.from(f.buffer))));
  fs.writeFileSync(stem + '.json', JSON.stringify({ details, results }));
}
process.exitCode = failure;
