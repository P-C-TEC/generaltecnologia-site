// Telas da página /3d para o cartão da P&C TEC 3D na home (capturas/pec3d-*.png).
// Uso: node scripts/pec3d/capturar-pagina.mjs [url] [pasta]   (padrão: o site no ar e capturas/)
// Depois: node scripts/otimizar-imagens.mjs
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
const base = process.argv[2] ?? 'https://pectecs.com.br/3d'
const saida = process.argv[3] ?? 'capturas'
await mkdir(saida, { recursive: true })
const b = await chromium.launch()
for (const t of [
  { s: 'desk', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false },
  { s: 'cel', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true },
]) {
  const ctx = await b.newContext({ viewport: t.viewport, deviceScaleFactor: t.deviceScaleFactor, isMobile: t.isMobile, reducedMotion: 'reduce', locale: 'pt-BR' })
  const p = await ctx.newPage()
  await p.goto(base, { waitUntil: 'networkidle' })
  await p.waitForTimeout(1200)
  for (let i = 0; i < 2; i++) {
    await p.evaluate((y) => window.scrollTo(0, y), i * t.viewport.height)
    await p.waitForTimeout(500)
    await p.screenshot({ path: `${saida}/pec3d-${t.s}-${i + 1}.png` })
  }
  await ctx.close()
}
await b.close()
