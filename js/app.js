(function () {
    const M = window.Model;
    const STORAGE_KEY = "keeper-treningsdagbok-v1";
    const DAY_NAMES = ["Man", "Tir", "Ons", "Tor", "Fre", "Lør", "Søn"];
    const FACES = ["😣", "😕", "😐", "🙂", "😄"];
    const TODAY = new Date();

    const WISHES = [
        ["En helhetlig oversikt over totalbelastning", "Uke-fanen og Belastning-fanen"],
        ["Inneholder treningsøkt 1 og 2", "To rader per dag i uken, valg av økt i skjemaet"],
        ["Kosthold og ernæring", "Kryss for måltider og drikke per dag"],
        ["Planlagte restitusjonsdager", "Marker fri på dagen, vises i ukeplanen"],
        ["Når treningen var, tema, intensitet og hvordan det gikk", "Dato, tema, intensitet og fjes i skjemaet"],
        ["Kan skrive inn forskjellige ting, men fortsatt enkel og oversiktlig", "Fritekst for innhold og notat, resten er klikk"],
        ["Gir oversikt over innhold, belastning og hvile", "Ukeplanen viser alt på én skjerm"],
        ["Progresjon på utviklingsmålene", "Mål-fanen med fremdrift og antall økter per mål"],
        ["Lett å føre og tar kort tid", "Standardverdier og klikk, under ett minutt per økt"],
        ["Kartlegger både fysisk og mental form", "To skalaer per økt, snitt per uke"],
        ["Økt på felt eller styrke, innhold i grove trekk", "Type og innhold i skjemaet"],
        ["Belastning og opplevd belastning", "Planlagt intensitet og opplevd belastning 1–10"],
        ["Periodisering", "Perioder med plan for ukebelastning"],
        ["Fri", "Fridager vises i ukeplanen"],
        ["Verktøy for både kort og lang sikt", "Mål på kort og lang sikt, uke og periode"],
        ["Målsetting", "Mål-fanen"],
        ["Belastning, intensitet, varighet og innhold", "Alle fire føres per økt"],
        ["En god kommunikasjonskanal mellom utøver og trener", "Kommentarer per økt i Historikk, bytt mellom Keeper og Trener øverst"],
        ["At den rydder mine rotete tanker og notater", "«Rydd notatene» under Ny økt"],
        ["Detaljert og oversiktlig, med oppslag og statistikk", "Historikk med søk, filter og tall per tema"],
        ["Strukturert historikk som bidrar til utvikling", "Historikk-fanen, alle økter med mål, video og kommentarer"],
        ["Gap-analyse ut fra definerte mål", "Mål-fanen viser plan mot gjennomført i perioden"],
        ["Hente data fra sensorer", "«Hent fra klokken» fyller inn puls (simulert i demoen)"],
        ["Dekker fullt innhold for perioden", "Periodisering og ukeplan med økt 1 og 2"],
        ["Tydelig oversikt for både trener og utøver", "Samme visning for begge, rollebytte øverst"],
        ["Helhetsbildet av keeperens belastning", "Uke-fanen og Belastning-fanen"],
        ["Daglig RPE", "Opplevd belastning per økt, sum per dag og uke"],
        ["Video av kampsituasjoner til analyse", "Videolenke per økt og kamp"],
        ["Treneren legger inn data og følger progresjonen over tid", "Belastning over uker og fremdrift per mål"],
    ];

    const TIDY_TOPICS = [
        ["Belastning og kropp", ["sliten", "vond", "støl", "tung", "belastning", "søvn", "sov", "skade", "kropp", "bein", "rygg", "styrke"]],
        ["Teknikk", ["fotarbeid", "innlegg", "1 mot 1", "en mot en", "skudd", "utspark", "fall", "plassering", "grep", "føttene", "reaksjon"]],
        ["Mentalt", ["nervøs", "trygg", "selvtillit", "fokus", "glad", "frustrert", "motivert", "stress", "gikk bra", "gikk dårlig"]],
        ["Plan og mål", ["kamp", "mål", "plan", "neste", "uke", "må", "skal", "trener"]],
    ];

    let state = load();
    let weekMonday = M.mondayOf(TODAY);
    let role = "Keeper";

    function load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) { /* fall back to sample data */ }
        return M.sampleState(TODAY);
    }

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function el(tag, attrs, ...children) {
        const node = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([k, v]) => {
            if (k === "class") node.className = v;
            else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
            else node.setAttribute(k, v);
        });
        children.flat().forEach((c) => {
            if (c === null || c === undefined || c === false) return;
            node.append(c instanceof Node ? c : document.createTextNode(String(c)));
        });
        return node;
    }

    function dayInfo(iso) {
        if (!state.days[iso]) state.days[iso] = { rest: false, food: [], note: "" };
        return state.days[iso];
    }

    function fmtDate(d) {
        return d.toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
    }

    function weekNumber(d) {
        const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        const dayNum = t.getUTCDay() || 7;
        t.setUTCDate(t.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
        return Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
    }

    function rpeClass(rpe) {
        if (rpe >= 8) return "rpe-high";
        if (rpe >= 5) return "rpe-mid";
        return "rpe-low";
    }

    function avg(list) {
        return list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;
    }

    function stat(label, value, extra) {
        return el("div", { class: "stat" + (extra ? " " + extra : "") },
            el("span", { class: "stat-value" }, value),
            el("span", { class: "stat-label" }, label));
    }

    // ---------- Week view ----------
    function renderWeek() {
        const sunday = M.addDays(weekMonday, 6);
        document.getElementById("week-title").textContent =
            `Uke ${weekNumber(weekMonday)}, ${fmtDate(weekMonday)}–${fmtDate(sunday)}`;
        const period = M.periodFor(state, weekMonday);
        document.getElementById("week-period").textContent = period
            ? `${period.name}, uke ${period.week} av ${period.weeks}. Plan: ${period.targetLoad} i belastning.`
            : "Utenfor planlagt periode";

        const from = M.isoDate(weekMonday);
        const to = M.isoDate(sunday);
        const weekSessions = state.sessions.filter((s) => s.date >= from && s.date <= to);
        const loadSum = M.weekLoad(state.sessions, weekMonday);
        const ratio = M.ratioLabel(M.loadRatio(state.sessions, weekMonday));
        const restDays = Array.from({ length: 7 }, (_, i) => dayInfo(M.isoDate(M.addDays(weekMonday, i))))
            .filter((d) => d.rest).length;
        const phys = avg(weekSessions.map((s) => Number(s.physical)));
        const ment = avg(weekSessions.map((s) => Number(s.mental)));
        const foodDays = Array.from({ length: 7 }, (_, i) => dayInfo(M.isoDate(M.addDays(weekMonday, i))));
        const foodScore = Math.round(100 * foodDays.reduce((a, d) => a + d.food.length, 0) / (7 * M.FOOD_ITEMS.length));

        const stats = document.getElementById("week-stats");
        stats.replaceChildren(
            stat("Totalbelastning", loadSum, `load-${ratio.level}`),
            stat("Mot snittet av 4 uker", ratio.text, `load-${ratio.level}`),
            stat("Økter", weekSessions.length),
            stat("Fridager", restDays),
            stat("Fysisk form", phys === null ? "–" : `${phys.toFixed(1)} / 5`),
            stat("Mental form", ment === null ? "–" : `${ment.toFixed(1)} / 5`),
            stat("Kosthold", `${foodScore} %`),
        );

        const grid = document.getElementById("week-grid");
        grid.replaceChildren();
        for (let i = 0; i < 7; i++) {
            const date = M.addDays(weekMonday, i);
            const iso = M.isoDate(date);
            const info = dayInfo(iso);
            const isToday = iso === M.isoDate(TODAY);
            const daySessions = weekSessions.filter((s) => s.date === iso);
            const slots = [1, 2].map((slot) => {
                const s = daySessions.find((x) => Number(x.slot) === slot);
                if (!s) return el("div", { class: "slot empty" }, `Økt ${slot}`);
                return el("div", { class: `slot ${rpeClass(s.rpe)}`, title: s.content || "" },
                    el("div", { class: "slot-top" },
                        el("span", { class: "tag" }, s.type),
                        el("span", { class: "face" },
                            s.video ? "🎬 " : "",
                            s.comments && s.comments.length ? `💬${s.comments.length} ` : "",
                            FACES[s.feel - 1] || "")),
                    el("strong", {}, s.theme),
                    el("span", { class: "slot-meta" }, `${s.minutes} min · RPE ${s.rpe}`));
            });
            const food = el("div", { class: "food-dots", title: info.food.join(", ") },
                M.FOOD_ITEMS.map((f) => el("span", { class: info.food.includes(f) ? "dot on" : "dot" })));
            grid.append(el("button", {
                class: "day" + (info.rest ? " rest" : "") + (isToday ? " today" : ""),
                onclick: () => openLog(iso),
            },
            el("div", { class: "day-head" },
                el("span", {}, DAY_NAMES[i]),
                el("span", { class: "muted" }, fmtDate(date))),
            info.rest && daySessions.length === 0
                ? el("div", { class: "rest-badge" }, "Fri / restitusjon")
                : slots,
            food));
        }
    }

    // ---------- Log view ----------
    function openLog(iso) {
        const form = document.getElementById("log-form");
        form.date.value = iso;
        const taken = state.sessions.filter((s) => s.date === iso).map((s) => Number(s.slot));
        form.slot.value = taken.includes(1) && !taken.includes(2) ? "2" : "1";
        loadDay();
        showView("log");
    }

    function buildScales() {
        document.querySelectorAll(".scale").forEach((box) => {
            const name = box.dataset.name;
            const wrap = el("div", { class: "faces" });
            FACES.forEach((face, i) => {
                const id = `${name}-${i + 1}`;
                wrap.append(
                    el("input", { type: "radio", name, value: String(i + 1), id, ...(i === 3 ? { checked: "" } : {}) }),
                    el("label", { for: id, title: `${i + 1} av 5` }, face));
            });
            box.append(wrap);
        });
    }

    function fillGoalSelect() {
        const sel = document.getElementById("goal-select");
        sel.replaceChildren(el("option", { value: "" }, "Ingen"),
            ...state.goals.map((g) => el("option", { value: g.id }, g.name)));
    }

    function loadDay() {
        const iso = document.getElementById("log-form").date.value;
        const info = dayInfo(iso);
        document.getElementById("day-rest").checked = info.rest;
        document.getElementById("day-note").value = info.note || "";
        const checks = document.getElementById("food-checks");
        checks.replaceChildren(...M.FOOD_ITEMS.map((f) => {
            const input = el("input", { type: "checkbox", value: f });
            input.checked = info.food.includes(f);
            input.addEventListener("change", () => {
                info.food = M.FOOD_ITEMS.filter((x) =>
                    checks.querySelector(`input[value="${x}"]`).checked);
                save();
            });
            return el("label", { class: "chip" }, input, f);
        }));
    }

    function onLogSubmit(e) {
        e.preventDefault();
        const f = e.target;
        const data = Object.fromEntries(new FormData(f).entries());
        const session = {
            id: `s${data.date}-${data.slot}`,
            date: data.date,
            slot: Number(data.slot),
            type: data.type,
            theme: data.theme.trim(),
            content: data.content.trim(),
            minutes: Number(data.minutes),
            intensity: data.intensity,
            rpe: Number(data.rpe),
            feel: Number(data.feel),
            physical: Number(data.physical),
            mental: Number(data.mental),
            goal: data.goal,
            note: data.note.trim(),
            video: data.video.trim(),
            avgHr: data.avgHr ? Number(data.avgHr) : null,
            maxHr: data.maxHr ? Number(data.maxHr) : null,
            comments: [],
        };
        const existing = state.sessions.find((s) => s.id === session.id);
        if (existing && existing.comments) session.comments = existing.comments;
        state.sessions = state.sessions.filter((s) => s.id !== session.id);
        state.sessions.push(session);
        dayInfo(session.date).rest = false;
        save();
        weekMonday = M.mondayOf(M.parseDate(session.date));
        const msg = document.getElementById("log-msg");
        msg.textContent = `Lagret økt ${session.slot}, ${session.theme}. Belastning ${M.sessionLoad(session)}.`;
        f.theme.value = "";
        f.content.value = "";
        f.note.value = "";
        f.video.value = "";
        f.avgHr.value = "";
        f.maxHr.value = "";
        loadDay();
        setTimeout(() => { msg.textContent = ""; }, 4000);
    }

    // ---------- Load view ----------
    function renderLoad() {
        const weeks = [];
        const start = M.mondayOf(M.parseDate(state.periodStart));
        for (let i = 0; i < 10; i++) {
            const monday = M.addDays(start, 7 * i);
            const period = M.periodFor(state, monday);
            weeks.push({
                monday,
                load: M.weekLoad(state.sessions, monday),
                target: period ? period.targetLoad : null,
                period,
                future: monday > TODAY,
            });
        }
        const max = Math.max(...weeks.map((w) => Math.max(w.load, w.target || 0))) * 1.1;
        const W = 720, H = 260, pad = 36, bw = (W - pad * 2) / weeks.length;
        const y = (v) => H - pad - (v / max) * (H - pad * 2);
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("class", "chart");
        const add = (tag, attrs, text) => {
            const n = document.createElementNS(ns, tag);
            Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
            if (text !== undefined) n.textContent = text;
            svg.append(n);
            return n;
        };
        weeks.forEach((w, i) => {
            const x = pad + i * bw;
            const ratio = M.ratioLabel(M.loadRatio(state.sessions, w.monday));
            if (w.load > 0) {
                add("rect", {
                    x: x + 6, y: y(w.load), width: bw - 12, height: H - pad - y(w.load),
                    rx: 4, class: `bar bar-${ratio.level}`,
                });
                add("text", { x: x + bw / 2, y: y(w.load) - 6, class: "bar-label" }, w.load);
            }
            if (w.target) {
                add("line", { x1: x + 2, x2: x + bw - 2, y1: y(w.target), y2: y(w.target), class: "target" });
            }
            add("text", { x: x + bw / 2, y: H - pad + 16, class: "axis" }, `U${weekNumber(w.monday)}`);
        });
        add("line", { x1: pad, x2: W - pad, y1: H - pad, y2: H - pad, class: "baseline" });
        document.getElementById("load-chart").replaceChildren(svg);

        const current = M.weekLoad(state.sessions, M.mondayOf(TODAY));
        const last = M.weekLoad(state.sessions, M.addDays(M.mondayOf(TODAY), -7));
        const ratio = M.ratioLabel(M.loadRatio(state.sessions, M.addDays(M.mondayOf(TODAY), -7)));
        document.getElementById("load-stats").replaceChildren(
            stat("Denne uken så langt", current),
            stat("Forrige uke", last, `load-${ratio.level}`),
            stat("Forrige uke mot snittet", ratio.text, `load-${ratio.level}`),
        );

        let acc = 0;
        document.getElementById("periods").replaceChildren(...M.PERIODS.map((p) => {
            const from = M.addDays(start, 7 * acc);
            acc += p.weeks;
            const to = M.addDays(start, 7 * acc - 1);
            const active = TODAY >= from && TODAY <= to;
            return el("div", { class: "period-card" + (active ? " active" : ""), style: `flex:${p.weeks}` },
                el("strong", {}, p.name),
                el("span", {}, `${fmtDate(from)}–${fmtDate(to)}`),
                el("span", { class: "muted" }, `${p.weeks} uker, plan ${p.targetLoad} per uke`));
        }));
    }

    // ---------- Goals view ----------
    function renderGoals() {
        const list = document.getElementById("goal-list");
        list.replaceChildren();
        ["kort", "lang"].forEach((horizon) => {
            list.append(el("h2", {}, horizon === "kort" ? "Kort sikt" : "Lang sikt"));
            state.goals.filter((g) => g.horizon === horizon).forEach((g) => {
                const linked = state.sessions.filter((s) => s.goal === g.id);
                const period = M.periodFor(state, M.mondayOf(TODAY));
                const periodStart = period ? M.isoDate(M.addDays(M.mondayOf(TODAY), -7 * (period.week - 1))) : "";
                const done = linked.filter((s) => s.date >= periodStart).length;
                const planned = g.plannedSessions || 0;
                const gap = planned - done;
                const recent = linked.slice(-6).map((s) => FACES[s.feel - 1]).join(" ");
                const range = el("input", { type: "range", min: "0", max: "100", step: "5", value: String(g.progress) });
                const pct = el("span", { class: "pct" }, `${g.progress} %`);
                const bar = el("div", { class: "progress" }, el("div", { style: `width:${g.progress}%` }));
                range.addEventListener("input", () => {
                    g.progress = Number(range.value);
                    pct.textContent = `${g.progress} %`;
                    bar.firstChild.style.width = `${g.progress}%`;
                    save();
                });
                list.append(el("div", { class: "card goal" },
                    el("div", { class: "goal-head" }, el("strong", {}, g.name), pct),
                    bar,
                    el("div", { class: "goal-meta" },
                        el("span", {}, `${linked.length} økter jobbet med målet`),
                        recent ? el("span", {}, `Siste økter: ${recent}`) : null),
                    planned ? el("div", { class: "gap " + (gap > 0 ? "gap-open" : "gap-closed") },
                        el("strong", {}, "Gap-analyse denne perioden: "),
                        `plan ${planned} økter, gjennomført ${done}. `,
                        gap > 0 ? `Mangler ${gap}.` : "Planen er nådd.") : null,
                    el("label", { class: "small" }, "Juster fremdrift", range)));
            });
        });
    }

    function onGoalSubmit(e) {
        e.preventDefault();
        const f = e.target;
        state.goals.push({
            id: `g${Date.now()}`,
            name: f.name.value.trim(),
            horizon: f.horizon.value,
            progress: 0,
            plannedSessions: 6,
        });
        save();
        f.reset();
        fillGoalSelect();
        renderGoals();
    }

    // ---------- History ----------
    function renderHistory() {
        const q = document.getElementById("search").value.trim().toLowerCase();
        const type = document.getElementById("type-filter").value;
        const goalName = (id) => (state.goals.find((g) => g.id === id) || {}).name || "";
        const list = state.sessions
            .filter((s) => !type || s.type === type)
            .filter((s) => !q || [s.theme, s.content, s.note, goalName(s.goal),
                ...(s.comments || []).map((c) => c.text)].join(" ").toLowerCase().includes(q))
            .sort((a, b) => (b.date + b.slot).localeCompare(a.date + a.slot));

        const byTheme = {};
        list.forEach((s) => {
            const t = (byTheme[s.theme] = byTheme[s.theme] || { n: 0, min: 0, rpe: [], feel: [] });
            t.n += 1; t.min += Number(s.minutes); t.rpe.push(Number(s.rpe)); t.feel.push(Number(s.feel));
        });
        const rows = Object.entries(byTheme).sort((a, b) => b[1].n - a[1].n);
        document.getElementById("theme-stats").replaceChildren(
            el("tr", {}, ...["Tema", "Økter", "Minutter", "Snitt RPE", "Snitt følelse"].map((h) => el("th", {}, h))),
            ...rows.map(([name, t]) => el("tr", {},
                el("td", {}, name), el("td", {}, t.n), el("td", {}, t.min),
                el("td", {}, avg(t.rpe).toFixed(1)), el("td", {}, FACES[Math.round(avg(t.feel)) - 1]))));

        document.getElementById("history-list").replaceChildren(...list.slice(0, 40).map((s) => {
            const comments = el("div", { class: "comments" },
                ...(s.comments || []).map((c) => el("div", { class: `comment ${c.from === "Trener" ? "from-coach" : ""}` },
                    el("strong", {}, `${c.from}: `), c.text)));
            const input = el("input", { placeholder: `Skriv som ${role.toLowerCase()}` });
            const send = () => {
                if (!input.value.trim()) return;
                s.comments = s.comments || [];
                s.comments.push({ from: role, text: input.value.trim() });
                save();
                renderHistory();
            };
            input.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });
            return el("div", { class: "card entry" },
                el("div", { class: "entry-head" },
                    el("strong", {}, `${fmtDate(M.parseDate(s.date))}, økt ${s.slot}: ${s.theme}`),
                    el("span", { class: "tag" }, s.type),
                    el("span", { class: "muted" }, `${s.minutes} min · ${s.intensity} · RPE ${s.rpe} · belastning ${M.sessionLoad(s)}`),
                    el("span", {}, FACES[s.feel - 1])),
                el("div", { class: "muted" },
                    s.content,
                    s.goal ? ` · Mål: ${goalName(s.goal)}` : "",
                    s.avgHr ? ` · Puls ${s.avgHr}/${s.maxHr}` : "",
                    ` · Fysisk ${s.physical}/5, mental ${s.mental}/5`),
                s.note ? el("div", {}, s.note) : null,
                s.video ? el("a", { href: s.video, target: "_blank", rel: "noopener" }, "🎬 Se video") : null,
                comments,
                el("div", { class: "comment-input" }, input,
                    el("button", { class: "ghost", type: "button", onclick: send }, "Send")));
        }));
    }

    // ---------- Tidy notes ----------
    function tidyNotes() {
        const text = document.getElementById("dump").value;
        const sentences = text.split(/[.!?\n]+/).map((x) => x.trim()).filter(Boolean);
        const groups = {};
        sentences.forEach((sentence) => {
            const lower = sentence.toLowerCase();
            const hit = TIDY_TOPICS.find(([, words]) => words.some((w) => lower.includes(w)));
            const topic = hit ? hit[0] : "Annet";
            (groups[topic] = groups[topic] || []).push(sentence.charAt(0).toUpperCase() + sentence.slice(1));
        });
        const order = [...TIDY_TOPICS.map(([t]) => t), "Annet"];
        document.getElementById("tidy-out").replaceChildren(...order.filter((t) => groups[t]).map((t) =>
            el("div", { class: "tidy-group" }, el("strong", {}, t),
                el("ul", {}, ...groups[t].map((x) => el("li", {}, x))))));
    }

    function fetchSensor() {
        const f = document.getElementById("log-form");
        const rpe = Number(f.rpe.value);
        const avgHr = 120 + rpe * 5 + Math.round(Math.random() * 6);
        f.avgHr.value = avgHr;
        f.maxHr.value = avgHr + 25 + Math.round(Math.random() * 8);
        const msg = document.getElementById("log-msg");
        msg.textContent = "Puls hentet fra klokken (simulert i demoen).";
        setTimeout(() => { msg.textContent = ""; }, 4000);
    }

    // ---------- Wishes ----------
    function renderWishes() {
        document.getElementById("wish-list").replaceChildren(...WISHES.map(([wish, where]) =>
            el("li", {}, el("span", { class: "check" }, "✓"),
                el("div", {}, el("strong", {}, wish), el("span", { class: "muted" }, where)))));
    }

    // ---------- Navigation ----------
    function showView(name) {
        document.querySelectorAll(".view").forEach((v) => { v.hidden = v.id !== `view-${name}`; });
        document.querySelectorAll("#tabs button").forEach((b) => {
            b.classList.toggle("active", b.dataset.view === name);
        });
        if (name === "week") renderWeek();
        if (name === "load") renderLoad();
        if (name === "goals") renderGoals();
        if (name === "wishes") renderWishes();
        if (name === "history") renderHistory();
        window.scrollTo(0, 0);
    }

    function init() {
        document.getElementById("keeper-name").textContent = state.keeper;
        document.getElementById("theme-list").replaceChildren(
            ...M.THEMES.map((t) => el("option", { value: t })));
        buildScales();
        fillGoalSelect();

        const form = document.getElementById("log-form");
        form.date.value = M.isoDate(TODAY);
        form.rpe.addEventListener("input", () => {
            document.getElementById("rpe-out").textContent = form.rpe.value;
        });
        form.date.addEventListener("change", loadDay);
        form.addEventListener("submit", onLogSubmit);
        loadDay();

        document.getElementById("day-rest").addEventListener("change", (e) => {
            dayInfo(form.date.value).rest = e.target.checked;
            save();
        });
        document.getElementById("day-note").addEventListener("input", (e) => {
            dayInfo(form.date.value).note = e.target.value;
            save();
        });

        document.getElementById("goal-form").addEventListener("submit", onGoalSubmit);
        document.getElementById("search").addEventListener("input", renderHistory);
        document.getElementById("type-filter").addEventListener("change", renderHistory);
        document.getElementById("tidy").addEventListener("click", tidyNotes);
        document.getElementById("fetch-sensor").addEventListener("click", fetchSensor);
        document.querySelectorAll(".role button").forEach((b) => {
            b.addEventListener("click", () => {
                role = b.dataset.role;
                document.querySelectorAll(".role button").forEach((x) => x.classList.toggle("active", x === b));
                if (!document.getElementById("view-history").hidden) renderHistory();
            });
        });
        document.getElementById("prev-week").addEventListener("click", () => {
            weekMonday = M.addDays(weekMonday, -7);
            renderWeek();
        });
        document.getElementById("next-week").addEventListener("click", () => {
            weekMonday = M.addDays(weekMonday, 7);
            renderWeek();
        });
        document.querySelectorAll("#tabs button").forEach((b) => {
            b.addEventListener("click", () => showView(b.dataset.view));
        });
        document.getElementById("reset").addEventListener("click", () => {
            localStorage.removeItem(STORAGE_KEY);
            state = M.sampleState(TODAY);
            weekMonday = M.mondayOf(TODAY);
            document.getElementById("keeper-name").textContent = state.keeper;
            fillGoalSelect();
            loadDay();
            showView("week");
        });

        showView("week");
    }

    init();
})();
