const WebSocket = require('ws');
const express = require('express');
const fs = require('fs');
const path = require('path');
const http = require('http');

const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const PORT = config.port || process.env.PORT || 3000;
const STATE_FILE = path.join(__dirname, 'state.json');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Serve static files (HTML, CSS, etc.)
app.use(express.static(__dirname));

// Serve /config.js endpoint for clients to connect to right WebSocket URL
app.get('/config.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  const wsProtocol = req.protocol === 'https' ? 'wss' : 'ws';
  const wsUrl = `${wsProtocol}://${config.host}:${PORT}`;
  res.send(`window.WS_URL = '${wsUrl}';`);
});

let state = {};

function loadState(){
  try{
    if(fs.existsSync(STATE_FILE)){
      const txt = fs.readFileSync(STATE_FILE,'utf8');
      state = JSON.parse(txt || '{}');
    }
  }catch(err){
    console.error('Failed to load state:', err);
    state = {};
  }
}

function saveState(){
  try{
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  }catch(err){
    console.error('Failed to save state:', err);
  }
}

loadState();

wss.on('connection', ws => {
  // send current state to new client
  try{ ws.send(JSON.stringify({ type: 'full', data: state })); }catch(e){}

  ws.on('message', message => {
    try {
      const msg = JSON.parse(message.toString());

      if (msg.type === 'request') {
        ws.send(JSON.stringify({ type: 'full', data: state }));
      } else if (msg.type === 'full') {
        // Replace server state and broadcast full to all clients
        state = msg.data || {};
        saveState();
        const out = JSON.stringify({ type: 'full', data: state });
        wss.clients.forEach(c => {
          if (c.readyState === WebSocket.OPEN) c.send(out);
        });
      } else if (msg.type === 'patch') {
        // merge patch into state shallowly
        const patch = msg.data || {};
        for (const k of Object.keys(patch)) state[k] = patch[k];
        saveState();
        const out = JSON.stringify({ type: 'full', data: state });
        wss.clients.forEach(c => {
          if (c.readyState === WebSocket.OPEN) c.send(out);
        });
      }
    } catch (err) {
      console.error('Failed to handle message', err);
    }
  });
});

// Periodically persist state in case many small updates occur
setInterval(saveState, 5000);

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`WebSocket endpoint: ws://${config.host}:${PORT}`);
  console.log(`Admin: http://localhost:${PORT}/admin.html`);
  console.log(`Viewer: http://localhost:${PORT}/viewer.html`);
});
