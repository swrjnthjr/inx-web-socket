const { WebSocketServer, WebSocket } = require("ws");

const wss = new WebSocketServer({ port: 8080 });

const instruments = {
  INFY: 1500.0,
  TCS: 3850.0,
  RELIANCE: 2920.0,
  HDFCBANK: 1640.0,
};

const createTick = (symbol) => ({
  symbol,
  price: instruments[symbol],
  timestamp: Date.now(),
});

// Update prices and send only each client's subscribed topic
setInterval(() => {
  for (const symbol of Object.keys(instruments)) {
    const change = (Math.random() - 0.5) * 10;
    instruments[symbol] = Math.max(
      1,
      +(instruments[symbol] + change).toFixed(2),
    );
  }

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && client.topic) {
      client.send(JSON.stringify(createTick(client.topic)));
    }
  });
}, 1000);

wss.on("connection", (ws) => {
  ws.topic = null; // Holds at most ONE active topic per client

  ws.on("message", (raw) => {
    try {
      const { action, topic } = JSON.parse(raw);

      if (action === "subscribe" && instruments[topic] !== undefined) {
        ws.topic = topic; // Overwrites any previous subscription
        ws.send(JSON.stringify(createTick(topic))); // Send immediate tick
      }

      if (action === "unsubscribe") {
        ws.topic = null;
      }
    } catch {
      ws.send(JSON.stringify({ error: "Invalid message format" }));
    }
  });
});

console.log("Topic-based WebSocket feed running on ws://localhost:8080");
