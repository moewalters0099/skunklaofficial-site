const site = "https://skunklaofficial.com";
const productId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const eligibleProducts = `kind = 'products'
  AND json_extract(details, '$.status') = 'active'
  AND lower(trim(coalesce(json_extract(details, '$.sku'), ''))) NOT LIKE 'stage-%'`;

function productUrl(id) {
  return site + "/product?id=" + encodeURIComponent(id);
}

async function productSitemap(request, response, env) {
  const headers = {
    "Content-Type": "application/xml; charset=UTF-8",
    "Cache-Control": "no-store"
  };
  if (request.method === "HEAD") return new Response(null, { headers });
  const { results } = await env.DB.prepare(
    `SELECT id FROM admin_records WHERE ${eligibleProducts} ORDER BY id`
  ).all();
  const urls = new Set(results.map(({ id }) => id).filter(id => productId.test(id)).map(productUrl));
  const entries = [...urls].map(url => `  <url><loc>${url}</loc></url>`).join("\n");
  const base = await response.text();
  return new Response(base.replace("</urlset>", entries + "\n</urlset>"), { headers });
}

async function productCanonical(url, env) {
  const id = url.searchParams.get("id");
  if (!id || !productId.test(id)) return null;
  const row = await env.DB.prepare(
    `SELECT id FROM admin_records WHERE id = ? AND ${eligibleProducts}`
  ).bind(id).first();
  return row ? productUrl(row.id) : null;
}

const assets = '<link rel="stylesheet" href="/assets/home-support.css?v=4"><script defer src="/assets/support-chat.js?v=4"></script>';

const launcher = `<aside class="home-support" data-home-support data-floating-support aria-label="SKUNKLA support" hidden>
  <div class="home-support-panel home-support-feedback" hidden>
    <p data-support-chat-status role="status"></p>
    <a data-support-chat-fallback hidden href="https://tawk.to/chat/6b1c1149ed2a8c43ef16eaac/1k9iq72am" target="_blank" rel="noopener">Open tawk.to chat in a new tab</a>
  </div>
  <button type="button" class="home-support-launcher" aria-label="Open support chat" data-open-support-chat>
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.3 0-2.5-.3-3.6-.8L4 20l.8-4.1A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M8.5 12h7"/></svg>
  </button>
</aside>`;

const contactBar = `<div class="public-channel-bar">
  <span>Pay securely via Crypto Currencies only</span><strong>New products added every week at SKUNKLA Official</strong>
  <nav aria-label="Contact channels"><a href="https://signal.me/#eu/8XXzdWJToxN0ODM6aFbdc1L-tiFlsJLUzh_gIi105iJSDX9oMRRLI7dYgXH86Oyo"><img src="https://skunkla.com/wp-content/uploads/2026/06/SIGNAL-ICON.png" alt="" width="28" height="28"> Signal</a><a href="https://t.me/skunksupportla"><img src="https://skunkla.com/wp-content/uploads/2026/06/TELEGRAM-ICON.png" alt="" width="28" height="28"> Telegram</a><a href="https://tatohome.org/Skunktouchdowns"><img src="/assets/contact/tato-talk.png" alt="" width="28" height="28" style="filter:grayscale(1) brightness(.72) contrast(4) invert(1)"> Tato Talk</a></nav>
</div>`;
const channelStyles = `<style>
.public-channel-bar { display:grid; grid-template-columns:1fr auto 1fr; gap:14px; align-items:center; min-height:72px; background:#000; color:#fff; padding:12px clamp(16px,4vw,52px); font:500 14px/1.2 GeneralSans,Arial,sans-serif; }
.public-channel-bar strong { letter-spacing:.4px; }
.public-channel-bar nav { display:flex; justify-content:flex-end; gap:26px; align-items:center; }
.public-channel-bar nav a { display:inline-flex; align-items:center; gap:8px; font-weight:600; white-space:nowrap; text-decoration:none; color:inherit; }
.public-channel-bar nav img { display:block; width:auto; height:28px; filter:invert(1); }
@media (max-width:991px) {
  .public-channel-bar nav { gap:14px; }
}
@media (max-width:800px) {
  .public-channel-bar { grid-template-columns:1fr 1fr; gap:8px; padding:10px 12px; font-size:12px; }
  .public-channel-bar nav { grid-column:1/-1; justify-content:center; gap:24px; flex-wrap:wrap; border-top:1px solid #ffffff40; padding-top:8px; }
}
@media (max-width:600px) {
  .public-channel-bar > :is(span,strong) { display:none; }
  .public-channel-bar { grid-template-columns:minmax(0,1fr); padding:12px 10px; }
  .public-channel-bar nav { gap:clamp(8px,3.5vw,15px); border:0; padding:0; font-size:clamp(11px,3.6vw,14px); }
  .public-channel-bar nav a { gap:clamp(4px,2vw,8px); }
  .public-channel-bar nav img { height:clamp(22px,7.2vw,28px); }
}


.public-channel-bar { box-sizing:border-box; width:100%; }
</style>`;

