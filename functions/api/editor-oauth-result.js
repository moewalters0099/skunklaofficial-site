import { cookieValue, HANDOFF, oauthCookie, oauthOrigin, openHandoff } from "../_shared/editor-oauth.js";

export async function onRequestPost({ request, env }) {
  const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  const origin = oauthOrigin(request, env);
  if (!origin || request.headers.get("Origin") !== origin) return new Response(null, { status: 403, headers });

  const encrypted = cookieValue(request, HANDOFF);
  if (!encrypted) return new Response(null, { status: 204, headers });
  headers.append("Set-Cookie", oauthCookie(HANDOFF, "", 0));

  const token = env.GITHUB_CLIENT_SECRET && await openHandoff(encrypted, env.GITHUB_CLIENT_SECRET, origin);
  if (!token) return new Response(null, { status: 401, headers });
  return Response.json({ token, provider: "github" }, { headers });
}
