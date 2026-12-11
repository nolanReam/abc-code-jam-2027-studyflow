# StudyFlow — Smart Study Planner

StudyFlow is an intermediate Education example for ABC Code Jam 2027. It helps middle and high school students organize flashcards, practice recalling answers, and decide what to study next.

## Open the app

1. Keep `index.html`, `styles.css`, `studyflow-data.js`, and `app.js` together.
2. Open `index.html` in a current desktop browser. The first launch loads ten editable demo cards across Biology, Algebra, and History.
3. Choose **Start review** on the dashboard to try the recommended session. Use **Start fresh** in the collection controls to replace the demo with an empty collection. An empty dashboard offers **Load demo data**.

The app uses HTML, CSS, vanilla JavaScript, and LocalStorage. For static hosting, serve the four runtime files in the same directory, then open its `index.html` URL. Relative paths also work when the site is hosted in a subdirectory.

## How reviews work

- New cards are ready immediately. **Needs review** schedules tomorrow. **Understood** schedules three local calendar days later.
- The dashboard recommends the topic with the most overdue, due-today, and new cards. It breaks ties by overdue count and then topic name. In the demo, Biology has three scheduled reviews and one new card, while Algebra has two cards ready.
- A session starts with overdue cards, then cards due today, then new cards. **Practice all** adds future cards at the end. Ratings save after each card and apply the same scheduling rules in both modes.
- Topic progress is the percentage of cards last rated Understood, rounded to a whole percent. An Understood card can still be due. The percentage reflects self-assessment.

## Find your way around the code

| File | What to look for |
|---|---|
| `index.html` | Navigation, page landmarks, and a shared native dialog |
| `styles.css` | The notebook palette, responsive layout, and focus states |
| `studyflow-data.js` | Demo content, storage, validation, calendar helpers, recommendations, and queue sorting |
| `app.js` | DOM rendering, forms, filters, and the study session |

The `studyflow.v1` storage entry is one JSON object containing a schema version, a demo label flag, and arrays of topics and cards. Each card links to a topic by ID and stores its question, answer, last rating, and next review date. The dashboard calculates its numbers from those arrays. To experiment with scheduling, change `REVIEW_DAYS` in `studyflow-data.js`.

Topic and card data stays in the current browser or profile. Clearing browser storage removes it. LocalStorage for directly opened files varies by browser. If saving is unavailable, the app labels the collection as temporary. Corrupted data can be replaced with an empty collection or demo after confirmation. Ratings persist as they are made. The remaining session queue is held in memory.

See the [project booklet entry](docs/PROJECT_BOOKLET.md) and [verification notes](docs/TESTING.md).

## License and attribution

StudyFlow is available under the [MIT License](LICENSE).

The interface design was informed by [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (@heydamir). The Unslop skill is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
