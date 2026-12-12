// Freestanding single-precision cloth kernel. Coordinates are metres, Z up.
// Only the host supplies geometry and the environmental parameters.
using F = float;
struct Vec {
  F x, y, z;
  Vec operator+(Vec a) const { return {x + a.x, y + a.y, z + a.z}; }
  Vec operator-(Vec a) const { return {x - a.x, y - a.y, z - a.z}; }
  Vec operator*(F s) const { return {x * s, y * s, z * s}; }
  void operator+=(Vec a) { *this = *this + a; }
  void operator-=(Vec a) { *this = *this - a; }
  F operator[](int axis) const { return axis == 0 ? x : axis == 1 ? y : z; }
};
inline F dot(Vec a, Vec b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline Vec cross(Vec a, Vec b) {
  return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
inline F sq(Vec a) { return dot(a, a); }
inline F length(Vec a) { return __builtin_sqrtf(sq(a)); }
inline F max(F a, F b) { return a > b ? a : b; }
inline F min(F a, F b) { return a < b ? a : b; }
inline F absf(F a) { return __builtin_fabsf(a); }
inline F clamp(F a, F lo, F hi) { return min(hi, max(lo, a)); }
inline Vec unit(Vec a) { return a * (1 / max(length(a), 1e-12f)); }
inline Vec capped(Vec v, F maxSpeed) {
  return sq(v) > maxSpeed * maxSpeed ? unit(v) * maxSpeed : v;
}
inline Vec lo(Vec a, Vec b) {
  return {min(a.x, b.x), min(a.y, b.y), min(a.z, b.z)};
}
inline Vec hi(Vec a, Vec b) {
  return {max(a.x, b.x), max(a.y, b.y), max(a.z, b.z)};
}
struct Tri {
  int a, b, c;
};
struct Node {
  Vec low, high;
  int face, end;
};
struct Edge {
  F a, b, rest, bias;
};
struct Strip {
  F a, b, chord, arc, steps;
};
struct Hinge {
  F a, b, c, d, r, s, k;
};
struct Ring {
  int first, count;
};
struct Prop {
  F mass, reinforced, loft;
};
struct Contact {
  int i, a, b, c;
  F r, s, t, gap, scale, friction;
  Vec normal, base;
};
constexpr int NC = 12288, NT = 24000, NB = 65000, NF = 130000, NL = 38000,
              NS = 72000, NR = 256;
static int selfEnd;
static int n, nt, nb, nf, ne, ns, nh, nr, mode, tick, count;
static Vec cut[NC], start[NC], p[NC], old[NC], vel[NC], dv[NC], skin[NB],
    body[NB], body0[NB];
static F inv[NC], inverseKg[NC], memory[NL], lastC[NL], lastS[NL], area[NR],
    before[NR], fitArea[NR], hood[NC];
static Prop props[NC];
static Edge edges[NL];
static Strip strips[NS];
static Hinge hinges[NL];
static Ring rings[NR];
static Tri tri[NT], bodyTri[NF];
static Node clothBV[2 * NT], skinBV[2 * NF];
static int order[NF];
static Vec centers[NF];
static Contact contacts[NC * 4];
static F measures[24];
static F response = 1.f;
static F massDensity, drag, muBody, muSelf, stiffness;
extern "C" void *buffer(int i) {
  switch (i) {
  case 0:
    return cut;
  case 1:
    return tri;
  case 2:
    return props;
  case 3:
    return edges;
  case 4:
    return hinges;
  case 5:
    return strips;
  case 6:
    return rings;
  case 7:
    return start;
  case 8:
    return skin;
  case 9:
    return bodyTri;
  case 10:
    return p;
  case 11:
    return body;
  case 12:
    return measures;
  case 13:
    return vel;
  case 14:
    return area;
  default:
    return nullptr;
  }
}
static int tree(Node *t, int k, int a, int b) {
  Node &m = t[k++];
  if (b - a == 1) {
    m.face = order[a];
    m.end = k;
    return k;
  }
  Vec l = centers[order[a]], h = l;
  for (int i = a + 1; i < b; i++) {
    Vec c = centers[order[i]];
    l = lo(l, c);
    h = hi(h, c);
  }
  Vec d = h - l;
  int axis = d.x > d.y ? 0 : 1;
  if (d.z > d[axis])
    axis = 2;
  int u = a, v = b - 1, mid = (a + b) >> 1;
  while (u < v) {
    F pivot = centers[order[(u + v) >> 1]][axis];
    int i = u, j = v;
    while (i <= j) {
      while (centers[order[i]][axis] < pivot)
        i++;
      while (centers[order[j]][axis] > pivot)
        j--;
      if (i <= j) {
        int temp = order[i];
        order[i++] = order[j];
        order[j--] = temp;
      }
    }
    if (mid <= j)
      v = j;
    else if (mid >= i)
      u = i;
    else
      break;
  }
  m.face = -1;
  k = tree(t, k, a, mid);
  k = tree(t, k, mid, b);
  m.end = k;
  return k;
}
static void refit(Node *t, int size, Tri *faces, Vec *x) {
  for (int i = 2 * size - 2; i >= 0; i--) {
    Node &m = t[i];
    if (m.face >= 0) {
      Tri f = faces[m.face];
      Vec a = x[f.a], b = x[f.b], c = x[f.c];
      m.low = lo(a, lo(b, c));
      m.high = hi(a, hi(b, c));
    } else {
      Node &a = t[i + 1];
      Node &b = t[a.end];
      m.low = lo(a.low, b.low);
      m.high = hi(a.high, b.high);
    }
  }
}
static void build(Node *t, int size, Tri *faces, Vec *x) {
  if (!size)
    return;
  for (int i = 0; i < size; i++) {
    order[i] = i;
    auto f = faces[i];
    centers[i] = x[f.a] + x[f.b] + x[f.c];
  }
  tree(t, 0, 0, size);
  refit(t, size, faces, x);
}
// Closest material point, including the edges and corners of each triangle.
static F nearest(Vec x, Vec a, Vec b, Vec c, F &s, F &t) {
  Vec u = b - a, v = c - a, w = x - a;
  F uu = sq(u), uv = dot(u, v), vv = sq(v), wu = dot(w, u), wv = dot(w, v);
  F det = uu * vv - uv * uv;
  if (det < 1e-24f)
    return 1e9f;
  F q = 1 / det;
  s = (wu * vv - wv * uv) * q;
  t = (wv * uu - wu * uv) * q;
  if (s < 0 || t < 0 || s + t > 1) {
    s = clamp(wu / uu, 0, 1);
    t = 0;
    F l = sq(w - u * s), r = clamp(wv / vv, 0, 1), h = sq(w - v * r);
    if (h < l) {
      l = h;
      s = 0;
      t = r;
    }
    Vec e = v - u;
    r = clamp(dot(w - u, e) / sq(e), 0, 1);
    h = sq(w - u - e * r);
    if (h < l) {
      s = 1 - r;
      t = r;
      l = h;
    }
    return l;
  }
  return sq(w - u * s - v * t);
}
template <bool self> static void contact(int i, F margin) {
  Vec x = p[i];
  Node *t = self ? clothBV : skinBV;
  Tri *faces = self ? tri : bodyTri;
  Vec *v = self ? p : body;
  F gap = self ? .0036f : .006f + .0048f * props[i].loft;
  F best = gap + margin;
  best *= best;
  int end = t[0].end, hit = -1;
  F u = 0, w = 0;
  for (int j = 0; j < end;) {
    Node &m = t[j];
    Vec d = hi(m.low - x, x - m.high);
    if (sq(hi(d, Vec{0, 0, 0})) > best) {
      j = m.end;
      continue;
    }
    j++;
    if (m.face < 0)
      continue;
    Tri f = faces[m.face];
    if (self && (f.a == i || f.b == i || f.c == i))
      continue;
    F s, r;
    F dist = nearest(x, v[f.a], v[f.b], v[f.c], s, r);
    if (dist < best) {
      hit = m.face;
      best = dist;
      u = s;
      w = r;
    }
  }
  if (hit < 0 || best < 1e-18f)
    return;
  Tri a = faces[hit];
  F r = 1 - u - w;
  Vec delta = x - v[a.a] * r - v[a.b] * u - v[a.c] * w;
  Vec normal = unit(delta);
  F denom =
      inv[i] +
      (self ? inv[a.a] * r * r + inv[a.b] * u * u + inv[a.c] * w * w : 0.f);
  F friction = self ? muSelf
                    : (p[i].z > .46f && props[i].loft == 0
                           ? 1.1f
                           : muBody * (1 - .76f * props[i].loft));
  contacts[count++] = {i, a.a, a.b,       a.c,      r,      u,
                       w, gap, 1 / denom, friction, normal, delta};
}
static void resolve(int begin, int end, bool self, bool slip) {
  Vec *q = self ? p : body;
  for (int j = begin; j < end; j++) {
    auto &t = contacts[j];
    Vec delta = p[t.i] - q[t.a] * t.r - q[t.b] * t.s - q[t.c] * t.t;
    F depth = t.gap - dot(delta, t.normal);
    if (depth <= 0)
      continue;
    Vec push = t.normal * depth;
    if (slip) {
      Vec tangent = delta - t.base;
      tangent -= t.normal * dot(t.normal, tangent);
      push -=
          tangent * min(1, t.friction * depth / max(1.e-9f, length(tangent)));
    }
    push = push * t.scale;
    p[t.i] += push * inv[t.i];
    if (self) {
      p[t.a] -= push * (inv[t.a] * t.r);
      p[t.b] -= push * (inv[t.b] * t.s);
      p[t.c] -= push * (inv[t.c] * t.t);
    }
  }
}
static Contact backs[NB];
static int nback;
static void reverseContacts() {
  nback = 0;
  for (int i = 0; i < nb; i++) {
    Vec x = skin[i];
    F best = .013f * .013f;
    int hit = -1;
    F s = 0, r = 0;
    for (int j = 0; j < clothBV[0].end;) {
      auto &m = clothBV[j];
      Vec d = hi(m.low - x, x - m.high);
      if (sq(hi(d, {0, 0, 0})) > best) {
        j = m.end;
        continue;
      }
      ++j;
      if (m.face < 0)
        continue;
      Tri t = tri[m.face];
      F q, w;
      F dist = nearest(x, p[t.a], p[t.b], p[t.c], q, w);
      if (dist < best) {
        hit = m.face;
        best = dist;
        s = q;
        r = w;
      }
    }
    if (hit < 0 || best < 1.e-18f)
      continue;
    Tri f = tri[hit];
    F u = 1 - s - r;
    Vec delta = p[f.a] * u + p[f.b] * s + p[f.c] * r - x;
    F denom = u * u * inv[f.a] + s * s * inv[f.b] + r * r * inv[f.c];
    F gap = .006f + .0038f * props[f.a].loft;
    backs[nback++] = {i, f.a, f.b,       f.c, u,           s,
                      r, gap, 1 / denom, 0.f, unit(delta), delta};
  }
}
static void reverseResolve() {
  for (int i = 0; i < nback; i++) {
    auto &c = backs[i];
    Vec delta = p[c.a] * c.r + p[c.b] * c.s + p[c.c] * c.t - skin[c.i];
    F d = c.gap - dot(delta, c.normal);
    if (d <= 0)
      continue;
    Vec corr = c.normal * (d * c.scale);
    p[c.a] += corr * (inv[c.a] * c.r);
    p[c.b] += corr * (inv[c.b] * c.s);
    p[c.c] += corr * (inv[c.c] * c.t);
  }
}

struct Metric {
  F x, y, z;
};
static Metric chart[NT];
static void reference() {
  for (int i = 0; i < nt; i++) {
    auto [a, b, c] = tri[i];
    Vec u = cut[b] - cut[a], v = cut[c] - cut[a];
    F x = 1 / length(u), r = dot(u, v) * x * x, z = 1 / length(v - u * r);
    chart[i] = {x, -r * z, z};
  }
}
static F limit(F high, F low, bool correct) {
  F worst = 0, smallest = 100;
  for (int i = 0; i < nt; i++) {
    auto [a, b, c] = tri[i];
    auto [x, y, z] = chart[i];
    Vec u = p[b] - p[a], s = u * x, t = u * y + (p[c] - p[a]) * z;
    F A = sq(s), B = dot(s, t), D = sq(t), U = high * high, L = low * low;
    bool longer = A > U || D > U || (U - A) * (U - D) < B * B;
    bool shorter = A < L || D < L || (A - L) * (D - L) < B * B;
    if (!longer && !shorter)
      continue;
    F diff = __builtin_sqrtf((A - D) * (A - D) + 4 * B * B);
    F m = (A + D + diff) * .5f, n = (A + D - diff) * .5f;
    worst = max(worst, m);
    smallest = min(smallest, n);
    if (!correct)
      continue;
    F r = A > D ? m - D : B, h = A > D ? B : m - A;
    if (r == 0 && h == 0)
      r = 1;
    F il = 1 / __builtin_sqrtf(r * r + h * h);
    r *= il;
    h *= il;
    auto fix = [&](F q, F w, F l, F target, F k) {
      if (l < 1.e-15f)
        return;
      F gb = x * q + y * w, gc = z * w, ga = -gb - gc;
      Vec d = (s * q + t * w) *
              (k * (1 - target / __builtin_sqrtf(l)) /
               (ga * ga * inv[a] + gb * gb * inv[b] + gc * gc * inv[c]));
      p[a] -= d * (ga * inv[a]);
      p[b] -= d * (gb * inv[b]);
      p[c] -= d * (gc * inv[c]);
    };
    if (shorter)
      fix(-h, r, n, low, .92f);
    if (longer)
      fix(r, h, m, high, 1.42f);
  }
  measures[10] = __builtin_sqrtf(worst) - 1;
  measures[11] = __builtin_sqrtf(max(0, smallest));
  return measures[10];
}

static void yarn() {
  for (int k = 0; k < ne; k++) {
    const Edge e = edges[k];
    int a = e.a, b = e.b;
    Vec d = p[b] - p[a];
    F r = max(length(d), 1.e-8f);
    F ratio = r / e.rest, load = clamp((ratio - 1.009f) * 18, 0, 1);
    F gain = e.bias ? .52f + .73f * load * load : 1.15f + .21f * load * load;
    Vec dx = d * ((1 - e.rest / r) * gain * response / (inv[a] + inv[b]));
    p[a] += dx * inv[a];
    p[b] -= dx * inv[b];
  }
}
static void longRange() {
  for (int k = 0; k < ns; k++) {
    auto e = strips[k];
    int a = e.a, b = e.b;
    Vec d = p[b] - p[a];
    F r = length(d);
    F l = e.chord * (e.steps < 4 ? .916f : .79f), h = e.arc * 1.009f;
    if (r > l && r < h)
      continue;
    F gain = r > h ? 1.34f : e.steps < 4 ? .22f : .088f;
    Vec dx = d * ((1 - clamp(r, l, h) / max(1.e-9f, r)) * gain * response /
                  (inv[a] + inv[b]));
    p[a] += dx * inv[a];
    p[b] -= dx * inv[b];
  }
}
static F guards[NL];
// Resist tight inversions across a shared edge. This is measured from the
// individual cut, retaining deliberately rolled collar sections.
static void guard() {
  for (int k = 0; k < nh; k++) {
    int a = hinges[k].c, b = hinges[k].d;
    Vec v = p[b] - p[a];
    F r = sq(v);
    if (r < guards[k] * guards[k]) {
      Vec push = v * (.88f * (guards[k] / max(__builtin_sqrtf(r), 1.e-9f) - 1) /
                      (inv[a] + inv[b]));
      p[a] -= push * inv[a];
      p[b] += push * inv[b];
    }
  }
}
static void bend(bool sample) {
  for (int k = 0; k < nh; k++) {
    const auto h = hinges[k];
    int a = h.a, b = h.b, c = h.c, d = h.d;
    Vec axis = p[b] - p[a], u = p[c] - p[a], v = p[d] - p[a];
    F il = 1 / max(length(axis), 1.e-9f);
    axis = axis * il;
    F i = dot(axis, u), j = dot(axis, v);
    u -= axis * i;
    v -= axis * j;
    F ri = 1 / max(length(u), 1.e-9f), rj = 1 / max(length(v), 1.e-9f);
    u = u * ri;
    v = v * rj;
    Vec nu = cross(axis, u), nv = cross(axis, v);
    F cosine = dot(u, v), sine = dot(nu, v);
    F delta = sine * lastC[k] - cosine * lastS[k];
    if (sample) {
      if (tick == 0) {
        hinges[k].s = sine;
        hinges[k].r = cosine;
      }
      memory[k] = (.999f * memory[k] + delta) / (1 + absf(delta) * 5);
      lastC[k] = cosine;
      lastS[k] = sine;
      continue;
    }
    F error = sine * h.r - cosine * h.s;
    F sharp = max(0, 1 - cosine * h.r - sine * h.s);
    F gain = response * min(.49f, stiffness * h.k * (1 + props[a].reinforced) *
                                      (1 + 2 * sharp));
    Vec gc = nu * (-ri), gd = nv * rj, gb = (gc * i + gd * j) * (-il),
        ga = (gb + gc + gd) * (-1.f);
    F step = (error * gain + .27f * delta +
              response * .12f * clamp(memory[k] + delta, -.20f, .20f)) /
             max(1e-12f, sq(ga) * inv[a] + sq(gb) * inv[b] + sq(gc) * inv[c] +
                             sq(gd) * inv[d]);
    p[a] -= ga * (inv[a] * step);
    p[b] -= gb * (inv[b] * step);
    p[c] -= gc * (inv[c] * step);
    p[d] -= gd * (inv[d] * step);
  }
}
static F section(int k, bool apply, F spring) {
  int count = rings[k].count, first = rings[k].first;
  Vec total = {}, o = p[first];
  for (int i = 0; i < count; i++)
    total += cross(p[first + i] - o, p[first + (i + 1) % count] - o);
  F mag = length(total), a = .5f * mag;
  if (!apply || mag < 1e-9f)
    return a;
  F target = fitArea[k] * (mode == 0 ? .975f : .83f);
  F delta =
      max(0, target - a) * spring * response + max(0, before[k] - a) * .22f;
  if (delta <= 0)
    return a;
  Vec normal = total * (1 / mag), grad[96];
  F denom = 0;
  for (int i = 0; i < count; i++) {
    Vec d = p[first + (i + 1) % count] - p[first + (i + count - 1) % count];
    grad[i] = cross(d, normal) * .5f;
    denom += sq(grad[i]) * inv[first + i];
  }
  F q = delta / max(1e-10f, denom);
  for (int i = 0; i < count; i++)
    p[first + i] += grad[i] * (inv[first + i] * q);
  return a;
}
static Vec normalSum[NC];
static constexpr int GRID = 96;
static F field[GRID * GRID];
static int cell(Vec q, Vec wind) {
  int x = int((q.x * wind.y - q.y * wind.x) * 40) + 48, y = int(q.z * 40) + 48;
  return x < 0 || x >= GRID || y < 0 || y >= GRID ? -1 : y * GRID + x;
}
static void air(Vec wind, F strength, F dt, F density) {
  for (int i = 0; i < n; i++)
    dv[i] = {};
  if (density <= 0)
    return;
  // First-hit wind exposure, sampled from the actual posed garment and body.
  if (strength > .001f) {
    for (int i = 0; i < GRID * GRID; i++)
      field[i] = 100;
    for (int i = 0; i < n + (mode == 0 ? nb : 0); i++) {
      Vec q = i < n ? p[i] : body[i - n];
      int id = cell(q, wind);
      if (id >= 0)
        field[id] = min(field[id], dot(q, wind));
    }
  }
  for (int j = 0; j < nt; j++) {
    auto [a, b, c] = tri[j];
    Vec normal = cross(p[b] - p[a], p[c] - p[a]);
    F mag = length(normal);
    if (mag < 1e-10f)
      continue;
    normal = normal * (1 / mag);
    Vec center = (p[a] + p[b] + p[c]) * (1.f / 3);
    F exposed = 1;
    if (strength > .001f) {
      int id = cell(center, wind);
      if (id >= 0)
        exposed = clamp(1 - 6 * max(0, dot(center, wind) - field[id] - .03f),
                        .28f, 1);
    }
    Vec v = (vel[a] + vel[b] + vel[c]) * (1.f / 3);
    Vec relative = wind * (strength * exposed) - v;
    F normalFlow = dot(relative, normal);
    Vec force = normal * (drag * normalFlow * absf(normalFlow)) +
                relative * (.036f * length(relative));
    Vec impulse = force * (density * mag * dt / 12);
    dv[a] += impulse;
    dv[b] += impulse;
    dv[c] += impulse;
  }
}
// Near-contact edge pairs. A vertex test alone misses scissoring at hems.
struct Pair {
  int a, b, c, d;
  F s, r, scale;
  Vec axis;
};
static Pair pairs[NC * 5];
static int pairCount;
static void crossPair(int a, int b, int c, int d, F rad) {
  if (c > d) {
    int tmp = c;
    c = d;
    d = tmp;
  }
  if (a >= c || b == c || b == d || pairCount >= NC * 5)
    return;
  Vec u = p[b] - p[a], v = p[d] - p[c], x = p[c] - p[a];
  F uu = sq(u), vv = sq(v), uv = dot(u, v), xu = dot(x, u), xv = dot(x, v);
  F det = uu * vv - uv * uv;
  if (det < 1.e-17f)
    return;
  F s = (xu * vv - xv * uv) / det, r = (xu * uv - xv * uu) / det;
  if (s <= 0 || s >= 1 || r <= 0 || r >= 1)
    return;
  Vec y = u * s - v * r - x;
  if (sq(y) > rad * rad || sq(y) < 1e-18f)
    return;
  F w = inv[a] * (1 - s) * (1 - s) + inv[b] * s * s +
        inv[c] * (1 - r) * (1 - r) + inv[d] * r * r;
  pairs[pairCount++] = {a, b, c, d, s, r, 1 / w, unit(y)};
}
static void edgePairs() {
  pairCount = 0;
  F margin = .010f;
  for (int k = 0; k < ne; k++) {
    int a = edges[k].a, b = edges[k].b;
    if (a > b) {
      int tmp = b;
      b = a;
      a = tmp;
    }

    Vec m = {margin, margin, margin}, l = lo(p[a], p[b]) - m,
        h = hi(p[a], p[b]) + m;
    int j = 0;
    while (j < clothBV[0].end) {
      auto &node = clothBV[j];
      Vec d = hi(l - node.high, node.low - h);
      if (d.x > 0 || d.y > 0 || d.z > 0) {
        j = node.end;
        continue;
      }
      j++;
      if (node.face < 0)
        continue;
      auto f = tri[node.face];
      crossPair(a, b, f.a, f.b, margin);
      crossPair(a, b, f.b, f.c, margin);
      crossPair(a, b, f.c, f.a, margin);
    }
  }
}
static void separate() {
  for (int k = 0; k < pairCount; k++) {
    auto [a, b, c, d, s, r, w, n] = pairs[k];
    Vec v = p[a] * (1 - s) + p[b] * s - p[c] * (1 - r) - p[d] * r;
    F penetration = (.00172f + .00188f * response) - dot(v, n);
    if (penetration <= 0)
      continue;
    Vec corr = n * (penetration * w);
    p[a] += corr * ((1 - s) * inv[a]);
    p[b] += corr * (s * inv[b]);
    p[c] -= corr * ((1 - r) * inv[c]);
    p[d] -= corr * (r * inv[d]);
  }
}

static F floorZ;
static Vec hold[NC];
static int holds[768], holdCount;
static void plane() {
  if (mode == 0)
    return;
  for (int i = 0; i < n; i++) {
    F depth = floorZ + .003f - p[i].z;
    if (depth <= 0)
      continue;
    p[i].z += depth;
    Vec slip = p[i] - old[i];
    slip.z = 0;
    p[i] -= slip * min(1, .52f * depth / max(length(slip), 1.e-9f));
  }
  for (int j = 0; j < holdCount; j++)
    p[holds[j]] = hold[holds[j]];
}
static void calculate() {
  Vec center = {};
  F low = 100, high = -100, speed = 0;
  for (int i = 0; i < n; i++) {
    center += p[i];
    low = min(low, p[i].z);
    high = max(high, p[i].z);
    speed += length(vel[i]);
  }
  center = center * (1.f / n);
  measures[0] = center.x;
  measures[1] = center.y;
  measures[2] = center.z;
  measures[3] = low - floorZ;
  measures[4] = high - low;
  measures[5] = speed / n;
  measures[6] = count;
  F loss = 1, sum = 0, peak = 0;
  for (int i = 0; i < nr; i++) {
    area[i] = section(i, false, 0);
    F ratio = area[i] / max(1.e-12f, fitArea[i]);
    loss = min(loss, ratio);
    sum += ratio;
  }
  for (int k = 0; k < ne; k++) {
    Edge e = edges[k];
    peak = max(peak, length(p[int(e.a)] - p[int(e.b)]) / e.rest - 1.f);
  }
  measures[7] = loss;
  measures[8] = sum / max(1, nr);
  measures[9] = peak;
}
extern "C" int init(int points, int faces, int lines, int dihedrals, int paths,
                    int ringsCount, int bodyPoints, int bodyFaces, F density,
                    F coefficient, F skinMu, F clothMu, F bendK) {
  if (points < 3 || points > NC || faces < 1 || faces > NT || lines > NL ||
      dihedrals > NL || paths > NS || ringsCount > NR || bodyPoints > NB ||
      bodyFaces > NF)
    return 0;
  n = points;
  nt = faces;
  ne = lines;
  nh = dihedrals;
  ns = paths;
  nr = ringsCount;
  nb = bodyPoints;
  nf = bodyFaces;
  massDensity = density;
  drag = coefficient;
  muBody = skinMu;
  muSelf = clothMu;
  stiffness = bendK;
  for (int i = 0; i < nb; i++)
    body[i] = skin[i];
  for (int i = 0; i < n; i++) {
    p[i] = cut[i];
    inverseKg[i] =
        1 / max(1e-8f, props[i].mass * (1 + .55f * props[i].reinforced));
    inv[i] = clamp(inverseKg[i] * .00008f, .35f, 2.f);
  }
  for (int i = 0; i < nh; i++)
    guards[i] = .72f * length(cut[int(hinges[i].c)] - cut[int(hinges[i].d)]);
  reference();
  build(clothBV, nt, tri, p);
  build(skinBV, nf, bodyTri, skin);
  for (int i = 0; i < nr; i++) {
    if (rings[i].count < 4 || rings[i].count > 96 || rings[i].first < 0 ||
        rings[i].first + rings[i].count > n)
      return 0;
    fitArea[i] = section(i, false, 0);
  }
  return 1;
}
// A pinch is a distributed, damped force on a small patch of material.
// Propagation follows actual pattern edges, so the fingers do not also grab
// a facing layer on the far side of a cuff, a collar or an open front.
static int pick = -1, pinchIDs[256], pinchCount = 0;
static F frac[256], distanceToPinch[NC];
static Vec anchor, goal;
static F appliedForce;
extern "C" void pinch(int id, F x, F y, F z) {
  if (id < 0 || id >= n) {
    pick = -1;
    pinchCount = 0;
    appliedForce = 0;
    return;
  }
  if (id != pick) {
    pick = id;
    pinchCount = 0;
    anchor = p[id];
    for (int i = 0; i < n; i++)
      distanceToPinch[i] = 10.f;
    distanceToPinch[id] = 0;
    F radius = .053f;
    for (int layer = 0; layer < 9; layer++) {
      bool changed = false;
      for (int j = 0; j < ne; j++) {
        auto e = edges[j];
        int a = e.a, b = e.b;
        F u = distanceToPinch[a], v = distanceToPinch[b];
        if (u + e.rest < min(radius, v)) {
          distanceToPinch[b] = u + e.rest;
          changed = true;
        }
        if (v + e.rest < min(radius, u)) {
          distanceToPinch[a] = v + e.rest;
          changed = true;
        }
      }
      if (!changed)
        break;
    }
    F mass = 0;
    for (int i = 0; i < n && pinchCount < 256; i++) {
      F u = distanceToPinch[i] / radius;
      if (u >= 1)
        continue;
      F w = (1 - u * u) * (1 - u * u) / inverseKg[i];
      mass += w;
      frac[pinchCount] = w;
      pinchIDs[pinchCount++] = i;
    }
    for (int j = 0; j < pinchCount; j++)
      frac[j] /= max(mass, 1.e-9f);
  }
  goal = anchor + capped({x, y, z}, .31f);
}
static void tension(F dt) {
  if (pick < 0)
    return;
  Vec v = {};
  for (int k = 0; k < pinchCount; k++)
    v += vel[pinchIDs[k]] * frac[k];
  // Force, never a positional override. Allow the grip to slip away from the
  // pointer under heavy load. Bound velocity transfer at a tiny contact patch.
  Vec force = capped((goal - p[pick]) * 19.f - v * .34f, 1.6f);
  appliedForce = 0;
  for (int k = 0; k < pinchCount; k++) {
    int i = pinchIDs[k];
    Vec change = capped(force * (frac[k] * inverseKg[i] * dt), .53f);
    appliedForce += length(change) / (inverseKg[i] * dt);
    vel[i] += change;
  }
}

extern "C" void reset(int which, F height, F cosine, F sine, F vx, F vy,
                      F spin) {
  pinch(-1, 0, 0, 0);
  mode = which;
  tick = 0;
  holdCount = 0;
  count = 0;
  floorZ = -.951f;
  for (int i = 0; i < nb; i++)
    body[i] = skin[i];
  F bottom = 1.e4f;
  for (int i = 0; i < n; i++) {
    Vec q = start[i];
    if (mode == 1) {
      q -= Vec{0, 0, .26f};
      q = {q.x, q.y * cosine - q.z * sine, q.z * cosine + q.y * sine};
    }
    p[i] = q;
    vel[i] = mode == 1 ? Vec{vx - spin * q.y, vy + spin * q.x, 0} : Vec{};
    bottom = min(bottom, q.z);
  }
  if (mode == 1)
    for (int i = 0; i < n; i++)
      p[i].z += height + floorZ - bottom;
  if (mode == 2) {
    // The rack clamps a band, not just two corner vertices.
    for (int i = 0; i < n && holdCount < 768; i++) {
      Vec v = start[i];
      if (v.z > .515f && absf(v.x) < .26f) {
        holds[holdCount++] = i;
        hold[i] = v;
      }
    }
  }
  for (int i = 0; i < nh; i++) {
    memory[i] = lastC[i] = lastS[i] = 0;
  }
  bend(true);
  refit(clothBV, nt, tri, p);
  calculate();
}
extern "C" void step(F wx, F wy, F wind, F airDensity, F dt, int iters) {
  tick++;
  // On a retry the same time interval has more internal solves. Scale elastic
  // correction with the square of the smaller step. Hard safety does not
  // change.
  response = min(1.f, (dt * 300.f) * (dt * 300.f));
  int period = mode == 1 ? 2 : (tick < 80 ? 3 : 5);
  if ((tick - 1) % period == 0) {
    count = 0;
    refit(clothBV, nt, tri, p);
    for (int i = 0; i < n; i++)
      contact<true>(i, .0038f);
    selfEnd = count;
    edgePairs();
    if (mode == 0)
      reverseContacts();
    if (mode == 0)
      for (int i = 0; i < n; i++)
        contact<false>(i, .012f);
  } else {
    for (int j = 0; j < count; j++) {
      auto &t = contacts[j];
      Vec *v = j < selfEnd ? p : body;
      t.base = p[t.i] - v[t.a] * t.r - v[t.b] * t.s - v[t.c] * t.t;
    }
  }
  for (int k = 0; k < nr; k++)
    before[k] = section(k, false, 0);
  bend(true);
  air({wx, wy, 0}, wind, dt, airDensity);
  tension(dt);
  for (int i = 0; i < n; i++) {
    old[i] = p[i];
    F damping = 1 / (1 + dt * (mode == 1 ? .025f : 6.8f));
    vel[i] = vel[i] * damping + capped(dv[i] * inverseKg[i], 1.15f);
    vel[i].z -= 9.81f * dt;
    p[i] += vel[i] * dt;
  }
  for (int j = 0; j < iters; j++) {
    if (j == 0 && response < .99f) {
      for (int i = 0; i < count; i++)
        contacts[i].gap = min(contacts[i].gap, .0028f + response * .012f);
      for (int i = 0; i < nback; i++)
        backs[i].gap = min(backs[i].gap, .0028f + response * .012f);
    }
    if (j < iters / 2 && j % 5 == 0)
      bend(false);
    if (j < iters / 2 && j % 3 == 0)
      longRange();
    if (j < iters / 2 && j % 3 == 0)
      for (int k = 0; k < nr; k++)
        section(k, true, mode == 0 ? .33f : mode == 2 ? .12f : .035f);
    if (j < iters / 2)
      yarn();
    else
      limit(1.031f, .885f, true);
    if (j % 3 == 0)
      guard();
    resolve(0, selfEnd, true, j < iters * 2 / 3);
    resolve(selfEnd, count, false, j < iters - 1);
    if (mode == 0)
      reverseResolve();
    separate();
    plane();
  }
  // At display boundaries, tighten residual peak deformation without changing
  // the speed of the clock or interpolating precomputed wind responses.
  if (tick % 10 == 0) {
    for (int j = 0; j < 95; j++) {
      F residual = limit(1.042f, .873f, true);
      resolve(0, selfEnd, true, false);
      resolve(selfEnd, count, false, false);
      if (mode == 0)
        reverseResolve();
      separate();
      plane();
      if (residual <= .055f && measures[11] > .854f)
        break;
    }
  }
  for (int i = 0; i < n; i++)
    vel[i] = capped((p[i] - old[i]) * (1 / dt), 16.f);
  for (int k = 0; k < ne; k++) {
    Edge e = edges[k];
    int a = e.a, b = e.b;
    Vec transfer = (vel[b] - vel[a]) * (.29f / (inv[a] + inv[b]));
    vel[a] += transfer * inv[a];
    vel[b] -= transfer * inv[b];
  }
  calculate();
  measures[14] = appliedForce;
}

#include "sweep.hpp"
