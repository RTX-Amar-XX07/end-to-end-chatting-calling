const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "messages.json");
const PORT_FILE = path.join(ROOT, ".server-port");
const LOG_FILE = path.join(ROOT, "server-runtime.log");
const START_PORT = Number(process.env.PORT || 3000);
const MAX_MESSAGES = 5000;

const defaultRooms = [
  {
    id: "general",
    type: "room",
    name: "Lounge",
    description: "Main room",
    accent: "#0f766e"
  },
  {
    id: "friends",
    type: "room",
    name: "Friends",
    description: "Social updates",
    accent: "#2563eb"
  },
  {
    id: "files",
    type: "room",
    name: "Files",
    description: "Shared notes",
    accent: "#b45309"
  }
];

fs.mkdirSync(DATA_DIR, { recursive: true });

let db = loadDb();
const clients = new Map();
let saveTimer = null;

function logLine(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try {
    fs.appendFileSync(LOG_FILE, line);
  } catch {
    // Logging must never stop the chat server.
  }
}

process.on("uncaughtException", (error) => {
  logLine(`uncaughtException: ${error.stack || error.message}`);
  process.exit(1);
});

process.on("unhandledRejection", (error) => {
  logLine(`unhandledRejection: ${error?.stack || error}`);
});

process.on("exit", (code) => {
  logLine(`exit: ${code}`);
});

function loadDb() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      rooms: Array.isArray(parsed.rooms) && parsed.rooms.length ? parsed.rooms : defaultRooms,
      messages: Array.isArray(parsed.messages) ? parsed.messages.slice(-MAX_MESSAGES) : []
    };
  } catch {
    return { rooms: defaultRooms, messages: [] };
  }
}

function saveDbSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const payload = JSON.stringify(db, null, 2);
    fs.writeFile(DATA_FILE, payload, (error) => {
      if (error) console.error("Unable to save messages:", error.message);
    });
  }, 200);
}

function safeString(value, max = 2000) {
  return String(value ?? "").replace(/\u0000/g, "").slice(0, max);
}

function safeId(value) {
  const id = safeString(value, 96);
  return /^[a-zA-Z0-9:_-]{3,96}$/.test(id) ? id : crypto.randomUUID();
}

function publicUser(client) {
  return {
    id: client.id,
    name: client.name,
    color: client.color,
    about: client.about,
    online: true,
    lastSeen: Date.now()
  };
}

function isDm(roomId) {
  return roomId.startsWith("dm:");
}

function dmMembers(roomId) {
  if (!isDm(roomId)) return null;
  return roomId.slice(3).split(":").filter(Boolean);
}

function canSeeRoom(userId, roomId) {
  const members = dmMembers(roomId);
  return !members || members.includes(userId);
}

function visibleMessagesFor(userId) {
  return db.messages.filter((message) => canSeeRoom(userId, message.roomId)).slice(-800);
}

function roomRecipients(roomId) {
  const members = dmMembers(roomId);
  if (members) return members.map((id) => clients.get(id)).filter(Boolean);
  return [...clients.values()].filter((client) => client.ready);
}

function send(client, payload) {
  if (!client || client.socket.destroyed) return;
  try {
    client.socket.write(encodeFrame(JSON.stringify(payload)));
  } catch {
    closeClient(client);
  }
}

function broadcast(payload, exceptId = null) {
  for (const client of clients.values()) {
    if (client.ready && client.id !== exceptId) send(client, payload);
  }
}

function broadcastPresence() {
  broadcast({
    type: "presence:update",
    users: [...clients.values()].filter((client) => client.ready).map(publicUser)
  });
}

function deliverToRoom(roomId, payload, exceptId = null) {
  for (const client of roomRecipients(roomId)) {
    if (client.id !== exceptId) send(client, payload);
  }
}

function findMessage(roomId, messageId) {
  return db.messages.find((message) => message.roomId === roomId && message.id === messageId);
}

