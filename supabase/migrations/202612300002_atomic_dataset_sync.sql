-- Atomic per-user replacement: a failed insert rolls back the preceding delete.
create or replace function public.replace_sales_rows(p_rows jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  delete from public.sales_rows where user_id = auth.uid();
  insert into public.sales_rows (user_id, sale_date, product, category, units, unit_price, revenue)
  select auth.uid(), x.sale_date, x.product, coalesce(nullif(x.category, ''), 'Uncategorised'), x.units, x.unit_price, x.revenue
  from jsonb_to_recordset(coalesce(p_rows, '[]'::jsonb)) as x(
    sale_date date, product text, category text, units numeric, unit_price numeric, revenue numeric
  );
end;
$$;

create or replace function public.replace_inventory_items(p_rows jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  delete from public.inventory_items where user_id = auth.uid();
  insert into public.inventory_items (user_id, product, category, stock, reorder_level, units_sold_30d, lead_time_days)
  select auth.uid(), x.product, coalesce(nullif(x.category, ''), 'Uncategorised'), x.stock, x.reorder_level, x.units_sold_30d, coalesce(x.lead_time_days, 7)
  from jsonb_to_recordset(coalesce(p_rows, '[]'::jsonb)) as x(
    product text, category text, stock numeric, reorder_level numeric, units_sold_30d numeric, lead_time_days integer
  );
end;
$$;

grant execute on function public.replace_sales_rows(jsonb) to authenticated;
grant execute on function public.replace_inventory_items(jsonb) to authenticated;
