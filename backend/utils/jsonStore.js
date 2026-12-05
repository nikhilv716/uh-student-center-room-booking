const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const dataDir = process.env.BOOKING_DATA_DIR || path.join(__dirname, "..", "data");

function readData(fileName) {
  return JSON.parse(fs.readFileSync(path.join(dataDir, fileName), "utf8"));
}

function writeData(fileName, data) {
  const destination = path.join(dataDir, fileName);
  const temporary = destination + "." + randomUUID() + ".tmp";
  // Replace the full file only after the new JSON has been written.
  try {
    fs.writeFileSync(temporary, JSON.stringify(data, null, 2) + "\n", "utf8");
    fs.renameSync(temporary, destination);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

module.exports = { readData, writeData };
