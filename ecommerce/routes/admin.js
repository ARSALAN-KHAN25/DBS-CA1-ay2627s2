const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { verifyToken, verifyAdmin } = require("../middleware/auth");

router.get("/sales-order-summary", verifyToken, verifyAdmin, adminController.getSalesOrderSummary);
router.get("/members", verifyToken, verifyAdmin, adminController.getMembers);

module.exports = router;
