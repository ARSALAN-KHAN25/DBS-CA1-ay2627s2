const { query } = require("../config/database");

const createReview = async (memberId, productId, rating, reviewText) => {
  return query("CALL public.create_review($1, $2, $3, $4)", [
    memberId,
    productId,
    rating,
    reviewText,
  ]);
};

const canReviewProduct = async (memberId, productId) => {
  const result = await query(`
    SELECT
      EXISTS (
        SELECT 1
        FROM public.sale_order so
        JOIN public.sale_order_item soi ON soi.sale_order_id = so.id
        WHERE so.member_id = $1
          AND soi.product_id = $2
          AND UPPER(so.status) = 'COMPLETED'
      ) AS has_completed_purchase,
      EXISTS (
        SELECT 1 FROM public.review r
        WHERE r.member_id = $1 AND r.product_id = $2
      ) AS has_review
  `, [
    memberId,
    productId,
  ]);
  const { hasCompletedPurchase, hasReview } = result.rows[0];
  return {
    canReview: hasCompletedPurchase && !hasReview,
    reason: hasReview ? "already_reviewed" : hasCompletedPurchase ? null : "purchase_required",
  };
};

const getReviewableProducts = async (memberId) => {
  const result = await query("CALL public.get_reviewable_products($1, $2)", [memberId, null]);
  return result.rows[0]?.pProducts || [];
};

const getReviewsByMember = async (memberId) => {
  const result = await query("CALL public.get_reviews_by_member($1, $2)", [memberId, null]);
  return result.rows[0]?.pReviews || [];
};

const updateReview = async (memberId, reviewId, rating, reviewText) => {
  const result = await query(
    `UPDATE public.review
     SET rating = $3, review_text = $4, updated_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND member_id = $2
     RETURNING id`,
    [reviewId, memberId, rating, reviewText]
  );
  return result.rowCount > 0;
};

const deleteReview = async (memberId, reviewId) => {
  const result = await query(
    `DELETE FROM public.review
     WHERE id = $1 AND member_id = $2
     RETURNING id`,
    [reviewId, memberId]
  );
  return result.rowCount > 0;
};

module.exports = { createReview, canReviewProduct, getReviewableProducts, getReviewsByMember, updateReview, deleteReview };
