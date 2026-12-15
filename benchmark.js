const fs = require("fs");
const fsp = require("fs/promises");
const zlib = require("zlib");
const path = require("path");
const { pipeline } = require("stream/promises");

const TMP = path.join(__dirname, "tmp");
const BIG = path.join(TMP, "big.log");
const BUF_GZ = path.join(TMP, "big-buffer.gz");
const STR_GZ = path.join(TMP, "big-stream.gz");

const getMemoryMb = () => (process.memoryUsage().rss / 1024 / 1024).toFixed(2);

async function generateBigFile() {
  await fsp.mkdir(TMP, { recursive: true });
  const ws = fs.createWriteStream(BIG);
  const line =
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. ".repeat(20) +
    "\n";
  const targetBytes = 55 * 1024 * 1024;
  let written = 0;
  return new Promise((resolve, reject) => {
    ws.on("error", reject);
    ws.on("finish", resolve);
    function writeMore() {
      while (written < targetBytes) {
        written += Buffer.byteLength(line);
        if (!ws.write(line)) {
          ws.once("drain", writeMore);
          return;
        }
      }
      ws.end();
    }
    writeMore();
  });
}

async function compressBuffer() {
  const memBefore = getMemoryMb();
  const t0 = Date.now();
  const data = await fsp.readFile(BIG);
  const gz = zlib.gzipSync(data);
  await fsp.writeFile(BUF_GZ, gz);
  const t1 = Date.now();
  console.log(
    `[BUFFER] time=${t1 - t0}ms, RAM before=${memBefore}MB, after=${getMemoryMb()}MB`,
  );
}

async function compressStream() {
  const memBefore = getMemoryMb();
  const t0 = Date.now();
  await pipeline(
    fs.createReadStream(BIG),
    zlib.createGzip(),
    fs.createWriteStream(STR_GZ),
  );
  const t1 = Date.now();
  console.log(
    `[STREAM] time=${t1 - t0}ms, RAM before=${memBefore}MB, after=${getMemoryMb()}MB`,
  );
}

async function main() {
  await generateBigFile();
  await compressBuffer();
  await compressStream();
  const s1 = (await fsp.stat(BUF_GZ)).size;
  const s2 = (await fsp.stat(STR_GZ)).size;
  console.log(`Sizes equal: ${s1 === s2}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
