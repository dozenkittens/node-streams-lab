const express = require("express");
const path = require("path");
const { resolveSafe } = require("./services/safePath");
const { streamMedia } = require("./services/streamService");
const { listFiles, buildArchive } = require("./services/archiveService");

const app = express();
const PORT = 3000;
const MEDIA_DIR = path.join(__dirname, "media");
const FILES_DIR = path.join(__dirname, "files");
const PUBLIC_DIR = path.join(__dirname, "public");

app.use(express.static(PUBLIC_DIR));

app.get("/api/media", async (req, res) => {
  try {
    res.json(await listFiles(MEDIA_DIR));
  } catch {
    res.status(500).json({ error: "Cannot read media" });
  }
});

app.get("/api/stream/:filename", async (req, res) => {
  const full = resolveSafe(MEDIA_DIR, req.params.filename);
  if (!full) return res.status(400).json({ error: "Bad filename" });
  await streamMedia(req, res, full);
});

app.get("/api/files", async (req, res) => {
  try {
    res.json(await listFiles(FILES_DIR));
  } catch {
    res.status(500).json({ error: "Cannot read files" });
  }
});

app.get("/api/archive", async (req, res) => {
  let files = req.query.files;
  if (!files) return res.status(400).json({ error: "No files" });
  if (!Array.isArray(files)) files = [files];
  if (files.length === 0) return res.status(400).json({ error: "No files" });
  await buildArchive(res, FILES_DIR, files);
});

app.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`));
