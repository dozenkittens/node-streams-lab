const path = require("path");

function resolveSafe(baseDir, filename) {
  if (typeof filename !== "string" || filename.length === 0) return null;
  if (filename !== path.basename(filename)) return null;
  const full = path.resolve(baseDir, filename);
  const base = path.resolve(baseDir);
  if (!full.startsWith(base + path.sep)) return null;
  return full;
}

module.exports = { resolveSafe };
