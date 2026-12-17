// Feed known frame intervals to the shipped loop. No GPU or wall-clock timing is involved.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../js/main.js'), 'utf8');
const start = source.indexOf('const graphicsControls=');
const end = source.indexOf('function setLoad(', start);
assert(start >= 0 && end > start, 'Expected adaptive graphics and frame loop before boot');

const shell=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
assert(shell.includes('id="graphicsHud"')&&!shell.includes('id="graphicsStart"'));
assert(!fs.readFileSync(path.join(__dirname,'../js/core.js'),'utf8').includes('commonstreet.graphics'));
function playback(mode = 'auto') {
  const steps = [], renders = [], changes = [];
  let elapsed = 0;
  const quality = { level: 1, scale: 1, shadow: 512 };
  const context = vm.createContext({
    choice: null, state: 'play', time: 0, mmT: 0, graphicsMode: mode, QUALITY: quality,
    GRAPHICS_LEVELS: ['Low', 'Medium', 'High'],
    sun: { shadow: { mapSize: { x: quality.shadow } } },
    applyQuality() {},
    resize() { changes.push([quality.level, quality.scale]); },
    $: () => ({ options: [{}], add() {}, addEventListener() {} }),
    Option: class {}, document: { hidden: false, addEventListener() {} },
    cityMap: { open: false }, window: { commonstreetAgent: { paused: false } },
    requestAnimationFrame() {}, clock: { getDelta: () => elapsed },
    step(dt) { steps.push(dt); context.time += dt; },
    hud() {}, drawMap() {}, renderFrame(time) { renders.push(time); }
  });
  vm.runInContext(source.slice(start, end), context);
  function frames(count, seconds) {
    elapsed = seconds;
    for (let i = 0; i < count; i++) context.loop();
  }
  return { context, steps, renders, changes, frames };
}

const stalled = playback();
for (const [owner, flag] of [[stalled.context.document, 'hidden'], [stalled.context.cityMap, 'open'],
  [stalled.context.window.commonstreetAgent, 'paused']]) {
  owner[flag] = true;
  stalled.frames(1, 0.4);
  owner[flag] = false;
}
assert.deepEqual(stalled.steps, []);
assert.deepEqual(stalled.renders, []);
stalled.frames(1, 0.4);
assert.deepEqual(stalled.steps, [0.05, 0.05]);
assert.deepEqual(stalled.renders, [0.1]);

const steady = playback();
steady.frames(200, 1 / 60);
assert.deepEqual(steady.changes, []);

const moderate = playback();
moderate.frames(25, 0.04);
assert.deepEqual(moderate.changes, [], 'An initial grace period precedes sampling');
moderate.frames(32, 0.04);
assert.deepEqual(moderate.changes, [[1, 0.8]]);
moderate.frames(60, 0.04);
assert.deepEqual(moderate.changes, [[1, 0.8], [0, 1]]);

const severe = playback();
severe.frames(40, 0.06);
assert.deepEqual(severe.changes, [[0, 1]]);

// Three slow frames can trigger a reduction even with a healthy mean.
const spikes = playback();
spikes.frames(11, 0.1);
spikes.frames(3, 0.06);
spikes.frames(70, 1 / 60);
assert.deepEqual(spikes.changes, [[1, 0.8]]);
const manual = playback('1');
manual.frames(100, 0.06);
assert.deepEqual(manual.changes, []);
console.log('Pause gates, stall clamp, adaptive rendering and manual quality passed.');

for(const [dt,busy] of [[1/60,false],[1/25,false],[1/20,true],[.12,true]]){
 const mobile=playback();
 mobile.context.QUALITY.mobileAuto=true;
 mobile.frames(32,dt);
 assert.equal(!!mobile.context.QUALITY.busy,busy);
 assert.deepEqual(mobile.changes,[],'Mobile Auto must not resize the drawing buffer');
}
