// Custom Next.js server with Socket.IO attached for the collaborative whiteboard.
const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOST || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// In-memory state per whiteboard room. Strokes are also persisted to DB on disconnect
// via /api/whiteboard/save, so refreshing keeps prior drawings.
const rooms = new Map(); // sessionId -> { strokes: [], users: Set }

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(server, {
    path: "/api/socket",
    cors: { origin: "*", methods: ["GET", "POST"] },
  });

  io.on("connection", (socket) => {
    const { sessionId, role, name } = socket.handshake.query;
    if (!sessionId) {
      socket.disconnect();
      return;
    }
    const roomId = String(sessionId);
    socket.join(roomId);

    if (!rooms.has(roomId)) rooms.set(roomId, { strokes: [], users: new Map() });
    const room = rooms.get(roomId);
    room.users.set(socket.id, { role: String(role || "guest"), name: String(name || "Guest") });

    socket.emit("init", { strokes: room.strokes });
    io.to(roomId).emit("presence", Array.from(room.users.values()));

    socket.on("stroke", (stroke) => {
      room.strokes.push(stroke);
      socket.to(roomId).emit("stroke", stroke);
    });

    socket.on("clear", () => {
      room.strokes = [];
      io.to(roomId).emit("clear");
    });

    socket.on("cursor", (pos) => {
      socket.to(roomId).emit("cursor", { id: socket.id, ...pos });
    });

    socket.on("hydrate", (strokes) => {
      // Initial hydration from server-persisted strokes when room is empty.
      if (room.strokes.length === 0 && Array.isArray(strokes)) {
        room.strokes = strokes;
      }
    });

    socket.on("disconnect", () => {
      room.users.delete(socket.id);
      io.to(roomId).emit("presence", Array.from(room.users.values()));
      if (room.users.size === 0) {
        // Keep strokes in memory briefly; cleanup after 10 minutes of inactivity.
        setTimeout(() => {
          if (rooms.get(roomId)?.users.size === 0) rooms.delete(roomId);
        }, 10 * 60 * 1000);
      }
    });
  });

  server.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});
