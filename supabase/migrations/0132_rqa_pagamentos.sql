-- Pagamento da comissão de RQA (Acrópole): quais RQAs aprovadas pelo gerente já foram pagas ao BDR e quando.
-- Uma linha por RQA paga (lead do Pipefácil em cada negócio); sem linha = ainda a pagar. A comissão de RQA entra na
-- Comissão do Mês (R$ 30 outbound / R$ 20 inbound) e, sem esta marca, apareceria sempre como "a pagar".
-- Como rqa_gerente: RLS ligada e sem política para o app; só o servidor lê e grava (service role), depois de conferir
-- que quem pede é o Diretor.
set search_path = public;

create table if not exists rqa_pagamentos (
  negocio_id uuid not null references negocios(id) on delete cascade,
  deal_id text not null,
  pago_em date not null,
  pago_por uuid references profiles(id) on delete set null,
  registrado_em timestamptz not null default now(),
  primary key (negocio_id, deal_id)
);

alter table rqa_pagamentos enable row level security;

insert into schema_migrations (filename) values ('0132_rqa_pagamentos.sql')
on conflict (filename) do nothing;
