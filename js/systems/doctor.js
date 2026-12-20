/* Going to the doctor when you're sick. Being sick costs happiness, pay and energy (fewer moves) and clears up
   on its own in about two months. A doctor's visit fixes it today. The price depends on your healthcare plan:
   basic insurance has a copay, better plans less, concierge and up are free. Kids' parents take them (and pay).
   The $1,500 household checkup (Life tab) still treats everyone at home and gives 6 months of immunity. */
(function (BG) {
    const U = BG.util, G = BG.game, V = BG.views, D = BG.data;
    const DOC = BG.doctor = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const kid = (s) => s.stage && s.stage !== 'adult';
    const parentsTake = (s) => kid(s) && s.family && s.family.parents && s.family.parents.some(p => p.alive);
    DOC.COPAY = { basic: 200, premium: 40, concierge: 0, elite: 0, longevity: 0 };
    DOC.cost = (s) => parentsTake(s) ? 0 : DOC.COPAY[s.healthcare || 'basic'] ?? 200;
    DOC.others = (s) => (s.partner && s.partner.sick ? 1 : 0) + (s.children || []).filter(c => c.sick).length;

    DOC.visit = (s) => {
        if (s.health !== 'Sick') return fail('You feel fine', 'Nothing a doctor needs to look at right now. A household checkup (Life tab) protects you ahead of time.');
        const c = DOC.cost(s);
        if (s.cash < c) return fail('Not enough cash', `The visit costs ${U.money(c)} with your plan. You have ${U.money(s.cash)}. Rest it off: it usually passes in about two months.`);
        s.cash -= c;
        s.health = 'Healthy'; s.sickMonths = 0;
        s.immunityMonths = Math.max(s.immunityMonths || 0, 1);
        G.adjust(s, 'happiness', 5);
        const plan = D.HEALTHCARE && D.HEALTHCARE[s.healthcare || 'basic'];
        const how = parentsTake(s) ? 'Your parent took you in. The doctor checked your ears, wrote a note for school and sent you home with medicine.'
            : c === 0 ? `Your ${plan ? plan.name.toLowerCase() : 'doctor'} saw you the same day, at no charge.`
            : `${U.money(c)} copay. ${U.pick(['Twenty minutes in the waiting room, five with the doctor, and a prescription.', 'The doctor listened to your chest, nodded, and wrote a prescription.', 'An urgent-care visit and some antibiotics.'])}`;
        G.note('🩺 Saw a doctor', `${how} You're feeling better already. (+5 happiness)${DOC.others(s) ? ' Others at home are still sick: a household checkup treats everyone.' : ''}`, 'good');
        return true;
    };
    if (BG.actions && BG.actions.add) BG.actions.add('see-doctor', () => DOC.visit(BG.state.current));

    const btn = (s) => {
        const c = DOC.cost(s);
        return V.helpers.btn('see-doctor', `🩺 See a doctor${parentsTake(s) ? '' : ` (${c ? U.money(c) : 'free'})`}`, { kind: 'primary', disabled: s.cash < c });
    };
    // A banner at the top of Home while you're sick.
    DOC.card = (s) => {
        if (s.dead || s.health !== 'Sick') return '';
        const hh = !kid(s) && DOC.others(s) ? V.helpers.btn('doctor', '🩺 Household checkup ($1,500)') : '';
        return V.helpers.card('🤒 You\'re sick', `<p>${kid(s) ? 'You feel awful. Staying home means less time for friends and fun this month.' : 'You feel awful: happiness drops faster, your pay gets docked, and you have less energy for everything else.'} It usually clears up on its own in about two months, or you can see a doctor now.</p>
            <div class="row wrap">${btn(s)}${hh}</div>`);
    };
    const home = V.home;
    V.home = (s) => { const h = home(s), c = DOC.card(s); return c ? c + h : h; };
    if (V.healthCard) {
        const hc = V.healthCard;
        V.healthCard = (s) => { const h = hc(s); return s.health === 'Sick' ? h.replace(/(<h4 class="sub">Healthcare<\/h4>)/, `<div class="row wrap">${btn(s)}</div>$1`) : h; };
    }
})(window.BG);
