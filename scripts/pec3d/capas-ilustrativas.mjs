// Capas de biblioteca (com licença comercial) como fotos ilustrativas dos produtos.
// Uso: node scripts/pec3d/capas-ilustrativas.mjs <pasta-capas> > capas.sql
//   <pasta-capas>/<slug>/*.(jpg|jpeg|png|webp) → public/3d/fotos/<slug>-ilustrativa-<n>.webp (até 1000 px)
//   e imprime o SQL que acrescenta as fotos ao produto com tipo "ilustrativa" (selo "Foto
//   ilustrativa" no site). Fotos reais (tipo "foto") que o produto já tiver continuam na frente.
//   Antes de rodar, confira as capas: nada com marca d'água, logo, texto de terceiros ou personagem.
import sharp from 'sharp'
import { readdir } from 'node:fs/promises'
import { join, extname } from 'node:path'

const ORIGEM = process.argv[2]
if (!ORIGEM) {
  console.error('informe a pasta das capas: node scripts/pec3d/capas-ilustrativas.mjs <pasta>')
  process.exit(1)
}
const SAIDA = 'public/3d/fotos'
const IMAGEM = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const txt = (v) => `'${String(v).replace(/'/g, "''")}'`

const linhas = []
for (const pasta of (await readdir(ORIGEM, { withFileTypes: true })).filter((d) => d.isDirectory())) {
  const slug = pasta.name
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    console.error(`pulado (nome de pasta não é um slug): ${slug}`)
    continue
  }
  const arquivos = (await readdir(join(ORIGEM, slug))).filter((a) => IMAGEM.has(extname(a).toLowerCase())).sort()
  const fotos = []
  for (const [k, arquivo] of arquivos.entries()) {
    const nome = `${slug}-ilustrativa-${k + 1}.webp`
    const s = await sharp(join(ORIGEM, slug, arquivo)).rotate().resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(SAIDA, nome))
    fotos.push({ caminho: `/3d/fotos/${nome}`, legenda: 'Foto ilustrativa do modelo', tipo: 'ilustrativa', largura: s.width, altura: s.height })
  }
  if (!fotos.length) continue
  console.error(`ok  ${slug}: ${fotos.length} capa(s)`)
  // mantém as fotos reais na frente; troca as ilustrativas antigas deste produto pelas novas
  linhas.push(`update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || ${txt(JSON.stringify(fotos))}::jsonb
where slug = ${txt(slug)};`)
}
console.log(linhas.join('\n'))
