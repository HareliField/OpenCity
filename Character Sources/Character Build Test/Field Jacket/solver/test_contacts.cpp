// Standalone test of the same swept triangle checker used on the garment.
// Compile with clang++ -std=c++20 -O2 test_contacts.cpp -o /tmp/check-jacket
#include "verify.cpp"
#include <cassert>
int main() {
  Tri one[] = {{0, 1, 2}};
  Point skin[] = {{0, 0, 0}, {1, 0, 0}, {0, 1, 0},
                  {0, 0, 0}, {1, 0, 0}, {0, 1, 0}};
  Point cloth[] = {{0, 0, .02},  {1, 0, .02},  {0, 1, .02},
                   {0, 0, -.02}, {1, 0, -.02}, {0, 1, -.02}};
  int r[12] = {};
  verify(3, cloth, 1, one, 3, skin, 1, one, 2, .001, r);
  // Disjoint at both samples but the cloth passes through the skin.
  assert(r[0] == 0 && r[6] > 0);
  fill(r, r + 12, 0);
  for (int i = 3; i < 6; i++)
    cloth[i].z = .0011;
  verify(3, cloth, 1, one, 3, skin, 1, one, 2, .001, r);
  assert(r[0] == 0 && r[6] == 0);
  for (int i = 3; i < 6; i++)
    cloth[i].z = .0009;
  verify(3, cloth, 1, one, 3, skin, 1, one, 2, .001, r);
  assert(r[6] > 0);
  Tri faces[] = {{0, 1, 2}, {1, 0, 3}};
  Point hingePoints[] = {{0, 0, 1}, {1, 0, 1}, {0, 1, 1}, {0, -1, 1}};
  for (int i = 0; i < 2; i++) {
    fill(r, r + 12, 0);
    verify(4, hingePoints, 2, faces, 3, skin, 1, one, 1, .001, r);
    assert((r[3] > 0) == bool(i));
    hingePoints[3] = {0, .5, 1};
  }
  Tri sameVertex[] = {{0, 1, 2}, {0, 3, 4}};
  Point vertex[] = {{0, 0, 1}, {1, 0, 1}, {0, 1, 1}, {-1, 0, 1}, {0, -1, 1}};
  for (int i = 0; i < 2; i++) {
    fill(r, r + 12, 0);
    verify(5, vertex, 2, sameVertex, 3, skin, 1, one, 1, .001, r);
    assert((r[3] > 0) == bool(i));
    vertex[4] = {.1, .2, 1};
  }
  Tri disconnected[] = {{0, 1, 2}, {3, 4, 5}};
  Point separate[] = {{0, 0, 1},   {1, 0, 1},   {0, 1, 1},  {0, 0, 1.2},
                      {1, 0, 1.2}, {0, 1, 1.2}, {0, 0, 1},  {1, 0, 1},
                      {0, 1, 1},   {0, 0, .8},  {1, 0, .8}, {0, 1, .8}};
  fill(r, r + 12, 0);
  verify(6, separate, 2, disconnected, 3, skin, 1, one, 2, .001, r);
  assert(r[3] == 0 && r[9] > 0);
  puts("Passed separation, clearance, tunneling, shared edge, shared vertex "
       "and self-crossing tests.");
}
