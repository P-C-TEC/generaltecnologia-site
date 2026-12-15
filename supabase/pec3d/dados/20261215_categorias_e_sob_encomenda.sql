-- Dados (não é migration): categorias dos produtos que já existiam e os produtos sugeridos na
-- análise das bibliotecas (docs/produtos/pec-3d-analise-catalogos.md, seção 3, na pasta da empresa),
-- cadastrados como "sob encomenda": sem foto, preço vazio. O dono troca para "ativo" no gestor
-- quando houver peça pronta e foto real. Nada de personagens nem times.
-- Ordem: Fé e Devoção (100) · Personalizados com nome (200) · Lembrancinhas (300) · Natal (400) · Decoração (500).

-- produtos que já existiam
update public.produtos set categoria = 'Fé e Devoção', ordem = 100 where slug = 'kit-canto-de-fe';
update public.produtos set categoria = 'Fé e Devoção', ordem = 135 where slug = 'nossa-senhora-porta-terco';
update public.produtos set categoria = 'Fé e Devoção', ordem = 140 where slug = 'bandeja-ore-e-confie';
update public.produtos set categoria = 'Fé e Devoção', ordem = 145 where slug = 'bandeja-aparecida';
update public.produtos set categoria = 'Fé e Devoção', ordem = 150 where slug = 'caixinha-mini-jesus';
update public.produtos set categoria = 'Personalizados com nome', ordem = 200 where slug = 'chaveiros-personalizados';
update public.produtos set categoria = 'Personalizados com nome', ordem = 205 where slug = 'chaveiro-logo-empresa';
update public.produtos set categoria = 'Decoração', ordem = 515 where slug = 'quadro-string-art-logo';

