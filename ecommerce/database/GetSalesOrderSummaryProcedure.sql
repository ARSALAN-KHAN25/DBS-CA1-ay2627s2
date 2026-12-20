-- Run this against the ecommerce database to enable the admin sales summary.
CREATE OR REPLACE PROCEDURE public.get_sales_order_summary(
    IN p_start_date DATE,
    IN p_end_date DATE,
    IN p_product_category TEXT,
    IN p_gender CHARACTER(1),
    IN p_status TEXT,
    IN p_sort_by TEXT,
    INOUT p_rows JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'orderId', o.id,
                'orderDate', o.order_datetime,
                'memberId', m.id,
                'customerName', COALESCE(m.username, 'Unknown'),
                'gender', m.gender,
                'productName', p.name,
                'category', p.product_type,
                'quantity', soi.quantity,
                'unitPrice', p.unit_price,
                'totalAmount', soi.quantity * p.unit_price,
                'status', o.status
            )
            ORDER BY
                CASE WHEN p_sort_by = 'total_amount' THEN soi.quantity * p.unit_price END DESC NULLS LAST,
                CASE WHEN p_sort_by = 'customer_name' THEN m.username END ASC NULLS LAST,
                CASE WHEN p_sort_by = 'status' THEN o.status END ASC NULLS LAST,
                CASE WHEN p_sort_by = 'order_date' OR p_sort_by IS NULL THEN o.order_datetime END DESC NULLS LAST,
                o.id DESC,
                soi.id
        ),
        '[]'::jsonb
    )
    INTO p_rows
    FROM public.sale_order o
    JOIN public.sale_order_item soi ON soi.sale_order_id = o.id
    JOIN public.product p ON p.id = soi.product_id
    LEFT JOIN public.member m ON m.id = o.member_id
    WHERE (p_start_date IS NULL OR o.order_datetime::date >= p_start_date)
      AND (p_end_date IS NULL OR o.order_datetime::date <= p_end_date)
      AND (p_product_category IS NULL OR p.product_type = p_product_category)
      AND (p_gender IS NULL OR m.gender = p_gender)
      AND (p_status IS NULL OR o.status = p_status);
END;
$$;