const gateStyle = `<style>
html.age-locked, html.age-locked body {overflow:hidden!important; overscroll-behavior:none}
.age-locked [data-home-support] {visibility:hidden!important}
#age-check {position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(90vw,440px);max-width:none;max-height:92vh;max-height:92dvh;overflow:auto;overscroll-behavior:contain;padding:34px 22px;border:0;border-radius:12px;background:#000;color:white;text-align:center;box-shadow:0 12px 35px #0006;font:500 17px/1.5 GeneralSans,Arial,sans-serif}
#age-check::backdrop {background:rgba(15,15,15,.94)}
#age-check svg {display:block;width:80%;height:auto;margin:-10px auto 18px}
#age-check p {outline:0;margin:0;font:inherit;color:inherit}
#age-check button {display:block;box-sizing:border-box;width:100%;border:0;border-radius:8px;min-height:46px;padding:10px;margin:28px 0 0;background:#f8ce0e;color:black;font:600 17px/1.3 GeneralSans,Arial,sans-serif;cursor:pointer}
#age-check button+button {background:#999;color:white;margin-top:16px}
#age-check button:focus-visible {outline:2px solid white;outline-offset:4px}
</style>`;

const gate = `<dialog id="age-check" aria-labelledby="age-question" closedby="none">
  <svg role="img" aria-label="SKUNKLA" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3213.1 944.38"><g fill="#fff"><path d="m2192.69 181.87 99.68-1c37.64-.38 6.29 125.9 25.02 164.45l119.92-134.17c19.14-21.42 44.34-30.75 73.49-30.67l115.93.35-170.34 186.76c-6.15 6.75-5.61 22.82-.23 29.73l111.91 143.72c17.16 22.03 47.49 23.69 69.02 11.48 23.65-13.41 31.5-35.21 17.89-63.2l62.94 12.46c-12.58-34.11-4.77-62.32 10.24-88.32 3.68-6.37 3.62-24.69 6.87-31.61 29.32-62.37 28.78-104.48 70.07-141.24 39.21-34.92 77.36-66.55 118.86-99.27l5.47 71.35c2.45 31.94 11.64 58.26 33.9 85.96 7.5-9.44 11.98-17.71 15.68-27.11 46.44 120.17 123.86 194.95 54.61 341.11l25.55 10.26-71.2 63.62c-193.91 173.27-431.54 72.17-568.93-109.88l-69.44-92.01c-27.28 14.75-39.76 41.67-39.43 73.19l.56 52.38c.14 13.34-15.01 25.71-27.7 25.29l-92.08-3.02c-14.56-.48-27.95-12.25-27.96-29.53l-.21-391.08c0-15.18 14.17-29.84 29.92-30"/><path d="m2084.15 609.59c0 8.67-2.48 18.73-6.45 20.24-3.98 1.51-14.28 3.32-19.1 3.42-140.87 2.91-178.03-114.24-271.17-201.73-5.24 65.07-3.07 119.47-3.16 181.75-.01 8.08-10.42 19.96-18.71 19.99l-110.7.29c-7.33.02-17.52-8.05-17.52-16.65l-.06-414.45c0-8.99 10.07-21.25 17.48-21.46l51.05-1.41c33.62-.93 61.08 12.44 82.36 36.92l147.36 169.52c13.16-35.55-14.29-221.08 21.9-204.78l106.3-.24c8.21-.02 20.38 7.06 20.38 17.87l.05 410.71Z"/><path d="m1102.3 632.03c-57.9 2.86-110.97 1.24-170.3-.55L817.66 484.35c-67.13 47.34-21.33 90.76-40.11 142.2-25.45 7.81-51.08 6.82-77.72 6.84l-46.19.03c-14.52.01-23.02-11.06-22.93-25.42l1.25-200.54-1.23-195.91c-.1-16.1 12.02-30.82 27.47-30.65l110.32 1.2c26.21.29-.18 135.82 15.46 160.76l130.76-140.38c11.28-12.11 28.3-22.13 45.2-21.9l133.33 1.77-158.87 176.21c-12.96 14.37-12.28 33.49-1.24 48.2l169.14 225.27Z"/><path d="m1415.48 182.77 126.59-1.91c9.31-.14 21.3 11.32 21.14 21.71l-3.91 250.22c-1.53 98.04-67.2 173.67-164.85 186.22-54.61 7.02-107.6 6.23-158.34-15.38-68.58-29.21-112.68-90.66-113.45-166.42l-2.58-255.04c-.09-8.76 10.65-20.81 18.27-20.83l111.28-.23c10.63-.02 21.56 9.35 21.59 21.53l.5 227.76c.05 22.66 6.63 48.72 17.94 67.43 11.84 19.59 36.53 26.12 57.02 25.46 49.48-1.6 66.99-41.56 67.27-88.2l1.54-252.33Z"/><path d="m574.87 453.28c31.01 91.64-45.95 168.4-137.96 183.89-89.52 15.08-181.77.73-262.89-39l39.08-89.61c16.68-38.25 59.58 34.29 194.55 19.39 12.54-1.38 22.45-11.6 23.51-23.06.96-10.33-7.72-22.34-19.48-25.34-49.61-12.66-96.41-24.07-144.2-39.06-40.14-12.59-69.95-44.51-80.4-76.57-26.63-81.75 24.54-150.78 107.33-177.19 83.83-26.74 181.99-16.09 258.03 19.45 3.68 1.72 4.38 13.91 2.62 18.26l-29.98 74.58c-2.83 7.04-13.58 13.11-20.87 11.6-49.81-10.32-93.17-18.79-142.8-25.7-9.86-1.37-25.83 12.78-27.98 21.27-15.98 63.06 200.72 26.8 241.42 147.08"/></g><path fill="#000" d="m2831 659.79 7.59-21.85c43.2-8.76 84.34-25.97 112.72-60.85 10.61-13.04 25.91-33.33 22.98-50.73-20.56-122.44-40.42-123.85-102.1-231.59-28.61 36.74-26 81.92-21.3 123.04-12.54 2.56-22.01 12.19-19.84 25.29 1.21 7.26 4.61 25.31 1.03 31.71-14.98 26.83-41.39 57.98-61.54 79.75-21.51 23.24-39.51 11.71-64.41 12.86-38.81 1.8-60.08 60.53-42.44 92.09 69.15-47.31 87.09 12.53 167.3.27"/></svg>
  <p id="age-question" role="status" tabindex="-1" autofocus>Please confirm you are 21 years of age or older.</p>
  <div><button type="button">YES</button><button type="button">NO</button></div>
</dialog>
<script>
(() => {
  const dialog = document.getElementById('age-check');
  const key = 'skunkla-age-21';
  const page = document.documentElement;
  const [yes, no] = dialog.querySelectorAll('button');
  let choice;
  function sync() {
    try { choice = sessionStorage.getItem(key) || choice; } catch {}
    if (choice === 'yes') {
      page.classList.remove('age-locked');
      if (dialog.open) dialog.close();
      return;
    }
    page.classList.add('age-locked');
    if (!dialog.open) dialog.showModal();
    if (choice === 'no') {
      const message = dialog.querySelector('p');
      message.textContent = 'You must be 21 years of age or older to enter this site.';
      dialog.querySelector('div').hidden = true;
      message.focus();
    }
  }
  function respond(value) {
    choice = value;
    try { sessionStorage.setItem(key, choice); } catch {}
    sync();
  }
  dialog.addEventListener('cancel', e => e.preventDefault());
  yes.onclick = () => respond('yes');
  no.onclick = () => respond('no');
  sync();
  window.addEventListener('pageshow', sync);
})();
</script>`;

