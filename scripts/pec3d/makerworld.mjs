// P&C TEC 3D — produtos sob encomenda a partir dos modelos do MakerWorld (scripts/pec3d/makerworld-modelos.mjs).
// Uso: node scripts/pec3d/makerworld.mjs <pasta com <id>.orig das capas> <capas.tsv (id<TAB>url de origem)>
// Gera public/3d/fotos/<slug>-mw.webp (até 1000 px), e imprime o SQL (cole em supabase/pec3d/dados/).
// Depois rode scripts/pec3d/miniaturas.mjs para as versões -480.
import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MODELOS, credito } from './makerworld-modelos.mjs'

const [pasta, tsv] = process.argv.slice(2)
const origem = new Map(readFileSync(tsv, 'utf8').trim().split('\n').map((l) => l.trim().split('\t')).map(([id, url]) => [Number(id), url]))
const q = (s) => (s === null || s === undefined ? 'null' : `'${String(s).replace(/'/g, "''")}'`)
const out = ['-- P&C TEC 3D: modelos do MakerWorld vendidos sob encomenda (licença conferida em 15/12/2026).', '-- Gerado por scripts/pec3d/makerworld.mjs. A capa de cada modelo é "Foto ilustrativa".', 'begin;']
for (const m of MODELOS) {
  const slug = m.junta || m.slug
  out.push('', `-- ${m.id}: https://makerworld.com/en/models/${m.id} · ${m.autor}, ${m.lic}`)
  let foto = null
  if (m.foto !== false) {
    const nome = `${slug}-mw.webp`
    const s = await sharp(join(pasta, `${m.id}.orig`)).rotate().resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(join('public/3d/fotos', nome))
    foto = { caminho: `/3d/fotos/${nome}`, legenda: m.nome || '', tipo: 'ilustrativa', largura: s.width, altura: s.height, origem: origem.get(m.id) }
    out.push(`-- capa: ${origem.get(m.id)}`)
  } else out.push('-- capa não usada (texto, logo, nomes ou rostos na imagem, ou pequena demais): fica "Foto em breve"')
  const fotoJson = foto ? q(JSON.stringify([foto])) + '::jsonb' : `'[]'::jsonb`
  if (m.junta) {
    out.push(`update public.produtos set credito = ${q(credito(m))}${foto ? `, fotos = fotos || ${fotoJson}` : ''} where slug = ${q(slug)} and not fotos @> ${q(JSON.stringify([{ caminho: foto?.caminho }]))}::jsonb;`)
    continue
  }
  out.push(
    `insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values (${q(slug)}, ${q(m.nome)}, ${q(m.descricao)}, null, 'sob_encomenda', ${m.ordem}, ${q(m.categoria)}, ${q(credito(m))}, ${fotoJson}, '{}', '{}', '{}')`,
    `  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;`,
  )
}
out.push('', 'commit;')
console.log(out.join('\n'))
