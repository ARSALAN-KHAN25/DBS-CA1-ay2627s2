-- Run this against the ecommerce database to enable review creation.
CREATE OR REPLACE PROCEDURE public.create_review(
    IN p_member_id INTEGER,
    IN p_product_id INTEGER,
    IN p_rating SMALLINT,
    IN p_review_text TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_member_id IS NULL OR p_member_id < 1 OR p_product_id IS NULL OR p_product_id < 1 THEN
        RAISE EXCEPTION 'A valid member and product are required.'
            USING ERRCODE = '22023';
    END IF;

    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.'
            USING ERRCODE = '22023';
    END IF;

    IF p_review_text IS NULL OR LENGTH(BTRIM(p_review_text)) = 0 THEN
        RAISE EXCEPTION 'Review text is required.'
            USING ERRCODE = '22023';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.sale_order so
        JOIN public.sale_order_item soi ON soi.sale_order_id = so.id
        WHERE so.member_id = p_member_id
          AND soi.product_id = p_product_id
          AND UPPER(so.status) = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION 'You can only review products you have purchased.'
            USING ERRCODE = '42501';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.review r
        WHERE r.member_id = p_member_id AND r.product_id = p_product_id
    ) THEN
        RAISE EXCEPTION 'You have already reviewed this product.'
            USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.review (
        member_id,
        product_id,
        rating,
        review_text,
        created_at,
        updated_at
    )
    VALUES (
        p_member_id,
        p_product_id,
        p_rating,
        BTRIM(p_review_text),
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    );
END;
$$;

CREATE OR REPLACE PROCEDURE public.can_review_product(
    IN p_member_id INTEGER,
    IN p_product_id INTEGER,
    INOUT p_can_review BOOLEAN
)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT EXISTS (
        SELECT 1
        FROM public.sale_order so
        JOIN public.sale_order_item soi ON soi.sale_order_id = so.id
        WHERE so.member_id = p_member_id
          AND soi.product_id = p_product_id
          AND UPPER(so.status) = 'COMPLETED'
    ) AND NOT EXISTS (
        SELECT 1 FROM public.review r
        WHERE r.member_id = p_member_id AND r.product_id = p_product_id
    )
    INTO p_can_review;
END;
$$;
