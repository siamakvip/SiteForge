// SiteForge — Passenger/Plesk startup file (Application Startup File).
//
// Security layout (v0.15.1): the application root lives OUTSIDE the
// web-served tree — /var/www/vhosts/<domain>/siteforge — while the Plesk
// Document Root points to /var/www/vhosts/<domain>/httpdocs/public (a
// static-only directory; it may even be empty). nginx and Passenger
// therefore never web-serve source code, .env or .git: nginx serves only
// what exists in the document root, and every other request is handled by
// this process, running from the application root.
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
