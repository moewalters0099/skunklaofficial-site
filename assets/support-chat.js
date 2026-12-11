(() => {
  const opener = document.querySelector("[data-open-support-chat]");
  if (!opener) return;

  const api = window.Tawk_API = window.Tawk_API || {};
  const fallback = document.querySelector("[data-support-chat-fallback]");
  const status = document.querySelector("[data-support-chat-status]");
  const home = document.querySelector("[data-home-support]");
  let script;
  let timeout;

  function unavailable() {
    window.clearTimeout(timeout);
    opener.disabled = false;
    status.textContent = "The in-page chat couldn’t load.";
    fallback.hidden = false;
  }

  function openChat() {
    if (typeof api.maximize === "function") {
      window.clearTimeout(timeout);
      opener.disabled = false;
      status.textContent = "";
      fallback.hidden = true;
      api.showWidget();
      api.maximize();
      return;
    }

    opener.disabled = true;
    status.textContent = "Opening support chat…";
    timeout = window.setTimeout(unavailable, 12000);
    if (script) return;

    api.customStyle = {
      visibility: {
        desktop: { position: "br", xOffset: 16, yOffset: 16 },
        mobile: { position: "br", xOffset: 16, yOffset: 84 }
      }
    };
    api.onLoad = openChat;
    api.onChatMaximized = () => {
      if (home) home.hidden = true;
    };
    api.onChatMinimized = () => {
      api.hideWidget();
      if (home) home.hidden = false;
      opener.focus();
    };
    window.Tawk_LoadStart = new Date();
    script = document.createElement("script");
    script.async = true;
    script.src = "https://embed.tawk.to/6b1c1149ed2a8c43ef16eaac/1k9iq72am";
    script.crossOrigin = "anonymous";
    script.onerror = () => {
      script.remove();
      script = undefined;
      unavailable();
    };
    document.head.append(script);
  }

  opener.addEventListener("click", openChat);
})();
