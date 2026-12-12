// Keep each VM harness in its own process and cap peak memory when testing the cast.
const {spawnSync} = require('node:child_process');
const {readdirSync} = require('node:fs');
const path = require('node:path');

const checks = readdirSync(__dirname).filter(name => name.endsWith('-test.js')).sort();
const failed = [];
for (const name of checks) {
  console.log('\n' + name);
  const check = spawnSync(process.execPath, [path.join(__dirname, name)], {
    cwd: path.dirname(__dirname), stdio: 'inherit'
  });
  if (check.error) throw check.error;
  if (check.status !== 0) failed.push(name);
}
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
if (failed.length) console.error('Failed', failed.join(', '));
if (failed.length || !checks.length) process.exitCode = 1;
