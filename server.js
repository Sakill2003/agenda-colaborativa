import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { store } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get('/api/config', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || ''
  });
});

app.get('/api/server-info', (_req, res) => {
  res.json({
    port: PORT,
    lanUrls: getLocalNetworkUrls(PORT),
    publicUrl: process.env.PUBLIC_URL || null
  });
});

app.get('/api/rooms/:roomId', (req, res) => {
  const room = store.getRoom(req.params.roomId);
  res.json(room);
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Map<roomId, Map<clientId, { ws, clientId, userName, userColor, editingEventId }>>
const roomsClients = new Map();

function getRoomClients(roomId) {
  if (!roomsClients.has(roomId)) {
    roomsClients.set(roomId, new Map());
  }
  return roomsClients.get(roomId);
}

function getPresenceList(roomId) {
  const clients = getRoomClients(roomId);
  return Array.from(clients.values()).map((c) => ({
    clientId: c.clientId,
    userName: c.userName,
    userColor: c.userColor,
    editingEventId: c.editingEventId || null
  }));
}

function sendJson(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastToRoom(roomId, payload, excludeClientId = null) {
  const clients = getRoomClients(roomId);
  const msg = JSON.stringify(payload);
  for (const client of clients.values()) {
    if (excludeClientId && client.clientId === excludeClientId) continue;
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(msg);
    }
  }
}

function broadcastPresence(roomId) {
  broadcastToRoom(roomId, {
    type: 'presence',
    users: getPresenceList(roomId)
  });
}

wss.on('connection', (ws) => {
  const clientId = crypto.randomUUID();
  let currentRoomId = null;

  ws.isAlive = true;
  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong' });
      return;
    }

    if (msg.type === 'join') {
      const nextRoomId = String(msg.roomId || 'general').trim().toLowerCase().slice(0, 64) || 'general';
      const userName = String(msg.userName || 'Colaborador').trim().slice(0, 40) || 'Colaborador';
      const userColor = String(msg.userColor || '#6366f1').slice(0, 20);

      if (currentRoomId && roomsClients.has(currentRoomId)) {
        roomsClients.get(currentRoomId).delete(clientId);
        broadcastPresence(currentRoomId);
      }

      currentRoomId = nextRoomId;
      const clients = getRoomClients(currentRoomId);
      clients.set(clientId, {
        ws,
        clientId,
        userName,
        userColor,
        editingEventId: null
      });

      const room = store.getRoom(currentRoomId);
      sendJson(ws, {
        type: 'init',
        clientId,
        roomId: currentRoomId,
        events: room.events,
        activity: room.activity,
        users: getPresenceList(currentRoomId)
      });

      broadcastPresence(currentRoomId);
      return;
    }

    if (!currentRoomId) return;
    const clients = getRoomClients(currentRoomId);
    const client = clients.get(clientId);
    if (!client) return;

    switch (msg.type) {
      case 'update_profile': {
        client.userName = String(msg.userName || client.userName).trim().slice(0, 40) || client.userName;
        client.userColor = String(msg.userColor || client.userColor).slice(0, 20);
        broadcastPresence(currentRoomId);
        break;
      }

      case 'editing_state': {
        client.editingEventId = msg.eventId ? String(msg.eventId) : null;
        broadcastPresence(currentRoomId);
        break;
      }

      case 'create_event': {
        if (!msg.event) return;
        const result = store.createEvent(currentRoomId, msg.event, client);
        broadcastToRoom(currentRoomId, {
          type: 'event_created',
          event: result.event,
          activity: result.activity,
          actorClientId: clientId,
          actorName: client.userName
        });
        break;
      }

      case 'update_event': {
        if (!msg.event || !msg.event.id) return;
        const result = store.updateEvent(currentRoomId, msg.event, client);
        if (!result) return;
        broadcastToRoom(currentRoomId, {
          type: 'event_updated',
          event: result.event,
          activity: result.activity,
          actorClientId: clientId,
          actorName: client.userName
        });
        break;
      }

      case 'delete_event': {
        if (!msg.eventId) return;
        const result = store.deleteEvent(currentRoomId, String(msg.eventId), client);
        if (!result) return;
        broadcastToRoom(currentRoomId, {
          type: 'event_deleted',
          eventId: result.eventId,
          activity: result.activity,
          actorClientId: clientId,
          actorName: client.userName
        });
        break;
      }
    }
  });

  ws.on('close', () => {
    if (currentRoomId && roomsClients.has(currentRoomId)) {
      const clients = roomsClients.get(currentRoomId);
      clients.delete(clientId);
      if (clients.size === 0) {
        roomsClients.delete(currentRoomId);
      } else {
        broadcastPresence(currentRoomId);
      }
    }
  });
});

// Heartbeat para limpiar conexiones caídas
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);

wss.on('close', () => clearInterval(heartbeat));

function getLocalNetworkUrls(port) {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ Agenda Colaborativa en Tiempo Real lista:`);
  console.log(`   Local:   http://localhost:${PORT}`);
  for (const url of getLocalNetworkUrls(PORT)) {
    console.log(`   Red LAN: ${url}`);
  }
  console.log('');
});
