#include "physics.cpp"
inline V cross(V a, V b) { return a.yzx * b.zxy - a.zxy * b.yzx; }
struct Moving {
  V p[3], q[3];
  Box box() const {
    V l = low(p[0], q[0]), h = high(p[0], q[0]);
    for (int i = 1; i < 3; i++) {
      l = low(l, low(p[i], q[i]));
      h = high(h, high(p[i], q[i]));
    }
    return {l, h};
  }
};
inline double minimum(V d) { return min(d.x, min(d.y, d.z)); }
inline double maximum(V d) { return max(d.x, max(d.y, d.z)); }
inline V project(const V *p, V n) {
  return {dot(p[0], n), dot(p[1], n), dot(p[2], n)};
}
bool clearPair(const Moving &a, const Moving &b, double gap, int depth) {
  auto axis = [&](V n) {
    double r = gap * len(n);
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
    a0.q[i] = a1.p[i] = (a.p[i] + a.q[i]) * .5;
    b0.q[i] = b1.p[i] = (b.p[i] + b.q[i]) * .5;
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
    l.q[i] = r.p[i] = (a.p[i] + a.q[i]) * .5;
    m.q[i] = n.p[i] = (b.p[i] + b.q[i]) * .5;
  }
  auto area = [](const V *v) { return cross(v[1] - v[0], v[2] - v[0]); };
  V x = area(l.q), y = area(m.q);
  if (sq(x) < 1.e-24 || sq(y) < 1.e-24)
    return false;
  V axis = x / len(x) - y / len(y);
  auto side = [&](const Moving &f, V mid, double sign) {
    double start = sign * dot(area(f.p), axis),
           end = sign * dot(area(f.q), axis);
    return min({start, end, 2 * sign * dot(mid, axis) - .5 * (start + end)}) >
           1.e-12;
  };
  if (side(a, x, 1) && side(b, y, -1))
    return true;
  return depth > 0 && hinge(l, m, depth - 1) && hinge(r, n, depth - 1);
}
extern "C" void verify(int nc, Point *cc, int nf, Tri *cf, int nb, Point *bb,
                       int nt, Tri *bf, int frames, double gap, int *result) {
  Tree cloth, body;
  vector<V> p(nc + nb), q(nc + nb);
  for (int k = 0; k < frames; k++) {
    for (int i = 0; i < nc; i++)
      q[i] = cc[k * nc + i];
    for (int i = 0; i < nb; i++)
      q[nc + i] = bb[k * nb + i];
    if (!k) {
      p = q;
      cloth.init(cf, nf, 0, p);
      body.init(bf, nt, nc, p);
    }
    auto moving = [&](Tri t) {
      return Moving{{p[t.a], p[t.b], p[t.c]}, {q[t.a], q[t.b], q[t.c]}};
    };
    for (auto tree : {&cloth, &body}) {
      for (int i = int(tree->nodes.size()) - 1; i >= 0; --i) {
        Node &n = tree->nodes[i];
        if (n.idx >= 0)
          n.box = moving(tree->tri[n.idx]).box();
        else {
          Box &a = tree->nodes[n.l].box, &b = tree->nodes[n.r].box;
          n.box = {low(a.lo, b.lo), high(a.hi, b.hi)};
        }
      }
    }
    for (int i = 0; i < nf; i++) {
      Tri t = cf[i];
      Moving a = moving(t);
      Box box = a.box().expand(gap);
      auto check = [&](Tri b, int j) {
        bool self = b.a < nc;
        if (self && j <= i)
          return;
        bool ok = false;
        int shared[3], count = 0, otherA = -1, otherB = -1;
        if (self) {
          for (int z : {t.a, t.b, t.c}) {
            if (z == b.a || z == b.b || z == b.c)
              shared[count++] = z;
            else
              otherA = z;
          }
        }
        if (count == 0)
          ok = clearPair(a, moving(b), gap, 8);
        if (count == 1) {
          auto edge = [&](Tri f) {
            int x = f.a == shared[0] ? f.b : f.a,
                y = f.c == shared[0] ? f.b : f.c;
            return moving(Tri{x, y, x});
          };
          ok = clearPair(edge(t), moving(b), 1.e-7, 8) &&
               clearPair(a, edge(b), 1.e-7, 8);
        }
        if (count == 2) {
          for (int z : {b.a, b.b, b.c})
            if (z != shared[0] && z != shared[1])
              otherB = z;
          ok = hinge(moving(Tri{shared[0], shared[1], otherA}),
                     moving(Tri{shared[0], shared[1], otherB}), 8);
        }
        if (!ok) {
          int *r = result + 6 * k + 3 * int(self);
          r[0]++;
          r[1] = i;
          r[2] = j;
        }
      };
      cloth.query(0, box, check);
      body.query(0, box, check);
    }
    swap(p, q);
  }
}
