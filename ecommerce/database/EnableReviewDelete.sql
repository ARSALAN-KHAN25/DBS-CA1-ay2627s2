-- Allow deleting a review together with its comments and nested replies.
ALTER TABLE public.comment
    DROP CONSTRAINT IF EXISTS fk_comment_review;
ALTER TABLE public.comment
    ADD CONSTRAINT fk_comment_review
    FOREIGN KEY (review_id) REFERENCES public.review(id) ON DELETE CASCADE;

ALTER TABLE public.comment
    DROP CONSTRAINT IF EXISTS fk_comment_parent_same_review;
ALTER TABLE public.comment
    ADD CONSTRAINT fk_comment_parent_same_review
    FOREIGN KEY (parent_comment_id, review_id)
    REFERENCES public.comment(id, review_id) ON DELETE CASCADE;
