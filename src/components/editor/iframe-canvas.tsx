"use client";

// Iframe canvas (roadmap V8): bundle-engine sites serve BUILT html — the
// editor shows the REAL preview pages inside an iframe and talks to the
// serve-time bridge script (modules/editor/bridge.ts) over postMessage.
// Selections arrive as structural descriptors (tag + dominant text) and are
// resolved against the spec by the task runner — never as raw coordinates.

import { useEffect, useRef } from "react";

export type IframeSelection = {
  descriptor: { tag: string; textSnippet: string };
  viewport: { x: number; y: number };
};

/** Double-click carries the PRECISE clicked text on top of the structural
 *  descriptor so the parent can resolve the exact prop (inline edit). */
export type IframeDoubleClick = {
  descriptor: { tag: string; textSnippet: string };
  clickText: string;
  viewport: { x: number; y: number };
};

export function IframeCanvas({
  src,
  tool,
  reloadKey,
  markersClearedAt,
  onSelect,
  onDoubleClick,
  onMarker,
}: {
  src: string;
  tool: "select" | "marker" | "off";
  reloadKey: number;
  /** Bump to clear the bridge's marker pins (after queueing the note). */
  markersClearedAt: number;
  onSelect: (sel: IframeSelection) => void;
  onDoubleClick: (sel: IframeDoubleClick) => void;
  onMarker: (num: number, note: string, sel: IframeSelection) => void;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const toolRef = useRef(tool);
  useEffect(() => {
    toolRef.current = tool;
  }, [tool]);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      const data = ev.data as { source?: string; type?: string; descriptor?: { tag: string; textSnippet: string }; viewport?: { x: number; y: number }; num?: number; note?: string; clickText?: string } | null;
      if (!data || data.source !== "sf-editor-bridge") return;
      const sel: IframeSelection = {
        descriptor: data.descriptor ?? { tag: "div", textSnippet: "" },
        viewport: data.viewport ?? { x: 0, y: 0 },
      };
      if (data.type === "sf:select") onSelect(sel);
      if (data.type === "sf:marker") onMarker(data.num ?? 0, data.note ?? "", sel);
      if (data.type === "sf:dblclick") {
        onDoubleClick({
          descriptor: data.descriptor ?? { tag: "div", textSnippet: "" },
          clickText: data.clickText ?? "",
          viewport: data.viewport ?? { x: 0, y: 0 },
        });
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onSelect, onMarker, onDoubleClick]);

  // Push the current tool into the iframe whenever it changes or reloads.
  useEffect(() => {
    const mode = tool === "off" ? "none" : tool;
    try {
      frameRef.current?.contentWindow?.postMessage({ target: "sf-editor-bridge", type: "sf:mode", mode }, "*");
    } catch {
      /* iframe not ready — the bridge defaults to select */
    }
  }, [tool, reloadKey]);

  useEffect(() => {
    if (markersClearedAt === 0) return;
    try {
      frameRef.current?.contentWindow?.postMessage({ target: "sf-editor-bridge", type: "sf:clear" }, "*");
    } catch {
      /* noop */
    }
  }, [markersClearedAt]);

  return (
    <iframe
      ref={frameRef}
      key={reloadKey}
      src={src}
      title="site preview"
      onLoad={() => {
        const mode = toolRef.current === "off" ? "none" : toolRef.current;
        try {
          frameRef.current?.contentWindow?.postMessage({ target: "sf-editor-bridge", type: "sf:mode", mode }, "*");
        } catch {
          /* noop */
        }
      }}
      className="h-full w-full border-0 bg-white"
    />
  );
}
