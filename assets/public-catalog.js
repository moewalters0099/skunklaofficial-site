const cartKey = "skunkla-cart";
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const price = (cents) => currency.format(cents / 100);
const cents = (product) => Math.round(Number(product.price) * 100);
function productPrice(product) {
  const amounts = Object.values(product.weightPrices ?? {}).map((amount) => Math.round(Number(amount) * 100));
  const low = cents(product);
  const high = amounts.length ? Math.max(...amounts) : low;
  return high === low ? price(low) : price(low) + " – " + price(high);
}

function cartLines(available) {
  const used = new Map();
  return [...cart].map(([key, qty]) => {
    const [id, weight] = key.split("|");
    const product = available.get(id);
    const amount = weight ? product?.weightPrices?.[weight] : product?.weightPrices ? undefined : product?.price;
    const stock = amount === undefined ? 0 : Math.max(0, stockUnits(product) - (used.get(id) ?? 0));
    const remaining = Math.min(qty, stock);
    used.set(id, (used.get(id) ?? 0) + remaining);
    return { key, id, weight, qty, product, stock, remaining, unitPrice: Math.round(Number(amount) * 100) };
  });
}
const stockUnits = (product) => product.stock === null ? 999999999 : Number(product.stock);
const make = (tag, value) => {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
};
function readCart() {
  try {
    const pairs = JSON.parse(localStorage.getItem(cartKey) || "[]");
    return new Map(pairs.filter(([id, qty]) => typeof id === "string" && Number.isSafeInteger(qty) && qty > 0));
  } catch {
    return new Map();
  }
}

const cart = readCart();

function saveCart() {
  localStorage.setItem(cartKey, JSON.stringify([...cart]));
}

const featuredNewProducts = new Set(["776a2b5f-60d3-4224-a8b8-9551d3430493","de138cfc-eae7-51cb-8728-b9bd7f26f168","ddf3481a-f082-5ed4-98eb-522875278f2c","dd5e44a6-7e04-53d9-bd22-8bfee7415291","3fb126bb-353e-5dbb-8177-ce43c9dbfdc2","e208d8b5-16c3-5628-a2a7-7613ec59617e","8f65ff3b-c5fd-5b51-82ad-ef4d09b12266","52856661-91ac-4cd8-9023-32d3fdac0da2","ec6713b8-47d4-5033-8664-4c18517c58ef","c3c6f98f-97b3-5c5d-aab2-c250eea1193c"]);
function buildProductCard(product, showCategory, isNew = false) {
  const card = make("article", "");
  card.className = "product-card";
  const link = make("a", "");
  link.href = "/product?id=" + encodeURIComponent(product.id);
  link.className = "product-card-link";
  if (product.photo_url?.startsWith("https://")) {
    const photo = make("img", "");
    photo.src = product.photo_url;
    photo.alt = "";
    photo.loading = "lazy";
    link.append(photo);
  }
  if (showCategory) {
    const discounted = Number(product.originalPrice) > Number(product.price);
    const badge = product.stock === "0" || product.stock === 0 ? "Sold out"
      : discounted ? "−" + Math.round((1 - Number(product.price) / Number(product.originalPrice)) * 100) + "%"
      : (isNew || product.isNew || featuredNewProducts.has(product.id)) ? "New" : "";
    if (badge) {
      const label = make("span", badge);
      label.className = "flower-badge" + (badge === "New" ? " is-new" : "");
      link.append(label);
      if (discounted && product.stock !== 0 && product.stock !== "0" && (isNew || product.isNew || featuredNewProducts.has(product.id))) {
        const newBadge = make("span", "New");
        newBadge.className = "flower-badge is-new has-sale";
        link.append(newBadge);
      }
    }
    const label = make("span", (product.subcategory || product.category).replaceAll("-", " "));
    label.className = "flower-product-category";
    link.append(label);
  }
  link.append(make("h2", showCategory ? (product.displayName || [product.name, product.sku].filter(Boolean).join(" – ")) : product.name));
  const cost = make("p", "");
  const discounted = Number(product.originalPrice) > Number(product.price);
  cost.className = "catalog-card-price" + (discounted ? " is-sale" : "");
  if (discounted) {
    cost.append(make("del", currency.format(Number(product.originalPrice))), " ");
  }
  cost.append(productPrice(product));
  card.append(link, cost);
  return card;
}

function renderCartAction(product, href) {
  const action = make("div", "");
  action.className = "category-cart-action";
  const soldOut = stockUnits(product) <= 0;
  if (soldOut || Object.keys(product.weightPrices ?? {}).length) {
    const options = make("a", soldOut ? "Read more" : "Select options");
    options.href = href;
    action.append(options);
    return action;
  }

  const button = make("button", "Add to cart");
  button.type = "button";
  button.setAttribute("aria-label", "Add " + product.name + " to cart");
  const status = make("span", "");
  status.className = "category-cart-status";
  status.setAttribute("role", "status");
  button.onclick = () => {
    const previous = cart.get(product.id) ?? 0;
    if (previous >= stockUnits(product)) {
      button.textContent = "Stock limit reached";
      status.textContent = "Stock limit reached for " + product.name;
      return;
    }
    cart.set(product.id, previous + 1);
    try {
      saveCart();
    } catch {
      if (previous) cart.set(product.id, previous);
      else cart.delete(product.id);
      button.textContent = "Try again";
      status.textContent = "Could not update your cart.";
      return;
    }
    updateCartCounts();
    button.textContent = "Added to cart";
    status.textContent = product.name + " added to cart";
  };
  action.append(button, status);
  return action;
}

