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
#age-check {position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(90vw,440px);max-width:none;max-height:92vh;max-height:92dvh;overflow:auto;overscroll-behavior:contain;padding:34px 22px;border:0;border-radius:12px;background:#000;color:white;text-align:center;box-shadow:0 12px 35px #0006;font:500 18px/1.5 GeneralSans,Arial,sans-serif}
#age-check::backdrop {background:rgba(15,15,15,.94)}
#age-check img {display:block;width:80%;height:auto;margin:-10px auto 18px;filter:brightness(0) invert(1)}
#age-check p {margin:0;font:inherit;color:inherit}
#age-check button {display:block;box-sizing:border-box;width:100%;border:0;border-radius:8px;min-height:46px;padding:10px;margin:28px 0 0;background:#f8ce0e;color:black;font:700 17px/1.3 GeneralSans,Arial,sans-serif;cursor:pointer}
#age-check button+button {background:#999;color:white;margin-top:16px}
#age-check button:focus-visible {outline:2px solid white;outline-offset:4px}
</style>`;

const gate = `<dialog id="age-check" aria-labelledby="age-question" closedby="none">
  <img src="/assets/skunk-logo-black.svg" width="3213" height="944" alt="SKUNKLA">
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