function addMessage(client, payload) {
  const roomId = safeId(payload.roomId || "general");
  if (!canSeeRoom(client.id, roomId)) return;

  const message = {
    id: crypto.randomUUID(),
    roomId,
    senderId: client.id,
    senderName: client.name,
    senderColor: client.color,
    body: safeString(payload.body, 12000),
    encrypted: Boolean(payload.encrypted),
    iv: safeString(payload.iv, 256),
    salt: safeString(payload.salt, 256),
    kind: safeString(payload.kind || "text", 32),
    file: payload.file
      ? {
          id: safeString(payload.file.id, 96),
          name: safeString(payload.file.name, 240),
          size: Number(payload.file.size || 0),
          type: safeString(payload.file.type, 160)
        }
      : null,
    replyTo: safeString(payload.replyTo, 96),
    createdAt: Date.now(),
    editedAt: null,
    deletedAt: null,
    reactions: {},
    readBy: { [client.id]: Date.now() },
    starredBy: {}
  };

  db.messages.push(message);
  db.messages = db.messages.slice(-MAX_MESSAGES);
  saveDbSoon();
  deliverToRoom(roomId, { type: "message:new", message });
}

function updateMessage(client, payload) {
  const roomId = safeId(payload.roomId || "general");
  const message = findMessage(roomId, safeString(payload.messageId, 96));
  if (!message || message.senderId !== client.id || message.deletedAt) return;

  message.body = safeString(payload.body, 12000);
  message.encrypted = Boolean(payload.encrypted);
  message.iv = safeString(payload.iv, 256);
  message.salt = safeString(payload.salt, 256);
  message.editedAt = Date.now();
  saveDbSoon();
  deliverToRoom(roomId, { type: "message:update", message });
}

function deleteMessage(client, payload) {
  const roomId = safeId(payload.roomId || "general");
  const message = findMessage(roomId, safeString(payload.messageId, 96));
  if (!message || message.senderId !== client.id) return;

  message.body = "";
  message.deletedAt = Date.now();
  message.editedAt = Date.now();
  saveDbSoon();
  deliverToRoom(roomId, { type: "message:update", message });
}

function reactToMessage(client, payload) {
  const roomId = safeId(payload.roomId || "general");
  const message = findMessage(roomId, safeString(payload.messageId, 96));
  const emoji = safeString(payload.emoji, 12);
  if (!message || !canSeeRoom(client.id, roomId) || !emoji) return;

  message.reactions ||= {};
  message.reactions[emoji] ||= [];
  const set = new Set(message.reactions[emoji]);
  if (set.has(client.id)) set.delete(client.id);
  else set.add(client.id);
  message.reactions[emoji] = [...set];
  saveDbSoon();
  deliverToRoom(roomId, {
    type: "message:reaction",
    roomId,
    messageId: message.id,
    reactions: message.reactions
  });
}

function starMessage(client, payload) {
  const roomId = safeId(payload.roomId || "general");
  const message = findMessage(roomId, safeString(payload.messageId, 96));
  if (!message || !canSeeRoom(client.id, roomId)) return;

  message.starredBy ||= {};
  if (message.starredBy[client.id]) delete message.starredBy[client.id];
  else message.starredBy[client.id] = Date.now();
  saveDbSoon();
  send(client, { type: "message:update", message });
}

function markRead(client, payload) {
  const roomId = safeId(payload.roomId || "general");
  if (!canSeeRoom(client.id, roomId)) return;

  const now = Date.now();
  let changed = false;
  for (const message of db.messages) {
    if (message.roomId === roomId && message.senderId !== client.id) {
      message.readBy ||= {};
      if (!message.readBy[client.id]) {
        message.readBy[client.id] = now;
        changed = true;
      }
    }
  }
  if (changed) {
    saveDbSoon();
    deliverToRoom(roomId, { type: "room:read", roomId, userId: client.id, at: now }, client.id);
  }
}

