// SQL da carga inicial do catálogo da P&C TEC 3D no Supabase, a partir do export do catálogo.
// Uso: node scripts/pec3d/sql-carga-inicial.mjs <pasta-export> > carga.sql
//   Lê só o catalogo.json do export. Imagens do computador (prévia do fatiador, simulação) não
//   entram: as fotos das peças são as que a equipe envia pelo gestor /3d/admin (bucket "produtos").
//   Reexecutar é seguro: atualiza pelo slug (on conflict).
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const ORIGEM = process.argv[2]
if (!ORIGEM) {
  console.error('informe a pasta do export')
  process.exit(1)
}
const { produtos } = JSON.parse(await readFile(join(ORIGEM, 'catalogo.json'), 'utf8'))

const txt = (v) => (v === null || v === undefined || v === '' ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
const arr = (a) => `array[${(a ?? []).map(txt).join(', ')}]::text[]`
const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? 'null' : String(Number(v)))

const linhas = produtos.map((p, i) => {
  // só fotos tiradas das peças; imagens do computador (prévia do fatiador, simulação) não entram
  const f = (p.fotos ?? []).find((x) => !['previa', 'simulacao'].includes(x.tipo))
  const fotos = f ? [{ caminho: `/3d/fotos/${p.slug}.webp`, legenda: f.legenda ?? p.nome, tipo: f.tipo ?? 'foto', largura: f.largura, altura: f.altura }] : []
  return `  (${txt(p.slug)}, ${txt(p.nome)}, ${txt(p.descricao ?? '')}, ${num(p.preco)}, ${txt(p.status)}, ${(i + 1) * 10}, ${txt(p.linha)}, ${arr(p.cores)}, ${arr(p.variacoes)}, ${arr(p.personalizacao)}, ${txt(p.medidas_texto)}, ${txt(p.material)}, ${txt(p.credito)}, ${txt(JSON.stringify(fotos))}::jsonb)`
})

console.log(`insert into public.produtos (slug, nome, descricao, preco, status, ordem, linha, cores, variacoes, personalizacao, medidas_texto, material, credito, fotos) values
${linhas.join(',\n')}
on conflict (slug) do update set
  nome = excluded.nome, descricao = excluded.descricao, preco = excluded.preco, status = excluded.status,
  ordem = excluded.ordem, linha = excluded.linha, cores = excluded.cores, variacoes = excluded.variacoes,
  personalizacao = excluded.personalizacao, medidas_texto = excluded.medidas_texto, material = excluded.material,
  credito = excluded.credito, fotos = excluded.fotos;`)
