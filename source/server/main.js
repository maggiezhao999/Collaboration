
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";

const server = createServer();
const port = process.env.PORT ?? 3000;

const wsServer = new WebSocketServer({ server });
const clients = new Map();

function sendTo(socket, data) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(data));
  }
}

function broadcastUserCount() {
  for (const client of clients.keys()) {
    sendTo(client, {
      type: "users",
      count: clients.size
    });
  }
}

wsServer.on("connection", (socket) => {
  if (clients.size >= 2) {
    socket.close(1008, "Room is full");
    return;
  }

  for (const [otherClient, text] of clients) {
    sendTo(socket, {
      type: "typing",
      text: text
    });
  }

  clients.set(socket, "");

  console.log("Client connected");
  console.log("Connected clients:", clients.size);

  broadcastUserCount();

  socket.on("message", (rawData) => {
    try {
      const data = JSON.parse(rawData.toString());

      if (
        data.type !== "typing" ||
        typeof data.text !== "string"
      ) {
        return;
      }

      const text = data.text.slice(0, 5000);

      clients.set(socket, text);

      for (const client of clients.keys()) {
        if (client !== socket) {
          sendTo(client, {
            type: "typing",
            text: text
          });
        }
      }
    } catch (error) {
      console.error(error);
    }
  });

  socket.on("close", () => {
    clients.delete(socket);

    console.log("Client disconnected");
    console.log("Connected clients:", clients.size);

    for (const client of clients.keys()) {
      sendTo(client, {
        type: "peer-left"
      });
    }

    broadcastUserCount();
  });
});

server.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
