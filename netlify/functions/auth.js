// CRC Production — Manuals & Resources
// Decap CMS GitHub OAuth: step 1 (redirect to GitHub).
//
// This replaces Netlify's built-in OAuth provider service, whose token
// exchange failed for this site ("We couldn't reach your sign-in
// provider", secret never used). The client secret lives only in the
// Netlify environment variable GITHUB_OAUTH_CLIENT_SECRET — never in
// this repository.

const crypto = require('crypto');

const SITE_ORIGIN = 'https://crcproduction-resources.netlify.app';
const CALLBACK_URL = SITE_ORIGIN + '/.netlify/functions/callback';

function signState(secret) {
  const payload = Buffer.from(JSON.stringify({ t: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return payload + '.' + sig;
}

exports.handler = async () => {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'text/plain' },
      body: 'Admin login is not configured yet (missing OAuth environment variables).',
    };
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: CALLBACK_URL,
    scope: 'repo,user',
    state: signState(clientSecret),
  });

  return {
    statusCode: 302,
    headers: { Location: 'https://github.com/login/oauth/authorize?' + params.toString() },
    body: '',
  };
};
