const assets = '<link rel="stylesheet" href="/assets/home-support.css?v=3"><script defer src="/assets/support-chat.js?v=3"></script>';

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

export async function onRequest({ request, next }) {
  const response = await next();
  const { pathname } = new URL(request.url);
  const group = pathname.slice(1).split(/[/.]/, 1)[0].toLowerCase();
  if (request.method !== "GET" || !response.ok || home.has(pathname) || excluded.has(group) ||
      !response.headers.get("Content-Type")?.toLowerCase().includes("text/html")) {
    return response;
  }

  return new HTMLRewriter()
    .on("head", { element(head) { head.append(assets, { html: true }); } })
    .on("body", { element(body) { body.append(launcher, { html: true }); } })
    .transform(response);
}
