/* Grown kids: stay in touch, and they help you when you're struggling.
   - Closeness (0-100) for each grown child. Calls, dinners, visits and sending money keep it up;
     going months without contact lets it slip. Close kids call you on their own.
   - If you're in trouble (debt you can't cover, broke, medical bills, or living on a tight budget) and a
     kid is doing well and feels close to you, they step in: pay down debt, send money, or help every month.
     You can also ask them directly. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, K = BG.kids;
    const AK = BG.adultKids = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const kid = (s, id) => s.children.find(c => c.id === id && c.adult);

    AK.close = (c) => { if (c.close === undefined) c.close = U.clamp(Math.round(c.happiness ?? 60), 10, 95); return c.close; };
    const bump = (c, n) => { AK.close(c); c.close = U.clamp(Math.round(c.close + n), 0, 100); };
    AK.label = (n) => n >= 80 ? 'Very close' : n >= 60 ? 'Close' : n >= 40 ? 'Keep in touch' : n >= 20 ? 'Drifting apart' : 'Estranged';

    // ---- Keeping in touch (once a month per kid) ---------------------------------------------------
    D.TOUCH = {
        call: { icon: '📞', name: 'Call', cost: 0, close: 4, happy: 2 },
        dinner: { icon: '🍽️', name: 'Dinner', cost: 150, close: 8, happy: 4, social: 2 },
        visit: { icon: '✈️', name: 'Visit them', cost: 2500, close: 15, happy: 8 }
    };
    const NEWS = [
        (c) => { if (U.chance(0.3)) { c.adult.income = Math.round(c.adult.income * 1.1); return `${c.name} got a raise and wanted you to be the first to know.`; } return `${c.name} told you all about work. You mostly listened.`; },
        (c) => `${c.name} asked for advice about a big decision. It felt good to be asked.`,
        (c) => `You laughed about something from when ${c.name} was little.`,
        (c) => `${c.name} is thinking about moving. You talked it through.`,
        (c) => `${c.name} sent photos from a recent trip. You saved every one.`,
        (c) => c.spouse ? `You caught up with ${c.name} and ${c.spouse.name}.` : `${c.name} is seeing someone new. You promised not to be weird about it.`
    ];
    AK.touch = (s, id, how) => {
        const c = kid(s, id), T = D.TOUCH[how];
        if (!c || !T) return false;
        if (c.touchMonth === s.month) return fail('Already caught up', `You already connected with ${c.name} this month.`);
        if (T.cost && s.cash < T.cost) return fail('Not enough cash', `${T.name} costs about ${U.money(T.cost)}.`);
        s.cash -= T.cost;
        c.touchMonth = s.month; c.lastTouch = s.month;
        bump(c, T.close);
        G.adjust(s, 'happiness', T.happy);
        if (T.social) G.adjust(s, 'socialLife', T.social);
        G.adjust(s, 'familyHappiness', Math.ceil(T.close / 4));
        G.note(`${T.icon} ${T.name} with ${c.name}`, `${U.pick(NEWS)(c)} (+${T.happy} happiness · ${{ "Very close": "you are very close", "Close": "you are close", "Keep in touch": "you keep in touch", "Drifting apart": "still drifting a bit", "Estranged": "still distant" }[AK.label(c.close)]})`, 'good');
        return true;
    };
    AK.sendMoney = (s, id, amount) => {
        const c = kid(s, id);
        amount = Math.round(amount);
        if (!c || !(amount > 0)) return false;
        if (s.cash < amount) return fail('Not enough cash', `You have ${U.money(s.cash)}.`);
        s.cash -= amount;
        const rel = amount / Math.max(1000, c.adult.income);
        bump(c, Math.min(12, 2 + rel * 6));
        c.lastTouch = s.month;
        if (c.adult.tier === 0 && amount >= c.adult.income * 3 && U.chance(0.4)) { c.adult.tier = 1; c.adult.income = Math.round(c.adult.income * 1.6); G.noteAs(c, `💸 You helped ${c.name}`, `${U.money(amount)} gave ${c.name} room to breathe. {They} used it to get back on {their} feet: a steadier job at ${U.money(c.adult.income)}/mo.`, 'good'); }
        else G.noteAs(c, `💸 You helped ${c.name}`, `You sent ${c.name} ${U.money(amount)}. ${c.adult.tier >= 2 ? '"You didn\'t have to do that." {They} were touched.' : 'It made a real difference this month.'}`, 'good');
        return true;
    };

    // ---- Are you struggling? -----------------------------------------------------------------------
    AK.needs = (s) => {
        const b = R.budget(s), out = [];
        const costs = -b.lines.filter(l => l.amount < 0).reduce((a, l) => a + l.amount, 0);
        const debt = R.debt(s), liquid = s.cash + s.savings;
        if (debt > 0 && debt > liquid * 0.5) out.push({ id: 'debt', icon: '💳', label: 'Pay down your debt', amount: debt });
        if (s.cash < 0 || liquid < costs * 2) out.push({ id: 'broke', icon: '🆘', label: 'Money to get through the next few months', amount: Math.max(costs * 3, -s.cash + costs) });
        const med = -b.lines.filter(l => l.key === 'medical').reduce((a, l) => a + l.amount, 0) + (s.partner && s.partner.sick ? 300 : 0);
        if (med > 0) out.push({ id: 'medical', icon: '💊', label: 'Help with medical bills', monthly: med });
        if (s.lifestyle === 'budget' || liquid < costs * 6) out.push({ id: 'home', icon: '🏡', label: 'Help with rent and upkeep, so you can live better', monthly: Math.round(D.COSTS.rent * 0.6) });
        return out;
    };
    // How much this kid can spare, depending on what they earn and how close you are.
    AK.capacity = (c) => Math.round(c.adult.income * 8 * (0.4 + AK.close(c) / 160));
    AK.canHelp = (s, c) => c.adult && c.adult.income >= 5000 && AK.close(c) >= 35;
    const supportOf = (s, c) => (c.support && c.support.until > s.month ? c.support : null);

    AK.help = (s, c, need, asked) => {
        const cap = AK.capacity(c);
        if (need.id === 'debt') {
            let left = Math.min(cap, need.amount), paid = 0;
            for (const l of [...s.loans].sort((a, b) => b.rate - a.rate)) { const p = Math.min(l.amount, left); l.amount -= p; left -= p; paid += p; if (left <= 0) break; }
            s.loans = s.loans.filter(l => l.amount > 0);
            G.note(`💞 ${c.name} paid down your debt`, `${asked ? 'You asked, and' : 'You didn\'t even ask:'} ${c.name} paid ${U.money(paid)} of your loans, the most expensive first. "You'd do the same for me. You did, actually, for 18 years."`, 'good');
        } else if (need.id === 'broke') {
            const amt = Math.min(cap, Math.round(need.amount));
            s.cash += amt;
            G.noteAs(c, `💞 ${c.name} sent money`, `${asked ? 'You asked, and' : '{They} heard things were tight:'} ${c.name} sent ${U.money(amt)} to get you through.`, 'good');
        } else {
            const monthly = Math.min(Math.round(cap / 12), need.monthly), months = need.id === 'medical' ? 12 : 24;
            c.support = { amount: monthly, until: s.month + months, why: need.id === 'medical' ? 'medical bills' : 'rent & upkeep' };
            G.note(`💞 ${c.name} is helping every month`, `${c.name} will send ${U.money(monthly)}/mo for the next ${months} months for your ${c.support.why}.${need.id === 'home' && s.lifestyle === 'budget' ? ' Enough to step up from the Budget lifestyle, if you want.' : ''}`, 'good');
        }
        c.helpMonth = s.month;
        bump(c, 3);
        G.adjust(s, 'happiness', 4);
        G.unlock(s, 'kids-help');
        return true;
    };
    D.ACHIEVEMENTS.push({ id: 'kids-help', icon: '💞', title: 'They Remembered', desc: 'A grown child helped you out when you needed it.' });

    // Ask a grown child for help. Closer and better-off kids say yes more.
    AK.ask = (s, id, needId) => {
        const c = kid(s, id), need = AK.needs(s).find(n => n.id === needId);
        if (!c || !need) return false;
        if (c.helpMonth !== undefined && s.month - c.helpMonth < 6) return fail('Too soon', `${c.name} helped you ${s.month - c.helpMonth} months ago. Give it some time.`);
        if (need.monthly && supportOf(s, c)) return fail('Already helping', `${c.name} is already sending ${U.money(c.support.amount)}/mo.`);
        const odds = U.clamp((AK.close(c) - 20) / 60 + (c.adult.income >= 10000 ? 0.15 : 0) - (c.adult.income < 5000 ? 0.5 : 0), 0.05, 0.95);
        c.helpMonth = s.month;
        if (!U.chance(odds)) {
            bump(c, -3);
            G.noteAs(c, `${c.name} couldn't`, c.adult.income < 5000 ? `${c.name} wants to help but is barely covering {their} own bills right now.` : AK.close(c) < 40 ? `It was an awkward call. You haven't talked much lately, and ${c.name} said no.` : `${c.name} is stretched thin right now, but promised to help when {they} can.`, 'info');
            return false;
        }
        return AK.help(s, c, need, true);
    };

    // ---- Monthly ------------------------------------------------------------------------------------
    const tickAdult = K.tickAdult;
    K.tickAdult = (s, c) => {
        tickAdult(s, c);
        if (!c.adult) return;
        AK.close(c);
        if (c.lastTouch === undefined) c.lastTouch = s.month;
        if (s.month - c.lastTouch > 3) bump(c, -1);                    // drifting apart without contact
        if (c.close >= 70 && U.chance(0.05)) { c.lastTouch = s.month; G.adjust(s, 'happiness', 3); G.note(`📞 ${c.name} called you`, `Just to talk. No reason. (+3 happiness)`, 'good'); }
        // Stepping in on their own when you're struggling (at most once a year per kid).
        if (AK.canHelp(s, c) && (c.helpMonth === undefined || s.month - c.helpMonth >= 12) && U.chance(0.2)) {
            const urgent = AK.needs(s).filter(n => ['debt', 'broke', 'medical'].includes(n.id) && !(n.monthly && supportOf(s, c)));
            if (urgent.length) AK.help(s, c, urgent[0], false);
        }
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        for (const c of s.children || []) {
            const sup = c.adult && supportOf(s, c);
            if (sup) { b.lines.push({ key: 'kidhelp-' + c.id, label: `💞 Help from ${c.name} (${sup.why})`, amount: sup.amount }); b.toCash += sup.amount; b.net += sup.amount; }
        }
        return b;
    };

    // ---- UI -----------------------------------------------------------------------------------------
    AK.box = (s, c) => {
        if (!c.adult || c.age < 18) return '';
        const H = BG.views.helpers, n = AK.close(c), done = c.touchMonth === s.month, sup = supportOf(s, c);
        const touch = Object.entries(D.TOUCH).map(([k, T]) => H.btn('kid-touch', `${T.icon} ${T.name}${T.cost ? ` (${U.short(T.cost)})` : ''}`, { arg: `${c.id}|${k}`, small: true, kind: 'ghost', disabled: done || s.cash < T.cost, title: done ? 'Already caught up this month' : '' })).join('');
        const needs = AK.needs(s);
        return `<div class="adult-kid">
            <label>💞 ${AK.label(n)} <b>${n}</b></label>${H.meter(n, { tone: 'pink' })}
            ${sup ? `<small>💞 Sending you ${U.money(sup.amount)}/mo for ${esc(sup.why)} (${sup.until - s.month} more months)</small>` : ''}
            <div class="row wrap">${touch}${H.btn('kid-send', '💸 Send money', { arg: c.id, small: true, kind: 'ghost' })}${needs.length ? H.btn('kid-ask', '🙏 Ask for help', { arg: c.id, small: true, kind: 'ghost' }) : ''}</div>
            ${done ? '<small class="muted">You caught up this month.</small>' : s.month - (c.lastTouch ?? s.month) > 3 ? `<small class="muted">It's been ${s.month - c.lastTouch} months since you talked. You're drifting apart.</small>` : ''}
        </div>`;
    };
    const esc = (x) => BG.views.helpers.esc(x);
})(window.BG = window.BG || {});
