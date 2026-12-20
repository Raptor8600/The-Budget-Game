/* Legacy choices you can change later (within reason).
   - Family business needs someone in the family old enough to learn it (a child 10+). Switching it
     on or off has a 12-month cooldown, and only the first time gives prestige.
   - Stepping back is no longer one-way: take back the reins of a holding (if you're not running
     another startup), or change who runs it (hired CEO ↔ one of your grown kids). */
(function (BG) {
    const U = BG.util, G = BG.game, LG = BG.legacy;
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const FAM_AGE = 10, FAM_COOLDOWN = 12;

    // Why this company can't become a family business right now ('' = it can).
    LG.familyBlock = (s, v) => {
        if (!v || v.stage < 5) return 'Only an established company (the last startup stage) can become a family business.';
        if (v.famChanged !== undefined && s.month - v.famChanged < FAM_COOLDOWN) return `${s.month === v.famChanged ? "You just changed this." : `You changed this ${s.month - v.famChanged} month${s.month - v.famChanged === 1 ? "" : "s"} ago.`} Give it a year before changing it again (${FAM_COOLDOWN - (s.month - v.famChanged)} more months).`;
        if (v.familyBiz) return '';
        const kids = s.children || [];
        if (!kids.length) return 'A family business needs family to pass it to. Once you have kids, and one is old enough to start learning it (10+), you can make it official.';
        if (!kids.some(c => c.age >= FAM_AGE)) {
            const old = kids.reduce((a, c) => (c.age > a.age ? c : a));
            const wait = Math.ceil(FAM_AGE - old.age);
            return `Your oldest, ${old.name}, is ${Math.floor(old.age) || 'under 1'}${Math.floor(old.age) ? '' : ' year old'}. Kids start learning the family business around ${FAM_AGE} (dinner-table business talk, helping out). Available in about ${wait} year${wait === 1 ? '' : 's'}.`;
        }
        return '';
    };
    LG.makeFamily = (s, which) => {
        const v = LG.company(s, which);
        const block = LG.familyBlock(s, v);
        if (block) return fail('Not yet', block);
        v.familyBiz = !v.familyBiz;
        v.famChanged = s.month;
        if (v.familyBiz) {
            if (!v.famEver) { v.famEver = true; G.adjust(s, 'prestige', 3); }
            G.unlock(s, 'family-business');
            G.note('🏡 A family business', `${v.name} is now officially a family business. The plan: keep it in the family for generations. Kids 10+ learn the business at the dinner table (+business skills), family members work there for half pay, and every year it stays in the family adds to your legacy.`, 'good');
        } else {
            const involved = (s.children || []).some(c => c.age >= FAM_AGE);
            if (involved) G.adjust(s, 'familyHappiness', -5);
            G.note('No longer a family business', `${v.name} will be run like any other company.${involved ? ' Some of the kids had pictured themselves running it one day. (-5 family)' : ''} You can make it a family business again in a year.`, 'info');
        }
        return true;
    };

    // ---- Take back the reins -------------------------------------------------------------------
    LG.retakeBlock = (s, h) => {
        if (!h) return 'Company not found.';
        if (s.venture) return `You're already running ${s.venture.name}. Step back from it first (once it's Established), or sell or close it.`;
        return '';
    };
    LG.retake = (s, uid) => {
        const hs = s.holdings || [], i = hs.findIndex(h => h.uid === uid), h = hs[i];
        const block = LG.retakeBlock(s, h);
        if (block) return fail('Not possible', block);
        const heir = h.ceo !== 'hire' ? s.children.find(c => c.id === h.ceo && c.adult) : null;
        const v = { ...h };
        delete v.uid; delete v.held; delete v.ceo;
        hs.splice(i, 1);
        if (BG.rules.hasJob(s)) s.prevCareer = { income: s.income, job: s.job };
        s.previousIncome = s.income || s.previousIncome;
        s.income = 0; s.unemployedMonths = 0; s.jobOffers = [];
        if (s.creative) s.creative.fulltime = false;
        s.job = { title: 'Founder & CEO', mode: 'remote', happinessMod: 2 };
        for (const c of s.children) if (c.adult && c.adult.role === 'holding:' + uid) c.adult.role = 'venture';
        if (heir) {
            heir.adult.role = 'venture';
            v.team = (v.team || 1) + 1; v.familyStaff = (v.familyStaff || 0) + 1;
            G.adjust(s, 'familyHappiness', -4);
        }
        s.venture = v;
        G.note('🔁 Back in charge', `You took back the reins of ${v.name}. It's your day job again: you set the focus and make the calls, and its profit flows through the company instead of as dividends.${heir ? ` ${heir.name} stays on the team, but stepping down as CEO stung a little. (-4 family)` : ' The hired CEO left with a handshake.'}`, 'good');
        return true;
    };

    // ---- Will your kid say yes to running it? ------------------------------------------------------
    // The real odds come from what they're into, how close you are, and what else they have going on.
    // What YOU see depends on how well you know them: close kids get an exact number, distant ones a guess.
    const INTEREST_WORD = { business: 'business', drive: 'getting ahead', smarts: 'science and tech', creative: 'creative work', social: 'people', sports: 'sports' };
    LG.ceoOdds = (s, c, h) => {
        const K = BG.kids, AK = BG.adultKids, ind = h && h.industry;
        if (!c || !c.adult) return null;
        if (c.adult.role === 'holding:' + (h && h.uid) || (h && h.ceo === c.id)) return { p: 1, guess: false, why: ['{they} already run{s} it'], close: 100, who: c };
        const i = K.interest(c), fit = (LG.INTEREST_FIT[ind] || []).includes(i);
        const close = AK ? AK.close(c) : U.clamp(Math.round(c.happiness ?? 60), 10, 95);
        const why = [];
        let p;
        if (i === 'business' || i === 'drive') { p = 0.9; why.push(`{they} love{s} ${INTEREST_WORD[i]}`); }
        else if (fit) { p = 0.78; why.push(`${INTEREST_WORD[i] || i} fits this company`); }
        else { p = 0.45; why.push(`{they're} more into ${INTEREST_WORD[i] || i} than business`); }
        p += (close - 50) / 200;
        why.push(close >= 80 ? "you're very close" : close >= 60 ? "you're close" : close >= 40 ? 'you get along okay' : "you're not close");
        if (c.rejected) { p -= 0.3; why.push('{they} still resent{s} you'); }
        if (c.adult.role && /^(heir|holding):/.test(c.adult.role)) { p -= 0.15; why.push('{they} already run{s} another family company'); }
        if (h && (c.adult.income || 0) > LG.ceoPay({ ...h, ceo: c.id }) * 1.5) { p -= 0.1; why.push('{their} own career pays more'); }
        p = U.clamp(p, 0.05, 0.97);
        return { p, guess: close < 50, why, close, who: c };
    };
    // What you see: an exact % if you know them well, a range if you don't.
    LG.ceoOddsText = (o) => {
        if (!o) return '';
        const W = (x) => U.pf(o.who, x);
        if (o.p >= 1) return W('✅ 100%: {they} already run{s} it');
        const pct = Math.round(o.p * 100);
        if (!o.guess) return W(`🎲 ${pct}% chance {they} say{s} yes (${o.why.join(', ')})`);
        const lo = Math.max(5, Math.round((o.p - 0.2) * 20) * 5), hi = Math.min(95, Math.round((o.p + 0.2) * 20) * 5);
        return W(`🎲 maybe ${lo}–${hi}% chance {they} say{s} yes: you're not close enough to really know (${o.why.join(', ')})`);
    };
    LG.askKid = (s, c, h) => {
        const o = LG.ceoOdds(s, c, h);
        if (!o || o.p >= 1 || U.chance(o.p)) return true;
        G.adjust(s, 'familyHappiness', -1);
        G.note(`🙅 ${c.name} said no`, `${c.name} is happy as ${/^[aeiou]/i.test(c.adult.career) ? 'an' : 'a'} ${c.adult.career.toLowerCase()} and doesn't want to run ${h.name}. (The odds were ${Math.round(o.p * 100)}%.) You can ask again later, or hire a professional CEO: that always works.`, 'bad');
        return false;
    };
    // Handing over your own startup: your kid can say no here too.
    const graduate = LG.graduate;
    LG.graduate = (s, ceo) => {
        const v = s.venture, kid = ceo && ceo !== 'hire' ? s.children.find(c => c.id === ceo && c.adult) : null;
        if (kid && v && v.stage >= 5 && !LG.askKid(s, kid, v)) return false;
        return graduate(s, ceo);
    };

    // ---- Change who runs a holding ---------------------------------------------------------------
    LG.setCeo = (s, uid, who) => {
        const h = LG.company(s, uid);
        if (!h || !h.held) return false;
        if (who === h.ceo) return false;
        const old = h.ceo !== 'hire' ? s.children.find(c => c.id === h.ceo) : null;
        let heir = null;
        if (who !== 'hire') {
            heir = s.children.find(c => c.id === who && c.adult);
            if (!heir) return fail('Not possible', 'Only grown kids can run a company.');
            const already = heir.adult.role === 'holding:' + uid;
            if (!already && !LG.askKid(s, heir, h)) return false;
            heir.adult.role = 'heir:' + uid;
            G.unlock(s, 'heir');
        }
        if (old && old.adult && old.adult.role === 'heir:' + uid) { old.adult.role = null; G.adjust(s, 'familyHappiness', -3); }
        h.ceo = heir ? heir.id : 'hire';
        G.note('🔁 New CEO', heir ? `${heir.name} now runs ${h.name}.${old ? ` ${old.name} stepped aside. (-3 family)` : ''}` : `A professional CEO now runs ${h.name} (about ${U.money(LG.ceoPay(h))}/mo).${old ? ` ${old.name} stepped aside. (-3 family)` : ''}`, 'good');
        return true;
    };
})(window.BG = window.BG || {});

