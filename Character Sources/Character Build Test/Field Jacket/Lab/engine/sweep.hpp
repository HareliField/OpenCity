using V = Vec;
struct Moving {
  V p[3], q[3];
};
inline F minimum(V d) { return min(d.x, min(d.y, d.z)); }
inline F maximum(V d) { return max(d.x, max(d.y, d.z)); }
inline V project(const V *p, V n) {
  return {dot(p[0], n), dot(p[1], n), dot(p[2], n)};
}
bool clearPair(const Moving &a, const Moving &b, F gap, int depth) {
  auto axis = [&](V n) {
    F r = gap * length(n);
    V x = project(a.p, n), y = project(b.p, n);
    if (maximum(x) + r < minimum(y))
      return maximum(project(a.q, n)) + r < minimum(project(b.q, n));
    if (maximum(y) + r < minimum(x))
      return maximum(project(b.q, n)) + r < minimum(project(a.q, n));
    return false;
  };
  Moving a0 = a, a1 = a, b0 = b, b1 = b;
  V u[3], v[3];
  for (int i = 0; i < 3; i++) {
    a0.q[i] = a1.p[i] = (a.p[i] + a.q[i]) * .5f;
    b0.q[i] = b1.p[i] = (b.p[i] + b.q[i]) * .5f;
  }
  for (int i = 0; i < 3; i++) {
    u[i] = a0.q[i] - a0.q[(i + 1) % 3];
    v[i] = b0.q[i] - b0.q[(i + 1) % 3];
  }
  V na = cross(u[0], u[1]), nb = cross(v[0], v[1]);
  if (axis(na) || axis(nb))
    return true;
  for (V x : u)
    for (V y : v)
      if (axis(cross(x, y)))
        return true;
  for (int i = 0; i < 3; i++)
    if (axis(cross(na, u[i])) || axis(cross(nb, v[i])))
      return true;
  if (depth == 0)
    return false;
  return clearPair(a0, b0, gap, depth - 1) && clearPair(a1, b1, gap, depth - 1);
}
// Adjacent faces necessarily touch. Opposite edges must remain clear when
// sharing one vertex. For a common edge, find a plane through the moving edge
// separating both third vertices. Bound quadratic oriented areas by their
// Bernstein coefficients, bisecting time if no single direction works.
bool hinge(Moving a, Moving b, int depth) {
  Moving l = a, r = a, m = b, n = b;
  for (int i = 0; i < 3; i++) {
    l.q[i] = r.p[i] = (a.p[i] + a.q[i]) * .5f;
    m.q[i] = n.p[i] = (b.p[i] + b.q[i]) * .5f;
  }
  auto area = [](const V *v) { return cross(v[1] - v[0], v[2] - v[0]); };
  V x = area(l.q), y = area(m.q);
  if (sq(x) < 1.e-24 || sq(y) < 1.e-24)
    return false;
  V axis = unit(x) - unit(y);
  auto side = [&](const Moving &f, V mid, F sign) {
    F start = sign * dot(area(f.p), axis), end = sign * dot(area(f.q), axis);
    return min(min(start, end),
               2 * sign * dot(mid, axis) - .5f * (start + end)) > 1.e-12;
  };
  if (side(a, x, 1) && side(b, y, -1))
    return true;
  return depth > 0 && hinge(l, m, depth - 1) && hinge(r, n, depth - 1);
}
static V saved[NC], savedVelocity[NC];
static F savedMemory[NL], savedCos[NL], savedSin[NL];
static int savedTick;
static Moving movement(Tri t) {
  return Moving{{saved[t.a], saved[t.b], saved[t.c]}, {p[t.a], p[t.b], p[t.c]}};
}
static bool safeNeighbor(Tri t, Tri b, const Moving &a) {
  int shared[3], common = 0, otherA = -1, otherB = -1;
  for (int k = 0; k < 3; k++) {
    int z = k == 0 ? t.a : k == 1 ? t.b : t.c;
    if (z == b.a || z == b.b || z == b.c)
      shared[common++] = z;
    else
      otherA = z;
  }
  if (common == 0)
    return clearPair(a, movement(b), .001f, 5);
  if (common == 1) {
    auto edge = [&](Tri f) {
      int x = f.a == shared[0] ? f.b : f.a, y = f.c == shared[0] ? f.b : f.c;
      return movement({x, y, x});
    };
    return clearPair(edge(t), movement(b), .000003f, 4) &&
           clearPair(a, edge(b), .000003f, 4);
  }
  if (common != 2)
    return false;
  otherB = (b.a != shared[0] && b.a != shared[1])   ? b.a
           : (b.b != shared[0] && b.b != shared[1]) ? b.b
                                                    : b.c;
  return hinge(movement({shared[0], shared[1], otherA}),
               movement({shared[0], shared[1], otherB}), 5);
}
static int audit() {
  // Test each published linear segment, including swept broad-phase boxes.
  for (int i = 2 * nt - 2; i >= 0; i--) {
    Node &m = clothBV[i];
    if (m.face >= 0) {
      Tri t = tri[m.face];
      m.low = lo(lo(p[t.a], lo(p[t.b], p[t.c])),
                 lo(saved[t.a], lo(saved[t.b], saved[t.c])));
      m.high = hi(hi(p[t.a], hi(p[t.b], p[t.c])),
                  hi(saved[t.a], hi(saved[t.b], saved[t.c])));
    } else {
      Node &a = clothBV[i + 1];
      Node &b = clothBV[a.end];
      m.low = lo(a.low, b.low);
      m.high = hi(a.high, b.high);
    }
  }
  const Vec gap = {.001f, .001f, .001f};
  for (int i = 0; i < nt; i++) {
    auto t = tri[i];
    auto a = movement(t);
    Vec l = lo(lo(p[t.a], lo(p[t.b], p[t.c])),
               lo(saved[t.a], lo(saved[t.b], saved[t.c]))) -
            gap;
    Vec h = hi(hi(p[t.a], hi(p[t.b], p[t.c])),
               hi(saved[t.a], hi(saved[t.b], saved[t.c]))) +
            gap;
    for (int j = 0; j < clothBV[0].end;) {
      auto &m = clothBV[j];
      Vec d = hi(l - m.high, m.low - h);
      if (d.x > 0 || d.y > 0 || d.z > 0) {
        j = m.end;
        continue;
      }
      ++j;
      if (m.face <= i)
        continue;
      if (!safeNeighbor(t, tri[m.face], a)) {
        measures[12] = i;
        measures[13] = m.face;
        return 2;
      }
    }
    if (mode != 0)
      continue;
    for (int j = 0; j < skinBV[0].end;) {
      auto &m = skinBV[j];
      Vec d = hi(l - m.high, m.low - h);
      if (d.x > 0 || d.y > 0 || d.z > 0) {
        j = m.end;
        continue;
      }
      ++j;
      if (m.face < 0)
        continue;
      auto f = bodyTri[m.face];
      Moving b = {{body[f.a], body[f.b], body[f.c]},
                  {body[f.a], body[f.b], body[f.c]}};
      if (!clearPair(a, b, .001f, 5)) {
        measures[12] = i;
        measures[13] = m.face;
        return 1;
      }
    }
  }
  return 0;
}
extern "C" void checkpoint() {
  savedTick = tick;
  for (int k = 0; k < n; k++) {
    saved[k] = p[k];
    savedVelocity[k] = vel[k];
  }
  for (int k = 0; k < nh; k++) {
    savedMemory[k] = memory[k];
    savedCos[k] = lastC[k];
    savedSin[k] = lastS[k];
  }
}
// A rapid change of local orientation may lose area between two legal poses.
// Limit only the change in the material map, so pure translation is unaffected.
static F regulate(bool apply) {
  F peak = 0;
  for (int i = 0; i < nt; i++) {
    auto [a, b, c] = tri[i];
    auto [x, y, z] = chart[i];
    Vec move = p[a] - saved[a], u = p[b] - saved[b] - move,
        v = p[c] - saved[c] - move;
    Vec d = u * x, e = u * y + v * z;
    F A = sq(d), B = dot(d, e), D = sq(e), cap = .235f;
    if (A + D < cap * cap)
      continue;
    F eigen = .5f * (A + D + __builtin_sqrtf((A - D) * (A - D) + 4 * B * B));
    peak = max(peak, eigen);
    if (!apply || eigen <= cap * cap)
      continue;
    F r = A > D ? eigen - D : B, h = A > D ? B : eigen - A;
    if (r == 0 && h == 0)
      r = 1;
    F m = 1 / __builtin_sqrtf(r * r + h * h);
    r *= m;
    h *= m;
    F gb = x * r + y * h, gc = z * h, ga = -gb - gc;
    Vec corr = (d * r + e * h) *
               (1.1f * (1 - cap / __builtin_sqrtf(eigen)) /
                (ga * ga * inv[a] + gb * gb * inv[b] + gc * gc * inv[c]));
    p[a] -= corr * (ga * inv[a]);
    p[b] -= corr * (gb * inv[b]);
    p[c] -= corr * (gc * inv[c]);
  }
  return __builtin_sqrtf(peak);
}

