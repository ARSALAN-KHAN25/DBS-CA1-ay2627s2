-- Run this against the ecommerce database to retrieve products eligible for review.
CREATE OR REPLACE PROCEDURE public.get_reviewable_products(
    IN p_member_id INTEGER,
    INOUT p_products JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', eligible.id,
                'name', eligible.name,
                'description', eligible.description,
                'unitPrice', eligible.unit_price,
                'stockQuantity', eligible.stock_quantity,
                'country', eligible.country,
                'productType', eligible.product_type,
                'imageUrl', eligible.image_url
            ) ORDER BY eligible.name
        ),
        '[]'::jsonb
    )
    INTO p_products
    FROM (
        SELECT DISTINCT p.id, p.name, p.description, p.unit_price,
                        p.stock_quantity, p.country, p.product_type, p.image_url
        FROM public.product p
        JOIN public.sale_order_item soi ON soi.product_id = p.id
        JOIN public.sale_order so ON so.id = soi.sale_order_id
        WHERE so.member_id = p_member_id
          AND UPPER(so.status) = 'COMPLETED'
          AND NOT EXISTS (
              SELECT 1 FROM public.review r
              WHERE r.member_id = p_member_id AND r.product_id = p.id
          )
    ) eligible;
END;
$$;
