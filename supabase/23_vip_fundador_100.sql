-- ============================================================================
-- Trisal Brasil — Aba 23: Passaporte VIP Fundador (Primeiros 100)
-- ============================================================================
-- Execute uma única vez no SQL Editor do Supabase. É 100% idempotente.
--
-- O que este script faz:
--   1. Adiciona colunas opcionais em `public.profiles` para o Passaporte VIP
--      Fundador (1 ano grátis, numerado de #1 até #100, com frase única).
--   2. Cria índice único parcial garantindo que nenhum número #1..#100 repita.
--   3. Coroa IMEDIATAMENTE todos os usuários já cadastrados (EXCETO o fundador
--      `rosspowdark@gmail.com` ou `role = 'founder'`), em ordem de chegada,
--      até o limite de 100 pessoas, com 1 ano grátis e uma frase exclusiva.
--   4. Cria 3 funções seguras (RPC):
--        - `mark_founder_vip_seen(p_profile_id text)` -> o próprio usuário marca que viu a coroação.
--        - `grant_founder_vip_to_early_users()` -> fundador coroa novos cadastrados até completar 100.
--        - `grant_founder_vip_single(p_profile_id text, p_phrase text)` -> fundador coroa 1 pessoa na próxima vaga livre.
-- ============================================================================

-- 1) Novas colunas em public.profiles
alter table public.profiles
  add column if not exists is_founder_vip boolean not null default false,
  add column if not exists founder_vip_number integer,
  add column if not exists founder_vip_expires_at timestamptz,
  add column if not exists founder_vip_phrase text,
  add column if not exists founder_vip_seen_at timestamptz;

-- 2) Garantia de unicidade e faixa 1..100
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_founder_vip_number_range'
  ) then
    alter table public.profiles
      add constraint profiles_founder_vip_number_range
      check (founder_vip_number is null or (founder_vip_number >= 1 and founder_vip_number <= 100));
  end if;
end $$;

create unique index if not exists idx_profiles_founder_vip_number_unique
  on public.profiles (founder_vip_number)
  where founder_vip_number is not null;

