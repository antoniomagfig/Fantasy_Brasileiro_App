// Gera src/api/generated.ts (funções axios + tipos) a partir do Swagger do backend.
// Uso: npm run api:generate            (lê http://localhost:3000/docs-json)
//      API_SPEC_URL=https://... npm run api:generate
// Salva também o JSON em src/api/openapi.json, para ver a diferença no PR.
// A configuração do gerador fica em orval.config.ts.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const specUrl = process.env.API_SPEC_URL ?? 'http://localhost:3000/docs-json';
const root = join(import.meta.dirname, '..');
const apiDir = join(root, 'src', 'api');

const res = await fetch(specUrl).catch((err) => {
  console.error(`Não consegui abrir ${specUrl}. O backend está rodando?\n${err.message}`);
  process.exit(1);
});
if (!res.ok) {
  console.error(`${specUrl} respondeu ${res.status}.`);
  process.exit(1);
}
writeFileSync(join(apiDir, 'openapi.json'), JSON.stringify(await res.json(), null, 2) + '\n');

const run = (cmd, args) =>
  execFileSync(cmd, args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
run('npx', ['orval', '--config', 'orval.config.ts']);
run('npx', ['prettier', '--write', 'src/api/generated.ts', 'src/api/openapi.json']);
