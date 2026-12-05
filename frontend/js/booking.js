const form = document.getElementById("booking-form");
const fields = document.getElementById("form-fields");
const saveButton = document.getElementById("save-booking");
const notice = document.getElementById("form-status");
const retry = document.getElementById("retry-form");
const select = document.getElementById("room-select");
const dateInput = document.getElementById("date");
const startInput = document.getElementById("start-time");
const endInput = document.getElementById("end-time");
const clubInput = document.getElementById("club-name");
const params = new URLSearchParams(location.search);
const editId = params.get("edit");
let rooms = [];
let bookings = [];
let savedBeforeLeaving = false;

function showRoomDetails() {
  const room = rooms.find((item) => item.id === select.value);
  document.getElementById("room-hint").hidden = Boolean(room);
  document.getElementById("selected-room").hidden = !room;
  if (!room) return;

  document.getElementById("detail-name").textContent = room.name;
  document.getElementById("detail-capacity").textContent = room.capacity + " seats";
  document.getElementById("detail-equipment").textContent = room.equipment.join(", ");
  document.getElementById("detail-food").textContent = foodPolicy(room);
  document.getElementById("schedule-title").textContent = editId ? "Other reserved times" : "Reserved times";

  const schedule = document.getElementById("room-schedule");
  const day = dateInput.value;
  if (!day) {
    schedule.textContent = "Choose a date to see reservations for this room.";
    return;
  }
  const reserved = bookings.filter((item) => item.id !== editId && item.roomId === room.id && item.date === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  if (!reserved.length) {
    schedule.textContent = editId ? "No other reservations on this date." : "No reservations on this date.";
    return;
  }
  const times = document.createElement("ul");
  for (const item of reserved) {
    const entry = document.createElement("li");
    entry.textContent = timeRange(item);
    times.append(entry);
  }
  schedule.replaceChildren(times);
}

function populateRoomSelect() {
  select.replaceChildren(new Option("Choose a room", ""));
  for (const room of rooms) select.add(new Option(room.name, room.id));
}

function enableEditMode() {
  document.title = "Edit booking | UH Student Center";
  document.getElementById("page-title").textContent = "Edit booking";
  document.getElementById("page-description").textContent = "Update your organization’s reservation. All times are Houston local time.";
  document.getElementById("form-back").href = "my-bookings.html";
  document.getElementById("form-back").textContent = "Back to bookings";
  saveButton.textContent = "Save changes";
}

async function loadForm() {
  const previousRoom = select.value;
  fields.disabled = true;
  saveButton.disabled = true;
  retry.hidden = true;
  setNotice(notice, "Loading booking details…");
  try {
    [rooms, bookings] = await Promise.all([getRooms(), getBookings()]);
    populateRoomSelect();
    if (!rooms.length) {
      setNotice(notice, "There are no rooms to reserve right now.", "error");
      return;
    }

    if (editId) {
      const existing = bookings.find((item) => item.id === editId);
      if (!existing) {
        setNotice(notice, "This booking could not be found. Return to My Bookings to see the current schedule.", "error");
        return;
      }
      for (const field of ["roomId", "clubName", "date", "startTime", "endTime", "purpose", "bookedBy"]) {
        form.elements.namedItem(field).value = existing[field] || "";
      }
    } else {
      const requested = previousRoom || params.get("roomId");
      if (rooms.some((item) => item.id === requested)) select.value = requested;
    }
    showRoomDetails();
    fields.disabled = false;
    saveButton.disabled = false;
    setNotice(notice, "");
  } catch (error) {
    setNotice(notice, error.message, "error");
    retry.hidden = false;
  }
}

function checkEndTime() {
  const invalid = startInput.value && endInput.value && endInput.value <= startInput.value;
  endInput.setCustomValidity(invalid ? "Choose an end time after the start time." : "");
}

async function handleBookingSubmit(event) {
  event.preventDefault();
  if (saveButton.disabled) return;
  clubInput.setCustomValidity(clubInput.value.trim() ? "" : "Enter your club name.");
  checkEndTime();
  if (!form.reportValidity()) return;

  const data = Object.fromEntries(new FormData(form));
  saveButton.disabled = true;
  fields.disabled = true;
  setNotice(notice, "Saving your booking…");
  try {
    const saved = editId ? await updateBooking(editId, data) : await createBooking(data);
    const change = editId ? "updated" : "created";
    savedBeforeLeaving = true;
    location.assign("my-bookings.html?" + change + "=" + encodeURIComponent(saved.id));
  } catch (error) {
    // Another club can reserve a time after the form first loads.
    if (error.status === 409) {
      try {
        bookings = await getBookings();
        showRoomDetails();
      } catch {
        document.getElementById("room-schedule").textContent = "Reserved times could not be refreshed.";
      }
    }
    setNotice(notice, error.message, "error");
    fields.disabled = error.status === 404;
    saveButton.disabled = fields.disabled;
  }
}

if (editId) enableEditMode();
select.addEventListener("change", showRoomDetails);
dateInput.addEventListener("input", showRoomDetails);
clubInput.addEventListener("input", () => clubInput.setCustomValidity(""));
startInput.addEventListener("input", checkEndTime);
endInput.addEventListener("input", checkEndTime);
retry.addEventListener("click", loadForm);
form.addEventListener("submit", handleBookingSubmit);
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  if (savedBeforeLeaving) {
    form.reset();
    savedBeforeLeaving = false;
  }
  clubInput.setCustomValidity("");
  checkEndTime();
  loadForm();
});
loadForm();
