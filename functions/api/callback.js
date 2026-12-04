import { cookieValue, EDITOR_PATH, oauthCookie, oauthOrigin, POPUP_STATE, sealHandoff, TAB_STATE } from "../_shared/editor-oauth.js";
const NO_STORE = {"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
function fail(message,status=400){return new Response(message,{status,headers:{"Content-Type":"text/plain; charset=utf-8",...NO_STORE}});}
export async function onRequestGet({request,env}) {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return fail("Admin authentication has not been configured.",503);
  const url = new URL(request.url);
  const origin = oauthOrigin(request, env);
  if (!origin) return fail("Invalid origin");
  const preview = origin === "https://editor-same-tab-oauth.skunklaofficial.pages.dev";
  const diagnostic = event => {
    if (preview) console.info("editor-oauth-preview", event);
  };
  if (url.searchParams.has("error")) {
    diagnostic("github-authorization-error");
    return fail("GitHub did not complete authorization. Start a fresh sign-in from the editor.");
  }
  const code=url.searchParams.get("code"), state=url.searchParams.get("state");
  if (!code || !state || !/^[0-9a-f]{64}$/.test(state)) {
    diagnostic("missing-code-or-invalid-state");
    return fail("Invalid or expired login request.");
  }
  const sameTab = cookieValue(request, TAB_STATE) === state;
  if (!sameTab && cookieValue(request, POPUP_STATE) !== state) {
    diagnostic(cookieValue(request, TAB_STATE) || cookieValue(request, POPUP_STATE) ? "state-mismatch" : "state-cookie-absent");
    return fail("Invalid or expired login request.");
  }
  diagnostic(sameTab ? "same-tab-state-accepted" : "popup-state-accepted");
  const headers={"Content-Type":"application/json","Accept":"application/json","User-Agent":"skunklaofficial-admin"};
  const exchange=await fetch("https://github.com/login/oauth/access_token",{
    method:"POST",headers,
    body:JSON.stringify({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,code,state,redirect_uri:origin+"/api/callback"})
  });
  if (!exchange.ok) return fail("GitHub authentication failed.",502);
  const tokenResult=await exchange.json();
  if (!tokenResult.access_token) return fail("GitHub did not authorize this login.",403);
  const who=await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+tokenResult.access_token,Accept:"application/vnd.github+json","User-Agent":"skunklaofficial-admin"}});
  if (!who.ok) return fail("Could not verify GitHub account.",502);
  const user=await who.json();
  if (user.login!=="moewalters0099") return fail("This GitHub account is not authorized for SKUNKLA administration.",403);
  if (sameTab) {
    const headers = new Headers({ ...NO_STORE, Location: EDITOR_PATH + "?github-sign-in=complete" });
    headers.append("Set-Cookie", oauthCookie(TAB_STATE, "", 0));
    headers.append("Set-Cookie", await sealHandoff(tokenResult.access_token, env.GITHUB_CLIENT_SECRET, origin));
    return new Response(null, { status: 303, headers });
  }
  const payload=JSON.stringify({token:tokenResult.access_token,provider:"github"}).replace(/</g,"\\u003c");
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Completing sign-in</title></head><body><p>Completing secure sign-in…</p><script>
  const payload=${payload};
  const origin=${JSON.stringify(origin)};
  const opener=window.opener;
  const status=document.querySelector("p");
  if(!opener || opener.closed){
    status.textContent="Return to the SKUNKLA editor and try signing in again.";
  }else{
    const ready="authorizing:github";
    function completeSignIn(event){
      if(event.source!==opener || event.origin!==origin || event.data!==ready) return;
      window.removeEventListener("message",completeSignIn);
      window.clearTimeout(timeout);
      opener.postMessage("authorization:github:success:"+JSON.stringify(payload),origin);
      window.close();
    }
    window.addEventListener("message",completeSignIn);
    const timeout=window.setTimeout(()=>{
      window.removeEventListener("message",completeSignIn);
      status.textContent="The editor did not respond. Return to the SKUNKLA editor and try signing in again.";
    },10000);
    opener.postMessage(ready,origin);
  }
  </script></body></html>`;
  return new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8",...NO_STORE,"Set-Cookie":oauthCookie(POPUP_STATE, "", 0),"Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"}});
}
