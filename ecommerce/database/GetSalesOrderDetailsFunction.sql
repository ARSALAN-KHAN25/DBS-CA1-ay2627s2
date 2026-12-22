-- Detailed order lines for the admin's previous table view.
CREATE OR REPLACE FUNCTION public.get_sale_order_details(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_product_category TEXT DEFAULT NULL,
    p_gender CHARACTER(1) DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_age_group TEXT DEFAULT NULL,
    p_sort_by TEXT DEFAULT 'latest_order'
)
RETURNS TABLE (
    order_id INTEGER,
    order_date TIMESTAMP WITHOUT TIME ZONE,
    member_id INTEGER,
    customer_name TEXT,
    gender CHARACTER(1),
    product_name TEXT,
    category TEXT,
    quantity NUMERIC,
    unit_price NUMERIC,
    total_amount NUMERIC,
    status TEXT
)
LANGUAGE sql
STABLE
AS $$
SELECT so.id AS order_id, so.order_datetime AS order_date, m.id AS member_id,
       COALESCE(m.username, 'Unknown') AS customer_name, m.gender,
       p.name::text, p.product_type::text, soi.quantity, p.unit_price,
       soi.quantity * p.unit_price, so.status::text
FROM public.sale_order so
JOIN public.sale_order_item soi ON soi.sale_order_id = so.id
JOIN public.product p ON p.id = soi.product_id
LEFT JOIN public.member m ON m.id = so.member_id
WHERE (p_start_date IS NULL OR so.order_datetime::date >= p_start_date)
  AND (p_end_date IS NULL OR so.order_datetime::date <= p_end_date)
  AND (p_product_category IS NULL OR p.product_type = p_product_category)
  AND (p_gender IS NULL OR m.gender = p_gender)
  AND (p_status IS NULL OR UPPER(so.status) = UPPER(p_status))
  AND (p_age_group IS NULL OR CASE
      WHEN m.id IS NULL THEN 'Unknown'
      WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) < 18 THEN 'Under 18'
      WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) BETWEEN 18 AND 24 THEN '18-24'
      WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) BETWEEN 25 AND 34 THEN '25-34'
      WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) BETWEEN 35 AND 44 THEN '35-44'
      WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) BETWEEN 45 AND 54 THEN '45-54'
      ELSE '55+' END = p_age_group)
ORDER BY
  CASE WHEN p_sort_by = 'total_sales' THEN soi.quantity * p.unit_price END DESC NULLS LAST,
  CASE WHEN p_sort_by = 'customer_name' THEN m.username END ASC NULLS LAST,
  CASE WHEN p_sort_by = 'status' THEN so.status END ASC NULLS LAST,
  CASE WHEN p_sort_by = 'latest_order' OR p_sort_by IS NULL THEN so.order_datetime END DESC NULLS LAST,
  so.id DESC, soi.id;
$$;
