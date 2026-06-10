# Phanic Computer Hub — Backend (Minimal Excel DB)

This backend provides authentication and simple API endpoints for the Phanic frontend. It supports three DB modes:

- `mysql` — production MySQL (default if DB_TYPE=mysql)
- `local` — simple JSON file local DB (`localdb.json`)
- `excel` — Excel-based local DB (`localdb.xlsx`) — useful for very small deployments and quick testing

This README shows how to run locally using the Excel DB and how to test login/register endpoints. It also includes short notes about deploying to Namecheap.

---

## Requirements

- Node 18+ (or Node 16+)
- npm
- (For Namecheap deployment) SSH access to a VPS or a hosting plan that supports Node.js processes

---

## Install

```bash
cd backend
npm install
```

## Using the Excel DB (quick start)

1. Create a `.env` file in the `backend` folder (copy `.env` if present) and set at minimum:

```
PORT=3000
DB_TYPE=excel
EXCEL_DB_FILE=./localdb.xlsx
JWT_SECRET=change-this-to-a-secure-secret
```

2. Start the server:

```bash
npm start
```

3. The server will create `localdb.xlsx` automatically when first needed.

---

## API: Register and Login (examples)

Register a user (POST /api/auth/register):

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Jane","lastName":"Doe","email":"jane@example.com","password":"secret123"}'
```

Login (POST /api/auth/login):

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"secret123"}'
```

Successful login returns a JSON Web Token (`token`). Use it for authenticated requests in the `Authorization: Bearer <token>` header.

Get profile:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/auth/profile
```

---

## Notes & limitations

- The `excel` mode stores only the `users` sheet in `localdb.xlsx`. Other features (cart, orders) still assume a SQL DB in the code and may not work as expected in `excel` mode.
- Excel mode is intended for quick demos and testing only — not for production with concurrent writes.
- If you need full cart/orders in a simple file-based DB, use `DB_TYPE=local` (JSON file) and adapt as needed.

---

## Deploying to Namecheap

Namecheap shared hosting typically does not provide long-running Node.js process support. You have two realistic options:

1. Use a VPS / Namecheap EasyWP or Namecheap VPS that supports Node.js and SSH.
   - SSH into the server, clone/copy the project, `cd backend`, `npm install`.
   - Use `pm2` or `systemd` to run the Node process persistently.
   - Make sure the server has ports and firewall rules configured.
   - Set environment variables via a `.env` file or process manager.

Example commands (on a VPS):

```bash
# on the server
cd /var/www/phanichub/backend
git pull origin main   # or copy files
npm install
npm install -g pm2
pm2 start server.js --name phanichub-backend --env production
pm2 save
```

2. Use a platform that supports Node.js (recommended if you want quick deployment):
   - Render, Railway, Fly.io, Vercel (serverless functions), or DigitalOcean App Platform.
   - These services make it easier to set environment variables and provide SSL by default.

DNS (Namecheap):
- Point your domain to the server IP (A record) or use a CNAME to the hosting provider as they instruct.
- If using a VPS, add an A record for `phanicglobal.com` and `www` pointing to your VPS IP.

SSL:
- If using a VPS, use Let's Encrypt / certbot or Cloudflare for SSL termination.

---

## Quick checklist before deploying

- Set `DB_TYPE` appropriately (`mysql` for production, `excel` for quick demo)
- Set a secure `JWT_SECRET`
- If using `excel` mode on the server, ensure you have write permissions to the folder
- Use `pm2` or systemd to keep the process alive

---

## PM2 ecosystem and deploy script

I added `ecosystem.config.js` and `deploy.sh` to help deploy on a Linux VPS (Namecheap VPS, DigitalOcean, etc.).

- `ecosystem.config.js`: PM2 config to run `server.js` in production.
- `deploy.sh`: a simple script that pulls the latest code, installs dependencies, and reloads with PM2.

Usage example (on the server):

```bash
# clone repo (first time)
sudo mkdir -p /var/www/phanichub
sudo chown $USER:$USER /var/www/phanichub
git clone <your-repo-url> /var/www/phanichub
cd /var/www/phanichub/backend
npm install
npm install -g pm2
pm2 start ecosystem.config.js --env production
pm2 save
```

To deploy updates:

```bash
# on the server inside /var/www/phanichub/backend
./deploy.sh
```

---

If you'd like, I can:
- Add a small admin web page to view/edit `localdb.xlsx` users
- Add full Excel-based cart/order sheets
- Walk you through the Namecheap DNS and server setup steps interactively

Tell me which you'd like next.