# StartLnk Deployment Framework

Shell scripts that take a fresh **Ubuntu 24.04 or 26.04** server to a running
StartLnk (Nginx → Gunicorn → Django, with PostgreSQL and Redis on the same box)
and deploy new releases to it.

Everything is driven by one file, `deployment/config`. It is gitignored and
copied from `config.example`. The backend `.env`, frontend `.env.production`,
systemd units, Nginx site and logrotate rule are all generated from it on
every deploy. Edit the config and redeploy; never edit the generated files.

## What each script does

| Script | Run | Does |
|---|---|---|
| `install.sh` | once | Installs Git, Python 3 + venv, PostgreSQL, Redis, Nginx, Node.js (Ubuntu's on 26.04, NodeSource on 24.04), Certbot (snap). Adds a 2 GiB swap file on small instances, creates the deploy user, and enables the services |
| `postgres.sh` | once | Creates the database user and database from the config (safe to re-run) |
| `deploy.sh` | every release | Copies the code into a new `releases/<timestamp>/`, builds a Python venv and the React app, runs migrations and collectstatic, renders all configs, checks everything, switches `current` and restarts Gunicorn |
| `ssl.sh` | once (again after adding a domain) | Gets a Let's Encrypt certificate, either for the IP or for the domain, and switches Nginx to it |
| `rollback.sh` | when needed | Points `current` back at an earlier release |

Every script accepts `--dry-run` to print what it would do, and `--help`.

## Server layout

```
/home/<DEPLOY_USER>/startlnk/
├── releases/20261128-101500/   # One per deploy: code, venv, frontend/dist, staticfiles
├── current -> releases/...     # The live release; systemd + Nginx read paths through it
└── shared/
    ├── media/                  # User uploads — persists across releases
    └── logs/django.log         # Django log — persists, rotated daily
```

Python packages live **only** in each release's `backend/venv`, installed from
the pinned `backend/requirements.txt`. Nothing is pip-installed into the
system Python, so OS updates can't change your Django version and vice versa.

---

## First-time setup on Amazon EC2

### 1. AWS console

- **AMI:** Ubuntu Server 26.04 LTS or 24.04 LTS (x86_64). Not 22.04: its
  Python 3.10 cannot run Django 6.
- **Instance type:** a `t3.micro` (1 GiB RAM) works with 2 Gunicorn workers,
  and `install.sh` adds swap for the build. A `t3.small` (2 GiB) gives
  more headroom.
- **Storage:** 20 GB gp3 or more (EC2 → Volumes → Modify volume; Ubuntu grows
  the filesystem on the next boot).
- **Security group, inbound rules:**
  - SSH 22 from **My IP**
  - HTTP 80 from 0.0.0.0/0. Needed for Let's Encrypt validation and the redirect to HTTPS
  - HTTPS 443 from 0.0.0.0/0
  - Do **not** open 5432 (Postgres) or 6379 (Redis); both listen on localhost only.
- **Elastic IP** (EC2 → Network & Security → Elastic IPs → Allocate → Associate
  with the instance). Without one, the public IP changes on every
  stop/start, which breaks `SERVER_IP` and the IP certificate.

### 2. Connect

The key pair `.pem` stays on your machine. Never copy it to the server or
commit it; `*.pem` is gitignored.

```powershell
# Windows PowerShell: OpenSSH refuses keys that other users can read
icacls .\sshKey.pem /inheritance:r /grant:r "$($env:USERNAME):(R)"
ssh -i .\sshKey.pem ubuntu@<ELASTIC_IP>
```

### 3. Get the code and write the config (on the server)

```bash
sudo apt-get update && sudo apt-get install -y git
git clone https://github.com/safiullah3915/StartLnk.git ~/StartLnk
cd ~/StartLnk
cp deployment/config.example deployment/config
chmod 600 deployment/config
nano deployment/config
```

Set at least:

| Setting | Value |
|---|---|
| `SERVER_IP` | The Elastic IP |
| `DOMAIN` | Empty for now (IP-only mode) |
| `SECRET_KEY` | `python3 -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DB_PASSWORD` | A new strong password (letters and digits avoid quoting issues) |
| `EMAIL_HOST_USER` / `EMAIL_HOST_PASSWORD` | Gmail address + App Password |
| `ADMIN_EMAIL` | Your inbox, for Let's Encrypt notices |
| `GUNICORN_WORKERS` | `2` on a t3.micro |

The config is read by bash. Wrap values that contain `$ & | ;` or spaces in
single quotes.

### 4. Install, create the database, deploy

```bash
sudo bash deployment/install.sh
sudo bash deployment/postgres.sh
sudo bash deployment/deploy.sh
```

The first deploy uses a self-signed certificate. `https://<ELASTIC_IP>` loads
with a browser warning until step 5.

### 5. Real HTTPS on the IP

```bash
sudo bash deployment/ssl.sh --dry-run   # validate against Let's Encrypt staging
sudo bash deployment/ssl.sh             # issue the real certificate
```

In IP-only mode this is a Let's Encrypt **IP-address certificate**. Let's
Encrypt only issues these as short-lived certificates, valid about 6 days,
and the certbot snap renews them automatically. Check with
`sudo certbot renew --dry-run`.

### 6. Create the first admin account

```bash
cd /home/<DEPLOY_USER>/startlnk/current/backend
sudo -u <DEPLOY_USER> ./venv/bin/python manage.py createsuperuser
```

Use it for `/admin/` (Django admin) and `/portal/login` (the custom admin
portal).

### Later: adding a domain

1. Point the domain's `A` records (`@` and `www`) at the Elastic IP.
2. Set `DOMAIN=yourdomain.com` in `deployment/config`.
3. `sudo bash deployment/deploy.sh`, then `sudo bash deployment/ssl.sh`. This
   issues a normal 90-day domain certificate.
4. In Google Cloud Console, add `https://yourdomain.com` to the OAuth client's
   authorised JavaScript origins. Google doesn't accept raw IPs there, so
   "Sign in with Google" only works once you have a domain.

---

## Day-to-day

### Deploy a new version

```bash
cd ~/StartLnk && git pull
sudo bash deployment/deploy.sh
```

A deploy builds the new release completely, then runs migrations and
`collectstatic`. Before switching `current`, it checks the build output, the
database, Redis and `nginx -t`. After restarting Gunicorn it makes a real HTTP
request and expects a 200. Finally it prunes old releases, keeping the newest
`KEEP_RELEASES` (default 5) plus the active one.

Migrations run before the switch, against the live database. Keep migrations
backward compatible (add, don't remove or rename) so the running release keeps
working during the deploy.

### Roll back

```bash
sudo bash deployment/rollback.sh --list           # see releases
sudo bash deployment/rollback.sh                  # previous release
sudo bash deployment/rollback.sh 20261128-101500  # a specific one
```

Rollback switches code only. It does **not** reverse database migrations.

### Logs and status

```bash
systemctl status startlnk.service                         # Gunicorn
journalctl -u startlnk.service -f                         # Gunicorn output
tail -f /home/<DEPLOY_USER>/startlnk/shared/logs/django.log
tail -f /var/log/nginx/startlnk_error.log
cat /home/<DEPLOY_USER>/startlnk/current/release.json      # what's live
free -h                                                   # memory + swap
```

### Database backup (manual)

```bash
sudo -u postgres pg_dump -Fc startlnkdb > ~/startlnk-$(date +%F).dump
```

---

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Browser can't connect at all | Security group missing 80/443, or you're using an old IP: check the Elastic IP |
| `400 Bad Request` on every page | Host not in `ALLOWED_HOSTS`: check `SERVER_IP`/`DOMAIN` and redeploy |
| `403 Forbidden` on CSS/JS | Nginx can't traverse the home directory. `deploy.sh` grants `o+x`; check `namei -l /home/<user>/startlnk/current/frontend/dist` |
| `502 Bad Gateway` | Gunicorn not running: `journalctl -u startlnk.service -n 100` |
| Deploy dies during `npm run build` / `Killed` | Out of memory: confirm swap with `free -h` (install.sh adds it) |
| Users randomly logged out | Redis down or `REDIS_URL` wrong: `redis-cli ping` |
| Login works then every request 401s | Site opened over plain HTTP: cookies are HTTPS-only. Use `https://` |
| `CSRF verification failed` | Site opened on an origin not in `CSRF_TRUSTED_ORIGINS` |
| `ssl.sh`: "public IP is X, but SERVER_IP is Y" | No Elastic IP, or the config has the old IP |
