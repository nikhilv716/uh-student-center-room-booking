// All three pages use this module to talk to Express.
async function requestJson(path, options) {
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error("Could not reach the booking server. Check the connection and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.error || "The booking server could not complete the request. Try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function getRooms() {
  return requestJson("/api/rooms");
}

function getRoomById(id) {
  return requestJson("/api/rooms/" + encodeURIComponent(id));
}

function getBookings() {
  return requestJson("/api/bookings");
}

function sendBooking(path, method, data) {
  return requestJson(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
}

function createBooking(data) {
  return sendBooking("/api/bookings", "POST", data);
}

function updateBooking(id, data) {
  return sendBooking("/api/bookings/" + encodeURIComponent(id), "PUT", data);
}

function deleteBooking(id) {
  return requestJson("/api/bookings/" + encodeURIComponent(id), { method: "DELETE" });
}
