/* Professional staff: a personal accountant and a personal lawyer.
   Like a tutor, how good an advisor you can get depends on your net worth or prestige (whichever is higher):
   Capable → Experienced → Professional → Elite → Legendary.
   - Accountant: smaller tax bills (deductions, timing, loss harvesting), renegotiated insurance (pet insurance and
     your company's liability insurance cost less), and protection from IRS audits.
   - Lawyer: lawsuits against your company settle for less or get thrown out, better terms when investors make an
     offer or a buyer wants your company, banks drop the personal guarantee, your company's filings never lapse,
     and your assets are protected in a divorce. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, SO = BG.society;
    const AD = BG.advisors = {};
    const pct = (x) => `${Math.round(x * 100)}%`;
    D.ADVISOR = {
        accountant: { tax: [0.05, 0.08, 0.12, 0.16, 0.22], ins: [0.1, 0.2, 0.3, 0.4, 0.5], audit: [0.5, 0.65, 0.8, 0.9, 1] },
        lawyer: { suit: [0.15, 0.25, 0.35, 0.45, 0.55], dismiss: [0.05, 0.1, 0.15, 0.2, 0.3], deal: [0.02, 0.04, 0.06, 0.08, 0.1], divorce: [0.06, 0.1, 0.15, 0.2, 0.3] }
    };
    const A = D.ADVISOR.accountant, L = D.ADVISOR.lawyer;
    Object.assign(D.STAFF, {
        accountant: { icon: '🧮', name: 'Personal accountant', cost: [1500, 3000, 6000, 12000, 25000], advisor: true,
            perkText: (l) => `${pct(A.tax[l])} off your tax bill, ${pct(A.ins[l])} off pet & business insurance, ${pct(A.audit[l])} audit protection`,
            desc: 'Handles your taxes and bills: finds deductions, times your gains, renegotiates insurance, and keeps every receipt in case the IRS comes knocking. Better ones find more.' },
        lawyer: { icon: '⚖️', name: 'Personal lawyer', cost: [2000, 4000, 8000, 15000, 30000], advisor: true,
            perkText: (l) => `lawsuits ${pct(L.suit[l])} cheaper (${pct(L.dismiss[l])} get thrown out), ${pct(L.deal[l])} better investor & buyout deals, ${pct(L.divorce[l])} of a divorce split protected${l >= 2 ? ', no personal guarantees' : ''}`,
            desc: 'Reads every contract before you sign. Fights lawsuits, negotiates investor and buyout terms, keeps your companies in good standing, and protects you in a divorce.' }
    });
    AD.level = (s, kind) => { const st = s.staff && s.staff[kind]; return st ? st.level : -1; };
    AD.has = (s, kind) => AD.level(s, kind) >= 0;
    const cur = () => BG.state.current;

    // Hiring: by wealth or prestige, not club referrals.
    const staffLevel = SO.staffLevel;
    SO.staffLevel = (s, kind) => D.STAFF[kind] && D.STAFF[kind].advisor ? SO.wealthLevel(s) : staffLevel(s, kind);
    const hire = SO.hireStaff;
    SO.hireStaff = (s, kind) => {
        if (D.STAFF[kind] && D.STAFF[kind].advisor && SO.staffLevel(s, kind) < 0) { G.note('Not yet', `Top ${D.STAFF[kind].name.toLowerCase().replace('personal ', '')}s take clients by reputation: you need $1M+ net worth or 25%+ prestige.`, 'bad'); return false; }
        return hire(s, kind);
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        const fee = ['accountant', 'lawyer'].reduce((a, k) => a + SO.staffCost(s, k), 0);
        if (fee) { b.lines.push({ key: 'advisors', label: '🧮 Accountant & lawyer', amount: -fee }); b.toCash -= fee; b.net -= fee; }
        // The accountant renegotiates pet insurance.
        const l = AD.level(s, 'accountant'), pet = b.lines.find(x => x.key === 'petins');
        if (l >= 0 && pet && pet.amount < 0) { const save = Math.round(-pet.amount * A.ins[l]); pet.amount += save; pet.label += ` (−${pct(A.ins[l])}, your accountant)`; b.toCash += save; b.net += save; }
        return b;
    };

    // ---- Accountant ---------------------------------------------------------------------------------------
    const est = R.taxEstimate;
    R.taxEstimate = (s) => {
        const e = est(s), l = AD.level(s, 'accountant');
        if (l < 0) return e;
        const save = Math.round(Math.max(0, e.ordTax + e.gainsTax) * A.tax[l]);
        return Object.assign(e, { acctSaved: save, due: e.due - save });
    };
    const LI = BG.liability;
    if (LI) {
        const prem = LI.premium;
        LI.premium = (v) => { const s = cur(), l = s ? AD.level(s, 'accountant') : -1; return Math.round(prem(v) * (l >= 0 ? 1 - A.ins[l] : 1)); };
        // ---- Lawyer: lawsuits, guarantees, filings ----
        LI.damageMult = (s) => { const l = AD.level(s, 'lawyer'); return l >= 0 ? 1 - L.suit[l] : 1; };
        LI.keepsStanding = (s) => AD.has(s, 'lawyer');
        const suit = LI.suit;
        LI.suit = (s, v) => {
            const l = AD.level(s, 'lawyer');
            if (l >= 0 && U.chance(L.dismiss[l])) { G.note(`⚖️ Case dismissed`, `Someone sued ${v.name}, but ${s.staff.lawyer.name}, your lawyer, got it thrown out before it went anywhere. It cost you nothing.`, 'good'); return; }
            return suit(s, v);
        };
        const needs = LI.needsGuarantee;
        LI.needsGuarantee = (v) => { const s = cur(); return needs(v) && !(s && AD.level(s, 'lawyer') >= 2); };
    }
    // Yearly audits: the IRS looks harder at the wealthy.
    AD.audit = (s) => {
        const nw = R.netWorth(s);
        if (nw < 2e6 || s.month % 12 !== 6 || !U.chance(Math.min(0.12, 0.03 + Math.log10(nw / 2e6) * 0.03))) return;
        const l = AD.level(s, 'accountant'), bill = Math.round(Math.max(5000, (s.lastTax && s.lastTax.total > 0 ? s.lastTax.total : nw * 0.002) * U.rand(0.05, 0.2)) / 100) * 100;
        const paid = Math.round(bill * (l >= 0 ? 1 - A.audit[l] : 1));
        s.cash -= paid;
        if (l >= 0 && !paid) G.note('🔎 IRS audit', `The IRS audited you. ${s.staff.accountant.name} walked in with every receipt in a labeled binder. They found nothing. Cost: $0.`, 'good');
        else G.note('🔎 IRS audit', `The IRS audited you and found mistakes: ${U.money(paid)} in back taxes, interest and penalties.${l >= 0 ? ` (${s.staff.accountant.name} talked them down from ${U.money(bill)}.)` : ' A good accountant would have caught these.'}`, 'bad');
    };
    // ---- Lawyer: deals ----
    const V = BG.venture;
    const negotiate = (fnName, round) => {
        const f = V[fnName]; if (!f) return;
        V[fnName] = (s, ...a) => {
            const v = s.venture, before = v && v.termSheet, r = f(s, ...a), l = AD.level(s, 'lawyer');
            if (l >= 0 && v && v.termSheet && v.termSheet !== before) {
                const old = v.termSheet.pre; v.termSheet.pre = Math.round(old * (1 + L.deal[l]) / 1000) * 1000;
                G.note('⚖️ Your lawyer pushed back', `${s.staff.lawyer.name} negotiated the ${round || v.termSheet.round} offer: the company is now valued at ${U.money(v.termSheet.pre)} instead of ${U.money(old)} before the investment, so you give up a smaller slice.`, 'good');
            }
            return r;
        };
    };
    negotiate('pitch'); negotiate('findAngel', 'angel');
    const sell = V.sellCompany;
    V.sellCompany = (s, ...a) => {
        const v = s.venture, l = AD.level(s, 'lawyer');
        if (v && v.offer && l >= 0 && !v.offer.lawyered) { const old = v.offer.price; v.offer.price = Math.round(old * (1 + L.deal[l])); v.offer.lawyered = true; G.note('⚖️ Better deal', `${s.staff.lawyer.name} squeezed the buyer: ${U.money(v.offer.price)} instead of ${U.money(old)}.`, 'good'); }
        return sell(s, ...a);
    };
    // Divorce: a prenup-savvy lawyer protects part of what you'd split.
    const Lf = BG.life, end = Lf.endRelationship;
    Lf.endRelationship = (s, ...a) => {
        const before = s.cash + s.savings, count = s.divorceCount, l = AD.level(s, 'lawyer');
        const r = end(s, ...a);
        if (l >= 0 && s.divorceCount > count) {
            const lost = Math.max(0, before - (s.cash + s.savings)), back = Math.round(lost * L.divorce[l]); // the lawyer keeps part of the split with you
            if (back > 0) { s.cash += back; G.note('⚖️ Protected', `${s.staff.lawyer.name} fought for a fairer split and kept ${U.money(back)} of it with you.`, 'good'); }
        }
        return r;
    };

    // ---- Monthly -------------------------------------------------------------------------------------------------
    const tick = SO.tick;
    SO.tick = (s) => {
        tick(s);
        for (const k of ['accountant', 'lawyer']) if (s.staff && s.staff[k]) s.staff[k].months = (s.staff[k].months || 0) + 1;
        AD.audit(s);
        const t = s.lastTax;
        if (t && t.acctSaved > 0 && !t.acctNoted && s.staff && s.staff.accountant) { t.acctNoted = true; G.note('🧮 Your accountant earned their fee', `${s.staff.accountant.name} found deductions and timed your gains: your tax bill came in ${U.money(t.acctSaved)} lower.`, 'good'); }
    };
    // Show the savings on the tax card.
    const taxCard = BG.views.taxCard;
    if (taxCard) BG.views.taxCard = (s) => { const e = R.taxEstimate(s), h = taxCard(s); return e.acctSaved ? h.replace('</small>', ` 🧮 Your accountant is saving you about ${U.money(e.acctSaved)} on this year's bill (already counted above).</small>`) : h; };
})(window.BG = window.BG || {});