-- 3) Pool oficial das 100 frases únicas e acolhedoras
create or replace function public._founder_vip_phrase(p_num integer)
returns text
language sql
immutable
as $$
  select (array[
    'Você chegou no primeiro capítulo e ajudou a acender a luz dessa comunidade. Obrigado por acreditar desde o início!',
    'Todo grande espaço nasce da coragem de quem entra primeiro. Você é parte essencial da nossa história.',
    'Sua presença aqui transforma um projeto em um lugar de verdade, feito de respeito e conexão real.',
    'Obrigado por confiar no Trisal Brasil antes de todo mundo. Sua vaga entre os primeiros 100 é para sempre especial.',
    'Quem constrói o começo carrega um lugar de honra. Seja muito bem-vindo(a) ao nosso círculo fundador!',
    'Você não é só um cadastro: é um dos pilares que tornam essa comunidade acolhedora, segura e verdadeira.',
    'Acreditar cedo é um gesto raro. Nossa gratidão por fazer parte das raízes do Trisal Brasil.',
    'Cada história linda que nascer aqui também carrega um pouquinho da confiança que você depositou hoje.',
    'Você chegou quando tudo ainda estava sendo desenhado — e ajudou a dar alma ao nosso espaço.',
    'Entre os primeiros 100, seu nome fica guardado como símbolo de respeito, coragem e pioneirismo.',
    'Que este espaço seja sempre leve, seguro e à altura da confiança que você trouxe desde o primeiro dia.',
    'Obrigado por abrir caminho para tanta gente encontrar conexões com liberdade e tranquilidade.',
    'Você ajudou a provar que dá para construir um lugar brasileiro feito com cuidado de verdade.',
    'Sua energia pioneira dá força ao nosso propósito: acolher todas as formas de amar sem julgamentos.',
    'Começar junto vale ouro. Tenha certeza de que sua presença faz toda a diferença por aqui.',
    'Você chegou com calma, confiança e coração aberto — exatamente o espírito que queremos manter vivo.',
    'Os primeiros nunca são esquecidos. Sinta-se em casa no Trisal Brasil!',
    'Sua escolha de estar aqui desde cedo nos inspira a melhorar todos os dias com responsabilidade.',
    'Mais do que um passe VIP, este é um abraço de gratidão por caminhar com a gente no início.',
    'Você faz parte do grupo seleto que transformou uma ideia brasileira em comunidade viva.',
    'Que cada conversa por aqui traga respeito, boas risadas e a tranquilidade que você merece.',
    'Obrigado por valorizar um ambiente discreto, seguro e feito para gente real.',
    'Você ajudou a dar o primeiro passo — e graças a pessoas como você, muitos outros virão com confiança.',
    'Entre milhares de opções por aí, você escolheu construir algo novo conosco. Honra enorme ter você aqui!',
    'Seu lugar entre os 100 fundadores representa acolhimento, cuidado e gratidão genuína.',
    'Pessoas pioneiras deixam marca boa por onde passam. Obrigado por deixar a sua no Trisal Brasil.',
    'Você chegou quando o convite ainda era pequeno e ajudou a fazer o sonho crescer com respeito.',
    'Sinta o orgulho de dizer: eu estive lá desde o começo e ajudei a criar esse espaço.',
    'Que este ano de Passaporte VIP seja repleto de bons encontros, leveza e zero dor de cabeça.',
    'Obrigado por confiar no nosso trabalho e ajudar a espalhar uma cultura de consentimento e carinho.',
    'Você é prova de que a internet brasileira ainda tem espaço para acolhimento de verdade.',
    'Sua presença ajuda a manter o clima seguro, educado e vibrante que tanto defendemos.',
    'Honramos cada pessoa que acreditou no primeiro instante — e você está bem no topo dessa lista.',
    'Este selo dourado é pequeno perto da gratidão que sentimos por ter você conosco desde o início.',
    'Obrigado por dar um voto de confiança num espaço feito por quem realmente escuta a comunidade.',
    'Você traz luz própria para o começo da nossa caminhada. Aproveite seu ano VIP Fundador!',
    'Grandes amizades e conexões começam num ambiente seguro — e você ajudou a inaugurar o nosso.',
    'Cada novo membro que entrar amanhã encontrará um lugar melhor porque você chegou hoje.',
    'Que você sempre se sinta ouvido(a), protegido(a) e bem-vindo(a) aqui dentro.',
    'Sua confiança nos lembra por que vale a pena cuidar de cada detalhe com tanto carinho.',
    'Você chegou no tempo certo para escrever a história desde a página um.',
    'Ter você entre os 100 primeiros é motivo real de celebração para toda a nossa equipe.',
    'Obrigado por caminhar com leveza, respeito e autenticidade dentro do Trisal Brasil.',
    'Este passaporte celebra quem não esperou ficar famoso para acreditar num espaço melhor.',
    'Você é parte da essência que queremos proteger: pessoas reais em busca de conexões honestas.',
    'Que sua experiência por aqui seja sempre acolhedora, discreta e cheia de boas surpresas.',
    'A gratidão pelo começo não expira. Aproveite muito seu ano especial de VIP Fundador!',
    'Você ajudou a construir uma comunidade onde cada pessoa pode ser quem é, em paz.',
    'Obrigado por nos escolher e por trazer a sua verdade para dentro do Trisal Brasil.',
    'Os primeiros 100 têm um lugar reservado na memória deste projeto. Obrigado de coração!',
    'Você merece um ambiente à altura do seu respeito — e vamos trabalhar todo dia para entregar isso.',
    'Que boas conversas e conexões sinceras marquem o seu primeiro ano como VIP Fundador.',
    'Estar aqui desde o início é um gesto de parceria que jamais vamos deixar passar em branco.',
    'Sua chegada fortaleceu nossa missão de criar o espaço mais acolhedor e seguro do Brasil.',
    'Sinta-se parte de algo bonito, construído devagar, com cuidado e sem preconceitos.',
    'Obrigado por apostar em relações baseadas em diálogo, consentimento e tranquilidade.',
    'Você abriu a porta junto com a gente. O Trisal Brasil é a sua casa!',
    'Este símbolo dourado conta para todo mundo que você foi um(a) dos que acreditaram primeiro.',
    'Que cada conexão vivida aqui honre a confiança que você depositou logo no começo.',
    'Obrigado por fazer parte dos alicerces de uma comunidade feita com coração brasileiro.',
    'Sua presença inspira respeito e dá sentido a cada noite de trabalho por trás do app.',
    'Chegar cedo é para quem enxerga valor antes da multidão. Obrigado por enxergar a gente!',
    'Você não apenas entrou no app: ajudou a inaugurar um novo jeito de se conectar com paz.',
    'Sinta o carinho de uma comunidade inteira agradecendo por você ter vindo primeiro.',
    'Que a segurança e o acolhimento deste lugar façam você se sentir sempre à vontade.',
    'Com pessoas como você nos primeiros passos, o futuro do Trisal Brasil já nasce bonito.',
    'Obrigado por escolher um ambiente livre de julgamentos e cheio de respeito mútuo.',
    'Seu passe VIP é nossa forma de dizer: valorizamos demais quem esteve presente desde já.',
    'Você ajuda a transformar telas em encontros cheios de educação, cuidado e boa energia.',
    'Honra total ter seu nome eternizado na primeira turma de 100 VIP Fundadores.',
    'Obrigado por trazer leveza, maturidade e respeito para inaugurar a nossa comunidade.',
    'Aqui, você nunca é só mais um número: seu número de fundador carrega nossa gratidão.',
    'Que seu ano VIP traga ótimas histórias, conversas incríveis e muita tranquilidade.',
    'Acreditar no começo é um presente — receba de volta um ano inteiro de VIP com carinho.',
    'Você faz parte do capítulo mais corajoso do Trisal Brasil: o dia em que tudo começou.',
    'Obrigado por construir conosco um lugar onde discrição e acolhimento andam lado a lado.',
    'Sua confiança nos dá a certeza de que vale a pena fazer diferente e fazer com cuidado.',
    'Celebre seu lugar entre os 100 primeiros: você ajudou a dar vida a este projeto.',
    'Que nunca falte respeito, empatia e boas risadas em cada conversa que você tiver aqui.',
    'Obrigado por acreditar num aplicativo brasileiro feito para todas as formas de amar.',
    'Você é um verdadeiro anfitrião(ã) desta comunidade que está apenas começando a florescer.',
    'Sinta-se especial hoje e sempre: sua história se cruza com o nascimento do Trisal Brasil.',
    'Este ano VIP é um agradecimento simples, mas muito sincero, por confiar na gente.',
    'Obrigado por escolher estar presente quando cada novo membro ainda é motivo de festa.',
    'Você trouxe personalidade e calor humano para os primeiros dias da nossa plataforma.',
    'Que a nossa transparência e segurança retribuam cada segundo do seu voto de confiança.',
    'Pioneirismo com gentileza é o que define os primeiros 100. Obrigado por fazer parte!',
    'Aqui você tem voz, respeito e um lugar especial reservado desde o início.',
    'Obrigado por provar que conexões adultas podem ser leves, seguras e verdadeiramente humanas.',
    'Sua chegada nos lembra que grandes comunidades começam com pessoas incríveis.',
    'Aproveite seu Passaporte VIP Fundador com tranquilidade — ele é totalmente seu!',
    'Que este espaço seja sempre um refúgio de respeito, boas energias e conexões reais.',
    'Obrigado por ajudar a dar os primeiros passos firmes rumo a um app melhor para o Brasil.',
    'Você faz parte da geração fundadora que escolheu construir algo seguro e acolhedor.',
    'Nosso obrigado mais sincero por caminhar ao nosso lado desde os primeiros momentos.',
    'Que cada dia dentro do Trisal Brasil confirme que valeu a pena acreditar desde cedo.',
    'Você fechou com chave de ouro os primeiros capítulos da nossa história. Seja bem-vindo(a)!',
    'Entre os 100 pioneiros, seu apoio ilumina o caminho de quem ainda vai chegar.',
    'Obrigado por ser parte ativa do sonho de conectar pessoas com respeito no Brasil inteiro.',
    'Você é a centésima estrela da nossa turma fundadora — uma marca inesquecível! Bem-vindo(a)!'
  ])[least(100, greatest(1, coalesce(p_num, 1)))];
