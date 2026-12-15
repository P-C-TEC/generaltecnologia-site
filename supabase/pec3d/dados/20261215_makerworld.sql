-- P&C TEC 3D: modelos do MakerWorld vendidos sob encomenda (licença conferida em 15/12/2026).
-- Gerado por scripts/pec3d/makerworld.mjs. A capa de cada modelo é "Foto ilustrativa".
begin;

-- 3280391: https://makerworld.com/en/models/3280391 · GK3D, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/USa9b33d785b822c/design/1c66e51ce2cbe7e0.jpg
update public.produtos set credito = 'Modelo: GK3D, CC BY-SA, MakerWorld', fotos = fotos || '[{"caminho":"/3d/fotos/marcador-de-biblia-com-nome-mw.webp","legenda":"","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USa9b33d785b822c/design/1c66e51ce2cbe7e0.jpg"}]'::jsonb where slug = 'marcador-de-biblia-com-nome' and not fotos @> '[{"caminho":"/3d/fotos/marcador-de-biblia-com-nome-mw.webp"}]'::jsonb;

-- 2217530: https://makerworld.com/en/models/2217530 · Specter, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/USf0b6544f8a45e9/design/2026-01-08_a66067b9df9d4.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('placa-com-nome', 'Placa com nome', 'Placa com o nome que você quiser e um desenho de enfeite: para a porta de casa, do quarto, da loja ou da baia do cavalo.', null, 'sob_encomenda', 220, 'Personalizados com nome', 'Modelo: Specter, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/placa-com-nome-mw.webp","legenda":"Placa com nome","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USf0b6544f8a45e9/design/2026-01-08_a66067b9df9d4.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2579838: https://makerworld.com/en/models/2579838 · RamonZin, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US7c849deb788df6/design/d2f2523272c45d9a.jpeg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('divino-espirito-santo', 'Divino Espírito Santo', 'A pomba do Divino Espírito Santo com raios em volta: símbolo de paz e proteção para a parede, o oratório ou para presentear.', null, 'sob_encomenda', 155, 'Fé e Devoção', 'Modelo: RamonZin, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/divino-espirito-santo-mw.webp","legenda":"Divino Espírito Santo","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US7c849deb788df6/design/d2f2523272c45d9a.jpeg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 3272633: https://makerworld.com/en/models/3272633 · Elkabong58, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US469bd9e8166284/design/2ad595e9f56c669c.webp
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('chaveiro-nossa-senhora-aparecida', 'Chaveiro Nossa Senhora Aparecida', 'Chaveiro de Nossa Senhora Aparecida, com 6,5 cm: a Padroeira sempre com você, e uma ótima lembrancinha de fé.', null, 'sob_encomenda', 160, 'Fé e Devoção', 'Modelo: Elkabong58, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/chaveiro-nossa-senhora-aparecida-mw.webp","legenda":"Chaveiro Nossa Senhora Aparecida","tipo":"ilustrativa","largura":232,"altura":174,"origem":"https://makerworld.bblmw.com/makerworld/model/US469bd9e8166284/design/2ad595e9f56c669c.webp"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2707957: https://makerworld.com/en/models/2707957 · dougpazini, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US2c4b650904b7a9/design/2889b4dbd726b9a2.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('cruz-decorativa-com-base', 'Cruz decorativa com base', 'Cruz vazada com a face de Jesus e símbolos da fé, de pé numa base de encaixe: para a estante, o oratório ou a mesa.', null, 'sob_encomenda', 165, 'Fé e Devoção', 'Modelo: dougpazini, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/cruz-decorativa-com-base-mw.webp","legenda":"Cruz decorativa com base","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US2c4b650904b7a9/design/2889b4dbd726b9a2.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 3516975: https://makerworld.com/en/models/3516975 · THREE_D_LAB, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/USa061994ff0e538/design/c7a20504775b4cdc.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('nossa-senhora-com-vela-de-led', 'Nossa Senhora com vela de LED', 'Nossa Senhora com manto em textura de crochê, numa bandejinha com vela de LED: uma luz suave para o cantinho de oração.', null, 'sob_encomenda', 170, 'Fé e Devoção', 'Modelo: THREE_D_LAB, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/nossa-senhora-com-vela-de-led-mw.webp","legenda":"Nossa Senhora com vela de LED","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USa061994ff0e538/design/c7a20504775b4cdc.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2325698: https://makerworld.com/en/models/2325698 · Jael, BY
-- capa não usada (texto, logo, nomes ou rostos na imagem): fica "Foto em breve"
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('lembranca-de-batizado-com-anjo', 'Lembrança de batizado com anjo', 'Plaquinha de batizado com um anjinho em relevo, o nome e a data: uma lembrança para os padrinhos e convidados guardarem.', null, 'sob_encomenda', 320, 'Lembrancinhas', 'Modelo: Jael, CC BY, MakerWorld', '[]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 3302348: https://makerworld.com/en/models/3302348 · Emiliano Fiorotto, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/USda576ed20e8b65/design/d3cf031233f5bbc8.jpe
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('chaveiro-cruz-e-pomba', 'Chaveiro cruz e pomba', 'Chaveiro de cruz vazada com a pomba do Espírito Santo: delicado e leve, perfeito para lembrancinha de batizado, comunhão ou crisma.', null, 'sob_encomenda', 325, 'Lembrancinhas', 'Modelo: Emiliano Fiorotto, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/chaveiro-cruz-e-pomba-mw.webp","legenda":"Chaveiro cruz e pomba","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USda576ed20e8b65/design/d3cf031233f5bbc8.jpe"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2526988: https://makerworld.com/en/models/2526988 · 3d_creativa, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/US3c28c972eb37df/design/37966109c2773ac9.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('topo-de-bolo-terco', 'Topo de bolo terço', 'Terço para enfeitar o bolo da Primeira Comunhão, do batizado ou da crisma, na cor que combinar com a festa.', null, 'sob_encomenda', 600, 'Datas comemorativas', 'Modelo: 3d_creativa, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/topo-de-bolo-terco-mw.webp","legenda":"Topo de bolo terço","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US3c28c972eb37df/design/37966109c2773ac9.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1198412: https://makerworld.com/en/models/1198412 · nxbalazs, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US2bc0d78a03dbb3/design/2025-03-11_4997fac95a4c.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('topo-de-bolo-aniversario', 'Topo de bolo de aniversário', 'Topo de bolo em letra cursiva, para deixar o bolo de aniversário ainda mais bonito, na cor da festa.', null, 'sob_encomenda', 605, 'Datas comemorativas', 'Modelo: nxbalazs, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/topo-de-bolo-aniversario-mw.webp","legenda":"Topo de bolo de aniversário","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US2bc0d78a03dbb3/design/2025-03-11_4997fac95a4c.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1950623: https://makerworld.com/en/models/1950623 · zelvacrafting, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/USc06be7f54d00c9/design/2025-11-02_751f1c4a15b42.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('numeros-de-aniversario-rendados', 'Números de aniversário rendados', 'Números vazados com desenho rendado, para a idade do aniversariante ou os anos de casados: no bolo, na mesa ou na decoração.', null, 'sob_encomenda', 610, 'Datas comemorativas', 'Modelo: zelvacrafting, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/numeros-de-aniversario-rendados-mw.webp","legenda":"Números de aniversário rendados","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USc06be7f54d00c9/design/2025-11-02_751f1c4a15b42.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 89698: https://makerworld.com/en/models/89698 · soukup273, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US5b13a0047b7425/design/3011a7c4af3cdd8b.jpeg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('rosa-com-caule', 'Rosa com caule', 'Uma rosa que não murcha: presente para o Dia das Mães, o Dia da Mulher, o Dia dos Namorados ou qualquer dia especial. Avulsa ou em buquê.', null, 'sob_encomenda', 615, 'Datas comemorativas', 'Modelo: soukup273, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/rosa-com-caule-mw.webp","legenda":"Rosa com caule","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US5b13a0047b7425/design/3011a7c4af3cdd8b.jpeg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2271321: https://makerworld.com/en/models/2271321 · S3D Studio, BY-SA
-- capa não usada (texto, logo, nomes ou rostos na imagem): fica "Foto em breve"
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('plaquinha-de-pet-com-nome', 'Plaquinha de pet com nome', 'Plaquinha em forma de ossinho com o nome do seu pet e o seu telefone, para a coleira.', null, 'sob_encomenda', 620, 'Datas comemorativas', 'Modelo: S3D Studio, CC BY-SA, MakerWorld', '[]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 3661922: https://makerworld.com/en/models/3661922 · RhianSampaio, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US197e062c0c00f3/design/910e0d457ab5b9c5.png
update public.produtos set credito = 'Modelo: RhianSampaio, CC BY, MakerWorld', fotos = fotos || '[{"caminho":"/3d/fotos/presepio-sagrada-familia-mw.webp","legenda":"","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US197e062c0c00f3/design/910e0d457ab5b9c5.png"}]'::jsonb where slug = 'presepio-sagrada-familia' and not fotos @> '[{"caminho":"/3d/fotos/presepio-sagrada-familia-mw.webp"}]'::jsonb;

-- 3537527: https://makerworld.com/en/models/3537527 · astavr, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/US5dd6c35fcc0b51/design/c83f1e81a72f466e.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('bandeja-de-natal-para-doces', 'Bandeja de Natal para doces', 'Bandeja com uma vilinha de Natal, casinha, pinheiros e presentes, para servir doces e chocolates na ceia.', null, 'sob_encomenda', 420, 'Natal', 'Modelo: astavr, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/bandeja-de-natal-para-doces-mw.webp","legenda":"Bandeja de Natal para doces","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US5dd6c35fcc0b51/design/c83f1e81a72f466e.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1946907: https://makerworld.com/en/models/1946907 · 3DSolutionNahe, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/US5c93e36a7b07c8/design/2025-11-01_f183d745668d38.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('enfeite-sagrada-familia', 'Enfeite Sagrada Família', 'Enfeite redondo para a árvore com a silhueta de Maria, José e o Menino Jesus sob a Estrela de Belém.', null, 'sob_encomenda', 425, 'Natal', 'Modelo: 3DSolutionNahe, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/enfeite-sagrada-familia-mw.webp","legenda":"Enfeite Sagrada Família","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US5c93e36a7b07c8/design/2025-11-01_f183d745668d38.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2083789: https://makerworld.com/en/models/2083789 · ORI_3D, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US6eba2ed594ef3/design/2025-12-06_ab7141fdd17b78.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('anjinho-para-a-arvore', 'Anjinho para a árvore', 'Anjinho de mãos postas para pendurar na árvore de Natal, nas cores que você escolher.', null, 'sob_encomenda', 430, 'Natal', 'Modelo: ORI_3D, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/anjinho-para-a-arvore-mw.webp","legenda":"Anjinho para a árvore","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US6eba2ed594ef3/design/2025-12-06_ab7141fdd17b78.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 31191: https://makerworld.com/en/models/31191 · TBone_427120, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/US6bbc3871bf05bb/design/2023-11-25_2fb1ae7adddcc.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('luminaria-lua-globo', 'Luminária Lua', 'Luminária em forma de Lua cheia, com as crateras em relevo que aparecem quando acende: para o quarto ou a sala.', null, 'sob_encomenda', 700, 'Luminárias', 'Modelo: TBone_427120, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/luminaria-lua-globo-mw.webp","legenda":"Luminária Lua","tipo":"ilustrativa","largura":857,"altura":1000,"origem":"https://makerworld.bblmw.com/makerworld/model/US6bbc3871bf05bb/design/2023-11-25_2fb1ae7adddcc.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1218659: https://makerworld.com/en/models/1218659 · Bigfoot, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/USad16ec8bed70c0/design/2025-03-16_8562b3745033d8.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('luminaria-lua-15-cm', 'Luminária Lua 15 cm', 'Lua de 15 cm sobre uma base de pedra: um abajur de luz suave para a mesa de cabeceira.', null, 'sob_encomenda', 705, 'Luminárias', 'Modelo: Bigfoot, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/luminaria-lua-15-cm-mw.webp","legenda":"Luminária Lua 15 cm","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USad16ec8bed70c0/design/2025-03-16_8562b3745033d8.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 696973: https://makerworld.com/en/models/696973 · Maxime Labelle, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/USe76c5a76d82d46/design/2024-10-11_09ed446bd8983.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('cubo-de-litofania-com-suas-fotos', 'Cubo de litofania com suas fotos', 'Luminária em cubo com as suas fotos em litofania: apagada parece branca, acesa mostra as imagens. Presente para guardar.', null, 'sob_encomenda', 710, 'Luminárias', 'Modelo: Maxime Labelle, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/cubo-de-litofania-com-suas-fotos-mw.webp","legenda":"Cubo de litofania com suas fotos","tipo":"ilustrativa","largura":989,"altura":741,"origem":"https://makerworld.bblmw.com/makerworld/model/USe76c5a76d82d46/design/2024-10-11_09ed446bd8983.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 38209: https://makerworld.com/en/models/38209 · I3ddruckmarc, CC0
-- capa não usada (texto, logo, nomes ou rostos na imagem): fica "Foto em breve"
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('moldura-de-litofania', 'Moldura de litofania com a sua foto', 'Porta-retrato de litofania: a sua foto aparece contra a luz da janela ou de um LED.', null, 'sob_encomenda', 715, 'Luminárias', 'Modelo: I3ddruckmarc, CC0 (domínio público), MakerWorld', '[]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1925739: https://makerworld.com/en/models/1925739 · Amanda Roos, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/US361deadef200/design/2025-11-13_32e322732f9b5.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('cobrinha-articulada', 'Cobrinha articulada', 'Cobrinha articulada que mexe e enrola: brinquedo antiestresse, em três tamanhos e em muitas cores.', null, 'sob_encomenda', 800, 'Chaveiros fofos', 'Modelo: Amanda Roos, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/cobrinha-articulada-mw.webp","legenda":"Cobrinha articulada","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US361deadef200/design/2025-11-13_32e322732f9b5.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2653169: https://makerworld.com/en/models/2653169 · Amanda Roos, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/USe6cc51866f7e94/design/2afe10f030bfa40b.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('axolote-articulado', 'Axolote articulado', 'Axolote articulado e fofo, que mexe as patinhas e a cauda: para a mesa, a mochila ou para presentear.', null, 'sob_encomenda', 805, 'Chaveiros fofos', 'Modelo: Amanda Roos, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/axolote-articulado-mw.webp","legenda":"Axolote articulado","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USe6cc51866f7e94/design/2afe10f030bfa40b.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2326479: https://makerworld.com/en/models/2326479 · LukesWorkshopBuilds, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/US325acace30dc32/design/a5ffcc0d4092c48d.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('chaveiro-dinossauro-articulado', 'Chaveiro dinossauro articulado', 'Chaveiro de dinossauro rex articulado, que balança o corpo todo: a criançada adora.', null, 'sob_encomenda', 810, 'Chaveiros fofos', 'Modelo: LukesWorkshopBuilds, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/chaveiro-dinossauro-articulado-mw.webp","legenda":"Chaveiro dinossauro articulado","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US325acace30dc32/design/a5ffcc0d4092c48d.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 3056321: https://makerworld.com/en/models/3056321 · Doxico, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US70ffe062cc19/design/68054091c8a7e93c.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('chaveiro-de-anjo', 'Chaveiro de anjo', 'Chaveiro de anjinho com asas detalhadas: para as chaves, a bolsa ou como lembrancinha.', null, 'sob_encomenda', 815, 'Chaveiros fofos', 'Modelo: Doxico, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/chaveiro-de-anjo-mw.webp","legenda":"Chaveiro de anjo","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US70ffe062cc19/design/68054091c8a7e93c.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2185147: https://makerworld.com/en/models/2185147 · DueMakers, BY-SA
-- capa não usada (texto, logo, nomes ou rostos na imagem): fica "Foto em breve"
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('vaso-moderno-ondulado', 'Vaso moderno ondulado', 'Vaso decorativo de linhas onduladas, para flores secas e arranjos: um toque moderno na sala.', null, 'sob_encomenda', 520, 'Decoração', 'Modelo: DueMakers, CC BY-SA, MakerWorld', '[]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2647365: https://makerworld.com/en/models/2647365 · LAYR Studio, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/US1b641a17bed823/design/9cd360bb6619bee2.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('vaso-torcido', 'Vaso torcido', 'Vaso com frisos que giram de baixo para cima, em três tamanhos: bonito sozinho ou com flores secas.', null, 'sob_encomenda', 525, 'Decoração', 'Modelo: LAYR Studio, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/vaso-torcido-mw.webp","legenda":"Vaso torcido","tipo":"ilustrativa","largura":896,"altura":672,"origem":"https://makerworld.bblmw.com/makerworld/model/US1b641a17bed823/design/9cd360bb6619bee2.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 3073778: https://makerworld.com/en/models/3073778 · OskarEmde, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/US406d4c9fe3faab/design/377a34edbac81895.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('vaso-canelado', 'Vaso canelado', 'Vaso canelado de estilo escandinavo, para flores secas e arranjos, em cores neutras.', null, 'sob_encomenda', 530, 'Decoração', 'Modelo: OskarEmde, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/vaso-canelado-mw.webp","legenda":"Vaso canelado","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US406d4c9fe3faab/design/377a34edbac81895.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1972600: https://makerworld.com/en/models/1972600 · KJ Design, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/US824d90b6f774ae/design/0ab00515e273ae0b.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('vasinho-de-aneis', 'Vasinho de anéis', 'Vasinho em forma de anéis empilhados, para uma plantinha na mesa, na estante ou na janela.', null, 'sob_encomenda', 535, 'Decoração', 'Modelo: KJ Design, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/vasinho-de-aneis-mw.webp","legenda":"Vasinho de anéis","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US824d90b6f774ae/design/0ab00515e273ae0b.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1514079: https://makerworld.com/en/models/1514079 · KL Worx, BY-SA
-- capa não usada (texto, logo, nomes ou rostos na imagem): fica "Foto em breve"
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('fruteira-vazada', 'Fruteira vazada', 'Tigela de trama vazada para frutas, chaves ou enfeites: leve e moderna.', null, 'sob_encomenda', 540, 'Decoração', 'Modelo: KL Worx, CC BY-SA, MakerWorld', '[]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 896204: https://makerworld.com/en/models/896204 · JakeAceBlade, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/US665395c141cf64/design/2024-12-19_0d6b2cff195da.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('bandeja-topografica', 'Bandeja topográfica', 'Bandeja com desenho de curvas de nível, para chaves, relógio e miudezas na mesa ou na entrada.', null, 'sob_encomenda', 545, 'Decoração', 'Modelo: JakeAceBlade, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/bandeja-topografica-mw.webp","legenda":"Bandeja topográfica","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US665395c141cf64/design/2024-12-19_0d6b2cff195da.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 210805: https://makerworld.com/en/models/210805 · peter.erwig, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/US41bcc0d0f5416/design/2024-02-28_5f0eed66d6453.jpeg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('porta-retrato-com-suporte', 'Porta-retrato com suporte', 'Porta-retrato simples, de pé num suporte redondo, para a foto que você mais gosta.', null, 'sob_encomenda', 550, 'Decoração', 'Modelo: peter.erwig, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/porta-retrato-com-suporte-mw.webp","legenda":"Porta-retrato com suporte","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US41bcc0d0f5416/design/2024-02-28_5f0eed66d6453.jpeg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1936577: https://makerworld.com/en/models/1936577 · PediMR, BY-ND
-- capa não usada (texto, logo, nomes ou rostos na imagem): fica "Foto em breve"
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('arvore-porta-retratos', 'Árvore porta-retratos', 'Árvore com galhos que seguram fotos da família e um coração no meio: presente para pais e avós.', null, 'sob_encomenda', 555, 'Decoração', 'Modelo: PediMR, CC BY-ND, MakerWorld', '[]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2669566: https://makerworld.com/en/models/2669566 · alainpoli147, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/UScbac06beb89f34/design/5d7f0414ca118c0f.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('suporte-de-celular-de-mesa', 'Suporte de celular de mesa', 'Suporte de celular inclinado, firme e minimalista, para assistir, fazer chamadas ou carregar na mesa.', null, 'sob_encomenda', 900, 'Acessórios', 'Modelo: alainpoli147, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/suporte-de-celular-de-mesa-mw.webp","legenda":"Suporte de celular de mesa","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/UScbac06beb89f34/design/5d7f0414ca118c0f.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 481259: https://makerworld.com/en/models/481259 · Gugly, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/DSM00000000481259/design/2024-06-01_527fe98503831.png
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('suporte-de-fone-para-mesa', 'Suporte de fone para mesa', 'Suporte de fone de ouvido que prende na lateral da mesa com rosca: o fone sempre à mão e fora do caminho.', null, 'sob_encomenda', 905, 'Acessórios', 'Modelo: Gugly, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/suporte-de-fone-para-mesa-mw.webp","legenda":"Suporte de fone para mesa","tipo":"ilustrativa","largura":484,"altura":363,"origem":"https://makerworld.bblmw.com/makerworld/model/DSM00000000481259/design/2024-06-01_527fe98503831.png"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1164732: https://makerworld.com/en/models/1164732 · Erik Kancler, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/US12693547cd7cfa/design/2025-03-01_117fcae96a8e2.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('caixa-com-gavetas', 'Caixa com gavetas', 'Caixinha com três gavetas para joias, bijuterias ou miudezas, com divisórias do jeito que você precisar.', null, 'sob_encomenda', 910, 'Acessórios', 'Modelo: Erik Kancler, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/caixa-com-gavetas-mw.webp","legenda":"Caixa com gavetas","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US12693547cd7cfa/design/2025-03-01_117fcae96a8e2.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1467246: https://makerworld.com/en/models/1467246 · pj_hack, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/US13a091e9d12ac3/design/c18b1c45c7aa3e4f.webp
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('suporte-de-celular-para-carro', 'Suporte de celular para carro', 'Suporte de celular reforçado para a saída de ar do carro, com garras largas e ajuste por rosca.', null, 'sob_encomenda', 915, 'Acessórios', 'Modelo: pj_hack, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/suporte-de-celular-para-carro-mw.webp","legenda":"Suporte de celular para carro","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US13a091e9d12ac3/design/c18b1c45c7aa3e4f.webp"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2266167: https://makerworld.com/en/models/2266167 · Monalisa, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/USc35e4e65b68322/design/2026-01-19_465640c19918e.jpeg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('porta-chaves-deus-e-bom', 'Porta-chaves “Deus é bom o tempo todo”', 'Porta-chaves de parede com a frase “Deus é bom o tempo todo”: fé e organização logo na entrada de casa.', null, 'sob_encomenda', 1000, 'Casa e cozinha', 'Modelo: Monalisa, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/porta-chaves-deus-e-bom-mw.webp","legenda":"Porta-chaves “Deus é bom o tempo todo”","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USc35e4e65b68322/design/2026-01-19_465640c19918e.jpeg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 229816: https://makerworld.com/en/models/229816 · SF3DPrints, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/US6e893547935734/design/2024-02-29_2a928ae4d7567.jpeg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('gancho-gatinho-na-caixa', 'Gancho gatinho na caixa', 'Gancho de chaves em forma de caixinha: quando você pendura a chave, um gatinho espia lá de dentro.', null, 'sob_encomenda', 1005, 'Casa e cozinha', 'Modelo: SF3DPrints, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/gancho-gatinho-na-caixa-mw.webp","legenda":"Gancho gatinho na caixa","tipo":"ilustrativa","largura":1000,"altura":713,"origem":"https://makerworld.bblmw.com/makerworld/model/US6e893547935734/design/2024-02-29_2a928ae4d7567.jpeg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 125270: https://makerworld.com/en/models/125270 · Baughn, BY-SA
-- capa: https://makerworld.bblmw.com/makerworld/model/USd2308d8557b94b/design/2024-01-05_308be4f59aabc.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('porta-temperos-para-armario', 'Porta-temperos para armário', 'Prateleirinha de temperos para parafusar na porta do armário: os potinhos à vista e a bancada livre.', null, 'sob_encomenda', 1010, 'Casa e cozinha', 'Modelo: Baughn, CC BY-SA, MakerWorld', '[{"caminho":"/3d/fotos/porta-temperos-para-armario-mw.webp","legenda":"Porta-temperos para armário","tipo":"ilustrativa","largura":750,"altura":1000,"origem":"https://makerworld.bblmw.com/makerworld/model/USd2308d8557b94b/design/2024-01-05_308be4f59aabc.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1855416: https://makerworld.com/en/models/1855416 · kobe, BY
-- capa não usada (texto, logo, nomes ou rostos na imagem): fica "Foto em breve"
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('porta-temperos-em-degraus', 'Porta-temperos em degraus', 'Organizador de temperos em degraus, para ver todos os potinhos de uma vez na bancada ou no armário.', null, 'sob_encomenda', 1015, 'Casa e cozinha', 'Modelo: kobe, CC BY, MakerWorld', '[]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 13849: https://makerworld.com/en/models/13849 · squinn, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/USb0aee2f62a8650/design/2023-08-29_2heg6p3b9yry.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('enrolador-de-cabos', 'Enrolador de cabos', 'Enrolador de cabo com manivela, para levar o carregador na bolsa sem embolar.', null, 'sob_encomenda', 1100, 'Escritório', 'Modelo: squinn, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/enrolador-de-cabos-mw.webp","legenda":"Enrolador de cabos","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USb0aee2f62a8650/design/2023-08-29_2heg6p3b9yry.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2525397: https://makerworld.com/en/models/2525397 · Gekko, BY
-- capa não usada (texto, logo, nomes ou rostos na imagem): fica "Foto em breve"
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('porta-canetas-bonequinhos', 'Porta-canetas bonequinhos', 'Trio de bonequinhos de palito que seguram canetas e lápis: organização divertida para a mesa.', null, 'sob_encomenda', 1105, 'Escritório', 'Modelo: Gekko, CC BY, MakerWorld', '[]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 2842943: https://makerworld.com/en/models/2842943 · crabinloan, CC0
-- capa: https://makerworld.bblmw.com/makerworld/model/US3fd79ba0e7682c/design/fa38b94636c5026b.jpeg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('gaveta-sob-a-mesa', 'Gaveta sob a mesa', 'Gaveta que parafusa embaixo do tampo da mesa, para guardar teclado, cadernos e miudezas.', null, 'sob_encomenda', 1110, 'Escritório', 'Modelo: crabinloan, CC0 (domínio público), MakerWorld', '[{"caminho":"/3d/fotos/gaveta-sob-a-mesa-mw.webp","legenda":"Gaveta sob a mesa","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/US3fd79ba0e7682c/design/fa38b94636c5026b.jpeg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

-- 1724626: https://makerworld.com/en/models/1724626 · Tinker Link, BY
-- capa: https://makerworld.bblmw.com/makerworld/model/USfee6736df909ed/design/2025-08-22_bb28a91d3225b.jpg
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, credito, fotos, cores, variacoes, personalizacao) values ('prateleiras-em-degraus', 'Prateleiras em degraus', 'Trio de degraus que se encaixam, para expor miniaturas, coleções e enfeites em alturas diferentes.', null, 'sob_encomenda', 1115, 'Escritório', 'Modelo: Tinker Link, CC BY, MakerWorld', '[{"caminho":"/3d/fotos/prateleiras-em-degraus-mw.webp","legenda":"Prateleiras em degraus","tipo":"ilustrativa","largura":1000,"altura":750,"origem":"https://makerworld.bblmw.com/makerworld/model/USfee6736df909ed/design/2025-08-22_bb28a91d3225b.jpg"}]'::jsonb, '{}', '{}', '{}')
  on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem, categoria = excluded.categoria, credito = excluded.credito, fotos = excluded.fotos;

commit;
