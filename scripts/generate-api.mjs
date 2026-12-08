// Gera src/api/schema.d.ts a partir do Swagger do backend.
// Uso: npm run api:generate            (lê http://localhost:3000/docs-json)
//      API_SPEC_URL=https://... npm run api:generate
// Salva também o JSON em src/api/openapi.json, para ver a diferença no PR.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const specUrl = process.env.API_SPEC_URL ?? 'http://localhost:3000/docs-json';
const apiDir = join(import.meta.dirname, '..', 'src', 'api');
const specFile = join(apiDir, 'openapi.json');

const res = await fetch(specUrl).catch((err) => {
  console.error(`Não consegui abrir ${specUrl}. O backend está rodando?\n${err.message}`);
  process.exit(1);
});
if (!res.ok) {
  console.error(`${specUrl} respondeu ${res.status}.`);
  process.exit(1);
}
writeFileSync(specFile, JSON.stringify(await res.json(), null, 2) + '\n');

// openapi-typescript roda via npx porque ainda pede TypeScript 5 como peer.
execFileSync('npx', ['-y', 'openapi-typescript@7', specFile, '-o', join(apiDir, 'schema.d.ts')], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
