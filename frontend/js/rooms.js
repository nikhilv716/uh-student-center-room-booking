const list = document.getElementById("room-list");
const count = document.getElementById("room-count");
const capacity = document.getElementById("capacity");
const state = document.getElementById("directory-state");
const action = document.getElementById("directory-action");
const template = document.getElementById("room-template");
let rooms = [];

function showDirectoryState(title, message, label, handler) {
  state.hidden = false;
  document.getElementById("directory-state-title").textContent = title;
  document.getElementById("directory-state-text").textContent = message;
  action.hidden = !handler;
  action.textContent = label || "";
  action.onclick = handler || null;
}

function roomCard(room) {
  const card = template.content.firstElementChild.cloneNode(true);
  card.querySelector(".room-name").textContent = room.name;
  card.querySelector(".room-capacity").textContent = room.capacity + " seats";
  card.querySelector(".equipment-text").textContent = room.equipment.join(", ");
  const policy = card.querySelector(".policy-chip");
  policy.textContent = foodPolicy(room);
  policy.classList.toggle("food-allowed", room.foodAllowed);
  const link = card.querySelector(".room-link");
  link.href = "booking.html?roomId=" + encodeURIComponent(room.id);
  link.setAttribute("aria-label", "Book " + room.name);
  return card;
}

function clearFilter() {
  capacity.value = "";
  renderRooms();
  capacity.focus();
}

function renderRooms() {
  list.replaceChildren();
  state.hidden = true;
  if (!capacity.validity.valid) {
    count.textContent = "";
    showDirectoryState("Check the group size", "Enter a whole number of at least one seat.", "Clear filter", clearFilter);
    return;
  }
  const minimum = Number(capacity.value);
  const matches = rooms.filter((room) => room.capacity >= minimum);
  count.textContent = matches.length + (matches.length === 1 ? " room" : " rooms");
  if (!rooms.length) {
    showDirectoryState("No rooms in the directory", "Check back when rooms have been added.");
  } else if (!matches.length) {
    showDirectoryState("No rooms match", "Try a smaller group size to see more rooms.", "Clear filter", clearFilter);
  } else {
    list.replaceChildren(...matches.map(roomCard));
  }
}

async function loadRooms() {
  capacity.disabled = true;
  action.disabled = true;
  try {
    rooms = await getRooms();
    capacity.disabled = !rooms.length;
    renderRooms();
  } catch (error) {
    list.replaceChildren();
    count.textContent = "";
    showDirectoryState("Rooms could not load", error.message, "Try again", loadRooms);
  } finally {
    action.disabled = false;
  }
}

capacity.addEventListener("input", renderRooms);
loadRooms();
