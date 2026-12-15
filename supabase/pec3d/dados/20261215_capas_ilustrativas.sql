-- Capas da biblioteca (Acervos Católicos / Central do STL, itens genéricos) como fotos ilustrativas
-- dos produtos sob encomenda. Gerado por scripts/pec3d/capas-ilustrativas.mjs e aplicado em 15/12/2026.
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/bonsai-porta-chaves-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":1000,"altura":558}]'::jsonb
where slug = 'bonsai-porta-chaves';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/jesus-amigo-das-criancas-anjinho-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":666,"altura":1000}]'::jsonb
where slug = 'jesus-amigo-das-criancas-anjinho';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/marcador-de-biblia-com-nome-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":1000,"altura":1000}]'::jsonb
where slug = 'marcador-de-biblia-com-nome';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/mini-catolicos-de-natal-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":1000,"altura":1000}]'::jsonb
where slug = 'mini-catolicos-de-natal';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/mini-nossa-senhora-aparecida-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":747,"altura":1000}]'::jsonb
where slug = 'mini-nossa-senhora-aparecida';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/mini-santo-antonio-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":747,"altura":1000}]'::jsonb
where slug = 'mini-santo-antonio';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/mini-sao-miguel-arcanjo-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":1000,"altura":747}]'::jsonb
where slug = 'mini-sao-miguel-arcanjo';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/mini-vasos-geometricos-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":896,"altura":672}]'::jsonb
where slug = 'mini-vasos-geometricos';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/presepio-sagrada-familia-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":653,"altura":1000}]'::jsonb
where slug = 'presepio-sagrada-familia';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/quadro-religioso-em-relevo-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":829,"altura":1000}]'::jsonb
where slug = 'quadro-religioso-em-relevo';
update public.produtos set fotos =
  coalesce((select jsonb_agg(f) from jsonb_array_elements(fotos) f where coalesce(f->>'tipo', 'foto') <> 'ilustrativa'), '[]'::jsonb)
  || '[{"caminho":"/3d/fotos/terco-personalizado-ilustrativa-1.webp","legenda":"Foto ilustrativa do modelo","tipo":"ilustrativa","largura":995,"altura":1000}]'::jsonb
where slug = 'terco-personalizado';
-- a capa mostra um vaso de morango, não vasos geométricos: o nome acompanha a foto
update public.produtos set nome = 'Mini vaso para suculenta', descricao = 'Vasinho para suculenta, para alegrar a mesa, a estante ou a janela.'
where slug = 'mini-vasos-geometricos';
