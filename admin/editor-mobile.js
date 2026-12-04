function prepareCollectionsPanel() {
  const root = document.querySelector("#nc-root");
  if (!root) return;
  const sidebar = root.querySelector("aside:has(+ main)");
  if (!sidebar || sidebar.querySelector(".skunkla-collections-toggle")) return;

  sidebar.parentElement.dataset.skunklaCollection = "";
  sidebar.dataset.collapsed = "";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "skunkla-collections-toggle";
  button.textContent = "Collections and search";
  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", () => {
    const collapsed = sidebar.toggleAttribute("data-collapsed");
    button.setAttribute("aria-expanded", String(!collapsed));
  });
  sidebar.prepend(button);
}

new MutationObserver(prepareCollectionsPanel).observe(document.body, { childList: true, subtree: true });
prepareCollectionsPanel();
