// Media module — shared types for the image pipeline.
// The Asset library has three source kinds:
//   AI    — text-to-image via the AI gateway (the primary source since the
//           Dec 2026 pivot; stock APIs proved unreliable — see ROADMAP §1.5)
//   UPLOAD — site owner uploads (store ready, UI wiring next)
//   STOCK — legacy rows from the retired Openverse/Pixabay adapters; they
//           remain valid and served, but no new stock assets are created.

/** Asset row shape returned to the UI (never leaks file paths). */
export type AssetView = {
  id: string;
  source: string;
  provider: string | null;
  url: string; // /api/media/<id>
  thumbUrl: string; // remote thumb for stock, url for the rest
  title: string | null;
  altText: string | null;
  photographer: string | null;
  license: string | null;
  licenseUrl: string | null;
  attribution: string | null;
  width: number | null;
  height: number | null;
  tags: string[];
  prompt: string | null;
  size: number;
  createdAt: string;
};
