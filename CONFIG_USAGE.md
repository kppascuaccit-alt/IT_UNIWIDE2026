# Config Usage Guide

## Configuration File: `config.json`

Edit `config.json` to switch between **local testing** and **network deployment**.

### Local Testing (Default)
```json
{
  "host": "localhost",
  "port": 3000
}
```
- Run: `npm start`
- Access locally only:
  - Admin: `http://localhost:3000/admin.html`
  - Viewer: `http://localhost:3000/viewer.html`

### Network Deployment
Find your server's IP (Windows):
```powershell
ipconfig
```
Look for "IPv4 Address" (e.g., `192.168.1.100`)

Update `config.json`:
```json
{
  "host": "192.168.1.100",
  "port": 3000
}
```

- Run: `npm start`
- Access from any device on the network:
  - Admin: `http://192.168.1.100:3000/admin.html`
  - Viewer: `http://192.168.1.100:3000/viewer.html`

## How It Works

1. Server loads `config.json` on startup
2. Serves `/config.js` endpoint that injects `window.WS_URL`
3. Both HTML files load `<script src="/config.js"></script>` automatically
4. WebSocket connects to the configured host/port

**No need to edit HTML files!** Just change `config.json` and restart the server.
