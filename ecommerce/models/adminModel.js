const { query } = require("../config/database");

const getSalesOrderSummary = async (filters) => {
  const result = await query(
    "CALL public.get_sales_order_summary($1, $2, $3, $4, $5, $6, $7)",
    [
      filters.startDate,
      filters.endDate,
      filters.productCategory,
      filters.gender,
      filters.status,
      filters.sortBy,
      null,
    ]
  );
  return result.rows[0]?.pRows || [];
};

module.exports = { getSalesOrderSummary };