function showCatalog(products, grid) {
  window.storeProductActions?.mount(products, grid);
  const requestedCategory = new URLSearchParams(location.search).get("category");
  const category = grid.dataset.category || (grid.hasAttribute("data-featured") ? "" : requestedCategory);
  const search = (new URLSearchParams(location.search).get("q") ?? "").trim().toLowerCase();
  const filters = document.querySelector("[data-catalog-filters]");
  const query = new URLSearchParams(location.search);
  const categoryPage = grid.hasAttribute("data-flower-order");
  const subcategory = query.get("subcategory") || "";
  const bracket = query.get("price") || "";
  const lower = Number(bracket);
  const hasConfiguredRanges = ["wax", "vapes", "edibles", "mushies"].includes(category);
  const configuredRange = hasConfiguredRanges ? [...(filters?.querySelectorAll('[data-filter="price"]') ?? [])]
    .find((link) => link.dataset.value === bracket && bracket !== "") : null;
  if (filters) {
    for (const link of filters.querySelectorAll("[data-filter]")) {
      const { filter, value } = link.dataset;
      const next = new URLSearchParams(query);
      if (value) next.set(filter, value);
      else next.delete(filter);
      if (categoryPage) next.delete("page");
      link.href = location.pathname + (next.size ? "?" + next : "");
      if ((query.get(filter) || "") === value) link.setAttribute("aria-current", "true");
    }
  }
  const listings = products.filter((item) => {
    const primaryCategory = item.category.trim().toLowerCase();
    const secondary = item.categoryMemberships?.[category];
    if (category && primaryCategory !== category && !secondary) return false;
    if (search && ![item.name, item.sku, item.category].some((value) => value?.toLowerCase().includes(search))) return false;
    if (!filters) return true;
    const subcategories = secondary ?? item.subcategories ?? [item.subcategory];
    if (subcategory && !subcategories.includes(subcategory)) return false;
    const amounts = item.weightPrices ? Object.values(item.weightPrices).map((amount) => Math.round(Number(amount) * 100)) : [cents(item)];
    if (hasConfiguredRanges) {
      if (!configuredRange) return true;
      const upper = configuredRange.dataset.upper;
      const upperCents = Number(upper) * 100;
      return amounts.some((amount) => amount >= lower * 100 && (!upper || amount < upperCents ||
        (configuredRange.hasAttribute("data-inclusive") && amount === upperCents)));
    }
    return !bracket || amounts.some((amount) => amount >= lower * 100 && (lower === 1600 ? amount <= 200000 : amount < (lower + 400) * 100));
  });
  const latestListings = grid.hasAttribute("data-mobile-shop") ? [...listings] : null;
  if (category === "wax") listings.sort((a, b) => a.name.localeCompare(b.name));
  let matches = grid.hasAttribute("data-featured") ? listings.slice(0, 6) : listings;
  const count = document.querySelector(".catalog-count");
  const phone = grid.hasAttribute("data-mobile-shop") && matchMedia("(max-width: 600px)");
  if (phone) {
    document.addEventListener("click", (event) => {
      for (const card of grid.querySelectorAll(".is-cart-open")) {
        if (!card.contains(event.target)) card.classList.remove("is-cart-open");
      }
    });
  }
  const newProducts = new Set((grid.dataset.flowerNew ?? "").split(" "));
  const rank = new Map((grid.dataset.flowerOrder ?? "").split(" ").map((id, index) => [id, index]));
  if (categoryPage) {
    const sort = document.querySelector("#flower-sort");
    sort.value = query.get("sort") ?? "";
    if (sort.selectedIndex < 0) sort.value = "";
    const alphabetical = (a, b) => a.name.localeCompare(b.name);
    listings.sort((a, b) => {
      if (sort.value === "price-asc") return cents(a) - cents(b) || alphabetical(a, b);
      if (sort.value === "price-desc") return cents(b) - cents(a) || alphabetical(a, b);
      if (sort.value === "name") return alphabetical(a, b);
      return (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || alphabetical(a, b);
    });
    const batchSize = 12;
    const requested = Number(query.get("page"));
    const initial = Number.isSafeInteger(requested) && requested > 1 ? requested * batchSize : batchSize;
    matches = listings.slice(0, initial);
    let visible = matches.length;
    const more = document.querySelector("[data-load-more]");
    function updateCount() {
      count.textContent = visible ? "Showing " + visible + " of " + listings.length + " results" : "Showing 0 results";
      more.hidden = visible >= listings.length;
    }
    updateCount();
    more.onclick = () => {
      const next = listings.slice(visible, visible + batchSize).map(renderCard);
      if (!next.length) return;
      grid.append(...next);
      visible += next.length;
      if (document.activeElement === more) next[0].querySelector("a")?.focus({ preventScroll: true });
      updateCount();
    };
    sort.onchange = () => {
      query.delete("page");
      if (sort.value) query.set("sort", sort.value);
      else query.delete("sort");
      location.assign(location.pathname + (query.size ? "?" + query : ""));
    };
    for (const button of document.querySelectorAll("[data-flower-columns]")) {
      button.onclick = () => {
        grid.style.setProperty("--flower-columns", button.dataset.flowerColumns);
        for (const peer of document.querySelectorAll("[data-flower-columns]")) {
          peer.setAttribute("aria-pressed", String(peer === button));
        }
      };
    }
  } else {
    count.textContent = matches.length + (matches.length === 1 ? " item listed" : " items listed");
  }
  const message = document.querySelector("#catalog-message");
  message.textContent = matches.length ? "" : "No products match this selection.";
  function configurePhoneShop() {
    const pageSize = 12;
    const more = document.querySelector("[data-shop-more]");
    const phoneCount = document.querySelector(".shop-phone-count");
    const sort = document.querySelector(".shop-phone-sort");
    const sortLabel = sort.querySelector("[data-sort-label]");
    const sortOptions = [...sort.querySelectorAll("[data-sort-value]")];
    let sortValue = "";
    const columns = [...document.querySelectorAll("[data-shop-columns]")];
    let ordered = [];
    let visible = 0;

    function updateCount() {
      phoneCount.textContent = visible ? `Showing ${visible} of ${ordered.length} results` : "Showing 0 results";
      more.hidden = visible >= ordered.length;
    }

    function renderPhone() {
      const alphabetical = (a, b) => a.name.localeCompare(b.name);
      ordered = [...(sortValue === "latest" ? latestListings : listings)];
      if (sortValue !== "latest") ordered.sort((a, b) => {
        if (sortValue === "price-asc") return cents(a) - cents(b) || alphabetical(a, b);
        if (sortValue === "price-desc") return cents(b) - cents(a) || alphabetical(a, b);
        return (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || alphabetical(a, b);
      });
      visible = Math.min(pageSize, ordered.length);
      grid.replaceChildren(...ordered.slice(0, visible).map(renderCard));
      updateCount();
    }

    const phoneFilters = document.querySelector("[data-shop-category-filters]");
    if (phoneFilters && filters) {
      for (const section of filters.querySelectorAll("details")) {
        phoneFilters.append(section.cloneNode(true));
      }
    }
    for (const trigger of document.querySelectorAll("[data-shop-open]")) {
      trigger.onclick = () => document.getElementById(trigger.dataset.shopOpen).showModal();
    }
    for (const link of document.querySelectorAll("[data-shop-category]")) {
      const params = new URLSearchParams(query);
      const value = link.dataset.shopCategory;
      params.delete("page");
      if (value) params.set("category", value);
      else params.delete("category");
      link.href = "/catalog" + (params.size ? "?" + params : "");
      if (value === (requestedCategory || "")) link.setAttribute("aria-current", "page");
    }
    updateCartCounts();
    for (const button of columns) {
      button.onclick = () => {
        grid.dataset.shopColumns = button.dataset.shopColumns;
        button.focus({ preventScroll: true });
        for (const peer of columns) peer.setAttribute("aria-pressed", String(peer === button));
      };
    }
    more.onclick = () => {
      const next = ordered.slice(visible, visible + pageSize).map(renderCard);
      grid.append(...next);
      visible += next.length;
      if (document.activeElement === more) next[0]?.querySelector("a")?.focus({ preventScroll: true });
      updateCount();
    };
    for (const option of sortOptions) {
      option.onclick = () => {
        sortValue = option.dataset.sortValue;
        sortLabel.textContent = option.textContent;
        for (const peer of sortOptions) peer.setAttribute("aria-pressed", String(peer === option));
        sort.open = false;
        sort.querySelector("summary").focus({ preventScroll: true });
        renderPhone();
        if (sortValue === "popularity" || sortValue === "rating") {
          phoneCount.textContent += sortValue === "popularity"
            ? ". Popularity data unavailable."
            : ". Rating data unavailable.";
        }
      };
    }
    document.addEventListener("click", (event) => {
      if (sort.open && !sort.contains(event.target)) sort.open = false;
    });
    sort.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sort.open) {
        sort.open = false;
        sort.querySelector("summary").focus();
      }
    });
    phone.addEventListener("change", () => {
      if (phone.matches) renderPhone();
      else {
        for (const dialog of document.querySelectorAll(".shop-phone-dialog[open]")) dialog.close();
        grid.replaceChildren(...matches.map(renderCard));
      }
    });
    if (phone.matches) renderPhone();
  }
  function updateCartCounts() {
    const total = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
    for (const badge of document.querySelectorAll("[data-mobile-cart-count], .store-cart-count")) {
      badge.textContent = total;
    }
  }

  function renderCard(product) {
    const card = buildProductCard(product, true, newProducts.has(product.id));
    const link = card.querySelector(".product-card-link");
    const actions = window.storeProductActions?.controls(product);
    if (actions) card.append(actions);
    card.append(renderCartAction(product, link.href));
    if (phone) {
      link.addEventListener("click", (event) => {
        if (!phone.matches || event.detail === 0 || event.defaultPrevented || event.metaKey || event.ctrlKey ||
            event.shiftKey || event.altKey || card.classList.contains("is-cart-open")) return;
        event.preventDefault();
        card.classList.add("is-cart-open");
      });
    }
    return card;
  }
  if (phone) configurePhoneShop();
  if (!phone?.matches) grid.replaceChildren(...matches.map(renderCard));
}

