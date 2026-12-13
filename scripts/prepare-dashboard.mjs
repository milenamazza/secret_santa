import { readFile, writeFile } from 'node:fs/promises'
import { stripTypeScriptTypes } from 'node:module'
import { spawnSync } from 'node:child_process'

const root = new URL('../', import.meta.url)
const site = process.argv[2]
if (!site) throw new Error('Indica l’URL pubblico del sito come argomento.')
const siteUrl = new URL(site)
if (
  siteUrl.protocol !== 'https:' &&
  siteUrl.hostname !== '127.0.0.1' &&
  siteUrl.hostname !== 'localhost'
)
  throw new Error('Usa HTTPS per il sito pubblico.')

const draw = await readFile(new URL('supabase/functions/_shared/draw.ts', root), 'utf8')
const original = await readFile(new URL('supabase/functions/quick-function/index.ts', root), 'utf8')
const config = JSON.parse(
  await readFile(new URL('supabase/functions/quick-function/deno.json', root), 'utf8'),
)
const sdk = config.imports['@supabase/supabase-js']
const handler = original
  .replace("import { createClient } from '@supabase/supabase-js'", '')
  .replace("import { drawAssignments } from '../_shared/draw.ts'", '')
  .replace(
    "Deno.env.get('SITE_URL') ?? ''",
    "Deno.env.get('SITE_URL') ?? " + JSON.stringify(siteUrl.href),
  )
if (handler.includes('../_shared/')) throw new Error('Import relativo non risolto.')
const output =
  '// Generato dai sorgenti testati: non modificare direttamente.\n' +
  '// Dashboard: nome funzione quick-function; Verify JWT with legacy secret disattivato.\n' +
  '// Il bearer token viene comunque verificato con auth.getUser a ogni operazione.\n' +
  `import { createClient } from '${sdk}'\n\n` +
  draw +
  '\n' +
  handler

// Parse the exact single-file payload without executing it or importing services.
const js = stripTypeScriptTypes(output)
const check = spawnSync(process.execPath, ['--check', '--input-type=module'], {
  input: js,
  encoding: 'utf8',
})
if (check.status !== 0) throw new Error(check.stderr || 'Errore nella sintassi del file generato.')
await writeFile(new URL('docs/santa-da-incollare.ts', root), output, 'utf8')
console.log('Pronto: docs/santa-da-incollare.ts')
