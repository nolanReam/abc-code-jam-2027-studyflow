# StudyFlow verification

Automated browser checks ran on Windows with Headless Chrome 153.0.8010.12, using a clean temporary browser profile. They opened the app directly from disk and from a local HTTP subdirectory. Node also checked JavaScript syntax. Participants only need a browser to run the example.

| ID | Scenario and expected result | Actual result | Outcome |
|---|---|---|---|
| 01 | Fresh launch shows the demo, accurate totals, and Biology first | 3 topics, 10 cards, 6 ready, and Biology recommended | Pass |
| 02 | Create, rename, and color a topic. Reject duplicate names | Edits appeared and uppercase BIOLOGY was rejected | Pass |
| 03 | Add and search multiline Unicode card data. Treat HTML-like input as text | Unicode answer matched case-insensitively and markup displayed literally. Status filter combined with search and Clear filters restored the list | Pass |
| 04 | Moving a card keeps its schedule. Editing the question resets it | Move preserved Understood. Question edit changed the card to New and cleared its schedule | Pass |
| 05 | Cancel a flashcard deletion. Confirm a topic deletion | Cancellation kept the card. Topic deletion removed two associated cards without orphans | Pass |
| 06 | Reveal before rating, finish a session, and reload | Before reveal, the answer was absent from the DOM and Chromium accessibility tree. The session reported 4 reviewed, 1 Understood, and 3 Needs review. Ratings and one-day or three-day schedules survived reload | Pass |
| 07 | Cancel leaving a session. Practice future cards and exit | Cancellation kept the active step. Practice all included History’s future cards and exit kept the recorded rating | Pass |
| 08 | Advance across leap day and year-end | Calendar helper returned February 29 and January 1 | Pass |
| 09 | Reset, reload, then restore demo | Empty collection stayed empty on reload. Load demo restored the initial totals | Pass |
| 10 | Handle corrupted JSON and failed writes | Invalid data stayed untouched until confirmed replacement. A failed write kept the draft open and the existing collection intact | Pass |
| 11 | Open a dialog and dismiss it with Escape | Name field received focus, Escape closed the dialog, and focus returned to New topic | Pass |
| 12 | Fit the four views at desktop and smaller widths | No horizontal page overflow at 360, 768, or 1440 pixels in the checked views | Pass |
| 13 | Launch from an HTTP subdirectory and check JavaScript errors | HTML, CSS, and scripts loaded from the subdirectory. No uncaught JavaScript errors in the tested flows | Pass |

## Visual inspection

Reviewed the four desktop views and the mobile dashboard. Captures are in [screenshots](screenshots/). The session screenshot shows the revealed answer and rating controls.

## Manual smoke test

1. Open `index.html`. On first launch confirm the demo totals and start the recommended review.
2. Reveal an answer, rate it, exit, and reload. Check that the card’s latest rating and review date remain in the library.
3. Add a topic and flashcard, find the card with search, and delete the topic. Confirm the card disappears.
4. Narrow the window and use Tab and Escape to exercise navigation and a dialog.

## Verification limits

Other browser engines, real-device touch behavior, a full screen-reader walkthrough, simulated midnight focus changes, and fully unavailable storage were not run. Direct-file storage behavior varies by browser. A local HTTP check verified relative paths without a deployment.
