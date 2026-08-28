const { spawnSync } = require('node:child_process');

const args = [
  'run',
  '--rm',
  '-v',
  `${process.cwd()}:/src`,
  'semgrep/semgrep:latest',
  'semgrep',
  'scan',
  '--metrics=off',
  '--config',
  'auto',
  '--exclude',
  'node_modules',
  '--exclude',
  '.git',
  '--exclude',
  '.vercel',
  '--exclude',
  '.env*',
  '/src'
];

const result = spawnSync('docker', args, { stdio: 'inherit' });

if (result.error) {
  console.error('Docker is required to run Semgrep. Start Docker and rerun npm run security:semgrep.');
  process.exit(1);
}

process.exit(result.status ?? 1);