const shipping = [
  ["Standard · 5–7 days", 3500, 5, 7],
  ["Ground · 3–7 days", 5000, 3, 7],
  ["Priority · 2–3 days", 10000, 2, 3],
  ["Express · 1–2 days", 20000, 1, 2],
];

function renderCart(products, panel) {
  const root = panel.querySelector("[data-cart-items]");
  const available = new Map(products.map((product) => [product.id, product]));
  let subtotal = 0;
  let units = 0;
  const rows = [];
  const lines = cartLines(available);
  for (const { key: id, qty, product, weight, remaining, unitPrice } of lines) {
    const reserved = lines.filter((line) => line.product?.id === product?.id).reduce((sum, line) => sum + line.remaining, 0);
    const stock = remaining ? stockUnits(product) - reserved + remaining : 0;
    const name = [product?.name ?? "Unavailable product", weight].filter(Boolean).join(" · ");
    const row = make("article", "");
    row.className = "cart-line";
    if (product?.photo_url?.startsWith("https://")) {
      const image = make("img", "");
      image.src = product.photo_url;
      image.alt = "";
      row.append(image);
    }
    const detail = make("div", "");
    detail.append(make("strong", name), make("p", remaining ? price(unitPrice) + " each" : "Unavailable"));
    units += remaining;
    if (remaining) subtotal += remaining * unitPrice;
    if (remaining && remaining < qty) detail.append(make("small", "Only " + remaining + " available"));
    const controls = make("div", "");
    controls.className = "cart-controls";
    function control(label, accessible, newQty, disabled = false) {
      const button = make("button", label);
      button.type = "button";
      button.disabled = disabled;
      button.setAttribute("aria-label", accessible + " " + name);
      button.onclick = () => {
        if (newQty) cart.set(id, newQty);
        else cart.delete(id);
        try {
          saveCart();
          renderCart(products, panel);
        } catch {
          cart.set(id, qty);
          panel.querySelector("[data-cart-message]").textContent = "Your browser could not update the cart.";
        }
      };
      return button;
    }
    controls.append(control("−", "Decrease quantity for", remaining - 1, remaining <= 1),
      make("output", String(remaining)), control("+", "Increase quantity for", remaining + 1, remaining >= stock),
      control("Remove", "Remove", 0));
    detail.append(controls);
    row.append(detail);
    rows.push(row);
  }
  root.replaceChildren(...rows);
  const selected = Number(panel.querySelector("[data-shipping]").value);
  const fee = units > 0 ? shipping[selected][1] : 0;
  panel.querySelector("[data-subtotal]").textContent = price(subtotal);
  panel.querySelector("[data-total]").textContent = price(subtotal + fee);
  panel.querySelector("[data-cart-empty]").hidden = rows.length > 0;
  panel.querySelector("[data-checkout]").hidden = units === 0;
  panel.dataset.total = subtotal + fee;
  const demoAmount = walletDemo && panel.querySelector("[data-wallet-amount]");
  if (demoAmount) demoAmount.textContent = price(subtotal + fee);
}

