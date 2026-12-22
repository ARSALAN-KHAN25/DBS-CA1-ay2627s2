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
  const result = await query("CALL public.can_review_product($1, $2, $3)", [
    memberId,
    productId,
    null,
  ]);
  return result.rows[0]?.pCanReview === true;
};

const getReviewableProducts = async (memberId) => {
  const result = await query("CALL public.get_reviewable_products($1, $2)", [memberId, null]);
  return result.rows[0]?.pProducts || [];
};

const getReviewsByMember = async (memberId) => {
  const result = await query("CALL public.get_reviews_by_member($1, $2)", [memberId, null]);
  return result.rows[0]?.pReviews || [];
};

module.exports = { createReview, canReviewProduct, getReviewableProducts, getReviewsByMember };
