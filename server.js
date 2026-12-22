// SiteForge — Passenger/Plesk startup file (Application Startup File).
// Document Root must point to ./public (Application Root stays the project root)
// so that source code, .env and the database file are never web-served.
//
// Passenger sets PORT; we honour it and fall back to 3000.
const { createServer } = require("http");
const next = require("next");

const port = parseInt(process.env.PORT, 10) || 3000;
const hostname = process.env.HOSTNAME || "0.0.0.0";
const dev = process.env.NODE_ENV !== "production";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`SiteForge ready on http://${hostname}:${port} (dev=${dev})`);
  });
});
