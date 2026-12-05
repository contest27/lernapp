// Which questions are done on paper (B12, 2026-12-05).
//
// A question whose method is written — column addition and subtraction, short
// and long multiplication, short and long division, the decimal versions of
// them — opens the question screen with the scratchpad already out
// (ui/scratchpad.js). Every other question offers it behind a button.
//
// The decision is read off the prompt text, because the Y5 review topics are
// verbatim copies of the Y5 trainer and cannot carry a flag. Y6 content may set
// `q.written` (true or false) where the text cannot tell, e.g. a bar model whose
// numbers sit in the picture. The rules were fitted to a sweep of every
// generator on 2026-12-05; the tests pin them with real prompts.
//
// Pure: no DOM, so the test page and the session screen run the same code.

// A number as the prompts print it: thousands commas, optional decimals.
const NUM = '\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?';
const NUM_RE = new RegExp(NUM, 'g');
// "a op b". The ASCII hyphen is never an operator here: the prompts write minus
// as U+2212, and an ASCII "-" is a negative coordinate or a sequence term.
const CALC_RE = new RegExp(`(${NUM})\\s*([+−×÷])\\s*(${NUM})`, 'g');

// The prompt says outright that this is not a written calculation.
const NOT_WRITTEN = new RegExp([
  '\\bestimat', '\\bmental', 'known fact', 'in your head', 'as one number',
  '\\bround', '\\bdigit', 'value of', 'more than', 'less than', 'checks? that',
  '%', 'percent', 'factor', 'prime', '\\bmultiples?\\b', 'squared', '²', 'sequence',
].join('|'), 'i');

// The prompt names a written method.
const WRITTEN = /column method|use columns|long multiplication|long division|short division|bus stop/i;

// Prompt HTML to plain text. A fraction becomes one placeholder: its digits run
// together as text (11/12 reads "1112") and would look like a big number.
export function plainPrompt(html) {
  return String(html ?? '')
    .replace(/<span class="frac">.*?<\/span>/g, ' ▭ ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const digitsOf = (s) => s.replace(/[,.]/g, '');
// Digits that carry work: 80,000 has one, 61,047 has five, 0.08 has one.
export const sigDigits = (s) => digitsOf(s).replace(/^0+/, '').replace(/0+$/, '').length;
// Digits as written, leading zeros dropped: 80,000 has five.
const allDigits = (s) => digitsOf(s).replace(/^0+/, '').length || 1;
// 10, 100, 1,000 — and 1, which nobody writes out either.
const powerOfTen = (s) => /^0*10*$/.test(digitsOf(s));

// Is one explicit calculation a written one?
function hardCalc(a, op, b) {
  const sa = sigDigits(a), sb = sigDigits(b);
  if (op === '+' || op === '−') {
    // 80,000 − 61,047 is the classic exchange across zeros; 4,500 + 3,200 and
    // 5.9 − 1.4 are mental.
    return Math.min(allDigits(a), allDigits(b)) >= 3 && Math.max(sa, sb) >= 3;
  }
  if (powerOfTen(a) || powerOfTen(b)) return false; // a shift, not a method
  if (op === '×') return sa + sb >= 4; // 7.85 × 6, 32 × 18 — not 25 × 4 or 40 × 18
  return sa >= 3; // ÷: 784 ÷ 4, 6.48 ÷ 2 — not 72 ÷ 3 or 4,500 ÷ 300
}

// For content: mark a question whose text cannot say it is written (the
// numbers sit in a picture, or "a fortnight" hides the 14). Returns q.
export function onPaper(q, written = true) {
  q.written = written;
  return q;
}

export function needsPaper(q) {
  if (!q) return false;
  if (typeof q.written === 'boolean') return q.written;
  if (!['num', 'mc', 'tf'].includes(q.kind)) return false;
  const t = plainPrompt(q.prompt);
  if (NOT_WRITTEN.test(t)) return false;
  if (WRITTEN.test(t)) return true;

  let explicit = false;
  for (const m of t.matchAll(CALC_RE)) {
    explicit = true;
    if (hardCalc(m[1], m[2], m[3])) return true;
  }
  // "11 + 27 ÷ 3" is order of operations, not a column sum.
  if (explicit || q.kind !== 'num') return false;

  // A word problem: the calculation is in the story. Powers of ten do not
  // count — "□ × 1,000 = 3,520" is a shift.
  const nums = (t.match(NUM_RE) ?? []).filter((n) => !powerOfTen(n));
  if (nums.length < 2) return false;
  // "127 scouts, tents for 6" (short division) ...
  if (nums.some((n) => sigDigits(n) >= 3)) return true;
  // ... or "34 rows of 46 chairs" (long multiplication). Whole 2-digit numbers
  // only: 1,600 + 4,300 and 4.2 − 1.1 are mental.
  return nums.filter((n) => /^\d{2}$/.test(n)).length >= 2;
}
