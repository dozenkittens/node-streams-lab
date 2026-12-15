const fsp = require("fs/promises");
const path = require("path");
const archiver = require("archiver");

async function listFiles(dir) {
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  const result = [];
  for (const e of entries) {
    if (!e.isFile()) continue;
    const st = await fsp.stat(path.join(dir, e.name));
    result.push({ name: e.name, size: st.size });
  }
  return result;
}

async function buildArchive(res, filesDir, names) {
  const validated = [];
  for (const name of names) {
    if (name !== path.basename(name))
      return res.status(400).json({ error: "Bad filename" });
    const full = path.resolve(filesDir, name);
    if (!full.startsWith(path.resolve(filesDir) + path.sep)) {
      return res.status(400).json({ error: "Bad filename" });
    }
    try {
      const st = await fsp.stat(full);
      if (!st.isFile())
        return res.status(404).json({ error: `Not a file: ${name}` });
      validated.push({ name, full });
    } catch {
      return res.status(404).json({ error: `Not found: ${name}` });
    }
  }

  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", 'attachment; filename="bundle.zip"');

  // Обход бага версии 8.x: archiver может экспортироваться как объект { ZipArchive }
  const archiveFactory =
    typeof archiver === "function"
      ? archiver
      : archiver.ZipArchive
        ? (opts) => new archiver.ZipArchive(opts)
        : archiver.default;

  const archive = archiveFactory("zip", { zlib: { level: 9 } });

  archive.on("error", (err) => {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: "Archive error" });
    else res.end();
  });

  res.on("close", () => {
    if (!res.writableEnded) archive.abort();
  });
  archive.pipe(res);

  for (const f of validated) archive.file(f.full, { name: f.name });

  const manifest = `Created: ${new Date().toISOString()}\nFiles:\n${validated.map((f) => " - " + f.name).join("\n")}\n`;
  archive.append(manifest, { name: "manifest.txt" });

  await archive.finalize();
}

module.exports = { listFiles, buildArchive };
