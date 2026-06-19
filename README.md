# Request Tracker

A small web app for submitting and triaging requests &mdash; bugs, feature requests, general feedback, partnership inquiries, or anything else &mdash; across one or more products/companies. Built for the Software Engineering Attachment Assessment.

**Live demo:** _add your deployed URL here_
**Repo:** _add your GitHub URL here_

![Request Tracker screenshot](screenshot.png)

## What it does

- A form collects name, email, product/company, request type (Bug, Feature Request, General Feedback, Partnership, Other), priority (Low/Medium/High), and a message.
- Submitted requests show up immediately in a request list, each rendered as a "ticket" with a unique ID, the submitter's details, and color-coded tags.
- Every request has a status (New, In Review, Resolved, Rejected) that can be changed inline from a dropdown on the ticket itself.
- Requests can be filtered by status, type, priority, or product/company (all four at once, combined), and searched by name, email, or message text.
- Data is saved to the browser's `localStorage`, so requests survive a page refresh.
- A few extras beyond the basic spec: edit/delete existing requests, a live summary of counts by status, inline form validation with field-level error messages, and a responsive layout for mobile.

## Tech stack

Plain HTML, CSS, and vanilla JavaScript (ES6+). No framework, no build step, no dependencies. The only external resource is a Google Fonts stylesheet link (Space Grotesk / Inter / IBM Plex Mono) &mdash; if that's unreachable for any reason, the page falls back to the system font and still works.

This was a deliberate choice, not a fallback: the brief explicitly says not to reach for a complicated stack just to impress, and a no-build static site is the easiest thing for a reviewer to open and trust at a glance, and the simplest thing to deploy anywhere.

## Project structure

```
request-tracker/
├── index.html      # markup/structure
├── styles.css      # all styling (CSS variables for the color/type system)
├── script.js       # all application logic
└── README.md
```

`script.js` is organized top to bottom as: config &rarr; storage helpers &rarr; state &rarr; rendering &rarr; event handlers &rarr; init. Each request is a plain object: `{ id, name, email, product, type, priority, message, status, createdAt }`.

## Running it locally

No install needed. Either:

1. Open `index.html` directly in a browser, or
2. Serve it with any static server, e.g.:
   ```
   python3 -m http.server 8000
   ```
   then visit `http://localhost:8000`.

## Configuration

The list of products/companies in the form and filter dropdowns is **not yet the real one**. It's set as a placeholder at the top of `script.js`:

```js
const PRODUCTS = ["Product A", "Product B", "Product C", "Internal Tools", "Other"];
```

**Replace this array with the actual list provided in the assessment email before you deploy/submit.**

The app seeds itself with three example requests the first time it runs (so the list isn't empty on first load) &mdash; this only happens once; after that it reads whatever is in `localStorage`. Use the "Clear all" button to wipe everything and start fresh.

## What's completed

- Submit form with all required fields and the specified option sets
- Request list that updates immediately on submit
- Status field with all four states, changeable per request
- Filtering by status, type, priority, and product/company (combinable), plus free-text search
- Persistence via `localStorage`
- Edit and delete actions, inline validation, status/priority counts, responsive layout

## What's not completed / known limitations

- No backend or database &mdash; everything lives in the current browser's `localStorage`. Requests aren't shared across devices or users, and clearing browser data clears the requests.
- No authentication, so anyone with the page can view, edit, or delete any request. Fine for a local/demo tool, not for production.
- No automated tests.
- No file attachments or CSV export.

## Challenges & what I'd improve with more time

> _The two sections below are exactly the kind of thing the assessment asks you to answer honestly in your own words &mdash; the paragraphs here are a starting point, not a finished answer. Swap them out for what you actually ran into and actually think, especially anything specific to decisions you changed, bugs you hit, or parts you had to look up._

Some real design decisions made while building this: `localStorage` was chosen over a backend specifically because the brief allows it and it keeps the whole thing runnable with zero setup; the status dropdown re-renders the whole list on every change rather than patching the DOM in place, which is simpler to reason about at this scale even though it's not the most "efficient" approach; and edit re-uses the same form as creation (rather than a separate modal) to avoid duplicating the validation logic.

With more time, the next things worth adding are a small backend (e.g. Cloudflare D1 or Firebase) so requests aren't tied to one browser, a basic admin view behind authentication, CSV export, and a few automated tests around the filtering and validation logic, which is the part most likely to break silently as it grows.

## Use of AI tools

> _Replace this with an honest account of how you actually used AI while building this, per the assessment's instructions._

This project was scaffolded with help from an AI coding assistant (Claude) for the initial structure, styling, and this README, then reviewed against the assessment brief line by line. No tutorial or starter template was copied. Before submitting, go through `script.js` and `styles.css` end to end, make sure you can explain what each function does and why, and adjust anything that doesn't match how you'd have written it &mdash; that's the difference between this being a useful starting point versus "code you don't understand," which the assessment specifically asks you to avoid.
