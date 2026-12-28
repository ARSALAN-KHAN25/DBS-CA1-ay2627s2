-- Review update and delete routines required by the assignment.
-- Review deletion relies on EnableReviewDelete.sql so comments and replies cascade.

CREATE OR REPLACE PROCEDURE public.update_review(
    IN p_member_id INTEGER,
    IN p_review_id INTEGER,
    IN p_rating SMALLINT,
    IN p_review_text TEXT,
    INOUT p_updated BOOLEAN
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_member_id IS NULL OR p_member_id < 1 OR p_review_id IS NULL OR p_review_id < 1 THEN
        RAISE EXCEPTION 'A valid member and review are required.'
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

    UPDATE public.review
       SET rating = p_rating,
           review_text = BTRIM(p_review_text),
           updated_at = CURRENT_TIMESTAMP
     WHERE id = p_review_id
       AND member_id = p_member_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found or not owned by this member.'
            USING ERRCODE = 'P0002';
    END IF;
    p_updated := TRUE;
END;
$$;

CREATE OR REPLACE PROCEDURE public.delete_review(
    IN p_member_id INTEGER,
    IN p_review_id INTEGER,
    INOUT p_deleted BOOLEAN
)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_member_id IS NULL OR p_member_id < 1 OR p_review_id IS NULL OR p_review_id < 1 THEN
        RAISE EXCEPTION 'A valid member and review are required.'
            USING ERRCODE = '22023';
    END IF;

    DELETE FROM public.review
     WHERE id = p_review_id
       AND member_id = p_member_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found or not owned by this member.'
            USING ERRCODE = 'P0002';
    END IF;
    p_deleted := TRUE;
END;
$$;
