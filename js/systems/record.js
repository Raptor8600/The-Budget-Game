/* Parents with a record. A rare start (more common in struggling families): one of your parents has been to
   prison. Either they served their time before you were born (it follows them: harder to find good work), or
   they're inside right now and the family gets by on one income. Kids can visit, letters arrive, and one day
   they come home: sometimes for good, sometimes not. Growing up like this and turning out okay is its own win.
   Dev setup: "Parent with a record?" (random / no / served time / in prison now). */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, F = BG.family, KL = BG.kidlife, CH = BG.childhood;
    const RC = BG.record = {};
    const age = (s) => U.age(s.month, s);
    const kid = (s) => s.stage && s.stage !== 'adult';
    const esc = U.esc;
    const say = (t, x, tone = 'good') => { G.note(t, x, tone); return true; };
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };

    RC.CRIMES = [
        ['drug possession', 1, 4], ['burglary', 2, 6], ['a bar fight that went too far', 1, 3], ['car theft', 2, 4],
        ['selling drugs', 3, 8], ['a DUI crash', 1, 3], ['armed robbery', 5, 10], ['check fraud', 2, 5], ['assault', 2, 6]
    ];
    RC.WHITE_COLLAR = [['securities fraud', 2, 6], ['embezzlement', 2, 7], ['tax evasion', 1, 4], ['insider trading', 1, 5]];
    RC.ODDS = { poverty: 0.14, working: 0.07, middle: 0.025, upper: 0.008, wealthy: 0.005, dynasty: 0.003 };

    RC.parent = (s) => s.family ? s.family.parents.find(p => p.record) : null;
    RC.inside = (s) => { const p = RC.parent(s); return p && p.alive && p.record.inside > 0 ? p : null; };
    const pr = (p) => p.role === 'Mom' || p.role === 'Mama' ? { they: 'she', them: 'her', their: 'her', They: 'She' } : { they: 'he', them: 'him', their: 'his', They: 'He' };

    RC.give = (s, mode) => {
        const f = s.family; if (!f || !f.parents.length || f.royal) return;
        const ps = f.parents.filter(p => p.alive);
        const p = ps.length > 1 ? (U.chance(0.7) ? ps.find(x => x.role === 'Dad' || x.role === 'Papa') || ps[0] : U.pick(ps)) : ps[0];
        if (!p) return;
        const rich = ['wealthy', 'dynasty', 'upper'].includes(f.bracket);
        const [crime, lo, hi] = U.pick(rich ? RC.WHITE_COLLAR : RC.CRIMES);
        const years = U.randInt(lo, hi);
        const inside = mode === 'inside' || (mode !== 'served' && U.chance(0.4));
        p.record = { crime, years, inside: 0, since: s.month, times: 1 };
        if (inside) {
            p.record.inside = U.randInt(6, Math.max(8, years * 12));
            p.paused = p.income; p.income = 0;
            f.hardship = Math.min(3, (f.hardship || 0) + 1);
        } else {
            p.income = Math.round(p.income * 0.8 / 50) * 50; // it follows you on every job application
        }
        RC.birthNote(s, p);
    };
    RC.birthNote = (s, p) => {
        const P = pr(p), r = p.record;
        if (r.inside) G.note(`⛓️ ${p.role} is in prison`, `When you were born, your ${p.role.toLowerCase()}, ${esc(p.name)}, was serving time for ${r.crime}. About ${Math.max(1, Math.round(r.inside / 12))} year${r.inside >= 24 ? 's' : ''} to go. The family gets by on what's left.`, 'bad');
        else G.note(`⛓️ ${p.role} has a past`, `Before you were born, your ${p.role.toLowerCase()}, ${esc(p.name)}, served ${r.years} year${r.years > 1 ? 's' : ''} for ${r.crime}. ${P.They} doesn't talk about it much, and it still makes finding good work harder.`, 'info');
    };

    // ---- Birth ----
    const init = KL.initFamily;
    KL.initFamily = (s, o = {}) => {
        init(s, o);
        if (!s.family || o.record === 'none') return;
        const want = o.record === 'served' || o.record === 'inside' ? o.record : null;
        if (want || U.chance(RC.ODDS[s.family.bracket] || 0.02)) RC.give(s, want);
    };

    // ---- Monthly ----
    RC.tick = (s) => {
        const p = RC.parent(s); if (!p || !p.alive) return;
        const r = p.record, P = pr(p), a = age(s), f = s.family;
        if (r.inside > 0) {
            r.inside--;
            if (kid(s) && a >= 4 && U.chance(0.09)) G.note(`✉️ A letter from ${p.role}`, U.pick([`${esc(p.name)} wrote three pages. Mostly questions about you. At the bottom: "Be good for me. I'm trying to be good too."`, `A drawing came in the mail: you, drawn from a photo. Pretty good, actually.`, `"They let me take a class. I got an A. Don't laugh." You didn't laugh.`, `${esc(p.name)} counted the days until ${P.they} gets out, and wrote the number really big.`]), 'info');
            if (kid(s) && a >= 6 && a <= 17 && U.chance(0.03)) {
                if (U.chance(0.55)) { G.adjust(s, 'happiness', -4); if (s.kid) s.kid.popularity = U.clamp(s.kid.popularity - 2, 0, 100); G.note('😶 Someone found out', `A kid at school said your ${p.role.toLowerCase()} is "a criminal." You didn't say anything. You thought about it all day. (-4 happiness)`, 'bad'); }
                else { G.adjust(s, 'happiness', 3); G.note('🤝 Someone who gets it', 'A classmate told you their parent is inside too. You didn\'t have to explain anything. You\'ve been friends ever since. (+3 happiness)', 'good'); }
            }
            if (r.inside === 0) RC.release(s, p);
            return;
        }
        // Out: most stay out; some go back.
        if (r.home && s.month - r.home < 48 && U.chance(0.004)) {
            r.inside = U.randInt(12, 48); r.times++; p.paused = p.income; p.income = 0; f.hardship = Math.min(3, (f.hardship || 0) + 1);
            G.adjust(s, 'happiness', kid(s) ? -12 : -5);
            G.note(`⛓️ ${p.role} went back`, `${esc(p.name)} got picked up again: a parole violation, then a new charge. ${kid(s) ? 'You found out from a neighbor before anyone told you.' : 'You got the call at work.'} About ${Math.round(r.inside / 12) || 1} year${r.inside >= 24 ? 's' : ''} this time.`, 'bad');
        }
        // The talk: a parent who's been there doesn't want it for you.
        if (kid(s) && a >= 12 && a <= 17 && !r.talk && s.kid && (s.kid.trouble || 0) >= 20 && U.chance(0.25)) {
            r.talk = true; s.kid.trouble = U.clamp(s.kid.trouble - 10, 0, 100);
            G.note(`🗣️ ${p.role} sat you down`, `"I know where this road goes. I've seen the end of it from the inside." ${esc(p.name)} wasn't angry. That was the scary part. (-10 trouble)`, 'info');
        }
    };
    RC.release = (s, p) => {
        const r = p.record, P = pr(p);
        r.home = s.month;
        p.income = Math.max(1400, Math.round((p.paused || 2000) * 0.6 / 50) * 50); delete p.paused; // a starter job: warehouse, kitchen, construction
        if (s.family) s.family.hardship = Math.max(0, (s.family.hardship || 0) - 1);
        const k = kid(s);
        G.adjust(s, 'happiness', k ? 12 : 6);
        if (k) G.unlock(s, 'welcome-home');
        G.note(`🚪 ${p.role} came home`, k ? `${esc(p.name)} walked out with a plastic bag of belongings and hugged you for a long time. ${P.They} looks older. ${P.They} found work at a warehouse: not much, but honest. (+12 happiness)` : `${esc(p.name)} is out. You picked ${P.them} up. Neither of you knew what to say, so you got breakfast. (+6 happiness)`, 'good');
    };
    RC.visit = (s) => {
        const p = RC.inside(s); if (!p) return false;
        if (s.monthly.prisonVisit) return fail('Already visited', 'Visiting hours are limited. Next month.');
        if (kid(s)) { if (CH.movesLeft(s) <= 0) return fail('Out of time', 'Next month.'); s.monthly.child = (s.monthly.child || 0) + 1; }
        if (age(s) < 3) return fail('Too little', 'You\'re too little to remember a visit.');
        s.monthly.prisonVisit = true;
        p.bond = U.clamp((p.bond || 50) + 6, 0, 100);
        const good = U.chance(0.7);
        G.adjust(s, 'happiness', good ? 4 : -3);
        G.unlock(s, 'visiting-hours');
        const P = pr(p);
        return say(`⛓️ Visiting ${p.role}`, good ? U.pick([`A plastic table, a vending-machine snack and an hour that went too fast. ${esc(p.name)} wanted to hear everything.`, `You told ${P.them} about school. ${P.They} laughed at all the right parts.`, `${esc(p.name)} put ${P.their} hand on the glass. You did too. (+bond)`]) + ' (+4 happiness)' : `The guards were rude, the wait was two hours, and ${esc(p.name)} seemed far away. You cried in the car. (-3 happiness, +bond)`, good ? 'good' : 'info');
    };

    // ---- Achievements ----
    D.ACHIEVEMENTS.push(
        { id: 'visiting-hours', icon: '⛓️', title: 'Visiting Hours', desc: 'Visit a parent in prison.', cat: 'hard' },
        { id: 'welcome-home', icon: '🚪', title: 'Welcome Home', desc: 'Be there, as a kid, when a parent comes home from prison.', cat: 'hard' },
        { id: 'broke-cycle', icon: '🔗', title: 'Broke the Cycle', desc: 'Grow up with a parent who served time, then reach 30 with a clean record and real happiness (60%+).', cat: 'hard' }
    );
    const checkCycle = (s) => {
        if (s.stage !== 'adult' || age(s) < 30 || !RC.parent(s) || s.achievements.includes('broke-cycle')) return;
        if ((s.kid && (s.kid.record || 0) > 0) || s.happiness < 60) return;
        G.unlock(s, 'broke-cycle');
        G.note('🔗 Broke the cycle', `Your ${RC.parent(s).role.toLowerCase()} did time. You built a different life. That took more than anyone will ever know.`, 'good');
    };

    // ---- Kids' Home card ----
    RC.card = (s) => {
        const p = RC.parent(s); if (!p || !p.alive || !V.helpers) return '';
        const { btn, card } = V.helpers, r = p.record, P = pr(p);
        if (r.inside > 0) return card(`⛓️ ${p.role} is in prison`, `<p class="small">${esc(p.name)} is serving time for ${r.crime}. About <b>${r.inside >= 12 ? `${Math.round(r.inside / 12)} year${r.inside >= 18 ? 's' : ''}` : `${r.inside} month${r.inside > 1 ? 's' : ''}`}</b> left. The family is living on one income.</p>
            <div class="row wrap">${btn('rc-visit', `🚌 Visit ${p.role}`, { small: true, disabled: !!s.monthly.prisonVisit || age(s) < 3 || CH.movesLeft(s) <= 0, title: '+bond with them; usually +happiness. One visit a month, uses a move.' })}</div>`);
        if (age(s) < 6) return '';
        return card(`⛓️ ${p.role}'s past`, `<p class="small">${esc(p.name)} served ${r.years} year${r.years > 1 ? 's' : ''} for ${r.crime}${r.home ? ' and came home while you were growing up' : ' before you were born'}. ${P.They} works hard for less than ${P.they} should, because of the record.${r.times > 1 ? ` (${P.They} went back once.)` : ''}</p>`);
    };
    const childHome = V.childHome;
    if (childHome) V.childHome = (s) => { const h = childHome(s), c = !s.dead ? RC.card(s) : ''; if (!c) return h; const i = h.indexOf('</section>'); return i < 0 ? h + c : h.slice(0, i + 10) + c + h.slice(i + 10); };

    // Parents behind bars don't take you on outings.
    if (BG.familytime && BG.familytime.eligible) { const el = BG.familytime.eligible; BG.familytime.eligible = (s) => RC.inside(s) && s.family.parents.filter(p => p.alive && !(p.record && p.record.inside > 0)).length === 0 ? false : el(s); }

    const wrap = (obj, key) => { const fn = obj[key]; obj[key] = (s, ...r) => { const out = fn(s, ...r); try { if (s && !s.dead && s.monthly && !s.monthly.recordDone) { s.monthly.recordDone = 1; RC.tick(s); checkCycle(s); } } catch (e) { console.error('record', e); } return out; }; };
    wrap(F, 'tick'); wrap(BG.persona, 'tick');
    if (BG.actions && BG.actions.add) BG.actions.add('rc-visit', () => RC.visit(BG.state.current));
})(window.BG);
