-- Pagos y tienda. Solo las llama el servidor, con la clave secreta.
-- Todas bloquean la fila del pago y miran su estado: repetirlas no cambia nada.

-- Crea el pedido y su pago pendiente, y aparta las unidades. Si no se paga,
-- fail_payment las devuelve. p_items: [{"product_id": uuid, "quantity": n}]
create function public.create_order(p_user uuid, p_items jsonb)
returns table (order_id uuid, payment_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
  v_order uuid;
  v_payment uuid;
  v_total bigint := 0;
  v_currency text;
  v_item record;
  v_product public.products;
begin
  select email into strict v_email from public.profiles where id = p_user;

  insert into public.orders (user_id, customer_email, total_cents)
  values (p_user, v_email, 0) returning id into v_order;

  -- Siempre en el mismo orden, para que dos compras a la vez no se bloqueen entre sí.
  for v_item in
    select (i ->> 'product_id')::uuid as product_id, sum((i ->> 'quantity')::int)::int as quantity
    from jsonb_array_elements(p_items) i group by 1 order by 1
  loop
    select * into v_product from public.products where id = v_item.product_id for update;
    if v_product.id is null or not v_product.published or v_product.price_cents is null then
      raise exception 'product_unavailable'
        using errcode = 'P0001', detail = coalesce(v_product.name, '');
    end if;
    if v_item.quantity < 1 or v_product.stock < v_item.quantity then
      raise exception 'out_of_stock' using errcode = 'P0001', detail = v_product.name;
    end if;
    if v_currency is distinct from v_product.currency and v_currency is not null then
      raise exception 'mixed_currency' using errcode = 'P0001';
    end if;
    v_currency := v_product.currency;
    v_total := v_total + v_product.price_cents::bigint * v_item.quantity;

    update public.products set stock = stock - v_item.quantity where id = v_product.id;
    insert into public.order_items (order_id, product_id, name, unit_price_cents, quantity)
    values (v_order, v_product.id, v_product.name, v_product.price_cents, v_item.quantity);
  end loop;

  if v_total = 0 then
    raise exception 'empty_order' using errcode = 'P0001';
  end if;

  update public.orders set total_cents = v_total, currency = v_currency where id = v_order;
  insert into public.payments (user_id, customer_email, description, order_id, amount_cents, currency)
  values (p_user, v_email, 'Pedido de la tienda', v_order, v_total, v_currency)
  returning id into v_payment;

  return query select v_order, v_payment;
end $$;

-- Cobrado: abre el contenido o confirma el pedido.
create function public.settle_payment(p_payment uuid, p_intent text, p_amount integer, p_shipping jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_pay public.payments;
begin
  select * into v_pay from public.payments where id = p_payment for update;
  if v_pay.id is null then
    raise exception 'El pago % no existe', p_payment;
  end if;
  if v_pay.status in ('paid', 'refunded') then
    return;
  end if;

  update public.payments
  set status = 'paid', stripe_payment_intent_id = p_intent, amount_cents = p_amount, paid_at = now()
  where id = p_payment;

  if v_pay.order_id is not null then
    -- Si ya se había cancelado, las unidades volvieron a la tienda: se apartan otra vez.
    if v_pay.status = 'failed' then
      update public.products p set stock = greatest(p.stock - i.quantity, 0)
      from public.order_items i where i.order_id = v_pay.order_id and i.product_id = p.id;
    end if;
    update public.orders set status = 'paid', shipping = p_shipping where id = v_pay.order_id;
  elsif v_pay.user_id is not null and num_nonnulls(v_pay.course_id, v_pay.level_id, v_pay.module_id) = 1 then
    insert into public.access_grants (user_id, course_id, level_id, module_id, payment_id)
    values (v_pay.user_id, v_pay.course_id, v_pay.level_id, v_pay.module_id, v_pay.id);
  end if;
end $$;

-- Caducado, rechazado o abandonado: devuelve las unidades apartadas.
create function public.fail_payment(p_payment uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_order uuid;
begin
  update public.payments set status = 'failed'
  where id = p_payment and status = 'pending' returning order_id into v_order;
  if v_order is null then
    return;
  end if;
  update public.orders set status = 'cancelled' where id = v_order;
  update public.products p set stock = p.stock + i.quantity
  from public.order_items i where i.order_id = v_order and i.product_id = p.id;
end $$;

-- Devuelto por completo desde Stripe: retira el acceso. Las unidades no vuelven
-- solas a la tienda, porque el artículo puede no haber regresado.
create function public.refund_payment(p_intent text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_pay public.payments;
begin
  update public.payments set status = 'refunded'
  where stripe_payment_intent_id = p_intent and status = 'paid' returning * into v_pay;
  if v_pay.id is null then
    return;
  end if;
  update public.access_grants set revoked_at = now() where payment_id = v_pay.id and revoked_at is null;
  update public.orders set status = 'refunded' where id = v_pay.order_id;
end $$;

revoke execute on function public.create_order(uuid, jsonb),
  public.settle_payment(uuid, text, integer, jsonb), public.fail_payment(uuid),
  public.refund_payment(text) from public, anon, authenticated;
grant execute on function public.create_order(uuid, jsonb),
  public.settle_payment(uuid, text, integer, jsonb), public.fail_payment(uuid),
  public.refund_payment(text) to service_role;
