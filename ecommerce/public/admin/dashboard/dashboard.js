document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = Number(localStorage.getItem("role"));
  if (!token || role !== 1) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "Admin";
  document.getElementById("navUsername").textContent = username;
  document.getElementById("welcomeUsername").textContent = username;
});

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
