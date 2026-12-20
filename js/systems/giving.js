/* Giving, part 2:
   - Naming terms: you choose how long your name stays up. Each thing has its own minimum and maximum term,
     and the price scales with the term (longer terms cost more in total but less per year).
   - University giving: donate to any kind of school. Big gifts make you a Friend, Patron, Benefactor or
     Founder's Circle donor there, and each kind of school has its own perk. Your alma mater gives you
     different, more personal perks: alumni network, legacy kids, homecoming, an honorary degree and a trustee seat. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, SO = BG.society;
    const GV = BG.giving = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };

    // ---- Naming terms -------------------------------------------------------------------------------------
    const TERMS = { bench: [5, 25], room: [5, 30], scholarship: [5, 50], wing: [10, 50], hospital: [10, 40], street: [10, 30], building: [15, 75], stadium: [5, 30] };
    for (const [id, [lo, hi]] of Object.entries(TERMS)) if (D.NAMING[id]) Object.assign(D.NAMING[id], { minYears: lo, maxYears: hi });
    D.NAMING.building.hidden = true; // university buildings now live on the University giving card
    // Longer terms cost more in total but less per year (the 0.8 power), rounded to friendly numbers.
    const nice = (x) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(x)) - 1)); return Math.round(x / p) * p; };
    GV.termCost = (base, baseYears, years) => nice(base * Math.pow(years / baseYears, 0.8));
    GV.termPrestige = (base, baseYears, years) => Math.max(1, Math.round(base * (1 + 0.3 * Math.log2(years / baseYears))));
    GV.clampYears = (n, y) => U.clamp(Math.round(Number(y) || n.years), n.minYears || n.years, n.maxYears || n.years);

    // ---- Universities -------------------------------------------------------------------------------------------
    // How big a school is (gift prices) and how much its name carries (prestige).
    D.SCHOOL_SCALE = { community: 0.3, state: 1, hbcu: 0.6, arts: 0.7, tech: 1.4, elite: 2, liberal: 0.8 };
    D.UNI_GIFTS = {
        seat: { icon: '🪑', name: 'Lecture hall seat plaque', cost: 2500, years: 10, minYears: 5, maxYears: 20, prestige: 1, label: (n, c) => `A seat in honor of ${n}, ${c}` },
        scholarship: { icon: '🎓', name: 'Named scholarship', cost: 250000, years: 20, minYears: 10, maxYears: 60, prestige: 7, label: (n, c) => `The ${n} Scholarship at ${c}` },
        lab: { icon: '🔬', name: 'Research lab or studio', cost: 2000000, years: 20, minYears: 10, maxYears: 40, prestige: 12, label: (n, c) => `The ${n} Lab, ${c}` },
        chair: { icon: '👩‍🏫', name: 'Endowed professorship', cost: 5000000, years: 30, minYears: 20, maxYears: 75, prestige: 15, label: (n, c) => `The ${n} Chair, ${c}` },
        library: { icon: '📚', name: 'Campus library', cost: 15000000, years: 40, minYears: 25, maxYears: 80, prestige: 22, label: (n, c) => `${n} Library, ${c}` },
        building: { icon: '🏛️', name: 'Campus building', cost: 25000000, years: 30, minYears: 20, maxYears: 75, prestige: 28, label: (n, c) => `The ${n} Center, ${c}` },
        arena: { icon: '🏟️', name: 'Athletics arena', cost: 40000000, years: 15, minYears: 10, maxYears: 30, prestige: 30, label: (n, c) => `${n} Arena, ${c}` },
        school: { icon: '🏫', name: 'Name a whole school or college', cost: 100000000, years: 50, minYears: 30, maxYears: 100, prestige: 38, label: (n, c) => `The ${n} School, ${c}` }
    };
    // What every donor level gets at ANY school (the school's own perk starts at Patron and grows with your level).
    D.DONOR_TIERS = [
        { name: 'Friend', min: 10000, icon: '🤍', gets: 'Your name on the donor wall and invitations to donor events: +1 status, and a yearly donor dinner (+3 social, +2 happiness).' },
        { name: 'Patron', min: 250000, icon: '💙', gets: "Unlocks this school's special perk (below) at full strength." },
        { name: 'Benefactor', min: 5000000, icon: '💜', gets: "The school's perk 1.5× as strong, dinner with the president (+3 status), and your kids get a quiet admissions edge (+3 success)." },
        { name: "Founder's Circle", min: 50000000, icon: '👑', gets: "The school's perk 2× as strong, your portrait in the main hall (+6 status), and prestige that never fades below +5." },
        { name: 'Transformational donor', min: 250000000, icon: '🏛️', gets: "The school's perk 3× as strong, a statue on campus (+10 status), fame +1 a month, and +1 family legacy every year." }
    ];
    D.TIER_MULT = [0, 0, 1, 1.5, 2, 3];
    // Gifts only the very rich make. Minimums are in the millions and scale with the school.
    D.MEGA_GIFTS = {
        debt: { icon: '🎓', name: "Pay off a graduating class's student loans", min: 20000000, prestige: 15, image: 8, fame: 4, happy: 25, desc: 'Every senior walks across the stage debt-free. Someone cried on live TV.' },
        institute: { icon: '🔬', name: 'Found a research institute', min: 50000000, prestige: 18, image: 4, wise: 4, happy: 15, desc: 'A cure, a breakthrough, a new field: your institute works on it for decades.' },
        free: { icon: '🆓', name: 'Make tuition free for every student', min: 100000000, prestige: 25, image: 12, fame: 8, happy: 30, desc: 'No student at this school pays tuition again. Applications triple overnight.' },
        campus: { icon: '🏗️', name: 'Build a whole new campus', min: 250000000, prestige: 30, image: 8, fame: 6, happy: 25, desc: 'Dorms, labs, a library, a quad: a second campus with your vision behind it.' }
    };
    GV.megaMin = (id, g) => Math.round(D.MEGA_GIFTS[g].min * Math.max(0.5, D.SCHOOL_SCALE[id] || 1));
    GV.mega = (s, id, g) => {
        const M = D.MEGA_GIFTS[g], c = D.COLLEGES[id];
        if (!M || !c) return false;
        const cost = GV.megaMin(id, g);
        if (R.netWorth(s) < cost * 2) return fail('Not yet', `Gifts like this are for people worth at least ${U.short(cost * 2)}.`);
        if (!pay(s, cost, M.name)) return false;
        s.megaGifts = s.megaGifts || [];
        s.megaGifts.push({ id: g, school: id, month: s.month, amount: cost });
        const pr = Math.round(M.prestige * GV.prestigeMult(s, id));
        G.adjust(s, 'prestige', pr); G.adjust(s, 'happiness', M.happy); if (M.fame) G.adjust(s, 'fame', M.fame);
        s.publicImage = U.clamp((s.publicImage ?? 60) + M.image, 0, 100);
        if (M.wise) BG.upbringing.addWisdom(s, M.wise);
        G.unlock(s, 'mega-gift');
        G.note(`${M.icon} ${c.name}: ${M.name}`, `${U.money(cost)}. ${M.desc} (+${pr} prestige, +${M.image} public image)`, 'good');
        credit(s, id, cost);
        return true;
    };
    // What each kind of school gives a Patron (tier 2+). Keys: offers (job-offer pay %), kids (kids' success points),
    // image (public image per month), creative (creative income %), status (status ceiling), wise (wisdom per year), happy (per year).
    D.SCHOOL_PERKS = {
        community: { name: '🏘️ Community champion', desc: 'Local papers love you. Public image rises steadily.', image: 0.4 },
        state: { name: '📣 Statewide name', desc: 'Everyone in the state knows the name. Public image up, small boost to job offers.', image: 0.25, offers: 0.02 },
        hbcu: { name: '✊ Opening doors', desc: 'You fund opportunity. Public image up, and your own kids learn what giving back means (+3 success).', image: 0.3, kids: 3 },
        arts: { name: '🎨 Patron of the arts', desc: 'Galleries return your calls. Creative income +10%.', creative: 0.1 },
        tech: { name: '⚙️ Innovation partner', desc: 'First look at top graduates and research. Job offers pay 4% more.', offers: 0.04 },
        elite: { name: '🏰 Old-money circles', desc: 'Your name carries weight in rooms that matter. +4 status.', status: 4 },
        liberal: { name: '📜 Lifelong learner', desc: 'Guest lectures, seminars, long talks with professors. +2 wisdom a year.', wise: 2 }
    };
    // Your alma mater, by donor tier (1-4). These stack with the school's own perk.
    D.ALMA_PERKS = [
        { tier: 1, name: '🤝 Alumni network', desc: 'Fellow alumni look out for you: job offers pay 3% more per donor tier.' },
        { tier: 1, name: '🏈 Homecoming', desc: 'Every fall you go back. +2 happiness per donor tier, and a social boost.' },
        { tier: 2, name: '👪 Legacy family', desc: 'Your kids grow up on campus visits: +4 success per donor tier.' },
        { tier: 3, name: '🎓 Honorary doctorate', desc: 'Dr. (honoris causa). +5 status.' },
        { tier: 4, name: '🏛️ Board of trustees', desc: 'A seat on the board: +6 status, +2 wisdom a year and your public image keeps rising.' }
    ];

    GV.alma = (s) => (s.education && D.COLLEGES[s.education.college] ? s.education.college : null) || (s.college && s.stage === 'college' ? s.college.id : null);
    GV.given = (s, id) => (s.uniGiving || {})[id] || 0;
    GV.tierOf = (s, id) => { const amt = GV.given(s, id); let t = 0; D.DONOR_TIERS.forEach((x, i) => { if (amt >= x.min * (D.SCHOOL_SCALE[id] || 1)) t = i + 1; }); return t; };
    GV.tierMin = (id, t) => Math.round(D.DONOR_TIERS[t - 1].min * (D.SCHOOL_SCALE[id] || 1));
    GV.prestigeMult = (s, id) => (0.6 + (D.COLLEGES[id].prestige || 0) * 0.4) * (id === GV.alma(s) ? 1.25 : 1);
    GV.effects = (s) => {
        const e = { offers: 0, kids: 0, image: 0, creative: 0, status: 0, wise: 0, happy: 0, extraOffer: 0 };
        for (const id of Object.keys(D.COLLEGES)) {
            const t = GV.tierOf(s, id);
            if (t >= 2) for (const [k, v] of Object.entries(D.SCHOOL_PERKS[id])) if (typeof v === 'number') e[k] += v * D.TIER_MULT[t];
            if (t >= 1) e.status += 1;
            if (t >= 3) { e.status += 3; e.kids += 3; }
            if (t >= 4) { e.status += 6; e.floor = Math.max(e.floor || 0, 5); }
            if (t >= 5) { e.status += 10; e.fame = (e.fame || 0) + 1; e.legacy = (e.legacy || 0) + 1; }
            if (t >= 1) e.dinners = (e.dinners || 0) + 1;
            if (id === GV.alma(s) && t) {
                e.offers += 0.03 * t; e.happy += 2 * t;
                if (t >= 2) e.kids += 4 * t;
                if (t >= 3) { e.status += 5; e.extraOffer = 1; }
                if (t >= 4) { e.status += 6; e.wise += 2; e.image += 0.3; }
            }
        }
        return e;
    };

    // One gift path for everything: cash first from your donor-advised fund, deductible as education.
    const pay = (s, cost, what) => {
        const fromDaf = Math.min(s.daf || 0, cost), fromCash = cost - fromDaf;
        if (s.cash < fromCash) return fail('Not enough cash', `${what} costs ${U.money(cost)}${s.daf ? ` (${U.money(s.daf)} can come from your donor-advised fund)` : ''}.`);
        s.daf -= fromDaf; s.cash -= fromCash; s.taxYear.donations += fromCash; s.totalDonated += cost;
        return true;
    };
    const credit = (s, id, amount) => {
        const before = GV.tierOf(s, id);
        s.uniGiving = s.uniGiving || {};
        s.uniGiving[id] = (s.uniGiving[id] || 0) + amount;
        const after = GV.tierOf(s, id), c = D.COLLEGES[id], alma = id === GV.alma(s);
        if (after > before) {
            const T = D.DONOR_TIERS[after - 1];
            const perks = [alma ? D.ALMA_PERKS.filter(p => p.tier === after).map(p => p.name).join(', ') : '', after === 2 ? D.SCHOOL_PERKS[id].name : ''].filter(Boolean).join(' · ');
            G.note(`${T.icon} ${T.name} of ${c.name}`, `${alma ? 'Your alma mater' : c.name} made you a ${T.name}-level donor.${perks ? ` Unlocked: ${perks}.` : ''}`, 'good');
            if (alma && after >= 3) G.unlock(s, 'honorary');
        }
    };

    // Unrestricted gift to a school's annual fund: no name, but it counts toward your donor level.
    GV.annual = (s, id, amount) => {
        amount = Math.round(Number(amount) || 0);
        if (!D.COLLEGES[id]) return false;
        if (amount < 1000) return fail('Too small', 'Annual fund gifts start at $1,000.');
        if (!pay(s, amount, 'That gift')) return false;
        const alma = id === GV.alma(s), pr = Math.round(SO.giftPrestige(amount) * GV.prestigeMult(s, id));
        G.adjust(s, 'prestige', pr);
        G.adjust(s, 'happiness', Math.min(alma ? 20 : 12, (alma ? 5 : 3) + pr));
        G.note(`${D.COLLEGES[id].icon} Gift to ${D.COLLEGES[id].name}`, `${U.money(amount)} to the annual fund${alma ? '. Giving back to your alma mater felt really good' : ''}. Tax-deductible. (+${pr} prestige)`, 'good');
        credit(s, id, amount);
        return true;
    };

    // ---- Naming (city and campus) ----------------------------------------------------------------------------------
    // spec: { kind, school? }; returns the gift's data with term pricing.
    GV.spec = (s, kind, school) => {
        if (school) {
            const g = D.UNI_GIFTS[kind], c = D.COLLEGES[school], sc = D.SCHOOL_SCALE[school] || 1;
            if (!g || !c) return null;
            return { ...g, kind: 'uni_' + kind, cost: nice(g.cost * sc), prestige: Math.max(1, Math.round(g.prestige * GV.prestigeMult(s, school))), label: (n) => g.label(n, c.name), school };
        }
        const n = D.NAMING[kind];
        return n ? { ...n, kind, minYears: n.minYears || n.years, maxYears: n.maxYears || n.years } : null;
    };
    GV.quote = (s, kind, school, years) => {
        const n = GV.spec(s, kind, school); if (!n) return null;
        const y = GV.clampYears(n, years);
        return { n, years: y, cost: GV.termCost(n.cost, n.years, y), prestige: GV.termPrestige(n.prestige, n.years, y) };
    };
    SO.nameGift = (s, kind, cause, years, school) => {
        const q = GV.quote(s, kind, school, years);
        if (!q || (!school && !D.CAUSES[cause])) return false;
        const { n } = q;
        if (!pay(s, q.cost, n.name)) return false;
        const label = n.label(SO.lastName(s));
        s.namedThings.push({ id: U.uid(), kind: n.kind, label, cause: school ? 'education' : cause, school: school || null, month: s.month, expires: s.month + q.years * 12, years: q.years, cost: q.cost, prestige: q.prestige });
        if (kind === 'bench') G.unlock(s, 'bench');
        if (kind === 'stadium') G.unlock(s, 'stadium');
        G.unlock(s, 'philanthropist');
        G.adjust(s, 'prestige', q.prestige);
        G.adjust(s, 'happiness', Math.min(25, 5 + q.prestige));
        G.note(`${n.icon} ${label}`, `${U.money(q.cost)} puts your name on it for ${q.years} years${school ? '' : `, supporting ${D.CAUSES[cause]}`}. A ribbon was cut. Someone gave a speech about you. (+${q.prestige} prestige)`, 'good');
        if (school) credit(s, school, q.cost);
        return true;
    };
    // Look up the gift data behind a named thing (old and new).
    GV.specOf = (s, t) => t.school ? GV.spec(s, t.kind.replace(/^uni_/, ''), t.school) : GV.spec(s, t.kind);
    GV.renewQuote = (s, t, years) => { const n = GV.specOf(s, t); if (!n) return null; const y = GV.clampYears(n, years ?? t.years ?? n.years); return { n, years: y, cost: GV.termCost(n.cost, n.years, y) }; };
    SO.renewName = (s, uid, years) => {
        const t = s.namedThings.find(x => x.id === uid);
        if (!t) return false;
        if (t.expires - s.month > 24) return fail('Not yet', 'Renewals open in the last 2 years of the naming term.');
        const q = GV.renewQuote(s, t, years);
        if (!q || !pay(s, q.cost, 'Renewing')) return false;
        t.expires += q.years * 12; t.years = q.years; t.cost = q.cost;
        const pr = Math.ceil((t.prestige || q.n.prestige) / 2);
        G.adjust(s, 'prestige', pr);
        G.note(`${q.n.icon} Renewed`, `"${t.label}" stays up for another ${q.years} years (${U.money(q.cost)}). (+${pr} prestige)`, 'good');
        if (t.school) credit(s, t.school, q.cost);
        return true;
    };

    // ---- Effects --------------------------------------------------------------------------------------------------
    const offers = BG.career.generateOffers;
    BG.career.generateOffers = (s) => {
        const e = GV.effects(s), list = offers(s);
        if (e.extraOffer && list.length) list.push({ ...list[0], id: U.uid(), salary: Math.floor(list[0].salary * 1.08), title: list[0].title });
        if (e.offers) list.forEach(o => { o.salary = Math.floor(o.salary * (1 + e.offers)); });
        return list;
    };
    const parts = BG.kids.successParts;
    BG.kids.successParts = (s, c) => { const out = parts(s, c), k = Math.round(GV.effects(s).kids); if (k && c.age < 18) { out.legacy = k; out.total = Math.round(U.clamp(out.total + k, 0, 100)); } return out; };
    if (BG.creative && BG.creative.passive) { const cp = BG.creative.passive; BG.creative.passive = (s) => Math.round(cp(s) * (1 + GV.effects(s).creative)); }
    const sources = R.statusSources;
    R.statusSources = (s) => {
        const out = sources(s), alma = GV.alma(s), t = alma ? GV.tierOf(s, alma) : 0;
        if (t >= 3) out.push([`🎓 Honorary doctorate, ${D.COLLEGES[alma].name}`, 5]);
        if (t >= 4) out.push(['🏛️ University trustee', 6]);
        for (const id of Object.keys(D.COLLEGES)) {
            const tt = GV.tierOf(s, id); if (!tt) continue;
            const pts = 1 + (tt >= 3 ? 3 : 0) + (tt >= 4 ? 6 : 0) + (tt >= 5 ? 10 : 0) + (tt >= 2 && D.SCHOOL_PERKS[id].status ? D.SCHOOL_PERKS[id].status * D.TIER_MULT[tt] : 0);
            out.push([`${D.DONOR_TIERS[tt - 1].icon} ${D.DONOR_TIERS[tt - 1].name}, ${D.COLLEGES[id].name}`, Math.round(pts)]);
        }
        return out;
    };
    const tick = SO.tick;
    SO.tick = (s) => {
        tick(s);
        if (!s.uniGiving) return;
        const e = GV.effects(s), alma = GV.alma(s), t = alma ? GV.tierOf(s, alma) : 0;
        if (e.image) s.publicImage = U.clamp((s.publicImage ?? 60) + e.image, 0, 100);
        if (s.month % 12 === 9 && t) { // once a year, in the fall: homecoming
            G.adjust(s, 'happiness', e.happy); G.adjust(s, 'socialLife', 10);
            G.note(`🏈 Homecoming at ${D.COLLEGES[alma].name}`, `${t >= 3 ? 'They introduced you at the game. The crowd stood up.' : 'Old friends, the old quad, the same terrible cafeteria pizza.'} (+${e.happy} happiness)`, 'good');
        }
        if (s.month % 12 === 0 && e.wise) G.adjust(s, 'wisdom', e.wise);
        if (s.month % 12 === 4 && e.dinners) { G.adjust(s, 'socialLife', 3); G.adjust(s, 'happiness', 2); }
        if (e.fame) G.adjust(s, 'fame', e.fame);
        if (e.legacy && s.month % 12 === 0) s.legacy = (s.legacy || 0) + e.legacy;
        if (e.floor && s.prestige < e.floor) s.prestige = e.floor;
    };

    D.ACHIEVEMENTS.push({ id: 'mega-gift', icon: '🏛️', title: 'Transformational', desc: 'Make a gift to a university in the tens of millions or more.' });
    D.ACHIEVEMENTS.push({ id: 'honorary', icon: '🎓', title: 'Honoris Causa', desc: 'Give enough to your alma mater to earn an honorary doctorate.' });
    BG.state.fixups.push((s) => { s.uniGiving = s.uniGiving || {}; });
})(window.BG = window.BG || {});

// ---- Screens ----------------------------------------------------------------------------------------------------------
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views, GV = BG.giving;
    const { btn, card, pill, esc } = V.helpers;
    const $ = U.money;
    // A term slider whose price updates as you drag it.
    GV.termPicker = (s, kind, school, years, renewOf) => {
        const q = renewOf ? GV.renewQuote(s, renewOf, years) : GV.quote(s, kind, school, years), n = q.n;
        return `<div class="term-picker" data-kind="${kind}" data-school="${school || ''}" data-renew="${renewOf ? renewOf.id : ''}">
            <label class="field"><span>How long? <b class="term-years">${q.years} years</b> <small>(${n.minYears}-${n.maxYears} years for this)</small></span>
            <input type="range" name="years" min="${n.minYears}" max="${n.maxYears}" step="1" value="${q.years}" aria-label="Naming term in years"></label>
            <div class="term-quote"><strong class="term-cost">${$(q.cost)}</strong> <small class="term-per">${$(Math.round(q.cost / q.years))}/year${q.prestige ? ` · +${q.prestige} prestige` : ''}</small></div>
            <small class="muted">Longer terms cost more in total but less per year${renewOf ? '' : ', and carry a bit more prestige'}.</small></div>`;
    };
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('input', (e) => {
        const root = e.target.closest && e.target.closest('.term-picker');
        if (!root || e.target.name !== 'years') return;
        const s = BG.state.current, y = Number(e.target.value);
        const t = root.dataset.renew && s.namedThings.find(x => x.id === root.dataset.renew);
        const q = t ? GV.renewQuote(s, t, y) : GV.quote(s, root.dataset.kind, root.dataset.school || null, y);
        root.querySelector('.term-years').textContent = `${q.years} years`;
        root.querySelector('.term-cost').textContent = $(q.cost);
        root.querySelector('.term-per').textContent = `${$(Math.round(q.cost / q.years))}/year${q.prestige ? ` · +${q.prestige} prestige` : ''}`;
    });

    V.uniCard = (s) => {
        const alma = GV.alma(s), e = GV.effects(s);
        const schools = Object.entries(D.COLLEGES).sort(([a], [b]) => (b === alma) - (a === alma)).map(([id, c]) => {
            const t = GV.tierOf(s, id), T = t ? D.DONOR_TIERS[t - 1] : null, next = D.DONOR_TIERS[t], isAlma = id === alma;
            const perks = [`<li class="${t >= 2 ? 'on' : ''}">${D.SCHOOL_PERKS[id].name} <small>(Patron+, stronger at higher levels${t >= 2 ? `: now ${D.TIER_MULT[t]}×` : ""})</small>: ${D.SCHOOL_PERKS[id].desc}</li>`,
                ...(isAlma ? D.ALMA_PERKS.map(p => `<li class="${t >= p.tier ? 'on' : ''}">${p.name} <small>(${D.DONOR_TIERS[p.tier - 1].name}+)</small>: ${p.desc}</li>`) : [])].join('');
            const gifts = Object.entries(D.UNI_GIFTS).map(([g, x]) => { const q = GV.quote(s, g, id); return `<div class="shop-item"><div class="shop-icon">${x.icon}</div><div class="shop-info"><strong>${x.name}</strong><small>"${esc(q.n.label(BG.society.lastName(s)))}" · ${q.n.minYears}-${q.n.maxYears} years · from ${U.short(GV.termCost(q.n.cost, q.n.years, q.n.minYears))}</small></div>${btn('uni-name', 'Choose term', { arg: `${id}:${g}`, small: true, kind: 'primary', disabled: s.cash + s.daf < GV.termCost(q.n.cost, q.n.years, q.n.minYears) })}</div>`; }).join('');
            const ladder = D.DONOR_TIERS.map((x, i) => `<li class="${t >= i + 1 ? 'on' : ''}">${x.icon} <b>${x.name}</b> <small>(${U.short(GV.tierMin(id, i + 1))} total)</small>: ${x.gets}</li>`).join('');
            const nw = BG.rules.netWorth(s);
            const megas = nw >= 20e6 ? Object.entries(D.MEGA_GIFTS).map(([g, M]) => { const cost = GV.megaMin(id, g); return `<div class="shop-item ${nw < cost * 2 ? 'locked' : ''}"><div class="shop-icon">${M.icon}</div><div class="shop-info"><strong>${M.name}</strong><small>${U.short(cost)} · ${esc(M.desc)}${nw < cost * 2 ? ` · for people worth ${U.short(cost * 2)}+` : ''}</small></div>${btn('uni-mega', 'Give', { arg: `${id}:${g}`, small: true, kind: 'accent', disabled: nw < cost * 2 || s.cash + s.daf < cost })}</div>`; }).join('') : '';
            return `<details class="club-details uni ${isAlma ? 'alma' : ''}" ${isAlma ? 'open' : ''}><summary>${c.icon} <strong>${esc(c.name)}</strong> ${isAlma ? pill('🎓 Your alma mater', 'good') : ''} ${T ? pill(`${T.icon} ${T.name}`, 'info') : ''} <small>· given ${$(GV.given(s, id))}${next ? ` · next: ${next.icon} ${next.name} at ${U.short(GV.tierMin(id, t + 1))} total` : ''}</small></summary>
                <h4 class="sub">Donor levels here <small>(based on everything you've given this school)</small></h4><ul class="perks">${ladder}</ul>
                <h4 class="sub">This school's perks</h4><ul class="perks">${perks}</ul>
                ${megas ? `<h4 class="sub">🏛️ Transformational gifts <small>(the super-rich tier)</small></h4><div class="shop">${megas}</div>` : ''}
                <div class="row">${btn('uni-annual', '💝 Give to the annual fund', { arg: id, small: true })}</div>
                <div class="shop">${gifts}</div></details>`;
        }).join('');
        const active = [e.offers && `job offers +${Math.round(e.offers * 100)}%`, e.kids && `kids +${Math.round(e.kids)} success`, e.image && `public image +${e.image.toFixed(1)}/mo`, e.creative && `creative income +${Math.round(e.creative * 100)}%`, e.status && `+${e.status} status`, e.wise && `+${e.wise} wisdom/yr`].filter(Boolean);
        return card('🎓 University giving', `<p class="muted">Give to any school: different kinds of schools give donors different perks. ${alma ? `Your alma mater, <b>${esc(D.COLLEGES[alma].name)}</b>, gives back in more personal ways: alumni network, homecoming, legacy kids, an honorary degree and a trustee seat.` : "You didn't attend college, so you have no alma mater, but every school welcomes donors."} Gifts are tax-deductible and the price scales with each school's size.</p>
            ${active.length ? `<div class="pills">${active.map(x => pill(x, 'good')).join('')}</div>` : ''}${schools}`);
    };
    const society = V.society;
    V.society = (s) => society(s) + V.uniCard(s);
})(window.BG = window.BG || {});
