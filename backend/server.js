const express = require("express");
const path = require("node:path");
const roomsRouter = require("./routes/rooms");
const bookingsRouter = require("./routes/bookings");

const app = express();
app.use(express.json());
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/api/rooms", roomsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api", (req, res) => res.status(404).json({ error: "Endpoint not found." }));
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === "entity.parse.failed") return res.status(400).json({ error: "Enter a valid JSON object." });
  if (error.type === "entity.too.large") return res.status(413).json({ error: "The request is too large." });
  console.error(error.message);
  res.status(500).json({ error: "The server could not complete the request. Please try again." });
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () => {
    console.log("Server running at http://localhost:" + server.address().port);
  });
}

module.exports = app;
