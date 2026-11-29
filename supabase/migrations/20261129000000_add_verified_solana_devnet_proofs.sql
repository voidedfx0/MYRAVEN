create table if not exists public.solana_devnet_proofs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  signature text not null unique,
  wallet_address text not null,
  network text not null default 'solana-devnet' check (network = 'solana-devnet'),
  amount_lamports bigint not null check (amount_lamports > 0),
  fee_lamports bigint not null check (fee_lamports >= 0),
  slot bigint not null check (slot >= 0),
  block_time timestamptz,
  status text not null default 'confirmed' check (status = 'confirmed'),
  created_at timestamptz not null default now()
);

create index if not exists solana_devnet_proofs_user_created_idx
  on public.solana_devnet_proofs (user_id, created_at desc);

alter table public.solana_devnet_proofs enable row level security;
revoke all on table public.solana_devnet_proofs from anon, authenticated;
grant select on table public.solana_devnet_proofs to authenticated;
grant all on table public.solana_devnet_proofs to service_role;

drop policy if exists "Users can view their own Devnet proofs" on public.solana_devnet_proofs;
create policy "Users can view their own Devnet proofs"
  on public.solana_devnet_proofs for select
  to authenticated
  using ((select auth.uid()) = user_id);
