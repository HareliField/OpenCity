// Design-only scripts deliberately have no dependency on the running city.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const context = vm.createContext({});
for (const name of ['parcel-plan', 'household-plan']) {
  const file = path.join(root, 'js/streets/verve', name + '.js');
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, {filename: file});
}
const {VerveParcels, VerveHouseholds: plan} = context;
const units = new Map();
for (const p of VerveParcels.parcels) {
  for (const floor of p.floors) {
    for (const unit of floor.units) {
      assert.ok(!units.has(unit.id), unit.id);
      units.set(unit.id, unit);
    }
  }
}
const roster = require('../assets/residents/cast.json');
const byId = new Map(roster.map(r => [r.personId, r]));
const rosterNames = new Set(roster.map(r => r.name.toLowerCase()));
const seen = new Set(), titles = new Set(), leads = new Set();
const locals = new Map([
  ['105-1A', 'AH-R1091'], ['105-2A', 'AH-R0752'], ['107-1A', 'AH-R0907'],
  ['107-2A', 'AH-R0751'], ['107-3A', 'AH-R0758']
]);
assert.equal(units.size, 32);
assert.equal(plan.houses.length, units.size);
assert.equal(Object.keys(plan.byId).length, units.size);
for (const h of plan.houses) {
  const key = h.id;
  assert.equal(plan.byId[key], h);
  const unit = units.get(key);
  assert.ok(unit && unit.door, key);
  assert.equal(h.status, 'proposed');
  assert.equal(h.occupants, h.companions.length + 1, key);
  assert.ok(h.occupants <= unit.capacity, key + ' exceeds sleeping places');
  assert.ok(!titles.has(h.title), key);
  titles.add(h.title);
  for (const field of ['title','story','appearance','clothing','tenancy','interior','day','motion','reaction','situation']) {
    assert.ok(h[field]?.trim(), key + ' ' + field);
  }
  assert.match(h.day, /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/);
  assert.match(h.day, /\b(?:[01]\d|2[0-3]):[0-5]\d\b/);
  assert.ok(new Set(h.objects).size >= 2, key);
  if (locals.has(key)) assert.equal(h.personId, locals.get(key));
  if (h.personId) {
    assert.ok(!leads.has(h.personId), key);
    leads.add(h.personId);
    const row = byId.get(h.personId);
    assert.ok(row, key);
    for (const field of ['name', 'occupation', 'age', 'home', 'episode']) {
      assert.equal(h[field], row[field], key + ' ' + field);
    }
    if (!locals.has(key)) assert.equal(h.home, 'the neighborhood around Market Flats', key);
    const [file, anchor] = h.source.split('#');
    assert.equal(anchor, row.residentId.toLowerCase());
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    assert.ok(text.includes('<a id="' + anchor + '"></a>'), key);
    assert.ok(text.includes('## ' + h.name + '\n'), key);
  } else {
    for (const field of ['home','episode','source']) assert.equal(h[field], null);
  }
  for (const person of [h, ...h.companions]) {
    const name = person.name.trim().toLowerCase();
    assert.ok(name && !seen.has(name), person.name);
    seen.add(name);
    assert.ok(person.age > 0 && person.occupation.trim(), person.name);
    if (person !== h) assert.ok(person.detail.trim() && person.personId === null, person.name);
    if (!person.personId) {
      assert.equal(person.personId, null);
      assert.ok(!rosterNames.has(name), person.name + ' already exists in cast');
    }
  }
}
assert.equal(seen.size, plan.occupants);
assert.equal(leads.size, plan.rosterCount);
assert.equal(plan.proposedCount, seen.size - leads.size);
assert.equal(plan.modelsCreated, 0);
// The five prior fitted bodies remain reserved even if a home uses a known cast ID.
const prior = ['player', 'AH-R0046', 'AH-R0384', 'AH-R0101', 'AH-R0061'];
for (const id of prior) assert.ok(!leads.has(id), id + ' already counted');
assert.ok(plan.occupants + prior.length <= 100);
console.log(`Verve households: ${units.size} flats, ${seen.size} people, ${leads.size} roster, ${plan.proposedCount} proposed, no new models.`);
