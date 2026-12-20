let currentRows = [];

document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = Number(localStorage.getItem("role"));
  if (!token || role !== 1) {
    window.location.href = "/auth/login";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "Admin";
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = formatInputDate(new Date());
  loadSummary();
});

function formatInputDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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
    sortBy: document.getElementById("sortBy").value,
  });

  message.className = "message hidden";
  searchButton.disabled = true;
  searchButton.textContent = "Loading...";
  try {
    const response = await fetch(`/api/admin/sales-order-summary?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to load the sales summary.");
    }
    currentRows = result.rows || [];
    renderTable(currentRows);
    updateStatCards(currentRows);
  } catch (err) {
    currentRows = [];
    renderTable([]);
    updateStatCards([]);
    showMessage(message, err.message || "Unable to load the sales summary.", "error");
  } finally {
    searchButton.disabled = false;
    searchButton.textContent = "🔍 Search";
  }
}

function renderTable(rows) {
  const tbody = document.getElementById("summaryTableBody");
  const countEl = document.getElementById("resultCount");
  tbody.replaceChildren();
  countEl.textContent = `${rows.length} item${rows.length === 1 ? "" : "s"}`;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" class="table-placeholder"><div class="placeholder-content"><div class="placeholder-icon">📊</div><p>No sales data matches these filters.</p></div></td></tr>`;
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");
    const values = [
      row.orderId,
      formatTimestamp(row.orderDate),
      row.customerName,
      row.gender || "—",
      row.productName,
      row.category || "—",
      formatQuantity(row.quantity),
      formatCurrency(row.unitPrice),
      formatCurrency(row.totalAmount),
      row.status || "—",
    ];
    values.forEach((value, index) => {
      const td = document.createElement("td");
      td.textContent = value;
      if (index === 9 && row.status) {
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

function updateStatCards(rows) {
  const orderIds = new Set(rows.map((row) => row.orderId));
  const customerIds = new Set(rows.map((row) => row.memberId).filter((id) => id !== null && id !== undefined));
  const revenue = rows.reduce((sum, row) => sum + Number(row.totalAmount || 0), 0);
  const orderCount = orderIds.size;
  document.getElementById("statTotalOrders").textContent = String(orderCount);
  document.getElementById("statTotalRevenue").textContent = formatCurrency(revenue);
  document.getElementById("statTotalCustomers").textContent = String(customerIds.size);
  document.getElementById("statAvgOrder").textContent = formatCurrency(orderCount ? revenue / orderCount : 0);
}

function clearTable() {
  currentRows = [];
  renderTable([]);
  updateStatCards([]);
}

function resetFilters() {
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = formatInputDate(new Date());
  document.getElementById("productCategory").value = "";
  document.getElementById("sortBy").value = "order_date";
  document.getElementById("genderFilter").value = "";
  document.getElementById("statusFilter").value = "";
  document.getElementById("message").className = "message hidden";
  loadSummary();
}

function exportCSV() {
  if (currentRows.length === 0) {
    showMessage(document.getElementById("message"), "There is no data to export.", "error");
    return;
  }
  const headers = ["Order ID", "Order Date", "Customer Name", "Gender", "Product Name", "Category", "Quantity", "Unit Price", "Total Amount", "Status"];
  const csvRows = [headers, ...currentRows.map((row) => [
    row.orderId,
    formatTimestamp(row.orderDate),
    row.customerName,
    row.gender || "",
    row.productName,
    row.category || "",
    row.quantity,
    row.unitPrice,
    row.totalAmount,
    row.status || "",
  ])];
  const csv = csvRows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "sales-order-summary.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function formatCurrency(value) {
  return `S$${Number(value || 0).toFixed(2)}`;
}

function formatQuantity(value) {
  return Number(value || 0).toLocaleString();
}

function formatTimestamp(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
