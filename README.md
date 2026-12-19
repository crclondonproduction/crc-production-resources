# CRC PRODUCTION — MANUALS & RESOURCES

A free, searchable resource centre for the CRC (Christian Revival Church)
Production Department: manuals, technical guides, checklists, training
documents and reference charts for technicians and volunteers.

- **Public website** — anyone with the link can browse and search.
- **Admin dashboard** at `/admin/` — only authorised administrators can
  upload, edit, publish, unpublish and delete resources. No code editing.

Everything runs on free plans: GitHub Free (repository + content) and
Netlify Free (hosting), with Decap CMS (open source) as the dashboard.

## Structure

- **Live Division**
  - Event Production — Audio Department, Visual Department, Lighting Department
  - Broadcast Production — Broadcast Audio, Broadcast Visuals, Broadcast Lighting
- **Content Division**
  - Creative Production — Social Media, Web Design, Photography,
    Videography, Design / Creative departments
  - Film Production — Camera, Lighting, Audio, Hair & Makeup, Props departments

## How it works

| Piece | What it does |
|---|---|
| `index.html` + `assets/` | The public website (plain HTML/CSS/JS, no build step) |
| `data/resources.json` | The resource index the website reads |
| `uploads/` | Uploaded resource files (HTML, PDF, documents) |
| `admin/` | Decap CMS dashboard |
| `netlify.toml` | Netlify publish + header settings |

When an administrator publishes in `/admin/`, Decap commits the change to
this GitHub repository and Netlify automatically redeploys the site.
The new resource appears in its department and in search a minute or two
later. Nobody edits HTML by hand.

HTML resources open inside a sandboxed viewer on the site, so an uploaded
HTML file cannot run scripts in the site's origin. PDFs open in a new tab;
other documents download.

## Administrator access (security)

The dashboard uses Decap's **GitHub backend** with this site's **own
OAuth functions** (`netlify/functions/auth.js` + `callback.js`) — not
the deprecated Netlify Git Gateway, and not Netlify Identity.
(Netlify's built-in OAuth provider service was tried first; its token
exchange failed for this site, so the site does the exchange itself.) Only GitHub accounts with **write access** to this repository
can sign in and make changes. Public visitors cannot upload, edit or
delete anything. No API keys or OAuth secrets are in this repository;
the OAuth client secret lives only in Netlify's site settings.

### One-time setup

1. **GitHub OAuth App** — in the GitHub account/organisation that owns
   this repository: Settings → Developer settings → OAuth Apps →
   New OAuth App.
   - Application name: `CRC Production Resources CMS`
   - Homepage URL: `https://crcproduction-resources.netlify.app`
   - Authorization callback URL: `https://crcproduction-resources.netlify.app/.netlify/functions/callback`
   - Register, then **Generate a new client secret**. Copy the Client ID
     and Client Secret. The secret is shown once — do not share it in
     chat, email or this repository.
2. **Netlify environment variables** — open the
   `crcproduction-resources` project → Project configuration →
   Environment variables → add `GITHUB_OAUTH_CLIENT_ID` (the Client ID)
   and `GITHUB_OAUTH_CLIENT_SECRET` (the Client Secret), then redeploy.
3. **Netlify build settings** — branch `main`, base directory blank,
   build command blank, publish directory `.` (also set in
   `netlify.toml`).
4. Visit `https://crcproduction-resources.netlify.app/admin/` and sign in
   with GitHub.

### Adding another administrator

Invite them to this GitHub repository with write access
(repository Settings → Collaborators → Add people). They sign in at
`/admin/` with their own GitHub account. Remove their repository access
to remove their admin access.

## Publishing resources

In `/admin/` → Resource Library → All Resources → **+** to add a resource:

1. Title, description, division, production, department, resource type.
2. Keywords (extra search words, comma-separated).
3. Upload the file (HTML and PDF work best; keep files under ~20 MB),
   or paste an external https link instead.
4. **Published** on, then press **Publish**.

Tip: add several resources, then publish once — that is one deploy
instead of many, which matters on Netlify's free plan (see below).
To edit, open the resource, change it, publish again. To replace a file,
upload the new file in its place. Switch **Published** off to hide a
resource without deleting it; remove it from the list to delete it
(the uploaded file itself stays in `uploads/` until removed from the
repository — harmless, but tidy up occasionally).

Note: unpublished resources are hidden from the website, but their entry
still exists in `data/resources.json` in this repository. Do not put
anything genuinely private in the library — the website is public.

## Free-plan limits to know

- **Netlify Free** (new accounts) runs on 300 credits/month, hard limit.
  A production deploy costs 15 credits and bandwidth 20 credits/GB, so
  roughly 15–20 publishes a month plus normal volunteer traffic fits
  comfortably. Batch uploads into one publish where you can. If the
  credits run out, the site pauses until the next month — it does not
  bill you.
- **GitHub Free** — keep the repository under ~1 GB and individual files
  under ~20 MB for reliable dashboard uploads. Compress large PDFs.
  This is a manuals library, not video storage — link out to video
  platforms for video.
- Decap CMS is free and open source; the paid Decap Turbo add-on is not
  used.

## Local preview

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

(The `/admin/` dashboard needs the live Netlify site for GitHub sign-in.)
