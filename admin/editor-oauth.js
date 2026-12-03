const alternative = document.querySelector("#github-same-tab");
const status = document.querySelector("#github-sign-in-status");
const registeredBackend = window.CMS.getBackend("github");
const initializeBackend = registeredBackend.init;
const url = new URL(window.location.href);
const returnedFromGitHub = url.searchParams.get("github-sign-in") === "complete";
let pendingCredentials;

if (returnedFromGitHub) {
  url.searchParams.delete("github-sign-in");
  window.history.replaceState(null, "", url);
  pendingCredentials = fetch("/api/editor-oauth-result", {
    method: "POST", credentials: "same-origin", redirect: "error", cache: "no-store",
  }).then(response => {
    if (response.status !== 200) throw new Error("Editor sign-in expired.");
    return response.json();
  }).catch(() => {
    status.textContent = "GitHub sign-in could not finish. Start a fresh sign-in from the editor.";
    return null;
  });
}

registeredBackend.init = (...args) => {
  const backend = initializeBackend(...args);
  const PopupAuthentication = backend.authComponent();
  class EditorAuthentication extends PopupAuthentication {
    componentDidMount() {
      super.componentDidMount();
      alternative.hidden = false;
      const credentials = pendingCredentials;
      pendingCredentials = undefined;
      credentials?.then(result => {
        if (result && this.active) this.props.onLogin(result);
      });
      this.active = true;
    }

    componentWillUnmount() {
      this.active = false;
      alternative.hidden = true;
      super.componentWillUnmount?.();
    }
  }
  backend.authComponent = () => EditorAuthentication;
  return backend;
};

const backend = { base_url: window.location.origin };
if (window.location.hostname === "editor-same-tab-oauth.skunklaofficial.pages.dev") {
  backend.branch = "editor-same-tab-oauth";
}
window.CMS.init({ config: { backend } });
