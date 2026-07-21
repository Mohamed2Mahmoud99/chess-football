import { Router } from "express";
import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage } from "node:http";
import { Duplex } from "node:stream";
import { randomBytes } from "node:crypto";

interface Room {
  p1: WebSocket | null;
  p2: WebSocket | null;
  started: boolean;
  createdAt: number;
}

const rooms = new Map<string, Room>();

setInterval(
  () => {
    const cutoff = Date.now() - 60 * 60 * 1000;
    for (const [id, room] of rooms) {
      if (room.createdAt < cutoff) rooms.delete(id);
    }
  },
  15 * 60 * 1000,
).unref();

export const roomsRouter = Router();

roomsRouter.post("/rooms", (_req, res) => {
  const roomId = randomBytes(4).toString("hex");
  rooms.set(roomId, {
    p1: null,
    p2: null,
    started: false,
    createdAt: Date.now(),
  });
  res.json({ roomId });
});

function send(ws: WebSocket, msg: object) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

export function handleUpgrade(
  wss: WebSocketServer,
  req: IncomingMessage,
  socket: Duplex,
  head: Buffer,
) {
  const url = new URL(
    req.url ?? "/",
    `http://${req.headers.host ?? "localhost"}`,
  );
  if (!url.pathname.endsWith("/ws")) {
    socket.destroy();
    return;
  }

  const roomId = url.searchParams.get("room") ?? "";
  const player = url.searchParams.get("player") as "p1" | "p2" | null;
  const room = rooms.get(roomId);

  if (!room || (player !== "p1" && player !== "p2")) {
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    if (player === "p1") room.p1 = ws;
    else room.p2 = ws;

    if (room.p1 && room.p2 && !room.started) {
      room.started = true;
      send(room.p1, { type: "start", yourTeam: "p1" });
      send(room.p2, { type: "start", yourTeam: "p2" });
    } else {
      send(ws, { type: "waiting" });
    }

    ws.on("message", (data) => {
      try {
        const msg: unknown = JSON.parse(data.toString());
        const opponent = player === "p1" ? room.p2 : room.p1;
        if (opponent) send(opponent, msg as object);
      } catch {
        /* ignore malformed messages */
      }
    });

    ws.on("close", () => {
      if (player === "p1") room.p1 = null;
      else room.p2 = null;
      const opponent = player === "p1" ? room.p2 : room.p1;
      if (opponent) send(opponent, { type: "opponent_disconnected" });
    });
  });
}
