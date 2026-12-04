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
const selected = categories.find(link => link.dataset.guideCategory === requestedCategory);
const category = selected?.dataset.guideCategory || "";
const categoryCopy = {
  Edibles: ["Cannabis Edible Guides","Dosing, flavors and what to expect.","Guides to cannabis edibles from the BuddhaBrosLA team: how edibles differ from smoking, how to read the dose on the pack, and a closer look at our own Buddha Bites."],
  Flower: ["Cannabis Flower Guides", "Take a closer look at cannabis flower.", "Explore bud structure, color, texture, and trichomes. Learn which features you can see up close and which questions need lab results."],
  Concentrates: ["Cannabis Concentrate Guides", "Get familiar with extract terminology.", "Explore guides to concentrate labels and the language used to describe different extracts and textures."],
  Vapes: ["Cannabis Vape Guides", "Understand the terminology on vape packaging.", "Explore guides to cartridges, device formats, and the information manufacturers provide about hardware and ingredients."],
  "Buying Guides": ["Cannabis Buying Guides", "Know what information to look for.", "Explore guides to reading labels, checking batch information, and understanding the terms used in cannabis product descriptions."],
};
if (selected) {
  const [title, subtitle, description] = categoryCopy[category];
  const intro = document.querySelector(".blog-intro");
  const crumb = document.querySelector("#guide-crumb");
  const blogLink = document.createElement("a");
  blogLink.href = "/blog/";
  blogLink.textContent = "Blog";
  const separator = document.createElement("span");
  separator.setAttribute("aria-hidden", "true");
  separator.textContent = "/";
  crumb.before(blogLink, separator);
  crumb.textContent = category;
  intro.querySelector(".blog-intro-badge").textContent = category;
  intro.querySelector("h1").textContent = title;
  intro.querySelector("h2").textContent = subtitle;
  intro.querySelector("p").textContent = description;
  document.title = title + " | SKUNKLA Official";
  selected.setAttribute("aria-current", "page");
  clearCategory.hidden = false;
  const categoryField = document.querySelector("#guide-query-category");
  categoryField.value = category;
  categoryField.disabled = false;
}
input.value = filters.get("q") || "";
const emptyMessage = empty.querySelector("p");
const emptyLink = empty.querySelector("a");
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
  const noCategoryPosts = category && !cards.some(card => card.category === category);
  emptyMessage.textContent = count || empty.hidden ? "" : noCategoryPosts
    ? `No posts in ${category} yet.`
    : "No posts match your search.";
  const clearSearch = terms.length > 0 && !noCategoryPosts;
  emptyLink.textContent = clearSearch ? "Clear search" : "Browse all guides";
  emptyLink.href = clearSearch
    ? (selected?.href || "/blog/") + "#guide-results"
    : "/blog/";
  status.textContent = count && (category || terms.length)
    ? `${count} matching ${count === 1 ? "post" : "posts"}`
    : "";
}

input.addEventListener("input", () => {
  page = 1;
  render();
});
render();