function forwardToTarget(client, payload, type) {
  const to = safeString(payload.to, 96);
  const target = clients.get(to);
  if (!target || !target.ready) {
    send(client, { type: "peer:unavailable", to, reason: "offline" });
    return;
  }
  send(target, { ...payload, type, from: publicUser(client) });
}

function handleMessage(client, raw) {
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }

  switch (payload.type) {
    case "hello": {
      const requestedId = safeId(payload.id);
      if (requestedId !== client.id) {
        clients.delete(client.id);
        const existing = clients.get(requestedId);
        if (existing) closeClient(existing, "Profile opened in another tab");
        client.id = requestedId;
        clients.set(client.id, client);
      }
      client.name = safeString(payload.name || "Guest", 48);
      client.color = /^#[0-9a-fA-F]{6}$/.test(payload.color) ? payload.color : "#0f766e";
      client.about = safeString(payload.about || "Available", 90);
      client.ready = true;
      send(client, {
        type: "init",
        self: publicUser(client),
        rooms: db.rooms,
        users: [...clients.values()].filter((item) => item.ready).map(publicUser),
        messages: visibleMessagesFor(client.id)
      });
      broadcastPresence();
      break;
    }
    case "profile:update": {
      client.name = safeString(payload.name || client.name, 48);
      client.color = /^#[0-9a-fA-F]{6}$/.test(payload.color) ? payload.color : client.color;
      client.about = safeString(payload.about || client.about, 90);
      broadcastPresence();
      break;
    }
    case "message:create":
      addMessage(client, payload);
      break;
    case "message:update":
      updateMessage(client, payload);
      break;
    case "message:delete":
      deleteMessage(client, payload);
      break;
    case "message:react":
      reactToMessage(client, payload);
      break;
    case "message:star":
      starMessage(client, payload);
      break;
    case "room:read":
      markRead(client, payload);
      break;
    case "typing":
      if (canSeeRoom(client.id, safeId(payload.roomId || "general"))) {
        deliverToRoom(
          safeId(payload.roomId || "general"),
          {
            type: "typing",
            roomId: safeId(payload.roomId || "general"),
            userId: client.id,
            name: client.name,
            active: Boolean(payload.active)
          },
          client.id
        );
      }
      break;
    case "call:invite":
      forwardToTarget(client, payload, "call:invite");
      break;
    case "call:accept":
      forwardToTarget(client, payload, "call:accept");
      break;
    case "call:decline":
      forwardToTarget(client, payload, "call:decline");
      break;
    case "call:end":
      forwardToTarget(client, payload, "call:end");
      break;
    case "file:offer":
      forwardToTarget(client, payload, "file:offer");
      break;
    case "file:accept":
      forwardToTarget(client, payload, "file:accept");
      break;
    case "file:decline":
      forwardToTarget(client, payload, "file:decline");
      break;
    case "rtc:signal":
      forwardToTarget(client, payload, "rtc:signal");
      break;
    default:
      break;
  }
}

function closeClient(client, reason = "Closed") {
  if (!client) return;
  clients.delete(client.id);
  try {
    const closeCode = Buffer.alloc(2);
    closeCode.writeUInt16BE(1000);
    client.socket.end(encodeFrame(closeCode, 8));
  } catch {
    client.socket.destroy();
  }
  broadcastPresence();
}

function serveStatic(request, response) {
  const requestUrl = new URL(request.url, "http://localhost");
  const pathname = decodeURIComponent(requestUrl.pathname);
  const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const fullPath = path.normalize(path.join(PUBLIC_DIR, relative));

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(fullPath, (error, content) => {
    if (error) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }

    response.writeHead(200, {
      "content-type": contentType(fullPath),
      "cache-control": "no-store"
    });
    response.end(content);
  });
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return (
    {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "application/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".svg": "image/svg+xml; charset=utf-8",
      ".ico": "image/x-icon"
    }[ext] || "application/octet-stream"
  );
}

