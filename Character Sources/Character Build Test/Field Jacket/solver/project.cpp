#include "physics.cpp"
#include <dispatch/dispatch.h>
// Reconcile remaining principal tension with the contact inequalities.
extern "C" void project(int nc, Point *rest, int ncf, Tri *cf, int nb,
                        Point *poses, int nbf, Tri *bf, int ne, int *edges,
                        int frames, Point *out, double cap, int loops) {
  dispatch_apply(4, dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0),
                 ^(size_t thread) {
                   Sim s;
                   s.nc = nc;
                   s.bodyGap = .0028;
                   s.selfGap = .0019;
                   for (int i = 0; i < nc; i++)
                     s.p.push_back(rest[i]);
                   for (int i = 0; i < nb; i++)
                     s.p.push_back(poses[i]);
                   s.cloth.init(cf, ncf, 0, s.p);
                   s.body.init(bf, nbf, nc, s.p);
                   s.prepare();
                   for (int i = 0; i < ne; i++) {
                     int a = edges[2 * i], b = edges[2 * i + 1];
                     s.stretch.push_back({a, b, len(s.p[a] - s.p[b])});
                   }
                   for (int k = thread; k < frames; k += 4) {
                     for (int i = 0; i < nc; i++)
                       s.p[i] = out[k * nc + i];
                     for (int i = 0; i < nb; i++)
                       s.p[nc + i] = poses[k * nb + i];
                     for (int pass = 0; pass < loops; pass++) {
                       s.gather();
                       double worst = 0;
                       for (int it = 0; it < 150; it++) {
                         worst = s.limit(cap);
                         s.solveContacts(false);
                         if (FABRIC_FLOOR)
                           for (int i = 0; i < nc; i++)
                             s.p[i].z = max(-.948, s.p[i].z);
                         if (worst < cap + .0003)
                           break;
                       }
                       if (worst < cap + .0003 && pass > 0)
                         break;
                     }
                     for (int i = 0; i < nc; i++)
                       out[k * nc + i] = {s.p[i].x, s.p[i].y, s.p[i].z};
                   }
                 });
}
// Limit local deformation rate across a recorded interval, in rest coordinates.
// Translation cancels. Moving the endpoints equally in opposite directions
// leaves the mean position unchanged. Static contacts are reapplied afterward.
extern "C" double damp(int nc, Point *rest, int nf, Tri *faces, int frames,
                       Point *out, double bound, int passes) {
  Sim s;
  for (int i = 0; i < nc; i++)
    s.p.push_back(rest[i]);
  s.nc = nc;
  s.cloth.init(faces, nf, 0, s.p);
  s.prepare();
  vector<V> points(frames * nc);
  for (int i = 0; i < points.size(); i++)
    points[i] = out[i];
  double worst = 0;
  for (int it = 0; it < passes; it++) {
    worst = 0;
    for (int j = 1; j < frames; j++) {
      int k = it % 2 ? frames - j : j;
      V *q = points.data() + k * nc;
      V *p = q - nc;
      for (auto [a, b, c, x, y, z] : s.metrics) {
        V origin = q[a] - p[a], u = q[b] - p[b] - origin,
          v = q[c] - p[c] - origin;
        V d = u * x, e = u * y + v * z;
        double A = sq(d), B = dot(d, e), D = sq(e), C = bound * bound;
        if (A < C && D < C && (C - A) * (C - D) > B * B)
          continue;
        double hi = (A + D + sqrt((A - D) * (A - D) + 4 * B * B)) * .5;
        double r = A > D ? hi - D : B, h = A > D ? B : hi - A;
        if (r == 0 && h == 0)
          r = 1;
        double il = 1 / sqrt(r * r + h * h);
        r *= il;
        h *= il;
        double gb = x * r + y * h, gc = z * h, ga = -gb - gc;
        V correction = (d * r + e * h) * (.56 * (1 - bound / sqrt(hi)) /
                                          (ga * ga + gb * gb + gc * gc));
        q[a] -= ga * correction;
        p[a] += ga * correction;
        q[b] -= gb * correction;
        p[b] += gb * correction;
        q[c] -= gc * correction;
        p[c] += gc * correction;
        worst = max(worst, sqrt(hi));
      }
    }
    if (worst < bound + .0001)
      break;
  }
  for (int i = 0; i < points.size(); i++)
    out[i] = {points[i].x, points[i].y, points[i].z};
  return worst;
}