$$;

-- 4) Helper interno idempotente que coroa cadastrados não-fundadores até completar 100
create or replace function public._internal_grant_founder_vip_batch()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rec record;
  v_next_num integer;
  v_granted integer := 0;
begin
  -- Percorre perfis não-fundadores ainda sem VIP em ordem de cadastro
  for v_rec in
    select p.id
    from public.profiles p
    left join auth.users u on u.id = p.auth_user_id
    where coalesce(p.is_founder_vip, false) = false
      and coalesce(p.role, 'member') <> 'founder'
      and lower(coalesce(u.email, '')) <> 'rosspowdark@gmail.com'
    order by p.created_at asc, p.id asc
  loop
    select s.n
      into v_next_num
    from generate_series(1, 100) as s(n)
    where not exists (
      select 1 from public.profiles x where x.founder_vip_number = s.n
    )
    order by s.n asc
    limit 1;

    exit when v_next_num is null;

    update public.profiles
    set
      is_founder_vip = true,
      founder_vip_number = v_next_num,
      founder_vip_expires_at = now() + interval '1 year',
      founder_vip_phrase = public._founder_vip_phrase(v_next_num),
      updated_at = now()
    where id = v_rec.id;

    v_granted := v_granted + 1;
  end loop;

  return v_granted;
