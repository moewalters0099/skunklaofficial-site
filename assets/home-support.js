const support = document.querySelector("[data-home-support]");
if (support) {
  const sessionKey = "skunkla-support-dismissed";
  const launcher = support.querySelector(".home-support-launcher");
  const panel = support.querySelector(".home-support-panel");
  const close = support.querySelector(".home-support-close");
  const actions = support.querySelector(".home-support-actions");
  const question = support.querySelector("[data-support-question]");
  const more = support.querySelector("[data-support-more]");
  const message = support.querySelector("[data-support-message]");
  const intro = support.querySelector("[data-support-intro]");

  function setOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute("aria-expanded", String(open));
    if (open) {
      actions.hidden = false;
      intro.hidden = true;
      message.hidden = true;
    }
  }

  function dismiss() {
    try {
      sessionStorage.setItem(sessionKey, "1");
    } catch {
      // Dismissal still works when storage is unavailable.
    }
    setOpen(false);
    launcher.focus();
  }

  let dismissed = false;
  try {
    dismissed = sessionStorage.getItem(sessionKey) === "1";
  } catch {
    // The greeting can still open without storage.
  }
  setOpen(!dismissed);
  support.hidden = false;

  launcher.addEventListener("click", () => {
    if (!panel.hidden) {
      dismiss();
      return;
    }
    setOpen(true);
    close.focus();
  });
  close.addEventListener("click", dismiss);
  support.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) dismiss();
  });
  question.addEventListener("click", () => {
    actions.hidden = true;
    message.hidden = false;
    message.querySelector("input").focus();
  });
  more.addEventListener("click", () => {
    actions.hidden = true;
    intro.hidden = false;
    intro.querySelector("a").focus();
  });
}
