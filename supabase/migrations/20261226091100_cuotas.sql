-- Cuota mensual: otra forma de pagar un curso, un nivel o un módulo. Stripe cobra
-- cada mes y cada cobro amplía el acceso; si deja de pagarse, el acceso vence solo.

alter table public.courses add column monthly_price_cents integer check (monthly_price_cents > 0);
alter table public.levels add column monthly_price_cents integer check (monthly_price_cents > 0);
alter table public.modules add column monthly_price_cents integer check (monthly_price_cents > 0);

create type public.subscription_status as enum ('pending', 'active', 'past_due', 'cancelled');

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete set null,
  customer_email text not null,
  description text not null,
  course_id uuid references public.courses on delete set null,
  level_id uuid references public.levels on delete set null,
  module_id uuid references public.modules on delete set null,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'eur' check (currency ~ '^[a-z]{3}$'),
  status public.subscription_status not null default 'pending',
  -- Con fecha: está dada de baja y termina ese día.
  cancel_at timestamptz,
  current_period_end timestamptz,
  stripe_checkout_session_id text unique,
  stripe_subscription_id text unique,
  stripe_customer_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(course_id, level_id, module_id) <= 1)
);
create index subscriptions_user_idx on public.subscriptions (user_id, created_at desc);
create index subscriptions_status_idx on public.subscriptions (status);
create index subscriptions_course_idx on public.subscriptions (course_id);
create index subscriptions_level_idx on public.subscriptions (level_id);
create index subscriptions_module_idx on public.subscriptions (module_id);
create trigger touch_updated_at before update on public.subscriptions
  for each row execute function private.touch_updated_at();

alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;
create policy "ver las propias o admin" on public.subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

alter table public.payments
  add column subscription_id uuid references public.subscriptions on delete set null,
  add column stripe_invoice_id text unique;
create index payments_subscription_idx on public.payments (subscription_id);
-- Una cuota tiene un solo acceso, que se va ampliando.
alter table public.access_grants
  add column subscription_id uuid unique references public.subscriptions on delete set null;

-- Borrar algo con cuotas en marcha dejaría a Stripe cobrando por nada.
create function private.protect_subscribed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.subscriptions
             where status in ('active', 'past_due')
               and old.id in (user_id, course_id, level_id, module_id)) then
    raise exception 'Hay cuotas mensuales en marcha: cancélalas antes en Stripe'
      using errcode = 'restrict_violation';
  end if;
  return old;
end $$;
revoke execute on function private.protect_subscribed() from public, anon, authenticated;
create trigger protect_subscribed before delete on public.profiles
  for each row execute function private.protect_subscribed();
create trigger protect_subscribed before delete on public.courses
  for each row execute function private.protect_subscribed();
create trigger protect_subscribed before delete on public.levels
  for each row execute function private.protect_subscribed();
create trigger protect_subscribed before delete on public.modules
  for each row execute function private.protect_subscribed();

-- Ocultarlo cierra el contenido igual que borrarlo, también si la cuota es de algo que contiene.
create function private.protect_hidden() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.subscriptions s
    left join public.modules m on m.id = s.module_id
    left join public.levels l on l.id = coalesce(s.level_id, m.level_id)
    where s.status in ('active', 'past_due')
      and old.id in (s.module_id, l.id, s.course_id, l.course_id)) then
    raise exception 'Hay cuotas mensuales en marcha: cancélalas en Stripe antes de ocultarlo'
      using errcode = 'restrict_violation';
  end if;
  return new;
end $$;
revoke execute on function private.protect_hidden() from public, anon, authenticated;
create trigger protect_hidden before update of published on public.courses
  for each row when (old.published and not new.published) execute function private.protect_hidden();
create trigger protect_hidden before update of published on public.levels
  for each row when (old.published and not new.published) execute function private.protect_hidden();
create trigger protect_hidden before update of published on public.modules
  for each row when (old.published and not new.published) execute function private.protect_hidden();

