// Imagens da página /3d (P&C TEC 3D) a partir dos arquivos finais da marca.
// Uso: node scripts/pec3d/gerar-imagens.mjs <pasta-final>
//   <pasta-final> = marca/pec-3d/final da pasta da empresa (fora do repositório), com
//   logo.svg, logo.png, card-1.jpg e card-2.jpg. A pasta de origem só é lida.
// Grava em public/3d/: logo.svg, cards, recortes das peças, ícones e a imagem de compartilhamento.
import sharp from 'sharp'
import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const ORIGEM = process.argv[2]
const SAIDA = process.argv[3] ?? 'public/3d'
if (!ORIGEM) {
  console.error('informe a pasta final da marca: node scripts/pec3d/gerar-imagens.mjs <pasta>')
  process.exit(1)
}
await mkdir(SAIDA, { recursive: true })
const de = (nome) => join(ORIGEM, nome)
const para = (nome) => join(SAIDA, nome)
const BEGE = { r: 246, g: 239, b: 231 }

await copyFile(de('logo.svg'), para('logo.svg'))

// Cards: mesmo tamanho, JPEG progressivo mais leve
for (const card of ['card-1.jpg', 'card-2.jpg']) {
  await sharp(de(card)).jpeg({ quality: 82, progressive: true, mozjpeg: true }).toFile(para(card))
}

// Recortes das peças, quadrados, a partir dos cards (854 x 1280). As caixas valem para a
// composição dos cards da Laryssa; se a arte mudar de lugar, ajuste aqui.
const PECAS = [
  { nome: 'peca-ore-confie.jpg', card: 'card-1.jpg', caixa: { left: 15, top: 375, width: 460, height: 460 } },
  { nome: 'peca-mini-jesus.jpg', card: 'card-1.jpg', caixa: { left: 150, top: 372, width: 250, height: 250 } },
  { nome: 'peca-nossa-senhora.jpg', card: 'card-2.jpg', caixa: { left: 0, top: 380, width: 450, height: 450 } },
  { nome: 'peca-bandeja.jpg', card: 'card-2.jpg', caixa: { left: 20, top: 505, width: 450, height: 450 } },
]
for (const p of PECAS) {
  await sharp(de(p.card)).extract(p.caixa).resize(600, 600, { fit: 'cover' }).jpeg({ quality: 82, progressive: true, mozjpeg: true }).toFile(para(p.nome))
}

// Ícones: a logo no centro de um quadrado bege
for (const lado of [64, 180]) {
  const logo = await sharp(de('logo.png')).resize(Math.round(lado * 0.86), Math.round(lado * 0.86), { fit: 'inside', background: { ...BEGE, alpha: 0 } }).png().toBuffer()
  await sharp({ create: { width: lado, height: lado, channels: 4, background: { ...BEGE, alpha: 1 } } })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(para(`icone-${lado}.png`))
}

// Compartilhamento (1200 x 630): fundo bege, logo à esquerda e os dois cards à direita
const altura = 560
const largCard = Math.round((854 / 1280) * altura)
const cards = await Promise.all(['card-1.jpg', 'card-2.jpg'].map((c) => sharp(de(c)).resize(largCard, altura).toBuffer()))
const logoOg = await sharp(de('logo.png')).resize(440, 300, { fit: 'inside' }).png().toBuffer()
const { width: lw, height: lh } = await sharp(logoOg).metadata()
await sharp({ create: { width: 1200, height: 630, channels: 3, background: BEGE } })
  .composite([
    { input: logoOg, left: Math.round((1200 - 2 * largCard - 60 - lw) / 2), top: Math.round((630 - lh) / 2) },
    { input: cards[0], left: 1200 - 2 * largCard - 50, top: 35 },
    { input: cards[1], left: 1200 - largCard - 30, top: 35 },
  ])
  .jpeg({ quality: 84, progressive: true, mozjpeg: true })
  .toFile(para('og-pec3d.jpg'))

console.log(`ok  imagens da P&C TEC 3D em ${SAIDA}`)
