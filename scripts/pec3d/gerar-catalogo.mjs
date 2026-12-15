// Catálogo de reserva da página /3d/catalogo, gerado a partir do catálogo no Supabase.
// Uso: node scripts/pec3d/gerar-catalogo.mjs
//   Lê os produtos pela leitura pública (chave publicável, a mesma do site) e escreve o HTML em
//   public/3d/catalogo/index.html, entre <!-- CATALOGO:INICIO --> e <!-- CATALOGO:FIM -->. É o que
//   aparece se o Supabase falhar; com ele no ar, o catalogo.js troca pelo que está no banco.
//   Só entram fotos tiradas das peças: imagens do computador (prévia do fatiador, simulação) não.
import { readFile, writeFile } from 'node:fs/promises'

const SUPABASE_URL = 'https://wxhbcgqnscrxkntrpoyb.supabase.co'
const SUPABASE_CHAVE = 'sb_publishable_Unq-7QGi77RhMd0_0A_caA_mbzgI42W'
const PAGINA = 'public/3d/catalogo/index.html'
const INSTAGRAM_DIRECT = 'https://ig.me/m/pectec3d'
const IMAGEM_DO_COMPUTADOR = ['previa', 'simulacao']

const resp = await fetch(`${SUPABASE_URL}/rest/v1/produtos?select=slug,nome,descricao,preco,status,credito,fotos,categoria&status=not.in.(pausado,rascunho)&order=ordem.asc,nome.asc`, {
  headers: { apikey: SUPABASE_CHAVE },
})
if (!resp.ok) throw new Error(`Supabase respondeu ${resp.status}`)
const produtos = await resp.json()

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Preço de venda; vazio = "Sob consulta"
const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
function preco(p) {
  if (p.status === 'esgotado') return 'Esgotado'
  if (p.status === 'sob_encomenda') return 'Sob encomenda'
  const n = p.preco === null || p.preco === undefined || p.preco === '' ? NaN : Number(p.preco)
  return Number.isFinite(n) && n > 0 ? real.format(n) : 'Sob consulta'
}
const urlMiniatura = (c) => (c.startsWith('/3d/fotos/') && c.endsWith('.webp') ? c.replace(/\.webp$/, '-480.webp') : urlFoto(c))
const urlFoto = (c) => (c.startsWith('/') ? c : `${SUPABASE_URL}/storage/v1/object/public/produtos/${c.split('/').map(encodeURIComponent).join('/')}`)
const fotosDe = new Map(
  produtos.map((p) => [p.slug, (p.fotos || []).filter((f) => f?.caminho && !IMAGEM_DO_COMPUTADOR.includes(f.tipo)).slice(0, 3).map((f) => urlFoto(f.caminho)).join('|')])
)
const fotoDe = new Map(
  produtos
    .map((p) => [p.slug, (p.fotos || []).find((f) => f?.caminho && !IMAGEM_DO_COMPUTADOR.includes(f.tipo))])
    .filter(([, f]) => f)
    .map(([slug, f]) => [slug, { src: urlMiniatura(f.caminho), largura: f.largura, altura: f.altura, legenda: f.legenda, tipo: f.tipo }]),
)

const ICONE_INSTA = '<svg class="ico-insta" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.3" cy="6.7" r="1" /></svg>'

const cartoes = produtos.map((p) => {
  const foto = fotoDe.get(p.slug)
  const midia = foto
    ? `<img src="${esc(foto.src)}"${foto.largura && foto.altura ? ` width="${foto.largura}" height="${foto.altura}"` : ''} alt="${esc(foto.legenda || p.nome)}" loading="lazy" />`+
      (foto.tipo === 'ilustrativa' ? '<span class="produto__aviso">Foto ilustrativa</span>' : '')
    : '<img class="produto__sem-foto" src="/3d/logo-sm.webp" width="120" height="107" alt="" loading="lazy" /><span class="produto__aviso">Foto em breve</span>'
  const link = `/3d/produto?p=${encodeURIComponent(p.slug)}`
  return `        <article class="produto" data-categoria="${esc(p.categoria || 'Outros')}">
          <a class="produto__midia" href="${link}" aria-label="Ver ${esc(p.nome)}">${midia}</a>
          <div class="produto__corpo">
            <h3><a href="${link}">${esc(p.nome)}</a></h3>
            <p>${esc(p.descricao)}</p>${p.credito ? `\n            <p class="produto__credito">${esc(p.credito)}</p>` : ''}
            <div class="produto__pe">
              <b class="produto__preco">${preco(p)}</b>
              <a class="botao botao--pequeno" href="${INSTAGRAM_DIRECT}" target="_blank" rel="noopener" data-comprar="${esc(p.nome)}"${fotosDe.get(p.slug) ? ` data-fotos="${esc(fotosDe.get(p.slug))}"` : ''}>${ICONE_INSTA}${p.status === 'esgotado' ? 'Encomendar' : 'Comprar'}</a>
            </div>
          </div>
        </article>`
})

const secao = `<!-- CATALOGO:INICIO (gerado por scripts/pec3d/gerar-catalogo.mjs; não edite à mão) -->
    <section class="secao" id="catalogo">
      <h1 class="titulo-pagina">Catálogo</h1>
      <p class="frase">Todas as peças, para comprar pelo Instagram!</p>
      <div class="filtro" id="filtro" role="group" aria-label="Filtrar por categoria" hidden></div>
      <div class="catalogo">
${cartoes.join('\n')}
      </div>
    </section>
    <!-- CATALOGO:FIM -->`

const html = await readFile(PAGINA, 'utf8')
const ini = html.indexOf('<!-- CATALOGO:INICIO')
const fim = html.indexOf('<!-- CATALOGO:FIM -->')
if (ini < 0 || fim < 0) throw new Error('marcadores do catálogo não encontrados na página')
await writeFile(PAGINA, html.slice(0, ini) + secao + html.slice(fim + '<!-- CATALOGO:FIM -->'.length))
console.log(`ok  ${produtos.length} produtos no catálogo de reserva (${fotoDe.size} com foto)`)
