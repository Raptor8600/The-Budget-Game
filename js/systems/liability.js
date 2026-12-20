/* Personal liability: what an LLC or corporation really protects (and what it doesn't).
   - The shield: a company's debts and lawsuits stay with the company. A sole proprietor has no shield: the
     business's bills, loans and lawsuits are the owner's.
   - Lawsuits: now and then a customer, partner or employee sues. Liability insurance pays most of it. Anything
     the company can't cover falls on you personally unless you're shielded.
   - Personal guarantees: banks won't lend to a young company on its own. Loans taken before Seed need your
     personal guarantee, so they're still yours if the company fails, LLC or not.
   - Good standing: the shield only works if the company files its yearly state paperwork and pays its fees.
     Miss it and the company falls out of good standing: the shield is down until you reinstate it. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.venture;
    const LI = BG.liability = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    D.ENTITY_UPKEEP = { sole: 0, llc: 300, scorp: 1200, ccorp: 1500 }; // yearly state fees, registered agent, filings
    Object.assign(D.ENTITIES.sole, { legal: 'No shield: lawsuits against the business and its unpaid bills come out of your own savings. No yearly filings.' });
    Object.assign(D.ENTITIES.llc, { legal: 'Lawsuits and debts stay with the company, as long as you keep it in good standing ($300/yr in state fees). Early bank loans still need your personal guarantee.' });
    Object.assign(D.ENTITIES.scorp, { legal: 'Same shield as an LLC. About $1,200/yr in filings and payroll paperwork to stay in good standing.' });
    Object.assign(D.ENTITIES.ccorp, { legal: 'Same shield. About $1,500/yr in Delaware franchise tax and filings to stay in good standing.' });

    // While the company is out of good standing, it acts like it has no shield.
    const entity = V.entity;
    V.entity = (v) => { const E = entity(v); return v && v.lapsed && E.shield ? Object.assign({}, E, { shield: false, lapsed: true }) : E; };
    LI.damageMult = () => 1;     // a good lawyer lowers settlements (advisors.js)
    LI.keepsStanding = () => false; // a lawyer files on time even when the company is short
    LI.shielded = (v) => !!v && V.entity(v).shield;

    // ---- Personal guarantees ----------------------------------------------------------------------------------
    LI.needsGuarantee = (v) => !!v && entity(v).shield && v.stage < 2;
    const takeLoan = V.takeLoan;
    V.takeLoan = (s, amount) => {
        const v = s.venture, pg = LI.needsGuarantee(v), n = v ? (v.loans || []).length : 0;
        const ok = takeLoan(s, amount);
        if (ok && pg && v.loans.length > n) {
            v.loans[v.loans.length - 1].guaranteed = true;
            G.note('✍️ Personal guarantee', `The bank wouldn't lend to a company this young on its own, so you signed a personal guarantee. If ${v.name} can't repay, this loan is yours, even though it's ${entity(v).name.startsWith('LLC') ? 'an' : 'a'} ${entity(v).name}. Loans taken from Seed on don't need one.`, 'info');
        }
        return ok;
    };
    LI.guaranteed = (v) => (v && v.loans || []).filter(l => l.guaranteed).reduce((a, l) => a + l.balance, 0);
    const shutDown = V.shutDown;
    V.shutDown = (s, quiet) => {
        const v = s.venture;
        if (!v || !LI.shielded(v)) return shutDown(s, quiet);
        // The company's cash pays guaranteed loans first; whatever's left of them is on you.
        const left = Math.max(0, LI.guaranteed(v) - Math.max(0, v.cash));
        const r = shutDown(s, quiet);
        if (left > 0) {
            s.cash -= left;
            G.note('✍️ The guarantee came due', `${v.name} closed still owing ${U.money(left)} on loans you personally guaranteed. The shield doesn't cover a promise you made yourself: it came out of your account.`, 'bad');
        }
        return r;
    };

    // ---- Lawsuits & insurance -----------------------------------------------------------------------------------
    const SUITS = ['A customer says your product hurt them.', 'A former employee sued for wrongful termination.', 'A supplier says you broke a contract.', 'A competitor claims you copied their design.', 'Someone slipped and fell at your office.', 'A client says bad advice cost them money.'];
    LI.premium = (v) => Math.max(150, Math.round((v.revenue || 0) * 0.01 / 10) * 10);
    LI.coverLimit = (v) => Math.max(2000000, (v.revenue || 0) * 24);
    LI.suit = (s, v) => {
        const damages = Math.round(Math.min(25e6, U.rand(0.5, 3) * Math.max(50000, (v.revenue || 0) * 2)) * LI.damageMult(s) / 1000) * 1000;
        let rest = damages, lines = [];
        if (v.insured) { const paid = Math.min(LI.coverLimit(v), Math.round(damages * 0.9)); rest -= paid; lines.push(`insurance paid ${U.money(paid)}`); }
        const fromCo = Math.min(Math.max(0, v.cash), rest); v.cash -= fromCo; rest -= fromCo;
        if (fromCo) lines.push(`${v.name} paid ${U.money(fromCo)}`);
        let tone = 'bad', end = '';
        if (rest > 0) {
            if (LI.shielded(v)) { v.traction = U.clamp(v.traction - 15, 0, 100); end = ` The company couldn't cover the last ${U.money(rest)}, but because it's ${/^[AEIOUS]|^LLC/.test(entity(v).name) ? 'an' : 'a'} ${entity(v).name}, the plaintiff can't touch your personal money. (${v.name}: -15 traction)`; tone = 'info'; }
            else { s.cash -= rest; end = ` The last ${U.money(rest)} came out of YOUR account: ${v.lapsed ? `${v.name} was out of good standing, so the shield was down` : 'as a sole proprietor, the business\'s lawsuits are yours'}.`; }
        } else if (v.insured) tone = 'info';
        G.note(`⚖️ ${v.name} was sued`, `${U.pick(SUITS)} Settlement: ${U.money(damages)}. ${(lines.join(', ') || 'nothing covered it').replace(/^./, c => c.toUpperCase())}.${end}`, tone);
    };
    LI.toggleInsurance = (s) => {
        const v = s.venture; if (!v) return false;
        v.insured = !v.insured;
        G.note(v.insured ? '☂️ Insured' : 'Insurance dropped', v.insured ? `General liability insurance for ${v.name}: ${U.money(LI.premium(v))}/mo from company cash. It pays 90% of a lawsuit, up to ${U.short(LI.coverLimit(v))}.` : `${v.name} has no liability insurance now. A lawsuit gets paid from company cash${LI.shielded(v) ? '' : ', then from you'}.`, 'info');
        return true;
    };
    LI.reinstate = (s) => {
        const v = s.venture; if (!v || !v.lapsed) return false;
        const cost = (D.ENTITY_UPKEEP[v.entity] || 0) + 250;
        if (v.cash >= cost) v.cash -= cost; else if (s.cash >= cost) s.cash -= cost; else return fail('Not enough cash', `Reinstating costs ${U.money(cost)} (back fees plus a penalty).`);
        v.lapsed = false;
        G.note('🛡️ Back in good standing', `You paid ${U.money(cost)} in back fees and penalties. ${v.name}'s shield is up again.`, 'good');
        return true;
    };

    const tick = V.tick;
    V.tick = (s, budget) => {
        const r = tick(s, budget), v = s.venture;
        if (!v) return r;
        if (v.insured) v.cash -= LI.premium(v);
        // Yearly filings, every spring.
        const fee = D.ENTITY_UPKEEP[v.entity] || 0;
        if (fee && s.month % 12 === 3 && !v.lapsed) {
            if (v.cash >= fee) v.cash -= fee;
            else if (LI.keepsStanding(s) && s.cash >= fee) { s.cash -= fee; G.note('⚖️ Filed on time', `${v.name} was short on cash, so your lawyer paid its ${U.money(fee)} state fees from your account and kept it in good standing. The shield stays up.`, 'info'); }
            else { v.lapsed = true; G.note('⚠️ Missed state filing', `${v.name} couldn't pay its ${U.money(fee)} yearly state fees, so it's out of good standing. Until you reinstate it (Hustle tab), the shield is down: lawsuits and debts can reach your personal money.`, 'bad'); }
        }
        const risk = 0.004 + ((D.INDUSTRIES[v.industry] || {}).risk || 0.4) * 0.008;
        if (v.stage >= 1 && U.chance(risk)) LI.suit(s, v);
        return r;
    };

    // ---- Screen -----------------------------------------------------------------------------------------------------
    LI.box = (s, v) => {
        const { btn, pill } = BG.views.helpers, E = entity(v), g = LI.guaranteed(v), fee = D.ENTITY_UPKEEP[v.entity] || 0;
        const status = !E.shield ? pill('No shield', 'bad') : v.lapsed ? pill('Shield DOWN: not in good standing', 'bad') : pill('Shield up', 'good');
        return `<h4 class="sub">🛡️ Personal liability ${status}</h4>
            <ul class="perks">
                <li>${E.shield ? `${E.name}: lawsuits and unpaid debts stay with the company and can't reach your savings${v.lapsed ? ', <b>but only once it\'s back in good standing</b>' : ''}.` : 'Sole proprietorship: you ARE the business. Its lawsuits, bills and loans can all come out of your personal account.'}</li>
                ${fee ? `<li>Yearly state fees & filings: ${U.money(fee)} (paid from company cash each spring). Missing them drops the shield.</li>` : ''}
                <li>${g ? `✍️ ${U.money(g)} of loans carry your <b>personal guarantee</b>: you owe those even if the company fails.` : `Loans taken before Seed need your personal guarantee${E.shield ? ', which the shield doesn\'t cover' : ''}.`}</li>
                <li>☂️ Liability insurance: ${v.insured ? `ON, ${U.money(LI.premium(v))}/mo, pays 90% of a lawsuit up to ${U.short(LI.coverLimit(v))}` : 'off. Lawsuits are paid from company cash first.'}</li>
            </ul>
            <div class="row wrap">${btn('venture-insure', v.insured ? 'Drop insurance' : `☂️ Get liability insurance (${U.money(LI.premium(v))}/mo)`, { small: true, kind: v.insured ? 'ghost' : '' })}${v.lapsed ? btn('venture-reinstate', `🛡️ Reinstate (${U.money(fee + 250)})`, { small: true, kind: 'primary' }) : ''}</div>`;
    };
})(window.BG = window.BG || {});
