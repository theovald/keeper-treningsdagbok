// Data model, sample data and load calculations. Works in the browser and Node.
(function (root) {
    const DAY_MS = 86400000;

    const FOOD_ITEMS = ["Frokost", "Lunsj", "Middag", "Mellommåltid", "Nok drikke"];

    const PERIODS = [
        { name: "Grunntrening", weeks: 4, targetLoad: 2600 },
        { name: "Oppkjøring", weeks: 3, targetLoad: 3000 },
        { name: "Sesongstart", weeks: 3, targetLoad: 2300 },
    ];

    const THEMES = [
        "1 mot 1", "Innlegg", "Nærskudd", "Spill med føttene", "Utspark",
        "Plassering", "Fallteknikk", "Reaksjon", "Overkropp", "Bein og hofte",
    ];

    function isoDate(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
    }

    function parseDate(s) {
        const [y, m, d] = s.split("-").map(Number);
        return new Date(y, m - 1, d);
    }

    function mondayOf(date) {
        const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const offset = (d.getDay() + 6) % 7;
        return new Date(d.getTime() - offset * DAY_MS);
    }

    function addDays(date, n) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
    }

    function sessionLoad(s) {
        return Number(s.minutes) * Number(s.rpe);
    }

    function weekLoad(sessions, monday) {
        const from = isoDate(monday);
        const to = isoDate(addDays(monday, 6));
        return sessions
            .filter((s) => s.date >= from && s.date <= to)
            .reduce((sum, s) => sum + sessionLoad(s), 0);
    }

    // Ratio between this week and the average of the four weeks before it.
    function loadRatio(sessions, monday) {
        const current = weekLoad(sessions, monday);
        const previous = [1, 2, 3, 4]
            .map((i) => weekLoad(sessions, addDays(monday, -7 * i)))
            .filter((v) => v > 0);
        if (previous.length < 2) return null;
        const avg = previous.reduce((a, b) => a + b, 0) / previous.length;
        return current / avg;
    }

    function ratioLabel(ratio) {
        if (ratio === null) return { text: "For lite data", level: "ok" };
        if (ratio > 1.3) return { text: "Høy økning", level: "high" };
        if (ratio < 0.8) return { text: "Lav uke", level: "low" };
        return { text: "Jevn økning", level: "ok" };
    }

    function periodFor(state, monday) {
        const start = parseDate(state.periodStart);
        const weekIndex = Math.round((monday - mondayOf(start)) / (7 * DAY_MS));
        let acc = 0;
        for (const p of PERIODS) {
            if (weekIndex >= acc && weekIndex < acc + p.weeks) {
                return { ...p, week: weekIndex - acc + 1 };
            }
            acc += p.weeks;
        }
        return null;
    }

    // Deterministic pseudo random so the sample data looks the same every time.
    function rng(seed) {
        let s = seed;
        return () => {
            s = (s * 9301 + 49297) % 233280;
            return s / 233280;
        };
    }

    function sampleState(today) {
        const rand = rng(42);
        const pick = (arr) => arr[Math.floor(rand() * arr.length)];
        const thisMonday = mondayOf(today);
        const firstMonday = addDays(thisMonday, -7 * 7);

        const goals = [
            { id: "g1", name: "Raskere ned i 1 mot 1", horizon: "kort", progress: 55, plannedSessions: 6 },
            { id: "g2", name: "Tryggere på innlegg i trafikk", horizon: "kort", progress: 35, plannedSessions: 6 },
            { id: "g3", name: "Spille med begge bein under press", horizon: "lang", progress: 40, plannedSessions: 4 },
            { id: "g4", name: "Ta steget til A-laget", horizon: "lang", progress: 20, plannedSessions: 0 },
        ];

        const sessions = [];
        const days = {};
        const fieldPlan = [
            ["Felt", "Styrke"], ["Felt", null], [null, null], ["Felt", "Styrke"],
            ["Felt", null], ["Kamp", null], [null, null],
        ];

        for (let w = 0; w < 9; w++) {
            const monday = addDays(firstMonday, 7 * w);
            const intensityBoost = w >= 4 && w <= 6 ? 1 : 0;
            for (let d = 0; d < 7; d++) {
                const date = addDays(monday, d);
                const iso = isoDate(date);
                const isFuture = date > today;
                const plan = fieldPlan[d];
                const restDay = plan[0] === null;
                days[iso] = {
                    rest: restDay,
                    food: isFuture ? [] : FOOD_ITEMS.filter(() => rand() > 0.2),
                    note: "",
                };
                if (isFuture) continue;
                plan.forEach((type, i) => {
                    if (!type) return;
                    const isStrength = type === "Styrke";
                    const rpe = Math.min(10, Math.max(2,
                        Math.round((isStrength ? 5 : 6) + intensityBoost + (rand() * 3 - 1.5))));
                    const goal = isStrength ? "" : pick(goals.slice(0, 3)).id;
                    sessions.push({
                        id: `s${iso}-${i + 1}`,
                        date: iso,
                        slot: i + 1,
                        type,
                        theme: isStrength ? pick(["Overkropp", "Bein og hofte"]) : type === "Kamp" ? "Seriekamp" : pick(THEMES.slice(0, 8)),
                        content: isStrength ? "Knebøy, utfall, mageøvelser" : type === "Kamp" ? "90 min, 2 baklengs" : "Oppvarming, teknikk, spillsituasjoner",
                        minutes: isStrength ? 45 : type === "Kamp" ? 90 : 75,
                        intensity: rpe >= 7 ? "Høy" : rpe >= 5 ? "Middels" : "Lav",
                        rpe,
                        feel: Math.min(5, Math.max(1, Math.round(3 + rand() * 2 - 0.5))),
                        physical: Math.min(5, Math.max(1, Math.round(4 - intensityBoost + rand() * 2 - 1))),
                        mental: Math.min(5, Math.max(1, Math.round(3.5 + rand() * 2 - 1))),
                        goal,
                        note: "",
                        video: type === "Kamp" ? "https://www.youtube.com/results?search_query=goalkeeper+highlights" : "",
                        avgHr: 120 + rpe * 5,
                        maxHr: 150 + rpe * 5,
                        comments: type === "Kamp"
                            ? [
                                { from: "Trener", text: "Bra posisjonering på innlegg. Se på klippet fra 2. omgang før tirsdag." },
                                { from: "Keeper", text: "Skal se. Følte meg sen ned på det andre målet." },
                            ]
                            : rand() > 0.85 ? [{ from: "Trener", text: "God innsats, husk restitusjon i kveld." }] : [],
                    });
                });
            }
        }

        return {
            keeper: "Mia, 17 år, G19 (oppdiktet)",
            periodStart: isoDate(firstMonday),
            goals,
            sessions,
            days,
        };
    }

    const api = {
        FOOD_ITEMS, PERIODS, THEMES, isoDate, parseDate, mondayOf, addDays,
        sessionLoad, weekLoad, loadRatio, ratioLabel, periodFor, sampleState,
    };
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    else root.Model = api;
})(typeof window !== "undefined" ? window : globalThis);
