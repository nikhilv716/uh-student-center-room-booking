const { after, before, beforeEach, test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

let folder;
let bookingFile;
let server;
let base;
const previousDataDir = process.env.BOOKING_DATA_DIR;
const meeting = {
  roomId: "r1", clubName: "Chess Club", date: "2028-02-29",
  startTime: "09:00", endTime: "10:00", purpose: "Weekly meeting"
};

before(async () => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "student-center-test-"));
  bookingFile = path.join(folder, "bookings.json");
  fs.copyFileSync(path.join(__dirname, "../backend/data/rooms.json"), path.join(folder, "rooms.json"));
  process.env.BOOKING_DATA_DIR = folder;
  const app = require("../backend/server");
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port + "/api";
});

beforeEach(() => fs.writeFileSync(bookingFile, "[]\n"));

after(async () => {
  if (server) {
    const closed = once(server, "close");
    server.close();
    server.closeIdleConnections?.();
    await closed;
  }
  if (previousDataDir === undefined) delete process.env.BOOKING_DATA_DIR;
  else process.env.BOOKING_DATA_DIR = previousDataDir;
  if (folder) fs.rmSync(folder, { recursive: true, force: true });
});

async function request(method, route, data) {
  const options = { method, headers: { "Content-Type": "application/json" } };
  if (data !== undefined) options.body = JSON.stringify(data);
  const response = await fetch(base + route, options);
  return { status: response.status, body: await response.json() };
}

function onDisk() {
  return JSON.parse(fs.readFileSync(bookingFile, "utf8"));
}

test("lists the catalog and looks up individual rooms", async () => {
  const catalog = await request("GET", "/rooms");
  assert.equal(catalog.status, 200);
  assert.equal(catalog.body.length, 5);
  assert.deepEqual((await request("GET", "/rooms/r1")).body, catalog.body[0]);
  assert.equal((await request("GET", "/rooms/missing")).status, 404);
});

test("creates, persists, lists and cancels a booking", async () => {
  const saved = await request("POST", "/bookings", { ...meeting, clubName: "  Chess Club ", bookedBy: "Sam" });
  assert.equal(saved.status, 201);
  assert.ok(saved.body.id);
  assert.equal(saved.body.clubName, "Chess Club");
  assert.equal(saved.body.bookedBy, "Sam");
  assert.deepEqual(onDisk(), [saved.body]);
  assert.deepEqual((await request("GET", "/bookings")).body, [saved.body]);
  const url = "/bookings/" + saved.body.id;
  assert.equal((await request("DELETE", url)).status, 200);
  assert.deepEqual(onDisk(), []);
  assert.equal((await request("DELETE", url)).status, 404);
});

test("rejects missing fields, invalid dates, invalid times and unknown rooms without changing the file", async () => {
  for (const change of [
    { clubName: "  " }, { roomId: "missing" }, { date: "2027-02-29" }, { date: "2028-04-31" },
    { date: "02/29/2028" }, { startTime: "24:00" }, { endTime: "10:60" }, { endTime: "09:00" },
    { endTime: "08:59" }, { startTime: null }, { clubName: 7 }, { purpose: {} }
  ]) {
    const result = await request("POST", "/bookings", { ...meeting, ...change });
    assert.equal(result.status, 400, JSON.stringify(change));
    assert.ok(result.body.error);
  }
  assert.equal((await request("POST", "/bookings", {})).status, 400);
  assert.deepEqual(onDisk(), []);
});

test("blocks every kind of overlap and allows adjacent slots, other rooms and other dates", async () => {
  await request("POST", "/bookings", meeting);
  for (const [startTime, endTime] of [
    ["09:00", "10:00"], ["08:30", "09:01"], ["09:59", "10:30"], ["09:10", "09:50"], ["08:00", "11:00"]
  ]) {
    const result = await request("POST", "/bookings", { ...meeting, startTime, endTime });
    assert.equal(result.status, 409);
  }
  for (const change of [
    { startTime: "08:00", endTime: "09:00" }, { startTime: "10:00", endTime: "11:00" },
    { roomId: "r2" }, { date: "2028-03-01" }
  ]) {
    assert.equal((await request("POST", "/bookings", { ...meeting, ...change })).status, 201);
  }
  assert.equal(onDisk().length, 5);
});

test("edits a booking in place and preserves it after a conflicting update", async () => {
  const first = await request("POST", "/bookings", meeting);
  const url = "/bookings/" + first.body.id;
  const edited = await request("PUT", url, { ...meeting, clubName: "Debate Club" });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.id, first.body.id);
  assert.equal(edited.body.clubName, "Debate Club");
  await request("POST", "/bookings", { ...meeting, startTime: "10:00", endTime: "11:00" });
  const beforeEdit = onDisk();
  assert.equal((await request("PUT", url, { ...meeting, endTime: "10:15" })).status, 409);
  assert.deepEqual(onDisk(), beforeEdit);
  assert.equal((await request("PUT", "/bookings/missing", meeting)).status, 404);
});

test("simultaneous requests cannot double-book a room or overwrite other reservations", async () => {
  const repeated = await Promise.all(Array.from({ length: 6 }, () => request("POST", "/bookings", meeting)));
  assert.equal(repeated.filter((r) => r.status === 201).length, 1);
  assert.equal(repeated.filter((r) => r.status === 409).length, 5);
  const others = await Promise.all(["r2", "r3", "r4", "r5"].map((roomId) =>
    request("POST", "/bookings", { ...meeting, roomId })));
  assert.ok(others.every((r) => r.status === 201));
  assert.equal(new Set(onDisk().map((item) => item.id)).size, 5);
});

test("reads and edits older bookings that omit optional fields", async () => {
  const older = { id: "1735689600000", ...meeting };
  delete older.purpose;
  fs.writeFileSync(bookingFile, JSON.stringify([older]));
  assert.deepEqual((await request("GET", "/bookings")).body, [older]);
  const updated = await request("PUT", "/bookings/" + older.id, { ...older, bookedBy: "Taylor" });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.purpose, "");
  assert.equal(updated.body.bookedBy, "Taylor");
  assert.deepEqual(onDisk(), [updated.body]);
});
