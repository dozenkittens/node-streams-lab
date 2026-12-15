const fs = require("fs");
const fsp = require("fs/promises");
const { pipeline } = require("stream/promises");
const { getMime } = require("./mime");

const CHUNK_SIZE = 1024 * 1024;

async function streamMedia(req, res, filePath) {
  let stat;
  try {
    stat = await fsp.stat(filePath);
  } catch {
    return res.status(404).json({ error: "Not found" });
  }
  const fileSize = stat.size;
  const mime = getMime(filePath);
  const rangeHeader = req.headers.range;

  if (!rangeHeader) {
    res.writeHead(200, {
      "Content-Length": fileSize,
      "Content-Type": mime,
      "Accept-Ranges": "bytes",
    });
    const stream = fs.createReadStream(filePath);
    res.on("close", () => stream.destroy());
    try {
      await pipeline(stream, res);
    } catch (e) {}
    return;
  }

  const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader);
  if (!match)
    return res.status(416).set("Content-Range", `bytes */${fileSize}`).end();

  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : start + CHUNK_SIZE - 1;
  const end = Math.min(requestedEnd, fileSize - 1);

  if (start >= fileSize || start > end) {
    return res.status(416).set("Content-Range", `bytes */${fileSize}`).end();
  }

  res.writeHead(206, {
    "Content-Range": `bytes ${start}-${end}/${fileSize}`,
    "Accept-Ranges": "bytes",
    "Content-Length": end - start + 1,
    "Content-Type": mime,
  });

  const stream = fs.createReadStream(filePath, { start, end });
  res.on("close", () => stream.destroy());
  try {
    await pipeline(stream, res);
  } catch (e) {}
}

module.exports = { streamMedia };
