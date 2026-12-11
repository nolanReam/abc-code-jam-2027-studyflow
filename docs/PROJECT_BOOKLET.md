# StudyFlow — Smart Study Planner

**Theme** · Education

**Difficulty** · Intermediate

When several classes have material to review, it can be hard to decide where to start. StudyFlow groups questions by subject, lets students practice recalling an answer before seeing it, and helps them find the topics with the most material ready to study.

## What the project does

- Create and organize color-tabbed study topics
- Write, edit, search, and filter flashcards
- Reveal each answer and rate your recall
- Schedule reviews and recommend what to study next
- Track self-assessed progress and save your collection in the browser

## How it works

StudyFlow counts overdue, due-today, and new cards for each topic. If Biology has two overdue cards, one due today, and one new card, it has four cards ready. If Algebra has two cards ready, StudyFlow suggests Biology. After each answer, **Needs review** schedules a revisit for tomorrow and **Understood** schedules one for three days later.

HTML describes the views and forms. CSS arranges them for phones and desktops. JavaScript handles DOM updates, events, creating and editing records, searching, sorting, and comparing dates. Topics and cards are arrays of objects saved with LocalStorage, so the project runs in a browser with no server setup.

## Try building your own version

1. Create topics and flashcards, then add editing and saving.
2. Practice one card at a time with a reveal button and a rating.
3. Use dates and card counts to suggest what to study next. Test on a phone and use the keyboard to complete a session.

Possible extensions include tags, printable review sheets, or a session history. StudyFlow is one possible approach. Develop your own idea and follow the competition’s published rules.

**Demo** · [Open StudyFlow](https://nolanream.github.io/abc-code-jam-2027-studyflow/)

**Source code** · [StudyFlow on GitHub](https://github.com/nolanReam/abc-code-jam-2027-studyflow)

## Booklet screenshots

| View | Suggested caption |
|---|---|
| [Dashboard](screenshots/01-dashboard.png) | The dashboard recommends Biology from the cards currently ready to study. |
| [Study topics](screenshots/02-study-topics.png) | Subject tabs group flashcards alongside counts and self-assessed progress. |
| [Flashcard library](screenshots/03-flashcard-library.png) | Search and filters help locate cards and see their next review dates. |
| [Study session](screenshots/04-study-session.png) | After revealing the answer, choose a rating to schedule the next review. |
