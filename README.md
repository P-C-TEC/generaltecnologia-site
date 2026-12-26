# generaltecnologia-site

Site institucional da **Perdigão & Carneiro Tecnologias LTDA** (marca P&C Tec), publicado em
`pectecs.com.br` pela Vercel (projeto `general-tecnologia/generaltecnologia-landing`). Todo push na
`main` vira deploy de produção; os outros ramos geram prévias. `generaltecnologia.com` e `www`
redirecionam para `pectecs.com.br` (308). O produto roda em `gtrestaurante.app`; desde 18/11/2026 o
endereço antigo `gtrestaurante.generaltecnologia.com` só redireciona para ele.

A home é um app React + Vite + Framer Motion, com CSS próprio em `src/b/`: fundo claro, fonte
Quantico nos títulos, títulos em escada, a logo registrada animada na hero e os produtos em rolagem
horizontal. As páginas de produto e as legais continuam estáticas em `public/`.

## Estrutura

- `index.html` + `src/` — a home.
- `privacidade.html` — política de privacidade do site (formulário de contato).
- `api/contato.ts` e `api/desafio.ts` — funções da Vercel do formulário de contato (ver abaixo).
- `public/gtrestaurante/` — página de vendas do GTRestaurante (HTML, `gtr.css` e `gtr.js` próprios, sem
  framework), termos e privacidade (gerados, ver abaixo) e as telas do app em `telas/`.
- `public/plantemo/` — página antiga do Plantemo, **fora do ar**: `/plantemo`, `/plantemo/termos` e
  `/plantemo/privacidade` levam para plantemo.com.br (ver abaixo). Só as imagens ainda são servidas.
- `public/3d/` — loja da P&C TEC 3D, a marca de peças impressas em 3D (`p3d.css` próprio): início (destaques à
  venda), `catalogo/` e `produto/` (lidos do Supabase) e `personalizar/`. O gestor é `public/gestor3d/`.
  As imagens saem dos arquivos finais da marca pelo `scripts/pec3d/gerar-imagens.mjs` (ver abaixo).
- `public/brand/` — logos e os manuais de identidade (os manuais ficam fora da busca pelo
  `robots.txt`: não são segredo, mas não são linkados de lugar nenhum).
- `public/robots.txt` e `public/sitemap.xml` — busca.
- `vercel.json` — build, `cleanUrls` e os **cabeçalhos de segurança** (ver Segurança).
- `scripts/` — ferramentas locais (imagens, logo, ícones, testes de tela, páginas do Plantemo e do
  GTRestaurante).

## Comandos

```bash
npm install
npm run dev                          # servidor local; o formulário roda em modo de teste
npm run build                        # build (sai com noindex; ver "Indexação")
node scripts/testar-telas.mjs [url] [prefixo]   # fotos em teste/ + checagem de rolagem lateral
node scripts/capturar-telas.mjs      # recaptura as telas dos produtos em capturas/
node scripts/otimizar-imagens.mjs    # converte as capturas usadas para WebP em public/telas/
node scripts/vetorizar-logo.mjs      # redesenha a logo em src/b/logoVetor.ts (ver "Marca")
node scripts/gerar-icones.mjs        # SVGs da logo e ícones quadrados (aba e tela inicial)
node scripts/plantemo/gerar-legais.mjs   # páginas legais do Plantemo a partir do Markdown
node scripts/gtrestaurante/capturar-app.mjs [perfil]   # telas internas do app (conta demo; ver abaixo)
node scripts/gtrestaurante/otimizar-telas.mjs         # telas, imagem de compartilhamento e ícones
node scripts/gtrestaurante/gerar-legais.mjs           # termos e privacidade do GTRestaurante
node scripts/pec3d/gerar-imagens.mjs <pasta-final>    # logo, cards, recortes das peças e og da P&C TEC 3D
node scripts/pec3d/capturar-pagina.mjs [url]          # telas do /3d para o cartão da home
node scripts/pec3d/gerar-catalogo.mjs                 # catálogo de reserva do /3d/catalogo, a partir do Supabase
node scripts/pec3d/sql-carga-inicial.mjs <pasta-export> # SQL da carga inicial dos produtos no Supabase
node scripts/pec3d/testar-gestor.mjs [url]            # testes do catálogo e do gestor (com vite preview na 5192)
node scripts/pec3d/capas-ilustrativas.mjs <pasta>      # capas de biblioteca → fotos ilustrativas + SQL
node scripts/pec3d/miniaturas.mjs                     # miniaturas de 480 px das fotos de /3d/fotos (rode após incluir fotos)
```