const walletDemo = location.hostname === "wallet-checkout-preview.skunklaofficial.pages.dev";
const testWallets = [
  {
    "name": "BTC",
    "network": "Bitcoin Testnet",
    "address": "mkZn4mKj1fKStAsvGdLaYbLbnWqQT3uJno"
  },
  {
    "name": "ETH",
    "network": "Ethereum Sepolia",
    "address": "0x3edb639757a3915d5138505368dce773ce7c359c"
  },
  {
    "name": "USDT",
    "network": "Tron Nile (TRC-20 demo)",
    "label": "Tron (TRC-20)",
    "address": "TPoiiPeC7vomCMnFaWYqo8FBUHvp4k9Nbt"
  },
  {
    "name": "USDT",
    "network": "Ethereum Sepolia (ERC-20 demo)",
    "label": "Ethereum (ERC-20)",
    "address": "0x3edb639757a3915d5138505368dce773ce7c359c"
  },
  {
    "name": "USDT",
    "network": "Polygon Amoy (demo)",
    "label": "Polygon PoS",
    "address": "0x3edb639757a3915d5138505368dce773ce7c359c"
  },
  {
    "name": "USDT",
    "network": "Solana Devnet (demo)",
    "label": "Solana",
    "address": "HqyUY6b45QcECqMdZZA3G58XCSbLMW3TiCiStncpbxsz"
  }
];

