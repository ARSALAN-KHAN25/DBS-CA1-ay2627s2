const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

router.post("/create", verifyToken, reviewController.createReview);
router.get("/can-review/:productId", verifyToken, reviewController.canReviewProduct);
router.get("/reviewable-products", verifyToken, reviewController.getReviewableProducts);
router.get("/mine", verifyToken, reviewController.getMyReviews);
router.put("/:reviewId", verifyToken, reviewController.updateReview);
router.delete("/:reviewId", verifyToken, reviewController.deleteReview);

module.exports = router;
