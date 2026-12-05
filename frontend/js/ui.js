function setNotice(element, message, tone = "") {
  element.textContent = message;
  element.dataset.tone = tone;
}

function foodPolicy(room) {
  return room.foodAllowed ? "Food allowed" : "No food";
}

// These are Houston wall-clock values. Display the stored date and hour in every browser.
function formatDay(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" })
    .format(new Date(value + "T12:00:00Z"));
}

function formatTime(value) {
  const [hour, minute] = value.split(":");
  const number = Number(hour);
  return (number % 12 || 12) + ":" + minute + (number < 12 ? " AM" : " PM");
}

function timeRange(booking) {
  return formatTime(booking.startTime) + " – " + formatTime(booking.endTime);
}
