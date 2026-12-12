// Locomotion mode uses pressure-limited yoke friction and damping relative
// to the panel translation. The integer is the last fitting tick without
// transport. During an arm-only study the pelvis remains stationary.
#ifndef FABRIC_TRANSPORT
#define FABRIC_TRANSPORT 0
#endif
// All coordinates in metres. The first nc vertices are dynamic, the rest
// kinematic.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <map>
#include <set>
#include <vector>
// Select an offline test at compile time. The interactive wind worker
// has its own lower latency implementation in Lab/engine.
#ifndef FABRIC_DROP
#define FABRIC_DROP 0
#define FABRIC_FLOOR 0
#define FABRIC_AIR 1.0
#endif
using namespace std;
// The default build retains the fitted field jacket pattern. The portable
// builder supplies numeric material constants for other fitted garments.
#ifndef FABRIC_GENERIC
#define FABRIC_GENERIC 0
#define FABRIC_PAIRS 1
#define FABRIC_DRAG 1.14
#define FABRIC_MASS 0.34
#define FABRIC_BEND 0.019
#define FABRIC_SKIN 0.32
#define FABRIC_SELF 0.36
#endif
using V = double __attribute__((ext_vector_type(3)));
struct Point {
  double x, y, z;
  operator V() const { return {x, y, z}; }
};
inline double dot(V a, V b) {
  V d = a * b;
  return d.x + d.y + d.z;
}
inline double sq(V a) { return dot(a, a); }
inline double len(V a) { return sqrt(sq(a)); }
inline V low(V a, V b) { return __builtin_elementwise_min(a, b); }
inline V high(V a, V b) { return __builtin_elementwise_max(a, b); }
struct Box {
  V lo, hi;
  Box expand(double r) const { return {lo - r, hi + r}; }
  bool hits(const Box &b) const {
    V d = high(lo - b.hi, b.lo - hi);
    return d.x <= 0 && d.y <= 0 && d.z <= 0;
  }
};
struct Tri {
  int a, b, c;
};
struct Node {
  Box box;
  int l = -1, r = -1, idx = -1;
};
struct Tree {
  vector<Node> nodes;
  vector<Tri> tri;
  vector<int> order;
  vector<unsigned char> owned;
  int build(int l, int r, const vector<V> &centers) {
    int i = nodes.size();
    nodes.emplace_back();
    if (r - l == 1) {
      nodes[i].idx = order[l];
      return i;
    }
    V lo = centers[order[l]], hi = lo;
    for (int j = l + 1; j < r; j++) {
      V v = centers[order[j]];
      lo = low(lo, v);
      hi = high(hi, v);
    }
    V d = hi - lo;
    int axis = d.x > d.y ? 0 : 1;
    if (d.z > d[axis])
      axis = 2;
    int mid = (l + r) / 2;
    nth_element(
        order.begin() + l, order.begin() + mid, order.begin() + r,
        [&](int a, int b) { return centers[a][axis] < centers[b][axis]; });
    int a = build(l, mid, centers), b = build(mid, r, centers);
    nodes[i].l = a;
    nodes[i].r = b;
    return i;
  }
  void init(Tri *f, int n, int offset, const vector<V> &p) {
    vector<V> centers;
    for (int i = 0; i < n; i++) {
      Tri t = {f[i].a + offset, f[i].b + offset, f[i].c + offset};
      tri.push_back(t);
      order.push_back(i);
      centers.push_back(p[t.a] + p[t.b] + p[t.c]);
    }
    // Visit each undirected edge once. A cuff or lapel has no reverse
    // triangle, so keeping only ascending edges would miss half its rim.
    set<pair<int, int>> directed;
    for (auto [a, b, c] : tri) {
      directed.emplace(a, b);
      directed.emplace(b, c);
      directed.emplace(c, a);
    }
    auto keep = [&](int a, int b) { return a < b || !directed.count({b, a}); };
    for (auto [a, b, c] : tri)
      owned.push_back(keep(a, b) + 2 * keep(b, c) + 4 * keep(c, a));
    build(0, n, centers);
  }
  void refit(const vector<V> &p) {
    for (int i = int(nodes.size()) - 1; i >= 0; --i) {
      Node &n = nodes[i];
      if (n.idx >= 0) {
        auto [a, b, c] = tri[n.idx];
        n.box = {low(p[a], low(p[b], p[c])), high(p[a], high(p[b], p[c]))};
      } else {
        Box &a = nodes[n.l].box, &b = nodes[n.r].box;
        n.box = {low(a.lo, b.lo), high(a.hi, b.hi)};
      }
    }
  }
  template <class Fn> void query(int i, const Box &b, Fn &fn) const {
    auto &n = nodes[i];
    if (!b.hits(n.box))
      return;
    if (n.idx >= 0) {
      fn(tri[n.idx], n.idx);
      return;
    }
    query(n.l, b, fn);
    query(n.r, b, fn);
  }
};
struct Link {
  int a, b;
  double rest;
  bool bias = false;
};
struct Contact {
  int a, b, c, d;
  double A, B, C, D, inv, gap;
  V n, initial;
#if FABRIC_TRANSPORT
  double load = 0;
  bool supported = false;
  V tangent = {0, 0, 0};
#endif
  V delta(const vector<V> &p) const {
    return p[a] * A + p[b] * B + p[c] * C + p[d] * D;
  }
};
struct Sim {
  vector<V> p, prev, vel;
  vector<double> mobility;
  vector<Contact> contacts;
#if FABRIC_TRANSPORT
  vector<unsigned char> yokeMask;
  bool carrying = false;
#endif
  vector<Link> stretch, bend;
  Tree cloth, body;
  int nc;
  double nearGap = .013, bodyGap = .005, selfGap = FABRIC_DROP ? .0068 : .0045;
  void contact(int a, int b, int c, int d, double A, double B, double C,
               double D, bool self) {
    Contact t = {a, b, c, d, A, B, C, D};
    V v = t.delta(p);
    double s = sq(v);
    if (s > nearGap * nearGap || s < 1e-24)
      return;
    t.initial = v;
    t.n = v / sqrt(s);
    double mass = (a < nc ? mobility[a] * A * A : 0) +
                  (b < nc ? mobility[b] * B * B : 0) +
                  (c < nc ? mobility[c] * C * C : 0) +
                  (d < nc ? mobility[d] * D * D : 0);
    if (mass < 1e-10)
      return;
    t.inv = 1 / mass;
    double sleeve =
        loft.empty() ? 0. : max({loft[a], loft[b], loft[c], loft[d]});
    t.gap = self ? selfGap : bodyGap + .0059 * sleeve;
#if FABRIC_TRANSPORT
    t.supported = carrying && !self && (a < nc ? t.n.z : -t.n.z) > .24 &&
                  (yokeMask[a] || yokeMask[b] || yokeMask[c] || yokeMask[d]);
#endif
    contacts.push_back(t);
  }
  void pointTri(int i, Tri t, bool self) {
    auto [a, b, c] = t;
    if (i == a || i == b || i == c)
      return;
    V x = p[i] - p[a], u = p[b] - p[a], v = p[c] - p[a];
    double uu = sq(u), uv = dot(u, v), vv = sq(v), xu = dot(x, u),
           xv = dot(x, v);
    double det = uu * vv - uv * uv;
    if (det <= 1e-26)
      return;
    double s = (xu * vv - xv * uv) / det, r = (xv * uu - xu * uv) / det;
    if (s < 0 || r < 0 || s + r > 1) {
      // Closest boundary point, including corners.
      s = clamp(xu / uu, 0., 1.);
      r = 0;
      double best = sq(x - u * s);
      double z = clamp(xv / vv, 0., 1.);
      if (sq(x - v * z) < best) {
        best = sq(x - v * z);
        r = z;
        s = 0;
      }
      z = clamp(dot(x - u, v - u) / sq(v - u), 0., 1.);
      if (sq(x - u - (v - u) * z) < best) {
        s = 1 - z;
        r = z;
      }
    }
    contact(i, a, b, c, 1, s + r - 1, -s, -r, self);
  }
  void edge(int a, int b, int c, int d, bool self) {
    if (c > d)
      swap(c, d);
    if (a == c || a == d || b == c || b == d)
      return;
    if (self && a > c)
      return;
    V u = p[b] - p[a], v = p[d] - p[c], x = p[c] - p[a];
    double uu = sq(u), vv = sq(v), uv = dot(u, v), xu = dot(x, u),
           xv = dot(x, v);
    double det = uu * vv - uv * uv;
    if (det < 1e-22)
      return;
    double s = (xu * vv - xv * uv) / det, r = (xu * uv - xv * uu) / det;
    if (s <= 0 || s >= 1 || r <= 0 || r >= 1)
      return;
    contact(a, b, c, d, 1 - s, s, r - 1, -r, self);
  }
  void gather() {
    contacts.clear();
    cloth.refit(p);
    body.refit(p);
    for (int i = 0; i < p.size(); ++i) {
      Box b = {p[i] - nearGap, p[i] + nearGap};
      auto check = [&](Tri t, int) { pointTri(i, t, i < nc); };
      cloth.query(0, b, check);
      if (i < nc) {
        auto other = [&](Tri t, int) { pointTri(i, t, false); };
        body.query(0, b, other);
      }
    }
    for (auto [a, b, l, diagonal] : stretch) {
      Box box = {low(p[a], p[b]) - nearGap, high(p[a], p[b]) + nearGap};
      auto check = [&](Tri t, int idx) {
        bool self = t.a < nc;
        int mask = (self ? cloth : body).owned[idx];
        if (mask & 1)
          edge(a, b, t.a, t.b, self);
        if (mask & 2)
          edge(a, b, t.b, t.c, self);
        if (mask & 4)
          edge(a, b, t.c, t.a, self);
      };
      cloth.query(0, box, check);
      body.query(0, box, check);
    }
  }
  void solveContacts(bool friction) {
    for (auto &t : contacts) {
      V delta = t.delta(p);
      double depth = t.gap - dot(delta, t.n);
#if FABRIC_TRANSPORT
      if (depth <= 0 && (!t.supported || t.load == 0))
        continue;
      double correction = depth;
      if (t.supported) {
        double pressure = max(0., t.load + depth);
        correction = pressure - t.load;
        t.load = pressure;
      }
      V impulse = correction * t.n;
      if (friction || t.supported) {
#else
      if (depth <= 0)
        continue;
      V impulse = depth * t.n;
      if (friction) {
#endif
        V slip = delta - t.initial;
        slip -= dot(slip, t.n) * t.n;
        // Contacts on the yoke and shoulders should stay put until the
        // static friction threshold is exceeded. The sleeves can slide.
        V point = t.a < nc ? p[t.a] : p[t.c];
        bool yoke = point.z > .42 && abs(point.x) < .20;
        double mu = yoke                  ? 1.0
                    : abs(point.x) > .39  ? .51
                    : abs(point.x) > .218 ? .22
                                          : .5;
        if (!loft.empty() && t.gap != selfGap)
          mu *= 1. - .84 * max({loft[t.a], loft[t.b], loft[t.c], loft[t.d]});
        if (FABRIC_GENERIC)
          mu = t.gap == selfGap ? FABRIC_SELF : FABRIC_SKIN;
        double slipLength = len(slip);
#if FABRIC_TRANSPORT
        if (t.supported) {
          // Keep the TOTAL tangential multiplier of this live contact inside
          // its friction cone. Undo excess when normal pressure goes away.
          V projected = t.tangent - slip;
          double bound = 1.07 * t.load;
          projected *= min(1., bound / max(1e-14, len(projected)));
          impulse += projected - t.tangent;
          t.tangent = projected;
        } else {
          double bound = mu * depth;
          impulse -=
              slip *
              (slipLength < bound * 1.35 ? 1. : bound / (slipLength + 1.e-14));
        }
#else
        double bound = mu * depth;
        impulse -=
            slip *
            (slipLength < bound * 1.35 ? 1. : bound / (slipLength + 1.e-14));
#endif
      }
      impulse *= t.inv;
      if (t.a < nc)
        p[t.a] += impulse * (t.A * mobility[t.a]);
      if (t.b < nc)
        p[t.b] += impulse * (t.B * mobility[t.b]);
      if (t.c < nc)
        p[t.c] += impulse * (t.C * mobility[t.c]);
      if (t.d < nc)
        p[t.d] += impulse * (t.D * mobility[t.d]);
    }
  }
  // Follow the warp and weft of the cut. The shared diagonal in each
  // two-triangle pattern cell resists shear less than a yarn resists pull.

  void weave() {
    if (!FABRIC_PAIRS)
      return;
    set<pair<int, int>> bias;
    for (int i = 0; i < cloth.tri.size(); i += 2) {
      Tri t = cloth.tri[i];
      bias.insert(minmax(t.a, t.c));
    }
    for (auto &l : stretch)
      l.bias = bias.count(minmax(l.a, l.b));
  }
  void solveYarns(const vector<Link> &links) {
    for (auto [a, b, l, diagonal] : links) {
      V d = p[b] - p[a];
      double s = len(d);
      // Yarn crimp straightens under load. Compression buckles the cloth.
      double strain = s / l - 1.;
      double load = clamp((strain - .008) / .05, 0., 1.);
      double k = diagonal ? .317 + .74 * load * load
                          : (strain < 0 ? 1.03 : .96 + .37 * load * load);
      V offset = (.5 * k * (1 - l / max(1.e-12, s))) * d;
      double ratio = 2 / (mobility[a] + mobility[b]);
      p[a] += offset * (ratio * mobility[a]);
      p[b] -= offset * (ratio * mobility[b]);
    }
  }
  // Coarse bending resistance across multiple yarn intervals. Only consider
  // nearly straight strips in the rest cut, excluding rolled seams.
  struct Strip {
    int a, b;
    double floor;
  };
  vector<Strip> strips;
  void makeStrips() {
    vector<vector<int>> warp(nc);
    for (auto &edge : stretch) {
      if (edge.bias)
        continue;
      warp[edge.a].push_back(edge.b);
      warp[edge.b].push_back(edge.a);
    }
    for (int a = 0; a < nc; ++a)
      for (int b : warp[a]) {
        int prev = a, curr = b;
        double arc = len(p[a] - p[b]);
        for (int j = 2; j <= 3; j++) {
          V step = p[curr] - p[prev];
          int next = -1;
          double best = .84;
          for (int c : warp[curr]) {
            V v = p[c] - p[curr];
            double cos = dot(step, v) / (len(step) * len(v));
            if (cos > best) {
              best = cos;
              next = c;
            }
          }
          if (next < 0)
            break;
          arc += len(p[next] - p[curr]);
          prev = curr;
          curr = next;
          double chord = len(p[curr] - p[a]);
          if (j == 3 && curr > a && chord > .937 * arc) {
            V midpoint = (p[a] + p[curr]) * .5;
            double minimum = FABRIC_DROP             ? .795
                             : FABRIC_GENERIC        ? .92
                             : abs(midpoint.x) > .30 ? .961
                             : midpoint.z > .3       ? .82
                                                     : .915;
            strips.push_back({a, curr, chord * minimum});
          }
        }
      }
  }
  void resistKinks() {
    for (auto [a, b, floor] : strips) {
      V v = p[b] - p[a];
      double d = sq(v);
      if (d >= floor * floor)
        continue;
      V push = .064 * (floor / sqrt(max(1e-16, d)) - 1) * v;
      double q = 2. / (mobility[a] + mobility[b]);
      p[b] += push * (q * mobility[b]);
      p[a] -= push * (q * mobility[a]);
    }
  }
  // Resist folds that flatten through an adjacent triangle.
  void guardFolds() {
    for (auto [a, b, l, diagonal] : bend) {
      V d = p[b] - p[a];
      double floor = .72 * l;
      if (sq(d) >= floor * floor)
        continue;
      V delta = .48 * (floor / max(len(d), 1e-12) - 1) * d;
      double q = 2. / (mobility[a] + mobility[b]);
      p[b] += delta * (q * mobility[b]);
      p[a] -= delta * (q * mobility[a]);
    }
  }
  // Material bends about a shared edge. Its angle is independent of the
  // distance between the two opposite vertices (which also measures shear).
  struct Hinge {
    int a, b, c, d;
    double restCos, restSin, weight, oldCos, oldSin, memory = 0;
  };
  vector<Hinge> hinges;
  static V turn(V a, V b) { return a.yzx * b.zxy - a.zxy * b.yzx; }
  void initHinges() {
    map<pair<int, int>, int> other;
    auto side = [&](int a, int b, int c) {
      auto it = other.find({b, a});
      if (it == other.end()) {
        other[{a, b}] = c;
        return;
      }
      int d = it->second;
      V e = p[b] - p[a], u = p[c] - p[a], v = p[d] - p[a];
      double width = len(e);
      e /= width;
      u -= dot(e, u) * e;
      v -= dot(e, v) * e;
      double stiffness = clamp(width / (len(u) + len(v)), .35, 1.45);
      u /= len(u);
      v /= len(v);
      double r = dot(u, v), s = dot(turn(u, v), e);
      // Interfacing in the plackets, collar and cuffs resists creasing.
      V center = .5 * (p[a] + p[b]);
      bool collar = center.z > .596 && abs(center.x) < .16;
      bool band = abs(center.x) < .095 && center.y < -.08;
      bool cuff = abs(center.x) > .395 && center.z < .14;
      bool front = abs(center.x) < .225 && center.y < -.04;
      if (!FABRIC_GENERIC)
        stiffness *= collar                    ? 2.2
                     : cuff                    ? 1.85
                     : band || center.z < -.17 ? 1.05
                     : front                   ? .53
                     : abs(center.x) < .2      ? .70
                                               : 1.13;
      // Body panels are cut from flat cloth. Keep seam and collar memory
      // but release part of the shoulder curvature as the sleeve turns.
      if (!FABRIC_GENERIC && !collar && !cuff && !band) {
        double cap =
            exp(-sq((V{abs(center.x) - .228, center.y - .03, center.z - .52}) *
                    V{10, 4, 8}));
        double natural = atan2(s, -r) * (.48 - .28 * cap);
        r = -cos(natural);
        s = sin(natural);
        stiffness *= 1 - .65 * cap;
        double underarm =
            exp(-sq((V{abs(center.x) - .214, center.y - .034, center.z - .39}) *
                    V{11, 5, 9}));
        stiffness *= 1 - .72 * underarm;
      }
      hinges.push_back({a, b, c, d, r, s, stiffness, r, s});
    };
    for (auto [a, b, c] : cloth.tri) {
      side(a, b, c);
      side(b, c, a);
      side(c, a, b);
    }
  }
  double dtScale = 1;
  void fold(bool sample) {
    for (auto &h : hinges) {
      V e = p[h.b] - p[h.a], u = p[h.c] - p[h.a], v = p[h.d] - p[h.a];
      double il = 1 / max(1.e-9, len(e));
      e *= il;
      double i = dot(e, u), j = dot(e, v);
      u -= i * e;
      v -= j * e;
      double ru = 1 / max(1.e-9, len(u)), rv = 1 / max(1.e-9, len(v));
      u *= ru;
      v *= rv;
      V nu = turn(e, u), nv = turn(e, v);
      double c = dot(u, v), s = dot(nu, v);
      if (sample) {
        // A bounded, history-dependent friction torque. Short reversals
        // first unload the yarns before a crease can travel the other way.
        double increment = s * h.oldCos - c * h.oldSin;
        h.memory = (.9996 * h.memory + increment) / (1 + abs(increment) / .21);
        h.oldCos = c;
        h.oldSin = s;
        continue;
      }
      double error = s * h.restCos - c * h.restSin;
      double change = s * h.oldCos - c * h.oldSin;
      // Resist sharp new creases more strongly than broad folds.
      double cosine = c * h.restCos + s * h.restSin;
      double elastic = error * min(.40, dtScale * FABRIC_BEND * h.weight *
                                            (1 + 3.0 * max(0., 1 - cosine)));
      double friction = dtScale * .0075 * clamp(h.memory + change, -.21, .21);
      double viscous = .16 * change + friction;
      V gc = -nu * ru, gd = nv * rv, gb = -(i * gc + j * gd) * il,
        ga = -gb - gc - gd;
      double step = (elastic + viscous) /
                    (sq(ga) * mobility[h.a] + sq(gb) * mobility[h.b] +
                     sq(gc) * mobility[h.c] + sq(gd) * mobility[h.d]);
      p[h.a] -= (step * mobility[h.a]) * ga;
      p[h.b] -= (step * mobility[h.b]) * gb;
      p[h.c] -= (step * mobility[h.c]) * gc;
      p[h.d] -= (step * mobility[h.d]) * gd;
    }
  }
  struct Metric {
    int a, b, c;
    double x, y, z;
  };
  vector<Metric> metrics;
  void prepare() {
    // Reinforced hems and pockets add areal mass. Use inverse mass for all
    // constraint corrections, so moving a lighter region costs less.
    for (int i = 0; i < nc; ++i) {
      V pt = p[i];
      double hem = clamp((.18 - pt.z) / .25, 0., 1.);
      double reinforcement =
          !FABRIC_GENERIC && abs(pt.x) < .29 ? 1. + 1.25 * hem : 1.;
      mobility.push_back(1. / reinforcement);
    }
    for (auto [a, b, c] : cloth.tri) {
      V u = p[b] - p[a], v = p[c] - p[a];
      double x = 1 / len(u), t = dot(u, v) * x * x, z = 1 / len(v - t * u);
      metrics.push_back({a, b, c, x, -t * z, z});
    }
  }
  // Project both principal stretches. Limiting only the large singular
  // value permits in-plane collapse, visible as shrinking texture and folds.
  double limit(double cap) {
    double worst = 0;
    const double floor =
        FABRIC_DROP ? (cap > 1.053 ? .922 : .894) : (cap > 1.053 ? .917 : .77);
    for (auto [a, b, c, x, y, z] : metrics) {
      V u = p[b] - p[a], v = p[c] - p[a], s = u * x, t = u * y + v * z;
      double A = sq(s), B = dot(s, t), D = sq(t), C = cap * cap,
             L = floor * floor;
      bool tension = A > C || D > C || (C - A) * (C - D) < B * B;
      bool crushed = A < L || D < L || (A - L) * (D - L) < B * B;
      if (!tension && !crushed)
        continue;
      double disc = sqrt((A - D) * (A - D) + 4 * B * B);
      double hi = (A + D + disc) * .5, low = (A + D - disc) * .5;
      double r = A > D ? hi - D : B, h = A > D ? B : hi - A;
      if (r == 0 && h == 0)
        r = 1;
      double il = 1 / sqrt(r * r + h * h);
      r *= il;
      h *= il;
      auto projectMode = [&](double q, double w, double lambda, double target,
                             double gain) {
        if (lambda <= 1.e-20)
          return;
        double gb = x * q + y * w, gc = z * w, ga = -gb - gc;
        double denom = ga * ga * mobility[a] + gb * gb * mobility[b] +
                       gc * gc * mobility[c];
        V corr = (s * q + t * w) * ((1 - target / sqrt(lambda)) * gain / denom);
        p[a] -= ga * mobility[a] * corr;
        p[b] -= gb * mobility[b] * corr;
        p[c] -= gc * mobility[c] * corr;
      };
      if (crushed) {
        projectMode(-h, r, low, floor, .96);
        worst = max(worst, cap + floor - sqrt(max(0., low)));
      }
      if (tension) {
        projectMode(r, h, hi, cap, 1.31);
        worst = max(worst, sqrt(hi));
      }
    }
    return worst;
  }
  struct Hoop {
    int start, count;
    double target, previous, excess = 0, next = 0;
    bool first = false, last = false;
  };
  vector<Hoop> hoops;
  vector<double> loft;
  // A vented sleeve has bending resistance across its circumference.
  // Its section may flatten, but pressure opposes sudden loss of area.
  void vent(double dt) {
    // Exchange the transient excess with neighboring cross-sections.
    // At a cuff and in a free sleeve there is a short path to the outside.
    // Pressure becomes zero at rest. It cannot pull cloth against skin.
    for (int i = 0; i < int(hoops.size()); i++) {
      auto &h = hoops[i];
      double left = h.first ? h.excess : hoops[i - 1].excess;
      double right = h.last ? 0. : hoops[i + 1].excess;
      double leak = FABRIC_DROP ? 35. : (h.first ? 18. : 10.);
      h.next = (h.excess + min(.37, dt * 74.) * (left + right - 2 * h.excess)) *
               exp(-leak * dt);
    }
    for (auto &h : hoops)
      h.excess = h.next;
  }
  void sections(bool sample) {
    for (auto &ring : hoops) {
      int first = ring.start, n = ring.count;
      V sum = {0, 0, 0}, origin = p[first];
      for (int j = 0; j < n; j++)
        sum += turn(p[first + j] - origin, p[first + (j + 1) % n] - origin);
      double area = len(sum) * .5;
      if (area < 1.e-9)
        continue;
      if (sample) {
        if (!ring.target)
          ring.target = area;
        if (ring.previous > 0.)
          ring.excess = clamp(
              ring.excess + (ring.previous - area) / ring.target, 0., .078);
        ring.previous = area;
        continue;
      }
      // Support the occupied tube against flattening in addition to
      // short-lived air pressure. Empty sleeves can fold completely flat.
      double spring =
          FABRIC_DROP ? 0. : .34 * max(0., .998 * ring.target - area);
      double collapse = max(0., ring.previous - area);
      double gas = FABRIC_AIR * (ring.excess * ring.target * .0035 +
                                 (FABRIC_DROP ? .014 : .23) * collapse);
      double force = spring + gas;
      if (force <= 0)
        continue;
      V normal = sum / (area * 2);
      double denom = 0;
      for (int j = 0; j < n; j++) {
        V grad = .5 * turn(p[first + (j + 1) % n] - p[first + (j + n - 1) % n],
                           normal);
        denom += sq(grad) * mobility[first + j];
      }
      double lambda = force / max(denom, 1.e-10);
      V last = p[first + n - 1], one = p[first];
      for (int j = 0; j < n; j++) {
        V here = p[first + j], next = j == n - 1 ? one : p[first + j + 1];
        p[first + j] +=
            turn(next - last, normal) * (.5 * lambda * mobility[first + j]);
        last = here;
      }
    }
  }
  const Point *release = nullptr;
  const int *capture = nullptr;
  Point *extra = nullptr;
  void ground() {
    if (!FABRIC_FLOOR)
      return;
    for (int i = 0; i < nc; i++) {
      double d = -.947 - p[i].z;
      if (d <= 0)
        continue;
      p[i].z += d;
      V slip = p[i] - prev[i];
      slip.z = 0;
      p[i] -= slip * min(1., .46 * d / max(1e-12, len(slip)));
    }
  }
  vector<V> flow;
  void airResistance(double dt) {
    if (!FABRIC_AIR)
      return;
    flow.assign(nc, V{0, 0, 0});
    // Project the falling cloth into a depth grid from below. Attenuate
    // incident pressure behind the leading side of a folded panel.
    constexpr int R = 160;
    double z[R * R];
    auto cell = [](V x) {
      int i = clamp(int(x.x * 65 + R * .5), 0, R - 1),
          j = clamp(int(x.y * 65 + R * .5), 0, R - 1);
      return i + j * R;
    };
    if (FABRIC_DROP) {
      fill_n(z, R * R, 100.);
      for (int i = 0; i < nc; i++) {
        int k = cell(p[i]);
        z[k] = min(z[k], p[i].z);
      }
      for (auto [a, b, c] : cloth.tri) {
        V x = (p[a] + p[b] + p[c]) / 3.;
        int k = cell(x);
        z[k] = min(z[k], x.z);
      }
    }
    for (auto [a, b, c] : cloth.tri) {
      V normal = turn(p[b] - p[a], p[c] - p[a]);
      double length = len(normal);
      if (length < 1.e-10)
        continue;
      normal /= length;
      V rel = -(vel[a] + vel[b] + vel[c]) / 3.;
      if (FABRIC_DROP && rel.z > 0) {
        V x = (p[a] + p[b] + p[c]) / 3.;
        double dz = max(0., x.z - z[cell(x)] - .02);
        rel.z *= .36 + .64 / (1. + dz * 26.);
      }
      double wind = dot(rel, normal);
      V dv = (normal * (wind * abs(wind) * FABRIC_DRAG) +
              rel * (.055 * len(rel))) *
             (.5 * 1.225 * dt * length / 6. * FABRIC_AIR);
      for (int i : {a, b, c})
        flow[i] += dv;
    }
    for (int i = 0; i < nc; i++)
      vel[i] += flow[i] * invMass[i];
  }
  vector<double> invMass;
  void material(int nSections, const int *entries) {
    loft.assign(p.size(), 0.);
    for (int i = 0; i < nSections; i++) {
      int start = entries[3 * i], count = entries[3 * i + 1];
      hoops.push_back({start, count, 0., 0.});
      hoops.back().first = (i == 0 || entries[3 * i + 2] == 0 ||
                            entries[3 * i - 3] + entries[3 * i - 2] != start);
      if (i && hoops.back().first)
        hoops[i - 1].last = true;
      hoops.back().last = i + 1 == nSections;
      for (int j = start; j < start + count; j++)
        loft[j] = entries[3 * i + 2] / 1000.;
    }
    sections(true);
    invMass.assign(nc, 0.);
    for (auto [a, b, c] : cloth.tri) {
      double mass = FABRIC_MASS * len(turn(p[b] - p[a], p[c] - p[a])) / 6.;
      for (int i : {a, b, c})
        invMass[i] += mass;
    }
    for (int i = 0; i < nc; i++)
      invMass[i] = mobility[i] / max(invMass[i], 1.e-7);
  }
  void run(int nSections, const int *entries, int nb, Point *poses, int frames,
           int sub, int iterations, double dt, Point *out) {
    dtScale = 270. * dt * 270. * dt;
    prepare();
    material(nSections, entries);
    initHinges();
    weave();
    makeStrips();
    fold(true);
    for (auto &h : hinges)
      h.memory = 0.;
    if (FABRIC_DROP) {
      for (int i = 0; i < nc; i++)
        p[i] = release[i];
      for (auto &h : hoops)
        h.previous = 0;
      fold(true);
      for (auto &h : hinges)
        h.memory = 0;
    }
#if FABRIC_TRANSPORT
    yokeMask.resize(p.size(), 0);
    for (int i = 0; i < nc; i++) {
      V v = p[i];
      yokeMask[i] = abs(v.x) < .205 && v.z > .52;
    }
#endif
    for (int frame = 0; frame < frames; frame++) {
#if FABRIC_TRANSPORT
      carrying = frame > FABRIC_TRANSPORT;
#endif
      for (int k = 1; k <= sub && (!FABRIC_DROP || frame > 0); k++) {
        // During fast impact two layers may approach by more than one
        // working gap. Grow the query radius until the narrow phase can
        // see them both before the free end passes through a stopped panel.
        if (FABRIC_DROP) {
          double lowest = 10., speed = 0.;
          for (int i = 0; i < nc; i++) {
            lowest = min(lowest, p[i].z);
            speed = max(speed, sq(vel[i]));
          }
          nearGap = lowest < -.83
                        ? clamp(selfGap + 1.43 * dt * sqrt(speed), .013, .029)
                        : .013;
        }
        gather();
        sections(true);
        vent(dt);
        airResistance(dt);
        fold(true);
        prev = p;
        for (int i = 0; i < nb; i++) {
          V start = poses[max(0, frame - 1) * nb + i],
            end = poses[frame * nb + i];
          p[nc + i] = start + (end - start) * (double(k) / sub);
        }
#if FABRIC_TRANSPORT
        V drift = {0, 0, 0};
        for (int i = 0; i < nc; i++)
          drift += vel[i];
        drift /= double(nc);
        drift.z = 0.;
#endif
        for (int i = 0; i < nc; i++)
          if (FABRIC_DROP) {
            // Damping in the top 45 mm of the mat is a landing response.
            // The air-off test still includes this contact and dry friction.
            double z = clamp((-.902 - p[i].z) / .045, 0., 1.);
            if (vel[i].z < 0)
              vel[i].z /= 1 + dt * z * z * 340.;
            p[i] += vel[i] * dt + V{0, 0, -9.81 * dt * dt};
          } else {
#if FABRIC_TRANSPORT
            double drag = 7.1;
            p[i] += (drift + (vel[i] - drift) * exp(-drag * dt)) * dt +
                    V{0, 0, -9.81 * dt * dt};
#else
            double drag = FABRIC_FLOOR && frame > 67 && frame < 114 ? .45 : 7.1;
            p[i] += vel[i] * (dt * exp(-drag * dt)) + V{0, 0, -9.81 * dt * dt};
#endif
          }
        for (int it = 0; it < iterations; it++) {
          if (it < iterations * 3 / 4 && it % 5 == 0)
            fold(false);
          if (it < iterations * 3 / 4 && it % 4 == 0)
            resistKinks();
          if (it < iterations * 3 / 4)
            solveYarns(stretch);
          else if (limit(1.052) < 1.054 && it > iterations / 2 + 2) {
            solveContacts(false);
            ground();
            break;
          }
          if (it % 4 == 0)
            sections(false);
          if (it % 3 == 0)
            guardFolds();
          solveContacts(it < iterations * 3 / 5 &&
                        frame > (FABRIC_DROP ? 0 : 25));
          ground();
        }
        for (int i = 0; i < nc; i++)
          vel[i] = (p[i] - prev[i]) / dt;
        // Yarn friction damps short waves while retaining the velocity of
        // the whole panel. Each pair exchanges equal and opposite momentum.
        for (auto [a, b, length, diagonal] : stretch) {
          V transfer = (vel[b] - vel[a]) * .18;
          double q = 2. / (mobility[a] + mobility[b]);
          vel[a] += transfer * (q * mobility[a]);
          vel[b] -= transfer * (q * mobility[b]);
        }
        // Preserve genuine substeps at contact. These samples have already
        // been integrated. No change to dt, impulses or friction.
        if (capture) {
          const int slot = capture[frame * sub + k - 1];
          if (slot >= 0)
            for (int i = 0; i < nc; i++)
              extra[slot * nc + i] = {p[i].x, p[i].y, p[i].z};
        }
      }
      for (int i = 0; i < nc; i++)
        out[frame * nc + i] = {p[i].x, p[i].y, p[i].z};
    }
  }
};
extern "C" void run(int nc, Point *rest, int ncf, Tri *cf, int nb, Point *poses,
                    int nbf, Tri *bf, int ne, int *edges, int ns, int *springs,
                    int frames, int sub, int iterations, double dt, Point *out,
                    int nSections, int *entries, Point *initial, int *capture,
                    Point *extra) {
  Sim s;
  s.release = initial;
  s.capture = capture;
  s.extra = extra;
  s.nc = nc;
  for (int i = 0; i < nc; i++)
    s.p.push_back(rest[i]);
  for (int i = 0; i < nb; i++)
    s.p.push_back(poses[i]);
  s.vel.resize(nc);
  s.cloth.init(cf, ncf, 0, s.p);
  s.body.init(bf, nbf, nc, s.p);
  auto links = [&](vector<Link> &list, int n, int *e) {
    for (int i = 0; i < n; i++) {
      int a = e[2 * i], b = e[2 * i + 1];
      list.push_back({a, b, len(s.p[a] - s.p[b])});
    }
  };
  links(s.stretch, ne, edges);
  links(s.bend, ns, springs);
  s.run(nSections, entries, nb, poses, frames, sub, iterations, dt, out);
}
