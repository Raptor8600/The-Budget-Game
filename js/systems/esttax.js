/* Estimated taxes, paid monthly.
   Job pay is already withheld. Everything else (business income, founder pay, dividends, interest, creative
   and fame income) used to be taxed in one lump at tax season, so the monthly "Net change" looked better than
   it was and tax day could knock you into the red. In real life, people with that kind of income pay
   estimated taxes during the year. Now the budget sets that tax aside every month, and tax day only settles
   the difference (investment gains, donations and any over- or under-payment). */
(function (BG) {
    const D = BG.data, U = BG.util, R = BG.rules;
    const ET = BG.estTax = {};
    // Tax on this month's taxable side income, as if the year went the same way.
    ET.monthly = (s, lines) => {
        const taxable = lines.filter(l => l.taxable).reduce((a, l) => a + l.amount, 0);
        if (taxable <= 0) return 0;
        const wages = (s.income > 0 && !s.unemployedMonths ? s.income : 0) * 12;
        const annual = R.incomeTax(wages + taxable * 12) - R.incomeTax(wages);
        const acct = BG.advisors && s.staff && s.staff.accountant ? D.ADVISOR.accountant.tax[s.staff.accountant.level] : 0;
        return Math.max(0, Math.round(annual / 12 * (1 - acct)));
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        const amt = ET.monthly(s, b.lines);
        if (amt > 0) { b.lines.push({ key: 'esttax', label: '🧾 Taxes set aside (estimated, on non-salary income)', amount: -amt }); b.toCash -= amt; b.net -= amt; }
        return b;
    };
    // What's been paid in so far counts against the bill on tax day.
    const est = R.taxEstimate;
    R.taxEstimate = (s) => {
        const e = est(s), pre = (s.taxYear && s.taxYear.prepaid) || 0;
        return Object.assign(e, { prepaid: pre, due: e.due - pre });
    };
    ET.record = (s, budgetObj) => {
        const line = budgetObj.lines.find(l => l.key === 'esttax');
        if (line) s.taxYear.prepaid = (s.taxYear.prepaid || 0) - line.amount;
    };
})(window.BG = window.BG || {});