struct Gram {
  F a, b, d;
};
static Gram gram(Vec s, Vec t) { return {sq(s), dot(s, t), sq(t)}; }
static bool enough(Gram x) {
  F r = x.a - .8501f * .8501f, t = x.d - .8501f * .8501f;
  return r > 0 && t > 0 && r * t > x.b * x.b;
}
static Gram half(Gram x, Gram y) {
  return {(x.a + y.a) * .5f, (x.b + y.b) * .5f, (x.d + y.d) * .5f};
}
static bool inside(Gram a, Gram m, Gram b, int depth) {
  if (enough(m))
    return true;
  if (!depth)
    return false;
  Gram first = half(a, m), last = half(m, b), center = half(first, last);
  return enough(center) && inside(a, first, center, depth - 1) &&
         inside(center, last, b, depth - 1);
}
static bool stable() {
  for (int k = 0; k < nt; k++) {
    auto [a, b, c] = tri[k];
    auto [x, y, z] = chart[k];
    Vec u = p[b] - p[a], v = saved[b] - saved[a];
    Vec s = u * x, t = u * y + (p[c] - p[a]) * z, r = v * x,
        h = v * y + (saved[c] - saved[a]) * z;
    Gram left = gram(s, t), right = gram(r, h);
    Gram mix = {dot(s, r), .5f * (dot(s, h) + dot(r, t)), dot(t, h)};
    if (!enough(left) || !enough(right) || !inside(left, mix, right, 5))
      return false;
  }
  return true;
}

