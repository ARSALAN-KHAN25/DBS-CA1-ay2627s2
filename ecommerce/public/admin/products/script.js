const ADMIN_PRODUCT_CATEGORIES = [
  "Classic Bottle", "Insulated Bottle", "Sports Bottle", "Tumbler", "Kids Bottle",
  "Infuser Bottle", "Flask", "Travel Bottle", "Filtered Bottle", "Corporate Gift",
  "Premium Bottle", "Tea Bottle", "Eco Bottle",
];
let productsWithReviews = [];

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
  document.getElementById("searchInput").addEventListener("input", filterAndRender);
  document.getElementById("categoryFilter").addEventListener("change", filterAndRender);
  document.getElementById("sortFilter").addEventListener("change", filterAndRender);
  document.getElementById("closeReviews").addEventListener("click", () => document.getElementById("reviewsDialog").close());
  document.getElementById("reviewsDialog").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  await loadProducts(token);
});

async function loadProducts(token) {
  const message = document.getElementById("pageMessage");
  try {
    const response = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || "Unable to load products.");

    const products = result.products || [];
    productsWithReviews = await Promise.all(products.map(async (product) => {
      try {
        const reviewResponse = await fetch(`/api/product/retrieve/${product.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const reviewData = await reviewResponse.json();
        if (!reviewResponse.ok || !reviewData.success) throw new Error("Review data unavailable");
        const reviews = reviewData.reviews || [];
        const averageRating = reviews.length
          ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
          : 0;
        return { ...product, reviews, averageRating };
      } catch {
        return { ...product, reviews: [], averageRating: 0, reviewsUnavailable: true };
      }
    }));
    populateCategories();
    filterAndRender();
  } catch (err) {
    message.textContent = err.message || "Unable to load products. Please try again.";
    document.getElementById("productCount").textContent = "Products unavailable";
  }
}

function populateCategories() {
  const select = document.getElementById("categoryFilter");
  const present = new Set(productsWithReviews.map((product) => product.productType).filter(Boolean));
  const categories = [...new Set([...ADMIN_PRODUCT_CATEGORIES, ...present])];
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    select.append(option);
  });
}

function filterAndRender() {
  const search = document.getElementById("searchInput").value.trim().toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sort = document.getElementById("sortFilter").value;
  let filtered = productsWithReviews.filter((product) =>
    (!search || `${product.name || ""} ${product.description || ""}`.toLowerCase().includes(search)) &&
    (!category || product.productType === category));
  if (sort === "price-asc") filtered.sort((a, b) => Number(a.unitPrice) - Number(b.unitPrice));
  if (sort === "price-desc") filtered.sort((a, b) => Number(b.unitPrice) - Number(a.unitPrice));
  if (sort === "name-asc") filtered.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  renderProducts(filtered);
}

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  document.getElementById("productCount").textContent = `Showing ${products.length} product${products.length === 1 ? "" : "s"}`;
  grid.replaceChildren();
  if (!products.length) {
    const empty = document.createElement("div");
    empty.className = "no-results";
    empty.textContent = "No products match your search.";
    grid.append(empty);
    return;
  }
  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";
    const imageWrap = document.createElement("div");
    imageWrap.className = "product-image-wrapper";
    const image = document.createElement("div");
    image.className = "product-image-placeholder";
    image.setAttribute("role", "img");
    image.setAttribute("aria-label", product.name || "Product");
    image.textContent = "🍶";
    const type = document.createElement("span");
    type.className = "product-type-badge";
    type.textContent = product.productType || "Bottle";
    imageWrap.append(image, type);

    const body = document.createElement("div");
    body.className = "product-body";
    const name = document.createElement("h2");
    name.className = "product-name";
    name.textContent = product.name || "Unnamed product";
    const description = document.createElement("p");
    description.className = "product-description";
    description.textContent = product.description || "No description available.";
    const country = document.createElement("p");
    country.className = "product-country";
    country.textContent = `🌍 Made in ${product.country || "N/A"}`;
    const rating = document.createElement("div");
    rating.className = "product-rating";
    const stars = document.createElement("span");
    stars.className = "product-rating-stars";
    const average = Number(product.averageRating || 0);
    stars.textContent = product.reviews.length ? `${"★".repeat(Math.round(average))}${"☆".repeat(5 - Math.round(average))}` : "☆☆☆☆☆";
    stars.setAttribute("aria-label", product.reviews.length ? `Average ${average.toFixed(1)} out of 5 stars` : "No ratings yet");
    const ratingScore = document.createElement("span");
    ratingScore.className = "product-rating-score";
    ratingScore.textContent = product.reviews.length ? `${average.toFixed(1)} / 5` : "No ratings yet";
    const reviewCount = document.createElement("span");
    reviewCount.className = "product-review-count";
    reviewCount.textContent = `(${product.reviews.length} review${product.reviews.length === 1 ? "" : "s"})`;
    rating.append(stars, ratingScore, reviewCount);

    const meta = document.createElement("div");
    meta.className = "product-meta";
    const price = document.createElement("span");
    price.className = "product-price";
    price.textContent = `S$${Number(product.unitPrice || 0).toFixed(2)}`;
    const quantity = Number(product.stockQuantity || 0);
    const stock = document.createElement("span");
    stock.className = `product-stock${quantity === 0 ? " out" : quantity < 20 ? " low" : ""}`;
    stock.textContent = quantity === 0 ? "Out of stock" : `${quantity} in stock`;
    meta.append(price, stock);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn-review admin-view-reviews";
    button.textContent = "View Reviews";
    button.addEventListener("click", () => showReviews(product));
    body.append(name, description, country, rating, meta, button);
    card.append(imageWrap, body);
    grid.append(card);
  });
}

function showReviews(product) {
  const dialog = document.getElementById("reviewsDialog");
  const content = document.getElementById("reviewsContent");
  document.getElementById("reviewsTitle").textContent = `${product.name || "Product"} reviews`;
  content.replaceChildren();
  const summary = document.createElement("div");
  summary.className = "reviews-summary";
  const average = document.createElement("strong");
  average.textContent = product.reviews.length ? product.averageRating.toFixed(1) : "—";
  const detail = document.createElement("span");
  detail.textContent = product.reviews.length
    ? `${"★".repeat(Math.round(product.averageRating))}${"☆".repeat(5 - Math.round(product.averageRating))} · ${product.reviews.length} review${product.reviews.length === 1 ? "" : "s"}`
    : product.reviewsUnavailable ? "Review data could not be loaded." : "No reviews yet.";
  summary.append(average, detail);
  content.append(summary);
  product.reviews.forEach((review) => {
    const item = document.createElement("article");
    item.className = "review-item";
    const top = document.createElement("div");
    top.className = "review-item-top";
    const username = document.createElement("span");
    username.className = "review-item-name";
    username.textContent = review.memberUsername || "Member";
    const rating = document.createElement("span");
    rating.className = "review-item-rating";
    rating.textContent = `${"★".repeat(Number(review.rating))}${"☆".repeat(5 - Number(review.rating))} (${review.rating}/5)`;
    top.append(username, rating);
    const text = document.createElement("p");
    text.className = "review-item-text";
    text.textContent = review.reviewText || "";
    item.append(top, text);
    content.append(item);
  });
  dialog.showModal();
}
