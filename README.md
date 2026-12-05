# UH Student Center Room Booking

Student clubs can compare five meeting rooms, reserve a time, and manage reservations on a shared schedule. The app uses HTML, CSS, and browser JavaScript with a Node.js/Express server and two JSON data files.

## Run locally

1. Install Node.js 18 or newer with npm.
2. Extract the ZIP and open a terminal in the `myapp` folder, alongside `package.json`.
3. Run the following commands.

```sh
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Leave the terminal open while using the app. Press Ctrl+C to stop it. The next time you use the app, run `npm start` from the same folder.

## Use the app

- **Home** lists capacity, equipment, and food policy for every room. Enter a minimum seat count to filter the directory. Each **Book room** link selects that room on the form.
- **Book a Room** requires a room, club name, meeting date, start time, and end time. Organizer name and meeting purpose are optional. Select a room and date to see its reserved times. All meeting times use Houston local time.
- **My Bookings** shows the shared schedule in date and time order. **Edit** opens the existing reservation. **Cancel** asks for confirmation before releasing the room. Anyone using this course app can manage the shared reservations.

The server rejects overlapping reservations for the same room and date. If one meeting ends at 3:00 PM, another can start at 3:00 PM. Editing a booking keeps its ID. A rejected edit preserves the original reservation.

## Verify

```sh
npm test
```

The automated tests run against a temporary copy of the room catalog and a separate bookings file. They check room lookup, booking creation and cancellation, validation, overlapping and adjacent times, edits, simultaneous requests, and older records.

For a browser walkthrough, select **Book room** on the Bayou City Room row. Enter a club name, date, and time, then confirm. Restart the server and open **My Bookings** to see the saved entry. Edit the reservation, then cancel it and refresh to check that the slot is free.

## REST API

| Method | Path | Success |
| --- | --- | --- |
| GET | `/api/rooms` | 200 with all rooms |
| GET | `/api/rooms/:id` | 200 with one room |
| GET | `/api/bookings` | 200 with all reservations |
| POST | `/api/bookings` | 201 with the saved reservation and generated ID |
| PUT | `/api/bookings/:id` | 200 with the updated reservation |
| DELETE | `/api/bookings/:id` | 200 with a cancellation message |

Send a JSON object for POST or PUT, with the `Content-Type: application/json` header. For example:

```json
{
  "roomId": "r1",
  "clubName": "Chess Club",
  "date": "2027-02-12",
  "startTime": "14:00",
  "endTime": "15:00",
  "purpose": "Weekly practice",
  "bookedBy": "Sam"
}
```

Invalid input returns 400. Looking up a missing room, or editing or canceling a missing booking, returns 404. An overlapping reservation returns 409. Each error response has an `error` message.

## Project files

| Path | Purpose |
| --- | --- |
| `frontend/` | Three pages, responsive styling, local visual assets, and page scripts |
| `frontend/js/api.js` | All browser requests to the Express API |
| `backend/server.js` | Starts Express and serves the pages and API from one origin |
| `backend/routes/` | Room lookup, scheduling validation, and booking operations |
| `backend/utils/jsonStore.js` | Reads JSON and replaces each saved file atomically |
| `backend/data/` | Room catalog and bookings shared by one running server process |
| `test/bookings.test.js` | API integration tests using Node’s built-in test runner |
| `ASSIGNMENT.md` | Original project brief and stage requirements |

## Asset credits

The homepage uses the supplied UH emblem and a University of Houston photograph of Student Center South from slide 12 of the Student Centers presentation. [Photo source](https://www.uh.edu/studentcenters/about-us/reports/fy17/presentation.pdf#page=12)

Inter and DM Serif Text are bundled locally under the SIL Open Font License. [Inter license](frontend/assets/inter-LICENSE.txt) · [DM Serif Text license](frontend/assets/dm-serif-text-LICENSE.txt)
