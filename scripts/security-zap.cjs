const { spawnSync } = require('node:child_process');

const target = String(process.env.ZAP_TARGET_URL || '').trim();

if (!target) {
  console.error('Set ZAP_TARGET_URL before running OWASP ZAP, for example:');
  console.error('PowerShell: $env:ZAP_TARGET_URL="https://YOUR_DEPLOYED_URL"; npm run security:zap');
  process.exit(1);
}

const args = [
  'run',
  '--rm',
  '-t',
  'owasp/zap2docker-stable',
  'zap-baseline.py',
  '-t',
  target
];

const result = spawnSync('docker', args, { stdio: 'inherit' });

if (result.error) {
  console.error('Docker is required to run OWASP ZAP. Start Docker and rerun npm run security:zap.');
  process.exit(1);
}

process.exit(result.status ?? 1);
