# 80s Trivia Night Live App

## Online Hosting (Recommended)

See **DEPLOY.md** for step-by-step instructions to put this on a free host (Render or Railway).  
Once deployed, everyone can join from any internet connection — no same-WiFi needed.

## Local Testing

1. Make sure you have Node.js installed.
2. In this folder run:
   ```
   node server.js
   ```
3. Open http://localhost:3000 on your computer.
4. Phones on the same WiFi can join via the QR code or `http://YOUR-LAPTOP-IP:3000/team`.

## Features

- Teams join via QR / link, set name + double-points round
- Answers submitted on phones at the end of each round
- Host reads answers out loud; scores update automatically
- Fuzzy matching (minor typos still count)
- One secret-word guess per team at the end of each round
- Leaderboard only on the big screen (no one sees other teams’ answers)
- Secret word: CHATTERER (bonus 12 → 10 → 8 → 6 → 4 → 2)

Happy 40th!
