"use strict";

const $ = id => document.getElementById(id);
const content = $("view-content");
const dialog = $("dialog");
const state = {
  ...loadCollection(),
  view: "dashboard",
  filters: { search: "", topic: "", status: "" },
  studyTopic: "",
  practiceAll: false,
  session: null,
  result: null
};

// Only app-authored markup goes into templates. Escape each user value at insertion.
function escapeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function icon(name) {
  return `<svg aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
}

function button(label, action, { id = "", style = "", glyph = "" } = {}) {
  return `<button type="button" class="button ${style}" data-action="${action}" data-id="${escapeText(id)}">${glyph ? icon(glyph) : ""}${label}</button>`;
}

function count(number, singular, plural = singular + "s") {
  return `${number} ${number === 1 ? singular : plural}`;
}

function topicTab(topic) {
  return `<span class="topic-tab ${topic.color}">${escapeText(topic.name)}</span>`;
}

function emptyPanel(title, description, actions = "") {
  return `<section class="panel compact"><h2>${title}</h2><p class="meta">${description}</p>${actions ? `<div class="actions">${actions}</div>` : ""}</section>`;
}

const addTopic = () => button("New topic", "add-topic", { style: "primary", glyph: "plus" });
const addCard = () => button("New flashcard", "add-card", { style: "primary", glyph: "plus" });
const loadDemo = () => button("Load demo data", "load-demo");

function renderStorageNote() {
  const messages = {
    temporary: "Temporary collection. This browser could not save to LocalStorage. Changes will be lost when you close or reload this page.",
    recovery: "StudyFlow could not read the saved collection. Use Start fresh or Load demo data to replace it after confirmation."
  };
  $("storage-note").textContent = messages[state.mode] || "";
  $("storage-note").hidden = !messages[state.mode];
}

function announce(message) {
  $("announcement").textContent = message;
}

function commit(next, replaceStored = false) {
  if (!validCollection(next)) return "Check the collection and try again";
  if (state.mode === "recovery" && !replaceStored) return "Reset or replace the saved collection first";
  if (state.mode !== "temporary" && !saveCollection(next)) {
    return "Could not save your changes. Check browser storage and try again";
  }
  if (state.mode === "recovery") state.mode = "saved";
  state.data = next;
  return "";
}

function render(focusTitle = false) {
  const pages = {
    dashboard: ["Dashboard", "See what’s ready to review and how your topics are coming along"],
    topics: ["Study topics", "Group flashcards by subject and see what’s ready to study"],
    library: ["Flashcard library", "Find, edit, and organize your study cards"],
    study: ["Study session", "Recall the answer, reveal it, then rate how it went"]
  };
  const [title, description] = pages[state.view];
  $("view-title").textContent = title;
  $("view-description").textContent = description;
  $("collection-note").textContent = state.data.startedWithDemo
    ? "Started with demo cards. Edit them or start fresh."
    : "Stored on this browser only.";
  document.querySelectorAll("nav [data-view]").forEach(control => {
    if (control.dataset.view === state.view) control.setAttribute("aria-current", "page");
    else control.removeAttribute("aria-current");
  });
  renderStorageNote();
  const canEdit = state.mode !== "recovery";
  $("view-action").innerHTML = canEdit && state.view === "topics" ? addTopic()
    : canEdit && state.view === "library" && state.data.topics.length ? addCard() : "";
  const stats = topicStats(state.data, localDay());
  const views = { dashboard: dashboardView, topics: topicsView, library: libraryView, study: studyView };
  content.innerHTML = canEdit ? views[state.view](stats)
    : emptyPanel("Recover your collection", "Replace the saved collection with a new demo, or use Start fresh for an empty collection.", loadDemo());
  if (focusTitle) $("view-title").focus();
}

function understanding(item) {
  if (item.understanding === null) return '<span class="meta">No cards yet</span>';
  return `<div class="understanding"><progress max="100" value="${item.understanding}" aria-label="Self-assessed understanding"></progress>
    <span class="meta num">${item.understanding}%</span></div>`;
}

function dashboardView(stats) {
  const next = recommend(stats);
  const due = stats.reduce((sum, item) => sum + item.due, 0);
  const fresh = stats.reduce((sum, item) => sum + item.fresh, 0);
  let recommendation;
  if (next) {
    const tied = stats.filter(item => item.eligible === next.eligible);
    const reason = tied.length === 1
      ? "This topic has the most cards ready to study"
      : tied.some(item => item.overdue === next.overdue && item !== next)
        ? "Tied topics are ordered by overdue count, then by name"
        : "This topic has more overdue cards than the other topics tied for first";
    recommendation = `<section class="panel recommendation item">
      <div class="item-body"><p class="meta">Study next</p><h2>${escapeText(next.topic.name)}</h2>
      <p>${count(next.due, "scheduled review")} · ${count(next.fresh, "new card")}</p>
      <p class="meta">${reason}</p></div>
      ${button("Start review", "quick-study", { id: next.topic.id, style: "primary", glyph: "arrow" })}
    </section>`;
  } else if (state.data.cards.length) {
    recommendation = emptyPanel("You’re caught up", "There are no new or due cards. You can still practice any topic.", button("Choose a topic", "study"));
  } else if (stats.length) {
    recommendation = emptyPanel("Add your first flashcard", "New cards are ready to study as soon as you add them.", addCard());
  } else {
    recommendation = emptyPanel("Start with a topic", "Create a topic for a subject you want to study.", addTopic() + loadDemo());
  }
  return `<div class="stack">
    <dl class="metrics">
      <div><dt>Topics</dt><dd class="number num">${stats.length}</dd></div>
      <div><dt>Flashcards</dt><dd class="number num">${state.data.cards.length}</dd></div>
      <div><dt>Need attention</dt><dd class="number num">${due + fresh}</dd><dd class="meta">${due} due · ${fresh} new</dd></div>
    </dl>
    ${recommendation}
    ${stats.length ? `<section class="compact">
      <div class="section-heading"><div><h2>Topic progress</h2><p class="meta">Self-assessed understanding uses your latest rating for each card</p></div>${button("View topics", "topics")}</div>
      <ul class="list">${stats.map(item => `<li class="item"><div class="item-body">${topicTab(item.topic)}
      <p class="meta">${count(item.total, "card")}</p></div>${understanding(item)}</li>`).join("")}</ul>
    </section>` : ""}
  </div>`;
}

function topicsView(stats) {
  if (!stats.length) return emptyPanel("No topics yet", "Add a topic for a class, unit, or idea you want to practice.", loadDemo());
  return `<section class="compact" aria-label="Your topics">
    <p class="meta">Progress shows the share of cards you last rated Understood</p>
    <ul class="list">${stats.map(item => {
      const { topic } = item;
      const options = { id: topic.id };
      return `<li class="item manage">
        <div class="item-body">${topicTab(topic)}
          <p class="meta">${count(item.total, "card")} · ${item.eligible} ready (${item.due} due, ${item.fresh} new)</p>
          ${understanding(item)}
        </div>
        <div class="actions">
          ${button("Browse cards", "browse-topic", options)}
          ${button("Study", "study", options)}
          ${button("Edit", "edit-topic", options)}
          ${button("Delete", "delete-topic", options)}
        </div>
      </li>`;
    }).join("")}</ul>
  </section>`;
}

function option(value, label, active) {
  return `<option value="${escapeText(value)}" ${value === active ? "selected" : ""}>${escapeText(label)}</option>`;
}

function topicOptions(active) {
  return state.data.topics.map(topic => option(topic.id, topic.name, active)).join("");
}

function libraryView() {
  if (!state.data.topics.length) return emptyPanel("Create a topic first", "Every flashcard lives in a topic.", addTopic());
  if (!state.data.cards.length) return emptyPanel("No flashcards yet", "Add a question and answer to start studying.");
  const { search, topic, status } = state.filters;
  return `<div class="stack">
    <div class="filters">
      <label>Search<input type="search" id="filter-search" placeholder="Question or answer" value="${escapeText(search)}"></label>
      <label>Topic<select id="filter-topic">${option("", "All topics", topic)}${topicOptions(topic)}</select></label>
      <label>Learning status<select id="filter-status">${option("", "All statuses", status)}
        ${Object.entries(STATUS_LABELS).map(([value, label]) => option(value, label, status)).join("")}</select></label>
      ${button("Clear filters", "clear-filters")}
    </div>
    <div class="compact" id="library-results">${libraryResults()}</div>
  </div>`;
}

function libraryResults() {
  const { search, topic, status } = state.filters;
  const query = search.trim().toLowerCase();
  const matches = state.data.cards.filter(card =>
    (!topic || card.topicId === topic) && (!status || card.status === status)
    && (card.question.toLowerCase().includes(query) || card.answer.toLowerCase().includes(query)));
  const practice = button(topic ? "Study this topic" : "Choose a topic to study", "study", { id: topic });
  if (!matches.length) return emptyPanel("No matching cards", "Try another search or clear your filters.", button("Clear filters", "clear-filters"));
  const today = localDay();
  return `<div class="section-heading"><h2 class="num">${count(matches.length, "flashcard")}</h2>${practice}</div>
    <ul class="list">${matches.map(card => {
      const owner = state.data.topics.find(item => item.id === card.topicId);
      const group = reviewGroup(card, today);
      const dateLabel = group === 0 ? "Overdue since" : group === 1 ? "Due today" : "Next review";
      const date = card.nextReviewDate;
      return `<li class="item manage">
        <div class="item-body">
          <div class="row">${topicTab(owner)} <span class="meta ${card.status === "needs-review" ? "review" : ""}">${STATUS_LABELS[card.status]}</span></div>
          <h3 class="card-copy">${escapeText(card.question)}</h3>
          <p class="meta card-copy preview">${escapeText(card.answer)}</p>
          ${date ? `<p class="meta ${group === 0 ? "review" : ""}">${dateLabel} · <time datetime="${date}">${date}</time></p>` : ""}
        </div>
        <div class="actions">${button("Edit", "edit-card", { id: card.id })}${button("Delete", "delete-card", { id: card.id })}</div>
      </li>`;
    }).join("")}</ul>`;
}

// Forms share one native dialog. On a write failure it stays open with the draft intact.
let submitDialog;
let dialogOpener;
function openDialog(title, fields, submitLabel, submit, destructive = false) {
  dialogOpener = document.activeElement;
  $("dialog-title").textContent = title;
  $("dialog-fields").innerHTML = fields;
  $("dialog-error").hidden = true;
  $("confirm").textContent = submitLabel;
  $("confirm").className = "button " + (destructive ? "danger" : "primary");
  submitDialog = submit;
  dialog.showModal();
}

function showTopicForm(topic) {
  openDialog(topic ? "Edit topic" : "New topic", `<div class="compact">
    <label>Name (up to 80 characters)<input name="name" required maxlength="80" value="${escapeText(topic?.name || "")}" autofocus></label>
    <label>Tab color<select name="color">${TOPIC_COLORS.map(color => option(color, color, topic?.color || "sage")).join("")}</select></label>
    </div>`, "Save topic", fields => {
    const name = fields.get("name").trim();
    if (!name) return "Enter a topic name";
    if (state.data.topics.some(item => item.id !== topic?.id && item.name.toLowerCase() === name.toLowerCase())) {
      return "A topic with this name already exists";
    }
    const saved = { ...topic, id: topic?.id || newId(state.data.topics), name, color: fields.get("color"),
      createdAt: topic?.createdAt || new Date().toISOString() };
    const topics = topic ? state.data.topics.map(item => item.id === saved.id ? saved : item) : [...state.data.topics, saved];
    return commit({ ...state.data, topics });
  });
}

function showCardForm(card) {
  if (!state.data.topics.length) return navigate("topics");
  const topicId = card?.topicId || state.filters.topic;
  openDialog(card ? "Edit flashcard" : "New flashcard", `<div class="compact">
    <label>Topic<select name="topicId" required>${topicOptions(topicId)}</select></label>
    <label>Question (up to 500 characters)<textarea name="question" required maxlength="500" rows="3" autofocus>${escapeText(card?.question || "")}</textarea></label>
    <label>Answer (up to 500 characters)<textarea name="answer" required maxlength="500" rows="4">${escapeText(card?.answer || "")}</textarea></label>
    ${card ? '<p class="meta">Editing the question or answer resets the card to New. Moving it keeps its review schedule.</p>' : ""}
    </div>`, "Save flashcard", fields => {
    const question = fields.get("question").trim();
    const answer = fields.get("answer").trim();
    const topicId = fields.get("topicId");
    if (!question || !answer) return "Enter both a question and an answer";
    if (!state.data.topics.some(topic => topic.id === topicId)) return "Choose an existing topic";
    const review = card && question === card.question && answer === card.answer
      ? card : { status: "new", nextReviewDate: null, lastReviewedAt: null };
    const saved = { ...review, id: card?.id || newId(state.data.cards), topicId, question, answer,
      createdAt: card?.createdAt || new Date().toISOString() };
    const cards = card ? state.data.cards.map(item => item.id === saved.id ? saved : item) : [...state.data.cards, saved];
    return commit({ ...state.data, cards });
  });
}

function confirmAction(title, message, label, action, destructive = true) {
  openDialog(title, `<p>${escapeText(message)}</p>`, label, action, destructive);
  $("cancel").focus();
}

$("dialog-form").addEventListener("submit", event => {
  event.preventDefault();
  const error = submitDialog(new FormData(event.currentTarget));
  if (error) {
    $("dialog-error").textContent = error;
    $("dialog-error").hidden = false;
    return;
  }
  dialog.close("saved");
  render();
  announce("Changes applied");
});
$("cancel").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  if (dialog.open) return;
  if (dialogOpener?.isConnected) dialogOpener.focus();
  else $("view-title").focus();
});

function deleteTopic(topic) {
  const total = state.data.cards.filter(card => card.topicId === topic.id).length;
  confirmAction("Delete topic?", `Delete “${topic.name}” and its ${count(total, "flashcard")}? This cannot be undone.`, "Delete topic", () => {
    const error = commit({ ...state.data, topics: state.data.topics.filter(item => item.id !== topic.id),
      cards: state.data.cards.filter(card => card.topicId !== topic.id) });
    if (!error && state.filters.topic === topic.id) state.filters.topic = "";
    return error;
  });
}

function deleteCard(card) {
  confirmAction("Delete flashcard?", "This flashcard and its review history will be removed.", "Delete flashcard", () =>
    commit({ ...state.data, cards: state.data.cards.filter(item => item.id !== card.id) }));
}

function resetCollection(useDemo) {
  confirmAction(useDemo ? "Load demo data?" : "Start fresh?",
    useDemo ? "Replace this collection with the ten demo cards?" : "Delete the topics and flashcards saved by StudyFlow?",
    useDemo ? "Load demo data" : "Start fresh", () => {
      const error = commit(useDemo ? demoCollection() : emptyCollection(), true);
      if (!error) {
        state.view = "dashboard";
        state.filters = { search: "", topic: "", status: "" };
        state.studyTopic = "";
        state.session = null;
        state.result = null;
      }
      return error;
    });
}

// A session keeps a snapshot of IDs. Review changes cannot reorder that snapshot.
function studyView() {
  if (state.result) {
    const { understood, needsReview } = state.result;
    return `<div class="study-column stack">
      <section class="panel compact"><h2>Session complete</h2>
        <p class="meta">Needs review comes back tomorrow. Understood comes back in three days.</p>
      </section>
      <dl class="metrics">
        <div><dt>Reviewed</dt><dd class="number num">${understood + needsReview}</dd></div>
        <div><dt>Understood</dt><dd class="number num">${understood}</dd></div>
        <div><dt>Needs review</dt><dd class="number num">${needsReview}</dd></div>
      </dl>
      <div class="actions">${button("Dashboard", "dashboard", { style: "primary" })}${button("Choose another topic", "study")}</div>
    </div>`;
  }
  if (state.session) {
    const session = state.session;
    const card = state.data.cards.find(item => item.id === session.queue[session.index]);
    const topic = state.data.topics.find(item => item.id === card.topicId);
    const position = session.index + 1;
    return `<div class="study-column stack">
      <div class="compact">
        <div class="session-top"><p class="meta num">Card ${position} of ${session.queue.length}</p>${button("Exit session", "exit")}</div>
        <progress aria-label="Session progress" max="${session.queue.length}" value="${session.index}"></progress>
      </div>
      <section class="panel flashcard stack">
        <div>${topicTab(topic)}</div>
        <div class="compact"><p class="meta">Question</p><h2 id="study-question" class="card-copy" tabindex="-1">${escapeText(card.question)}</h2></div>
        ${session.revealed ? `<div class="answer" id="study-answer" tabindex="-1"><p class="meta">Answer</p><p class="card-copy">${escapeText(card.answer)}</p></div>`
          : `<div>${button("Reveal answer", "reveal", { style: "primary" })}</div>`}
      </section>
      ${session.revealed ? `<section class="compact" aria-label="Rate your recall">
        <p>How well did you recall the answer?</p>
        <div class="actions">${button("Needs review", "rate", { id: "needs-review" })}${button("Understood", "rate", { id: "understood", style: "primary" })}</div>
        <p class="meta">Your rating sets the next review date</p>
        <p class="error" id="rating-error" role="alert" hidden></p>
      </section>` : ""}
    </div>`;
  }
  if (!state.data.topics.length) return emptyPanel("Create a topic first", "Add a topic and a flashcard to start practicing.", addTopic());
  const owner = state.data.topics.find(item => item.id === state.studyTopic) || state.data.topics[0];
  const cards = state.data.cards.filter(card => card.topicId === owner.id);
  const total = reviewQueue(cards, localDay(), state.practiceAll).length;
  return `<form id="study-setup" class="study-column panel stack">
    <h2>Set up a session</h2>
    <label>Topic<select id="study-topic">${topicOptions(owner.id)}</select></label>
    <fieldset><legend>Session mode</legend>
      <label class="radio"><input type="radio" name="practice" value="review" ${state.practiceAll ? "" : "checked"}>Review due and new cards</label>
      <label class="radio"><input type="radio" name="practice" value="all" ${state.practiceAll ? "checked" : ""}>Practice all cards</label>
      <p class="meta">Practice all includes future cards. Rating any card resets its next review date.</p>
    </fieldset>
    <p class="meta" role="status">${total ? `${count(total, "card")} in this session`
      : cards.length ? "You’re caught up on this topic. Choose Practice all to keep studying."
      : "This topic has no cards. Add a flashcard or choose another topic."}</p>
    <div class="actions">${total ? '<button class="button primary">Start session</button>' : button("View topics", "topics")}</div>
  </form>`;
}

function finishOrSkip() {
  const session = state.session;
  while (session.index < session.queue.length
      && !state.data.cards.some(card => card.id === session.queue[session.index])) session.index++;
  if (session.index === session.queue.length) {
    state.result = { understood: session.understood, needsReview: session.needsReview };
    state.session = null;
  }
}

function beginSession(topicId, practiceAll = false) {
  state.studyTopic = topicId;
  state.practiceAll = practiceAll;
  state.view = "study";
  state.result = null;
  const queue = reviewQueue(state.data.cards.filter(card => card.topicId === topicId), localDay(), practiceAll);
  state.session = queue.length ? { queue, index: 0, revealed: false, understood: 0, needsReview: 0 } : null;
  render(true);
}

function rateCard(status) {
  const session = state.session;
  if (!session?.revealed || !Object.hasOwn(REVIEW_DAYS, status)) return;
  const id = session.queue[session.index];
  const now = new Date();
  if (state.data.cards.some(card => card.id === id)) {
    const cards = state.data.cards.map(card => card.id === id
      ? { ...card, status, nextReviewDate: localDay(REVIEW_DAYS[status], now), lastReviewedAt: now.toISOString() } : card);
    const error = commit({ ...state.data, cards });
    if (error) {
      $("rating-error").textContent = error;
      $("rating-error").hidden = false;
      return;
    }
    if (status === "understood") session.understood++;
    else session.needsReview++;
  }
  session.index++;
  session.revealed = false;
  finishOrSkip();
  render();
  ($("study-question") || $("view-title")).focus();
}

function navigate(view, topicId = "") {
  if (state.session && view === "study") return;
  if (state.session) {
    confirmAction("Leave this session?", "Your ratings so far are kept. The remaining cards in this session will be cleared.",
      "Leave session", () => {
        state.session = null;
        state.view = view;
        return "";
      }, false);
    return;
  }
  state.view = view;
  state.result = null;
  if (view === "study") {
    state.studyTopic = topicId;
    state.practiceAll = false;
  }
  render(true);
}

document.addEventListener("click", event => {
  const control = event.target.closest("button");
  if (!control) return;
  const { view, action, id } = control.dataset;
  if (view) return navigate(view);
  const topic = state.data.topics.find(item => item.id === id);
  const card = state.data.cards.find(item => item.id === id);
  switch (action) {
    case "dashboard": return navigate("dashboard");
    case "topics": return navigate("topics");
    case "study": return navigate("study", id);
    case "browse-topic":
      state.filters = { search: "", topic: id, status: "" };
      return navigate("library");
    case "clear-filters":
      state.filters = { search: "", topic: "", status: "" };
      render();
      return $("filter-search").focus();
    case "add-topic": return showTopicForm();
    case "edit-topic": return showTopicForm(topic);
    case "delete-topic": return deleteTopic(topic);
    case "add-card": return showCardForm();
    case "edit-card": return showCardForm(card);
    case "delete-card": return deleteCard(card);
    case "load-demo": return resetCollection(true);
    case "quick-study": return beginSession(id);
    case "reveal":
      state.session.revealed = true;
      render();
      return $("study-answer").focus();
    case "rate": return rateCard(id);
    case "exit":
      return confirmAction("Exit session?", "Your ratings so far are kept. The remaining cards in this session will be cleared.",
        "Exit session", () => {
          state.session = null;
          return "";
        }, false);
  }
});

$("reset").addEventListener("click", () => resetCollection(false));
content.addEventListener("input", event => {
  if (event.target.id !== "filter-search") return;
  state.filters.search = event.target.value;
  $("library-results").innerHTML = libraryResults();
});
content.addEventListener("change", event => {
  const control = event.target;
  if (control.id === "filter-topic" || control.id === "filter-status") {
    state.filters[control.id === "filter-topic" ? "topic" : "status"] = control.value;
    $("library-results").innerHTML = libraryResults();
  } else if (control.id === "study-topic" || control.name === "practice") {
    state.studyTopic = $("study-topic").value;
    state.practiceAll = $("study-setup").elements.practice.value === "all";
    const value = control.value;
    render();
    if (control.id) $(control.id).focus();
    else $("study-setup").querySelector('[value="' + value + '"]').focus();
  }
});
content.addEventListener("submit", event => {
  if (event.target.id !== "study-setup") return;
  event.preventDefault();
  beginSession($("study-topic").value, state.practiceAll);
});

let displayedDay = localDay();
function refreshDay() {
  const today = localDay();
  if (today === displayedDay || dialog.open || state.session) return;
  displayedDay = today;
  render();
}
window.addEventListener("focus", refreshDay);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshDay(); });
window.addEventListener("beforeunload", event => {
  if (!state.session) return;
  event.preventDefault();
  event.returnValue = "";
});

render();
