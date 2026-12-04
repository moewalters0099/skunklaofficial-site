const publicCartCount = document.querySelector("[data-public-cart-count]");
function updatePublicCartCount() {
  try {
    const items = JSON.parse(localStorage.getItem("skunkla-cart") || "[]");
    publicCartCount.textContent = items.reduce((total, [, quantity]) => total + (Number(quantity) || 0), 0);
  } catch {
    publicCartCount.textContent = "0";
  }
}
window.addEventListener("pageshow", updatePublicCartCount);
window.addEventListener("storage", updatePublicCartCount);
updatePublicCartCount();
