document.addEventListener("DOMContentLoaded", () => {
  const productId = localStorage.getItem("selectedProductId");
  const productName = localStorage.getItem("selectedProductName");
  const heading = document.getElementById("reviewHeading");
  const productIdInput = document.getElementById("productId");
  const form = document.getElementById("reviewForm");
  const message = document.getElementById("formMessage");
  const backButton = document.getElementById("backButton");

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

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!productId) {
      message.textContent = "Select a product before writing a review.";
      message.classList.add("error");
      return;
    }

    message.classList.remove("error");
    message.textContent = "Review details are ready. Saving is not connected yet.";
    backButton.hidden = false;
  });
});
