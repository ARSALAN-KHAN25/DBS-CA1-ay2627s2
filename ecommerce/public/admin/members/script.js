let allMembers = [];

document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token");
  if (!token || Number(localStorage.getItem("role")) !== 1) {
    window.location.href = "/auth/login";
    return;
  }
  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "Admin";
  document.getElementById("logoutButton").addEventListener("click", () => {
    localStorage.clear();
    window.location.href = "/auth/login";
  });
  document.getElementById("memberSearch").addEventListener("input", renderMembers);
  await loadMembers(token);
});

async function loadMembers(token) {
  const message = document.getElementById("membersMessage");
  try {
    const response = await fetch("/api/admin/members", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || "Unable to load members.");
    allMembers = result.members || [];
    renderMembers();
  } catch (error) {
    message.textContent = error.message || "Unable to load members.";
    document.getElementById("membersCount").textContent = "Members unavailable";
    const body = document.getElementById("membersTableBody");
    body.replaceChildren();
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.className = "members-empty";
    cell.textContent = "Unable to retrieve members.";
    row.append(cell);
    body.append(row);
  }
}

function renderMembers() {
  const query = document.getElementById("memberSearch").value.trim().toLowerCase();
  const members = allMembers.filter((member) =>
    [member.username, member.email, member.gender, member.roleName, member.id]
      .some((value) => String(value ?? "").toLowerCase().includes(query)));
  document.getElementById("membersCount").textContent = `Showing ${members.length} of ${allMembers.length} member${allMembers.length === 1 ? "" : "s"}`;
  const body = document.getElementById("membersTableBody");
  body.replaceChildren();
  if (!members.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.className = "members-empty";
    cell.textContent = allMembers.length ? "No members match your search." : "No members found.";
    row.append(cell);
    body.append(row);
    return;
  }
  members.forEach((member) => {
    const row = document.createElement("tr");
    const date = member.dob ? new Date(member.dob) : null;
    const values = [member.id, member.username, member.email,
      date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("en-GB") : "—",
      member.gender || "—", member.roleName || "—"];
    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    });
    body.append(row);
  });
}
