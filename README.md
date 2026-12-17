# Shapers Festival — attendee page

One public page for the Global Shapers Community Bhubaneswar hub's Shapers Festival,
29 December 2026, Govt ITI Bhubaneswar, 03:00 PM onwards, entry free, with the RSVP on it.

Static site: plain HTML, CSS and JavaScript. No build step, no framework, no
dependencies to install. Upload the folder to any static host (Netlify, Vercel,
Cloudflare Pages, GitHub Pages, or ordinary shared hosting) and it runs.

```
index.html              the page
assets/styles.css       all styling, including the motion
assets/rsvp.js          form validation + THE ONE PLACE TO CONNECT A BACKEND
assets/motion.js        reveals, the envelope sequence, the parallax
assets/img/             logo, Odisha map collage, showcase mockup, GSC badge,
                        deck texture, favicon
assets/img/photos/      p01.webp … p12.webp, the twelve photographs in the
                        feather eyes (360x360, about 436 KB for all twelve)
assets/feathers/        feather-01.png … feather-11.png, one image per feather
assets/fonts/           Anton, Outfit, Manrope (open licence, self-hosted)
```

## Connecting the RSVP to a backend

Everything is wired except the endpoint. Open `assets/rsvp.js` and set:

```js
var RSVP_ENDPOINT = 'https://your-host.example/api/rsvp';
```

It then POSTs JSON:

```json
{ "name": "Aditya Nayak", "phone": "+919876543210",
  "submittedAt": "2026-12-17T01:40:00.000Z", "page": "https://…" }
```

Any 2xx counts as saved; anything else shows a retry message. That works with a
serverless function, Formspree or a Google Apps Script web app. Nothing else in
the file posts anywhere, and nothing pretends to succeed: while the endpoint is
empty, the form tells the visitor that RSVPs are not being collected yet and
points them at globalshapersbhubaneswar@gmail.com.

Phone numbers are normalised before sending: a 10-digit Indian mobile becomes
`+91XXXXXXXXXX`; anything else must arrive with its country code.

## The RSVP envelope

The form sits on a letter that rises out of an envelope in the RSVP section.
The sequence runs once, when the section comes into view: the flap opens, the
letter slides up, the fields fade in. It ends with a usable form about 1.2
seconds after it starts, and it does not replay if you scroll away and back.

- Geometry lives in `.env`, `--env-h` (envelope height) and `--rise` (how far the
  letter travels). `motion.js` sets `--tuck` from the letter's measured height so
  the closed state hides it exactly.
- The closed state only exists while JS is running (`.env-anim` on the section).
  Without JS, or with reduced motion, the page shows the envelope already open
  with the letter out and the form usable.

## Motion, and how it degrades

Everything is CSS transforms, opacity and clip-path, driven by
IntersectionObserver and one scroll frame loop. No animation library.

- The wordmark settles on load; the three supporting lines rise in sequence.
- Section labels slide in from the left, eyebrow first, then the pill.
- Body copy is split into visual lines by `motion.js` and each line rises in
  order, 85 ms apart. The split happens once, on load; the words stay ordinary
  text if the script never runs.
- The four hero facts and the three project cards stagger in.
- Each photo settles into its feather eye: it starts at 1.26 scale inside a small
  circular clip and eases out to the full circle.
- The feathers and the Odisha map drift a few pixels on a long ambient loop, and
  parallax on scroll by depth plane.
- Project cards lift on hover and the number badge answers the pointer.
- A 3 px progress bar runs along the top on scroll.

`prefers-reduced-motion: reduce` puts every one of these in its final state and
stops the loops: nothing moves, the envelope is open, the form is usable, and the
progress bar is hidden. With JS switched off, or if `motion.js` fails to load,
the page is complete and still: every hidden start state is scoped to the `js`
class, and a 1.2 second check in the head drops that class if the script never
reported for duty.

## The page, in order

1. Hero. The festival wordmark is the largest thing on the page, with `2026` under
   it and `Young people. Local action. Shared purpose.` as a smaller supporting
   line. Four facts: venue, date, time, entry free.
2. `01` Who we are.
3. `02` What the festival is. One-day gathering, 29 December, Govt ITI Bhubaneswar.
4. `03` Three projects.
5. `04` What happens. The three projects at the centre, the partners and the
   communities behind them, and the invitation to come and see it up close.
6. `05` RSVP. The envelope and the form.

## The photos in the feathers

Each falling feather has a photograph in its eye: `assets/img/photos/p01.webp` …
`p12.webp`, in the order the feathers appear down the page. They are square,
360x360, cropped on the subject and exported as WebP (about 36 KB each), so the
twelve together weigh less than a single hero image.

They come from the hub's own Drive folders: the museum visit and D2D sets, the
Project Prajna sessions, and the school set. Two folders were skipped: the
`1aHY…` folder holds only video and audio, and the `Poorbasha Europe` folder is
personal travel, not festival work.

To swap one, replace the file or edit the `<img class="feather-photo">` in
`index.html`. Square crops work best; the slot is a circle with
`object-fit: cover`.

## Swapping the feather art

`assets/feathers/feather-01.png` … `feather-11.png` are cut from the hub's own
peacock fan, one file per feather, so they match the logo rather than looking like
stock. Each feather carries its own eye position inline (`--eye-x`, `--eye-y`,
`--eye-w`, `--eye-h`), so a replacement image only needs those four numbers
adjusted to put the photo slot back in its eye.

Depth is set by class: `bg` (small, sharp, behind the text), `mid`, and `fg`
(large, softly blurred, in front of the text). Feathers never sit over text: the
layout keeps a left rail (`--rail`) free for them, and on phones they shrink into
the page's left padding.

## Things still open

- **Link preview.** `og:image` and `og:url` need absolute URLs once the domain is
  chosen.
- **Unused asset.** `assets/img/connect.webp` (the connect-and-participate slide)
  is no longer referenced; delete it or keep it for later.
