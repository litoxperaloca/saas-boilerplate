import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const datasetFile = path.join(root, 'evals', 'datasets', 'agent-smoke.jsonl');
const requiredPromptFiles = [
  path.join(root, 'prompts', 'system', 'base.md'),
  path.join(root, 'prompts', 'system', 'agent.md')
];

const assertFileExists = (filePath) => {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required file: ${path.relative(root, filePath)}`);
  }
};

const loadJsonLines = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf8');
  return content
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      try {
        return JSON.parse(line);
      } catch {
        throw new Error(`Invalid JSONL at line ${index + 1}`);
      }
    });
};

const validateCase = (item, index) => {
  if (typeof item.id !== 'string' || !item.id.trim()) {
    throw new Error(`Dataset case ${index + 1}: missing id`);
  }
  if (typeof item.input !== 'string' || !item.input.trim()) {
    throw new Error(`Dataset case ${index + 1}: missing input`);
  }
  if (typeof item.expected !== 'object' || item.expected === null) {
    throw new Error(`Dataset case ${index + 1}: missing expected object`);
  }
};

const run = () => {
  requiredPromptFiles.forEach(assertFileExists);
  assertFileExists(datasetFile);

  const cases = loadJsonLines(datasetFile);
  if (cases.length === 0) {
    throw new Error('Eval dataset is empty');
  }
  cases.forEach(validateCase);

  // Static baseline checks for now. Can be extended to live model eval calls.
  console.log(`Evals passed (${cases.length} cases validated)`);
};

try {
  run();
} catch (error) {
  console.error(String(error instanceof Error ? error.message : error));
  process.exit(1);
}
