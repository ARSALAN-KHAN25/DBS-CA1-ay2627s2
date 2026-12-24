const reviewModel = require("../models/reviewModel");

const canReviewProduct = async (req, res) => {
  const productId = Number(req.params.productId);
  if (!Number.isInteger(productId) || productId < 1) {
    return res.status(400).json({ success: false, message: "A valid product is required." });
  }

  try {
    const eligibility = await reviewModel.canReviewProduct(req.user.id, productId);
    return res.json({
      success: true,
      canReview: eligibility.canReview,
      reason: eligibility.reason,
      message: eligibility.canReview
        ? "You can review this product."
        : eligibility.reason === "already_reviewed"
          ? "You have already reviewed this product."
          : "You can review this product after completing an order containing it.",
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Unable to check review eligibility." });
  }
};

const getReviewableProducts = async (req, res) => {
  try {
    const products = await reviewModel.getReviewableProducts(req.user.id);
    return res.json({ success: true, products });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Unable to load products you can review." });
  }
};

const getMyReviews = async (req, res) => {
  try {
    const reviews = await reviewModel.getReviewsByMember(req.user.id);
    return res.json({ success: true, reviews });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Unable to load your reviews." });
  }
};

const updateReview = async (req, res) => {
  const reviewId = Number(req.params.reviewId);
  const rating = Number(req.body.rating);
  const reviewText = typeof req.body.reviewText === "string" ? req.body.reviewText.trim() : "";

  if (!Number.isInteger(reviewId) || reviewId < 1) {
    return res.status(400).json({ success: false, message: "A valid review is required." });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: "Rating must be between 1 and 5." });
  }
  if (!reviewText) {
    return res.status(400).json({ success: false, message: "Review text is required." });
  }

  try {
    const updated = await reviewModel.updateReview(req.user.id, reviewId, rating, reviewText);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }
    return res.json({ success: true, message: "Review updated successfully." });
  } catch (err) {
    console.error(err);
    if (err.code === "22023") {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err.code === "P0002") {
      return res.status(404).json({ success: false, message: "Review not found." });
    }
    return res.status(500).json({ success: false, message: "Unable to update review. Please try again." });
  }
};

const deleteReview = async (req, res) => {
  const reviewId = Number(req.params.reviewId);
  if (!Number.isInteger(reviewId) || reviewId < 1) {
    return res.status(400).json({ success: false, message: "A valid review is required." });
  }
  try {
    const deleted = await reviewModel.deleteReview(req.user.id, reviewId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }
    return res.json({ success: true, message: "Review deleted successfully." });
  } catch (err) {
    console.error(err);
    if (err.code === "22023") {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err.code === "P0002") {
      return res.status(404).json({ success: false, message: "Review not found." });
    }
    if (err.code === "23503") {
      return res.status(409).json({
        success: false,
        message: "Unable to delete this review while related comments exist. Apply the review deletion database script first.",
      });
    }
    return res.status(500).json({ success: false, message: "Unable to delete review. Please try again." });
  }
};

const createReview = async (req, res) => {
  const productId = Number(req.body.productId);
  const rating = Number(req.body.rating);
  const reviewText = typeof req.body.reviewText === "string" ? req.body.reviewText.trim() : "";

  if (!Number.isInteger(productId) || productId < 1) {
    return res.status(400).json({ success: false, message: "A valid product is required." });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: "Rating must be between 1 and 5." });
  }
  if (!reviewText) {
    return res.status(400).json({ success: false, message: "Review text is required." });
  }

  try {
    await reviewModel.createReview(req.user.id, productId, rating, reviewText);
    return res.status(201).json({ success: true, message: "Review submitted successfully." });
  } catch (err) {
    console.error(err);
    if (err.code === "22023") {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (err.code === "42501") {
      return res.status(403).json({
        success: false,
        message: "You can only review a product after completing a purchase.",
      });
    }
    if (err.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product.",
      });
    }
    if (err.code === "23503") {
      return res.status(404).json({ success: false, message: "The selected product or member was not found." });
    }
    return res.status(500).json({ success: false, message: "Unable to save your review. Please try again." });
  }
};

module.exports = { createReview, canReviewProduct, getReviewableProducts, getMyReviews, updateReview, deleteReview };
