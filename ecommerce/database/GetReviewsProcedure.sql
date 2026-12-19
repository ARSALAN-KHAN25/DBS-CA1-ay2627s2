-- Run this against the ecommerce database to enable retrieval of a member's reviews.
CREATE OR REPLACE PROCEDURE public.get_reviews_by_member(
    IN p_member_id INTEGER,
    INOUT p_reviews JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', r.id,
                'productId', r.product_id,
                'productName', p.name,
                'rating', r.rating,
                'reviewText', r.review_text,
                'createdAt', r.created_at,
                'updatedAt', r.updated_at
            ) ORDER BY r.created_at DESC, r.id DESC
        ),
        '[]'::jsonb
    )
    INTO p_reviews
    FROM public.review r
    JOIN public.product p ON p.id = r.product_id
    WHERE r.member_id = p_member_id;
END;
$$;
