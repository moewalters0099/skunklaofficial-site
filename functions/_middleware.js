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
  if (request.method !== "GET" || !response.ok || home.has(pathname) || excluded.has(group) ||
      !response.headers.get("Content-Type")?.toLowerCase().includes("text/html")) {
    return response;
  }

  const productPage = pathname === "/product" || pathname === "/product.html";
  const canonical = productPage ? await productCanonical(url, env) : null;
  return new HTMLRewriter()
    .on("head", {
      element(head) {
        head.append(assets, { html: true });
        if (canonical) {
          head.append(`<link rel="canonical" href="${canonical}">`, { html: true });
        }
      }
    })
    .on("body", { element(body) { body.append(launcher, { html: true }); } })
    .transform(response);
}