/* Selling: say exactly what you'd walk away with (your stake of the price, minus company debt, loans against
   your shares, and an estimate of the tax). Holdings sell at their current value, no surprise. */
(function (BG) {
    const U = BG.util, G = BG.game, LG = BG.legacy, V = BG.venture, R = BG.rules;
    const pledgeOn = (s, key) => key === '*' ? R.pledgedDebt(s) : s.loans.filter(l => l.type === 'pledge' && l.company === key).reduce((a, l) => a + l.amount, 0);
    // price: what the buyer pays for the whole company. qsbs: share of the gain that's tax-free.
    const quote = (s, v, price, key, qsbs) => {
        const debt = V.loanBalance(v);
        const stake = Math.round(Math.max(0, price - debt) * v.ownership);
        const pledged = key ? pledgeOn(s, key) : 0;
        const gain = Math.max(0, stake - v.invested);
        const excluded = Math.min(gain * (qsbs || 0), 15000000);
        const rate = stake < 48350 ? 0 : stake < 533400 ? 0.15 : 0.20;
        const tax = Math.round((gain - excluded) * rate);
        const net = stake - Math.min(pledged, stake) - tax, invested = Math.round(v.invested || 0);
        return { price, debt, ownership: v.ownership, stake, pledged: Math.min(pledged, stake), gain, excluded, rate, tax, net, invested, profit: stake - tax - invested }; // loans against your shares were money you already got, so repaying them isn't a loss
    };
    LG.sellQuote = (s, uid) => { const h = LG.company(s, uid); return h ? quote(s, h, Math.round(h.valuation), uid, 0) : null; };
    V.sellQuote = (s) => {
        const v = s.venture, o = v && v.offer;
        if (!o) return null;
        const E = V.entity(v), yrs = E.qsbs ? (v.months - (v.convertedMonth || 0)) / 12 : 0;
        const excl = !E.qsbs ? 0 : yrs >= 5 ? 1 : yrs >= 4 ? 0.75 : yrs >= 3 ? 0.5 : 0;
        return quote(s, v, o.price, '*', excl); // selling the startup pays off every loan against your shares
    };
    // A plain-language breakdown for the confirm dialog.
    LG.quoteHtml = (q, opts = {}) => {
        const $ = U.money, row = (a, b, cls = '') => `<tr class="${cls}"><td>${a}</td><td style="text-align:right">${b}</td></tr>`;
        return `<table class="sale-q">
            ${row('Price for the whole company', $(q.price))}
            ${q.debt ? row('− Company loans paid off first', '−' + $(q.debt)) : ''}
            ${row(`× Your stake (${U.pct(q.ownership, 1)})`, `<b>${$(q.stake)}</b>`)}
            ${q.pledged ? row('− Loans you took against your shares (repaid)', '−' + $(q.pledged)) : ''}
            ${q.tax ? row(`− Estimated tax on the gain (${Math.round(q.rate * 100)}%, due at tax season)`, '−' + $(q.tax)) : row('Tax on the gain', q.gain ? `${q.excluded >= q.gain ? 'none (tax-free small business stock)' : '$0'}` : 'none (no gain)')}
            ${row('<b>What you keep</b>', `<b>${$(q.net)}</b>`, 'sale-net')}
            ${q.pledged ? row('+ The loan you borrowed against these shares (cash you already got earlier)', '+' + $(q.pledged), 'sale-in') : ''}
            ${row('− What you put in (your own money, over the years)', '−' + $(q.invested), 'sale-in')}
            ${row(`<b>${q.profit >= 0 ? 'Your profit' : 'Your loss'}</b>`, `<b class="${q.profit >= 0 ? 'pos' : 'neg'}">${q.profit >= 0 ? '+' : '−'}${$(Math.abs(q.profit))}</b>${q.invested > 0 ? ` <small class="muted">(${((q.stake - q.tax) / q.invested).toFixed((q.stake - q.tax) / q.invested >= 10 ? 0 : 1)}× your money)</small>` : ''}`, 'sale-profit')}
        </table>${q.excluded && q.excluded < q.gain ? `<small class="muted">${$(q.excluded)} of the gain is tax-free (qualified small business stock).</small><br>` : ''}${opts.note ? `<small class="muted">${opts.note}</small>` : ''}`;
    };
    LG.sellHolding = (s, uid) => {
        const h = LG.company(s, uid);
        if (!h) return false;
        const q = LG.sellQuote(s, uid);
        s.cash += q.stake;
        s.taxYear.exitGains += q.gain;
        if (q.pledged) {
            let left = q.pledged; s.cash -= q.pledged;
            for (const l of s.loans.filter(l => l.type === 'pledge' && l.company === uid)) { const p = Math.min(l.amount, left); l.amount -= p; left -= p; }
            s.loans = s.loans.filter(l => l.amount > 0);
        }
        s.holdings = s.holdings.filter(x => x !== h);
        for (const c of s.children) if (c.adult && c.adult.role && c.adult.role.endsWith(uid)) c.adult.role = null;
        G.adjust(s, 'happiness', 10);
        if (h.familyBiz) { G.adjust(s, 'familyHappiness', -10); G.note('Selling the family business', 'Some of the family hoped it would stay in the family forever. (-10 family)', 'info'); }
        G.note('🤝 Sold', `You sold ${h.name} for ${U.money(q.price)}. Your ${U.pct(q.ownership, 1)} stake paid ${U.money(q.stake)}${q.pledged ? `, ${U.money(q.pledged)} of it went to repay loans against those shares` : ''}. About ${U.money(q.tax)} of tax on the gain is due at tax season. You put ${U.money(q.invested)} of your own money in over the years: ${q.profit >= 0 ? `a ${U.money(q.profit)} profit` : `a ${U.money(-q.profit)} loss`}.`, 'good');
        return true;
    };
    // Loans against a company's shares follow it when it moves between "your startup" and your holdings.
    const rekey = (s, from, to) => { for (const l of s.loans) if (l.type === 'pledge' && l.company === from) l.company = to; };
    const grad = LG.graduate;
    LG.graduate = (s, ...a) => { const ok = grad(s, ...a); if (ok) { const h = s.holdings[s.holdings.length - 1]; rekey(s, 'venture', h.uid); } return ok; };
    const retake = LG.retake;
    LG.retake = (s, uid) => { const ok = retake(s, uid); if (ok) rekey(s, uid, 'venture'); return ok; };
})(window.BG = window.BG || {});
