# 80s Trivia Night — Online Version

This version is ready to host online so anyone can join from any internet connection (no same-WiFi needed).

## Quick Deploy to Render (Free)

1. Go to [https://render.com](https://render.com) and sign up / log in (free).
2. Click **New +** → **Web Service**.
3. Connect your GitHub (or use “Deploy from a public Git repo” / upload).
   - Easiest: create a free GitHub repo, upload these files, then connect it.
4. Settings:
   - **Name**: something like `80s-trivia-night`
   - **Runtime**: Node
   - **Build Command**: `npm install` (or leave blank if no extra packages)
   - **Start Command**: `node server.js`
   - **Instance Type**: Free
5. Click **Create Web Service**.
6. Wait a few minutes. Render will give you a public URL like:
   ```
   https://80s-trivia-night.onrender.com
   ```

## How to use once it’s live

- **Host / big screen**: open the main URL in a browser and full-screen it.
- **Teams**: open `https://YOUR-URL.onrender.com/team` (or scan the QR code that appears on the host page).
- Everyone can join from any phone/network. No local WiFi required.

## Alternative: Railway

1. Go to [https://railway.app](https://railway.app)
2. New Project → Deploy from GitHub (or upload).
3. It auto-detects Node and runs `node server.js`.
4. You get a public URL.

## Notes

- Free tiers may sleep after inactivity (first load can take ~30 seconds).
- The host token is still `host123` (change it in `server.js` if you want).
- Fuzzy matching for answers is already enabled.
- Once deployed, just share the link or QR code.

Enjoy the trivia night!