extern "C" int accept() {
  if (regulate(false) > .25f) {
    for (int j = 0; j < 62; j++) {
      F motion = regulate(true);
      F excess = limit(1.043f, .889f, true);
      resolve(0, selfEnd, true, false);
      resolve(selfEnd, count, false, false);
      if (mode == 0)
        reverseResolve();
      separate();
      plane();
      if (motion < .242f && excess < .055f && measures[11] > .87f)
        break;
    }
  }

  limit(1, .99999f, false);
  // If the large working gaps conflict with strain limits in a pinched fold,
  // re-project using the smaller safety buffer and previously accepted normals.
  // Never show the result until the swept test below succeeds.
  if (measures[10] > .058f || measures[11] < .855f || !stable()) {
    for (int j = 0; j < count; j++)
      contacts[j].gap = min(contacts[j].gap, .00275f);
    for (int j = 0; j < nback; j++)
      backs[j].gap = min(backs[j].gap, .00275f);
    for (int i = 0; i < 120; i++) {
      F err = limit(1.046f, .904f, true);
      if (i % 2 == 0)
        regulate(true);
      resolve(0, selfEnd, true, false);
      resolve(selfEnd, count, false, false);
      if (mode == 0)
        reverseResolve();
      separate();
      plane();
      if (i > 8 && err < .052f && measures[11] > .889f)
        break;
    }
    limit(1, .99999f, false);
  }
  // The squared length of each material direction is quadratic over
  // the recorded segment. Bound the minimum even between saved samples.
  int failure = !(measures[10] <= .05995f && measures[11] >= .85f && stable())
                    ? 3
                    : audit();
  if (failure == 0)
    return 0;
  tick = savedTick;
  for (int k = 0; k < n; k++) {
    p[k] = saved[k];
    vel[k] = savedVelocity[k] * .4f;
  }
  for (int k = 0; k < nh; k++) {
    memory[k] = savedMemory[k];
    lastC[k] = savedCos[k];
    lastS[k] = savedSin[k];
  }
  calculate();
  return failure;
}
