// Miniaturas leves das fotos do catálogo: public/3d/fotos/<nome>.webp → <nome>-480.webp (480 px de largura).
// Os cartões usam a miniatura (srcset) e só a página do produto carrega a foto grande.
// Uso: node scripts/pec3d/miniaturas.mjs   (refaz só as que faltam; --todas refaz tudo)
import sharp from 'sharp'
import { readdir, access } from 'node:fs/promises'
import { join } from 'node:path'

const PASTA = 'public/3d/fotos'
const todas = process.argv.includes('--todas')
let feitas = 0
for (const nome of await readdir(PASTA)) {
  if (!nome.endsWith('.webp') || nome.endsWith('-480.webp')) continue
  const destino = join(PASTA, nome.replace(/\.webp$/, '-480.webp'))
  if (!todas && (await access(destino).then(() => true, () => false))) continue
  await sharp(join(PASTA, nome)).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 76 }).toFile(destino)
  feitas++
}
console.log(`ok  ${feitas} miniatura(s)`)
