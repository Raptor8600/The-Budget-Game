/* Overdrawn checking has real consequences (it used to be a free, endless loan).
   Every month your checking account is below zero:
   - The bank charges a $35 overdraft fee plus 2% a month interest on what you're short (about 24% a year).
   - From the 2nd month in a row, the bank covers it (plus a $1,000 cushion) for you: first from savings, then by selling
     investments (stocks, then your managed portfolio, then private holdings). Selling counts as
     realized gains, taxed at tax season like any sale.
   - From the 3rd month in a row, if there was nothing left to sell: COLLECTIONS. Debt collectors call
     (-5 happiness a month), and banks won't lend to you until your checking is back above zero.
   Getting back above zero resets all of it. */
(function (BG) {
    const U = BG.util, G = BG.game, R = BG.rules, MK = BG.market, E = BG.economy;
    const OD = BG.overdraft = {};
    const $ = U.money;
    OD.FEE = 35; OD.RATE = 0.02; OD.CUSHION = 1000; OD.COVER_AFTER = 2; OD.COLLECT_AFTER = 3;

    // Raise cash: savings, then stocks, then the managed portfolio, then private holdings. Returns [what, amount] pairs.
    OD.cover = (s) => {
        const used = [];
        const need = () => OD.CUSHION - s.cash;               // back to zero, plus a small cushion for this month's bills
        if (need() > 0 && s.savings > 0) { const a = Math.min(s.savings, need()); s.savings -= a; s.cash += a; used.push(['savings', a]); }
        const quiet = G.note; G.note = () => { };                                   // no "Sold XYZ" note per sale
        try {
            if (need() > 0 && MK && s.assets) {
                const held = Object.entries(s.assets).filter(([, a]) => a.shares > 0 && a.price > 0).sort((a, b) => b[1].shares * b[1].price - a[1].shares * a[1].price);
                for (const [sym, a] of held) { if (need() <= 0) break; const before = s.cash; MK.sell(s, sym, Math.min(a.shares, Math.ceil(need() / a.price))); if (s.cash > before) used.push([sym + ' shares', s.cash - before]); }
            }
            if (need() > 0 && MK && s.managed) { const before = s.cash; MK.managedWithdraw(s, Math.ceil(need())); if (s.cash > before) used.push(['your managed portfolio', s.cash - before]); }
            if (need() > 0 && MK && (s.privateHoldings || []).length) for (const h of [...s.privateHoldings]) { if (need() <= 0) break; const before = s.cash; MK.redeem(s, h.id); if (s.cash > before) used.push(['a private investment (cashed out early)', s.cash - before]); }
        } finally { G.note = quiet; }
        return used;
    };

    OD.tick = (s) => {
        const o = s.overdraft = s.overdraft || { months: 0 };
        if (s.cash >= 0) {
            if (o.months || s.collections) { if (s.collections) G.note('✅ Out of collections', 'Your checking is back above zero. Banks will lend to you again.', 'good'); o.months = 0; s.collections = false; }
            return;
        }
        o.months++;
        const short = -s.cash, fee = OD.FEE + Math.round(short * OD.RATE);
        s.cash -= fee;
        let text = `Your checking is ${$(s.cash)}. The bank charged ${$(OD.FEE)} plus ${$(fee - OD.FEE)} interest (2% a month on what you're short).`;
        if (o.months >= OD.COVER_AFTER) {
            const used = OD.cover(s);
            if (used.length) text += ` After ${o.months} months in the red, the bank covered it from ${used.map(([w, a]) => `${w} (${$(a)})`).join(', ')}.${used.some(([w]) => w !== 'savings') ? ' Selling investments counts toward your taxes.' : ''}`;
        } else text += ` Fix it before next month, or the bank pulls from your savings and sells investments to cover it.`;
        if (s.cash >= 0) { G.note('💳 Overdraft covered', text + ' You\'re back above zero.', 'bad'); o.months = 0; s.collections = false; return; }
        if (o.months >= OD.COLLECT_AFTER) {
            if (!s.collections) text += ' There was nothing left to sell, so your account went to <b>collections</b>: no bank will lend to you until you\'re back above zero.';
            s.collections = true;
            G.adjust(s, 'happiness', -5);
            text += ' Debt collectors keep calling. (-5 happiness)';
        }
        G.note(s.collections ? '📞 In collections' : '💳 Overdrawn', text, 'bad');
    };

    // Run it each month after everything else has paid out (just before taxes).
    const ptick = BG.persona.tick;
    BG.persona.tick = (s, ...a) => { const r = ptick(s, ...a); try { OD.tick(s); } catch (e) { console.error(e); } return r; };

    // Collections: no bank loans.
    if (E && E.bankLoan) { const bank = E.bankLoan; E.bankLoan = (s, ...a) => s.collections ? (G.note('Loan rejected', 'Your account is in collections. Get your checking back above zero first.', 'bad'), false) : bank(s, ...a); }

    // Explain it where you see your checking balance.
    OD.hint = (s) => {
        if (s.cash >= 0) return '';
        const o = s.overdraft || { months: 0 }, next = o.months + 1;
        return next >= OD.COVER_AFTER ? `Next month the bank charges ${$(OD.FEE + Math.round(-s.cash * OD.RATE))} and covers it from your savings and investments${o.months + 1 >= OD.COLLECT_AFTER ? ' (collections if there\'s nothing left)' : ''}.`
            : `Overdrawn: next month costs ${$(OD.FEE + Math.round(-s.cash * OD.RATE))} in fees and interest. Two months in a row and the bank sells your savings and investments to cover it.`;
    };
})(window.BG = window.BG || {});