## Indexação

Nenhuma prévia pode ir parar no Google, e o domínio oficial precisa aparecer:

- o cabeçalho `X-Robots-Tag: noindex` vai em **qualquer endereço que não seja** `pectecs.com.br`
  (regra com `missing: host` no `vercel.json`);
- a meta `noindex` só sai do HTML na publicação de produção do projeto dono do domínio
  (`VERCEL_ENV=production` e `VERCEL_PROJECT_PRODUCTION_URL=pectecs.com.br`, no `vite.config.ts`),
  ou com `vite build --mode producao`.

## Formulário de contato

Todo botão de contato abre um formulário (nome, telefone, e-mail, assunto opcional e "descreva o
que você precisa"). O envio vai para `api/contato.ts`, que manda a mensagem pela conta Google
Workspace da empresa para `vendas@pectecs.com.br`. O "responder" do e-mail recebido vai
direto para quem escreveu, e o e-mail traz um link para responder pelo WhatsApp. O e-mail mostrado
no site é `contato@pectecs.com.br`.

Para funcionar, o projeto da Vercel precisa das variáveis (Settings → Environment Variables, em
Production e Preview):

1. `SMTP_USER`: a conta Google que envia (ex.: `vendaspectec@generaltecnologia.com`);
2. `SMTP_PASS`: uma **senha de app** dessa conta (myaccount.google.com/apppasswords; exige a
   verificação em duas etapas ligada);
3. opcional, `CONTATO_PARA`: outra caixa de destino.

Sem elas, o formulário avisa que o envio está indisponível e mostra o e-mail de contato. Em
`npm run dev` nada é enviado: a mensagem aparece no terminal.

### Proteção contra robôs

- **Prova de trabalho** (`api/_desafio.ts`, `src/b/provaDeTrabalho.ts`, o esquema do ALTCHA, sem
  serviço externo): `GET /api/desafio` entrega um desafio assinado; o navegador o resolve em segundo
  plano enquanto a pessoa preenche (cerca de 0,2–0,8 s no computador, até ~3 s num celular
  simples) e o envio só é aceito com a solução. Cada desafio expira em 10 minutos e vale uma vez. A
  chave da assinatura é derivada de `SMTP_PASS`: não há segredo a mais para cadastrar.
- Só aceita POST JSON vindo do próprio site (`Origin`), com até 16 KB.
- Campo-isca invisível, tempo mínimo de preenchimento e limite de 5 envios por IP a cada 10 minutos.
- Reforço recomendado (feito no painel da Vercel, pelo dono): uma regra de rate limit no Firewall
  para `/api/contato`.

## Segurança (auditoria de 23/09/2026)

- Dependências: `npm audit` sem vulnerabilidades, inclusive nas de desenvolvimento (revisado em
  05/10/2026). O `phin` usado pelo `potrace` (ferramenta local de vetorizar a logo) é forçado para
  a versão corrigida em `overrides` no `package.json`; a logo gerada não muda.
- A `main` é protegida: mudanças só entram por pull request, com o deploy da Vercel e o CodeQL
  aprovados. Nada de envio direto na `main`.
- Cabeçalhos no `vercel.json`: CSP rígida no site (`script-src 'self'`, sem script inline); CSP
  própria, mais aberta, só em `/gtrestaurante` e `/plantemo` (usam Tailwind por CDN); HSTS,
  X-Frame-Options, nosniff, COOP, Referrer-Policy, Permissions-Policy. Ao acrescentar recurso
  externo novo, a CSP precisa acompanhar, senão ele é bloqueado em silêncio. Desde 04/10/2026 o
  `/gtrestaurante` também usa a CSP rígida; a mais aberta ficou só para `/plantemo`.
- `api/contato.ts`: validação estrita (o e-mail vira o "responder para"), todo texto do visitante
  escapado no HTML do e-mail, e os logs não gravam dados do visitante.
- Pendência conhecida: as páginas do Plantemo usam o Tailwind "Play CDN", que o próprio Tailwind
  não recomenda para produção; o ideal é compilar esse CSS (o GTRestaurante já saiu dele).

## Marca

A logo é a do pedido de registro da marca (P&C com "Tec" dentro do C). A imagem de origem tem bordas
levemente tremidas e um degradê onde a cauda do "&" vira a diagonal de baixo do "C"; por isso
`scripts/vetorizar-logo.mjs` a **redesenha** em `src/b/logoVetor.ts`: P e C só com retas travadas em
múltiplos de 45°, "&" e "Tec" com curvas limpas e a cauda do "&" com degradê azul `#086BA5` →
marinho `#05264B`. O script lê a imagem original de `../materiais/logo-registro/` (fora do
repositório). É uma versão limpa para a web; para o registro no INPI, vale o arquivo original.

## O Plantemo mora em plantemo.com.br

Desde 25/12/2026 os endereços `/plantemo` deste site só redirecionam (`redirects` no `vercel.json`). A
cópia que ficava aqui tinha parado em setembro e publicava a política de privacidade antiga. **Não
atualize as páginas daqui**: o texto certo é o do repositório do Plantemo. O que segue é histórico.

Os mesmos textos existem em dois lugares por motivos diferentes: a Google Play exige um endereço
público, e o aplicativo precisa mostrar a política **sem internet**. Dois documentos escritos à
mão contando a mesma coisa é o arranjo que garante que, daqui a seis meses, eles contem coisas
diferentes — e num documento legal isso não é detalhe de manutenção.

Para atualizar:

```bash
# 1. copie os .md novos do repositório do Plantemo
cp ../PLANTEMO/docs/politica-de-privacidade.md scripts/plantemo/fonte/
cp ../PLANTEMO/docs/termos-de-uso.md scripts/plantemo/fonte/

# 2. gere (grava em public/plantemo/)
node scripts/plantemo/gerar-legais.mjs

# 3. confira o diff e faça o commit das duas coisas juntas
```

## GTRestaurante

A página de vendas (`public/gtrestaurante/`) é estática: HTML, `gtr.css` e `gtr.js`, sem script
inline, para caber na CSP rígida. Visual da P&C Tec (fundo claro, Quantico, botões chanfrados)
com o laranja e o escuro do app. A hero é um mosaico de cartões com entrada animada; descendo, as
animações seguem referências de naocodei.com/free-code (cartões que empilham, galeria horizontal,
texto que se preenche, odômetro, linha do tempo). Com "reduzir movimento" ligado, tudo fica parado.

**Telas do app.** São capturas reais de uma conta de demonstração com dados fictícios
("Bistrô Exemplo"). `scripts/gtrestaurante/capturar-app.mjs` abre o Chromium, espera o login (feito
por uma pessoa: o script nunca vê a senha), cadastra os dados com `popular-demo.js` se o estoque
estiver vazio e fotografa as telas em `capturas/app/`. Cuidados aprendidos:

- na conta demo, **sair da conta apaga os dados**; com `ZERAR=1` o script sai de propósito, para
  recomeçar do zero;
- o app volta à tela "Configure seu Restaurante" a cada carregamento, mas os cadastros ficam: rodar
  o cadastro duas vezes duplica tudo;
- com o service worker do app ativo, recarregar a página no Chromium do Playwright deixa a tela em
  branco; o script bloqueia o service worker.

Depois, `otimizar-telas.mjs` gera os WebP (cortando a barra de rolagem e o aviso "IA não retornou
relatório estruturado" que o app mostra no painel).

**Termos e privacidade** vêm do próprio app (`?legal=terms` e `?legal=privacy`), copiados para
`scripts/gtrestaurante/fonte/` com os e-mails do GTRestaurante (`gtrestaurante@pectecs.com.br` e
`privacidade@pectecs.com.br`). Para atualizar, edite os `.md` e rode `gerar-legais.mjs`.

## Por que o `/comtodomeuamor` tem regra de cabeçalho própria

O `vercel.json` não aceita comentário, então a explicação fica aqui.

Aquelas páginas explicam um aplicativo cuja frase central é *"nada sai do seu
aparelho"*. Enquanto elas buscavam Inter e Lora em `fonts.googleapis.com`, quem
abria a política de privacidade para conferir se podia confiar entregava o
próprio IP e o próprio navegador ao Google — antes mesmo de instalar qualquer
coisa. Não era vazamento de dado de usuário do aplicativo; era incoerência, bem
no lugar onde a pessoa foi verificar a promessa.

As fontes passaram a sair deste domínio (`/comtodomeuamor/fontes/`, os mesmos
arquivos que o aplicativo embarca, recortados para o português e em WOFF2), e a
CSP daquele caminho ficou mais apertada que a do resto do site:

- `default-src 'none'` em vez de `'self'`;
- sem as liberações para `fonts.googleapis.com` e `fonts.gstatic.com`;
- **sem `'unsafe-inline'` no `style-src`** — nenhuma das duas páginas tem estilo
  embutido, e o `pagina.js` só escreve em propriedades de `style`, o que a CSP
  permite.

Se alguém algum dia acrescentar um `<style>`, um `style="..."` ou um script
inline nessas páginas, elas vão quebrar — e é esse o ponto: quebrar alto em vez
de afrouxar a regra em silêncio.

As regras do `/plantemo` são separadas e não foram tocadas.

## P&C TEC 3D

A página `/3d` usa as cores e as letras dos cards da Laryssa: bege, nude e marrom chocolate
(`#7a5236`), Fredoka nos títulos e Dancing Script nas frases. As imagens vêm de
`marca/pec-3d/final/` da pasta da empresa (fora do repositório): `logo.png`, `card-1.jpg` e
`card-2.jpg`. A logo é quadrada (o nome dentro de um coração); o `logo.svg` da marca não entra,
porque pesa 1,2 MB. O `gerar-imagens.mjs` faz a logo em WebP, recomprime os cards, recorta as
peças (caixas fixas, medidas na composição dos cards) e monta a imagem de compartilhamento.
Se os cards mudarem de composição, as caixas dos recortes precisam ser revistas.

A peça "ORE e confie" é de um modelo com licença CC BY: o crédito ao autor aparece, em letra
pequena, só nos produtos do catálogo que usam a peça (campo `credito`), e não pode sair de lá.

O Instagram é @pectec3d: todo @pectec3d da página leva o ícone do Instagram (SVG em traço, sem
biblioteca).

**Catálogo.** A venda é pelo WhatsApp: cada produto tem foto, nome, descrição, preço e o botão
"Comprar", que abre o WhatsApp em nova aba; frete, retirada e pagamento são combinados lá (não há
carrinho). Os produtos são cuidados pelo gestor `/gestor3d` (ver "Gestor de produtos").

**Só fotos tiradas das peças.** O catálogo não mostra imagem do computador (prévia do fatiador,
simulação): fotos com `tipo` `previa` ou `simulacao` são ignoradas no site e não entram na carga
inicial. Produto sem foto aparece com a logo e "Foto em breve" até alguém enviar a foto pelo
gestor.

**Foto ilustrativa.** Foto de modelo que não é da nossa peça (por exemplo, a capa de um modelo da
biblioteca de STL comprada pelo dono) é gravada com `tipo: "ilustrativa"`: aparece no catálogo com
o selo "Foto ilustrativa". Só entram capas sem marca d'água, logo, texto de terceiros ou
personagem de marca. Os "Chaveiros personalizados" usam 5 capas assim (`/3d/fotos/chaveiros-personalizados-*.webp`).

### Páginas (site de vendas)

Menu: **Início · Peças · Personalizar · Meus pedidos**, mais o ícone do Instagram e o botão **Encomendar**
(leva a Personalizar). Topo e rodapé são repetidos em cada `index.html`: ao mudar um, mude todos
(início, catálogo, produto e personalizar). Todas as páginas seguem o modelo do Início (bege, nude
e chocolate). A Vitrine de nichos (fundo escuro) e a passagem rolando entre páginas saíram em 17/12.

- **Início (`/3d`):** logo, slogan e texto de lançamento; os dois cards em leque (trocam sozinhos);
  faixa de categorias que desliza (cada uma abre o catálogo filtrado); destaques; atalhos; 8 peças em
  destaque (primeiro as com foto da nossa peça; ao vivo pelo `inicio.js`, com reserva no HTML entre
  `<!-- DESTAQUES:INICIO -->` e `<!-- DESTAQUES:FIM -->`, gerada pelo `gerar-catalogo.mjs`) e o
  bloco "Quer uma peça do seu jeito?" com os 3 passos.
- **Peças (`/3d/catalogo`):** todas as peças, com busca (sem ligar para acento) e filtro por
  categoria (aceita `?cat=<categoria>` e atualiza o endereço) e a reserva do HTML.
- **Produto (`/3d/produto?p=<slug>`):** foto grande (e as outras em miniatura), preço ou "Sob
  consulta"/"Sob encomenda", descrição, cores, variações e personalização, "Comprar" e, no
  celular, uma barra de compra fixa no rodapé; embaixo, peças da mesma categoria. Montada pelo
  `produto.js` a partir do Supabase.
- **Personalizar (`/3d/personalizar`):** bloco "Faça sua encomenda" com o passo a passo em 3 itens, o botão
  do WhatsApp, o Instagram e o e-mail.
- **Várias fotos por peça:** cartões e página da peça mostram todas as fotos (menos prévias e
  simulações) num trilho que desliza com o dedo, com setas no computador e pontinhos (`galeriaFotos`
  no `sb.js`; o `gerar-catalogo.mjs` escreve a mesma marcação). A primeira foto da lista é a capa: ponha
  primeiro a que mostra melhor o formato da peça.
- **Fotos nas molduras:** cartões, atalhos e miniaturas mostram a foto inteira (`object-fit: contain`),
  sem cortar a peça; o hover só aproxima um pouco.
- **Movimento:** `mov-cedo.js` (no `<head>`) liga as entradas; `movimento.js` dá sombra ao topo ao
  rolar e faz os blocos marcados (`data-revela`, `data-revela-filhos` ou `revelar()`) subirem em
  cascata ao aparecer. Há manchas de fundo que se movem devagar, brilho nos botões e passagem suave
  entre páginas (View Transitions: o topo fica e o conteúdo troca). Com "reduzir movimento" no
  sistema, tudo fica parado.
- **Endereços antigos:** `/3d/vitrine` vai para `/3d/catalogo` (redirecionamento permanente).
- **Endereços antigos:** `/3d/pecas` vai para `/3d/catalogo` e `/3d/encomendas` para
  `/3d/personalizar` (redirecionamento permanente no `vercel.json`).
- **"Comprar":** abre o WhatsApp da P&C TEC (+55 73 8106-3937) com a mensagem pronta, que leva o nome
  e o link da peça (`mensagemCompra` e `linkWhatsApp`, no `sb.js`; o `gerar-catalogo.mjs` escreve o
  mesmo link na reserva). Quem responde é o atendimento automático da P&C TEC, que reconhece a loja
  pelo nome "P&C TEC 3D" na mensagem: não tire esse nome do texto. Desde 19/12/2026; antes, abria o
  Direct do @pectec3d.
- **Compra no site** (`/3d/comprar?p=<slug>`, `/3d/pedido`, `/3d/trocas`): peça com preço, "Ativo" e
  "Vender esta peça direto no site" ligado no gestor. As outras continuam no WhatsApp.
  - Funções: `api/lojafrete.ts` (Melhor Envio), `api/lojapedido.ts` (grava o pedido e abre o
    pagamento), `api/lojaaviso.ts` (aviso da InfinitePay) e `api/lojastatus.ts` (volta da pessoa). As
    regras e a lista de variáveis de ambiente estão em `api/_loja.ts`.
  - **Embalagens** (tabela `embalagens`, `/gestor3d` › Embalagens): tamanho, peso vazia e preço, ligadas a
    cada peça com quantas cabem (`produtos.embalagens`). O cliente escolhe, e o frete usa uma caixa por
    embalagem (`volumes()` em `api/_loja.ts`). `peso_g` da peça é sem embalagem.
  - Só entram transportadoras com ponto em Itabuna (`SERVICOS`, em `api/_loja.ts`).
  - Preço, frete e total são calculados no servidor. O aviso da InfinitePay não é assinado: o pedido
    só vira "pago" depois de conferir lá (`payment_check`) e se o valor bater.
  - **Meus pedidos** (`/3d/pedidos`), sem cadastro: os feitos no aparelho (só número e código, no
    navegador) ou número + e-mail (`api/lojaconsulta.ts`). A página do pedido não mostra dado pessoal.
  - Pedidos na tabela `pedidos` do Supabase `pc-tec-3d`, vistos em `/gestor3d` › Pedidos. Não pago
    some em 30 dias.
  - O token do Melhor Envio vence. Se o frete parar, renove `MELHOR_ENVIO_TOKEN` na Vercel.
  - Testes: `node --test scripts/pec3d/testar-loja.mjs` e, com `npx vite --port 5193 --strictPort`
    aberto, `node scripts/pec3d/testar-compra.mjs`. No `vite dev`, frete, pagamento e banco são de mentira.
- **Leveza:** os cartões usam miniaturas de 480 px (`<foto>-480.webp`, geradas por
  `scripts/pec3d/miniaturas.mjs`) e carregam só quando aparecem; a foto grande só na página do produto.

### Gestor de produtos (Supabase)

O catálogo mora no projeto Supabase **pc-tec-3d** (ref `wxhbcgqnscrxkntrpoyb`, sa-east-1). As
migrations ficam em `supabase/pec3d/migrations/` (aplicadas pelo conector do Supabase).

- **Tabelas:** `produtos` (o que o site mostra) e `admins` (allowlist de e-mails do gestor).
  Fotos no bucket público `produtos`.
- **Quem lê:** qualquer pessoa lê os produtos que não estão `pausado`. Rascunho aparece, como já
  aparecia no catálogo publicado; para tirar um produto do site, use "Esconder do site" (= pausado).
  `esgotado` aparece com o selo "Esgotado".
- **Categorias e "sob encomenda"** (15/12): cada produto tem `categoria` (texto: Fé e Devoção,
  Personalizados com nome, Lembrancinhas, Natal, Decoração; a ordem está em `CATEGORIAS`, no
  `sb.js`), que vira o filtro do catálogo. O status `sob_encomenda` aparece no site com
  "Sob encomenda" no lugar do preço: são os produtos sugeridos na análise das bibliotecas, ainda
  sem peça pronta nem foto (mostram a logo e "Foto em breve"). Quando houver foto real, troque
  para "Ativo" no gestor. Os dados ficam em `supabase/pec3d/dados/`.
- **Lista do gestor:** abas por categoria com contador (as 5 e "Sem categoria"; no celular,
  deslizam para o lado), busca pelo nome (em todas as categorias, sem ligar para acento) e filtro
  rápido de status. Dentro da categoria, a ordem é a do campo `ordem`. A categoria do produto é uma
  lista fixa (`CATEGORIAS`, no `sb.js`); produto novo já vem na categoria da aba aberta.
- **Capas de biblioteca:** `scripts/pec3d/capas-ilustrativas.mjs <pasta>` converte as capas de
  `<pasta>/<slug>/` para `/3d/fotos/<slug>-ilustrativa-N.webp` e imprime o SQL que as grava no
  produto como `ilustrativa` (selo "Foto ilustrativa"), atrás das fotos reais.
- **Modelos do MakerWorld:** a lista fica em `scripts/pec3d/makerworld-modelos.mjs` (autor, licença,
  categoria, nome e descrição em português). `scripts/pec3d/makerworld.mjs <pasta das capas> <capas.tsv>`
  gera `/3d/fotos/<slug>-mw.webp` e o SQL (em `supabase/pec3d/dados/20261215_makerworld.sql`, com a
  URL de origem de cada capa). Todos entram **sob encomenda**, sem preço, com o crédito
  "Modelo: <autor>, CC …, MakerWorld" na página. Nunca usar modelos SDFL/Exclusive, personagens ou marcas;
  capas com texto por cima, logos, nomes ou rostos ficam de fora ("Foto em breve").
- **Quem escreve:** só quem entrou com e-mail e senha, confirmou o **segundo fator** (código de 6
  dígitos de um app autenticador, TOTP do Supabase; no token, `aal2`) **e** tem o e-mail na tabela
  `admins` (RLS em `produtos` e nas fotos do bucket, pela função `private.is_admin()`). Ninguém
  lista o bucket.
- **Segundo fator no gestor:** depois da senha, o gestor pede o código de 6 dígitos do app
  autenticador (Google Authenticator, Microsoft Authenticator, Authy…). Sem o código não abre a
  lista e o banco recusa qualquer gravação. **Primeiro acesso:** se a conta ainda não tem nenhum
  app confirmado, o gestor mostra o QR code (e a chave em texto) para cadastrar e confirmar o
  código; conta que já tem app confirmado nunca vê essa tela (e o Supabase exige o código atual
  para cadastrar outro). Se a conta tem um cadastro **pela metade** (QR lido e código nunca
  confirmado), o gestor não cria outro a cada visita: pede o código do app que a pessoa já tem
  (tenta nos cadastros pela metade, do mais novo ao mais antigo) e só gera QR novo se ela tocar em
  "Não tenho no app: mostrar um QR novo" (o Supabase troca o cadastro pela metade pelo novo).
- **Chaves:** o site usa só a chave publicável (`public/3d/sb.js`). A secreta (service_role)
  nunca entra no site nem no repositório.
- **Página `/3d/catalogo`:** já vem com um catálogo de reserva no HTML, entre os marcadores
  `CATALOGO:INICIO` e `CATALOGO:FIM`, gerado do próprio Supabase por `gerar-catalogo.mjs` (rode e
  publique de vez em quando, para a reserva não ficar velha); o `catalogo.js` troca pelo do Supabase. Se o Supabase falhar ou demorar mais de 6 s, fica o
  estático: a página nunca fica em branco.
- **Gestor `/gestor3d`** (arquivos em `public/gestor3d/`; fora da busca pelo `noindex` na página e
  no cabeçalho, de propósito **sem** linha no `robots.txt`, que é público e anunciaria o endereço;
  não há `/admin` nem redirecionamento para ele): entra só com **e-mail e senha** (1º fator) e o
  **código do app autenticador** (2º fator; no primeiro acesso, o próprio gestor cadastra o app).
  A página não cria conta, não troca senha e não tem "esqueci a senha": isso é feito no Supabase. Lista os
  produtos; inclui e edita nome, preço (vazio = "Sob consulta"), status, ordem, descrição, cores,
  personalização, crédito e fotos; esconde ou remove. Fotos tiradas no celular são reduzidas no
  navegador (lado maior 1200 px, WebP, ou JPG onde o navegador não gera WebP) antes de subir.
- **CSP:** `/3d` e `/gestor3d` têm regra própria no `vercel.json`, igual à do site, liberando só
  `https://wxhbcgqnscrxkntrpoyb.supabase.co` em `connect-src` e `img-src` (e `blob:` para a prévia
  das fotos no gestor).

**Contas do gestor (no painel do Supabase, projeto pc-tec-3d):**

- *Authentication → Sign In / Providers*: **Email** ligado e **"Allow new users to sign up"
  desligado** (ninguém cria conta sozinho).
- Conta nova: *Authentication → Users → Add user → Create new user* (e-mail e senha, "Auto
  Confirm User") e o e-mail na allowlist pelo *SQL Editor* (minúsculas, entre aspas simples):

  ```sql
  insert into public.admins (email) values ('email@...');
  ```

- **App autenticador de uma conta nova:** a pessoa entra com e-mail e senha no `/gestor3d` e o
  próprio gestor mostra o QR code no primeiro acesso (o painel do Supabase não cadastra o app de
  ninguém).
- Trocou de celular: em *Authentication → Users*, abra a pessoa e remova o fator (MFA) confirmado;
  no próximo acesso o gestor mostra o QR code de novo.
- Senha esquecida: o gestor não tem "esqueci a senha". Em *Authentication → Users*, apague a conta
  e crie de novo com senha nova (no primeiro acesso, o gestor pede o cadastro do app de novo).

Para tirar alguém: `delete from public.admins where email = '...';` (e, se quiser, apague o
usuário em *Authentication → Users*).
