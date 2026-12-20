/* Shared game helpers: the news feed, stat changes, achievements and victory.
   Systems call these instead of poking at the UI directly. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util;
    const G = BG.game = {};

    // ---- Feed ------------------------------------------------------------
    // During "Next Month" notes are collected into one recap. Otherwise they pop as toasts.
    const feed = { collecting: null };
    // A note about one person: {they}/{their}/{them}... become that person's pronouns (see U.pf).
    G.noteAs = (who, title, text = '', tone = 'info') => G.note(U.pf(who, title), U.pf(who, text), tone);
    G.note = (title, text = '', tone = 'info') => {
        const s = BG.state.current;
        const n = { title, text, tone, month: s.month };
        s.log.unshift(n);
        if (s.log.length > 80) s.log.length = 80;
        if (feed.collecting) feed.collecting.push(n);
        else if (BG.ui && BG.ui.toast) BG.ui.toast(n);
        return n;
    };
    G.beginRecap = () => { feed.collecting = []; };
    G.endRecap = () => { const list = feed.collecting || []; feed.collecting = null; return list; };

    // ---- Stats -----------------------------------------------------------
    const CAPS = { happiness: [0, 100], familyHappiness: [0, 100], socialLife: [0, 100], prestige: [0, 100], fame: [0, 100], stress: [0, 100], wisdom: [0, 100], publicImage: [0, 100] };
    G.adjust = (s, key, delta) => {
        const [lo, hi] = CAPS[key];
        if (key === 'prestige' && delta > 0) {
            // Gains stop at what your wealth supports (you never lose prestige here just for being over it).
            const cap = Math.max(BG.rules.prestigeCap(s), s.prestige);
            s.prestige = U.clamp(Math.round(Math.min(s.prestige + delta, cap)), lo, hi);
            return;
        }
        s[key] = U.clamp(Math.round(s[key] + delta), lo, hi);
    };
    G.adjustPartner = (s, delta) => { if (s.partner) s.partner.score = U.clamp(Math.round(s.partner.score + delta), 0, 100); };

    // Queue a decision for the player (shown after the recap, or from "Needs attention").
    // `key` stops the same question being asked twice.
    G.prompt = (s, type, data = {}, key = null) => {
        if (key && s.prompts.some(p => p.key === key)) return null;
        const p = { id: U.uid(), type, month: s.month, key, ...data };
        s.prompts.push(p);
        return p;
    };

    G.makeSick = (s) => {
        if (s.immunityMonths > 0) return;
        s.health = 'Sick';
        s.sickMonths = 0;
    };

    G.fire = (s) => {
        if (s.income <= 0) return;
        s.previousIncome = s.income;
        s.income = 0;
        s.unemployedMonths = 1;
        s.firedCount++;
        G.adjust(s, 'happiness', -30);
        G.unlock(s, 'fired');
    };

    // Apply a data-driven event (see data/events.js). Returns the note text with effects spelled out.
    G.applyEvent = (s, ev) => {
        const note = { title: ev.title, text: ev.text, tone: ev.tone };
        const bits = [];
        if (ev.cash) {
            const sev = ev.sev && ev.cash < 0 ? 1 + (s.difficulty - 1) * 0.5 : 1;
            const amt = Math.round(ev.cash * sev);
            s.cash += amt;
            bits.push(U.money(amt, { plus: true }));
        }
        if (ev.happy) { G.adjust(s, 'happiness', ev.happy); bits.push(`${ev.happy > 0 ? '+' : ''}${ev.happy} happiness`); }
        if (ev.social) { G.adjust(s, 'socialLife', ev.social); bits.push(`${ev.social > 0 ? '+' : ''}${ev.social} social`); }
        if (ev.apply) ev.apply(s, G, note);
        if (!note.tone) {
            const good = (ev.cash || 0) > 0 || (ev.happy || 0) > 0;
            const bad = (ev.cash || 0) < 0 || (ev.happy || 0) < 0;
            note.tone = good && !bad ? 'good' : bad && !good ? 'bad' : 'info';
        }
        G.note(note.title, bits.length ? `${note.text} (${bits.join(', ')})` : note.text, note.tone);
    };

    // ---- Achievements ------------------------------------------------------
    G.unlockedAll = () => {
        const meta = BG.state.meta();
        return new Set([...meta.achievements, ...BG.state.current.achievements]);
    };
    G.unlock = (s, id) => {
        if (s.achievements.includes(id)) return false;
        s.achievements.push(id);
        const meta = BG.state.meta();
        if (!meta.achievements.includes(id)) {
            meta.achievements.push(id);
            BG.state.saveMeta(meta);
        }
        const a = D.ACHIEVEMENTS.find(x => x.id === id);
        if (a) G.note(`Achievement: ${a.title}`, `${a.icon} ${a.desc}`, 'trophy');
        if (id !== 'seanie-dew') {
            const have = G.unlockedAll();
            if (D.ACHIEVEMENTS.every(x => x.id === 'seanie-dew' || have.has(x.id))) G.unlock(s, 'seanie-dew');
        }
        return true;
    };

    // Achievements that depend on standing state. Safe to call any time.
    G.checkAchievements = (s) => {
        const nw = R.netWorth(s);
        if (s.month <= 12 && s.savings >= 10000) G.unlock(s, 'penny-pincher');
        if (nw >= 1000000) G.unlock(s, 'wolf');
        if (s.businesses.length >= 3) G.unlock(s, 'entrepreneur');
        if (s.children.length >= 3 && s.pets.length >= 2) G.unlock(s, 'happy-family');
        if (s.totalPetsAdopted >= 1) G.unlock(s, 'first-pet');
        if (s.totalPetsAdopted > 10) G.unlock(s, 'pet-sanctuary');
        if (s.totalPetsAdopted > 50) G.unlock(s, 'noahs-ark');
        if (s.totalPetsAdopted >= 100) G.unlock(s, 'intervention');
        if (R.bondValue(s) >= 50000) G.unlock(s, 'bond-tycoon');
        if (s.month >= D.LEGEND_MONTH) G.unlock(s, 'legendary');
        if (s.neuro.dxADHD && s.neuro.dxAutism) G.unlock(s, 'neurospicy');
        if (s.playTime >= 8 * 3600) G.unlock(s, 'still-here');
        const allUp = Object.keys(D.UPGRADES).every(k => s.upgrades[k]);
        const allBiz = Object.keys(D.BUSINESSES).every(k => s.businesses.some(b => b.id === k));
        if (allUp && allBiz) G.unlock(s, 'tycoon');
        if (s.fame >= 80) G.unlock(s, 'famous');
        if (s.memberships.length) G.unlock(s, 'high-society');
        if (s.namedThings.length) G.unlock(s, 'philanthropist');
        if (s.businesses.length >= 10) G.unlock(s, 'empire');
        if (s.upgrades.phd) G.unlock(s, 'dr');
        if (s.prestige >= 75) G.unlock(s, 'old-money');
        if (R.bankTier(s).id === 'family') G.unlock(s, 'family-office');
        if (s.children.filter(c => c.age < 18 && c.clubs && c.clubs.length).length >= 2) G.unlock(s, 'soccer-parent');
        const A = s.assets || {};
        if (Object.values(D.SECTORS).every(x => A[x.sym] && A[x.sym].shares > 0)) G.unlock(s, 'diversified');
        if (D.COMPANIES.filter(c => A[c.sym] && A[c.sym].shares > 0).length >= 5) G.unlock(s, 'stock-picker');
        if (s.creative && s.creative.fulltime && s.cash < 0) G.unlock(s, 'starving-artist');
        if (s.venture && s.venture.salary === 0 && s.venture.months >= 6) G.unlock(s, 'ramen');
    };

    // ---- Victory -----------------------------------------------------------
    // Returns true the first time the goal is met. The game keeps running afterwards (sandbox).
    G.checkVictory = (s) => {
        if (s.hasWon || !s.started || !R.hasMetGoal(s)) return false;
        s.hasWon = true;
        s.wonMonth = s.month;
        if (s.mode !== 'infinite') G.unlock(s, `victory-${s.mode}`);
        if (s.mode === 'hard' && s.happiness >= 100) G.unlock(s, 'perfect-hard');
        if (!s.everDated) G.unlock(s, 'bachelor');
        if (BG.ui && BG.ui.showVictory) BG.ui.showVictory();
        return true;
    };

    // Called after every action and month: achievements, victory, save, redraw.
    G.commit = () => {
        const s = BG.state.current;
        G.checkAchievements(s);
        G.checkVictory(s);
        BG.state.save();
        if (BG.ui && BG.ui.render) BG.ui.render();
    };
})(window.BG = window.BG || {});
