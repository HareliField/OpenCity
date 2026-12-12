'use strict';
const $ = (id) => document.getElementById(id),
  T = THREE;
const manifest = JSON.parse($('manifest').textContent),
  tracks = manifest.tracks;
const fieldCut = manifest.material.name === 'Field jacket' && manifest.layout.cut[2] === 5659;
const garmentName = manifest.material.name || 'Garment';
document.title = 'Fabric Lab · ' + garmentName;
document.querySelector('.subtitle').textContent = garmentName;
const memoryBlobs = new Map();
for (const tag of document.querySelectorAll('script[id^="data-"]')) {
  memoryBlobs.set(tag.id.slice(5), tag.textContent.trim());
  tag.remove();
}
const icons = {
  walk: 'M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5 11l4-3 4 .5 2 3 4 1M12 9l-2 5 4 2 1 5M10 14l-2 4-4 2',
  lift: 'M4 20V9l4-4 4 5 7-7m-4 0h4v4M9 20v-7',
  wind: 'M3 7h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 17h10a3 3 0 1 1-3 3',
  jump: 'M5 20h14M12 16V3M6 9l6-6 6 6',
  fall: 'M4 5l6 1a11 11 0 0 1 9 11M13 13l6 5 3-7M3 21h16',
  drop: 'M6 4l-4 6 4 2 2-3v11h8V9l2 3 4-2-4-6-3-1a3 3 0 0 1-6 0z',
  mesh: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v10M7.5 19.5v-10l9-5M3 12l9 5 9-5',
  strain: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M3 3l6 6m6 6l6 6M21 3l-6 6m-6 6l-6 6',
  restart: 'M3.5 11a8.5 8.5 0 1 1 2.2 6M3 4v7h7',
  home: 'M8 4H4v4m12-4h4v4m0 8v4h-4m-8 0H4v-4M12 9a3 3 0 1 0 .01 0',
  gust: 'M14 2L5 14h6l-1 8 9-12h-7z',
  play: 'M6 4l13 8-13 8z',
  pause: 'M5 4h4v16H5zm10 0h4v16h-4z',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
};
const icon = (key, angle = 0) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(' +
  angle +
  'deg)"><path d="' +
  icons[key] +
  '"/></svg>';
document.querySelectorAll('i[data-i]').forEach((i) => (i.outerHTML = icon(i.dataset.i)));
const descriptions = {
  lift: ['Arm lift', 'Watch the sleeve around the elbow as the arm rises and bends.'],
  walk: ['Walk', 'Follow the front edges as the shoulders turn and each foot lands.'],
  wind: ['Wind & pull', 'Drag the cloth to pull and release it. Drag the background to orbit.'],
  jump: ['Jump', 'Follow the hem through takeoff, airtime and landing.'],
  fall: ['Back fall', 'Watch the jacket trail the body, then compress against the mat.'],
  drop: ['Jacket drop', 'Release the same jacket with or without air resistance.'],
};
if (!fieldCut) descriptions.drop = ['Drop', 'Compare the same garment released with and without drag.'];
if (!fieldCut) descriptions.lift = ['Motion', 'Watch the cloth respond to the body animation.'];
const stage = $('stage'),
  canvasLoader = $('loader');
const pi = Math.PI,
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const slim = () => innerWidth <= 700 || innerHeight <= 620;
let scene,
  camera,
  renderer,
  canvas,
  body,
  coat,
  second,
  skin,
  cloth,
  heat,
  keyLight,
  geometry,
  geometryBytes,
  meshLayout,
  flow;
let mode = '',
  view = 'Front',
  height = 'medium',
  air = 'both',
  compare = false,
  wire = false,
  stretch = false;
let t = 0,
  speed = 1,
  duration = 0,
  playing = false,
  dirty = true,
  yaw = 0,
  pitch = 0.05,
  zoom = 1,
  drag,
  seq = 0,
  ready = false,
  series = [],
  verts,
  topology,
  curTrack,
  dropPair,
  frameLocation;
let worker,
  live = false,
  history = [],
  latest = 0,
  windGoal = 4,
  angle = 0,
  blocked = false,
  lastMS = 180,
  flowClock = 0,
  clock0 = performance.now(),
  actualWind = 0,
  flowAngle = 0;
const available = new Map();
function btn(parent, label, action, html = label) {
  const b = document.createElement('button');
  b.innerHTML = html;
  b.title = label;
  b.setAttribute('aria-label', label);
  b.onclick = action;
  $(parent).appendChild(b);
  return b;
}
function options(parent, entries, selected, action) {
  $(parent).replaceChildren();
  for (const [key, label, html] of entries) {
    const b = btn(parent, label, () => action(key), html || label);
    b.dataset.choice = key;
  }
  mark(parent, selected);
}
function mark(parent, value) {
  for (const b of $(parent).children)
    if (b.dataset.choice !== undefined) {
      const yes = b.dataset.choice === String(value);
      b.classList.toggle('active', yes);
      b.setAttribute('aria-pressed', yes);
    }
}
function fail(e) {
  console.error(e);
  canvasLoader.hidden = false;
  canvasLoader.classList.add('error');
  $('loadnote').textContent = 'Could not load the study. ' + e.message;
}
function bytes(key) {
  const text = memoryBlobs.get(key);
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
  const raw = atob(text),
    out = new Uint8Array(raw.length);
  for (let i = 0; i < out.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
async function inflate(key) {
  const input = new Blob([bytes(key)]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Response(input).arrayBuffer();
}
function rawView(key, int = false) {
  const [offset, len] = manifest.layout[key];
  return int
    ? new Int32Array(geometryBytes, offset, len / 4)
    : new Float32Array(geometryBytes, offset, len / 4);
}
function trackValues(data, layout, count) {
  const n = layout.size / 4,
    stride = n / count,
    stream = new Uint8Array(data, layout.start, layout.size);
  const positions = new Float32Array(n),
    coord = new Int32Array(stride),
    velocity = new Int32Array(stride);
  for (let k = 0; k < n; k++) {
    const value =
      stream[k] | (stream[k + n] << 8) | (stream[k + 2 * n] << 16) | (stream[k + 3 * n] << 24);
    const i = k % stride;
    velocity[i] += (value >>> 1) ^ -(value & 1);
    coord[i] += velocity[i];
    positions[k] = coord[i] / 500000;
  }
  return { positions, stride };
}
async function loadTrack(name) {
  if (available.has(name)) return available.get(name);
  const m = tracks[name],
    data = await inflate(name);
  const a = { ...m, garment: trackValues(data, m.cloth, m.frames) };
  if (m.body) {
    a.actor = trackValues(data, m.body, m.frames);
    a.indices = new Uint32Array(data, m.body.start + m.body.size, m.body.points);
  }
  available.set(name, a);
  while (available.size > 2) available.delete(available.keys().next().value);
  return a;
}
function locate(times, time) {
  let l = 0,
    r = times.length - 1;
  while (r - l > 1) {
    const i = (l + r) >> 1;
    if (times[i] <= time) l = i;
    else r = i;
  }
  return [l, r, clamp((time - times[l]) / (times[r] - times[l]), 0, 1)];
}
function interpolate(out, track, loc, indices = null) {
  const [a, b, s] = loc,
    { stride, positions: q } = track;
  let i = a * stride,
    j = b * stride;
  if (indices) {
    for (let k = 0; k < indices.length; k++) {
      const m = 3 * indices[k];
      for (let h = 0; h < 3; h++) out[m + h] = q[i++] * (1 - s) + q[j++] * s;
    }
  } else for (let k = 0; k < stride; k++) out[k] = q[i++] * (1 - s) + q[j++] * s;
}
function tex(key, linear = false) {
  return new Promise((resolve, reject) => {
    const source = memoryBlobs.get(key),
      mime = source.startsWith('iVBOR') ? 'image/png' : 'image/jpeg';
    new T.TextureLoader().load(
      'data:' + mime + ';base64,' + source,
      (im) => {
        if (!linear) im.encoding = T.sRGBEncoding;
        memoryBlobs.delete(key);
        im.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 6);
        resolve(im);
      },
      undefined,
      () => reject(Error('Texture ' + key + ' unavailable.'))
    );
  });
}
function normals(x, index, out) {
  out.fill(0);
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3,
      b = index[k + 1] * 3,
      c = index[k + 2] * 3;
    const u = x[b] - x[a],
      v = x[b + 1] - x[a + 1],
      w = x[b + 2] - x[a + 2],
      r = x[c] - x[a],
      s = x[c + 1] - x[a + 1],
      h = x[c + 2] - x[a + 2];
    const nx = v * h - w * s,
      ny = w * r - u * h,
      nz = u * s - v * r;
    out[a] += nx;
    out[a + 1] += ny;
    out[a + 2] += nz;
    out[b] += nx;
    out[b + 1] += ny;
    out[b + 2] += nz;
    out[c] += nx;
    out[c + 1] += ny;
    out[c + 2] += nz;
  }
  for (let i = 0; i < out.length; i += 3) {
    const a = out[i],
      b = out[i + 1],
      c = out[i + 2],
      r = 1 / Math.sqrt(a * a + b * b + c * c + 1e-24);
    out[i] = a * r;
    out[i + 1] = b * r;
    out[i + 2] = c * r;
  }
}
function model(points, index, uv, material, garment = true) {
  const x = points.slice(),
    n = new Float32Array(x.length),
    g = new T.BufferGeometry(),
    linesG = new T.BufferGeometry();
  const attr = () =>
    new T.BufferAttribute(new Float32Array(index.length * 3), 3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', attr());
  g.setAttribute('normal', attr());
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  if (garment) g.setAttribute('color', attr());
  linesG.setAttribute('position', new T.BufferAttribute(x, 3).setUsage(T.DynamicDrawUsage));
  linesG.setIndex(new T.BufferAttribute(new Uint32Array(index), 1));
  if (garment && fieldCut) g.setAttribute('marginCoord', hemAttr);
  const surface = new T.Mesh(g, material);
  const lines = new T.Mesh(
    linesG,
    new T.MeshBasicMaterial({
      wireframe: true,
      color: garment ? 0xd8eac5 : 0xe6ede8,
      transparent: true,
      opacity: 0.42,
    })
  );
  for (const o of [surface, lines]) {
    o.frustumCulled = false;
    o.rotation.x = -pi / 2;
    scene.add(o);
  }
  surface.layers.enable(2);
  lines.layers.set(1);
  lines.renderOrder = 3;
  surface.castShadow = surface.receiveShadow = true;
  function update() {
    normals(x, index, n);
    const p = g.attributes.position.array,
      N = g.attributes.normal.array;
    for (let i = 0, j = 0; i < index.length; i++) {
      const k = 3 * index[i];
      p[j] = x[k];
      N[j++] = n[k];
      p[j] = x[k + 1];
      N[j++] = n[k + 1];
      p[j] = x[k + 2];
      N[j++] = n[k + 2];
    }
    g.attributes.position.needsUpdate =
      g.attributes.normal.needsUpdate =
      linesG.attributes.position.needsUpdate =
        true;
    surface.material = garment && stretch ? heat : material;
    return garment && stretch ? measure(g) : 0;
  }
  function show(on) {
    surface.visible = on;
    lines.visible = on && wire;
  }
  g.boundingSphere = new T.Sphere(new T.Vector3(), 20);
  return { x, g, surface, update, show };
}
let inverse;
const vector = new T.Vector3(),
  u = new T.Vector3(),
  v = new T.Vector3(),
  color = new T.Color();
const colors = [0x244363, 0x50b7ac, 0xf3df9a, 0xe17a48, 0xae283f].map((c) =>
  new T.Color(c).convertSRGBToLinear()
);
function configureStretch(rest, index) {
  inverse = new Float64Array(index.length);
  for (let i = 0; i < index.length; i += 3) {
    vector.fromArray(rest, index[i] * 3);
    u.fromArray(rest, index[i + 1] * 3).sub(vector);
    v.fromArray(rest, index[i + 2] * 3).sub(vector);
    const r = 1 / u.length(),
      t = u.dot(v) * r * r,
      h = 1 / v.addScaledVector(u, -t).length();
    inverse[i] = r;
    inverse[i + 1] = -t * h;
    inverse[i + 2] = h;
  }
}
function measure(g) {
  const P = g.attributes.position.array,
    pigment = g.attributes.color;
  let peak = 0;
  for (let i = 0; i < inverse.length; i += 3) {
    vector.fromArray(P, i * 3);
    u.fromArray(P, i * 3 + 3).sub(vector);
    v.fromArray(P, i * 3 + 6).sub(vector);
    v.multiplyScalar(inverse[i + 2]).addScaledVector(u, inverse[i + 1]);
    u.multiplyScalar(inverse[i]);
    const a = u.lengthSq(),
      b = u.dot(v),
      d = v.lengthSq();
    const percent = 100 * (Math.sqrt(0.5 * (a + d + Math.sqrt((a - d) * (a - d) + 4 * b * b))) - 1);
    peak = Math.max(peak, percent);
    const blend = clamp(percent / 1.5, 0, 4),
      j = Math.min(3, Math.floor(blend));
    color.copy(colors[j]).lerp(colors[j + 1], blend - j);
    for (let k = i; k < i + 3; k++) pigment.setXYZ(k, color.r, color.g, color.b);
  }
  pigment.needsUpdate = true;
  return peak;
}
// The depth prepass uses the current deforming triangles, in the same camera
// as the final pass. Only light is changed. Positions stay on the checked mesh.
const ao = {
  map: { value: null },
  viewport: { value: new T.Vector4() },
  projection: { value: new T.Vector4() },
  target: null,
  depth: null,
  enabled: false,
};
function prepareShading() {
  ao.enabled = renderer.capabilities.isWebGL2 || !!renderer.extensions.get('WEBGL_depth_texture');
  if (!ao.enabled) return;
  const depth = new T.DepthTexture(2, 2, T.UnsignedIntType);
  const target = new T.WebGLRenderTarget(2, 2, {
    depthTexture: depth,
    stencilBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  target.depthTexture = depth;
  target.texture.generateMipmaps = false;
  ao.map.value = depth;
  ao.target = target;
  ao.depth = new T.MeshDepthMaterial({ side: T.DoubleSide });
  camera.layers.enable(1);
}
function prepareDepth(x, w, h) {
  if (!ao.enabled) return;
  const scale = Math.min(renderer.getPixelRatio(), 1.25, 1550 / Math.max(w, h));
  const width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale));
  ao.target.setSize(width, height);
  const m = camera.projectionMatrix.elements;
  ao.projection.value.set(1 / m[0], 1 / m[5], m[8], m[9]);
  ao.viewport.value.set(x, 0, w, h).multiplyScalar(renderer.getPixelRatio());
  // Wireframe, airflow and the soft floor decal are visual guides only.
  const save = camera.layers.mask,
    shadows = renderer.shadowMap.autoUpdate;
  camera.layers.set(0);
  scene.overrideMaterial = ao.depth;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(ao.target);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  camera.layers.mask = save;
  scene.overrideMaterial = null;
  renderer.shadowMap.autoUpdate = shadows;
}
const occlusionGLSL = `
uniform vec4 aperture;
uniform vec4 lens;
uniform sampler2D depths;
float occlusion(vec3 p, vec3 n) {
 if(p.z< -9.)return 0.;
 vec2 uv=(gl_FragCoord.xy-aperture.xy)/aperture.zw;
 float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 ray=vec2(cos(seed*6.283185),sin(seed*6.283185));
 vec2 cone=0.5/(lens.xy*max(.01,-p.z));
 float result=0.;
 for(int j=0;j<18;j++){
  float u=(float(j)+.65)/18.;
  float radius=.005+.15*u*u;
  vec2 at=uv+ray*cone*radius;
  float d=texture2D(depths,at).r;
  // near=0.02 m, far=32 m
  float range=.64/(32.-31.98*d);
  vec3 offset=vec3((at*2.-1.+lens.zw)*lens.xy*range,-range)-p;
  float distance2=dot(offset,offset)+.000001;
  float facing=max(0.,dot(n,offset)-.00135)*inversesqrt(distance2);
  float weight=1.-smoothstep(.00045,.033,distance2);
  result+=facing*weight;
  ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
 }
 return clamp(result*(2.03/18.),0.,.72);
}`;
function studioLight(material, kind) {
  if (ao.enabled || kind === 'textile' || kind === 'floor') {
    material.customProgramCacheKey = () => kind;
    material.onBeforeCompile = (shader) => {
      if (ao.enabled) {
        Object.assign(shader.uniforms, { aperture: ao.viewport, lens: ao.projection, depths: ao.map });
        shader.fragmentShader = occlusionGLSL + '\n' + shader.fragmentShader;
      }
      if (kind === 'floor') {
        Object.assign(shader.uniforms, { poolMap: pool.map, poolOrigin: pool.origin });
        const floorAO = ao.enabled
          ? 'occlusion(vFloorView,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))*.28'
          : '0.';
        const vars = 'varying vec3 vFloorView;varying vec2 matCoord;uniform vec2 poolOrigin;\n';
        shader.vertexShader =
          vars +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n vFloorView=mvPosition.xyz;matCoord=((modelMatrix*vec4(position,1.)).xz-poolOrigin)/3.8+.5;'
          );
        shader.fragmentShader =
          'uniform sampler2D poolMap;' +
          vars +
          shader.fragmentShader.replace(
            '#include <tonemapping_fragment>',
            `
     vec3 patchColor=texture2D(poolMap,matCoord).rgb;
     float shadowPool=dot(patchColor,vec3(.268,.225,.153));
     float border=max(abs(matCoord.x-.5),abs(matCoord.y-.5));
     gl_FragColor.a=max(gl_FragColor.a+shadowPool*(1.-smoothstep(.42,.498,border)),${floorAO});
     #include <tonemapping_fragment>`
          );
        return;
      }
      const cave = ao.enabled ? 'occlusion(-vViewPosition,geometryNormal)' : '0.';
      let adjust = 'outgoingLight*=1.-.74*' + cave + ';';
      if (kind === 'textile') {
        if (fieldCut) {
          shader.vertexShader =
            'attribute vec2 marginCoord;varying vec2 vMargin;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\n vMargin=marginCoord;'
            );
          shader.fragmentShader =
            'varying vec2 vMargin;\n' +
            shader.fragmentShader.replace(
              '#include <color_fragment>',
              `
      #include <color_fragment>
      // Hem facing and topstitch, in material metres with pixel filtering.
      float edge=vMargin.x;
      float px=clamp(fwidth(edge),.00012,.008);
      float roll=1.-smoothstep(.0002,.002+px,edge);
      float lip=1.-smoothstep(0.,.0013+px,abs(edge-.0021));
      float track=abs(edge-.006);
      float crease=1.-smoothstep(.0004,.002+px,track);
      float phase=abs(fract(vMargin.y/.0039)-.5);
      float dash=1.-smoothstep(.26,.42,phase);
      float thread=(1.-smoothstep(0.,.00052+px*.65,track))*min(1.,.00078/px);
      thread*=mix(dash,.68,smoothstep(.0008,.0026,fwidth(vMargin.y)));
      diffuseColor.rgb*=1.-.51*roll+.18*lip-.29*crease+.79*thread;
      if(!gl_FrontFacing)diffuseColor.rgb*=vec3(.55,.56,.59);
     `
            );
        }
        adjust = `
     float fiber=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.5);
     outgoingLight+=fiber*(.19*diffuseColor.rgb+vec3(.005,.004,.003));
     outgoingLight*=1.-.86*${cave};
    `;
      }
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        adjust + '\n#include <tonemapping_fragment>'
      );
    };
  }
  return material;
}
// Locate the actual pattern edge in the rest cut. Cumulative arc coordinates
// travel with the cloth and are unwrapped per face at each loop's last stitch.
function boundaryAttributes(cut, tri) {
  const n = cut.length / 3,
    edge = new Map(),
    next = new Map();
  for (let k = 0; k < tri.length; k += 3)
    for (let j = 0; j < 3; j++) {
      const a = tri[k + j],
        b = tri[k + ((j + 1) % 3)],
        id = a * n + b;
      if (edge.has(b * n + a)) edge.delete(b * n + a);
      else edge.set(id, [a, b]);
    }
  for (const [a, b] of edge.values()) next.set(a, b);
  const p = (i) => new T.Vector3().fromArray(cut, i * 3);
  const samples = [];
  while (next.size) {
    let a = next.keys().next().value,
      arc = 0;
    const loop = [];
    while (next.has(a)) {
      const b = next.get(a),
        u = p(a),
        d = p(b).sub(u),
        l = d.length();
      next.delete(a);
      loop.push({ u, d, arc, l });
      arc += l;
      a = b;
    }
    for (const row of loop) {
      row.span = arc;
      samples.push(row);
    }
  }
  const attrs = new Float32Array(tri.length * 2),
    w = new T.Vector3();
  const vals = Array.from({ length: n }, (_, k) => {
    const point = p(k);
    let low = 1,
      s = 0,
      L = 1;
    for (const { u, d, arc, l, span } of samples) {
      w.subVectors(point, u);
      const t = clamp(w.dot(d) / (l * l), 0, 1),
        q = w.addScaledVector(d, -t).lengthSq();
      if (q < low) {
        low = q;
        s = arc + t * l;
        L = span;
      }
    }
    return [Math.sqrt(low), s, L];
  });
  for (let i = 0; i < tri.length; i += 3) {
    const base = vals[tri[i]][1];
    for (let k = i; k < i + 3; k++) {
      const [d, s, l] = vals[tri[k]];
      attrs[k * 2] = d;
      attrs[k * 2 + 1] = s + Math.round((base - s) / l) * l;
    }
  }
  return new T.BufferAttribute(attrs, 2);
}

