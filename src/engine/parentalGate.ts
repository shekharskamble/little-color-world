/**
 * The parental gate's question (docs/UX.md "Parental gate"): a sum a grown-up answers on a number pad and a child aged
 * 2–5 cannot.
 *
 * Owner 2026-12-07: addition or subtraction instead of multiplication. To stay out of a preschooler's reach (App Store
 * Kids Category, guideline 1.3) both numbers have two digits and the sum always carries (47 + 28) or the difference
 * always borrows (63 − 19). Every answer has two digits (11 to 99), so one lucky tap can never pass.
 */
export type GateOp = '+' | '−';
export type GateQuestion = { a: number; op: GateOp; b: number; answer: number };

type Rand = () => number;

const between = (rand: Rand, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

export function makeGateQuestion(rand: Rand = Math.random): GateQuestion {
  if (rand() < 0.5) {
    // Addition with a carry: units add to 10 or more; tens keep the total under 100.
    const ua = between(rand, 2, 9);
    const ub = between(rand, 10 - ua, 9); // ua + ub ≥ 10
    const ta = between(rand, 1, 7);
    const tb = between(rand, 1, 8 - ta); // ta + tb + 1 ≤ 9
    const a = ta * 10 + ua;
    const b = tb * 10 + ub;
    return { a, op: '+', b, answer: a + b };
  }
  // Subtraction with a borrow: a's units smaller than b's; the answer stays two digits.
  const ub = between(rand, 2, 9);
  const ua = between(rand, 0, ub - 1);
  const tb = between(rand, 1, 7);
  const ta = between(rand, tb + 2, 9); // (ta − 1 − tb) ≥ 1 tens left
  const a = ta * 10 + ua;
  const b = tb * 10 + ub;
  return { a, op: '−', b, answer: a - b };
}

/** Longest answer is 99, so input stops at two digits. */
export const GATE_MAX_DIGITS = 2;

/** `typed` with `digit` added, unless it is already as long as any answer can be. */
export const typeDigit = (typed: string, digit: number): string => (typed.length >= GATE_MAX_DIGITS ? typed : `${typed}${digit}`);

export const isGateAnswer = (q: GateQuestion, typed: string): boolean => typed !== '' && Number(typed) === q.answer;