-- Refleja el estado que tiene la cuota en Stripe.
create function public.sync_subscription(p_subscription uuid, p_status public.subscription_status,
  p_stripe_subscription text, p_customer text, p_period_end timestamptz, p_cancel_at timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.subscriptions
  set status = p_status, stripe_subscription_id = p_stripe_subscription, stripe_customer_id = p_customer,
      current_period_end = p_period_end, cancel_at = p_cancel_at
  where id = p_subscription;
  if not found then
    raise exception 'La cuota % no existe', p_subscription;
  end if;
  -- Terminada: se respeta el mes pagado, sin margen.
  if p_status = 'cancelled' then
    update public.access_grants
    set expires_at = greatest(least(expires_at, p_period_end), starts_at + interval '1 second')
    where subscription_id = p_subscription;
  end if;
end $$;

-- Un mes cobrado: lo anota y amplía el acceso. Los dos días de margen cubren lo que
-- tarda Stripe en cobrar la renovación.
create function public.settle_invoice(p_subscription uuid, p_invoice text, p_intent text,
  p_amount integer, p_period_end timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_sub public.subscriptions;
begin
  select * into v_sub from public.subscriptions where id = p_subscription for update;
  if v_sub.id is null then
    raise exception 'La cuota % no existe', p_subscription;
  end if;
  if exists (select 1 from public.payments where stripe_invoice_id = p_invoice) then
    return;
  end if;
  insert into public.payments (user_id, customer_email, description, course_id, level_id, module_id,
    amount_cents, currency, status, stripe_payment_intent_id, stripe_invoice_id, subscription_id, paid_at)
  values (v_sub.user_id, v_sub.customer_email, v_sub.description || ' (cuota mensual)',
    v_sub.course_id, v_sub.level_id, v_sub.module_id,
    p_amount, v_sub.currency, 'paid', p_intent, p_invoice, v_sub.id, now());

  if v_sub.user_id is not null and num_nonnulls(v_sub.course_id, v_sub.level_id, v_sub.module_id) = 1 then
    insert into public.access_grants (user_id, course_id, level_id, module_id, subscription_id, expires_at)
    values (v_sub.user_id, v_sub.course_id, v_sub.level_id, v_sub.module_id, v_sub.id,
            p_period_end + interval '2 days')
    on conflict (subscription_id) do update
      set expires_at = greatest(public.access_grants.expires_at, excluded.expires_at), revoked_at = null;
  end if;
end $$;

-- El primer pago no llegó a hacerse.
create function public.fail_subscription(p_subscription uuid) returns void
language sql security definer set search_path = '' as $$
  update public.subscriptions set status = 'cancelled' where id = p_subscription and status = 'pending';
$$;

-- Como antes, y además devolver el último mes de una cuota cierra su acceso.
create or replace function public.refund_payment(p_intent text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_pay public.payments;
begin
  update public.payments set status = 'refunded'
  where stripe_payment_intent_id = p_intent and status = 'paid' returning * into v_pay;
  if v_pay.id is null then
    return;
  end if;
  update public.access_grants set revoked_at = now()
  where revoked_at is null and (payment_id = v_pay.id
    or (subscription_id = v_pay.subscription_id and not exists (
      select 1 from public.payments p
      where p.subscription_id = v_pay.subscription_id and p.status = 'paid' and p.paid_at > v_pay.paid_at)));
  update public.orders set status = 'refunded' where id = v_pay.order_id;
end $$;

revoke execute on function
  public.sync_subscription(uuid, public.subscription_status, text, text, timestamptz, timestamptz),
  public.settle_invoice(uuid, text, text, integer, timestamptz), public.fail_subscription(uuid)
  from public, anon, authenticated;
grant execute on function
  public.sync_subscription(uuid, public.subscription_status, text, text, timestamptz, timestamptz),
  public.settle_invoice(uuid, text, text, integer, timestamptz), public.fail_subscription(uuid)
  to service_role;
