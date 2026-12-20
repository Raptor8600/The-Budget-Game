/* Upbringing: where you start, wisdom, traits earned in childhood, aptitudes (experience that
   carries into careers), endless mode's slower aging and skipping ahead. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const CH = BG.childhood, CR = BG.creative;
    const UB = BG.upbringing = {};
    Object.assign(D.CLUB_SKILLS, D.NEW_CLUB_SKILLS);
    const age = (s) => U.age(s.month, s);

    // ---- Stages & endless aging ----------------------------------------------------------------
    UB.stageAt = (a) => [...D.LIFE_STAGES].reverse().find(x => a >= x.from) || D.LIFE_STAGES[0];
    UB.stageName = (s) => (s.stage === 'college' ? 'College student' : UB.stageAt(age(s)).name);
    // How many years of life pass per year of play. Endless mode stretches childhood and youth.
    UB.ageRate = (s) => (s.endless ? UB.stageAt(age(s)).rate : 1);
    UB.ageTick = (s) => { s.lifeMonths = (s.lifeMonths ?? s.month - 1) + UB.ageRate(s); };

    // ---- Starting at a given stage --------------------------------------------------------------
    UB.WARN = 'Starting later skips your upbringing. You won\'t get childhood traits (like Scrappy, Champion or Street smart), club and competition experience that helps specific careers, a college background, or the wisdom earned from life lessons.';
    UB.startAt = (s, stageId, o = {}) => {
        const st = D.START_STAGES[stageId] || D.START_STAGES.young;
        s.wisdom = 0;
        if (st.kid) { CH.start(s, { age: o.age ?? st.age, dev: o.dev, keepLast: o.keepLast }); UB.skippedYears(s, s.startAge); return; }
        if (st.college) {
            CH.start(s, { age: 17, dev: o.dev, keepLast: o.keepLast });
            UB.skippedYears(s, 18);
            s.kid.decision = [{ id: 'state', admitted: true, won: [], total: 0 }];
            CH.enroll(s, 'state', o.major || 'business');
            s.startAge = 18; s.lifeMonths = 0;
            return;
        }
        s.stage = 'adult';
        s.startAge = st.age;
        const k = st.age >= 45 ? 2.2 : st.age >= 30 ? 1.5 : 1;
        s.income = s.previousIncome = Math.round(s.income * k / 50) * 50;
        s.cash = Math.round(s.cash * (k === 1 ? 1 : k * 3));
        s.savings += st.age >= 45 ? 60000 : st.age >= 30 ? 15000 : 0;
        if (st.age >= 30) s.job = { title: st.age >= 45 ? 'Senior Manager' : 'Project Manager', mode: 'hybrid', happinessMod: 0 };
        s.family = BG.family.make(s, { ...(o.dev || {}), last: s.player.last });
        s.family.parents.forEach(p => { p.bond = 55; if (st.age >= 45) p.job = 'Retired'; });
    };
    // Years you didn't play give only plain growing-up: base skills, milestones, nothing special.
    UB.skippedYears = (s, a) => {
        const k = s.kid;
        if (!k) return;
        for (const n of Object.keys(k.skills)) k.skills[n] = Math.round(10 + Math.min(a, 18) * 1.8 + Math.random() * 6);
        for (const x of D.CHILD_ACTIONS) if (x.milestone && a > x.age[1] && x.milestone !== 'license') k.milestones[x.milestone] = true;
        if (a >= 6) k.gpa = Math.round((2.4 + Math.random() * 0.9) * 100) / 100;
        s.wisdom = Math.round(a * 0.3);
        k.skipped = a;
    };

    // ---- Wisdom ------------------------------------------------------------------------------------
    // Wisdom comes slower the more you already have.
    UB.addWisdom = (s, n) => { const w = s.wisdom || 0; s.wisdom = U.clamp(w + (n > 0 ? n * Math.max(0.1, 1 - w / 100) : n), 0, 100); };
    UB.wisdomLabel = (w) => w >= 80 ? 'Sage' : w >= 60 ? 'Wise' : w >= 40 ? 'Seasoned' : w >= 20 ? 'Learning' : 'Green';
    // Wise people see trouble coming: bad random events can be dodged or softened. Every bad event teaches a lesson.
    const applyEvent = G.applyEvent;
    G.applyEvent = (s, ev) => {
        const bad = (ev.cash || 0) < 0 || (ev.happy || 0) < 0;
        const w = s.wisdom || 0;
        if (bad && w > 0 && s.stage !== 'child') {
            if (U.chance(w / 300)) { G.note(`🦉 Saw it coming: ${ev.title}`, `Experience kicked in and you avoided it entirely. (Wisdom ${Math.round(w)})`, 'good'); return; }
            if (U.chance(w / 160)) {
                const soft = { ...ev, cash: ev.cash ? Math.round(ev.cash / 2) : ev.cash, happy: ev.happy ? Math.round(ev.happy / 2) : ev.happy, text: `${ev.text} You handled it well, so it hurt half as much.` };
                applyEvent(s, soft); UB.addWisdom(s, 0.2); return;
            }
        }
        applyEvent(s, ev);
        if (bad) UB.addWisdom(s, 0.2); // a life lesson
    };

    // ---- Experience (aptitudes) ------------------------------------------------------------------------
    const bump = (o, id) => { o[id] = (o[id] || 0) + 1; };
    UB.trackKid = (s) => {
        const k = s.kid; if (!k) return;
        k.exp = k.exp || { club: {}, extra: {}, teenjob: {}, campus: {}, campusjob: {} };
        if (s.stage === 'child') { k.clubs.forEach(id => bump(k.exp.club, id)); k.extras.forEach(id => bump(k.exp.extra, id)); if (k.job) bump(k.exp.teenjob, k.job); }
        if (s.stage === 'college' && s.college) { s.college.clubs.forEach(id => bump(k.exp.campus, id)); if (s.college.job) bump(k.exp.campusjob, s.college.job); }
    };
    // Points grow with years of experience, with diminishing returns: a year teaches a lot, ten years teach more.
    UB.aptFromExp = (exp, major) => {
        const apt = {};
        const add = (map, months) => { for (const [a, w] of Object.entries(map || {})) apt[a] = (apt[a] || 0) + w * Math.pow(months / 12, 0.7); };
        for (const kind of ['club', 'extra', 'teenjob', 'campus']) for (const [id, m] of Object.entries((exp || {})[kind] || {})) add(D.APT_SOURCES[kind][id], m);
        if (major) add(D.APT_SOURCES.major[major], 12);
        for (const a of Object.keys(apt)) apt[a] = Math.round(Math.min(100, apt[a]));
        return apt;
    };
    UB.apt = (s, a) => ((s.apt || {})[a] || 0);
    UB.addApt = (s, a, n) => { s.apt = s.apt || {}; s.apt[a] = U.clamp((s.apt[a] || 0) + n, 0, 100); };
    UB.topApts = (s, n = 4) => Object.entries(s.apt || {}).filter(([, v]) => v >= 5).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, Math.round(v)]);

    // ---- Traits from childhood ----------------------------------------------------------------------------
    UB.traitsFor = (s) => {
        const k = s.kid, f = s.family || (s.formerFamilies || []).slice(-1)[0], h = (k && k.history) || {}, out = [];
        if (!k || (k.skipped && k.skipped >= 17)) return out;
        const sk = k.skills, years = (m) => Object.values(m || {}).reduce((a, b) => a + b, 0) / 12;
        const add = (id, ok) => { if (ok && !out.includes(id)) out.push(id); };
        const bracket = f ? f.bracket : 'poverty';
        add('scrappy', ['poverty', 'working'].includes(bracket) || (f && f.hardship >= 1));
        add('silver', ['wealthy', 'dynasty'].includes(bracket));
        add('resilient', h.foster || h.adopted || h.kickedOut || h.abandoned || s.homeless);
        add('loved', f && f.love >= 75 && !h.kickedOut);
        add('athlete', sk.athletic >= 65);
        add('bookworm', sk.smarts >= 70 || k.gpa >= 3.7);
        add('charmer', sk.social >= 70);
        add('hustler', years(k.exp && k.exp.teenjob) >= 1.5 || sk.business >= 60);
        add('artist', sk.creative >= 68);
        add('champion', k.awards.some(a => a.level === 3));
        add('leader', k.leadership);
        add('streetwise', h.kickedOut || s.homeless || k.trouble >= 40 || (k.maxTrouble || 0) >= 60);
        add('disciplined', f && f.strictness >= 70 && k.gpa >= 3);
        return out;
    };
    UB.has = (s, t) => (s.traits || []).includes(t);
    UB.finalize = (s) => {
        const k = s.kid; if (!k) return;
        s.traits = UB.traitsFor(s);
        const ex = k.exp || {};
        s.activityYears = Math.round(['club', 'extra', 'campus'].reduce((a, kind) => a + Object.values(ex[kind] || {}).reduce((x, m) => x + m, 0), 0) / 12 * 10) / 10;
        s.kidSkills = { ...k.skills };
        if (UB.extraGroups(s)) G.note('📅 Used to a full schedule', `${s.activityYears} years of clubs and activities growing up: you can juggle ${D.MAX_GROUPS + UB.extraGroups(s)} groups as an adult instead of ${D.MAX_GROUPS}.`, 'good');
        const apt = UB.aptFromExp(k.exp, s.college && s.college.major);
        s.apt = { ...(s.apt || {}), ...apt };
        const h = k.history || {};
        UB.addWisdom(s, (h.foster ? 8 : 0) + (h.kickedOut ? 10 : 0) + (h.divorce ? 4 : 0) + (h.adopted ? 3 : 0) + (s.family && s.family.hardship ? 4 : 0) + (k.awards.length ? 3 : 0));
        if (s.traits.includes('resilient')) UB.addWisdom(s, 5);
        if (s.traits.length) G.note('🌱 Who you became', `Your upbringing shaped you: ${s.traits.map(t => `${D.TRAITS[t].icon} ${D.TRAITS[t].name}`).join(', ')}. (Home tab)`, 'good');
        const top = UB.topApts(s, 3);
        if (top.length) G.note('🧰 Experience that counts', `Years of practice gave you a head start in ${top.map(([a, v]) => `${D.APTITUDES[a].name} (${v})`).join(', ')}. Related careers come easier.`, 'good');
    };
    // An heir who was one of your kids: traits from their skills and clubs.
    UB.fromChild = (s, c) => {
        const sk = c.skills || {}, out = [];
        const add = (id, ok) => { if (ok && !out.includes(id)) out.push(id); };
        add('silver', true); add('athlete', sk.athletic >= 65); add('bookworm', sk.smarts >= 70); add('charmer', sk.social >= 70); add('artist', sk.creative >= 68); add('hustler', sk.business >= 60);
        s.traits = out;
        s.apt = {};
        for (const id of c.clubs || []) for (const [a, w] of Object.entries(D.APT_SOURCES.club[id] || {})) s.apt[a] = Math.min(100, (s.apt[a] || 0) + w * 2);
        s.wisdom = Math.round(c.age * 0.4);
        s.activityYears = (c.clubs || []).length * 3; s.kidSkills = { ...sk };
    };

    // ---- Hooks ------------------------------------------------------------------------------------------------
    const tick = CH.tick;
    CH.tick = (s, b) => { UB.trackKid(s); if (s.kid) s.kid.maxTrouble = Math.max(s.kid.maxTrouble || 0, s.kid.trouble); return tick(s, b); };
    const become = CH.becomeAdult;
    CH.becomeAdult = (s, o) => { UB.finalize(s); return become(s, o); };
    const act = CH.act;
    CH.act = (s, id) => { const r = act(s, id); if (r && ['talk', 'homework', 'read'].includes(id)) UB.addWisdom(s, 0.25); return r; };
    const caught = CH.caught;
    CH.caught = (s, what) => { caught(s, what); UB.addWisdom(s, 0.6); };

    // Traits in play.
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage === 'adult' && UB.has(s, 'scrappy')) {
            const bills = -b.lines.filter(l => l.amount < 0 && !['tax', 'student', 'savings'].includes(l.key)).reduce((a, l) => a + l.amount, 0);
            const save = Math.round(bills * 0.04);
            if (save) { b.lines.push({ key: 'scrappy', label: '🪙 Scrappy savings (coupons, haggling)', amount: save }); b.toCash += save; b.net += save; }
        }
        return b;
    };
    if (R.bizRevenue) { const rev = R.bizRevenue; R.bizRevenue = (s, b) => Math.round(rev(s, b) * (UB.has(s, 'hustler') ? 1.08 : 1)); }
    const jobHelp = BG.legacy.jobHelp;
    BG.legacy.jobHelp = (s) => jobHelp(s) + (UB.has(s, 'bookworm') ? 0.05 : 0) + (UB.has(s, 'leader') ? 0.03 : 0);
    const stress = BG.legacy.stressSources;
    BG.legacy.stressSources = (s) => { const out = stress(s); if (UB.has(s, 'disciplined')) out.push(['📏 Disciplined (upbringing)', -5]); return out; };
    const status = R.statusSources;
    R.statusSources = (s) => { const out = status(s); if (UB.has(s, 'champion')) out.push(['🏆 Former national champion', 3]); return out; };
    const offers = BG.career.generateOffers;
    BG.career.generateOffers = (s) => offers(s).map(o => ({ ...o, salary: Math.round(o.salary * (UB.has(s, 'silver') ? 1.06 : 1) * (1 + Math.max(UB.apt(s, 'business'), UB.apt(s, 'tech')) / 500)) }));

    // ---- Creative paths: streaming and short videos (no real brands) --------------------------------------
    Object.assign(D.CREATIVE_PATHS, {
        streamer: { icon: '🎮', name: 'Streamer', title: 'Streamer on Glitch' },
        shortform: { icon: '📲', name: 'TokTik creator', title: 'TokTik creator' }
    });
    CR.ACTIONS.streamer = [
        { id: 'post', label: '🔴 Go live on Glitch', cost: 0 },
        { id: 'collab', label: '🤝 Raid a bigger streamer', cost: 300, costFn: (s) => Math.round(300 * Math.pow(1 + s.fame / 10, 2) / 100) * 100 },
        { id: 'brand', label: '🎧 Sponsored stream', cost: 0, need: (c) => c.followers >= 5000, why: 'Needs 5k followers' }
    ];
    CR.ACTIONS.shortform = [
        { id: 'post', label: '📲 Post a TokTik', cost: 0 },
        { id: 'collab', label: '💃 Duet a bigger creator', cost: 300, costFn: (s) => Math.round(300 * Math.pow(1 + s.fame / 10, 2) / 100) * 100 },
        { id: 'brand', label: '🛍️ TokTik Shop deal', cost: 0, need: (c) => c.followers >= 5000, why: 'Needs 5k followers' }
    ];
    CR.PASSIVE_LABEL.streamer = 'subs & donations'; CR.PASSIVE_LABEL.shortform = 'creator fund';
    const passive = CR.passive;
    CR.passive = (s) => {
        const c = s.creative;
        if (c && c.path === 'streamer') return Math.round(c.followers >= 1000 ? c.followers * 0.0018 : 0); // loyal subs pay better
        if (c && c.path === 'shortform') return Math.round(c.followers >= 10000 ? c.followers * 0.0004 : 0); // huge reach, tiny payouts
        return passive(s);
    };
    CR.FAME_BUYS.bots.paths.push('streamer', 'shortform');
    // Experience and upbringing give creative careers a head start.
    const APT_FOR = { painter: 'art', writer: 'writing', musician: 'music', actor: 'acting', influencer: 'shortvid', streamer: 'streaming', shortform: 'shortvid' };
    const start = CR.start;
    CR.start = (s, path, fulltime) => {
        const fresh = !s.creative || s.creative.path !== path;
        const ok = start(s, path, fulltime);
        if (ok && fresh && s.creative) {
            const bonus = Math.round(UB.apt(s, APT_FOR[path]) * 0.5 + (UB.has(s, 'artist') ? 20 : 0));
            if (bonus) { s.creative.skill = Math.min(100, s.creative.skill + bonus); G.note('🧰 Not your first time', `Your background gives you a head start: +${bonus} skill.`, 'good'); }
        }
        return ok;
    };

    // ---- Room for more groups: kids who did a lot of activities learned to juggle them ----------------
    UB.extraGroups = (s) => {
        const yrs = s.activityYears || 0, social = (s.kidSkills || {}).social || 0;
        if (yrs >= 14 && social >= 60) return 2;
        if (yrs >= 7) return 1;
        return 0;
    };
    BG.groups.max = (s) => D.MAX_GROUPS + UB.extraGroups(s);

    // ---- Monthly (adults) ---------------------------------------------------------------------------------------
    UB.tick = (s) => {
        if (UB.has(s, 'resilient')) G.adjust(s, 'happiness', 1);
        if (UB.has(s, 'loved')) G.adjust(s, 'socialLife', 1);
        if (s.creative && APT_FOR[s.creative.path] && U.chance(0.3)) UB.addApt(s, APT_FOR[s.creative.path], 0.3);
    };
    UB.birthday = (s) => UB.addWisdom(s, s.stage === 'child' ? 0.4 : 0.8);

    // ---- Endless: skip ahead to the next stage ---------------------------------------------------------------
    UB.nextStage = (s) => {
        if (s.stage === 'college') return { name: 'Graduation', age: null };
        const a = age(s);
        if (s.stage === 'child') { const nx = D.LIFE_STAGES.find(x => x.from > a && x.from <= 17); return nx ? { name: nx.name, age: nx.from } : a < 17 ? { name: 'Senior year', age: 17 } : null; }
        const nx = D.LIFE_STAGES.find(x => x.from > a && x.id !== 'elder');
        return nx ? { name: nx.name, age: nx.from } : null;
    };
    UB.skip = (s) => {
        if (!s.endless) return false;
        const nx = UB.nextStage(s);
        if (!nx) return false;
        if (s.stage === 'college') { s.college.year = s.college.years; s.college.months = s.college.years * 12 - 1; CH.collegeTick(s); return true; }
        const from = age(s), years = nx.age - from;
        if (years <= 0) return false;
        s.lifeMonths = (nx.age - s.startAge) * 12;
        if (s.stage === 'child') {
            const k = s.kid;
            for (const n of Object.keys(k.skills)) k.skills[n] = Math.min(100, k.skills[n] + years * 1.5);
            for (let y = from + 1; y <= nx.age; y++) CH.birthday(s);
            UB.addWisdom(s, years * 0.3);
        } else {
            UB.addWisdom(s, years * 0.5);
            s.income = Math.round(s.income * Math.pow(1.02, years) / 50) * 50;
        }
        G.note('⏩ Time flies', `You skipped ahead ${years} year${years > 1 ? 's' : ''} to ${nx.name.toLowerCase()} (age ${nx.age}). Skipped years only bring ordinary growth: no clubs, awards or big moments.`, 'info');
        return true;
    };

    BG.state.fixups.push((s) => {
        if (typeof s.lifeMonths !== 'number' || (s.lifeMonths === 0 && s.month > 2)) s.lifeMonths = s.month - 1; // old saves (or one loaded by a stale cached script)
        if (s.wisdom === undefined) s.wisdom = 0;
        if (!s.traits) s.traits = [];
        if (!s.apt) s.apt = {};
    });
})(window.BG = window.BG || {});
