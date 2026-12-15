// Seção "Catálogo" da página /3d a partir do export do catálogo da P&C TEC 3D.
// Uso: node scripts/pec3d/gerar-catalogo.mjs <pasta-export>
//   <pasta-export> = catalogo/_export da pasta da impressora (fora do repositório). Só são lidos o
//   catalogo.json e as fotos que ele cita: o resto daquela pasta tem custos internos.
// Grava as fotos em public/3d/fotos/ e escreve o HTML da seção em public/3d/catalogo/index.html, entre
// <!-- CATALOGO:INICIO --> e <!-- CATALOGO:FIM --> (a página fica sem script, dentro da CSP rígida).
import sharp from 'sharp'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join, normalize, sep } from 'node:path'

const ORIGEM = process.argv[2]
if (!ORIGEM) {
  console.error('informe a pasta do export: node scripts/pec3d/gerar-catalogo.mjs <pasta>')
  process.exit(1)
}
const PAGINA = 'public/3d/catalogo/index.html'
const FOTOS = 'public/3d/fotos'
const INSTAGRAM = 'https://instagram.com/pectec3d'

const dados = JSON.parse(await readFile(join(ORIGEM, 'catalogo.json'), 'utf8'))
const produtos = dados.produtos.filter((p) => p.status !== 'pausado')

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Preço de venda; vazio = "Sob consulta"
const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
function preco(p) {
  if (p.status === 'esgotado') return 'Esgotado'
  const v = p.preco
  if (v === null || v === undefined || v === '') return 'Sob consulta'
  const n = typeof v === 'number' ? v : Number(String(v).replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? real.format(n) : 'Sob consulta'
}

// Fotos: só arquivos dentro de fotos/ do export, reduzidos para o tamanho em que a página mostra
await rm(FOTOS, { recursive: true, force: true })
await mkdir(FOTOS, { recursive: true })
const fotoDe = new Map()
for (const p of produtos) {
  const f = p.fotos?.[0]
  if (!f) continue
  const rel = normalize(f.arquivo)
  if (!rel.startsWith(`fotos${sep}`) || rel.includes('..')) throw new Error(`foto fora do export: ${f.arquivo}`)
  const nome = `${p.slug}.webp`
  const saida = await sharp(join(ORIGEM, rel)).resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(join(FOTOS, nome))
  fotoDe.set(p.slug, { src: `/3d/fotos/${nome}`, largura: saida.width, altura: saida.height, legenda: f.legenda, tipo: f.tipo })
}

const ICONE_INSTA = '<svg class="ico-insta" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.3" cy="6.7" r="1" /></svg>'

const cartoes = produtos.map((p) => {
  const foto = fotoDe.get(p.slug)
  const midia = foto
    ? `<img src="${foto.src}" width="${foto.largura}" height="${foto.altura}" alt="${esc(foto.legenda || p.nome)}" loading="lazy" />` +
      (foto.tipo === 'previa' || foto.tipo === 'simulacao' ? '<span class="produto__aviso">Imagem do computador</span>' : '')
    : '<img class="produto__sem-foto" src="/3d/logo-sm.webp" width="120" height="107" alt="" loading="lazy" /><span class="produto__aviso">Foto em breve</span>'
  return `        <article class="produto">
          <div class="produto__midia">${midia}</div>
          <div class="produto__corpo">
            <h3>${esc(p.nome)}</h3>
            <p>${esc(p.descricao)}</p>${p.credito ? `\n            <p class="produto__credito">${esc(p.credito)}</p>` : ''}
            <div class="produto__pe">
              <b class="produto__preco">${preco(p)}</b>
              <a class="botao botao--pequeno" href="${INSTAGRAM}" target="_blank" rel="noopener">${ICONE_INSTA}Comprar</a>
            </div>
          </div>
        </article>`
})

const secao = `<!-- CATALOGO:INICIO (gerado por scripts/pec3d/gerar-catalogo.mjs; não edite à mão) -->
    <section class="secao" id="catalogo">
      <h1 class="titulo-pagina">Catálogo</h1>
      <p class="frase">Escolha a sua e fale com a gente!</p>
      <div class="catalogo">
${cartoes.join('\n')}
      </div>
      <p class="catalogo__aviso">Frete, retirada em Itabuna e pagamento (Pix ou Mercado Pago) são combinados pelo Instagram.</p>
    </section>
    <!-- CATALOGO:FIM -->`

const html = await readFile(PAGINA, 'utf8')
const ini = html.indexOf('<!-- CATALOGO:INICIO')
const fim = html.indexOf('<!-- CATALOGO:FIM -->')
if (ini < 0 || fim < 0) throw new Error('marcadores do catálogo não encontrados na página')
await writeFile(PAGINA, html.slice(0, ini) + secao + html.slice(fim + '<!-- CATALOGO:FIM -->'.length))
console.log(`ok  ${produtos.length} produtos no catálogo (${fotoDe.size} com foto)`)
