document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "User";
  document.getElementById("logoutButton").addEventListener("click", () => {
    localStorage.clear();
    window.location.href = "/auth/login";
  });
  loadMyReviews(token);
});

async function loadMyReviews(token) {
  const message = document.getElementById("pageMessage");
  try {
    const response = await fetch("/api/review/mine", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to load your reviews.");
    }
    renderReviews(result.reviews);
  } catch (err) {
    message.textContent = err.message || "Unable to load your reviews. Please try again.";
    message.classList.add("error");
  }
}

function renderReviews(reviews) {
  const list = document.getElementById("reviewList");
  const message = document.getElementById("pageMessage");
  list.replaceChildren();

  if (!reviews.length) {
    message.textContent = "You have not created any reviews yet.";
    return;
  }

  message.textContent = `You have created ${reviews.length} review${reviews.length === 1 ? "" : "s"}.`;
  reviews.forEach((review) => {
    const card = document.createElement("article");
    card.className = "review-card";

    const title = document.createElement("h2");
    title.textContent = review.productName || `Product ${review.productId}`;

    const meta = document.createElement("div");
    meta.className = "review-meta";
    const rating = document.createElement("span");
    rating.className = "rating";
    rating.textContent = `${"★".repeat(Number(review.rating))}${"☆".repeat(5 - Number(review.rating))} (${review.rating}/5)`;
    const date = document.createElement("span");
    date.textContent = `Created ${formatDate(review.createdAt)}`;
    meta.append(rating, date);

    const text = document.createElement("p");
    text.className = "review-text";
    text.textContent = review.reviewText;
    card.append(title, meta, text);
    list.append(card);
  });
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "date unavailable"
    : date.toLocaleString(undefined, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
}
