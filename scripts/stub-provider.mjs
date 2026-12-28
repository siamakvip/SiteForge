// Stub OpenAI-compatible provider for local E2E diagnosis of the support chat.
// Modes (POST /__mode {"mode": "..."}):
//   ok            — every model answers a valid JSON support envelope
//   reject_json   — requests WITH response_format get HTTP 400 (provider that
//                   refuses JSON mode); without response_format → ok
//   model_404     — the model name in the request gets HTTP 404 "no providers"
// Request log goes to /tmp/stub-provider.log (one line per request).
import http from "node:http";
import { appendFileSync } from "node:fs";

let mode = "ok";
const LOG = "/tmp/stub-provider.log";
const log = (line) => {
  try { appendFileSync(LOG, line + "\n"); } catch {}
};

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body);
}

const server = http.createServer((req, res) => {
  let chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const raw = Buffer.concat(chunks).toString("utf8");

    if (req.url === "/__mode" && req.method === "POST") {
      mode = (JSON.parse(raw || "{}").mode) || "ok";
      log(`MODE -> ${mode}`);
      send(res, 200, { mode });
      return;
    }

    if (req.url === "/v1/models") {
      log(`GET ${req.url}`);
      send(res, 200, { data: [{ id: "stub-builder" }, { id: "stub-support" }] });
      return;
    }

    if (req.url === "/v1/chat/completions" && req.method === "POST") {
      let body = {};
      try { body = JSON.parse(raw || "{}"); } catch {}
      const hasJsonMode = Boolean(body.response_format);
      const model = body.model || "?";
      log(`POST chat model=${model} jsonMode=${hasJsonMode} mode=${mode}`);

      if (mode === "reject_json" && hasJsonMode) {
        send(res, 400, { error: { message: "response_format is not supported for this model", type: "invalid_request_error" } });
        return;
      }
      if (mode === "support_404" && model === "stub-support") {
        send(res, 404, { error: { message: `no providers available for model ${model}`, type: "invalid_request_error" } });
        return;
      }
      if (mode === "model_404") {
        send(res, 404, { error: { message: `no providers available for model ${model}`, type: "invalid_request_error" } });
        return;
      }
      // ok — answer per model, following the support JSON contract
      const userMsg = (body.messages || []).filter((m) => m.role === "user").pop()?.content || "";
      const reply =
        model === "stub-builder"
          ? JSON.stringify({ reply: `Builder-model fallback answer to: ${String(userMsg).slice(0, 60)}`, escalate: false, reason: null, category: null })
          : JSON.stringify({ reply: `Stub support answer to: ${String(userMsg).slice(0, 60)}`, escalate: false, reason: null, category: null });
      send(res, 200, {
        id: "stub-1",
        choices: [{ index: 0, message: { role: "assistant", content: reply }, finish_reason: "stop" }],
        usage: { prompt_tokens: 42, completion_tokens: 21 },
      });
      return;
    }

    send(res, 404, { error: "unknown path" });
  });
});

server.listen(4599, "127.0.0.1", () => console.log("stub provider on 127.0.0.1:4599"));
