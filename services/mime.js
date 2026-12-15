const path = require("path");

const MAP = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

function getMime(filename) {
  return (
    MAP[path.extname(filename).toLowerCase()] || "application/octet-stream"
  );
}

module.exports = { getMime };
