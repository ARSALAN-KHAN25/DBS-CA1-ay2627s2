const adminModel = require("../models/adminModel");

const getSalesOrderSummary = async (req, res) => {
  const { startDate, endDate, productCategory, gender, status, ageGroup, groupBy, sortBy, view } = req.query;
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
  const validAgeGroups = ["Under 18", "18-24", "25-34", "35-44", "45-54", "55+", "Unknown"];
  const validGroupings = ["product", "age_group", "member", "status"];
  const validSorts = ["latest_order", "order_count", "units_sold", "total_sales", "average_order_value", "customer_name"];
  if (ageGroup && !validAgeGroups.includes(ageGroup)) {
    return res.status(400).json({ success: false, message: "Age group is invalid." });
  }
  if (groupBy && !validGroupings.includes(groupBy)) {
    return res.status(400).json({ success: false, message: "Summary grouping is invalid." });
  }
  if (sortBy && !validSorts.includes(sortBy)) {
    return res.status(400).json({ success: false, message: "Sort option is invalid." });
  }

  try {
    const data = await adminModel.getSalesOrderSummary({
      startDate: startDate || null,
      endDate: endDate || null,
      productCategory: productCategory || null,
      gender: gender || null,
      status: status || null,
      ageGroup: ageGroup || null,
      groupBy: groupBy || "product",
      sortBy: sortBy || "total_sales",
      view: view === "details" ? "details" : "summary",
    });
    return res.json({ success: true, rows: data.rows, stats: data.stats });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Unable to load the sales summary." });
  }
};

const getMembers = async (req, res) => {
  try {
    const members = await adminModel.getMembers();
    return res.json({ success: true, members });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Unable to load members." });
  }
};

module.exports = { getSalesOrderSummary, getMembers };
