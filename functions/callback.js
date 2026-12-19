// Cloudflare Pages Function: Decap CMS GitHub OAuth step 2.
const STATE_MAX_AGE_MS = 10 * 60 * 1000;
function b64url(bytes) {
  let s = "";
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function verifyState(state, secret) {
  if (!state || typeof state !== "string") return false;
  const parts = state.split(".");
  if (parts.length !== 2) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(parts[0]));
  if (b64url(new Uint8Array(sig)) !== parts[1]) return false;
  try {
    const payload = JSON.parse(atob(parts[0].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.t === "number" && Date.now() - payload.t < STATE_MAX_AGE_MS;
  } catch (e) { return false; }
}
function resultPage(message, origin) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Signing in…</title></head>
<body><p>Signing in to CRC Production — Manuals &amp; Resources…</p>
<script>
(function () {
  var message = ${JSON.stringify(message)};
  var origin = ${JSON.stringify(origin)};
  function send(o) { if (window.opener) window.opener.postMessage(message, o); }
  window.addEventListener('message', function (event) {
    if (event.origin !== origin) return;
    if (event.data === 'authorizing:github') send(event.origin);
  }, false);
  if (window.opener) window.opener.postMessage('authorizing:github', '*');
  setTimeout(function () { send(origin); }, 1500);
})();
</script></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
function errorPage(reason, origin) {
  return resultPage("authorization:github:error:" + JSON.stringify({ message: reason }), origin);
}
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const origin = url.origin;
  if (!(env.GITHUB_OAUTH_CLIENT_ID || "").trim() || !(env.GITHUB_OAUTH_CLIENT_SECRET || "").trim()) {
    return errorPage("Admin login is not configured yet.", origin);
  }
  if (url.searchParams.get("error")) return errorPage("GitHub sign-in was cancelled or denied.", origin);
  const code = url.searchParams.get("code");
  if (!code || !(await verifyState(url.searchParams.get("state"), (env.GITHUB_OAUTH_CLIENT_SECRET || "").trim()))) {
    return errorPage("Invalid or expired sign-in request. Please try again.", origin);
  }
  let data;
  try {
    const response = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_id: (env.GITHUB_OAUTH_CLIENT_ID || "").trim(),
        client_secret: (env.GITHUB_OAUTH_CLIENT_SECRET || "").trim(),
        code,
        redirect_uri: origin + "/callback",
      }),
    });
    data = await response.json();
  } catch (e) {
    return errorPage("Could not reach GitHub to complete sign-in. Please try again.", origin);
  }
  if (!data || !data.access_token) return errorPage("GitHub did not return an access token. Please try again.", origin);
  return resultPage("authorization:github:success:" + JSON.stringify({ token: data.access_token, provider: "github" }), origin);
}
