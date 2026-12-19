-- =====================================================================
-- HOME STOCK 初期スキーマ
-- Supabase の SQL Editor にこのファイル全体を貼り付けて Run してください。
-- 何度実行しても壊れないよう、可能な範囲で IF NOT EXISTS / OR REPLACE を使っています。
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 共通：updated_at 自動更新
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- profiles：auth.users と 1対1
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- サインアップ時にプロフィールを自動作成
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1)), 40)
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- households / household_members
-- ---------------------------------------------------------------------
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_households_updated on public.households;
create trigger trg_households_updated before update on public.households
  for each row execute function public.set_updated_at();

create table if not exists public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  chat_last_read_at timestamptz not null default now(), -- 家族チャットの既読位置
  joined_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index if not exists idx_household_members_user on public.household_members (user_id);

-- RLS 用ヘルパー（security definer で RLS の再帰を回避）
create or replace function public.is_household_member(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_household_admin(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = auth.uid() and m.role in ('owner', 'admin')
  );
$$;

create or replace function public.shares_household_with(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.household_members a
    join public.household_members b on a.household_id = b.household_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

-- ---------------------------------------------------------------------
-- invitations：招待リンク / QRコード用トークン
-- ---------------------------------------------------------------------
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  token text not null unique default encode(gen_random_bytes(18), 'hex'),
  created_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  max_uses int not null default 10 check (max_uses > 0),
  use_count int not null default 0,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_invitations_household on public.invitations (household_id);

-- ---------------------------------------------------------------------
-- 在庫
-- ---------------------------------------------------------------------
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  category text not null default 'その他',
  quantity numeric(10, 2) not null default 0 check (quantity >= 0),
  unit text not null default '個',
  min_quantity numeric(10, 2) not null default 1 check (min_quantity >= 0),
  location text not null default '',
  note text not null default '',
  sort_order int not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists uq_inventory_items_name on public.inventory_items (household_id, lower(name));
create index if not exists idx_inventory_items_household on public.inventory_items (household_id, category);
drop trigger if exists trg_inventory_items_updated on public.inventory_items;
create trigger trg_inventory_items_updated before update on public.inventory_items
  for each row execute function public.set_updated_at();

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  item_id uuid references public.inventory_items (id) on delete set null,
  item_name text not null,
  delta numeric(10, 2) not null,
  quantity_after numeric(10, 2) not null,
  reason text not null check (reason in ('create', 'manual', 'consume', 'purchase', 'receipt', 'adjust')),
  receipt_id uuid,
  note text not null default '',
  user_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_inventory_movements_item on public.inventory_movements (item_id, created_at desc);
create index if not exists idx_inventory_movements_household on public.inventory_movements (household_id, created_at desc);

-- ---------------------------------------------------------------------
-- 買い物依頼
-- ---------------------------------------------------------------------
create table if not exists public.shopping_requests (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  item_id uuid references public.inventory_items (id) on delete set null,
  name text not null check (char_length(name) between 1 and 60),
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit text not null default '',
  status text not null default 'requested' check (status in ('requested', 'shopping', 'bought', 'cancelled')),
  memo text not null default '',
  requested_by uuid references public.profiles (id) on delete set null,
  assigned_to uuid references public.profiles (id) on delete set null,
  bought_by uuid references public.profiles (id) on delete set null,
  bought_at timestamptz,
  receipt_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_shopping_requests_household on public.shopping_requests (household_id, status, created_at desc);
drop trigger if exists trg_shopping_requests_updated on public.shopping_requests;
create trigger trg_shopping_requests_updated before update on public.shopping_requests
  for each row execute function public.set_updated_at();

create table if not exists public.shopping_request_messages (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  request_id uuid not null references public.shopping_requests (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  body text not null default '' check (char_length(body) <= 2000),
  image_path text,
  created_at timestamptz not null default now(),
  check (body <> '' or image_path is not null)
);
create index if not exists idx_shopping_request_messages_req on public.shopping_request_messages (request_id, created_at);

-- ---------------------------------------------------------------------
-- 家族チャット
-- ---------------------------------------------------------------------
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  body text not null default '' check (char_length(body) <= 2000),
  image_path text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (body <> '' or image_path is not null)
);
create index if not exists idx_chat_messages_household on public.chat_messages (household_id, created_at desc);

create table if not exists public.chat_reactions (
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);
create index if not exists idx_chat_reactions_household on public.chat_reactions (household_id);

-- ---------------------------------------------------------------------
-- レシート / 購入履歴
-- ---------------------------------------------------------------------
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  image_path text,
  store_name text not null default '',
  purchased_on date not null default current_date,
  total_amount int check (total_amount >= 0),
  status text not null default 'uploaded' check (status in ('uploaded', 'parsed', 'confirmed', 'failed')),
  ocr_raw jsonb,
  uploaded_by uuid references public.profiles (id) on delete set null,
  confirmed_by uuid references public.profiles (id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_receipts_household on public.receipts (household_id, purchased_on desc);

create table if not exists public.receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.receipts (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  line_no int not null default 0,
  raw_name text not null default '',
  name text not null default '',
  quantity numeric(10, 2) not null default 1 check (quantity >= 0),
  unit_price int,
  amount int,
  matched_item_id uuid references public.inventory_items (id) on delete set null,
  action text not null default 'history_only'
    check (action in ('add_inventory', 'complete_request', 'history_only', 'ignore', 'new_item')),
  shopping_request_id uuid references public.shopping_requests (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_receipt_items_receipt on public.receipt_items (receipt_id, line_no);

create table if not exists public.purchase_history (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  receipt_id uuid references public.receipts (id) on delete set null,
  receipt_item_id uuid unique references public.receipt_items (id) on delete set null, -- 二重登録防止
  item_id uuid references public.inventory_items (id) on delete set null,
  name text not null,
  quantity numeric(10, 2) not null default 1,
  amount int,
  store_name text not null default '',
  purchased_on date not null default current_date,
  purchased_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_purchase_history_household on public.purchase_history (household_id, purchased_on desc);

-- 遅延した外部キー（テーブル作成順の都合で後付け）
do $$ begin
  alter table public.inventory_movements
    add constraint inventory_movements_receipt_fk foreign key (receipt_id) references public.receipts (id) on delete set null;
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.shopping_requests
    add constraint shopping_requests_receipt_fk foreign key (receipt_id) references public.receipts (id) on delete set null;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  recipient_id uuid references public.profiles (id) on delete cascade, -- null = 家族全員宛て
  type text not null default 'info',
  title text not null,
  body text not null default '',
  link text,
  created_by uuid references public.profiles (id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_household on public.notifications (household_id, created_at desc);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.invitations enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.shopping_requests enable row level security;
alter table public.shopping_request_messages enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_reactions enable row level security;
alter table public.receipts enable row level security;
alter table public.receipt_items enable row level security;
alter table public.purchase_history enable row level security;
alter table public.notifications enable row level security;

-- profiles：自分と同じ家族のメンバーだけ閲覧、自分だけ更新
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_household_with(id));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- households：メンバーのみ閲覧、管理者のみ更新・削除。作成は create_household() 経由
drop policy if exists households_select on public.households;
create policy households_select on public.households for select to authenticated
  using (public.is_household_member(id));
drop policy if exists households_update on public.households;
create policy households_update on public.households for update to authenticated
  using (public.is_household_admin(id)) with check (public.is_household_admin(id));
drop policy if exists households_delete on public.households;
create policy households_delete on public.households for delete to authenticated
  using (exists (select 1 from public.household_members m
                 where m.household_id = id and m.user_id = auth.uid() and m.role = 'owner'));

-- household_members：同じ家族は閲覧可、自分の既読位置は更新可、脱退は本人または管理者
drop policy if exists members_select on public.household_members;
create policy members_select on public.household_members for select to authenticated
  using (public.is_household_member(household_id));
drop policy if exists members_update_self on public.household_members;
create policy members_update_self on public.household_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists members_delete on public.household_members;
create policy members_delete on public.household_members for delete to authenticated
  using (user_id = auth.uid() or public.is_household_admin(household_id));
-- 役割(role)は本人が変更できないようにする
revoke update on public.household_members from authenticated;
grant update (chat_last_read_at) on public.household_members to authenticated;

-- invitations：家族のメンバーが作成・閲覧・取り消し
drop policy if exists invitations_select on public.invitations;
create policy invitations_select on public.invitations for select to authenticated
  using (public.is_household_member(household_id));
drop policy if exists invitations_insert on public.invitations;
create policy invitations_insert on public.invitations for insert to authenticated
  with check (public.is_household_member(household_id) and created_by = auth.uid());
drop policy if exists invitations_update on public.invitations;
create policy invitations_update on public.invitations for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

-- 家族データ共通ポリシー（household_id を持つテーブル）
do $$
declare t text;
begin
  foreach t in array array[
    'inventory_items', 'shopping_requests', 'receipts', 'receipt_items', 'notifications'
  ] loop
    execute format('drop policy if exists %1$s_select on public.%1$s', t);
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (public.is_household_member(household_id))', t);
    execute format('drop policy if exists %1$s_insert on public.%1$s', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (public.is_household_member(household_id))', t);
    execute format('drop policy if exists %1$s_update on public.%1$s', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (public.is_household_member(household_id)) with check (public.is_household_member(household_id))', t);
    execute format('drop policy if exists %1$s_delete on public.%1$s', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (public.is_household_member(household_id))', t);
  end loop;
end $$;

-- 履歴系：閲覧のみ（書き込みはサーバー関数経由）
drop policy if exists inventory_movements_select on public.inventory_movements;
create policy inventory_movements_select on public.inventory_movements for select to authenticated
  using (public.is_household_member(household_id));
drop policy if exists purchase_history_select on public.purchase_history;
create policy purchase_history_select on public.purchase_history for select to authenticated
  using (public.is_household_member(household_id));
drop policy if exists purchase_history_delete on public.purchase_history;
create policy purchase_history_delete on public.purchase_history for delete to authenticated
  using (public.is_household_member(household_id));

-- 在庫数量は adjust_inventory() 経由でのみ変更（履歴を必ず残すため）
revoke update on public.inventory_items from authenticated;
grant update (name, category, unit, min_quantity, location, note, sort_order) on public.inventory_items to authenticated;

-- メッセージ系：家族は閲覧、本人として投稿、本人のみ削除
do $$
declare t text;
begin
  foreach t in array array['chat_messages', 'shopping_request_messages'] loop
    execute format('drop policy if exists %1$s_select on public.%1$s', t);
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (public.is_household_member(household_id))', t);
    execute format('drop policy if exists %1$s_insert on public.%1$s', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (public.is_household_member(household_id) and user_id = auth.uid())', t);
    execute format('drop policy if exists %1$s_update on public.%1$s', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_household_member(household_id))', t);
    execute format('drop policy if exists %1$s_delete on public.%1$s', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (user_id = auth.uid())', t);
  end loop;
end $$;

drop policy if exists chat_reactions_select on public.chat_reactions;
create policy chat_reactions_select on public.chat_reactions for select to authenticated
  using (public.is_household_member(household_id));
drop policy if exists chat_reactions_insert on public.chat_reactions;
create policy chat_reactions_insert on public.chat_reactions for insert to authenticated
  with check (user_id = auth.uid() and public.is_household_member(household_id)
              and exists (select 1 from public.chat_messages c where c.id = message_id and c.household_id = chat_reactions.household_id));
drop policy if exists chat_reactions_delete on public.chat_reactions;
create policy chat_reactions_delete on public.chat_reactions for delete to authenticated
  using (user_id = auth.uid());

-- =====================================================================
-- サーバー関数（RPC）
-- =====================================================================

-- 初期在庫を登録
create or replace function public.seed_default_items(hid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.inventory_items (household_id, name, category, unit, min_quantity, location, sort_order, quantity)
  values
    (hid, 'トイレットペーパー', '日用品', 'ロール', 4, 'トイレ収納', 1, 0),
    (hid, 'ティッシュ', '日用品', '箱', 2, 'リビング', 2, 0),
    (hid, 'キッチンペーパー', '日用品', 'ロール', 1, 'キッチン', 3, 0),
    (hid, 'ゴミ袋', '日用品', '袋', 1, 'キッチン', 4, 0),
    (hid, '洗濯用洗剤', '洗剤', '本', 1, '洗面所', 10, 0),
    (hid, '柔軟剤', '洗剤', '本', 1, '洗面所', 11, 0),
    (hid, '食器用洗剤', '洗剤', '本', 1, 'キッチン', 12, 0),
    (hid, 'シャンプー', 'バス用品', '本', 1, '浴室', 20, 0),
    (hid, 'コンディショナー', 'バス用品', '本', 1, '浴室', 21, 0),
    (hid, 'ボディソープ', 'バス用品', '本', 1, '浴室', 22, 0),
    (hid, '歯磨き粉', 'バス用品', '本', 1, '洗面所', 23, 0),
    (hid, '卵', '食品', '個', 4, '冷蔵庫', 30, 0),
    (hid, '牛乳', '食品', '本', 1, '冷蔵庫', 31, 0),
    (hid, '米', '食品', 'kg', 2, 'キッチン', 32, 0),
    (hid, 'パン', '食品', '袋', 1, 'キッチン', 33, 0),
    (hid, 'ヨーグルト', '食品', '個', 2, '冷蔵庫', 34, 0),
    (hid, '納豆', '食品', 'パック', 3, '冷蔵庫', 35, 0),
    (hid, '水', '飲料', '本', 6, 'パントリー', 40, 0),
    (hid, 'お茶', '飲料', '本', 2, 'パントリー', 41, 0),
    (hid, '醤油', '調味料', '本', 1, 'キッチン', 50, 0),
    (hid, '砂糖', '調味料', '袋', 1, 'キッチン', 51, 0),
    (hid, '塩', '調味料', '袋', 1, 'キッチン', 52, 0),
    (hid, '味噌', '調味料', '個', 1, '冷蔵庫', 53, 0),
    (hid, 'サラダ油', '調味料', '本', 1, 'キッチン', 54, 0)
  on conflict do nothing;
end $$;
revoke execute on function public.seed_default_items(uuid) from public, anon, authenticated;

-- 家族スペースを作成（作成者をオーナーにし、初期商品を登録）
create or replace function public.create_household(p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.households (name, created_by) values (trim(p_name), auth.uid()) returning id into hid;
  insert into public.household_members (household_id, user_id, role) values (hid, auth.uid(), 'owner');
  perform public.seed_default_items(hid);
  return hid;
end $$;

-- 招待トークンの内容を確認（未参加でも家族名だけ見られる）
create or replace function public.get_invitation(p_token text)
returns table (household_id uuid, household_name text, valid boolean)
language sql stable security definer set search_path = public as $$
  select h.id, h.name,
         (i.revoked_at is null and i.expires_at > now() and i.use_count < i.max_uses)
  from public.invitations i join public.households h on h.id = i.household_id
  where i.token = p_token;
$$;

-- 招待を受けて家族に参加
create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv public.invitations;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into inv from public.invitations where token = p_token for update;
  if not found then raise exception 'invitation not found'; end if;
  if exists (select 1 from public.household_members where household_id = inv.household_id and user_id = auth.uid()) then
    return inv.household_id;
  end if;
  if inv.revoked_at is not null or inv.expires_at <= now() or inv.use_count >= inv.max_uses then
    raise exception 'invitation expired';
  end if;
  insert into public.household_members (household_id, user_id, role) values (inv.household_id, auth.uid(), 'member');
  update public.invitations set use_count = use_count + 1 where id = inv.id;
  return inv.household_id;
end $$;

-- 在庫数を増減（履歴を必ず記録、マイナスにはしない）
create or replace function public.adjust_inventory(
  p_item_id uuid, p_delta numeric, p_reason text default 'manual', p_note text default ''
) returns numeric language plpgsql security definer set search_path = public as $$
declare it public.inventory_items; newq numeric;
begin
  select * into it from public.inventory_items where id = p_item_id for update;
  if not found or not public.is_household_member(it.household_id) then raise exception 'item not found'; end if;
  if p_reason not in ('manual', 'consume', 'purchase', 'adjust') then raise exception 'invalid reason'; end if;
  newq := greatest(it.quantity + p_delta, 0);
  update public.inventory_items set quantity = newq where id = it.id;
  insert into public.inventory_movements (household_id, item_id, item_name, delta, quantity_after, reason, note, user_id)
  values (it.household_id, it.id, it.name, newq - it.quantity, newq, p_reason, coalesce(p_note, ''), auth.uid());
  return newq;
end $$;

-- 在庫数を直接設定（棚卸し）
create or replace function public.set_inventory_quantity(p_item_id uuid, p_quantity numeric)
returns numeric language plpgsql security definer set search_path = public as $$
declare cur numeric;
begin
  select quantity into cur from public.inventory_items where id = p_item_id;
  if not found then raise exception 'item not found'; end if;
  return public.adjust_inventory(p_item_id, greatest(p_quantity, 0) - cur, 'adjust', '');
end $$;

-- レシート確定：在庫・買い物依頼・購入履歴をまとめて更新（1回だけ実行される）
-- p_items: [{ "receipt_item_id": uuid, "action": text, "item_id": uuid|null,
--             "shopping_request_id": uuid|null, "new_item": {name, category, unit}|null }]
create or replace function public.confirm_receipt(p_receipt_id uuid, p_items jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  r public.receipts;
  e jsonb;
  ri public.receipt_items;
  v_action text;
  v_item uuid;
  v_req uuid;
  oldq numeric;
begin
  -- 行ロックで同時実行を直列化し、確定済みなら拒否（二重実行防止）
  select * into r from public.receipts where id = p_receipt_id for update;
  if not found or not public.is_household_member(r.household_id) then raise exception 'receipt not found'; end if;
  if r.status = 'confirmed' then raise exception 'receipt already confirmed'; end if;

  perform set_config('homestock.confirming', 'on', true);
  for e in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    select * into ri from public.receipt_items
      where id = (e ->> 'receipt_item_id')::uuid and receipt_id = r.id;
    if not found then raise exception 'receipt item not found'; end if;

    v_action := e ->> 'action';
    v_item := nullif(e ->> 'item_id', '')::uuid;
    v_req := nullif(e ->> 'shopping_request_id', '')::uuid;

    if v_action not in ('add_inventory', 'complete_request', 'history_only', 'ignore', 'new_item') then
      raise exception 'invalid action';
    end if;

    -- 家族外の商品・依頼を指定させない
    if v_item is not null and not exists (select 1 from public.inventory_items where id = v_item and household_id = r.household_id) then
      raise exception 'invalid item';
    end if;
    if v_req is not null and not exists (select 1 from public.shopping_requests where id = v_req and household_id = r.household_id) then
      raise exception 'invalid request';
    end if;

    if v_action = 'new_item' then
      insert into public.inventory_items (household_id, name, category, unit, quantity, created_by)
      values (
        r.household_id,
        coalesce(nullif(e -> 'new_item' ->> 'name', ''), nullif(ri.name, ''), ri.raw_name),
        coalesce(nullif(e -> 'new_item' ->> 'category', ''), 'その他'),
        coalesce(nullif(e -> 'new_item' ->> 'unit', ''), '個'),
        0, auth.uid()
      )
      on conflict (household_id, lower(name)) do update set updated_at = now()
      returning id into v_item;
    end if;

    update public.receipt_items
      set action = v_action, matched_item_id = v_item, shopping_request_id = v_req
      where id = ri.id;

    if v_action = 'ignore' then continue; end if;

    -- 在庫に加算（add_inventory / new_item / complete_request で商品指定あり）
    if v_item is not null and v_action in ('add_inventory', 'new_item', 'complete_request') then
      select quantity into oldq from public.inventory_items where id = v_item for update;
      update public.inventory_items set quantity = oldq + ri.quantity where id = v_item;
      insert into public.inventory_movements (household_id, item_id, item_name, delta, quantity_after, reason, receipt_id, user_id)
      select r.household_id, v_item, i.name, ri.quantity, oldq + ri.quantity, 'receipt', r.id, auth.uid()
      from public.inventory_items i where i.id = v_item;
    end if;

    -- 買い物依頼を購入済みに
    if v_req is not null and v_action in ('complete_request', 'add_inventory', 'new_item') then
      update public.shopping_requests
        set status = 'bought', bought_by = auth.uid(), bought_at = now(), receipt_id = r.id
        where id = v_req and status <> 'bought';
    end if;

    -- 購入履歴（receipt_item_id は unique なので二重登録されない）
    insert into public.purchase_history
      (household_id, receipt_id, receipt_item_id, item_id, name, quantity, amount, store_name, purchased_on, purchased_by)
    values
      (r.household_id, r.id, ri.id, v_item, coalesce(nullif(ri.name, ''), ri.raw_name), ri.quantity,
       ri.amount, r.store_name, r.purchased_on, auth.uid())
    on conflict (receipt_item_id) do nothing;
  end loop;

  perform set_config('homestock.confirming', 'on', true);
  update public.receipts set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now() where id = r.id;
end $$;

-- 確定済みレシートの変更・確定状態の偽装を禁止（confirm_receipt() の中だけ許可）
create or replace function public.guard_receipt()
returns trigger language plpgsql as $$
declare confirming boolean := coalesce(current_setting('homestock.confirming', true), '') = 'on';
begin
  if confirming then return coalesce(new, old); end if;
  if tg_op = 'INSERT' and new.status = 'confirmed' then raise exception 'cannot insert confirmed receipt'; end if;
  if tg_op in ('UPDATE', 'DELETE') and old.status = 'confirmed' then raise exception 'receipt already confirmed'; end if;
  if tg_op = 'UPDATE' and new.status = 'confirmed' then raise exception 'use confirm_receipt()'; end if;
  return coalesce(new, old);
end $$;
drop trigger if exists trg_guard_receipt on public.receipts;
create trigger trg_guard_receipt before insert or update or delete on public.receipts
  for each row execute function public.guard_receipt();

create or replace function public.guard_receipt_item()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('homestock.confirming', true), '') = 'on' then return coalesce(new, old); end if;
  if exists (select 1 from public.receipts where id = coalesce(new.receipt_id, old.receipt_id) and status = 'confirmed') then
    raise exception 'receipt already confirmed';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists trg_guard_receipt_item on public.receipt_items;
create trigger trg_guard_receipt_item before insert or update or delete on public.receipt_items
  for each row execute function public.guard_receipt_item();

revoke execute on function public.create_household(text) from anon;
revoke execute on function public.accept_invitation(text) from anon;
revoke execute on function public.adjust_inventory(uuid, numeric, text, text) from anon;
revoke execute on function public.set_inventory_quantity(uuid, numeric) from anon;
revoke execute on function public.confirm_receipt(uuid, jsonb) from anon;

-- =====================================================================
-- Storage：レシート画像・チャット画像（家族単位で保護）
-- パスは必ず "<household_id>/<ファイル名>" にする
create or replace function public.path_household(p_name text)
returns uuid language plpgsql immutable as $$
begin
  return split_part(p_name, '/', 1)::uuid;
exception when others then
  return null;
end $$;

-- =====================================================================
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false), ('chat-images', 'chat-images', false)
on conflict (id) do nothing;

drop policy if exists "household read" on storage.objects;
create policy "household read" on storage.objects for select to authenticated
  using (bucket_id in ('receipts', 'chat-images')
         and public.is_household_member(public.path_household(name)));
drop policy if exists "household upload" on storage.objects;
create policy "household upload" on storage.objects for insert to authenticated
  with check (bucket_id in ('receipts', 'chat-images')
              and public.is_household_member(public.path_household(name)));
drop policy if exists "household delete" on storage.objects;
create policy "household delete" on storage.objects for delete to authenticated
  using (bucket_id in ('receipts', 'chat-images') and owner = auth.uid());

-- =====================================================================
-- Realtime
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'inventory_items', 'shopping_requests', 'shopping_request_messages',
    'chat_messages', 'chat_reactions', 'notifications', 'household_members'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
