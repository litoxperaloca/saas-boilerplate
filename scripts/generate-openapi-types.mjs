import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const inputFile = path.join(projectRoot, 'openapi', 'openapi.json');
const outputFile = path.join(projectRoot, 'types', 'openapi.ts');

const openapi = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
const schemas = openapi?.components?.schemas || {};

const toPascal = (value) =>
  String(value)
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

const schemaRefToType = (ref) => {
  const name = String(ref || '').split('/').pop();
  return toPascal(name || 'UnknownType');
};

const resolveType = (schema) => {
  if (!schema) return 'unknown';
  if (schema.$ref) return schemaRefToType(schema.$ref);
  if (schema.oneOf && Array.isArray(schema.oneOf)) {
    return schema.oneOf.map((part) => resolveType(part)).join(' | ');
  }
  if (schema.anyOf && Array.isArray(schema.anyOf)) {
    return schema.anyOf.map((part) => resolveType(part)).join(' | ');
  }
  if (schema.type === 'array') {
    return `${resolveType(schema.items)}[]`;
  }
  if (schema.type === 'object') {
    const props = schema.properties || {};
    const required = new Set(schema.required || []);
    const rows = Object.entries(props).map(([name, propSchema]) => {
      const optional = required.has(name) ? '' : '?';
      return `  ${name}${optional}: ${resolveType(propSchema)};`;
    });
    return `{\n${rows.join('\n')}\n}`;
  }
  if (Array.isArray(schema.type)) {
    return schema.type
      .map((typePart) => (typePart === 'null' ? 'null' : resolveType({ ...schema, type: typePart })))
      .join(' | ');
  }
  switch (schema.type) {
    case 'string':
      if (Array.isArray(schema.enum)) {
        return schema.enum.map((item) => JSON.stringify(String(item))).join(' | ');
      }
      return 'string';
    case 'number':
    case 'integer':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'null':
      return 'null';
    default:
      return 'unknown';
  }
};

const lines = [];
lines.push('// Auto-generated from openapi/openapi.json');
lines.push('// Do not edit manually. Run: npm run openapi:types');
lines.push('');

Object.entries(schemas).forEach(([name, schema]) => {
  const typeName = toPascal(name);
  const resolved = resolveType(schema);
  lines.push(`export type ${typeName} = ${resolved};`);
  lines.push('');
});

fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, `${lines.join('\n')}\n`);

console.log(`OpenAPI types generated at ${path.relative(projectRoot, outputFile)}`);
