# ARC System — Local Windows Server (`Jcsms`) Zero-Downtime Cutover Guide

This guide moves **ARC System** completely off **Neon DB** and **Vercel** onto the **`Jcsms` Windows Server**, while keeping `https://arcsystem.jsfgroups.com/` live without breaking.

---

## Step 1: Install Prerequisites on `Jcsms` (via Remote Desktop)
1. **PostgreSQL 16 for Windows**: Download & install from https://www.postgresql.org/download/windows/ (set a strong `postgres` password and keep default port `5432`).
2. **Node.js 20+ LTS**: Install from https://nodejs.org/.
3. **PM2 (Process Manager)** — open PowerShell as Administrator on `Jcsms`:
   ```powershell
   npm install -g pm2
   ```
4. **Cloudflare Tunnel (`cloudflared`)** — in PowerShell as Administrator:
   ```powershell
   winget install --id Cloudflare.cloudflared
   ```

---

## Step 2: Export Neon DB & Restore into Local PostgreSQL (On `Jcsms`)
*(Your live site on Vercel + Neon stays 100% online during this step.)*

Open PowerShell in the `ARC` folder on `Jcsms` (the local path mapped to `\\Jcsms\arc`) and run:
```powershell
.\scripts\migrate-from-neon.ps1 -NeonUrl "PASTE_YOUR_NEON_DATABASE_URL_HERE"
```
*(Copy `DATABASE_URL` from `D:\2 0 2 6\arc system jsf\.env` — remove `?sslmode=require...` only if `pg_dump` complains, though Neon works with `?sslmode=require`.)*

---

## Step 3: Configure `.env` & Build ARC on `Jcsms`
Create `.env` in the `ARC` folder on `Jcsms`:
```env
DATABASE_URL="postgresql://postgres:YOUR_LOCAL_PG_PASSWORD@localhost:5432/arc_jsf"
NEXTAUTH_URL="https://arcsystem.jsfgroups.com"
NEXTAUTH_SECRET="COPY_EXACT_NEXTAUTH_SECRET_FROM_LOCAL_.env"
```
*(If you use Resend email or Pusher on Vercel, copy `RESEND_API_KEY`, `PUSHER_*` from Vercel Dashboard → Settings → Environment Variables into `.env` as well.)*

Then install, generate Prisma, and build:
```powershell
npm install
npx prisma generate
npm run build
```

Start ARC 24/7 with PM2 on port `3000`:
```powershell
pm2 start npm --name "arc-jsf" -- start
pm2 save
```
*(Verify locally on `Jcsms` by opening `http://localhost:3000` in Chrome/Edge.)*

---

## Step 4: Set Up Cloudflare Tunnel & Cut Over `https://arcsystem.jsfgroups.com/`
1. Log in to Cloudflare on `Jcsms`:
   ```powershell
   cloudflared tunnel login
   ```
2. Create the tunnel:
   ```powershell
   cloudflared tunnel create arc-jsf
   ```
3. Create `C:\Users\<YourServerUser>\.cloudflared\config.yml` (replace `<TUNNEL-ID>` with the ID printed above):
   ```yaml
   tunnel: <TUNNEL-ID>
   credentials-file: C:\Users\<YourServerUser>\.cloudflared\<TUNNEL-ID>.json

   ingress:
     - hostname: arcsystem.jsfgroups.com
       service: http://localhost:3000
     - service: http_status:404
   ```
4. Install `cloudflared` as a Windows Service so it auto-starts on reboot:
   ```powershell
   cloudflared service install
   Start-Service cloudflared
   ```
5. **Final Zero-Data-Loss Sync & DNS Switch (< 2 minutes)**:
   - Briefly pause entries, re-run `.\scripts\migrate-from-neon.ps1` once more so any last-minute Neon records are captured.
   - In **Cloudflare Dashboard → `jsfgroups.com` → DNS**:
     - Delete/edit the old `arcsystem` record pointing to Vercel.
     - Route it via `cloudflared tunnel route dns arc-jsf arcsystem.jsfgroups.com` (or add CNAME `arcsystem` → `<TUNNEL-ID>.cfargotunnel.com`, Proxied ON).
   - In **Vercel Dashboard → Project → Settings → Domains**:
     - **Remove** `arcsystem.jsfgroups.com` so Vercel never serves it again.

---

## Step 5: Enable Daily Automated Backups on `Jcsms`
Open **Windows Task Scheduler** on `Jcsms` and create a daily task (e.g., 2:00 AM) running:
```powershell
powershell.exe -ExecutionPolicy Bypass -File "C:\path\to\ARC\scripts\backup-db.ps1"
```
This keeps 30 days of `pg_dump` backups in `C:\ARC-Backups` and mirrors them to `D:\Jedar-360-Daily Backup\arc-db-backups` if present.
