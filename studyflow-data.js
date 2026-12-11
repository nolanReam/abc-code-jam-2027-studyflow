"use strict";

const STORAGE_KEY = "studyflow.v1";
const TOPIC_COLORS = ["sage", "slate", "ochre", "plum"];
const STATUS_LABELS = { new: "New", "needs-review": "Needs review", understood: "Understood" };
const REVIEW_DAYS = { "needs-review": 1, understood: 3 };

function localDay(offset = 0, date = new Date()) {
  // Move by calendar days, including across daylight saving changes.
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0")).join("-");
}

function reviewGroup(card, today) {
  if (card.status === "new") return 2;
  if (card.nextReviewDate < today) return 0;
  return card.nextReviewDate === today ? 1 : 3;
}

function reviewQueue(cards, today, practiceAll = false) {
  return cards.filter(card => practiceAll || reviewGroup(card, today) < 3)
    .sort((a, b) => reviewGroup(a, today) - reviewGroup(b, today)
      || (a.nextReviewDate || "").localeCompare(b.nextReviewDate || "")
      || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
    .map(card => card.id);
}

function topicStats(data, today) {
  return data.topics.map(topic => {
    const cards = data.cards.filter(card => card.topicId === topic.id);
    const groups = [0, 0, 0, 0];
    cards.forEach(card => groups[reviewGroup(card, today)]++);
    const [overdue, dueToday, fresh] = groups;
    const understood = cards.filter(card => card.status === "understood").length;
    return {
      topic, total: cards.length, overdue, due: overdue + dueToday, fresh,
      eligible: overdue + dueToday + fresh,
      understanding: cards.length ? Math.round(100 * understood / cards.length) : null
    };
  });
}

function recommend(stats) {
  return stats.filter(item => item.eligible > 0)
    .sort((a, b) => b.eligible - a.eligible || b.overdue - a.overdue
      || a.topic.name.localeCompare(b.topic.name, "en") || a.topic.id.localeCompare(b.topic.id))[0];
}

function emptyCollection() {
  return { schemaVersion: 1, startedWithDemo: false, topics: [], cards: [] };
}

function newId(items) {
  let id;
  do {
    id = globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  } while (items.some(item => item.id === id));
  return id;
}

function validCollection(data) {
  const text = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
  const timestamp = value => typeof value === "string" && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString() === value;
  const calendarDay = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
  if (data?.schemaVersion !== 1 || typeof data.startedWithDemo !== "boolean"
      || !Array.isArray(data.topics) || !Array.isArray(data.cards)) return false;
  const topicIds = new Set(), names = new Set(), cardIds = new Set();
  for (const topic of data.topics) {
    if (!topic || !text(topic.id, 120) || !text(topic.name, 80) || !TOPIC_COLORS.includes(topic.color)
        || !timestamp(topic.createdAt) || topicIds.has(topic.id)) return false;
    const name = topic.name.trim().toLowerCase();
    if (names.has(name)) return false;
    topicIds.add(topic.id);
    names.add(name);
  }
  for (const card of data.cards) {
    if (!card || !text(card.id, 120) || cardIds.has(card.id) || !topicIds.has(card.topicId)
        || !text(card.question, 500) || !text(card.answer, 500) || !timestamp(card.createdAt)
        || !Object.hasOwn(STATUS_LABELS, card.status)) return false;
    if (card.status === "new") {
      if (card.nextReviewDate !== null || card.lastReviewedAt !== null) return false;
    } else if (!calendarDay(card.nextReviewDate) || !timestamp(card.lastReviewedAt)) return false;
    cardIds.add(card.id);
  }
  return true;
}

function loadCollection() {
  let raw;
  try { raw = localStorage.getItem(STORAGE_KEY); }
  catch { return { data: demoCollection(), mode: "temporary" }; }
  if (raw === null) {
    const data = demoCollection();
    return { data, mode: saveCollection(data) ? "saved" : "temporary" };
  }
  try {
    const data = JSON.parse(raw);
    if (validCollection(data)) return { data, mode: "saved" };
  } catch {
    // Keep the stored copy until the student explicitly replaces it.
  }
  return { data: emptyCollection(), mode: "recovery" };
}

function saveCollection(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function demoCollection(now = new Date()) {
  const dateAt = offset => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
  const entries = [
    ["Biology", "sage", [
      ["What is the main job of chlorophyll?", "It absorbs light energy for photosynthesis.", "understood", -2],
      ["During osmosis, what moves across the membrane?", "Water molecules.", "needs-review", -1],
      ["Where does most of a human cell’s DNA reside?", "In the nucleus.", "understood", 0],
      ["What is a producer in a food web?", "An organism that makes its own food, such as a plant using sunlight."]
    ]],
    ["Algebra", "slate", [
      ["Solve 3x + 5 = 20", "Subtract 5, then divide by 3. x = 5.", "needs-review", -1],
      ["What is the slope between (1, 2) and (3, 6)?", "(6 − 2) ÷ (3 − 1) = 2."],
      ["Expand 2(x − 4)", "2x − 8.", "understood", 2]
    ]],
    ["History", "ochre", [
      ["What makes a letter a primary source?", "It offers firsthand evidence from the time being studied.", "understood", 2],
      ["Why did settlements often grow near rivers?", "Rivers provided water, transport, and fertile soil for farming.", "understood", 1],
      ["What does chronology tell us?", "The order in which events happened.", "needs-review", 1]
    ]]
  ];
  const data = emptyCollection();
  data.startedWithDemo = true;
  const createdAt = dateAt(-7).toISOString();
  entries.forEach(([name, color, cards], index) => {
    const topicId = "demo-topic-" + (index + 1);
    data.topics.push({ id: topicId, name, color, createdAt });
    cards.forEach(([question, answer, status = "new", offset], cardIndex) => {
      data.cards.push({
        id: topicId + "-card-" + (cardIndex + 1), topicId, question, answer, status, createdAt,
        nextReviewDate: status === "new" ? null : localDay(offset, now),
        lastReviewedAt: status === "new" ? null : dateAt(offset - REVIEW_DAYS[status]).toISOString()
      });
    });
  });
  return data;
}
