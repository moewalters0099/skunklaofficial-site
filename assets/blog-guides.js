const searchForm = document.querySelector(".blog-search");
const input = document.querySelector("#guide-query");
const cards = [...document.querySelectorAll(".blog-grid article")].map(element => ({
  element,
  copy: element.textContent.toLocaleLowerCase(),
  category: element.dataset.category || "",
}));
const status = document.querySelector("#guide-status");
const empty = document.querySelector("#guide-empty");
const results = document.querySelector("#guide-results");
const pagination = document.querySelector("#guide-pages");
const categories = [...document.querySelectorAll("[data-guide-category]")];
const clearCategory = document.querySelector("#guide-clear-category");
const pageSize = 12;
const filters = new URLSearchParams(window.location.search);
const requestedCategory = filters.get("category");
let category = categories.find(button => button.dataset.guideCategory === requestedCategory)?.dataset.guideCategory || "";
input.value = filters.get("q") || "";
let page = 1;

function showResults() {
  results.focus({ preventScroll: true });
  results.scrollIntoView({ block: "start" });
}

function pageButton(label, target, disabled = false, current = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.disabled = disabled;
  if (current) button.setAttribute("aria-current", "page");
  button.addEventListener("click", () => {
    page = target;
    render();
    showResults();
  });
  return button;
}

function render() {
  const terms = input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const matching = cards.filter(card =>
    (!category || card.category === category) && terms.every(term => card.copy.includes(term))
  );
  const start = (page - 1) * pageSize;
  const visible = new Set(matching.slice(start, start + pageSize));
  for (const card of cards) card.element.hidden = !visible.has(card);

  const count = matching.length;
  const pageCount = Math.ceil(count / pageSize);
  pagination.hidden = pageCount <= 1;
  pagination.replaceChildren();
  if (pageCount > 1) {
    pagination.append(pageButton("Previous", page - 1, page === 1));
    for (let number = 1; number <= pageCount; number++) {
      pagination.append(pageButton(String(number), number, false, number === page));
    }
    pagination.append(pageButton("Next", page + 1, page === pageCount));
  }

  empty.hidden = count > 0 || (!category && !terms.length);
  empty.textContent = category && !terms.length
    ? `No posts in ${category} yet.`
    : "No posts match your search.";
  status.textContent = category || terms.length
    ? count ? `${count} matching ${count === 1 ? "post" : "posts"}` : empty.textContent
    : "";
  for (const button of categories) {
    button.setAttribute("aria-pressed", String(button.dataset.guideCategory === category));
  }
  clearCategory.hidden = !category;
}

function selectCategory(nextCategory) {
  category = nextCategory;
  page = 1;
  render();
  showResults();
}

input.addEventListener("input", () => {
  page = 1;
  render();
});
searchForm.addEventListener("submit", event => {
  event.preventDefault();
  page = 1;
  render();
  showResults();
});
for (const button of categories) {
  button.addEventListener("click", () => {
    const selected = button.dataset.guideCategory;
    selectCategory(category === selected ? "" : selected);
  });
}
clearCategory.addEventListener("click", () => selectCategory(""));
render();