let hemAttr;
function light(x, y, z, col, amount) {
  const l = new T.DirectionalLight(col, amount);
  l.position.set(x, y, z);
  scene.add(l);
  return l;
}
// Project the deforming scene onto the mat from below. The nearest point
// at each pixel controls three different falloffs. A flying coat loses its
// contact shadow, while hands, heels and crumples retain exact silhouettes.
const pool = { map: { value: null }, origin: { value: new T.Vector2() } };
function floor() {
  const span = 3.8;
  pool.camera = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0.01, 5);
  pool.camera.up.set(0, 0, 1);
  pool.camera.layers.set(2);
  pool.near = new T.WebGLRenderTarget(384, 384);
  pool.tmp = new T.WebGLRenderTarget(384, 384, { depthBuffer: false });
  pool.final = new T.WebGLRenderTarget(384, 384, { depthBuffer: false });
  pool.map.value = pool.final.texture;
  pool.height = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying float height;
   void main(){vec4 w=modelMatrix*vec4(position,1.);
   height=max(0.,w.y+.9506);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying float height;
   void main(){gl_FragColor=vec4(exp(-height*vec3(38.,8.5,1.75)),1.);}`,
  });
  pool.screen = new T.Scene();
  const material = (pool.filter = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { axis: { value: new T.Vector2() }, image: { value: null } },
    vertexShader: `varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform vec2 axis;uniform sampler2D image;varying vec2 coord;
   void main(){
    vec3 value=vec3(0.);float sum=0.;
    for(int i=-6;i<=6;i++){
     float a=float(i)*.44,weight=exp(-a*a*.5);
     vec2 d=axis*a;
     value+=weight*vec3(texture2D(image,coord+d*.014).r,texture2D(image,coord+d*.055).g,texture2D(image,coord+d*.165).b);
     sum+=weight;
    }
    gl_FragColor=vec4(value/sum,1.);
   }`,
  }));
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  plane.frustumCulled = false;
  plane.layers.set(2);
  pool.screen.add(plane);
  const mat = studioLight(new T.ShadowMaterial({ opacity: 0.043, transparent: true }), 'floor');
  const ground = new T.Mesh(new T.PlaneGeometry(40, 40), mat);
  ground.rotation.x = -pi / 2;
  ground.position.y = -0.9506;
  ground.receiveShadow = true;
  scene.add(ground);
}
function groundPass(cx, cz) {
  const c = pool.camera;
  c.position.set(cx, -0.99, cz);
  c.lookAt(cx, 0, cz);
  pool.origin.value.set(cx, cz);
  const shadows = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  scene.overrideMaterial = pool.height;
  renderer.setRenderTarget(pool.near);
  renderer.render(scene, c);
  scene.overrideMaterial = null;
  const u = pool.filter.uniforms;
  u.axis.value.set(1 / 3.8, 0);
  u.image.value = pool.near.texture;
  renderer.setRenderTarget(pool.tmp);
  renderer.render(pool.screen, c);
  u.axis.value.set(0, 1 / 3.8);
  u.image.value = pool.tmp.texture;
  renderer.setRenderTarget(pool.final);
  renderer.render(pool.screen, c);
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = shadows;
}
function flowLines() {
  const geom = new T.BufferGeometry(),
    p = new Float32Array(42 * 16 * 3),
    c = new Float32Array(p.length);
  geom.setAttribute('position', new T.BufferAttribute(p, 3));
  geom.setAttribute('color', new T.BufferAttribute(c, 3));
  const obj = new T.LineSegments(
    geom,
    new T.ShaderMaterial({
      vertexShader:
        'attribute vec3 color; varying float strength; void main(){strength=color.g;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float strength; void main(){gl_FragColor=vec4(.99,1.,.98,strength*.91);}',
      transparent: true,
      depthWrite: false,
    })
  );
  obj.layers.set(1);
  obj.frustumCulled = false;
  scene.add(obj);
  return obj;
}
function drawFlow() {
  flow.visible = mode === 'wind' && $('trails').checked && actualWind > 0.05;
  if (!flow.visible) return;
  const g = flow.geometry,
    X = g.attributes.position.array,
    C = g.attributes.color.array,
    co = Math.cos(flowAngle),
    si = Math.sin(flowAngle);
  let j = 0;
  for (let i = 0; i < 42; i++) {
    const y = 1.34 * ((i * 0.61803) % 1) - 0.41,
      d = 1.65 * ((i * 0.332143) % 1) - 0.82;
    const tip = 4 * ((i * 0.4329 + flowClock * (0.2 + (i % 5) * 0.021)) % 1) - 2;
    for (let k = 0; k < 16; k++) {
      const fraction = ((k + 1) >> 1) / 8,
        along = tip + (0.15 + 0.05 * actualWind) * (fraction - 1);
      const skirt = Math.exp(-along * along * 4) * Math.sign(d) * 0.18;
      const lat = d + skirt + Math.sin(i + along * 4 + flowClock) * 0.017;
      const level = Math.sin(fraction * pi * 0.92) * Math.min(1, actualWind * 0.42) * 0.54;
      X[j] = co * along - si * lat;
      C[j++] = level * 0.83;
      X[j] = y + 0.013 * Math.sin(3 * along + flowClock * 1.7 + i);
      C[j++] = level;
      X[j] = -si * along - co * lat;
      C[j++] = level;
    }
  }
  g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
}
async function boot() {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  canvas = renderer.domElement;
  canvas.setAttribute('aria-label', 'Interactive 3D garment');
  stage.prepend(canvas);
  $('strain').title = 'Maximum extension in each triangle';
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(32, 1, 0.02, 32);
  const [geom, a, b, norm] = await Promise.all([
    inflate('geometry'),
    tex('skin'),
    tex('cloth'),
    tex('folds', true),
  ]);
  memoryBlobs.delete('geometry');
  geometryBytes = geom;
  prepareShading();
  skin = new T.MeshStandardMaterial({ map: a, roughness: 0.76 });
  cloth = new T.MeshStandardMaterial({
    map: b,
    roughness: 0.91,
    normalMap: norm,
    normalScale: new T.Vector2(0.7, 0.7),
    side: T.DoubleSide,
  });
  studioLight(cloth, 'textile');
  studioLight(skin, 'skin');
  heat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true });
  scene.add(new T.HemisphereLight(0xfffaf1, 0xd0cbbd, 0.54));
  const key = (keyLight = light(-2.45, 3.1, 2.3, 0xfff5e7, 0.97));
  key.castShadow = true;
  scene.add(key.target);
  Object.assign(key.shadow.camera, {
    left: -1.85,
    right: 1.85,
    top: 1.85,
    bottom: -1.85,
    near: 0.2,
    far: 9,
  });
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00023;
  key.shadow.normalBias = 0.003;
  key.shadow.radius = 3.4;
  light(2.7, 1, 1.7, 0xddeeff, 0.4);
  light(1, 2, -2, 0xfff8ea, 1.19);
  floor();
  flow = flowLines();
  topology = rawView('tri', true);
  verts = rawView('start');
  configureStretch(rawView('cut'), topology);
  if (fieldCut) hemAttr = boundaryAttributes(rawView('cut'), topology);
  body = model(rawView('skin'), rawView('bodyTri', true), rawView('skinUV'), skin, false);
  coat = model(verts, topology, rawView('coatUV'), cloth);
  second = model(verts, topology, rawView('coatUV'), cloth);
  handlers();
  resize();
  ready = true;
  await select(tracks.lift ? 'lift' : 'wind');
  requestAnimationFrame(draw);
}
let wasCompact = slim();
function resize() {
  if (slim() && !wasCompact && (mode === 'wind' || mode === 'drop')) {
    $('panel').classList.add('collapsed');
    toggleCaption();
  }
  wasCompact = slim();
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  const x = margin();
  $('splitline').style.left = x + (w - x) / 2 + 'px';
  $('labels').style.left = x + 'px';
  $('labels').style.width = w - x + 'px';
  dirty = true;
}
function margin() {
  if (slim()) return 0;
  return Math.min(stage.clientWidth * 0.27, stage.clientWidth < 1090 ? 226 : 260);
}
function setCamera(w, h, offset) {
  const aspect = (w - 2 * offset) / h,
    compact = slim(),
    two = mode === 'drop' && compare;
  const top = compact ? (two ? 98 : 59) : two ? 62 : 14;
  const bottom = compact ? (innerHeight <= 620 && innerWidth > 700 ? 70 : 106) : 145;
  const fraction = clamp((h - top - bottom) / h, 0.46, 0.95);
  const adjust = (bottom - top) / 2 / h;
  let target = [0, 0.306, 0],
    vertical = 1.32,
    across = 1.41;
  if (mode === 'lift' && fieldCut) {
    target = [0.124, 0.308, 0];
    across = 1.667;
  }
  if (view === 'Full body' || mode === 'jump' || mode === 'fall') {
    vertical = 2.036;
    target = [0, -0.017, 0];
    across = mode === 'lift' ? 1.95 : 1.48;
  }
  if (mode === 'fall') {
    const x = clamp((t - 0.25) / 1.08, 0, 1),
      s = x * x * (3 - 2 * x);
    target = [0, -0.02 - 0.6 * s, -0.63 * s];
    vertical = 2.04 - 0.49 * s;
    across = 1.51 + 0.86 * s;
  }
  if (mode === 'jump') {
    target = [0, 0.115, 0];
    vertical = 2.37;
    across = 1.56;
  }
  let follow = 0;
  if (mode === 'drop') {
    const high = height === 'high',
      low = height === 'low';
    const top = high ? 1.65 : low ? 0.12 : 0.9;
    const end = dropPair ? dropPair[0].impact : 1;
    const x = clamp((t - end * 0.79) / 0.51, 0, 1);
    follow = x * x * (3 - 2 * x);
    target = [0, (top - 0.95) * 0.5 * (1 - follow) - 0.817 * follow, 0];
    vertical = (top + 1.39) * (1 - follow) + 1.43 * follow;
    across = 1.635;
    if (view === 'Landing') {
      target = [0, -0.805, 0];
      vertical = 1.345;
      across = 1.57;
      follow = 0;
    }
  }
  if (view === 'Sleeve') {
    const hp = manifest.material.hoops[0];
    let q = 0,
      x = 0,
      y = 0,
      z = 0;
    for (
      let i = hp.start + hp.count * Math.floor(hp.rows * 0.15);
      i < hp.start + hp.rows * hp.count;
      i++
    ) {
      x += coat.x[3 * i];
      y += coat.x[3 * i + 1];
      z += coat.x[3 * i + 2];
      q++;
    }
    target = [x / q, z / q, -y / q];
    vertical = 0.706;
    across = 0.84;
  }
  let elevation = pitch;
  if (mode === 'fall') elevation += 0.31 * clamp((t - 0.46) / 0.88, 0, 1);
  if (mode === 'drop' && view !== 'Landing') elevation += 0.457 * follow;
  if (mode === 'walk') {
    const p = walkXY();
    target = [p[0], -0.018, -p[1]];
    vertical = 2.04;
    across = 1.54;
    if (view === 'Jacket') {
      target[1] = 0.293;
      vertical = 1.33;
      across = 1.39;
    }
  }
  const dist =
    (Math.max(vertical / fraction, across / Math.max(0.13, aspect)) / (2 * Math.tan((16 * pi) / 180))) *
    zoom;
  const focus = new T.Vector3(...target);
  camera.position
    .set(Math.cos(elevation) * Math.sin(yaw), Math.sin(elevation), Math.cos(elevation) * Math.cos(yaw))
    .multiplyScalar(dist)
    .add(focus);
  camera.aspect = w / h;
  camera.setViewOffset(w, h, -offset, adjust * h, w, h);
  camera.lookAt(focus);
  camera.updateProjectionMatrix();
}
function renderStage() {
  renderer.setScissorTest(false);
  renderer.clear();
  const w = stage.clientWidth,
    h = stage.clientHeight,
    offset = margin();
  $('labels').hidden = $('splitline').hidden = !compare;
  renderSlice(0, compare ? Math.floor((w - offset) / 2) : w, 0);
  if (compare)
    renderSlice(offset + Math.floor((w - offset) / 2), w - offset - Math.floor((w - offset) / 2), 1);
  function renderSlice(x, width, i) {
    if (compare && !i) x = offset;
    const inset = compare ? 0 : offset / 2;
    const garment = i === 0 ? coat : second;
    coat.show(!i);
    second.show(!!i);
    body.show(mode !== 'drop');
    let cx = 0,
      cz = 0;
    if (mode === 'drop') {
      const a = garment.x;
      for (let k = 0; k < a.length; k += 3) {
        cx += a[k];
        cz -= a[k + 1];
      }
      cx *= 3 / a.length;
      cz *= 3 / a.length;
    } else if (mode === 'walk') {
      const p = walkXY();
      cx = p[0];
      cz = -p[1];
    } else if (mode === 'fall') cz = -0.6 * clamp((t - 0.4) / 0.82, 0, 1);
    groundPass(cx, cz);
    keyLight.target.position.set(cx, 0, cz);
    keyLight.position.set(cx - 2.45, 3.1, 2.3 + cz);
    setCamera(width, h, inset);
    prepareDepth(x, width, h);
    renderer.setViewport(x, 0, width, h);
    renderer.setScissor(x, 0, width, h);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
  }
}
function walkXY() {
  const [a, b, f] = locate(curTrack.times, t);
  return [0, 1].map((i) => curTrack.path[a][i] * (1 - f) + curTrack.path[b][i] * f);
}
function readFloor(x) {
  let z = 1000;
  for (let i = 2; i < x.length; i += 3) z = Math.min(z, x[i]);
  return z + 0.95;
}
function viewMode(v) {
  view = v;
  yaw =
    v === 'Back'
      ? pi
      : v === 'Side'
        ? pi * 0.49
        : v === 'Sleeve'
          ? -0.64
          : v === 'Landing'
            ? 0.5
            : mode === 'fall'
              ? 1.13
              : mode === 'drop'
                ? -0.45
                : mode === 'walk'
                  ? v === 'Front'
                    ? 0
                    : 0.71
                  : mode === 'jump'
                    ? v === 'Front'
                      ? 0
                      : 0.55
                    : mode === 'wind'
                      ? 0.19
                      : -0.1;
  if (v === 'Landing' && mode === 'drop' && curTrack && dropPair && t < dropPair[1].impact - 0.05) {
    t = compare ? dropPair[1].impact : curTrack.impact;
    setPlay(false);
  }
  pitch = v === 'Landing' ? 0.95 : mode === 'drop' ? 0.36 : mode === 'fall' ? 0.14 : 0.065;
  zoom = 1;
  mark('views', v);
  dirty = true;
}
function loadViews() {
  const optionsForMode =
    mode === 'walk'
      ? ['Follow', 'Side', 'Back', 'Jacket']
      : mode === 'fall'
        ? ['Follow', 'Side', 'Back']
        : mode === 'drop'
          ? ['Release', 'Landing', 'Side']
          : mode === 'jump'
            ? ['Follow', 'Front', 'Side']
            : manifest.material.hoops?.length
              ? ['Front', 'Sleeve', 'Back', 'Full body']
              : ['Front', 'Side', 'Back', 'Full body'];
  options(
    'views',
    optionsForMode.map((v) => [v, v]),
    optionsForMode[0],
    (v) => viewMode(v)
  );
  const home = btn('views', 'Reset camera', () => viewMode(optionsForMode[0]), icon('home'));
  home.id = 'home';
  viewMode(optionsForMode[0]);
}
function setPanel() {
  $('hint').innerHTML =
    mode === 'wind'
      ? 'Shift-drag to orbit<br>Scroll to zoom'
      : 'Drag to orbit · Scroll to zoom<br>← → Step through frames';
  $('heading').textContent = descriptions[mode][0];
  $('intro').textContent = descriptions[mode][1];
  $('kind').textContent = mode === 'wind' ? 'Airflow' : mode === 'drop' ? 'Gravity' : 'Body motion';
  $('badge').hidden = mode !== 'wind';
  $('options').hidden = mode !== 'wind';
  $('tinyStat').hidden = $('stats').hidden =
    mode === 'wind' || mode === 'drop' || (mode === 'lift' && !manifest.material.hoops?.length);
  $('dropControls').hidden = mode !== 'drop';
  $('toggle').hidden = mode !== 'wind' && mode !== 'drop';
  $('panel').classList.toggle('collapsed', slim() && (mode === 'drop' || mode === 'wind'));
  $('shortWind').hidden = mode !== 'wind';
  toggleCaption();
}
function toggleCaption() {
  $('toggle').textContent = $('panel').classList.contains('collapsed') ? 'Controls' : 'Close';
}
function ringArea(p, first, count) {
  let a = 0,
    b = 0,
    c = 0;
  for (let j = 0; j < count; j++) {
    const i = 3 * (first + j),
      k = 3 * (first + ((j + 1) % count));
    a += p[i + 1] * p[k + 2] - p[i + 2] * p[k + 1];
    b += p[i + 2] * p[k] - p[i] * p[k + 2];
    c += p[i] * p[k + 1] - p[i + 1] * p[k];
  }
  return 0.5 * Math.sqrt(a * a + b * b + c * c);
}
function makeTrace() {
  if ($('stats').hidden) return;
  const data = curTrack;
  if (mode === 'lift') {
    $('metric').textContent = fieldCut ? 'Elbow cross-section' : 'Tube cross-section';
    $('caption').textContent = 'Area relative to the first pose';
    const hoop = manifest.material.hoops[0];
    series = data.times.map((_, i) => {
      const q = data.garment.positions.subarray(i * data.garment.stride, (i + 1) * data.garment.stride);
      let result = 0;
      for (let r = Math.floor(hoop.rows * 0.28); r < Math.ceil(hoop.rows * 0.55); r++)
        result += ringArea(q, hoop.start + r * hoop.count, hoop.count);
      return result;
    });
    series = series.map((v) => (100 * v) / series[0]);
  } else {
    $('metric').textContent =
      mode === 'walk' ? 'Distance walked' : mode === 'jump' ? 'Foot clearance' : 'Jacket clearance';
    $('caption').textContent =
      mode === 'walk' ? 'Forward displacement of the hips' : 'Lowest point above the mat';
    const p = rawView('skin').slice();
    series = data.times.map((_, i) => {
      if (mode === 'walk') return 100 * (data.path[0][1] - data.path[i][1]);
      if (mode === 'jump') {
        interpolate(p, data.actor, [i, i, 0], data.indices);
        return Math.max(0, 100 * readFloor(p));
      }
      return (
        100 *
        readFloor(
          data.garment.positions.subarray(i * data.garment.stride, (i + 1) * data.garment.stride)
        )
      );
    });
  }
  const min = mode === 'lift' ? Math.min(85, ...series) : 0,
    max = mode === 'lift' ? Math.max(...series, 103) : Math.max(1, ...series);
  series = series.map((v, i) => ({
    v,
    x: 1 + (188 * data.times[i]) / data.duration,
    y: 43 - (38 * (v - min)) / (max - min),
  }));
  $('curve').setAttribute(
    'd',
    series.map(({ x, y }, i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ')
  );
}
function trace(loc) {
  if ($('stats').hidden) return;
  const [i, j, a] = loc,
    x = series[i],
    y = series[j];
  $('marker').setAttribute('cx', x.x * (1 - a) + y.x * a);
  $('marker').setAttribute('cy', x.y * (1 - a) + y.y * a);
  const value = x.v * (1 - a) + y.v * a;
  $('reading').textContent =
    mode === 'walk'
      ? (value * 0.01).toFixed(2) + ' m'
      : value.toFixed(1) + (mode === 'lift' ? '%' : ' cm');
  $('tinyStat').textContent =
    (mode === 'lift' && fieldCut ? 'Elbow area ' : '') + $('reading').textContent;
}
async function select(key, resetView = true) {
  releaseGrip(true);
  gripDisplay = null;
  $('pullMarker').hidden = true;
  const intent = ++seq;
  if (worker) worker.postMessage({ kind: 'running', run: false, seq: intent - 1 });
  mode = key;
  mark('modes', key);
  setPanel();
  playing = false;
  ready = false;
  live = false;
  blocked = false;
  t = 0;
  speed = key === 'drop' ? 0.5 : 1;
  compare = key === 'drop' && air === 'both';
  if (key !== 'drop') dropPair = null;
  if (resetView || (key === 'drop' && view === 'Landing')) loadViews();
  $('pullTip').hidden = mode !== 'wind';
  $('review').hidden = mode !== 'wind';
  $('live').hidden = mode !== 'wind';
  $('speed').hidden = mode === 'wind';
  $('speed').textContent = speed + '×';
  $('loadnote').textContent = 'Preparing ' + descriptions[key][0].toLowerCase() + '…';
  canvasLoader.hidden = false;
  try {
    if (key === 'wind') {
      resetWind();
    } else if (key === 'drop') {
      const pair = await Promise.all([loadTrack(height + '1'), loadTrack(height + '0')]);
      if (intent !== seq) return;
      dropPair = pair;
      curTrack = air === 'off' ? pair[1] : pair[0];
      ['touchWith', 'touchWithout'].forEach((name, i) => {
        const field = $(name),
          label = i ? 'Air off' : 'Air on';
        const at = pair[i].impact;
        field.innerHTML = '<span>' + label + '</span><b>' + at.toFixed(2) + ' s</b>';
        field.setAttribute(
          'aria-label',
          'Inspect ' + label.toLowerCase() + ' at ' + at.toFixed(2) + ' seconds'
        );
        field.onclick = () => {
          if (!ready || mode !== 'drop') return;
          if (!compare) {
            air = i ? 'off' : 'on';
            curTrack = pair[i];
            mark('airChoice', air);
          }
          t = at;
          setPlay(false);
          if (slim()) {
            $('panel').classList.add('collapsed');
            toggleCaption();
          }
        };
      });
      const difference = pair[0].impact - pair[1].impact;
      $('dropInfo').textContent =
        Math.abs(difference) < 0.0005
          ? 'Both reach the mat together.'
          : 'With air, the cloth lands ' +
            Math.round(1000 * Math.abs(difference)) +
            ' ms ' +
            (difference > 0 ? 'later.' : 'earlier.');
      duration = Math.max(...pair.map((p) => p.duration));
      mark('heights', height);
      mark('airChoice', air);
    } else {
      const track = await loadTrack(key);
      if (intent !== seq) return;
      curTrack = track;
      duration = track.duration;
    }
    if (intent !== seq) return;

    body.x.set(rawView('skin'));
    body.update();
    makeTrace();
    dirty = true;
    ready = true;
    canvasLoader.hidden = true;
    clock0 = performance.now();
    setPlay(true);
  } catch (e) {
    if (seq === intent) fail(e);
  }
}
function setPlay(on) {
  playing = on;
  const ended = !live && t >= duration - 1e-5;
  if (on && ended && !live) t = mode === 'wind' ? history[0].time : 0;
  $('play').innerHTML = icon(on ? 'pause' : 'play');
  $('play').title = on ? 'Pause' : ended ? 'Replay' : 'Play';
  $('play').setAttribute('aria-label', $('play').title);
  if (!on && grip) releaseGrip(true);
  if (mode === 'wind' && live) $('badge').textContent = on ? 'Live' : 'Paused';
  if (mode === 'wind' && !live) $('badge').textContent = blocked ? 'Held' : 'Replay';
  if (mode === 'wind')
    worker.postMessage({
      kind: 'running',
      run: live && playing && !blocked && document.visibilityState !== 'hidden',
      seq,
    });
  dirty = true;
}
function resetWind() {
  gripDisplay = null;
  grip = null;
  if (!worker) {
    const blob = URL.createObjectURL(
      new Blob([$('worker-code').textContent], { type: 'text/javascript' })
    );
    worker = new Worker(blob);
    URL.revokeObjectURL(blob);
    worker.onmessage = ({ data: m }) => {
      if (m.kind === 'error') {
        fail(Error(m.message));
        return;
      }
      if (m.seq !== seq || mode !== 'wind') return;
      if (m.kind === 'blocked') {
        releaseGrip(true);
        gripDisplay = null;
        blocked = true;
        live = false;
        setPlay(false);
        $('windnote').textContent = 'Held the last safe frame. Restart or change the wind.';
        $('live').textContent = 'Reset';
        return;
      }
      if (m.kind !== 'pose') return;
      history.push({
        time: m.clock,
        positions: m.frame,
        flow: m.used,
        angle: m.heading,
        grip: m.grip >= 0 ? { id: m.grip, force: m.newtons } : null,
      });
      if (history.length > 451) history.shift();
      lastMS = 0.75 * lastMS + (0.25 * m.ms) / (Math.max(0.000001, m.clock - latest) * 30);
      duration = latest = m.clock;
      if (live && playing) {
        $('windnote').textContent =
          (m.gust ? 'Gust  ·  ' : 'Live  ·  ') + (1000 / (30 * lastMS)).toFixed(2) + '× speed';
        if (
          $('gust').disabled !== m.gust ||
          $('gust').textContent !== (m.gust ? 'Gust active' : 'Send gust')
        )
          $('gust').innerHTML = icon('gust') + (m.gust ? 'Gust active' : 'Send gust');
        $('gust').disabled = m.gust;
      }
      dirty = true;
    };
    worker.onerror = (e) => fail(Error(e.message || 'Worker unavailable'));
    worker.postMessage({
      kind: 'init',
      binary: bytes('runtime'),
      geometry: geometryBytes,
      layout: manifest.layout,
      material: manifest.material,
    });
  }
  history = [{ time: 0, positions: verts, flow: 0, angle }];
  duration = latest = 0;
  t = 0;
  flowClock = 0;
  live = true;
  actualWind = 0;
  flowAngle = angle;
  blocked = false;
  $('review').disabled = true;
  $('windnote').textContent = 'Starting airflow…';
  $('live').classList.add('active');
  $('live').textContent = 'Live';
  $('gust').disabled = false;
  $('gust').innerHTML = icon('gust') + 'Send gust';
  worker.postMessage({ kind: 'reset', speed: windGoal, angle, run: false, seq });
}
function goLive() {
  if (blocked) {
    seq++;
    resetWind();
  }
  t = latest;
  live = true;
  $('live').classList.add('active');
  $('live').textContent = 'Live';
  setPlay(true);
}
function changeWind() {
  windGoal = Number($('wind').value);
  $('windvalue').textContent = windGoal.toFixed(1) + ' m/s';
  $('shortWind').textContent = $('windvalue').textContent;
  if (!live || blocked || !playing) goLive();
  worker.postMessage({ kind: 'flow', seq, speed: windGoal, angle });
}
function updateWind() {
  const head = history[0].time;
  $('review').disabled = history.length < 3;
  if (t < head) t = head;
  let i = history.length - 1;
  while (i > 0 && history[i].time > t) i--;
  const f = history[i],
    g = history[Math.min(i + 1, history.length - 1)],
    s = clamp((t - f.time) / Math.max(0.000001, g.time - f.time), 0, 1);
  for (let k = 0; k < coat.x.length; k++) coat.x[k] = f.positions[k] * (1 - s) + g.positions[k] * s;
  actualWind = f.flow * (1 - s) + g.flow * s;
  gripDisplay = s < 0.5 ? f.grip : g.grip;
  flowAngle = f.angle + s * Math.atan2(Math.sin(g.angle - f.angle), Math.cos(g.angle - f.angle));
}
function refresh() {
  if (mode === 'wind') {
    updateWind();
  } else {
    const loc = locate(curTrack.times, t);
    interpolate(coat.x, curTrack.garment, loc);
    if (curTrack.actor) {
      interpolate(body.x, curTrack.actor, loc, curTrack.indices);
      body.update();
    }
    if (compare) interpolate(second.x, dropPair[1].garment, locate(dropPair[1].times, t));
    trace(loc);
  }
  const peak = coat.update(),
    other = compare ? second.update() : 0;
  if (stretch) $('peak').textContent = Math.max(peak, other).toFixed(2) + '%';
  $('elapsed').textContent = t.toFixed(2) + 's';
  $('total').textContent = ' / ' + duration.toFixed(2) + 's';
  $('seek').min = mode === 'wind' ? history[0].time : 0;
  $('seek').max = Math.max(0.001, duration);
  $('seek').value = t;
  drawFlow();
  renderStage();
  drawPinch();
}
function draw(now) {
  const dt = clamp((now - clock0) / 1000, 0, 0.1);
  clock0 = now;
  if (ready && playing) {
    if (mode === 'wind' && live) {
      const speedNow = clamp(((latest - t) * 1000) / Math.max(30, lastMS), 0.03, 1);
      t = Math.min(latest, t + dt * speedNow);
    } else {
      t += dt * speed;
      if (t >= duration) {
        t = duration;
        setPlay(false);
      }
    }
    if (mode === 'wind')
      flowClock += dt * actualWind * (live ? Math.min(1, 1000 / (30 * lastMS)) : 1) * 0.29;
    dirty = true;
  }
  if (dirty && ready) {
    dirty = false;
    refresh();
  }
  requestAnimationFrame(draw);
}
let grip = null,
  gripDisplay = null,
  gesture = null;
const fingers = new Map(),
  ray = new T.Raycaster();
function stagePointer(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
}
function drawPinch() {
  const m = grip ?? gripDisplay;
  let el = $('pullMarker');
  el.hidden = !(m && mode === 'wind');
  if (el.hidden) return;
  const v = new T.Vector3()
    .fromArray(coat.x, m.id * 3)
    .applyMatrix4(coat.surface.matrixWorld)
    .project(camera);
  const x = (v.x * 0.5 + 0.5) * stage.clientWidth,
    y = (0.5 - v.y * 0.5) * stage.clientHeight;
  const dx = grip ? grip.x - x : 0,
    dy = grip ? grip.y - y : 0;
  $('pullStem').style.width = Math.hypot(dx, dy) + 'px';
  $('pullStem').style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
  el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  $('pullValue').style.left = x > stage.clientWidth - 104 ? '-71px' : '13px';
  const force = gripDisplay?.force;
  $('pullValue').textContent = force != null ? force.toFixed(2) + ' N' : 'Pull';
}
function releaseGrip(cancel = false) {
  if (grip && worker) worker.postMessage({ kind: 'release', seq, cancel });
  grip = null;
  dirty = true;
}
function beginGrip(e) {
  if (mode !== 'wind' || !ready || e.shiftKey || e.button !== 0 || blocked) return false;
  const hit = stagePointer(e);
  ray.setFromCamera({ x: (2 * hit.x) / hit.w - 1, y: 1 - (2 * hit.y) / hit.h }, camera);
  const result = ray.intersectObjects([coat.surface, body.surface], false)[0];
  if (!result || result.object !== coat.surface) return false;
  const p = coat.surface.worldToLocal(result.point.clone());
  let id = -1,
    best = Infinity;
  for (let j = 0; j < 3; j++) {
    const vi = topology[3 * result.faceIndex + j],
      d = vector.fromArray(coat.x, 3 * vi).distanceToSquared(p);
    if (d < best) {
      id = vi;
      best = d;
    }
  }
  if (!live || !playing) goLive();
  const distance = -result.point.clone().applyMatrix4(camera.matrixWorldInverse).z;
  grip = {
    ...hit,
    id,
    x0: hit.x,
    y0: hit.y,
    scale: (2 * Math.tan((camera.fov * pi) / 360) * distance) / hit.h,
    right: new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0),
    up: new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1),
    out: new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 2),
  };
  drag = null;
  gripDisplay = null;
  worker.postMessage({ kind: 'pinch', seq, start: true, id, x: 0, y: 0, z: 0 });
  dirty = true;
  return true;
}
function moveGrip(e) {
  const p = stagePointer(e),
    g = grip;
  g.x = p.x;
  g.y = p.y;
  const x = g.scale * (p.x - g.x0),
    y = g.scale * (g.y0 - p.y);
  // Drag in the screen plane with a little lift toward the fingertips.
  const d = g.right
    .clone()
    .multiplyScalar(x)
    .addScaledVector(g.up, y)
    .addScaledVector(g.out, Math.min(0.055, 0.48 * Math.hypot(x, y)));
  worker.postMessage({ kind: 'pinch', id: g.id, seq, x: d.x, y: -d.z, z: d.y });
  drawPinch();
}
function bindCanvas() {
  function apart() {
    const [p, q] = [...fingers.values()];
    return Math.max(1, Math.hypot(p.x - q.x, p.y - q.y));
  }
  canvas.onpointerdown = (e) => {
    if (!ready) return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, stagePointer(e));
    if (fingers.size >= 2) {
      releaseGrip(true);
      gesture = { distance: apart(), zoom };
      drag = null;
      return;
    }
    if (slim() && (mode === 'wind' || mode === 'drop')) {
      $('panel').classList.add('collapsed');
      toggleCaption();
    }
    if (!beginGrip(e)) drag = [e.clientX, e.clientY, yaw, pitch];
  };
  canvas.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, stagePointer(e));
    if (gesture && fingers.size >= 2) {
      zoom = clamp((gesture.zoom * gesture.distance) / apart(), 0.3, 2);
      dirty = true;
      return;
    }
    if (grip) {
      moveGrip(e);
      return;
    }
    if (!drag) return;
    yaw = drag[2] - (e.clientX - drag[0]) * 0.008;
    pitch = clamp(drag[3] + (e.clientY - drag[1]) * 0.008, -0.18, 1.19);
    dirty = true;
  };
  const done = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    releaseGrip(e.type === 'pointercancel');
    drag = null;
    gesture = null;
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = done;
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (!grip) {
      zoom = clamp(zoom * Math.exp(0.001 * e.deltaY), 0.3, 2);
      dirty = true;
    }
  };
  window.addEventListener('blur', () => {
    releaseGrip(true);
    fingers.clear();
    drag = null;
    gesture = null;
  });
}

function handlers() {
  options(
    'modes',
    Object.keys(descriptions)
      .filter((k) => tracks[k] || k === 'wind' || (k === 'drop' && tracks.medium1))
      .map((k) => [k, descriptions[k][0], icon(k) + descriptions[k][0]]),
    '',
    (k) => select(k)
  );
  options(
    'direction',
    [
      [2, 'Left', icon('arrow', 180)],
      [1, 'Back', icon('arrow', -90)],
      [0, 'Right', icon('arrow')],
      [3, 'Front', icon('arrow', 90)],
    ],
    0,
    (k) => {
      angle = (k * pi) / 2;
      mark('direction', k);
      $('aim').textContent = ['Right', 'Back', 'Left', 'Front'][k];
      changeWind();
    }
  );
  options(
    'heights',
    [
      ['low', '0.65 m'],
      ['medium', '1.45 m'],
      ['high', '2.2 m'],
    ],
    height,
    (k) => {
      height = k;
      select('drop', false);
    }
  );
  options(
    'airChoice',
    [
      ['on', 'On'],
      ['off', 'Off'],
      ['both', 'Compare'],
    ],
    air,
    (k) => {
      if (!ready || !dropPair) return;
      air = k;
      mark('airChoice', air);
      compare = air === 'both';
      curTrack = air === 'off' ? dropPair[1] : dropPair[0];
      dirty = true;
    }
  );
  $('toggle').onclick = () => {
    $('panel').classList.toggle('collapsed');
    toggleCaption();
  };
  function check(id, status) {
    $(id).classList.toggle('active', status);
    $(id).setAttribute('aria-pressed', status);
    dirty = true;
  }
  $('wire').onclick = () => {
    wire = !wire;
    check('wire', wire);
  };
  $('strain').onclick = () => {
    stretch = !stretch;
    $('legend').hidden = !stretch;
    check('strain', stretch);
  };
  $('wind').oninput = changeWind;
  $('still').onclick = () => {
    $('wind').value = 0;
    changeWind();
  };
  $('trails').onchange = () => {
    dirty = true;
  };
  $('gust').onclick = () => {
    if (!live || !playing || blocked) goLive();
    worker.postMessage({ kind: 'gust', seq });
    $('gust').disabled = true;
  };
  $('play').onclick = () => {
    if (ready) setPlay(!playing);
  };
  $('restart').onclick = () => {
    if (mode === 'wind') {
      seq++;
      resetWind();
    }
    t = 0;
    setPlay(true);
  };
  $('review').onclick = () => {
    if (mode !== 'wind' || history.length < 3) return;
    releaseGrip(true);
    live = false;
    speed = 1;
    t = history[0].time;
    setPlay(true);
    $('live').classList.remove('active');
    $('live').textContent = blocked ? 'Reset' : 'Go live';
    $('windnote').textContent = 'Recorded wind · 1× playback';
    $('gust').disabled = false;
  };
  $('seek').oninput = (e) => {
    if (mode === 'wind') {
      live = false;
      $('live').classList.remove('active');
      $('live').textContent = blocked ? 'Reset' : 'Go live';
      $('windnote').textContent = 'Recorded wind · scrub or replay';
      $('gust').disabled = false;
    }
    t = Number(e.target.value);
    setPlay(false);
    dirty = true;
  };
  $('speed').onclick = () => {
    speed = speed === 1 ? 0.5 : speed === 0.5 ? 0.25 : 1;
    $('speed').textContent = speed + '×';
    dirty = true;
  };
  $('live').onclick = goLive;
  bindCanvas();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (mode === 'wind') {
      if (document.hidden) releaseGrip(true);
      setPlay(playing);
    }
  });
  window.addEventListener('keydown', (e) => {
    if (
      ready &&
      !e.altKey &&
      !e.metaKey &&
      !e.ctrlKey &&
      (e.code === 'ArrowRight' || e.code === 'ArrowLeft') &&
      e.target.id !== 'wind'
    ) {
      e.preventDefault();
      if (mode === 'wind') {
        live = false;
        $('live').classList.remove('active');
        $('live').textContent = blocked ? 'Reset' : 'Go live';
        $('windnote').textContent = 'Recorded wind · frame by frame';
        $('gust').disabled = false;
      }
      const samples = mode === 'wind' ? history.map((a) => a.time) : curTrack.times;
      const next =
        e.code === 'ArrowRight'
          ? samples.find((q) => q > t + 0.00001)
          : samples
              .slice()
              .reverse()
              .find((q) => q < t - 0.00001);
      if (next !== undefined) t = next;
      setPlay(false);
      dirty = true;
      return;
    }
    if (e.code === 'Space' && ready && e.target.tagName !== 'BUTTON' && e.target.type !== 'checkbox') {
      e.preventDefault();
      setPlay(!playing);
    }
  });
}
boot().catch(fail);