function showWallets(target, order) {
  const title = make("h3", walletDemo ? "Test wallet options" : "Pay with crypto");
  const amount = make("strong", price(order.total));
  amount.dataset.walletAmount = "";
  const total = make("p", "Amount due (USD) ");
  total.append(amount);
  const view = make("div", "");
  target.replaceChildren(title, total, make("p", walletDemo
    ? "Staging demo. These test addresses are for checking the layout and QR codes. Do not send funds."
    : "Confirm the network before sending. The QR code contains the receiving address. Use your wallet’s conversion for the USD amount due."), view);

  const coins = new Map([
    ["BTC", "Bitcoin (BTC)"],
    ["ETH", "Ethereum (ETH)"],
    ["USDT", "Tether USD (USDT)"]
  ]);
  function button(label, action, primary = false) {
    const control = make("button", label);
    control.type = "button";
    if (primary) control.className = "checkout-wallet-primary";
    control.onclick = action;
    return control;
  }
  function display(content, focus, moveFocus = true) {
    view.replaceChildren(content);
    if (moveFocus) focus.focus();
  }
  function choices() {
    const controls = make("div", "");
    controls.className = "checkout-wallet-choices";
    return controls;
  }
  function chooseCoin(focusCoin) {
    const controls = choices();
    let focus;
    for (const [coin, label] of coins) {
      const wallets = order.wallets.filter((wallet) => wallet.name.trim().toUpperCase() === coin);
      if (!wallets.length) continue;
      const control = button(label, () => {
        if (coin === "USDT" || wallets.length > 1) chooseNetwork(coin, wallets);
        else showDetails(coin, wallets[0], () => chooseCoin(coin), "Change payment method");
      }, coin === "USDT");
      controls.append(control);
      if (coin === focusCoin) focus = control;
    }
    if (!controls.children.length) controls.append(make("p", "No wallet is available right now. Contact SKUNKLA with your order reference."));
    display(controls, focus, Boolean(focus));
  }
  function chooseNetwork(coin, wallets, previousWallet) {
    const panel = make("div", "");
    panel.className = "checkout-wallet-network";
    const heading = make("h4", "Choose your " + coin + " network");
    heading.tabIndex = -1;
    const controls = choices();
    let focus = heading;
    for (const wallet of wallets) {
      const control = button(wallet.label ?? wallet.network, () => {
        showDetails(coin, wallet, () => chooseNetwork(coin, wallets, wallet), "Change network");
      });
      controls.append(control);
      if (wallet === previousWallet) focus = control;
    }
    panel.append(heading, controls, button("Back to payment methods", () => chooseCoin(coin)));
    display(panel, focus);
  }
  function showDetails(coin, wallet, goBack, backLabel) {
    const info = make("div", "");
    info.className = "checkout-wallet-info";
    const network = make("h4", coins.get(coin) + " · " + wallet.network);
    network.tabIndex = -1;
    const address = make("code", wallet.address);
    const image = make("img", "");
    image.width = 184;
    image.height = 184;
    image.alt = coin + " receiving address QR code on " + wallet.network;
    const status = make("p", "");
    status.setAttribute("role", "status");
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(wallet.address);
      qr.make();
      image.src = qr.createDataURL(4, 16);
    } catch {
      image.hidden = true;
      status.textContent = "QR code unavailable. Copy the address instead.";
    }
    const copy = button("Copy address", async () => {
      try {
        await navigator.clipboard.writeText(wallet.address);
        status.textContent = "Address copied.";
      } catch {
        status.textContent = "Select the displayed address to copy it.";
      }
    });
    info.append(network, address, image, copy, status, button(backLabel, goBack));
    display(info, network);
  }
  chooseCoin();
}

