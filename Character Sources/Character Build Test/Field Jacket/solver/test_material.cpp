// Small cloth samples test numerical behavior, not measured textile properties.
#include "project.cpp"
#include <cassert>
double pull(double strain, bool diagonal) {
  Sim s;
  s.nc = 2;
  s.p = {V{0, 0, 0}, V{1 + strain, 0, 0}};
  s.mobility = {1., .5};
  s.solveYarns({{0, 1, 1, diagonal}});
  assert(abs(s.p[0].x + 2 * (s.p[1].x - 1 - strain)) < 1.e-12);
  return s.p[0].x / strain;
}
int main() {
  assert(pull(.01, true) < pull(.01, false));
  assert(pull(.05, true) > pull(.01, true));
  assert(pull(.05, false) > pull(.01, false));
  Sim s;
  s.nc = 4;
  s.p = {V{0, 0, 0}, V{1, 0, 0}, V{0, 1, 0}, V{0, -1, 0}};
  s.cloth.tri = {{0, 1, 2}, {1, 0, 3}};
  s.prepare();
  s.initHinges();
  s.fold(true);
  auto &h = s.hinges[0];
  assert(abs(h.memory) < 1.e-10);
  for (int i = 1; i <= 10; i++) {
    s.p[3] = {0., -cos(.05 * i), sin(.05 * i)};
    s.fold(true);
  }
  double loaded = h.memory;
  assert(abs(loaded) > .05 && abs(loaded) <= .21);
  s.p[3] = {0., -cos(.49), sin(.49)};
  s.fold(true);
  assert(h.memory * loaded > 0 && abs(h.memory) < abs(loaded));
  for (int i = 9; i >= 0; i--) {
    s.p[3] = {0., -cos(.05 * i), sin(.05 * i)};
    s.fold(true);
  }
  assert(h.memory * loaded < 0 && abs(h.memory) <= .21);
  Tri panel[] = {{0, 1, 2}, {1, 0, 3}};
  Point initial[] = {{0, 0, 0}, {1, 0, 0}, {0, 1, 0}, {0, -1, 0}};
  Point moving[8];
  for (int j = 0; j < 8; j++) {
    moving[j] = initial[j % 4];
    if (j >= 4)
      moving[j].y += .7;
  }
  // Pure translations are untouched by material-frame rate damping.
  assert(damp(4, initial, 2, panel, 2, moving, .215, 8) == 0);
  for (int j = 0; j < 4; j++)
    assert(abs(moving[j + 4].y - moving[j].y - .7) < 1e-10);
  moving[6].z = 1;
  double rate = damp(4, initial, 2, panel, 2, moving, .215, 16);
  assert(rate <= .216);
  assert(abs(moving[2].z + moving[6].z - 1) < 1.e-10);
  puts(
      "Passed bias, strain stiffening, momentum, fold memory and rate checks.");
}
