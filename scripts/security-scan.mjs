import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const scanDirs = ['app', 'components', 'lib', 'scripts', 'docs', 'prisma'];
const scanFiles = ['.env.example', 'README.md', 'package.json'];

const skipDirNames = new Set(['node_modules', '.next', '.git', 'coverage']);

const forbiddenPatterns = [
  { label: 'Private key marker', regex: /BEGIN (RSA|EC|OPENSSH|PRIVATE) KEY/ },
  { label: 'AWS access key-like token', regex: /AKIA[0-9A-Z]{16}/ },
  { label: 'Potential hardcoded token', regex: /(?:api|access|secret|auth)[-_ ]?key["'\s:=]{1,10}[A-Za-z0-9_\-]{16,}/i }
];

const findings = [];
const allowedFalsePositives = [
  {
    file: '.env.example',
    contains: 'optional-key-if-not-using-aad',
  },
];

const readText = (filePath) => {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return '';
  }
};

const shouldScanFile = (name) => /\.(ts|tsx|js|mjs|cjs|json|md|yml|yaml|env|sh)$/i.test(name);

const inspectFile = (filePath) => {
  const content = readText(filePath);
  if (!content) return;
  const relativeFile = path.relative(root, filePath);

  forbiddenPatterns.forEach((pattern) => {
    const match = content.match(pattern.regex);
    if (match) {
      const sample = match[0].slice(0, 80);
      const allowed = allowedFalsePositives.some(
        (rule) => rule.file === relativeFile && sample.includes(rule.contains),
      );
      if (allowed) return;

      findings.push({
        file: relativeFile,
        label: pattern.label,
        sample,
      });
    }
  });
};

const walk = (dirPath) => {
  if (!fs.existsSync(dirPath)) return;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirNames.has(entry.name)) walk(full);
      continue;
    }
    if (shouldScanFile(entry.name)) inspectFile(full);
  }
};

scanDirs.forEach((dirName) => walk(path.join(root, dirName)));
scanFiles.forEach((fileName) => inspectFile(path.join(root, fileName)));

if (findings.length > 0) {
  console.error('Security scan found potential issues:');
  findings.forEach((finding) => {
    console.error(`- [${finding.label}] ${finding.file} :: ${finding.sample}`);
  });
  process.exit(1);
}

console.log('Security scan passed');
