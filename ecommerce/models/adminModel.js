const { query } = require("../config/database");

const getSalesOrderSummary = async (filters) => {
  if (filters.view === "details") {
    const details = await query(
      `SELECT order_id AS "orderId",
              order_date AS "orderDate",
              member_id AS "memberId",
              customer_name AS "customerName",
              gender,
              product_name AS "productName",
              category,
              quantity,
              unit_price AS "unitPrice",
              total_amount AS "totalAmount",
              status
       FROM public.get_sale_order_details(
         $1::date, $2::date, $3::text, $4::character(1), $5::text, $6::text, $7::text
       )`,
      [filters.startDate, filters.endDate, filters.productCategory, filters.gender,
        filters.status, filters.ageGroup, filters.sortBy]
    );
    const summary = await query(
      `SELECT * FROM public.get_sale_order_summary(
        $1::date, $2::date, $3::text, $4::character(1), $5::text, $6::text, $7::text, $8::text
      )`,
      [filters.startDate, filters.endDate, filters.productCategory, filters.gender,
        filters.status, filters.ageGroup, filters.groupBy, filters.sortBy]
    );
    return { rows: details.rows, stats: summary.rows[0] || null };
  }
  const result = await query(
    `SELECT * FROM public.get_sale_order_summary(
      $1::date, $2::date, $3::text, $4::character(1),
      $5::text, $6::text, $7::text, $8::text
    )`,
    [
      filters.startDate,
      filters.endDate,
      filters.productCategory,
      filters.gender,
      filters.status,
      filters.ageGroup,
      filters.groupBy,
      filters.sortBy,
    ]
  );
  return { rows: result.rows, stats: result.rows[0] || null };
};

const getMembers = async () => {
  const result = await query(
    `SELECT m.id, m.username, m.email, m.dob, m.gender, mr.name AS role_name
     FROM public.member m
     JOIN public.member_role mr ON mr.id = m.role
     ORDER BY m.id`
  );
  return result.rows;
};

module.exports = { getSalesOrderSummary, getMembers };
