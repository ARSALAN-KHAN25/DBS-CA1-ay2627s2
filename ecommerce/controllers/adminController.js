const adminModel = require("../models/adminModel");

const getSalesOrderSummary = async (req, res) => {
  const { startDate, endDate, productCategory, gender, status, sortBy } = req.query;
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  if (startDate && !datePattern.test(startDate)) {
    return res.status(400).json({ success: false, message: "Start date is invalid." });
  }
  if (endDate && !datePattern.test(endDate)) {
    return res.status(400).json({ success: false, message: "End date is invalid." });
  }
  if (startDate && endDate && startDate > endDate) {
    return res.status(400).json({ success: false, message: "Start date must be on or before end date." });
  }

  try {
    const rows = await adminModel.getSalesOrderSummary({
      startDate: startDate || null,
      endDate: endDate || null,
      productCategory: productCategory || null,
      gender: gender || null,
      status: status || null,
      sortBy: ["order_date", "total_amount", "customer_name", "status"].includes(sortBy)
        ? sortBy
        : "order_date",
    });
    return res.json({ success: true, rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Unable to load the sales summary." });
  }
};

module.exports = { getSalesOrderSummary };
