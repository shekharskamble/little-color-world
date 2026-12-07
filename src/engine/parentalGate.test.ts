import { isGateAnswer, makeGateQuestion, typeDigit } from './parentalGate';

describe('parental gate', () => {
  it('asks two-digit sums that always carry or borrow, with two-digit answers', () => {
    const ops = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const q = makeGateQuestion();
      ops.add(q.op);
      for (const n of [q.a, q.b]) {
        expect(n).toBeGreaterThanOrEqual(10);
        expect(n).toBeLessThanOrEqual(99);
      }
      if (q.op === '+') {
        expect(q.answer).toBe(q.a + q.b);
        expect((q.a % 10) + (q.b % 10)).toBeGreaterThanOrEqual(10); // a carry
      } else {
        expect(q.answer).toBe(q.a - q.b);
        expect(q.a % 10).toBeLessThan(q.b % 10); // a borrow
      }
      // Never a single digit, so one tap can never pass; never three, the pad stops at two.
      expect(q.answer).toBeGreaterThanOrEqual(10);
      expect(q.answer).toBeLessThanOrEqual(99);
    }
    expect([...ops].sort()).toEqual(['+', '−']);
  });

  it('stays in range at the extremes of the random numbers', () => {
    for (const r of [0, 0.4999, 0.5, 0.999]) {
      const q = makeGateQuestion(() => r);
      expect(q.answer).toBeGreaterThanOrEqual(10);
      expect(q.answer).toBeLessThanOrEqual(99);
    }
  });

  it('accepts only the exact answer', () => {
    const q = { a: 47, op: '+' as const, b: 28, answer: 75 };
    expect(isGateAnswer(q, '75')).toBe(true);
    expect(isGateAnswer(q, '7')).toBe(false);
    expect(isGateAnswer(q, '57')).toBe(false);
    expect(isGateAnswer(q, '')).toBe(false);
  });

  it('stops at two digits', () => {
    expect(typeDigit('', 4)).toBe('4');
    expect(typeDigit('4', 2)).toBe('42');
    expect(typeDigit('42', 7)).toBe('42');
  });
});