-- produtos novos, sob encomenda
insert into public.produtos (slug, nome, descricao, preco, status, ordem, categoria, linha, material, personalizacao, variacoes, fotos) values
  ('mini-nossa-senhora-aparecida', 'Mini Nossa Senhora Aparecida', 'A Padroeira do Brasil em versão mini, para o oratório, a estante ou para presentear com fé.', null, 'sob_encomenda', 105, 'Fé e Devoção', 'religiosa', 'PLA', '{}', '{}', '[]'),
  ('mini-nossa-senhora-de-fatima', 'Mini Nossa Senhora de Fátima', 'Nossa Senhora de Fátima em versão mini, delicada para o cantinho de oração e para presentear quem é devoto.', null, 'sob_encomenda', 110, 'Fé e Devoção', 'religiosa', 'PLA', '{}', '{}', '[]'),
  ('mini-sao-miguel-arcanjo', 'Mini São Miguel Arcanjo', 'São Miguel Arcanjo em versão mini: proteção e fé para a casa ou a mesa de trabalho.', null, 'sob_encomenda', 115, 'Fé e Devoção', 'religiosa', 'PLA', '{}', '{}', '[]'),
  ('mini-santo-antonio', 'Mini Santo Antônio', 'Santo Antônio em versão mini, o santo casamenteiro, para presentear e decorar com carinho.', null, 'sob_encomenda', 120, 'Fé e Devoção', 'religiosa', 'PLA', '{}', '{}', '[]'),
  ('quadro-religioso-em-relevo', 'Quadro religioso em relevo', 'Quadro em relevo com imagem religiosa, como o Sagrado Coração ou Nossa Senhora, para enfeitar a parede com fé.', null, 'sob_encomenda', 125, 'Fé e Devoção', 'religiosa', 'PLA', '{}', '{}', '[]'),
  ('oratorio-com-luminaria', 'Oratório com luminária', 'Um oratório com luz para iluminar o seu cantinho de oração: peça especial para a casa ou para presentear.', null, 'sob_encomenda', 130, 'Fé e Devoção', 'religiosa', 'PLA', '{}', '{}', '[]'),
  ('marcador-de-biblia-com-nome', 'Marcador de Bíblia com nome', 'Marcador de Bíblia com o nome que você escolher: um presente de fé para acompanhar a leitura todos os dias.', null, 'sob_encomenda', 210, 'Personalizados com nome', 'personalizados', 'PLA', '{"Nome à sua escolha"}', '{}', '[]'),
  ('placa-deus-abencoe-este-lar', 'Placa “Deus abençoe este lar” com sobrenome', 'Placa com a frase “Deus abençoe este lar” e o sobrenome da família, para a entrada de casa ou para presentear um lar novo.', null, 'sob_encomenda', 215, 'Personalizados com nome', 'personalizados', 'PLA', '{"Sobrenome da família"}', '{}', '[]'),
  ('chaveiro-catolico-lembrancinha', 'Chaveiro católico para lembrancinhas', 'Chaveiros de Coração Sagrado, Coroa da Rainha e Trindade para batizado, primeira comunhão e crisma, em kits de 10, 20 ou 50 unidades.', null, 'sob_encomenda', 300, 'Lembrancinhas', 'lembrancinhas', 'PLA', '{}', '{"Kit com 10, 20 ou 50 unidades"}', '[]'),
  ('jesus-amigo-das-criancas-anjinho', 'Jesus Amigo das Crianças / Anjinho', 'Lembrancinha delicada de batizado: Jesus Amigo das Crianças ou um anjinho, para guardar o dia especial.', null, 'sob_encomenda', 305, 'Lembrancinhas', 'lembrancinhas', 'PLA', '{}', '{}', '[]'),
  ('terco-personalizado', 'Terço personalizado', 'Terço com peças impressas e o nome que você quiser: lembrança de batizado, primeira comunhão ou crisma.', null, 'sob_encomenda', 310, 'Lembrancinhas', 'lembrancinhas', 'PLA', '{"Nome à sua escolha"}', '{}', '[]'),
  ('mini-santo-com-tag-de-nome', 'Mini santo com tag de nome e data', 'Um mini santo com tag de nome e data: lembrança de primeira comunhão ou crisma para guardar para sempre.', null, 'sob_encomenda', 315, 'Lembrancinhas', 'lembrancinhas', 'PLA', '{"Nome e data"}', '{}', '[]'),
  ('presepio-sagrada-familia', 'Presépio Sagrada Família', 'Presépio da Sagrada Família para montar o Natal em casa com fé e carinho.', null, 'sob_encomenda', 400, 'Natal', 'natal', 'PLA', '{}', '{}', '[]'),
  ('mini-catolicos-de-natal', 'Mini Católicos de Natal', 'Menino Jesus e anjos em versão mini, para enfeitar a mesa, a árvore ou o presépio.', null, 'sob_encomenda', 405, 'Natal', 'natal', 'PLA', '{}', '{}', '[]'),
  ('bola-de-arvore-com-nome', 'Bola de árvore com o nome da família', 'Bola para a árvore de Natal com o nome da família: uma lembrança para usar e guardar todo ano.', null, 'sob_encomenda', 410, 'Natal', 'natal', 'PLA', '{"Nome da família"}', '{}', '[]'),
  ('kit-natal-de-mesa', 'Kit Natal de mesa', 'Estrela, árvore e gnomo para decorar a mesa de Natal com um toque feito à mão.', null, 'sob_encomenda', 415, 'Natal', 'natal', 'PLA', '{}', '{}', '[]'),
  ('mini-vasos-geometricos', 'Mini vasos geométricos para suculentas', 'Vasinhos geométricos para suculentas, para alegrar a mesa, a estante ou a janela.', null, 'sob_encomenda', 500, 'Decoração', 'decoracao', 'PLA', '{}', '{}', '[]'),
  ('bonsai-porta-chaves', 'Bonsai porta-chaves', 'Um bonsai que guarda as suas chaves: decoração e utilidade para a entrada de casa.', null, 'sob_encomenda', 505, 'Decoração', 'decoracao', 'PLA', '{}', '{}', '[]'),
  ('porta-chaves-de-parede', 'Porta-chaves de parede', 'Porta-chaves para a parede da entrada, para as chaves terem sempre o seu lugar.', null, 'sob_encomenda', 510, 'Decoração', 'decoracao', 'PLA', '{}', '{}', '[]')
on conflict (slug) do nothing;
