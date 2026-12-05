const express = require("express");
const { randomUUID } = require("node:crypto");
const { readData, writeData } = require("../utils/jsonStore");

const router = express.Router();

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const day = new Date(value + "T00:00:00Z");
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

function validateBooking(booking, rooms) {
  if (!rooms.some((room) => room.id === booking.roomId)) return "Choose a room from the directory.";
  if (!booking.clubName || booking.clubName.length > 120) return "Enter a club name of 1 to 120 characters.";
  if (!isCalendarDate(booking.date)) return "Enter a real calendar date in YYYY-MM-DD format.";

  const clockTime = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!clockTime.test(booking.startTime) || !clockTime.test(booking.endTime)) {
    return "Enter a start and end time in HH:MM format.";
  }
  if (booking.endTime <= booking.startTime) return "Choose an end time after the start time.";
  if (booking.bookedBy.length > 120) return "Use up to 120 characters for the organizer's name.";
  if (booking.purpose.length > 1000) return "Use up to 1,000 characters for the meeting purpose.";
  return null;
}

function saveBooking(req, res) {
  const bookings = readData("bookings.json");
  const id = req.params.id;
  const index = bookings.findIndex((item) => item.id === id);
  if (id && index < 0) return res.status(404).json({ error: "Booking not found." });

  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Send a booking as a JSON object." });
  }

  const booking = { id: id || randomUUID() };
  for (const field of ["roomId", "clubName", "date", "startTime", "endTime", "purpose", "bookedBy"]) {
    const value = body[field] ?? "";
    if (typeof value !== "string") return res.status(400).json({ error: "Booking fields must contain text." });
    booking[field] = value.trim();
  }

  const error = validateBooking(booking, readData("rooms.json"));
  if (error) return res.status(400).json({ error });

  // A meeting may start at the exact minute another meeting ends.
  const conflict = bookings.some((other) =>
    other.id !== id && other.roomId === booking.roomId && other.date === booking.date &&
    booking.startTime < other.endTime && other.startTime < booking.endTime
  );
  if (conflict) {
    return res.status(409).json({ error: "This room is already booked during that time. Choose another time or room." });
  }

  if (id) bookings[index] = booking;
  else bookings.push(booking);
  writeData("bookings.json", bookings);
  res.status(id ? 200 : 201).json(booking);
}

router.get("/", (req, res) => {
  res.json(readData("bookings.json"));
});

router.post("/", saveBooking);
router.put("/:id", saveBooking);

router.delete("/:id", (req, res) => {
  const bookings = readData("bookings.json");
  const remaining = bookings.filter((item) => item.id !== req.params.id);
  if (remaining.length === bookings.length) return res.status(404).json({ error: "Booking not found." });
  writeData("bookings.json", remaining);
  res.json({ message: "Booking canceled" });
});

module.exports = router;
