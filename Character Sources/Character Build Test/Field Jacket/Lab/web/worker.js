'use strict';
let api,
  positions,
  status,
  active = false,
  scheduled = false,
  seq = 0,
  clock = 0;
let held = null,
  releaseAt = -1;
let speed = 0,
  goal = 0,
  heading = 0,
  aim = 0,
  pulse = -100;
const hz = 300,
  batch = 10;
function setup(message) {
  const { binary, geometry, layout, material: m } = message;
  const mod = new WebAssembly.Module(binary);
  api = new WebAssembly.Instance(mod).exports;
  const keys = ['cut', 'tri', 'props', 'edge', 'hinge', 'strip', 'ring', 'start', 'skin', 'bodyTri'];
  keys.forEach((key, i) => {
    const [offset, size] = layout[key];
    new Uint8Array(api.memory.buffer, api.buffer(i), size).set(new Uint8Array(geometry, offset, size));
  });
  const counts = keys.filter((k) => k !== 'props' && k !== 'start').map((k) => layout[k][2]);
  if (!api.init(...counts, m.density, m.drag, m.skinFriction, m.clothFriction, m.bend))
    throw Error('Unsupported mesh sizes');
  positions = new Float32Array(api.memory.buffer, api.buffer(10), layout.cut[2] * 3);
  status = new Float32Array(api.memory.buffer, api.buffer(12), 15);
}
function schedule() {
  if (!scheduled && active) {
    scheduled = true;
    setTimeout(solve, 0);
  }
}
function solve() {
  scheduled = false;
  if (!active) return;
  const start = performance.now();
  if (held && releaseAt >= 0 && clock >= releaseAt) {
    api.pinch(-1, 0, 0, 0);
    held = null;
    releaseAt = -1;
  }
  api.checkpoint();
  let error = 0,
    attempt = 0,
    used = 0;
  for (; attempt < 6; attempt++) {
    let level = speed,
      angle = heading;
    const factor = attempt === 0 ? 1 : 2,
      interval = 1 << Math.max(0, attempt - 1),
      dt = 1 / (hz * factor * interval);
    for (let k = 0; k < batch * factor; k++) {
      const t = clock + (k + 1) * dt,
        phase = (t - pulse) / 1.05;
      const gust = phase > 0 && phase < 1 ? Math.sin(Math.PI * phase) ** 2 : 0;
      level += Math.max(-16 * dt, Math.min(16 * dt, goal - level));
      angle += Math.max(
        -6 * dt,
        Math.min(6 * dt, Math.atan2(Math.sin(aim - angle), Math.cos(aim - angle)))
      );
      const flutter = 0.95 + 0.035 * Math.sin(4.6 * t) + 0.015 * Math.sin(9.7 * t);
      used = level * flutter * (1 - gust) + 6.5 * gust;
      api.step(Math.cos(angle), Math.sin(angle), used, 1.225, dt, 18 + attempt * 4);
    }
    error = api.accept();
    if (error === 0) {
      heading = angle;
      speed = level;
      clock += batch / (hz * interval);
      break;
    }
  }
  if (error) {
    active = false;
    postMessage({
      kind: 'blocked',
      seq,
      error,
      low: status[11],
      high: status[10],
      i: status[12],
      j: status[13],
    });
    return;
  }
  const frame = positions.slice();
  postMessage(
    {
      kind: 'pose',
      seq,
      frame,
      clock,
      used,
      heading,
      peak: status[10],
      grip: held?.id ?? -1,
      newtons: status[14],
      ms: performance.now() - start,
      attempt,
      gust: clock - pulse < 1.05,
    },
    [frame.buffer]
  );
  schedule();
}
onmessage = ({ data: m }) => {
  try {
    if (m.kind === 'init') {
      setup(m);
      return;
    }
    if (m.kind === 'reset') {
      held = null;
      releaseAt = -1;
      api.reset(0, 0, 1, 0, 0, 0, 0);
      seq = m.seq;
      clock = 0;
      pulse = -100;
      speed = 0;
      heading = aim = m.angle;
      goal = m.speed;
      active = m.run;
    }
    if (m.seq !== seq) return;
    if (m.kind === 'flow') {
      goal = m.speed;
      aim = m.angle;
    }
    if (m.kind === 'gust') pulse = clock;
    if (m.kind === 'pinch') {
      if (m.start) api.pinch(-1, 0, 0, 0);
      if (m.start || !held) held = { id: m.id, since: clock };
      releaseAt = -1;
      api.pinch(m.id, m.x, m.y, m.z);
    }
    if (m.kind === 'release' && held) {
      if (m.cancel || clock - held.since > 0.085) {
        api.pinch(-1, 0, 0, 0);
        held = null;
        releaseAt = -1;
      } else releaseAt = held.since + 0.085;
    }
    if (m.kind === 'running') active = m.run;
    schedule();
  } catch (err) {
    active = false;
    postMessage({ kind: 'error', message: String(err), seq });
  }
};
