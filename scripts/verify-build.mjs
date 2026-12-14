import { readFile, stat } from 'node:fs/promises'
import { resolve, relative, isAbsolute } from 'node:path'

const root = resolve('dist')
const html = await readFile(resolve(root, 'index.html'), 'utf8')
const source = html.match(/<script\b[^>]*\bsrc=["']([^"']+)["']/)?.[1]
if (html.length < 200 || !source || !html.includes('elfi:ready'))
  throw new Error('La pagina iniziale è vuota, incompleta o priva del recupero di avvio.')
const path = new URL(source, 'https://build.invalid').pathname
const assets = path.indexOf('/assets/')
if (assets < 0) throw new Error('Il modulo principale non si trova negli asset compilati.')
const entry = resolve(root, path.slice(assets + 1))
const child = relative(root, entry)
if (child.startsWith('..') || isAbsolute(child) || (await stat(entry)).size === 0)
  throw new Error('Il file JavaScript iniziale non è valido.')
console.log(`Build verificata: HTML ${Buffer.byteLength(html)} byte, modulo JavaScript presente.`)
