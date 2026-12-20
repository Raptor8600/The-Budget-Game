/* Legal protection for the rich.
   - YOUR prenup: if you're the one with money, ask your partner to sign one (before the wedding) or a
     postnup (after). With it, a divorce barely touches your money.
   - Divorce: a better lawyer keeps much more of the 50/50 split with you (Legendary: 85%).
   - LEGAL TEAM: once you have a Legendary lawyer and $25M+, hire a whole firm on retainer. It protects all of
     a divorce, gets more lawsuits thrown out, shrinks regulator fines, cools political heat faster, and makes
     convictions rare. Expensive. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, AD = BG.advisors;
    const LE = BG.legal = {};
    const $ = U.money, esc = U.esc;
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const lawyer = (s) => (AD ? AD.level(s, 'lawyer') : -1);

    // A good lawyer keeps far more of a divorce split with you than before.
    D.ADVISOR.lawyer.divorce = [0.15, 0.3, 0.5, 0.7, 0.85];

    // ---- Legal team -------------------------------------------------------------------------------------
    LE.TEAM_NW = 25e6;
    LE.TEAM_COST = 120000;
    LE.hasTeam = (s) => !!s.legalTeam && lawyer(s) >= 4;
    LE.power = (s) => lawyer(s) + (LE.hasTeam(s) ? 1 : 0); // -1 (none) .. 5 (legal team)
    LE.teamBlock = (s) => s.legalTeam ? 'Already on retainer' : lawyer(s) < 4 ? 'Needs a Legendary lawyer first' : R.netWorth(s) < LE.TEAM_NW ? `Needs ${U.short(LE.TEAM_NW)}+ net worth` : '';
    LE.hireTeam = (s) => {
        const b = LE.teamBlock(s);
        if (b) return fail('Not yet', b);
        s.legalTeam = true;
        G.unlock(s, 'legal-team');
        G.note('🏛️ Legal team on retainer', `${s.staff.lawyer.name} now runs a whole firm for you: litigators, a divorce specialist, regulatory and white-collar defense. ${$(LE.TEAM_COST)}/month.`, 'good');
        return true;
    };
    LE.dropTeam = (s) => { if (!s.legalTeam) return false; s.legalTeam = false; G.note('🏛️ Legal team released', 'You let the firm go. Your personal lawyer is still yours.', 'info'); return true; };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (LE.hasTeam(s) && (!s.stage || s.stage === 'adult')) { b.lines.push({ key: 'legalteam', label: '🏛️ Legal team retainer', amount: -LE.TEAM_COST }); b.toCash -= LE.TEAM_COST; b.net -= LE.TEAM_COST; }
        return b;
    };
    // Fired the lawyer? The team goes with them.
    const tick = BG.society.tick;
    BG.society.tick = (s, ...a) => { const r = tick(s, ...a); if (s.legalTeam && lawyer(s) < 4) { s.legalTeam = false; G.note('🏛️ Legal team gone', 'Without a Legendary lawyer to run it, the firm dropped you as a client.', 'bad'); } return r; };

    // ---- Your prenup -------------------------------------------------------------------------------------
    LE.PRENUP_FEE = 15000;
    LE.prenupBlock = (s) => {
        const p = s.partner;
        if (!p || !['engaged', 'married'].includes(p.status)) return 'Only when engaged or married';
        if (p.myPrenup) return 'Already signed';
        if (p.myPrenupAsked === s.month) return 'You already asked this month';
        if (R.netWorth(s) < 250000) return 'Not much to protect yet ($250k+ net worth)';
        return '';
    };
    LE.askPrenup = (s) => {
        const p = s.partner, b = LE.prenupBlock(s);
        if (b) return fail('Not now', b);
        const fee = lawyer(s) >= 0 ? 0 : LE.PRENUP_FEE;
        if (s.cash < fee) return fail('Not enough cash', `A lawyer to draft it costs ${$(fee)}.`);
        s.cash -= fee; p.myPrenupAsked = s.month;
        const post = p.status === 'married';
        const odds = U.clamp((p.score || 50) / 100 * (post ? 0.7 : 1) + (p.prenup ? 0.15 : 0) + (lawyer(s) >= 2 ? 0.1 : 0), 0.1, 0.92);
        const what = post ? 'postnup' : 'prenup';
        if (U.chance(odds)) {
            p.myPrenup = true; G.adjustPartner(s, post ? -5 : -2);
            G.note(`📄 ${p.name} signed your ${what}`, `${lawyer(s) >= 0 ? `${s.staff.lawyer.name} drafted it.` : `A lawyer drafted it for ${$(fee)}.`} If you ever divorce, ${p.name} gets only a small, agreed amount: your money stays yours. (${post ? '-5' : '-2'} relationship)`, 'good');
            G.unlock(s, 'ironclad');
        } else {
            G.adjustPartner(s, post ? -12 : -8);
            G.note(`📄 ${p.name} refused`, `"${post ? 'After all these years, you want me to sign THIS?' : 'So you\'re already planning the divorce?'}" They wouldn't sign. You could try again another month. (${post ? '-12' : '-8'} relationship)`, 'bad');
        }
        return true;
    };

    // ---- Divorce -----------------------------------------------------------------------------------------
    // Runs outside the lawyer's own protection: a prenup or a legal team keeps the rest.
    const end = BG.life.endRelationship;
    BG.life.endRelationship = (s, ...a) => {
        const p = s.partner, married = p && p.status === 'married', count = s.divorceCount;
        const before = s.cash + s.savings, half = Math.floor(Math.max(0, s.cash) * 0.5) + Math.floor(Math.max(0, s.savings) * 0.5);
        const r = end(s, ...a);
        if (!married || s.divorceCount === count) return r;
        const lost = Math.max(0, Math.min(half, before - (s.cash + s.savings)));
        if (!lost) return r;
        let keep = 0, why = '';
        if (p.myPrenup) { const owed = Math.min(lost, Math.round(half * (lawyer(s) >= 3 ? 0 : 0.05))); keep = lost - owed; why = `The prenup held up${owed ? `: ${p.name} got only the agreed ${$(owed)}` : ` and ${s.staff.lawyer.name} made sure ${p.name} got nothing beyond it`}.`; }
        else if (LE.hasTeam(s)) { keep = lost; why = `Your legal team buried ${p.name}'s lawyers in paperwork: trusts, holding companies, "separate property". ${p.name} walked away with nothing of yours.`; }
        if (keep > 0) { s.cash += keep; G.note('⚖️ Your money stayed yours', `${why} You kept ${$(keep)} that would have gone in the split.`, 'good'); }
        return r;
    };

    // ---- Lawsuits, regulators, investigations ----------------------------------------------------------------
    const LI = BG.liability;
    if (LI) {
        const dm = LI.damageMult;
        LI.damageMult = (s) => dm(s) * (LE.hasTeam(s) ? 0.6 : 1);
        const suit = LI.suit;
        LI.suit = (s, v) => {
            if (LE.hasTeam(s) && U.chance(0.25)) { G.note('⚖️ Case dismissed', `Someone sued ${v.name}. Your legal team filed eleven motions in a week; the other side gave up.`, 'good'); return; }
            return suit(s, v);
        };
    }
    const FE = BG.venture && BG.venture.FOCUS_EVENTS;
    if (FE && FE.neobank) FE.neobank = FE.neobank.map(([p, f]) => [p, (s, v) => {
        const l = LE.power(s);
        if (l < 0) return f(s, v);
        const fine = Math.round(50000 * (1 - Math.min(0.9, 0.15 * (l + 1))));
        v.cash -= fine;
        return ['⚖️ Regulators fined you', `Your fraud checks weren't strict enough. Your ${LE.hasTeam(s) ? 'legal team' : 'lawyer'} negotiated the fine down to ${$(fine)} (from $50,000).`, 'info'];
    }]);
    // Political heat cools faster with lawyers scrubbing the trail.
    const PO = BG.politics;
    if (PO) {
        const ptick = PO.tick;
        PO.tick = (s) => { const r = ptick(s), p = s.politics; if (p && p.heat > 0) { const l = LE.power(s); if (l >= 0) p.heat = Math.max(0, p.heat - 0.3 * (l + 1)); } return r; };
    }

    D.ACHIEVEMENTS.push(
        { id: 'ironclad', icon: '📄', title: 'Ironclad', desc: 'Get your partner to sign a prenup protecting your money.' },
        { id: 'legal-team', icon: '🏛️', title: 'Have Your People Call My People', desc: 'Put a whole legal team on retainer.' }
    );

    // ---- UI --------------------------------------------------------------------------------------------------
    const SP = BG.spouse;
    if (SP && SP.box) {
        const box = SP.box;
        SP.box = (s, p) => {
            const h = box(s, p);
            if (!p || p.platonic || !['engaged', 'married'].includes(p.status)) return h;
            const btn = BG.views.helpers.btn, b = LE.prenupBlock(s), post = p.status === 'married';
            const line = p.myPrenup ? `<small>📄 ${p.name} signed your ${post ? 'pre/postnup' : 'prenup'}: a divorce won't touch your money.</small>`
                : R.netWorth(s) >= 250000 ? `<div class="row wrap">${btn('my-prenup', `📄 Ask ${esc(p.name)} to sign a ${post ? 'postnup' : 'prenup'}${lawyer(s) >= 0 ? '' : ` (${U.short(LE.PRENUP_FEE)})`}`, { small: true, kind: 'ghost', disabled: !!b, title: b || 'Protects your money in a divorce' })}</div>` : '';
            if (!line) return h;
            return h ? h.replace(/<\/div>\s*$/, `${line}</div>`) : `<div class="spouse-box">${line}</div>`;
        };
    }
    LE.teamCard = (s) => {
        if (s.stage && s.stage !== 'adult') return '';
        if (lawyer(s) < 3 && !s.legalTeam) return '';
        const H = BG.views.helpers, b = LE.teamBlock(s), l = LE.power(s);
        const what = `Divorce: ${LE.hasTeam(s) ? 'nothing of yours is split' : `${Math.round(D.ADVISOR.lawyer.divorce[Math.max(0, lawyer(s))] * 100)}% of the split stays with you`}${s.partner && s.partner.myPrenup ? ' (and your prenup covers the rest)' : ''}. Lawsuits ${Math.round((1 - (LI ? LI.damageMult(s) : 1)) * 100)}% cheaper. Regulator fines −${Math.round(Math.min(0.9, 0.15 * (l + 1)) * 100)}%. Political heat cools faster.`;
        return H.card('🏛️ Legal team', `<p class="small">${LE.hasTeam(s) ? `<b>On retainer</b>, run by ${esc(s.staff.lawyer.name)}: litigators, a divorce specialist, regulatory and white-collar defense.` : 'A personal lawyer is one person. A legal team is a firm: litigators, a divorce specialist, regulatory and white-collar defense, all on call.'}</p>
            <p class="small muted">${what}</p>
            <div class="row wrap">${LE.hasTeam(s) ? H.btn('legal-team-drop', 'Release the team', { small: true, kind: 'ghost' }) : H.btn('legal-team', `Put a legal team on retainer (${U.short(LE.TEAM_COST)}/mo)`, { small: true, kind: 'primary', disabled: !!b, title: b })}</div>${b && !LE.hasTeam(s) ? `<small class="muted">${b}</small>` : ''}`);
    };
    const life = BG.views.life;
    BG.views.life = (s) => life(s) + LE.teamCard(s);
})(window.BG = window.BG || {});
