const { query } = require("../config/database");

const createReview = async (memberId, productId, rating, reviewText) => {
  return query("CALL public.create_review($1, $2, $3, $4)", [
    memberId,
    productId,
    rating,
    reviewText,
  ]);
};

module.exports = { createReview };
