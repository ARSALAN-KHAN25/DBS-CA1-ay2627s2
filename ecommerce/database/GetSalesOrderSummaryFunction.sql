-- Sales reporting is performed in this database function so the application only
-- supplies filters and displays the grouped result.
CREATE OR REPLACE FUNCTION public.get_sale_order_summary(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_product_category TEXT DEFAULT NULL,
    p_gender CHARACTER(1) DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_age_group TEXT DEFAULT NULL,
    p_group_by TEXT DEFAULT 'product',
    p_sort_by TEXT DEFAULT 'total_sales'
)
RETURNS TABLE (
    group_label TEXT,
    order_count BIGINT,
    units_sold NUMERIC,
    total_sales NUMERIC,
    average_order_value NUMERIC,
    member_count BIGINT,
    latest_order_date TIMESTAMP WITHOUT TIME ZONE,
    overall_order_count BIGINT,
    overall_total_sales NUMERIC,
    overall_member_count BIGINT,
    overall_average_order_value NUMERIC
)
LANGUAGE sql
STABLE
AS $$
WITH filtered AS (
    SELECT so.id AS order_id,
           so.order_datetime,
           so.status,
           m.id AS member_id,
           m.username,
           m.gender,
           p.id AS product_id,
           p.name AS product_name,
           p.product_type,
           soi.quantity,
           p.unit_price,
           soi.quantity * p.unit_price AS line_total,
           CASE
             WHEN m.dob IS NULL THEN 'Unknown'
             WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) < 18 THEN 'Under 18'
             WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) BETWEEN 18 AND 24 THEN '18-24'
             WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) BETWEEN 25 AND 34 THEN '25-34'
             WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) BETWEEN 35 AND 44 THEN '35-44'
             WHEN EXTRACT(YEAR FROM age(CURRENT_DATE, m.dob)) BETWEEN 45 AND 54 THEN '45-54'
             ELSE '55+'
           END AS member_age_group
    FROM public.sale_order so
    JOIN public.sale_order_item soi ON soi.sale_order_id = so.id
    JOIN public.product p ON p.id = soi.product_id
    LEFT JOIN public.member m ON m.id = so.member_id
    WHERE (p_start_date IS NULL OR so.order_datetime::date >= p_start_date)
      AND (p_end_date IS NULL OR so.order_datetime::date <= p_end_date)
      AND (p_product_category IS NULL OR p.product_type = p_product_category)
      AND (p_gender IS NULL OR m.gender = p_gender)
      AND (p_status IS NULL OR UPPER(so.status) = UPPER(p_status))
), age_filtered AS (
    SELECT * FROM filtered f
    WHERE p_age_group IS NULL OR f.member_age_group = p_age_group
), order_totals AS (
    SELECT af.order_id, SUM(af.line_total) AS order_total
    FROM age_filtered af
    GROUP BY af.order_id
), grouped AS (
    SELECT
      CASE p_group_by
        WHEN 'age_group' THEN af.member_age_group
        WHEN 'member' THEN COALESCE(af.username, 'Unknown')
        WHEN 'status' THEN COALESCE(af.status, 'Unknown')
        WHEN 'product' THEN COALESCE(af.product_name, 'Unknown')
        ELSE COALESCE(af.product_name, 'Unknown')
      END AS group_label,
      COUNT(DISTINCT af.order_id) AS order_count,
      SUM(af.quantity) AS units_sold,
      SUM(af.line_total) AS total_sales,
      SUM(af.line_total) / NULLIF(COUNT(DISTINCT af.order_id), 0) AS average_order_value,
      COUNT(DISTINCT af.member_id) AS member_count,
      MAX(af.order_datetime) AS latest_order_date
    FROM age_filtered af
    JOIN order_totals ot ON ot.order_id = af.order_id
    GROUP BY CASE p_group_by
        WHEN 'age_group' THEN af.member_age_group
        WHEN 'member' THEN COALESCE(af.username, 'Unknown')
        WHEN 'status' THEN COALESCE(af.status, 'Unknown')
        WHEN 'product' THEN COALESCE(af.product_name, 'Unknown')
        ELSE COALESCE(af.product_name, 'Unknown')
    END
), overall AS (
    SELECT COUNT(DISTINCT af.order_id) AS order_count,
           COALESCE(SUM(af.line_total), 0) AS total_sales,
           COUNT(DISTINCT af.member_id) AS member_count,
           COALESCE((SELECT AVG(order_total) FROM order_totals), 0) AS average_order_value
    FROM age_filtered af
)
SELECT g.group_label,
       g.order_count,
       g.units_sold,
       g.total_sales,
       g.average_order_value,
       g.member_count,
       g.latest_order_date,
       o.order_count,
       o.total_sales,
       o.member_count,
       o.average_order_value
FROM grouped g
CROSS JOIN overall o
ORDER BY
  CASE WHEN p_sort_by = 'latest_order' THEN g.latest_order_date END DESC NULLS LAST,
  CASE WHEN p_sort_by = 'order_count' THEN g.order_count END DESC NULLS LAST,
  CASE WHEN p_sort_by = 'units_sold' THEN g.units_sold END DESC NULLS LAST,
  CASE WHEN p_sort_by = 'total_sales' THEN g.total_sales END DESC NULLS LAST,
  CASE WHEN p_sort_by = 'average_order_value' THEN g.average_order_value END DESC NULLS LAST,
  CASE WHEN p_sort_by = 'customer_name' THEN g.group_label END ASC NULLS LAST,
  g.group_label ASC;
$$;
