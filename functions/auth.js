// Cloudflare Pages Function: Decap CMS GitHub OAuth step 1.
// Secret lives only in Cloudflare env var GITHUB_OAUTH_CLIENT_SECRET.
function b64url(bytes) {
  let s = "";
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function signState(secret) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ t: Date.now() })));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return payload + "." + b64url(new Uint8Array(sig));
}
export async function onRequestGet({ request, env }) {
  if (!(env.GITHUB_OAUTH_CLIENT_ID || "").trim() || !(env.GITHUB_OAUTH_CLIENT_SECRET || "").trim()) {
    return new Response("Admin login is not configured yet (missing OAuth environment variables).", { status: 500 });
  }
  const origin = new URL(request.url).origin;
  const params = new URLSearchParams({
    client_id: (env.GITHUB_OAUTH_CLIENT_ID || "").trim(),
    redirect_uri: origin + "/callback",
    scope: "repo,user",
    state: await signState((env.GITHUB_OAUTH_CLIENT_SECRET || "").trim()),
  });
  return Response.redirect("https://github.com/login/oauth/authorize?" + params.toString(), 302);
}
