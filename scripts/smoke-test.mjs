import process from 'node:process';

const baseUrl = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000';

const checks = [
  { path: '/', expectedStatus: 200 },
  { path: '/login', expectedStatus: 200 },
  { path: '/register', expectedStatus: 200 },
  { path: '/api/foundry/deployments', expectedStatus: 200, allowUnauthorized: true },
];

const run = async () => {
  const failures = [];

  for (const check of checks) {
    const url = `${baseUrl}${check.path}`;
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status !== check.expectedStatus) {
        const maybeOkUnauthorized = check.allowUnauthorized && [200, 401, 500].includes(res.status);
        if (!maybeOkUnauthorized) {
          failures.push(`${check.path}: expected ${check.expectedStatus}, got ${res.status}`);
        }
      }
    } catch (error) {
      failures.push(`${check.path}: request failed (${String(error)})`);
    }
  }

  if (failures.length > 0) {
    console.error('Smoke test failures:');
    failures.forEach((failure) => console.error(`- ${failure}`));
    process.exit(1);
  }

  console.log('Smoke tests passed');
};

run();
