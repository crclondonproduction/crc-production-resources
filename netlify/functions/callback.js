// CRC Production — Manuals & Resources
// Decap CMS GitHub OAuth: step 2 (exchange code for token, hand the
// token back to the Decap admin window via postMessage handshake).
//
// The token is only ever sent to the site's own origin, and only after
// the admin window answers the "authorizing:github" handshake from
// that origin. The client secret lives only in the Netlify
// environment variable GITHUB_OAUTH_CLIENT_SECRET.

const crypto = require('crypto');

const SITE_ORIGIN = 'https://crcproduction-resources.netlify.app';
const CALLBACK_URL = SITE_ORIGIN + '/.netlify/functions/callback';
const STATE_MAX_AGE_MS = 10 * 60 * 1000;

function verifyState(state, secret) {
  if (!state || typeof state !== 'string') return false;
  const parts = state.split('.');
  if (parts.length !== 2) return false;
  const expected = crypto.createHmac('sha256', secret).update(parts[0]).digest('base64url');
  const a = Buffer.from(parts[1]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    return typeof payload.t === 'number' && Date.now() - payload.t < STATE_MAX_AGE_MS;
  } catch (e) {
    return false;
  }
}

function resultPage(message) {
  // message is a Decap auth string, e.g.
  // authorization:github:success:{"token":"...","provider":"github"}
  const safeMessage = JSON.stringify(message);
  const safeOrigin = JSON.stringify(SITE_ORIGIN);
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Signing in…</title></head>
<body>
<p>Signing in to CRC Production — Manuals &amp; Resources…</p>
<script>
(function () {
  var message = ${safeMessage};
  var origin = ${safeOrigin};
  function send(targetOrigin) {
    if (window.opener) window.opener.postMessage(message, targetOrigin);
  }
  window.addEventListener('message', function (event) {
    if (event.origin !== origin) return;
    if (event.data === 'authorizing:github') send(event.origin);
  }, false);
  if (window.opener) window.opener.postMessage('authorizing:github', '*');
  // Fallback if the handshake reply is missed: send directly to the
  // site origin (never to '*', so the token cannot leak elsewhere).
  setTimeout(function () { send(origin); }, 1500);
})();
</script>
</body>
</html>`;
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    body: html,
  };
}

function errorPage(reason) {
  return resultPage('authorization:github:error:' + JSON.stringify({ message: reason }));
}

exports.handler = async (event) => {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET;
  const params = event.queryStringParameters || {};

  if (!clientId || !clientSecret) {
    return errorPage('Admin login is not configured yet.');
  }
  if (params.error) {
    return errorPage('GitHub sign-in was cancelled or denied.');
  }
  if (!params.code || !verifyState(params.state, clientSecret)) {
    return errorPage('Invalid or expired sign-in request. Please try again.');
  }

  let data;
  try {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code: params.code,
        redirect_uri: CALLBACK_URL,
      }),
    });
    data = await response.json();
  } catch (e) {
    return errorPage('Could not reach GitHub to complete sign-in. Please try again.');
  }

  if (!data || !data.access_token) {
    return errorPage('GitHub did not return an access token. Please try again.');
  }

  return resultPage(
    'authorization:github:success:' +
      JSON.stringify({ token: data.access_token, provider: 'github' })
  );
};
