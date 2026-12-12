// Redistribute a sharp fold across adjacent rows instead of letting a single
// hinge invert. Run in between the same strain and contact projections used
// for the rest of the bake. No garment targets or skeletal weights.
#include "physics.cpp"
#include <dispatch/dispatch.h>
struct Crease {
  int a, b, c, d;
  double cosLimit;
};
extern "C" void broaden(int nc, Point *rest, int nf, Tri *faces, int nb,
                        Point *body, int nt, Tri *skin, int ne, int *links,
                        int frames, Point *poses, int passes, double angle,
                        double coefficient) {
  Sim base;
  for (int i = 0; i < nc; i++)
    base.p.push_back(rest[i]);
  base.nc = nc;
  base.cloth.init(faces, nf, 0, base.p);
  base.prepare();
  base.initHinges();
  vector<Crease> crease;
  for (auto h : base.hinges) {
    V mid = .5 * (base.p[h.a] + base.p[h.b]);
    double limit = max(angle, acos(clamp(-h.restCos, -1., 1.)) + .06);
    if (!FABRIC_GENERIC && abs(mid.x) > .24)
      limit = min(limit, angle * .91);
    crease.push_back({h.a, h.b, h.c, h.d, -cos(limit)});
  }

  const auto &edges = crease;
  const auto &wgt = base.mobility;
  dispatch_apply(3, dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0),
                 ^(size_t thread) {
                   Sim sim;
                   sim.nc = nc;
                   sim.bodyGap = .0028;
                   sim.selfGap = .0019;
                   for (int i = 0; i < nc; i++)
                     sim.p.push_back(rest[i]);
                   for (int i = 0; i < nb; i++)
                     sim.p.push_back(body[i]);
                   auto &p = sim.p;
                   sim.cloth.init(faces, nf, 0, p);
                   sim.body.init(skin, nt, nc, p);
                   sim.prepare();
                   for (int i = 0; i < ne; i++) {
                     int a = links[2 * i], b = links[2 * i + 1];
                     sim.stretch.push_back({a, b, len(p[a] - p[b])});
                   }
                   for (int frame = thread; frame < frames; frame += 3) {
                     Point *framePoints = poses + frame * nc;
                     for (int i = 0; i < nc; i++)
                       p[i] = framePoints[i];
                     for (int i = 0; i < nb; i++)
                       p[nc + i] = body[frame * nb + i];
                     sim.gather();
                     for (int iter = 0; iter < passes; iter++) {
                       if (iter && iter % 6 == 0)
                         sim.gather();
                       for (int id = 0; id < edges.size(); id++) {
                         auto [a, b, c, d, cap] =
                             edges[iter % 2 ? edges.size() - 1 - id : id];
                         V axis = p[b] - p[a], u = p[c] - p[a], v = p[d] - p[a];
                         double l = 1 / max(1.e-9, len(axis));
                         axis *= l;
                         double i = dot(axis, u), j = dot(axis, v);
                         u -= i * axis;
                         v -= j * axis;
                         double uv = dot(u, v), u2 = sq(u), v2 = sq(v);
                         if (uv <= cap * sqrt(u2 * v2))
                           continue;
                         double a1 = 1 / sqrt(max(1e-16, u2)),
                                b1 = 1 / sqrt(max(1e-16, v2));
                         u *= a1;
                         v *= b1;
                         V A = Sim::turn(axis, u), B = Sim::turn(axis, v);
                         double sine = dot(A, v), cosine = dot(u, v);
                         double excess =
                             acos(clamp(-cosine, -1., 1.)) - acos(-cap);
                         V gc = -A * a1, gd = B * b1,
                           gb = -(i * gc + j * gd) * l, ga = -gb - gc - gd;
                         double step =
                             -copysign(min(.055, excess * coefficient), sine) /
                             (sq(ga) * wgt[a] + sq(gb) * wgt[b] +
                              sq(gc) * wgt[c] + sq(gd) * wgt[d]);
                         p[a] -= step * wgt[a] * ga;
                         p[b] -= step * wgt[b] * gb;
                         p[c] -= step * wgt[c] * gc;
                         p[d] -= step * wgt[d] * gd;
                       }
                       sim.solveContacts(false);
                       for (int round = 0; round < 3; round++) {
                         sim.limit(1.054);
                         sim.solveContacts(false);
                       }
                     }
                     for (int i = 0; i < nc; i++)
                       framePoints[i] = {p[i].x, p[i].y, p[i].z};
                   }
                 });
}
