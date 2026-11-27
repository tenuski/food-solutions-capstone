import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import './sites-env.mjs';

if (!existsSync('dist/server/wrangler.json')) throw new Error('Ejecute npm run build antes de npm run db:local.');
// These migrations only create missing tables/indexes; existing rows remain intact.
const files = ['0000_cheerful_old_lace.sql', '0001_flavor_catalog.sql', '0002_content_followup.sql', '0003_roles_rules.sql', '0004_sales.sql'];
for (const file of files) {
  const sql = readFileSync(`drizzle/${file}`, 'utf8').replace(/CREATE TABLE `(\w+)`/g, 'CREATE TABLE IF NOT EXISTS `$1`');
  const result = spawnSync(process.execPath, ['--import', './scripts/sites-env.mjs', './node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', '--local', '--config', 'dist/server/wrangler.json', '--persist-to', '.wrangler/state', '--command', sql], { stdio:'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('Base local preparada. Se conservaron los registros existentes.');