function setupCart(products, panel) {
  const checkout = Boolean(document.querySelector("[data-checkout-page]"));
  if (checkout && walletDemo && !cart.size) {
    const sample = products.find((product) => product.sku === "STAGE-0-0");
    if (sample && stockUnits(sample) > 0) cart.set(sample.id, 1);
  }
  const summary = `
    <h2>Order summary</h2>
    <p data-cart-message role="status"></p>
    <p data-cart-empty hidden>Your cart is empty.</p>
    <div class="cart-lines" data-cart-items></div>
    <label for="cart-shipping">Shipping</label>
    <select id="cart-shipping" data-shipping></select>
    ${checkout ? `<label for="cart-note">Order note (optional)</label><textarea id="cart-note" maxlength="500" rows="2"></textarea>` : ""}
    <dl><div><dt>Subtotal</dt><dd data-subtotal></dd></div>
    <div><dt>Total (USD)</dt><dd data-total></dd></div></dl>`;
  function field(label, name, autocomplete, limit, type = "text", required = true) {
    return `<label>${label}<input name="${name}" type="${type}" autocomplete="${autocomplete}" maxlength="${limit}" ${required ? "required" : ""}></label>`;
  }
  panel.innerHTML = checkout ? `
    <form class="checkout-grid" data-order-form>
      <section class="checkout-card">
        <h2>Billing details</h2>
        <p>Use the address where you want your order delivered. Required fields are marked with *.</p>
        <div class="checkout-pair">${field("First name *","firstName","given-name",80)}
        ${field("Last name *","lastName","family-name",80)}</div>
        <label>Country / Region *<select name="country" autocomplete="country-name" required><option>United States</option></select></label>
        ${field("Street address *","street","address-line1",140)}
        ${field("Apartment, suite or unit (optional)","unit","address-line2",100,"text",false)}
        ${field("Town / City *","city","address-level2",80)}
        <div class="checkout-pair">${field("State *","state","address-level1",50)}
        ${field("ZIP code *","zip","postal-code",10)}</div>
        <div class="checkout-pair">${field("Phone (optional)","phone","tel",40,"tel",false)}
        ${field("Email address *","email","email",254,"email")}</div>
      </section>
      <section class="checkout-card cart-summary">
        ${summary}
        <div data-checkout>
          <h2>Payment information</h2>
          <p><strong>Cryptocurrency</strong></p>
          <p>Place your order to see the available wallets and QR codes.</p>
          <button type="submit" class="cart-link">Place order</button>
        </div>
        <p data-order-result role="status"></p><div data-wallets></div>
      </section>
    </form>` : `
    <div class="cart-summary">${summary}
      <a data-checkout class="cart-link" href="/checkout">Checkout</a>
    </div>`;
  const select = panel.querySelector("[data-shipping]");
  shipping.forEach(([label, fee], index) => select.add(new Option(label + " · " + price(fee), index)));
  const selected = new URLSearchParams(location.search).get("shipping");
  if (selected !== null && shipping[Number(selected)]) select.value = String(Number(selected));
  const refresh = () => {
    renderCart(products, panel);
    if (!checkout) panel.querySelector("[data-checkout]").href = "/checkout?shipping=" + select.value;
  };
  select.onchange = refresh;
  refresh();
  if (!checkout) return;
  const form = panel.querySelector("[data-order-form]");
  const result = panel.querySelector("[data-order-result]");
  if (walletDemo) {
    form.onsubmit = (event) => event.preventDefault();
    panel.querySelector("[data-checkout]").replaceChildren(make("p", "Staging preview. Order submission is disabled."));
    showWallets(panel.querySelector("[data-wallets]"), { total: Number(panel.dataset.total), wallets: testWallets });
    return;
  }
  let orderId;
  form.onsubmit = async (event) => {
    event.preventDefault();
    orderId ??= crypto.randomUUID();
    const submit = form.querySelector('button[type="submit"]');
    const data = Object.fromEntries(new FormData(form));
    const { firstName, lastName, country, street, unit, city, state, zip, phone, email } = data;
    const address = [street, unit, city, state + " " + zip, country].map((line) => line.trim()).filter(Boolean).join(", ");
    const available = new Map(products.map((product) => [product.id, product]));
    const items = cartLines(available).filter(({ remaining }) => remaining > 0)
      .map(({ id, weight, remaining }) => ({ id, weight, qty: remaining }));
    submit.disabled = true;
    result.textContent = "Submitting…";
    try {
      const response = await fetch("/api/order-requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, address, firstName, lastName, phone, id: orderId, items, shippingIndex: Number(select.value),
          note: panel.querySelector("#cart-note").value, expectedTotal: Number(panel.dataset.total) }),
      });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error ?? "Could not submit your order.");
      orderId = undefined;
      cart.clear();
      try { saveCart(); } catch {}
      form.reset();
      form.querySelector(".checkout-card").hidden = true;
      renderCart(products, panel);
      result.textContent = "Order " + order.id + " placed · Pending payment.";
      showWallets(panel.querySelector("[data-wallets]"), order);
    } catch (error) {
      result.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  };
  renderCart(products, panel);
}

let drawer;
function openCart(products, message = "") {
  if (!drawer) {
    drawer = document.createElement("dialog");
    drawer.className = "cart-drawer";
    drawer.setAttribute("aria-labelledby", "cart-drawer-title");
    drawer.innerHTML = '<header><h2 id="cart-drawer-title">Shopping cart</h2><form method="dialog"><button type="submit" aria-label="Close cart">Close</button></form></header><div data-cart-panel></div><a class="cart-link" href="/cart-preview">View full cart</a>';
    document.body.append(drawer);
    setupCart(products, drawer.querySelector("[data-cart-panel]"));
  }
  const panel = drawer.querySelector("[data-cart-panel]");
  panel.querySelector("[data-cart-message]").textContent = message;
  renderCart(products, panel);
  if (!drawer.open) drawer.showModal();
}

async function playableVideo(source) {
  if (!/^https:\/\/skunkla\.com\/wp-content\/uploads\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.mov$/i.test(source ?? "")) return source;
  try {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
    const key = [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const path = "/assets/products/converted/" + key + ".mp4";
    const response = await fetch(path, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(2000) });
    if (response.ok && response.headers.get("Content-Type")?.startsWith("video/mp4")) return new URL(path, location.origin).href;
  } catch {
    // Keep the original link available if the converted file is still deploying.
  }
  return source;
}

