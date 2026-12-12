#include "physics.cpp"
struct FrameFold {
  V gradient[4];
  double c, s, denom;
};
extern "C" void rate(int nc, Point *rest, int nf, Tri *faces, int frames,
                     Point *out, double cap, int passes) {
  Sim sim;
  for (int i = 0; i < nc; i++)
    sim.p.push_back(rest[i]);
  sim.nc = nc;
  sim.cloth.init(faces, nf, 0, sim.p);
  sim.prepare();
  sim.initHinges();
  const vector<double> &m = sim.mobility;
  vector<V> pos(nc * frames);
  for (int i = 0; i < nc * frames; i++)
    pos[i] = out[i];
  auto fold = [&](const V *p, int a, int b, int c, int d) {
    V e = p[b] - p[a], u = p[c] - p[a], v = p[d] - p[a];
    double il = 1 / max(1e-12, len(e));
    e *= il;
    double i = dot(e, u), j = dot(e, v);
    u -= i * e;
    v -= j * e;
    double ru = 1 / max(1e-12, len(u)), rv = 1 / max(1e-12, len(v));
    u *= ru;
    v *= rv;
    V U = Sim::turn(e, u), W = Sim::turn(e, v);
    V gc = -U * ru, gd = W * rv, gb = -(i * gc + j * gd) * il,
      ga = -gb - gc - gd;
    return FrameFold{{ga, gb, gc, gd},
                     dot(u, v),
                     dot(U, v),
                     sq(ga) * m[a] + sq(gb) * m[b] + sq(gc) * m[c] +
                         sq(gd) * m[d]};
  };
  for (int k = 0; k < passes; k++) {
    for (int j = 1; j < frames; j++) {
      int step = k % 2 ? frames - j : j;
      V *q = pos.data() + step * nc;
      V *p = q - nc;
      for (auto &h : sim.hinges) {
        FrameFold left = fold(p, h.a, h.b, h.c, h.d),
                  right = fold(q, h.a, h.b, h.c, h.d);
        double omega = right.s * left.c - right.c * left.s;
        if (abs(omega) <= cap)
          continue;
        double lambda =
            clamp((omega - copysign(cap, omega)) * .82, -.089, .089) /
            (left.denom + right.denom);
        int node = 0;
        for (int i : {h.a, h.b, h.c, h.d}) {
          p[i] += left.gradient[node] * (lambda * m[i]);
          q[i] -= right.gradient[node] * (lambda * m[i]);
          node++;
        }
      }
    }
  }
  for (int i = 0; i < nc * frames; i++)
    out[i] = {pos[i].x, pos[i].y, pos[i].z};
}
