const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const cwd = process.cwd();
const hasGitHistory = fs.existsSync(path.join(cwd, '.git'));
const args = [
  'run',
  '--rm',
  '-v',
  `${cwd}:/repo`,
  'zricethezav/gitleaks:latest',
  'detect',
  '--source=/repo',
  '--redact'
];

if (!hasGitHistory) {
  console.log('Not a git repository; Gitleaks history scan skipped. Scanning current working tree with --no-git.');
  args.push('--no-git');
}

const result = spawnSync('docker', args, { stdio: 'inherit' });

if (result.error) {
  console.error('Docker is required to run Gitleaks. Start Docker and rerun npm run security:secrets.');
  process.exit(1);
}

process.exit(result.status ?? 1);
