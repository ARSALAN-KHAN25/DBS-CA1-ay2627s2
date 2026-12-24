const { query } = require("../config/database");

const createReview = async (memberId, productId, rating, reviewText) => {
  return query("CALL public.create_review($1::integer, $2::integer, $3::smallint, $4::text)", [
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
  const result = await query("CALL public.get_reviewable_products($1::integer, $2::jsonb)", [memberId, null]);
  return result.rows[0]?.pProducts || [];
};

const getReviewsByMember = async (memberId) => {
  const result = await query("CALL public.get_reviews($1::integer, $2::jsonb)", [memberId, null]);
  return result.rows[0]?.pReviews || [];
};

const updateReview = async (memberId, reviewId, rating, reviewText) => {
  const result = await query("CALL public.update_review($1::integer, $2::integer, $3::smallint, $4::text, $5::boolean)", [
    memberId, reviewId, rating, reviewText, null,
  ]);
  return result.rows[0]?.pUpdated === true;
};

const deleteReview = async (memberId, reviewId) => {
  const result = await query("CALL public.delete_review($1::integer, $2::integer, $3::boolean)", [memberId, reviewId, null]);
  return result.rows[0]?.pDeleted === true;
};

module.exports = { createReview, canReviewProduct, getReviewableProducts, getReviewsByMember, updateReview, deleteReview };
