// The class tracker (phase B8, 2026-11-10): the app follows Severin's class
// lesson by lesson and gets him ready for TOMORROW's lesson.
//
// Why: the class does about three practice-book pages a day — roughly one
// Power Maths lesson — and he does not always finish them; the books stay at
// school. So the app asks him at a check-in which lesson the class did, and the
// day's ten minutes go to the NEXT lesson's task type: when it turns up in class
// he has seen it already and does not lose the first minutes working out how it
// goes. This replaces the old guesswork about the class position (a new topic
// every six days, "we have not had this in class yet").
//
// Pure: dates and slices in, decisions out. No DOM, no store.

import { lessonById, lessonIndex, nextLesson, topicsTaughtBy, previewOf, lessonsOfUnit } from './content/lessons.js';
import { shuffle } from '../engine/rng.js';
import { topicById } from './content/index.js';
import { newMastery, scheduleAfterSession } from '../engine/mastery.js';
import { dueReviewTopics, reviewTier } from '../engine/scheduler.js';
import { addDays } from '../engine/storage.js';
import { BUILD } from '../shell/build.js';

// The daily round (decided 2026-11-10): 4 questions of tomorrow's lesson,
// easy -> medium, and 2 to keep earlier topics fresh. When he reported today's
// pages as not finished, 2 questions of today's lesson come first.
export const PREVIEW_TIERS = [1, 1, 2, 2];
export const CATCHUP_TIERS = [1, 2];
export const PREVIEW_REVIEW_ITEMS = 2;
// A day whose next lesson has no content yet (book 6B/6C before it lands) is a
// review round of the same length as a normal one.
export const REVIEW_DAY_ITEMS = 6;
export const REVIEW_DAY_TOPICS = 3;

// ------------------------------------------------------------------ calendar

