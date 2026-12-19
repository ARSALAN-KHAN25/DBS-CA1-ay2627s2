document.addEventListener("DOMContentLoaded", () => {
  const productId = localStorage.getItem("selectedProductId");
  const productName = localStorage.getItem("selectedProductName");
  const heading = document.getElementById("reviewHeading");
  const productIdInput = document.getElementById("productId");
  const form = document.getElementById("reviewForm");
  const message = document.getElementById("formMessage");
  const backButton = document.getElementById("backButton");
  const successModal = document.getElementById("successModal");
  const successClose = document.getElementById("successClose");

  if (!localStorage.getItem("token")) {
    window.location.href = "/auth/login";
    return;
  }

  if (productId) productIdInput.value = productId;
  if (productName) heading.textContent = `Review of ${productName}`;

  backButton.addEventListener("click", () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = "/product/retrieve";
  });

  successClose.addEventListener("click", () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = "/product/retrieve";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.classList.remove("error");
    if (!productId) {
      message.textContent = "Select a product before writing a review.";
      message.classList.add("error");
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    message.textContent = "Saving your review...";

    try {
      const response = await fetch("/api/review/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          productId,
          rating: document.getElementById("rating").value,
          reviewText: document.getElementById("reviewText").value,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to save your review.");
      }
      message.textContent = "";
      successModal.hidden = false;
      successClose.focus();
      form.reset();
      productIdInput.value = productId;
    } catch (err) {
      message.textContent = err.message || "Unable to save your review. Please try again.";
      message.classList.add("error");
    } finally {
      submitButton.disabled = false;
    }
  });
});