const excluded = new Set(["admin", "api", "assets", "cms"]);
const home = new Set(["/", "/index", "/index.html"]);

export async function onRequest({ request, next, env }) {
  const response = await next();
  const url = new URL(request.url);
  const { pathname } = url;
  if (response.ok && pathname === "/sitemap.xml" &&
      (request.method === "GET" || request.method === "HEAD")) {
    return productSitemap(request, response, env);
  }
  const group = pathname.slice(1).split(/[/.]/, 1)[0].toLowerCase();
  if (request.method !== "GET" || !response.ok || excluded.has(group) ||
      !response.headers.get("Content-Type")?.toLowerCase().includes("text/html")) {
    return response;
  }

  const productPage = pathname === "/product" || pathname === "/product.html";
  const canonical = productPage ? await productCanonical(url, env) : null;
  let hasBanner = false;
  const insertBanner = {
    element(el) {
      if (!hasBanner) el.before(contactBar, { html: true });
      hasBanner = true;
    }
  };
  const html = new HTMLRewriter()
    .on("head", { element(head) { head.append(gateStyle, { html: true }); } })
    .on("body", { element(body) { body.prepend(gate, { html: true }); } });
  if (home.has(pathname)) return html.transform(response);
  return html
    .on(".store-announcement", { element() { hasBanner = true; } })
    .on("header", insertBanner)
    .on("main", insertBanner)
    .on("head", {
      element(head) {
        head.append(assets + channelStyles, { html: true });
        if (canonical) {
          head.append(`<link rel="canonical" href="${canonical}">`, { html: true });
        }
      }
    })
    .on("body", { element(body) { body.append(launcher, { html: true }); } })
    .transform(response);
}
