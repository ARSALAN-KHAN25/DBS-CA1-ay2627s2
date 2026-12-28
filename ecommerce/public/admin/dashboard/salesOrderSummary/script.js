let currentRows = [];

document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = Number(localStorage.getItem("role"));
  if (!token || role !== 1) {
    window.location.href = "/auth/login";
    return;
  }
  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "Admin";
  document.getElementById("endDate").value = formatInputDate(new Date());
  if (new URLSearchParams(window.location.search).get("view") === "details") {
    document.getElementById("viewMode").value = "details";
    document.getElementById("startDate").value = "";
  }
  loadSummary();
});

function formatInputDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

async function loadSummary() {
  const message = document.getElementById("message");
  const searchButton = document.querySelector(".btn-search");
  const params = new URLSearchParams({
    startDate: document.getElementById("startDate").value,
    endDate: document.getElementById("endDate").value,
    productCategory: document.getElementById("productCategory").value,
    gender: document.getElementById("genderFilter").value,
    status: document.getElementById("statusFilter").value,
    ageGroup: document.getElementById("ageGroupFilter").value,
    groupBy: document.getElementById("groupBy").value,
    sortBy: document.getElementById("sortBy").value,
    view: document.getElementById("viewMode").value,
  });
  message.className = "message hidden";
  searchButton.disabled = true;
  try {
    const response = await fetch(`/api/admin/sales-order-summary?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || "Unable to load the sales summary.");
    currentRows = result.rows || [];
    renderTable(currentRows);
    updateStatCards(result.stats || currentRows[0] || null);
  } catch (err) {
    currentRows = [];
    renderTable([]);
    updateStatCards(null);
    showMessage(message, err.message || "Unable to load the sales summary.", "error");
  } finally {
    searchButton.disabled = false;
  }
}

function renderTable(rows) {
  const tbody = document.getElementById("summaryTableBody");
  tbody.replaceChildren();
  const isDetails = document.getElementById("viewMode").value === "details";
  const headings = isDetails
    ? ["Order ID", "Order Date", "Customer Name", "Gender", "Product Name", "Category", "Qty", "Unit Price", "Total Amount", "Status"]
    : ["Group", "Orders", "Units Sold", "Total Sales", "Average Order Value", "Members", "Latest Order"];
  document.getElementById("resultCount").textContent = `${rows.length} ${isDetails ? "records" : "groups"}`;
  document.querySelector("#summaryTable thead tr").replaceChildren(...headings.map((heading) => {
    const th = document.createElement("th"); th.textContent = heading; return th;
  }));
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = headings.length;
    td.className = "table-placeholder";
    td.textContent = "No sales data matches these filters.";
    tr.append(td);
    tbody.append(tr);
    return;
  }
  rows.forEach((row) => {
    const tr = document.createElement("tr");
    const values = isDetails
      ? [row.orderId, formatTimestamp(row.orderDate), row.customerName, row.gender || "—", row.productName,
        row.category || "—", formatQuantity(row.quantity), formatCurrency(row.unitPrice),
        formatCurrency(row.totalAmount), row.status || "—"]
      : [row.groupLabel, formatQuantity(row.orderCount), formatQuantity(row.unitsSold),
        formatCurrency(row.totalSales), formatCurrency(row.averageOrderValue),
        formatQuantity(row.memberCount), formatTimestamp(row.latestOrderDate)];
    values.forEach((value, index) => {
      const td = document.createElement("td");
      td.textContent = value;
      if (isDetails && index === 5 && row.category) {
        const category = document.createElement("span");
        category.className = "category-badge";
        category.textContent = row.category;
        td.replaceChildren(category);
      }
      if (isDetails && index === 9 && row.status) {
        const badge = document.createElement("span");
        badge.className = `status-badge status-${String(row.status).toLowerCase()}`;
        badge.textContent = row.status;
        td.replaceChildren(badge);
      }
      tr.append(td);
    });
    tbody.append(tr);
  });
}

function updateStatCards(summary) {
  document.getElementById("statTotalOrders").textContent = formatQuantity(summary?.overallOrderCount || 0);
  document.getElementById("statTotalRevenue").textContent = formatCurrency(summary?.overallTotalSales || 0);
  document.getElementById("statTotalCustomers").textContent = formatQuantity(summary?.overallMemberCount || 0);
  document.getElementById("statAvgOrder").textContent = formatCurrency(summary?.overallAverageOrderValue || 0);
}

function resetFilters() {
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = formatInputDate(new Date());
  document.getElementById("productCategory").value = "";
  document.getElementById("sortBy").value = "total_sales";
  document.getElementById("groupBy").value = "product";
  document.getElementById("viewMode").value = "details";
  document.getElementById("ageGroupFilter").value = "";
  document.getElementById("genderFilter").value = "";
  document.getElementById("statusFilter").value = "";
  document.getElementById("message").className = "message hidden";
  loadSummary();
}

function exportCSV() {
  if (!currentRows.length) {
    showMessage(document.getElementById("message"), "There is no data to export.", "error");
    return;
  }
  const isDetails = document.getElementById("viewMode").value === "details";
  const headers = isDetails
    ? ["Order ID", "Order Date", "Customer Name", "Gender", "Product Name", "Category", "Qty", "Unit Price", "Total Amount", "Status"]
    : ["Group", "Orders", "Units Sold", "Total Sales", "Average Order Value", "Members", "Latest Order"];
  const csvRows = [headers, ...currentRows.map((row) => isDetails
    ? [row.orderId, formatTimestamp(row.orderDate), row.customerName, row.gender, row.productName, row.category,
      row.quantity, row.unitPrice, row.totalAmount, row.status]
    : [row.groupLabel, row.orderCount, row.unitsSold, row.totalSales, row.averageOrderValue,
      row.memberCount, formatTimestamp(row.latestOrderDate)])];
  const csv = csvRows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "sales-order-summary.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function formatCurrency(value) { return `S$${Number(value || 0).toFixed(2)}`; }
function formatQuantity(value) { return Number(value || 0).toLocaleString(); }
function formatTimestamp(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true,
  });
}
function showMessage(el, msg, type) { el.textContent = msg; el.className = `message ${type}`; }
function logout() { localStorage.clear(); window.location.href = "/auth/login"; }
