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
    const hasBeenUpdated = review.updatedAt && new Date(review.updatedAt) > new Date(review.createdAt);
    date.textContent = hasBeenUpdated
      ? `Updated ${formatDate(review.updatedAt)}`
      : `Created ${formatDate(review.createdAt)}`;
    meta.append(rating, date);

    const text = document.createElement("p");
    text.className = "review-text";
    text.textContent = review.reviewText;

    const actions = document.createElement("div");
    actions.className = "review-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "edit-review-button";
    editButton.textContent = "Edit review";
    editButton.addEventListener("click", () => showEditForm(card, review));
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-review-button";
    deleteButton.textContent = "Delete review";
    deleteButton.addEventListener("click", () => deleteReview(review.id));
    actions.append(editButton, deleteButton);

    card.append(title, meta, text, actions);
    list.append(card);
  });
}

async function deleteReview(reviewId) {
  if (!window.confirm("Delete this review? You can review the product again after deletion if you have a completed order.")) return;
  const token = localStorage.getItem("token");
  try {
    const response = await fetch(`/api/review/${reviewId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || "Unable to delete your review.");
    await loadMyReviews(token);
  } catch (err) {
    const message = document.getElementById("pageMessage");
    message.textContent = err.message || "Unable to delete your review. Please try again.";
    message.classList.add("error");
  }
}

function showEditForm(card, review) {
  card.querySelector(".edit-review-form")?.remove();
  const form = document.createElement("form");
  form.className = "edit-review-form";

  const ratingLabel = document.createElement("label");
  ratingLabel.textContent = "Rating";
  ratingLabel.htmlFor = `edit-rating-${review.id}`;
  const ratingInput = document.createElement("select");
  ratingInput.id = ratingLabel.htmlFor;
  ratingInput.name = "rating";
  ratingInput.required = true;
  for (let value = 1; value <= 5; value += 1) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = `${value} / 5`;
    option.selected = value === Number(review.rating);
    ratingInput.append(option);
  }

  const textLabel = document.createElement("label");
  textLabel.textContent = "Review";
  textLabel.htmlFor = `edit-text-${review.id}`;
  const textInput = document.createElement("textarea");
  textInput.id = textLabel.htmlFor;
  textInput.name = "reviewText";
  textInput.rows = 4;
  textInput.required = true;
  textInput.value = review.reviewText;

  const status = document.createElement("p");
  status.className = "edit-review-status";
  status.setAttribute("role", "status");
  const buttons = document.createElement("div");
  buttons.className = "review-form-actions";
  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.className = "save-review-button";
  saveButton.textContent = "Save changes";
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "cancel-review-button";
  cancelButton.textContent = "Cancel";
  cancelButton.addEventListener("click", () => form.remove());
  buttons.append(saveButton, cancelButton);
  form.append(ratingLabel, ratingInput, textLabel, textInput, status, buttons);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const token = localStorage.getItem("token");
    saveButton.disabled = true;
    status.classList.remove("error");
    status.textContent = "Saving changes...";
    try {
      const response = await fetch(`/api/review/${review.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rating: Number(ratingInput.value), reviewText: textInput.value }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update your review.");
      }
      await loadMyReviews(token);
    } catch (err) {
      status.textContent = err.message || "Unable to update your review. Please try again.";
      status.classList.add("error");
      saveButton.disabled = false;
    }
  });

  card.append(form);
  textInput.focus();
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
