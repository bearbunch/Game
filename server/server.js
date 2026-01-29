import fs from "fs";
import https from "https";
import express from "express";
import { WebSocketServer } from "ws";
import crypto from "crypto";

const app = express();
app.use(express.static("../client"));

const server = https.createServer(
  {
    cert: fs.readFileSync("./cert.pem"),
    key: fs.readFileSync("./key.pem"),
  },
  app
);

const wss = new WebSocketServer({ server });
const players = new Map();

wss.on("connection", (ws) => {
  const id = crypto.randomUUID();
  players.set(id, { x: 100, y: 100 });

  ws.send(JSON.stringify({
    type: "init",
    id,
    players: Object.fromEntries(players)
  }));

  broadcast();

  ws.on("message", (data) => {
    const msg = JSON.parse(data);
    if (msg.type === "move") {
      const p = players.get(id);
      if (p) {
        p.x += msg.dx;
        p.y += msg.dy;
        broadcast();
      }
    }
  });

  ws.on("close", () => {
    players.delete(id);
    broadcast();
  });
});

function broadcast() {
  const payload = JSON.stringify({
    type: "state",
    players: Object.fromEntries(players)
  });

  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
}

server.listen(8443, () => {
  console.log("Server running at https://localhost:8443");
});

