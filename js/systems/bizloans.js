/* Paying business loans off early.
   Real-world rule of thumb: most business loans can be paid off early, which saves the interest you haven't been
   charged yet. Many lenders charge a small prepayment fee in the first couple of years (they were counting on
   that interest). Here: a 2% fee on what you prepay if the loan is under 2 years old, nothing after that.
   Extra payments go to the most expensive loan first. Company cash pays; if it's short, you can cover the rest. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.venture;
    const BL = BG.bizLoans = {};
    BL.FEE = 0.02; BL.FEE_MONTHS = 24;
    BL.company = (s, which) => which === 'venture' || !which ? s.venture : (s.holdings || []).find(h => h.uid === which);
    BL.balance = (v) => (v && v.loans || []).reduce((a, l) => a + (l.balance || 0), 0);
    BL.young = (s, l) => l.taken !== undefined && s.month - l.taken < BL.FEE_MONTHS;
    // What it costs to prepay `amount`, highest rate first.
    BL.quote = (s, v, amount) => {
        let left = Math.min(Math.floor(amount), BL.balance(v)), fee = 0, interestSaved = 0;
        for (const l of [...(v.loans || [])].sort((a, b) => b.rate - a.rate)) {
            if (left <= 0) break;
            const p = Math.min(left, l.balance);
            if (BL.young(s, l)) fee += p * BL.FEE;
            // Rough interest you'd otherwise pay on this principal over the loan's remaining life.
            const months = l.payment > 0 ? Math.min(120, Math.ceil(l.balance / Math.max(1, l.payment - l.balance * l.rate))) : 60;
            interestSaved += p * l.rate * months / 2;
            left -= p;
        }
        const principal = Math.min(Math.floor(amount), BL.balance(v));
        return { principal, fee: Math.round(fee), total: principal + Math.round(fee), interestSaved: Math.round(interestSaved) };
    };
    BL.payoff = (s, which, amount) => {
        const v = BL.company(s, which);
        if (!v || !BL.balance(v)) { G.note('No loans', 'This company has no business loans to pay off.', 'info'); return false; }
        const q = BL.quote(s, v, amount);
        if (q.principal <= 0) return false;
        const fromCo = Math.min(Math.max(0, v.cash), q.total), fromYou = q.total - fromCo;
        if (fromYou > s.cash) { G.note('Not enough cash', `Paying ${U.money(q.total)} needs ${U.money(fromYou)} more than ${v.name} has, and you only have ${U.money(Math.max(0, s.cash))}.`, 'bad'); return false; }
        v.cash -= fromCo; s.cash -= fromYou;
        let left = q.principal;
        for (const l of [...v.loans].sort((a, b) => b.rate - a.rate)) { const p = Math.min(left, l.balance); l.balance -= p; left -= p; if (left <= 0) break; }
        v.loans = v.loans.filter(l => l.balance > 0);
        const done = !v.loans.length;
        G.note('🏦 Loan paid down early', `${v.name} paid ${U.money(q.principal)} of its loans early${q.fee ? `, plus a ${U.money(q.fee)} prepayment fee (the loan was under 2 years old)` : ''}.${fromYou ? ` You covered ${U.money(fromYou)} from your own account.` : ''} That saves roughly ${U.money(q.interestSaved)} in future interest.${done ? ' Debt-free!' : ` Still owes ${U.money(BL.balance(v))}.`}`, 'good');
        if (done) G.unlock(s, 'debt-free-biz');
        return true;
    };
    // Remember when each loan was taken (for the prepayment fee).
    const take = V.takeLoan;
    V.takeLoan = (s, amount) => { const v = s.venture, n = v ? (v.loans || []).length : 0, r = take(s, amount); if (r && v && v.loans.length > n) v.loans[v.loans.length - 1].taken = s.month; return r; };
    D.ACHIEVEMENTS.push({ id: 'debt-free-biz', icon: '🧾', title: 'Owe Nobody', desc: 'Pay off a company\'s business loans early.' });
    BL.button = (s, which) => {
        const v = BL.company(s, which), bal = BL.balance(v);
        return bal ? BG.views.helpers.btn('bizloan-payoff', `💸 Pay off loan early (owes ${U.short(bal)})`, { arg: which, kind: 'ghost' }) : '';
    };
})(window.BG = window.BG || {});
