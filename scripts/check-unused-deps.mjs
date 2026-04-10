import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const pkg = JSON.parse(
  fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'),
);

const scanRoots = ['app', 'lib', 'hooks', 'components', 'store', 'prisma', 'scripts'];
const scanFiles = [
  'next.config.ts',
  'postcss.config.mjs',
  'vitest.config.ts',
  'eslint.config.mjs',
  'middleware.ts',
  'setupTests.ts',
];

const skipDirs = new Set(['node_modules', '.next', '.git']);
const sourceFiles = [];

const walk = (dirPath) => {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(fullPath);
      continue;
    }
    if (/\.(ts|tsx|js|mjs|cjs|json|css|md)$/.test(entry.name)) {
      sourceFiles.push(fullPath);
    }
  }
};

for (const root of scanRoots) walk(path.join(projectRoot, root));
for (const file of scanFiles) {
  const fullPath = path.join(projectRoot, file);
  if (fs.existsSync(fullPath)) sourceFiles.push(fullPath);
}

const corpus = sourceFiles
  .map((file) => {
    try {
      return fs.readFileSync(file, 'utf8');
    } catch {
      return '';
    }
  })
  .join('\n');

const alwaysKeep = new Set(['react-dom', 'autoprefixer', 'postcss', 'prisma']);

const isUsed = (name) => {
  if (alwaysKeep.has(name)) return true;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [
    new RegExp(`from\\s+['"]${escaped}(['"/]|['"])`, 'm'),
    new RegExp(`require\\(['"]${escaped}(['"/]|['"])`, 'm'),
    new RegExp(`"${escaped}"`, 'm'),
    new RegExp(`\\b${escaped}\\b`, 'm'),
  ];
  return patterns.some((pattern) => pattern.test(corpus));
};

const dependencies = Object.keys(pkg.dependencies || {});
const unused = dependencies.filter((name) => !isUsed(name));

if (unused.length > 0) {
  console.error('Unused dependencies detected:');
  for (const dep of unused) console.error(`- ${dep}`);
  process.exit(1);
}

console.log('No unused runtime dependencies found.');
