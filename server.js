// SiteForge — Passenger/Plesk startup file (Application Startup File).
//
// Security layout (v0.15.2): the application root lives outside the legacy
// web root — /var/www/vhosts/<domain>/siteforge — while the Plesk Document
// Root points to public/ INSIDE it (the Plesk Node.js panel requires the
// Document Root to be inside the Application Root). The app root is mode
// 711 — traverse-only: nginx can descend into public/ to serve static
// files but cannot list the app root or read anything else. Source code,
// .env and .git are therefore never web-served; every other request is
// handled by this process, running from the application root.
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
