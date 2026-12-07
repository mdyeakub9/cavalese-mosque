# Coolify diye deploy (mosque.fayancy.com)

Repo er root e `docker-compose.yaml` ta Coolify er jonno banano. Coolify nije HTTPS dibe.
Ek ta address e sob: landing `/`, app `/app/`, API `/api/`.

## 1. Cloudflare

fayancy.com → DNS → Records → Add record:

| Type | Name | IPv4 address | Proxy status |
|---|---|---|---|
| A | `mosque` | Hetzner (Coolify) server er IP | DNS only (grey cloud) |

## 2. Coolify ke GitHub repo dekhano (ek bar)

Repo private. Coolify → **Sources** → **+ Add** → **GitHub App** → nam din → **Register Now** →
GitHub e **Install** → repo list theke `cavalese-mosque` select korun.
(Already GitHub App thakle oitar settings e giye `cavalese-mosque` repo access din.)

## 3. Notun resource

1. Coolify → **Projects** → ekta project (ba notun) → **+ New** → **Private Repository (with GitHub App)**
2. GitHub App select → repo `mdyeakub9/cavalese-mosque` → branch `main`
3. **Build Pack** = **Docker Compose**
4. Base Directory `/`, Docker Compose Location `/docker-compose.yaml` → **Continue**

## 4. Domain

Services list e:

- **web** → Domains: `https://mosque.fayancy.com` (sudhu eta, `www` na)
- **api** → Domains **khali** (kichu likhben na)
- **db** → khali

Domain shudhu **web** e thakbe. api te domain dile "Cannot GET /app" ashe.

## 5. Environment Variables

**Environment Variables** tab e:

| Name | Value |
|---|---|
| `SEED_ADMIN_EMAIL` | apnar email (admin login) |
| `SEED_ADMIN_PASSWORD` | kom kore 8 okkhorer password |
| `SEED_ADMIN_NAME` | apnar nam (optional) |

`SERVICE_PASSWORD_POSTGRES` ar `SERVICE_PASSWORD_64_JWT` Coolify nije banay, egula dhorben na.

## 6. Deploy

**Deploy** chap din. Prothom bar 3-5 minute lagte pare. Sesh hole:

- https://mosque.fayancy.com → landing page → **Login**
- Upore deya email/password diye login → More → **Change password**

Database er table, default khat (category) ar admin user prothom start e automatic toiri hoy.

## Somossa hole

- **Bad Gateway**: api ar db er Domains khali kina dekhun, web e `https://mosque.fayancy.com` ache kina, tarpor **Redeploy**.
- Deploy er por 1-2 minute lage api "healthy" hote, tarpor web chalu hoy.
- **Logs** tab e `api` er log e `API listening` dekha uchit.

## Update

GitHub e notun code ashle Coolify te resource khule **Redeploy** chap din.
(Chaile **Webhooks / Auto Deploy** chalu rakhun, tahole `main` e push korlei nije deploy hobe.)

## Backup

Database `mosque-db` volume e thake, redeploy korle data muche na.
Backup: Coolify te resource → **db** service → **Backups** (S3/Storage) chalu korun,
ba server e cron diye `pg_dump` (amake bolle set kore dibo).
