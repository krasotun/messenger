const { spawnSync } = require('node:child_process');

if (process.platform !== 'linux') {
  console.error(
    'Visual baselines must be generated on Linux. Run the visual workflow with update_snapshots enabled.',
  );
  process.exit(1);
}

const result = spawnSync(
  'npm',
  ['run', 'e2e:visual', '--', '--update-snapshots', ...process.argv.slice(2)],
  {
    stdio: 'inherit',
  },
);
if (result.error) {
  console.error(result.error.message);
}
process.exit(result.status ?? 1);
