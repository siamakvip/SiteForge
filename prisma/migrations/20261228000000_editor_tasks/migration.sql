-- Visual Editor task queue (roadmap V8): ordered EditorTask JSON list per site.
-- The preview editor collects user requests here; nothing executes until the
-- owner approves the batch run. NULL = no tasks yet.
ALTER TABLE "Site" ADD COLUMN "editorTasksJson" JSONB;
