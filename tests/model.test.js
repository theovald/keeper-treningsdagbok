const test = require("node:test");
const assert = require("node:assert");
const M = require("../js/model.js");

test("session load is minutes times RPE", () => {
    assert.strictEqual(M.sessionLoad({ minutes: 75, rpe: 6 }), 450);
});

test("week load sums only sessions in that week", () => {
    const monday = new Date(2026, 11, 7);
    const sessions = [
        { date: "2026-12-07", minutes: 60, rpe: 5 },
        { date: "2026-12-13", minutes: 30, rpe: 4 },
        { date: "2026-12-14", minutes: 90, rpe: 9 },
    ];
    assert.strictEqual(M.weekLoad(sessions, monday), 420);
});

test("ratio label flags a sharp increase", () => {
    assert.strictEqual(M.ratioLabel(1.5).level, "high");
    assert.strictEqual(M.ratioLabel(1.0).level, "ok");
    assert.strictEqual(M.ratioLabel(null).text, "For lite data");
});

test("sample data has two sessions on some days and planned rest days", () => {
    const s = M.sampleState(new Date(2026, 11, 11));
    const perDay = {};
    s.sessions.forEach((x) => { perDay[x.date] = (perDay[x.date] || 0) + 1; });
    assert.ok(Object.values(perDay).some((n) => n === 2));
    assert.ok(Object.values(s.days).some((d) => d.rest));
});
