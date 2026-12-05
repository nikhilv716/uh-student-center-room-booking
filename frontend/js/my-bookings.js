const list = document.getElementById("bookings-list");
const state = document.getElementById("bookings-state");
const retry = document.getElementById("retry-list");
const notice = document.getElementById("bookings-status");
const dialog = document.getElementById("cancel-dialog");
const template = document.getElementById("booking-template");
const params = new URLSearchParams(location.search);
let pendingBooking = null;
let canceling = false;

function openCancellation(booking, roomName) {
  pendingBooking = booking;
  document.getElementById("cancel-summary").textContent = booking.clubName + " will give up " +
    roomName + " on " + formatDay(booking.date) + " from " + timeRange(booking) + ".";
  setNotice(document.getElementById("cancel-error"), "");
  dialog.showModal();
}

function bookingCard(booking, roomName) {
  const card = template.content.firstElementChild.cloneNode(true);
  const tile = card.querySelector("time");
  tile.dateTime = booking.date;
  tile.setAttribute("aria-label", formatDay(booking.date));
  tile.querySelector(".tile-month").textContent = formatDay(booking.date, { month: "short" });
  tile.querySelector(".tile-day").textContent = booking.date.slice(-2);
  tile.querySelector(".tile-year").textContent = booking.date.slice(0, 4);
  card.querySelector(".booking-club").textContent = booking.clubName;
  card.querySelector(".booking-place").textContent = roomName + " · " + timeRange(booking) + " CT";
  const organizer = card.querySelector(".booking-organizer");
  organizer.hidden = !booking.bookedBy;
  if (booking.bookedBy) organizer.textContent = "Booked by " + booking.bookedBy;
  const purpose = card.querySelector(".booking-purpose");
  purpose.hidden = !booking.purpose;
  purpose.textContent = booking.purpose || "";

  const edit = card.querySelector(".edit-link");
  edit.href = "booking.html?edit=" + encodeURIComponent(booking.id);
  edit.setAttribute("aria-label", "Edit booking for " + booking.clubName);
  const cancel = card.querySelector(".cancel-link");
  cancel.dataset.id = booking.id;
  cancel.setAttribute("aria-label", "Cancel booking for " + booking.clubName);
  cancel.addEventListener("click", () => openCancellation(booking, roomName));
  return card;
}

function showListState(title, message, allowRetry) {
  state.hidden = false;
  document.getElementById("bookings-state-title").textContent = title;
  document.getElementById("bookings-state-text").textContent = message;
  retry.hidden = !allowRetry;
}

async function renderBookings() {
  retry.disabled = true;
  try {
    const [bookings, rooms] = await Promise.all([getBookings(), getRooms()]);
    const names = new Map(rooms.map((room) => [room.id, room.name]));
    bookings.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
    list.replaceChildren(...bookings.map((item) => bookingCard(item, names.get(item.roomId) || item.roomId)));
    state.hidden = true;
    if (!bookings.length) {
      showListState("No bookings yet", "Choose “Book a room” to make the first reservation for your club.", false);
    }
    const changedId = params.get("created") || params.get("updated");
    if (changedId && bookings.some((item) => item.id === changedId)) {
      setNotice(notice, params.has("created") ? "Booking confirmed." : "Booking updated.", "success");
      params.delete("created");
      params.delete("updated");
      history.replaceState(null, "", location.pathname);
    }
  } catch (error) {
    list.replaceChildren();
    showListState("Bookings could not load", error.message, true);
  } finally {
    retry.disabled = false;
  }
}

async function confirmCancellation(event) {
  if (event.submitter?.value !== "cancel") return;
  event.preventDefault();
  if (!pendingBooking || canceling) return;
  canceling = true;
  const buttons = dialog.querySelectorAll("button");
  buttons.forEach((button) => button.disabled = true);
  try {
    await deleteBooking(pendingBooking.id);
    setNotice(notice, "Booking canceled.", "success");
  } catch (error) {
    if (error.status !== 404) {
      setNotice(document.getElementById("cancel-error"), error.message, "error");
      return;
    }
    setNotice(notice, "This booking has already been canceled.");
  } finally {
    canceling = false;
    buttons.forEach((button) => button.disabled = false);
  }
  dialog.close();
  await renderBookings();
  notice.focus();
}

dialog.querySelector("form").addEventListener("submit", confirmCancellation);
dialog.addEventListener("cancel", (event) => { if (canceling) event.preventDefault(); });
dialog.addEventListener("close", () => { pendingBooking = null; });
retry.addEventListener("click", renderBookings);
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    setNotice(notice, "");
    renderBookings();
  }
});
renderBookings();
