// Unit tests for the 2026-12-23 production hotfixes (pure logic, no DB):
//
// 1. Truncation guard — effectiveMaxTokens clamps the admin token setting so
//    a low "Max tokens per job" can never again truncate the build/plan JSON
//    (incident: setting=3200 → finish_reason=length → AI_OUTPUT_INVALID loop).
// 2. Upload type policy — txt/md accepted, extension inference for browsers
//    that send empty/octet-stream types, unknown types still rejected.
// 3. Z.ai image request shape — size buckets valid for glm-image/cogview
//    (incident: OpenAI-only body params caused IMAGE_API_HTTP_400 on every slot).
// 4. planUserPrompt — user-uploaded reference text lands in the prompt; the
//    no-upload prompt stays byte-identical to the pre-hotfix shape.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { effectiveMaxTokens, MAX_OUTPUT_TOKENS_HARD_CAP } from "../../src/modules/ai-gateway/token-budget";
import { resolveUploadMime } from "../../src/modules/builder/upload-mime";
import { zaiSize, isZaiImageModel, openAiSize } from "../../src/modules/media/generate";
import { planUserPrompt } from "../../src/modules/ai-gateway/prompts";

describe("effectiveMaxTokens (truncation guard)", () => {
  it("raises a low admin setting to the spec floor (incident regression)", () => {
    // 3200 was the production value that bricked every build.
    assert.equal(effectiveMaxTokens(3200, "spec"), 12000);
  });

  it("keeps sane settings inside the clamp window", () => {
    assert.equal(effectiveMaxTokens(16000, "spec"), 16000);
    assert.equal(effectiveMaxTokens(200000, "spec"), 32000);
  });

  it("clamps diff calls to a narrower window", () => {
    assert.equal(effectiveMaxTokens(3200, "diff"), 4000);
    assert.equal(effectiveMaxTokens(200000, "diff"), 16000);
    assert.equal(effectiveMaxTokens(8000, "diff"), 8000);
  });

  it("falls back to 4096 baseline for missing settings before clamping", () => {
    assert.equal(effectiveMaxTokens(null, "spec"), 12000);
    assert.equal(effectiveMaxTokens(undefined, "diff"), 4096);
    assert.equal(effectiveMaxTokens(0, "spec"), 12000);
  });

  it("hard cap is within the clamp ceilings (retry bound)", () => {
    assert.equal(MAX_OUTPUT_TOKENS_HARD_CAP, 32000);
    assert.ok(effectiveMaxTokens(200000, "spec") <= MAX_OUTPUT_TOKENS_HARD_CAP);
  });
});

describe("resolveUploadMime (upload type policy)", () => {
  it("accepts txt and md by declared type (incident regression)", () => {
    assert.equal(resolveUploadMime("text/plain", "brief.txt"), "text/plain");
    assert.equal(resolveUploadMime("text/markdown", "menu.md"), "text/markdown");
  });

  it("infers txt/md from extension when the browser sends no/generic type", () => {
    assert.equal(resolveUploadMime("", "brief.txt"), "text/plain");
    assert.equal(resolveUploadMime("application/octet-stream", "notes.md"), "text/markdown");
    assert.equal(resolveUploadMime("application/octet-stream", "notes.markdown"), "text/markdown");
    assert.equal(resolveUploadMime("", "logo.png"), "image/png");
    assert.equal(resolveUploadMime("", "deck.pdf"), "application/pdf");
  });

  it("still rejects types outside the allowlist", () => {
    assert.equal(resolveUploadMime("application/msword", "file.doc"), null);
    assert.equal(resolveUploadMime("application/zip", "archive.zip"), null);
    assert.equal(resolveUploadMime("", "virus.exe"), null);
    assert.equal(resolveUploadMime("", "noext"), null);
  });

  it("keeps the allowlist in sync with the wizard ACCEPTED list", () => {
    // wizard.tsx advertises: .pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md —
    // every advertised extension must be resolvable (extension inference is
    // the real acceptance path for browsers that send no mime type).
    const advertised = [".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".txt", ".md"];
    for (const ext of advertised) {
      assert.ok(resolveUploadMime("", `file${ext}`) !== null, `missing ${ext}`);
    }
    assert.equal(resolveUploadMime("", "file.doc"), null, ".doc must not be advertised");
    assert.equal(resolveUploadMime("", "file.docx"), null, ".docx must not be advertised");
  });
});

describe("zaiSize / isZaiImageModel (Z.ai image request shape)", () => {
  it("maps slot aspects to Z.ai recommended enums", () => {
    assert.equal(zaiSize(1280, 720), "1728x960"); // wide hero
    assert.equal(zaiSize(720, 1280), "960x1728"); // tall
    assert.equal(zaiSize(800, 600), "1472x1088"); // 4:3-ish
    assert.equal(zaiSize(1000, 1000), "1280x1280"); // square
  });

  it("produces sizes valid for glm-image rules (÷32, 512–2048, ≤2^22 px)", () => {
    for (const size of [zaiSize(1280, 720), zaiSize(720, 1280), zaiSize(800, 600), zaiSize(1000, 1000)]) {
      const [w, h] = size.split("x").map(Number);
      assert.ok(w % 32 === 0 && h % 32 === 0, `${size} must be divisible by 32`);
      assert.ok(w >= 512 && w <= 2048 && h >= 512 && h <= 2048, `${size} out of range`);
      assert.ok(w * h <= 2 ** 22, `${size} exceeds pixel cap`);
    }
  });

  it("detects Z.ai image models and leaves others on the OpenAI shape", () => {
    assert.ok(isZaiImageModel("glm-image"));
    assert.ok(isZaiImageModel("cogview-4"));
    assert.ok(isZaiImageModel("cogview-3-flash"));
    assert.ok(!isZaiImageModel("gpt-image-1"));
    assert.ok(!isZaiImageModel("dall-e-3"));
  });

  it("openAiSize buckets remain for non-Z.ai providers (no regression)", () => {
    assert.equal(openAiSize(1280, 720), "1792x1024");
    assert.equal(openAiSize(1000, 1000), "1024x1024");
  });
});

describe("planUserPrompt (file-as-content)", () => {
  const intake = '{"siteName":"Cafe","pages":["home"]}';

  it("includes reference text as an authoritative block when provided", () => {
    const p = planUserPrompt(intake, null, "--- menu.txt ---\nEspresso 80k");
    assert.ok(p.includes("REFERENCE MATERIAL"), "must label the block");
    assert.ok(p.includes("Espresso 80k"), "must carry the content");
    assert.ok(p.includes('"""'));
  });

  it("omits the block entirely when no text was uploaded", () => {
    const p = planUserPrompt(intake, null, null);
    assert.ok(!p.includes("REFERENCE MATERIAL"));
  });

  it("ignores whitespace-only reference text", () => {
    const p = planUserPrompt(intake, null, "   \n  ");
    assert.ok(!p.includes("REFERENCE MATERIAL"));
  });

  it("keeps the style-reference line working alongside reference text", () => {
    const p = planUserPrompt(intake, '{"theme":"dark"}', "menu text");
    assert.ok(p.includes("Style reference"));
    assert.ok(p.includes("REFERENCE MATERIAL"));
  });
});
