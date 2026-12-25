# Shapers Festival RSVP — site notes

Plain operating notes for the live page and the sheet behind it. No history, just how it is wired and where to change it.

- Live page: https://theadityanayak.github.io/shapers-festival/
- Repo: https://github.com/theadityanayak/shapers-festival (GitHub Pages, branch `main`, site is the repo root)
- Sheet: "Shapers Festival RSVPs", tab `RSVPs`, in the Google account `adityanayak200447@gmail.com`. Monalisha Dash has view access. Find it with `tools google-sheets list-spreadsheets --query Shapers` or in Drive.

## Files

- `index.html` — the page. The RSVP form is in the `#rsvp` section; the script tag near the bottom is `<script src="assets/rsvp.js?v=33"></script>`.
- `assets/rsvp.js` — form validation, the POST, and the three result states (saved, already registered, failed).
- `assets/styles.css`, `assets/motion.js`, `assets/img/`, `assets/fonts/` — styling, motion, images, self-hosted fonts.

**Cache-busting.** GitHub Pages serves `assets/rsvp.js` with long caching, so any change to that file must come with the `?v=` number in `index.html` bumped (currently `v=33`). Ship the script first, then the `index.html` line, or the two are briefly out of step.

## Where the form posts

Google Apps Script web app, same URL the page has always used:

- URL: `https://script.google.com/macros/s/AKfycby3Z-Ky8g5Kf2wdEplGy_C6P7bjl0GWdBdv8FhxJUWp2-XB_NgYc5ic6fEJEW38jviGhA/exec`
- Deployment ID: `AKfycby3Z-Ky8g5Kf2wdEplGy_C6P7bjl0GWdBdv8FhxJUWp2-XB_NgYc5ic6fEJEW38jviGhA`
- Version: **5** (25 Dec 2026, 19:00 IST)
- Execute as: **Me** (`naditya0447@gmail.com`). Who has access: **Anyone**. Anyone with the URL can POST; the script does all the validating.
- Project: Apps Script → My Projects → **Shapers Festival RSVP** (one file, `Code.gs`). Sign in as `naditya0447@gmail.com`.

To change it: edit `Code.gs`, Save, then **Deploy → Manage deployments → pencil → Version: New version → Deploy**. Saving alone does not change what the live URL serves, and the deployment must stay this same one or the URL in `assets/rsvp.js` has to change with it. `GET …/exec?ping=1` returns `{"ok":true,"ping":true,"sheet":"RSVPs","dedupe":"phone","columns":"by header"}` when the new version is serving.

Request: `POST` with `Content-Type: text/plain;charset=utf-8` and JSON body
`{name, phone, email, familyMembers, otherGuests, submittedAt, page}`.

Replies are JSON, always with HTTP 200 (Apps Script cannot set a status), so the page reads the body:

- `{"ok":true,"duplicate":false}` — saved.
- `{"ok":true,"duplicate":true,"alreadyRegistered":true}` — the number is already on the sheet, nothing appended.
- `{"ok":false,"error":"…"}` — rejected (missing name or phone, unusable phone, unusable email, bad guest counts).

A POST that carries no `email` field at all is still accepted, with a blank email cell: that is a page cached before the email field existed, and turning those visitors away would lose their RSVP. The current form always sends the field.

## The sheet

Columns, in this order:

| | |
|---|---|
| A | `Name` |
| B | `Phone` |
| C | `Submitted at` (text, `yyyy-MM-dd HH:mm:ss IST`) |
| D | `Page` (the URL the RSVP came from, first 300 chars) |
| E | `Family members (not including RSVP submitter)` |
| F | `Other guests (not including RSVP submitter)` |
| G | `Email` |

**The script writes by header name, not by position.** `ensureHeaders()` reads row 1, `headerIndex()` maps each header to its column, and `writeRow()` puts each value in the cell whose header names it. Columns can be moved, inserted or reordered and rows still land in the right cells; a known column that is missing is added at the end rather than guessed. Keep the header text exactly as above if the sheet is edited by hand. `Phone` and `Email` cells are set to text format so Sheets keeps the leading `+91` and the address as typed.

## Duplicates and phone numbers

Phone is the identity; the name is not used for matching.

`normalisePhone()` (same rule in `Code.gs` and in `assets/rsvp.js`):

1. strip everything that is not a digit, drop leading zeros;
2. if 12 digits starting `91`, take the last 10;
3. 10 digits → `+91` + the 10 digits;
4. otherwise 8–15 digits → `+` + digits.

So `+91 98765 43210`, `09876543210`, `9876543210` and `+919876543210` are one person.

`doPost()` takes `LockService.getScriptLock()` (30 s wait) around the whole check-then-write, calls `findPhoneRow()` against every existing row, and returns the duplicate reply without appending when the number matches. The lock is what stops two identical numbers arriving at the same moment from both getting through. The page turns that reply into "You're already on the list, <first name>."

Email uses `normaliseEmail()` on both sides: trimmed, optional `Name <addr>` unwrapped, must match a plain address pattern, domain lower-cased, local part left as typed.

## Not done

1. **The Email column is G, at the end, not next to Phone.** It was appended there so the existing columns did not shift. Moving it to C is safe because writes are by header name, and nothing in the code needs to change — nobody has moved it yet.
2. **Every RSVP collected before the email field went live has an empty Email cell.** That is all 64 rows as of 25 Dec 2026 20:20 IST, plus any that arrived from a page cached before the change (the last one was 19:05 that evening). Those addresses were never collected; everything submitted after 25 Dec 2026 19:00 IST carries one.

## Testing without polluting the sheet

- Test the form on a copy: upload the page as `preview.html` at the repo root with the script tag pointed at a `rsvp-preview.js` copy, check it at `…/shapers-festival/preview.html`, then delete both files. Do not edit the live `index.html` to try something.
- Test the endpoint directly with a throwaway number (`90000000xx`), then delete the row it creates:
  `curl -s -L -H 'Content-Type: text/plain;charset=utf-8' --data '{"name":"ZZ Test","phone":"9000000013","email":"t@example.com","familyMembers":0,"otherGuests":0}' <URL>`
  Posting the same number again in another format (`+91 90000 00013`, `09000000013`) must answer `duplicate:true` and add no row.
- Remove test rows with the Sheets API `deleteDimension`, descending row order when deleting several.