function websocketAccept(key) {
  return crypto
    .createHash("sha1")
    .update(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")
    .digest("base64");
}

function encodeFrame(data, opcode = 1) {
  const payload = Buffer.isBuffer(data) ? data : Buffer.from(String(data));
  const length = payload.length;
  let header;

  if (length < 126) {
    header = Buffer.alloc(2);
    header[1] = length;
  } else if (length < 65536) {
    header = Buffer.alloc(4);
    header[1] = 126;
    header.writeUInt16BE(length, 2);
  } else {
    header = Buffer.alloc(10);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(length), 2);
  }

  header[0] = 0x80 | opcode;
  return Buffer.concat([header, payload]);
}

function attachWebSocket(socket, onText, onClose) {
  let buffer = Buffer.alloc(0);

  socket.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 2) {
      const first = buffer[0];
      const second = buffer[1];
      const opcode = first & 0x0f;
      const masked = (second & 0x80) !== 0;
      let length = second & 0x7f;
      let offset = 2;

      if (length === 126) {
        if (buffer.length < offset + 2) return;
        length = buffer.readUInt16BE(offset);
        offset += 2;
      } else if (length === 127) {
        if (buffer.length < offset + 8) return;
        length = Number(buffer.readBigUInt64BE(offset));
        offset += 8;
      }

      const mask = masked ? buffer.subarray(offset, offset + 4) : null;
      if (masked) offset += 4;
      if (buffer.length < offset + length) return;

      let payload = buffer.subarray(offset, offset + length);
      buffer = buffer.subarray(offset + length);

      if (masked) {
        const output = Buffer.alloc(payload.length);
        for (let index = 0; index < payload.length; index += 1) {
          output[index] = payload[index] ^ mask[index % 4];
        }
        payload = output;
      }

      if (opcode === 0x8) {
        socket.end(encodeFrame("", 0x8));
        onClose();
        return;
      }
      if (opcode === 0x9) socket.write(encodeFrame(payload, 0xA));
      if (opcode === 0x1) onText(payload.toString("utf8"));
    }
  });

  socket.on("close", onClose);
  socket.on("error", onClose);
}

function startServer(port) {
  const server = http.createServer(serveStatic);

  server.on("upgrade", (request, socket) => {
    const requestUrl = new URL(request.url, "http://localhost");
    if (requestUrl.pathname !== "/ws") {
      socket.destroy();
      return;
    }

    const key = request.headers["sec-websocket-key"];
    if (!key) {
      socket.destroy();
      return;
    }

    socket.write(
      [
        "HTTP/1.1 101 Switching Protocols",
        "Upgrade: websocket",
        "Connection: Upgrade",
        `Sec-WebSocket-Accept: ${websocketAccept(key)}`,
        "",
        ""
      ].join("\r\n")
    );

    const client = {
      id: crypto.randomUUID(),
      name: "Guest",
      color: "#0f766e",
      about: "Available",
      ready: false,
      socket
    };
    clients.set(client.id, client);

    let closed = false;
    attachWebSocket(
      socket,
      (text) => handleMessage(client, text),
      () => {
        if (closed) return;
        closed = true;
        clients.delete(client.id);
        broadcastPresence();
      }
    );
  });

  server.on("error", (error) => {
    logLine(`listen error on ${port}: ${error.code || error.message}`);
    if (error.code === "EADDRINUSE" && port < START_PORT + 20) {
      startServer(port + 1);
      return;
    }
    console.error(error);
    process.exit(1);
  });

  server.listen(port, () => {
    fs.writeFileSync(PORT_FILE, String(port));
    logLine(`listening: http://localhost:${port}`);
    console.log(`Pulse Chat running at http://localhost:${port}`);
  });
}

startServer(START_PORT);
