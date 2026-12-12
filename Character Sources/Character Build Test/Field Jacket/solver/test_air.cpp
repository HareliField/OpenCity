// Checks for the sign and scaling of drag and the sleeve pressure reservoir.
#include "physics.cpp"
#include <cassert>
V pressure(double speed, bool reverse = false, bool tangent = false) {
  Sim s;
  s.nc = 3;
  s.p = {V{0, 0, 0}, V{1, 0, 0}, V{0, 1, 0}};
  s.cloth.tri.push_back(reverse ? Tri{0, 2, 1} : Tri{0, 1, 2});
  s.invMass.assign(3, 6. / FABRIC_MASS);
  V input = tangent ? V{speed, 0, 0} : V{0, 0, speed};
  s.vel.assign(3, input);
  s.airResistance(.001);
  V force = s.vel[0] - input;
  for (int i = 0; i < 3; i++)
    assert(sq(s.vel[i] - s.vel[0]) < 1e-15);
  return force;
}
int main() {
  V low = pressure(-1.), high = pressure(-2.);
  assert(sq(pressure(0)) == 0.);
  if (FABRIC_AIR) {
    assert(low.z > 0 && fabs(4 * low.z - high.z) < 1e-12);
    assert(sq(high - pressure(-2., true)) < 1e-18);
    assert(sq(high + pressure(2.)) < 1e-18);
    assert(fabs(pressure(2., false, true).x) < high.z * .1);
    assert(fabs(high.z - .001 * .5 * 1.225 * (FABRIC_DRAG + .055) * 4. /
                             FABRIC_MASS) < 1e-12);
  } else
    assert(sq(high) == 0.);
  Sim tube;
  for (int k = 0; k < 3; k++) {
    for (int j = 0; j < 16; j++) {
      double a = 2 * acos(-1.) * j / 16;
      tube.p.push_back(V{.065 * cos(a), .065 * sin(a), .02 * k});
      tube.mobility.push_back(1);
    }
    tube.hoops.push_back({k * 16, 16, 0., 0.});
  }
  tube.hoops[0].first = true;
  tube.hoops[2].last = true;
  tube.sections(true);
  for (int j = 16; j < 32; j++)
    tube.p[j].x *= .89;
  tube.sections(true);
  assert(tube.hoops[1].excess > 0);
  tube.vent(1. / 270.);
  assert(tube.hoops[2].excess > 0);
  for (int i = 0; i < 500; i++)
    tube.vent(1. / 270.);
  for (auto h : tube.hoops)
    assert(h.excess < 1.e-6);
  // Expanding the tube must not pull inward when pressure discharges.
  for (int j = 16; j < 32; j++)
    tube.p[j].x *= 1.5;
  tube.sections(true);
  assert(tube.hoops[1].excess == 0.);
  V p = tube.p[16];
  tube.sections(false);
  assert(sq(p - tube.p[16]) < 1e-18);
  puts("Drag scaling, side invariance and pressure venting passed.");
}
