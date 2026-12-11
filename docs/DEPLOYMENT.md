# Deploying E-GOX

The recommended setup is **Vercel** for the Next.js app and **Turso** for the hosted libSQL database. The app already speaks libSQL, so nothing in the code changes between local and hosted databases: only the environment does. A single server with a persistent disk (any VPS) also works, using the default local database file.

Placeholders below are written as `<like-this>`. Never commit real values.

## 1. Accounts

| Service | Needed for | Required |
| --- | --- | --- |
| GitHub | Source repository Vercel deploys from | Yes |
| Vercel | Hosting, HTTPS, domains | Yes |
| Turso | Hosted database (projects, trees, visits, sessions, rate limits) | Yes |
| Domain registrar | A custom domain, e.g. `egox.<tld>` | Optional (Vercel gives a `*.vercel.app` address) |
| Google AI Studio | Gemini key for written assistant answers | Optional (without it the assistant shows matching passages) |

Check each provider's current plan terms before you start. Vercel's free Hobby plan, for example, is limited to personal, non-commercial use.

## 2. Decide the public address first

QR codes encode `APP_BASE_URL` and the tree ID. **Choose the final domain before you print any tree tags**: changing it later leaves printed tags pointing at the old address.

## 3. Create the database (Turso)

Install the Turso CLI (see Turso's documentation for Windows, which uses WSL or the installer), then:

```bash
turso auth login
turso db create egox --location <region-near-your-users>
turso db show egox --url          # → libsql://egox-<org>.turso.io
turso db tokens create egox       # → the auth token
```

Load the schema and the starting records from your own machine (PowerShell, from the repository folder). The variables set here take precedence over `.env.local`:

```powershell
$env:DATABASE_URL = "libsql://egox-<org>.turso.io"
$env:DATABASE_AUTH_TOKEN = "<token>"
npm run db:remote:setup
Remove-Item Env:DATABASE_URL, Env:DATABASE_AUTH_TOKEN
```

`db:remote:setup` applies migrations and loads the starting records only into an empty database, so it is safe to run again. The hosted database is reached only through the `db:remote:*` commands: `db:setup`, `db:migrate` and `db:reset` always use a local file and ignore a hosted `DATABASE_URL`, and `db:reset` refuses to run against a hosted database at all.

## 4. Generate the secrets

Run once per value (PowerShell); each prints a 43-character random string:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Use separate values for `SESSION_SECRET` and `RATE_LIMIT_SECRET`. Choose an `ADMIN_PASSCODE` of at least 12 characters (a passphrase of four or more words works well) and share it only with people who manage records.

## 5. Create the Vercel project

1. In Vercel, **Add New → Project**, import the GitHub repository. Framework preset: Next.js. Leave the build command (`npm run build`) and output settings as detected. Node.js 22 or later.
2. Under **Settings → Environment Variables**, add these for **Production**:

| Variable | Value |
| --- | --- |
| `APP_BASE_URL` | `https://<your-domain>` (origin only, no trailing slash) |
| `DATABASE_URL` | `libsql://egox-<org>.turso.io` |
| `DATABASE_AUTH_TOKEN` | the Turso token |
| `ADMIN_PASSCODE` | your passcode (12+ characters) |
| `SESSION_SECRET` | generated secret |
| `RATE_LIMIT_SECRET` | a second generated secret |
| `TRUST_PROXY` | `true` |
| `GEMINI_API_KEY` | optional: key from a Google AI Studio project with no billing linked |
| `GEMINI_MODEL` | optional: `gemini-3.5-flash-lite` |
| `ASSISTANT_MAX_RPM`, `ASSISTANT_MAX_RPD`, `ASSISTANT_VISITOR_RPM` | optional: set below your AI Studio limits |
| `MAP_STYLE_URL` | optional: leave empty for the default map style |

`MAP_STYLE_URL` is also read at build time (it is added to the Content-Security-Policy), so redeploy after changing it.

3. Optional but recommended: under **Settings → Functions**, set the region closest to the Turso database's location.
4. Deploy.

Preview deployments get no production variables unless you add them for **Preview** as well. Without `ADMIN_PASSCODE` and `SESSION_SECRET` management sign-in stays off, which is a safe default for previews. Give previews their own Turso database if you need them to write data.

## 6. Connect the domain

1. **Settings → Domains → Add** your domain.
2. At your registrar, create the DNS records Vercel shows (an `A` record for the apex domain, or a `CNAME` for a subdomain such as `www`).
3. Wait for Vercel to show the domain as valid and the certificate as issued.
4. Make sure `APP_BASE_URL` matches the domain exactly, then **redeploy**.

## 7. Verify production

- [ ] Home, projects, a project page, map, trees, a tree profile and the assistant all load over HTTPS.
- [ ] The map shows markers and base tiles; the browser console shows no Content-Security-Policy errors.
- [ ] Download a tree's QR code and scan it with a phone: it opens `https://<your-domain>/trees/<id>`.
- [ ] The print tag page prints on one page.
- [ ] The assistant answers. With a Gemini key, answers say they are written by the model; without one, they show matching passages.
- [ ] `/admin` redirects to sign-in. A wrong passcode is refused; the right one signs in.
- [ ] Response headers include `Strict-Transport-Security` and `Content-Security-Policy`; `/admin` pages also send `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow`.
- [ ] Record a visit on a tree in the dashboard, then open its public profile and the map: the change shows straight away.
- [ ] Sign out, then press Back: the dashboard does not reappear.
- [ ] `/design-system` returns 404.

## 8. Later releases

- Pushing to the production branch redeploys automatically.
- When a release adds a migration (a new file in `drizzle/`), apply it before or right after deploying:

```powershell
$env:DATABASE_URL = "libsql://egox-<org>.turso.io"
$env:DATABASE_AUTH_TOKEN = "<token>"
npm run db:remote:migrate
Remove-Item Env:DATABASE_URL, Env:DATABASE_AUTH_TOKEN
```

- Rotating `ADMIN_PASSCODE` or `SESSION_SECRET` (then redeploying) signs everyone out.
- Turso can create point-in-time copies of a database; check its backup options for your plan.

## Alternative: a single server

On a VPS with a persistent disk, the default `DATABASE_URL` (`file:./data/egox.db`) works. Run behind a reverse proxy that terminates HTTPS and appends `X-Forwarded-For` (then set `TRUST_PROXY=true`):

```bash
npm ci
npm run db:setup
npm run build
npm run start -- --port 3000
```

Back up `data/egox.db` regularly.
