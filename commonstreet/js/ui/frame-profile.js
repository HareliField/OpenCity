/* Opt-in local measurements. Keep wall time separate from clamped simulation time.
   A frame's presentation interval is known at the beginning of the NEXT frame. */
(() => {
 if (qp.get('profile') !== '1') return;
 const panel = document.createElement('pre');
 panel.id = 'frameProfile';
 panel.setAttribute('aria-label', 'Frame timing');
 document.body.append(panel);
 const info = renderer.info;
 let start, split, previous, settings, warm, nextPrint;
 const samples = [];
 function reset() {
  previous = null;
  settings = '';
  warm = 0;
  nextPrint = 0;
  samples.length = 0;
 }
 function summarize() {
  const ms = samples.map(s => s.ms).sort((a,b) => a-b);
  const mean = key => samples.reduce((n,s) => n+s[key], 0) / samples.length;
  const p = q => ms[Math.ceil(ms.length*q)-1].toFixed(1);
  const slow = ms.filter(n => n > 1000/24).length;
  return [
   settings + ' · ' + ms.length + ' frames · ' + (ms.length * mean('ms') / 1000).toFixed(1) + ' s',
   (1000/mean('ms')).toFixed(1) + ' fps · ' + slow + ' slower than 24 fps',
   'ms  p50 ' + p(.50) + '  p95 ' + p(.95) + '  worst ' + p(1),
   'JS ms  update ' + mean('update').toFixed(1) + '  draw ' + mean('draw').toFixed(1),
   Math.round(mean('calls')) + ' draws · ' + Math.round(mean('tris')/1000) + 'k triangles/frame'
  ].join('\n');
 }
 function pause() {
  // Exclude pauses, including the interval straddling a hidden browser tab.
  previous = null;
 }
 document.addEventListener('visibilitychange', pause);
 reset();
 window.commonstreetFrameProfile = {
  pause, restart:reset,
  finish(){
   pause();
   if(samples.length)panel.textContent=summarize();
   else panel.textContent=settings+' · sample ended before warmup';
  },
  begin(elapsed) {
   start = performance.now();
   const mode = GRAPHICS_LEVELS[QUALITY.level] + ' · ' + canvas.width + '×' + canvas.height;
   if (settings !== mode) {
    reset();
    settings = mode;
    panel.textContent = settings + ' · warming up';
   }
   if (!previous) return;
   if (warm < 4) {
    warm += elapsed;
    return;
   }
   samples.push({...previous, ms: elapsed*1000});
   if (samples.length > 360) samples.shift();
   if (start >= nextPrint) {
    panel.textContent = summarize();
    nextPrint = start+1000;
   }
  },
  draw() {
   split = performance.now();
   // Otherwise the final fullscreen pass replaces all geometry counters.
   info.autoReset = false;
   info.reset();
  },
  end() {
   previous = {update: split-start, draw: performance.now()-split,
    calls: info.render.calls, tris: info.render.triangles};
   info.autoReset = true;
  }
 };
})();