async function showProduct(products, root) {
  const id = new URLSearchParams(location.search).get("id");
  const product = products.find((item) => item.id === id);
  const message = document.querySelector("#catalog-message");
  if (!product) {
    message.textContent = "This product is unavailable.";
    return;
  }
  document.title = product.name + " | SKUNKLA";
  message.textContent = "";
  const media = root.querySelector("[data-product-media]");
  const photos = [...new Set([product.photo_url, product.photo_url_2, product.photo_url_3, product.photo_url_4, ...(product.extraPhotos ?? [])]
    .filter((url) => typeof url === "string" && url.startsWith("https://")))];
  const slides = photos.map((url, index) => {
    const image = make("img", "");
    image.src = url;
    image.alt = product.name + " photo " + (index + 1);
    image.loading = index === 0 ? "eager" : "lazy";
    return { element: image, label: "Photo " + (index + 1) };
  });
  const videoSource = await playableVideo(product.video_url);
  if (videoSource?.startsWith("https://")) {
    if (/\.(mp4|webm)(?:[?#]|$)/i.test(videoSource)) {
      const video = make("video", "");
      video.src = videoSource;
      video.controls = true;
      video.playsInline = true;
      video.preload = "none";
      if (photos.length) video.poster = photos[0];
      video.setAttribute("aria-label", product.name + " video");
      slides.push({ element: video, label: "Video" });
    }
  }
  if (slides.length) {
    const gallery = make("div", "");
    gallery.className = "product-gallery";
    const stage = make("div", "");
    stage.className = "product-gallery-stage";
    stage.append(...slides.map(({ element }) => element));
    gallery.append(stage);
    if (slides.length > 1) {
      gallery.classList.add("has-thumbnails");
      const thumbnails = make("div", "");
      thumbnails.className = "product-thumbnails";
      const counter = make("output", "");
      counter.className = "product-gallery-counter";
      counter.setAttribute("aria-live", "polite");
      let active = 0;
      function show(index) {
        active = (index + slides.length) % slides.length;
        slides.forEach(({ element }, position) => {
          element.hidden = position !== active;
          if (element.hidden && element.tagName === "VIDEO") element.pause();
          thumbnails.children[position].setAttribute("aria-pressed", String(position === active));
        });
        counter.textContent = (active + 1) + " / " + slides.length;
      }
      slides.forEach(({ element, label }, index) => {
        const button = make("button", "");
        button.type = "button";
        button.setAttribute("aria-label", "Show " + label.toLowerCase());
        const preview = element.tagName === "VIDEO" ? element.poster : element.src;
        if (preview) {
          const thumb = make("img", "");
          thumb.src = preview;
          thumb.alt = "";
          thumb.loading = "lazy";
          button.append(thumb);
        }
        if (element.tagName === "VIDEO") button.append(make("span", "▶"));
        button.onclick = () => show(index);
        thumbnails.append(button);
      });
      gallery.prepend(thumbnails);
      for (const [step, label, symbol] of [[-1, "Previous media", "‹"], [1, "Next media", "›"]]) {
        const arrow = make("button", symbol);
        arrow.type = "button";
        arrow.className = "product-gallery-arrow " + (step < 0 ? "previous" : "next");
        arrow.setAttribute("aria-label", label);
        arrow.onclick = () => show(active + step);
        stage.append(arrow);
      }
      stage.append(counter);
      gallery.addEventListener("keydown", (event) => {
        if (event.target.tagName === "VIDEO" || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        show(active + (event.key === "ArrowLeft" ? -1 : 1));
      });
      let touchStart;
      stage.addEventListener("touchstart", (event) => {
        const touch = event.touches[0];
        touchStart = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }, { passive: true });
      stage.addEventListener("touchcancel", () => { touchStart = null; });
      stage.addEventListener("touchend", (event) => {
        if (!touchStart) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - touchStart.x;
        const dy = touch.clientY - touchStart.y;
        touchStart = null;
        if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3) show(active + (dx < 0 ? 1 : -1));
      }, { passive: true });
      show(0);
    }
    media.append(gallery);
  }
  root.querySelector("h1").textContent = product.displayName || [product.name, product.sku].filter(Boolean).join(" – ");
  const priceLabel = root.querySelector("[data-price]");
  priceLabel.textContent = productPrice(product);
  if (Number(product.originalPrice) > Number(product.price)) {
    priceLabel.prepend(make("del", currency.format(Number(product.originalPrice))), " ");
  }
  priceLabel.classList.toggle("is-sale", Number(product.originalPrice) > Number(product.price));
  if (product.cashPrice) {
    const cash = make("p", "");
    cash.className = "product-cash-price";
    const label = make("span", "Cash price: ");
    cash.append(label, make("strong", String(product.cashPrice).replace(/^cash price:\s*/i, "")));
    priceLabel.after(cash);
  }
  root.querySelector("[data-category-name]").textContent = [product.category, product.subcategory?.replaceAll("-", " ")].filter(Boolean).join(" / ");
  if (product.description_html || product.description) {
    const description = root.querySelector("[data-description]");
    if (product.description_html) {
      const doc = new DOMParser().parseFromString(product.description_html, "text/html");
      const tags = new Set(["p", "br", "ul", "ol", "li", "b", "strong", "em", "i", "div", "span", "h2", "h3", "h4", "dl", "dt", "dd", "table", "caption", "thead", "tbody", "tr", "th", "td"]);
      function appendText(parent, node) {
        if (node.nodeType === Node.TEXT_NODE) parent.append(node.textContent);
        if (node.nodeType !== Node.ELEMENT_NODE || /^(SCRIPT|STYLE|IFRAME|TEMPLATE)$/.test(node.tagName)) return;
        const tag = node.localName;
        const child = tags.has(tag) ? document.createElement(tag) : parent;
        if (child !== parent) parent.append(child);
        node.childNodes.forEach(item => appendText(child, item));
      }
      doc.body.childNodes.forEach(item => appendText(description, item));
    } else {
      description.textContent = product.description;
    }
    root.querySelector("[data-product-description]").hidden = false;
  }
  const related = root.querySelector("[data-related]");
  const sameCategory = new Map();
  for (const item of products) {
    if (item.id !== id && item.category === product.category) sameCategory.set(item.id, item);
  }
  const matches = [...sameCategory.values()].sort((a, b) =>
    Number(b.subcategory === product.subcategory) - Number(a.subcategory === product.subcategory)
  ).slice(0, 5);
  window.storeProductActions?.mount(products, root);
  related.querySelector(".product-related-grid").append(...matches.map(item => {
    const card = buildProductCard(item, true);
    const actions = window.storeProductActions?.controls(item);
    if (actions) card.append(actions);
    card.append(renderCartAction(item, card.querySelector(".product-card-link").href));
    return card;
  }));
  related.hidden = !matches.length;

  const shippingSelect = root.querySelector("#product-shipping");
  shipping.forEach(([label], index) => shippingSelect.add(new Option(label, index)));
  const selected = new URLSearchParams(location.search).get("shipping");
  if (selected !== null && shipping[Number(selected)]) shippingSelect.value = String(Number(selected));
  const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
  const today = new Date();
  function deliveryDate(days) {
    const date = new Date(today);
    date.setDate(date.getDate() + days);
    return dateFormat.format(date);
  }
  function updateDelivery() {
    const method = shipping[Number(shippingSelect.value)];
    root.querySelector("[data-delivery]").textContent = method
      ? deliveryDate(method[2]) + " – " + deliveryDate(method[3])
      : "Choose a shipping method at checkout for an estimate.";
  }
  shippingSelect.onchange = updateDelivery;
  updateDelivery();

  const form = root.querySelector("form");
  const quantity = form.elements.quantity;
  let weightSelect;
  if (product.weightPrices) {
    const label = make("label", "Weight");
    weightSelect = document.createElement("select");
    weightSelect.required = true;
    weightSelect.add(new Option("Choose a weight", ""));
    for (const weight of ["2 Gram", "3.5g", "Half Ounce", "Ounce", "Quarter Pound", "Half Pound", "Pound", "100g", "kg"]) {
      const amount = product.weightPrices[weight];
      if (amount !== undefined) weightSelect.add(new Option(weight + " · " + currency.format(Number(amount)), weight));
    }
    weightSelect.onchange = () => {
      priceLabel.textContent = weightSelect.value ? currency.format(Number(product.weightPrices[weightSelect.value])) : productPrice(product);
    };
    label.append(weightSelect);
    form.prepend(label);
  }
  const stock = stockUnits(product);
  function availableQuantity() {
    const reserved = cartLines(new Map([[id, product]])).reduce((sum, line) => sum + line.remaining, 0);
    return Math.max(0, stock - reserved);
  }
  function updateQuantityLimit() {
    quantity.max = String(Math.max(1, availableQuantity()));
  }
  updateQuantityLimit();
  for (const button of form.querySelectorAll("[data-quantity-step]")) {
    button.onclick = () => {
      updateQuantityLimit();
      const next = (Number(quantity.value) || 1) + Number(button.dataset.quantityStep);
      quantity.value = String(Math.max(1, Math.min(Number(quantity.max), next)));
    };
  }
  if (stock < 1) {
    form.hidden = true;
    message.textContent = "Out of stock";
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    const count = Number(quantity.value);
    const weight = weightSelect?.value;
    if (weightSelect && !weight) return;
    const key = weight ? id + "|" + weight : id;
    const previous = cart.get(key) ?? 0;
    const reserved = cartLines(new Map([[id, product]])).reduce((sum, line) => sum + line.remaining, 0);
    if (!Number.isSafeInteger(count) || count < 1 || reserved + count > stock) {
      message.textContent = "Choose a quantity within available stock, including items already in your cart.";
      return;
    }
    cart.set(key, previous + count);
    try {
      saveCart();
    } catch {
      if (previous) cart.set(key, previous);
      else cart.delete(key);
      message.textContent = "Your browser could not save the cart.";
      return;
    }
    updateQuantityLimit();
    if (event.submitter?.value === "checkout") location.assign("/checkout?shipping=" + shippingSelect.value);
    else openCart(products, product.name + " added to your cart.");
  };
  root.hidden = false;
}

(async () => {
  try {
    const response = await fetch("/api/catalog-products", { cache: "no-store" });
    if (!response.ok) throw new Error("Catalog unavailable");
    const products = await response.json();
    const grid = document.querySelector("[data-category]");
    const productPage = document.querySelector("[data-product-page]");
    if (productPage) await showProduct(products, productPage);
    else if (grid) {
      showCatalog(products, grid);
      grid.closest("section")?.querySelector("[data-open-cart], .catalog-toolbar a")?.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openCart(products);
      });
    } else {
      setupCart(products, document.querySelector("#items"));
      document.querySelector("#catalog-message").textContent = "";
    }
  } catch {
    document.querySelector("#catalog-message").textContent = "Products could not be loaded. Refresh to try again.";
  }
})();