// 0 = Sunday … 6 = Saturday, for a 'YYYY-MM-DD' key (local calendar date, so
// no time zone can shift it to the day before).
export function weekday(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function isSchoolDay(day) {
  const w = weekday(day);
  return w >= 1 && w <= 5;
}

// Today on a weekday; the Friday before on a weekend.
export function lastSchoolDay(today) {
  let d = today;
  while (!isSchoolDay(d)) d = addDays(d, -1);
  return d;
}

// ------------------------------------------------------------------ position

export function hasPosition(slice) {
  return !!slice.school?.pos;
}

// Is a check-in owed? On a school day: when there was none today. At the
// weekend: when there was none since Friday — so a Friday he forgot is still
// asked about on Saturday, and a weekend after a Friday check-in asks nothing.
// Holidays look like school days to this rule; "No new lesson today" is one tap.
export function checkinDue(slice, today) {
  const last = slice.school?.lastCheckin;
  if (!last) return true;
  return last < lastSchoolDay(today);
}

// The lesson the class is expected to do next, or null before the first
// check-in (the app does not know where the class is yet) and after the last.
export function predictedLesson(slice) {
  const pos = slice.school?.pos;
  return pos ? nextLesson(pos) : null;
}

// A topic the class has finished in school joins the review pool. Mastery
// earned in the app (previews, map practice) is kept; a topic with none starts
// neutral. Stars are left alone — only practice in the app earns them.
export function markTaught(slice, topicId, today) {
  if (slice.completed.includes(topicId)) return false;
  slice.completed.push(topicId);
  slice.mastery[topicId] ??= newMastery(50);
  scheduleAfterSession(slice.mastery[topicId], today);
  return true;
}

// Record a check-in. `lesson` is a lesson id, or null for "no new lesson
// today"; `finished` is whether he finished those pages (null when not asked).
// One entry per day: a second check-in on the same day is a correction, so it
// first undoes the earlier one (each entry remembers the position before it).
// Jumping several lessons ahead (a check-in he missed) and stepping back both
// work. Topics already marked taught stay taught on a step back.
// Mutates the slice; returns { pos, taught: [topicIds newly in the pool] }.
// `note: 'test'` records the day the class wrote its unit test; it also ends
// the test practice (B11).
export function applyCheckin(slice, today, { lesson = null, finished = null, note = null } = {}) {
  const s = slice.school;
  if (lesson && !lessonById(lesson)) throw new Error('unknown lesson ' + lesson);
  const prior = s.log.find((e) => e.day === today);
  if (prior) {
    s.pos = prior.before ?? null;
    s.log = s.log.filter((e) => e !== prior);
  }
  const before = s.pos;
  if (lesson) s.pos = lesson;
  s.log.push({ day: today, lesson, finished: lesson ? finished : null, before, ...(note ? { note } : {}) });
  s.lastCheckin = today;
  if (note === 'test') clearTest(slice);
  const taught = [];
  if (s.pos) {
    for (const id of topicsTaughtBy(s.pos)) if (markTaught(slice, id, today)) taught.push(id);
  }
  return { pos: s.pos, taught };
}

// The lesson whose pages he did NOT finish, when that is what he reported at
// the latest check-in; null otherwise.
export function catchUpLesson(slice) {
  const last = slice.school?.log?.at(-1);
  return last?.lesson && last.finished === false ? last.lesson : null;
}

// ------------------------------------------------------------------ the round

// Review topics for the round: due first (weakest, most overdue), then the
// weakest completed ones, never a topic the round already practises.
function reviewTopics(slice, today, exclude, max) {
  const out = [];
  const add = (id) => {
    if (out.length < max && !exclude.has(id) && !out.includes(id) && topicById(id)) out.push(id);
  };
  for (const id of dueReviewTopics(slice, today)) add(id);
  const weakest = slice.completed
    .filter((id) => slice.mastery[id])
    .sort((a, b) => slice.mastery[a].score - slice.mastery[b].score);
  for (const id of weakest) add(id);
  return out;
}

// What today's round is made of. Pure: the item specs, not the questions.
//   target     — tomorrow's lesson id (null before the first check-in / after the last)
//   hasPreview — false when that lesson has no content yet → a review round
//   catchUp    — the unfinished lesson whose 2 questions open the round, or null
//   introAt    — index of the first preview item (the intro is shown there)
//   items      — [{ part: 'catchup'|'preview'|'review', lessonId, topicId, tier }]
export function planPreview(slice, today, rng) {
  const target = predictedLesson(slice);
  const tp = target ? previewOf(target.id) : null;
  const catchUp = catchUpLesson(slice);
  const cp = catchUp && catchUp !== target?.id ? previewOf(catchUp) : null;

  const items = [];
  if (cp) {
    for (const tier of CATCHUP_TIERS) {
      items.push({ part: 'catchup', lessonId: catchUp, topicId: cp.lesson.topicId, tier });
    }
  }
  const introAt = tp ? items.length : null;
  if (tp) {
    for (const tier of PREVIEW_TIERS) {
      items.push({ part: 'preview', lessonId: target.id, topicId: tp.lesson.topicId, tier });
    }
  }

  const exclude = new Set([tp?.lesson.topicId, cp?.lesson.topicId].filter(Boolean));
  const count = tp ? PREVIEW_REVIEW_ITEMS : REVIEW_DAY_ITEMS;
  const pool = reviewTopics(slice, today, exclude, tp ? PREVIEW_REVIEW_ITEMS : REVIEW_DAY_TOPICS);
  for (let i = 0; i < count && pool.length; i++) {
    const topicId = pool[i % pool.length];
    items.push({ part: 'review', lessonId: null, topicId, tier: reviewTier(slice.mastery[topicId]?.score ?? 50, rng) });
  }

  return {
    target: target?.id ?? null,
    hasPreview: !!tp,
    catchUp: cp ? catchUp : null,
    introAt,
    items,
  };
}

// Build the round as a session object for the shared session screen. The
// questions are generated here and stored finished (see shell/build.js for why
// the BUILD stamp matters). Preview and catch-up items count as 'practice' for
// the summary; `tag` says which one they are for the screen.
export function buildPreviewSession(slice, today, rng) {
  const plan = planPreview(slice, today, rng);
  const seen = [];
  const gen = (fn, tier) => {
    let q = fn(rng, tier);
    for (let i = 0; i < 4 && seen.includes(q.prompt); i++) q = fn(rng, tier);
    seen.push(q.prompt);
    if (seen.length > 6) seen.shift();
    return q;
  };
  const items = plan.items.map((it) => {
    if (it.part === 'review') {
      const t = topicById(it.topicId);
      return { q: gen((r, tier) => t.gen(r, tier), it.tier), topicId: it.topicId, part: 'review', tag: 'review' };
    }
    const p = previewOf(it.lessonId);
    return { q: gen(p.gen, it.tier), topicId: it.topicId, lessonId: it.lessonId, part: 'practice', tag: it.part };
  });
  return {
    day: today,
    build: BUILD,
    kind: 'preview',
    lessonId: plan.target,
    hasPreview: plan.hasPreview,
    catchUpId: plan.catchUp,
    introAt: plan.introAt,
    newTopic: null,
    phase: plan.hasPreview && plan.introAt === 0 ? 'explain' : 'items',
    items, idx: 0,
    results: [],
    diag: {},
    startedAt: Date.now(),
    segIdx: 0,
  };
}

// A topic-shaped view of a lesson's warm-up, so the existing lesson screen
// (explainView, explanationSheet, the tutor) can show it unchanged.
export function previewTopicView(lessonId) {
  const p = previewOf(lessonId);
  if (!p) return null;
  return {
    id: p.topic.id,
    strand: p.topic.strand,
    emoji: p.topic.emoji,
    title: p.lesson.title,
    shortTitle: p.lesson.title,
    explanation: { segments: p.segments },
    example: p.example,
    faqs: p.topic.faqs ?? [],
  };
}

// ------------------------------------------------------------------ unit tests (B11)

// The class writes a test at the end of a unit. Once Severin or a parent has
// entered the day, practice for the whole unit becomes the main card on Today
// until the test is over. Decided 2026-11-17: the round uses the normal
// practice mechanics (hint, second try) — it is practice for a test, not a
// mock exam.

export const TEST_TIER = 2;
export const TRICKY_TIERS = [1, 2];

export function setTest(slice, unit, day, today) {
  slice.school.test = { unit, day, set: today };
  return slice.school.test;
}

export function clearTest(slice) {
  slice.school.test = null;
}

// The announced test while it still lies ahead. On the test day itself it stays
// until that day's check-in, so a practice round before school still works and
// the card is gone once he has reported the day.
export function activeTest(slice, today) {
  const t = slice.school?.test;
  if (!t) return null;
  if (today < t.day) return t;
  if (today === t.day && slice.school.lastCheckin !== today) return t;
  return null;
}

// The unit a test is most likely about: the one of the last reported lesson.
export function testUnitDefault(slice) {
  const l = lessonById(slice.school?.pos);
  return l ? l.unit : null;
}

// The lessons of a unit that have something to practise.
export function testLessons(unit) {
  return lessonsOfUnit(unit).filter((l) => previewOf(l.id)).map((l) => l.id);
}

// The big test prep (B13, 2026-12-13): the Unit 5 test came a week late after
// Severin was ill, and the evening before it Sebastian wanted a long round for
// the car, beside the normal one. Part 1 goes through the unit lesson by lesson
// (easy, then standard; the lesson is named); part 2 is a mixed test: every
// lesson once more, plus test-style word problems from each topic's tier 3.
export const LONG_PART1_TIERS = [1, 2];
export const LONG_WORD_PROBLEMS = 2; // per topic of the unit
export const WORD_PROBLEM_TIER = 3;

// The topics a unit's lessons belong to, each with its last lesson — a word
// problem of the topic is booked there, so the summary counts it per lesson.
function unitTopics(unit) {
  const last = new Map();
  for (const id of testLessons(unit)) last.set(previewOf(id).lesson.topicId, id);
  return [...last].map(([topicId, lessonId]) => ({ topicId, lessonId }));
}

// A short unit takes every share of the round several times over, so its big
// test prep is still a long one: Unit 6 has four lessons and one topic, and a
// single pass gave 14 questions (2026-12-14, the evening before its test).
export const LONG_MIN = 25;

function longOnce(unit) {
  const n = testLessons(unit).length;
  return n * LONG_PART1_TIERS.length + n + unitTopics(unit).length * LONG_WORD_PROBLEMS;
}

// How often each share comes: 1 for Units 4 and 5, 2 for Unit 6.
export function longReps(unit) {
  const once = longOnce(unit);
  return once ? Math.max(1, Math.ceil(LONG_MIN / once)) : 1;
}

// How many questions the big test prep of a unit has (Unit 5: 18 + 9 + 4 = 31;
// Unit 6: (8 + 4 + 2) x 2 = 28).
export function longTestCount(unit) {
  return longOnce(unit) * longReps(unit);
}

// How many part-1 questions each lesson gets (Unit 5: 2, Unit 6: 4).
export function longPerLesson(unit) {
  return LONG_PART1_TIERS.length * longReps(unit);
}

// The question specs of a round: { id, tier, section, topic? }.
function testSpecs(rng, unit, lessonIds, long) {
  const specs = [];
  if (lessonIds?.length) {
    for (const id of lessonIds) for (const tier of TRICKY_TIERS) specs.push({ id, tier });
    return specs;
  }
  const lessons = testLessons(unit);
  if (!long) {
    for (const id of shuffle(rng, lessons)) specs.push({ id, tier: TEST_TIER });
    return specs;
  }
  // Part 1 builds up inside each lesson: the easy ones first (Unit 6: 1, 1, 2, 2).
  const k = longReps(unit);
  for (const id of lessons) {
    for (const tier of LONG_PART1_TIERS) for (let i = 0; i < k; i++) specs.push({ id, tier, section: 1 });
  }
  const mixed = [];
  for (let i = 0; i < k; i++) for (const id of lessons) mixed.push({ id, tier: TEST_TIER, section: 2 });
  for (const { topicId, lessonId } of unitTopics(unit)) {
    for (let i = 0; i < LONG_WORD_PROBLEMS * k; i++) {
      mixed.push({ id: lessonId, tier: WORD_PROBLEM_TIER, section: 2, topic: topicId });
    }
  }
  return specs.concat(shuffle(rng, mixed));
}

// The test round as a session. Full round: one question per lesson of the unit
// at the standard tier, shuffled the way a test mixes them (Unit 4: eleven, the
// usual sitting). With `lessonIds`: the "tricky ones" round, two questions per
// lesson, easy then standard, in book order. With `long`: the big test prep.
export function buildTestSession(slice, today, rng, unit, lessonIds = null, { long = false } = {}) {
  const tricky = !!lessonIds?.length;
  const specs = testSpecs(rng, unit, lessonIds, long && !tricky);
  const seen = [];
  const items = specs.map(({ id, tier, section, topic }) => {
    const p = previewOf(id);
    // A word problem comes from the topic's own generator, the rest from the lesson's.
    const fn = topic ? (r, t) => topicById(topic).gen(r, t) : p.gen;
    let q = fn(rng, tier);
    for (let i = 0; i < 6 && seen.includes(q.prompt); i++) q = fn(rng, tier);
    seen.push(q.prompt);
    return {
      q, topicId: topic ?? p.lesson.topicId, lessonId: id, part: 'practice', tag: 'test',
      ...(section ? { section } : {}),
      ...(topic ? { word: true } : {}),
    };
  });
  return {
    day: today,
    build: BUILD,
    kind: 'test',
    testUnit: unit,
    tricky,
    ...(long && !tricky ? { long: true } : {}),
    lessonIds: [...new Set(specs.map((s) => s.id))],
    newTopic: null,
    phase: 'items',
    items, idx: 0,
    results: [],
    diag: {},
    startedAt: Date.now(),
    segIdx: 0,
  };
}

// First-try results per lesson, in book order: [{ lessonId, ok, total }]. A
// lesson is "practise more" unless every one of its questions was right first time.
export function testResults(s) {
  const by = new Map((s.lessonIds ?? []).map((id) => [id, { lessonId: id, ok: 0, total: 0 }]));
  for (const r of s.results ?? []) {
    const e = r.lessonId && by.get(r.lessonId);
    if (!e) continue;
    e.total += 1;
    if (r.ok) e.ok += 1;
  }
  return [...by.values()]
    .filter((e) => e.total > 0)
    .sort((a, b) => lessonIndex(a.lessonId) - lessonIndex(b.lessonId))
    .map((e) => ({ ...e, solid: e.ok === e.total }));
}

export function weakLessons(s) {
  return testResults(s).filter((e) => !e.solid).map((e) => e.lessonId);
}

// Where the class is in the book, for the progress line: 1-based lesson count.
export function lessonsDone(slice) {
  const i = lessonIndex(slice.school?.pos);
  return i < 0 ? 0 : i + 1;
}
