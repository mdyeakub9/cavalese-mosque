# Hetzner e deploy (step by step)

Ek ta choto Hetzner Cloud server (CX22 / CAX11, Ubuntu 24.04) e sob kichu Docker diye cholbe:
`db` (PostgreSQL), `api` (Node), `web` (Caddy: HTTPS + app + landing page).

## 1. Domain (Cloudflare, fayancy.com)

Duita subdomain lagbe, dutoi first-level (jate Cloudflare er free SSL o kaj kore):

| Ki | Address |
|---|---|
| Landing page | `mosque.fayancy.com` |
| App (login, hisab) | `mosque-app.fayancy.com` |

Cloudflare → fayancy.com → **DNS → Records → Add record**, duibar:

| Type | Name | IPv4 address | Proxy status |
|---|---|---|---|
| A | `mosque` | Hetzner server er IP | **DNS only** (grey cloud) |
| A | `mosque-app` | Hetzner server er IP | **DNS only** (grey cloud) |

Grey cloud rakhle Caddy nije Let's Encrypt theke HTTPS certificate nibe, kono jhamela nai.
Check: `ping mosque.fayancy.com` korle server er IP dekhabe.

> Pore orange cloud (Cloudflare proxy) chalu korte chaile: SSL/TLS mode **Full (strict)** din, ar
> SSL/TLS → Edge Certificates → **Always Use HTTPS = Off** rakhun (na hole certificate renew atke jabe).
> Shuru te grey cloud-i bhalo.

> Server e already onno kono app (nginx, onno Caddy) port 80/443 use korle ei compose start hobe na.
> Tokhon oi proxy te ei duita domain `localhost` er notun port e pathate hobe; ami config bole dibo.

## 2. Server ready kora (ek bar)

```bash
ssh root@SERVER_IP
apt update && apt upgrade -y
curl -fsSL https://get.docker.com | sh
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
apt install -y unattended-upgrades && dpkg-reconfigure -plow unattended-upgrades
```

SSH e password login bondho rakhun, sudhu SSH key.

## 3. Code ana

Repo private, tai server er jonno ekta **deploy key** lagbe:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/mosque_deploy -N ""
cat ~/.ssh/mosque_deploy.pub
```

Ei key ta GitHub e repo → Settings → Deploy keys → Add (read-only) e din. Tarpor:

```bash
GIT_SSH_COMMAND="ssh -i ~/.ssh/mosque_deploy" git clone git@github.com:mdyeakub9/cavalese-mosque.git /opt/cavalese-mosque
cd /opt/cavalese-mosque && git config core.sshCommand "ssh -i ~/.ssh/mosque_deploy"
```

## 4. Settings (.env)

```bash
cd /opt/cavalese-mosque/deploy
cp ../.env.example .env
nano .env
```

Ja bodlate hobe:

- `POSTGRES_PASSWORD`: lomba random password (`openssl rand -hex 24`)
- `JWT_SECRET`: `openssl rand -hex 32`
- `LANDING_DOMAIN=mosque.fayancy.com`, `APP_DOMAIN=mosque-app.fayancy.com` (already set kora ache)
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`: prothom admin er login

`DATABASE_URL` ar `WEB_ORIGIN` server e lage na (compose nije banay).

## 5. Chalu kora

```bash
docker compose up -d --build
docker compose exec api node dist/seed.js   # categories + prothom admin (ek bar)
docker compose logs -f api                  # dekhte chaile
```

Ekhon https://mosque-app.fayancy.com e login korun (landing: https://mosque.fayancy.com), tarpor **More → Change password** diye admin password bodlan.
Landing page er tottho (IBAN, thikana, namaz time) `apps/landing/src/content.ts` e, `TODO` lekha gula bodlan.

## 6. Update (notun code ashle)

```bash
cd /opt/cavalese-mosque && git pull && cd deploy && docker compose up -d --build
```

Database migration `api` start howar somoy automatic chole.

## 7. Backup

```bash
chmod +x backup.sh restore.sh
crontab -e
# proti rat 3:15 e:
15 3 * * * /opt/cavalese-mosque/deploy/backup.sh >> /var/log/mosque-backup.log 2>&1
```

`deploy/backups/` e 30 din er backup thakbe. Hetzner Storage Box thakle `.env` e
`STORAGE_BOX=u123456@u123456.your-storagebox.de` din (SSH key diye), tahole sekhaneo copy hobe.
Mase ekbar `./restore.sh` diye ekta test server e restore kore dekhben backup thik ache kina.
