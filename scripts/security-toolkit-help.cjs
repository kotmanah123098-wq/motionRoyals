const commands = {
  gitleaks: [
    'Gitleaks через Docker:',
    'docker run --rm -v "${PWD}:/repo" zricethezav/gitleaks:latest detect --source=/repo --redact --no-git',
    '',
    'Windows PowerShell variant:',
    'docker run --rm -v "${PWD}:/repo" zricethezav/gitleaks:latest detect --source=/repo --redact --no-git',
  ],
  semgrep: [
    'Semgrep через Docker:',
    'docker run --rm -v "${PWD}:/src" semgrep/semgrep:latest semgrep scan --config p/owasp-top-ten --config p/javascript --config p/secrets /src',
    '',
    'Windows PowerShell variant:',
    'docker run --rm -v "${PWD}:/src" semgrep/semgrep:latest semgrep scan --config p/owasp-top-ten --config p/javascript --config p/secrets /src',
  ],
};

const name = process.argv[2];

if (!commands[name]) {
  console.error('Usage: node scripts/security-toolkit-help.cjs <gitleaks|semgrep>');
  process.exit(1);
}

console.log(commands[name].join('\n'));