end;
$$;

-- 5) RPC do fundador: coroar todos os cadastrados elegíveis até completar 100
create or replace function public.grant_founder_vip_to_early_users()
returns integer
language plpgsql
security definer
set search_path = public
as $$
begin
  if lower(coalesce(auth.jwt() ->> 'email', '')) <> 'rosspowdark@gmail.com' then
    raise exception 'Acesso exclusivo do fundador.';
  end if;
  return public._internal_grant_founder_vip_batch();
end;
$$;

-- 6) RPC do fundador: coroar uma pessoa específica na próxima vaga livre (1..100)
create or replace function public.grant_founder_vip_single(
  p_profile_id text,
  p_phrase text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target record;
  v_next_num integer;
  v_final_phrase text;
  v_expires timestamptz;
begin
  if lower(coalesce(auth.jwt() ->> 'email', '')) <> 'rosspowdark@gmail.com' then
    raise exception 'Acesso exclusivo do fundador.';
  end if;

  select p.id, p.role, p.is_founder_vip, p.founder_vip_number, p.founder_vip_expires_at, p.founder_vip_phrase,
         lower(coalesce(u.email, '')) as resolved_email
    into v_target
  from public.profiles p
  left join auth.users u on u.id = p.auth_user_id
  where p.id = p_profile_id;

  if not found then
    raise exception 'Perfil não encontrado.';
  end if;

  if coalesce(v_target.role, 'member') = 'founder' or v_target.resolved_email = 'rosspowdark@gmail.com' then
    raise exception 'A conta do fundador não ocupa uma das 100 vagas VIP.';
  end if;

  if coalesce(v_target.is_founder_vip, false) = true and v_target.founder_vip_number is not null then
    return jsonb_build_object(
      'vip_number', v_target.founder_vip_number,
      'expires_at', v_target.founder_vip_expires_at,
      'phrase', v_target.founder_vip_phrase,
      'already_vip', true
    );
  end if;

  select s.n
    into v_next_num
  from generate_series(1, 100) as s(n)
  where not exists (
    select 1 from public.profiles x where x.founder_vip_number = s.n
  )
  order by s.n asc
  limit 1;

  if v_next_num is null then
    raise exception 'As 100 vagas VIP Fundador já foram preenchidas.';
  end if;

  v_final_phrase := coalesce(nullif(trim(p_phrase), ''), public._founder_vip_phrase(v_next_num));
  v_expires := now() + interval '1 year';

  update public.profiles
  set
    is_founder_vip = true,
    founder_vip_number = v_next_num,
    founder_vip_expires_at = v_expires,
    founder_vip_phrase = v_final_phrase,
    updated_at = now()
  where id = p_profile_id;

  return jsonb_build_object(
    'vip_number', v_next_num,
    'expires_at', v_expires,
    'phrase', v_final_phrase,
    'already_vip', false
  );
end;
$$;

-- 7) RPC do próprio usuário: registrar que já viu a mensagem de coroação
create or replace function public.mark_founder_vip_seen(p_profile_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  update public.profiles
  set founder_vip_seen_at = coalesce(founder_vip_seen_at, now())
  where id = p_profile_id
    and auth_user_id = auth.uid();
end;
$$;

grant execute on function public.grant_founder_vip_to_early_users() to authenticated;
grant execute on function public.grant_founder_vip_single(text, text) to authenticated;
grant execute on function public.mark_founder_vip_seen(text) to authenticated;

-- 8) Execução imediata: coroa agora mesmo todos os usuários já cadastrados
--    (tirando o fundador), até o limite de 100!
select public._internal_grant_founder_vip_batch() as vip_fundadores_coroados;
