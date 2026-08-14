import { createServer } from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { registerSocketHandlers } from "./socket/index.js";
import { startInactivityReaper } from "./inactivityReaper.js";

const PORT = Number(process.env.PORT ?? 3001);

const app = createApp();
const httpServer = createServer(app);

// Origin left permissive: this runs locally/LAN for now, no auth or sensitive
// data is at stake, and the join origin (LAN IP or tunnel host) varies per session.
const io = new Server(httpServer, {
  cors: { origin: true, methods: ["GET", "POST"] },
});

registerSocketHandlers(io);
startInactivityReaper(io);

httpServer.listen(PORT, () => {
  console.log(`Ticket to Ride server listening on http://localhost:${PORT}`);
});
