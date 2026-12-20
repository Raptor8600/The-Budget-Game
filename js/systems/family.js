/* Your birth (or adoptive) family: who they are, how much money they have, how much they love you,
   how generous and strict they are, how the town sees them, and the drama: money trouble, divorce,
   giving a child up, kicking a teen out, foster care, adoption, and (rarely) adult adoption. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const F = BG.family = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const gauge = (mean, sd) => Math.round(U.clamp(mean + U.gauss() * sd, 0, 100));
    const pickName = (sex) => U.pick(D.NAMES[sex] || D.NAMES.girl);

    // ---- Making a family -----------------------------------------------------------------
    // o: { bracket, love, generosity, strictness, stability, reputation, last, single, singleRole ('Mom'|'Dad'), sameSex (true | 'ff' | 'mm') } (any may be omitted = random)
    F.make = (s, o = {}) => {
        const bracket = D.FAMILY_BRACKETS[o.bracket] ? o.bracket : U.weighted(Object.fromEntries(Object.entries(D.FAMILY_BRACKETS).map(([k, b]) => [k, b.weight])));
        const B = D.FAMILY_BRACKETS[bracket];
        const single = o.single !== undefined ? o.single : U.chance(bracket === 'poverty' ? 0.4 : bracket === 'working' ? 0.25 : 0.12);
        const sameSex = !single && (o.sameSex !== undefined ? o.sameSex : U.chance(0.07));
        const last = o.last || U.pick(D.NAMES.last);
        const moms = sameSex === 'ff' || (sameSex === true && U.chance(0.5)); // dev can force 'ff' (two moms) or 'mm' (two dads)
        const roles = single ? [o.singleRole || U.pick(['Mom', 'Mom', 'Dad'])] : sameSex ? (moms ? ['Mom', 'Mama'] : ['Dad', 'Papa']) : ['Mom', 'Dad'];
        const jobs = D.PARENT_JOBS[bracket];
        const total = U.randInt(B.income[0], B.income[1]);
        const parents = roles.map((role, i) => ({
            id: U.uid(), role, name: pickName(['Mom', 'Mama'].includes(role) ? 'girl' : 'boy'), job: U.pick(jobs),
            income: Math.round(total * (single ? 1 : i === 0 ? U.rand(0.4, 0.7) : 0) / 50) * 50, bond: 60, alive: true, degree: U.chance(B.degree)
        }));
        if (!single) parents[1].income = Math.round((total - parents[0].income) / 50) * 50;
        const rich = ['wealthy', 'dynasty'].includes(bracket);
        return {
            id: U.uid(), origin: 'birth', bracket, last, parents, home: B.home,
            love: o.love ?? gauge(68, 20), generosity: o.generosity ?? gauge(rich ? 55 : 45, 22), strictness: o.strictness ?? gauge(50, 22),
            stability: single ? 0 : (o.stability ?? gauge(65, 20)),
            reputation: o.reputation ?? (rich ? Math.round(U.clamp(U.gauss() * 45, -90, 90)) : Math.round(U.clamp(U.gauss() * 12, -30, 30))),
            savings: U.randInt(B.savings[0], B.savings[1]), debt: U.randInt(B.debt[0], B.debt[1]),
            hardship: 0, together: !single, custody: null, allowance: 0,
            givesAllowance: U.chance(rich ? 0.8 : bracket === 'poverty' ? 0.25 : 0.55),
            asks: [], fallingOut: false, step: null, history: []
        };
    };
    // Move a family to a new bracket (dev tool, or a big change of fortune): new incomes, savings and home.
    F.setBracket = (s, bracket) => {
        const f = s.family, B = D.FAMILY_BRACKETS[bracket];
        if (!f || !B) return;
        const total = U.randInt(B.income[0], B.income[1]), alive = f.parents.filter(p => p.alive);
        alive.forEach((p, i) => { p.income = Math.round(total / alive.length / 50) * 50; p.job = U.pick(D.PARENT_JOBS[bracket]); });
        Object.assign(f, { bracket, home: B.home, savings: U.randInt(B.savings[0], B.savings[1]), debt: U.randInt(B.debt[0], B.debt[1]), hardship: 0 });
    };
    F.income = (f) => f.parents.filter(p => p.alive).reduce((a, p) => a + p.income, 0);
    F.names = (f) => f.parents.filter(p => p.alive).map(p => `${p.role} (${p.name})`).join(' & ');
    F.bond = (s) => { const f = s.family; if (!f) return 0; const ps = f.parents.filter(p => p.alive); return ps.length ? Math.round(ps.reduce((a, p) => a + p.bond, 0) / ps.length) : 0; };
    F.adjustBond = (s, n, who) => { const f = s.family; if (!f) return; for (const p of f.parents) if (p.alive && (!who || p.id === who)) p.bond = U.clamp(Math.round(p.bond + n), 0, 100); };
    F.label = (g, v) => { const G2 = D.GAUGES[g]; if (g === 'reputation') return v >= 50 ? 'Beloved' : v >= 15 ? 'Well regarded' : v > -15 ? 'Unremarkable' : v > -50 ? 'Gossiped about' : 'Infamous'; return v >= 80 ? `Very ${G2.hi.split(',')[0].toLowerCase()}` : v >= 60 ? G2.hi : v >= 40 ? 'Middling' : v >= 20 ? G2.lo : `Very ${G2.lo.split(',')[0].toLowerCase()}`; };
    // Monthly living costs scale with the bracket; kids cost more in richer homes.
    F.costs = (f) => Math.round(F.income(f) * ({ poverty: 0.98, working: 0.93, middle: 0.85, upper: 0.75, wealthy: 0.55, dynasty: 0.35 }[f.bracket]));

    // ---- Household money: a checking account for bills and the kids, savings & investments for the rest ----
    F.cashTarget = (f) => Math.round(Math.max(300, (F.costs(f) + (f.allowance || 0)) * 2) / 10) * 10;
    F.ensureCash = (f) => { if (f && f.cash === undefined) { f.cash = Math.max(0, Math.min(f.savings, F.cashTarget(f))); f.savings -= f.cash; } };
    // Everyday spending (allowance, treats, fees) comes out of checking first, then savings.
    F.spend = (f, amt) => { if (!f) return; F.ensureCash(f); const c = Math.min(Math.max(0, f.cash), amt); f.cash -= c; f.savings -= amt - c; };

    // ---- Monthly family life ----------------------------------------------------------------
    F.tick = (s) => {
        const f = s.family;
        if (!f) return;
        const childhood = s.stage === 'child';
        // Money
        const net = F.income(f) - F.costs(f) - Math.round(f.debt * 0.01) - (childhood && f.allowance ? f.allowance : 0);
        f.savings += net;
        f.debt = Math.max(0, Math.round(f.debt * 1.006 - Math.max(0, net) * 0.2));
        if (f.savings < 0) { f.debt += -f.savings; f.savings = 0; }
        // The allowance is paid from checking, not savings; checking stays near two months of bills.
        F.ensureCash(f);
        if (childhood && f.allowance) { f.savings += f.allowance; f.cash -= f.allowance; }
        { const tgt = F.cashTarget(f); if (f.cash > tgt * 1.5) { f.savings += f.cash - tgt; f.cash = tgt; } else if (f.cash < tgt * 0.5 && f.savings > 0) { const m = Math.min(f.savings, tgt - f.cash); f.savings -= m; f.cash += m; } }
        const strain = f.debt > F.income(f) * 12 ? 2 : f.debt > F.income(f) * 6 ? 1 : 0;
        if (strain > f.hardship && childhood) G.note('🧾 Money is tight at home', strain === 2 ? `Your family is drowning in debt (${U.money(f.debt)}). Your parents argue about money at night.` : 'Your parents keep saying "we can\'t afford that right now."', 'bad');
        f.hardship = strain;
        if (f.hardship) { f.stability = U.clamp(f.stability - f.hardship * 0.6, 0, 100); if (childhood) G.adjust(s, 'happiness', -f.hardship); }
        // Jobs come and go.
        for (const p of f.parents.filter(p => p.alive)) {
            if (U.chance(0.006 + (s.economy < 35 ? 0.01 : 0))) { const old = p.income; p.income = Math.round(p.income * 0.4); if (childhood) G.noteAs(p, `📦 ${p.role} lost {their} job`, `${p.name} was laid off from {their} job as a ${p.job.toLowerCase()}. Income dropped from ${U.money(old)} to ${U.money(p.income)}/mo until {they} find something.`, 'bad'); p.between = 6; }
            else if (p.between > 0 && --p.between === 0) { p.income = Math.round(p.income / 0.4 * U.rand(0.85, 1.1)); if (childhood) G.note(`💼 ${p.role} found work`, `${p.name} is working again.`, 'good'); }
            else if (U.chance(0.01)) p.income = Math.round(p.income * U.rand(1.04, 1.12));
        }
        // Reputation drifts toward neutral; rich families make headlines.
        if (['wealthy', 'dynasty'].includes(f.bracket) && U.chance(0.02)) {
            const good = U.chance(0.5 + f.generosity / 400);
            f.reputation = U.clamp(f.reputation + (good ? 12 : -15), -100, 100);
            if (childhood) G.note(good ? '🗞️ Your family in the news' : '🗞️ A family scandal', good ? `The ${f.last} family funded a new children's wing. People smile at you at school.` : `A tabloid ran a story about the ${f.last} family's business dealings. Kids at school are whispering.`, good ? 'good' : 'bad');
        } else f.reputation = Math.round(f.reputation * 0.998);
        if (childhood) { F.marriage(s); F.crisis(s); }
        else F.adultTick(s);
    };

    // ---- Divorce ------------------------------------------------------------------------------
    F.marriage = (s) => {
        const f = s.family;
        if (!f.together) return;
        f.stability = U.clamp(f.stability + U.gauss() * 1.2 - (f.stability < 40 ? 0.5 : 0), 0, 100);
        if (f.stability < 30 && U.chance(0.03)) G.note('🔇 Tension at home', 'Your parents barely talk at dinner. Doors close a little too hard.', 'bad');
        if (f.stability < 18 && U.chance(0.06)) {
            f.together = false; f.divorceMonth = s.month; s.kid.history.divorce = true;
            G.adjust(s, 'happiness', -20);
            const [a, b] = f.parents;
            G.prompt(s, 'family-divorce', { a: a.id, b: b.id }, 'family-divorce');
            G.note('💔 Your parents are divorcing', `${a.name} and ${b.name} sat you down. "This isn't your fault." (-20 happiness)`, 'bad');
        }
    };
    // Who you live with. Kids 12+ get a say; younger kids, the court decides.
    F.setCustody = (s, choice) => {
        const f = s.family, [a, b] = f.parents;
        f.custody = choice;
        f.costsSplit = true;
        if (choice === 'shared') { G.note('🏠🏠 Two homes', `You'll split time between ${a.name}'s place and ${b.name}'s. Two bedrooms, two sets of rules, a lot of car rides.`, 'info'); }
        else {
            const with_ = f.parents.find(p => p.id === choice), other = f.parents.find(p => p.id !== choice);
            F.adjustBond(s, 6, with_.id); F.adjustBond(s, -8, other.id);
            G.note(`🏠 Living with ${with_.role}`, `You'll live with ${with_.name}. ${other.name} gets weekends and pays child support. ${other.name} looked hurt.`, 'info');
        }
        // Two households on the same money: everyone is a bit poorer.
        f.parents.forEach(p => { p.income = Math.round(p.income * 0.85); });
        f.stability = 0;
    };

    // ---- Crisis: being given up, kicked out ---------------------------------------------------
    F.crisis = (s) => {
        const f = s.family, k = s.kid, age = U.age(s.month);
        // Severe money trouble + little love: some families give a child up.
        if (f.hardship >= 2 && f.love < 35 && age < 16 && U.chance(0.01 + (35 - f.love) / 2000)) return F.giveUp(s, 'money');
        // A delinquent teen in an unloving home can get kicked out.
        if (age >= 15 && k.trouble >= 70 && f.love < 40 && U.chance(0.04 + (k.trouble - 70) / 300)) return F.kickOut(s);
        // Neglect sometimes leads to the state stepping in.
        if (f.love < 12 && age < 14 && U.chance(0.006)) return F.giveUp(s, 'neglect');
    };
    F.giveUp = (s, why) => {
        const f = s.family, k = s.kid;
        k.history.foster = true;
        if (why === 'money') k.history.abandoned = true;
        s.formerFamilies = [...(s.formerFamilies || []), { last: f.last, parents: f.parents.map(p => p.name), why, month: s.month }];
        s.family = null;
        s.fosterMonths = 0;
        G.adjust(s, 'happiness', -35);
        G.note('🧳 Foster care', why === 'money'
            ? `Your parents couldn't afford to keep you. A social worker helped you pack a garbage bag of clothes. You'll stay with foster families until someone adopts you. (-35 happiness)`
            : 'A social worker visited after a teacher reported you weren\'t being cared for. You\'re going into foster care. (-35 happiness)', 'bad');
        return true;
    };
    F.kickOut = (s) => {
        const f = s.family;
        s.kid.history.kickedOut = true;
        s.formerFamilies = [...(s.formerFamilies || []), { last: f.last, parents: f.parents.map(p => p.name), why: 'kicked out', month: s.month }];
        F.adjustBond(s, -40);
        f.fallingOut = true;
        G.adjust(s, 'happiness', -30);
        G.prompt(s, 'kicked-out', {}, 'kicked-out');
        G.note('🚪 Kicked out', `After one too many nights of trouble, ${f.parents[0].name} put your stuff on the porch. "Don't come back until you've grown up." (-30 happiness)`, 'bad');
        s.homeless = true;
        return true;
    };
    // In foster care: some months pass, then maybe a family adopts you. Older kids wait longer.
    F.fosterTick = (s) => {
        if (s.family || s.stage !== 'child') return;
        s.fosterMonths = (s.fosterMonths || 0) + 1;
        const age = U.age(s.month);
        G.adjust(s, 'happiness', -2);
        const odds = age < 5 ? 0.12 : age < 10 ? 0.05 : age < 14 ? 0.025 : 0.012;
        if (s.fosterMonths >= 2 && U.chance(odds)) F.adopt(s);
        else if (U.chance(0.08)) G.note('🧳 Foster care', U.pick(['You moved to a new foster home. New school, again.', 'Your foster parent is kind, but you know it\'s temporary.', 'A caseworker said a family might be interested in meeting you.']), 'info');
    };
    F.adopt = (s, o = {}) => {
        const f = F.make(s, { love: gauge(78, 12), generosity: gauge(55, 18), ...o });
        f.origin = 'adopted';
        s.family = f;
        s.kid.history.adopted = true;
        s.homeless = false;
        s.player.last = f.last;
        G.adjust(s, 'happiness', 30);
        G.unlock(s, 'found-family');
        G.note('🏡 Adopted!', `The ${f.last} family adopted you: ${F.names(f)}. ${D.FAMILY_BRACKETS[f.bracket].home[0].toUpperCase() + D.FAMILY_BRACKETS[f.bracket].home.slice(1)}, and a bedroom that's really yours. (+30 happiness)`, 'good');
    };

    // ---- As an adult: your relationship with your parents --------------------------------------
    F.adultTick = (s) => {
        const f = s.family;
        if (!f) return;
        // Parents age; bonds fade a little without contact.
        if (U.chance(0.3)) F.adjustBond(s, -1);
        if (F.bond(s) <= 8 && !f.fallingOut) { f.fallingOut = true; G.note('🧊 Estranged', `You and your ${f.origin === 'adopted' ? 'adoptive ' : ''}parents have stopped speaking.`, 'bad'); }
        if (F.bond(s) >= 30) f.fallingOut = false;
        // Generous, loving parents help out now and then.
        if (!f.fallingOut && f.generosity > 60 && f.love > 50 && f.savings > 20000 && U.chance(0.01)) {
            const gift = Math.round(Math.min(f.savings * 0.02, 50000) / 100) * 100;
            F.spend(f, gift); s.cash += gift;
            G.note(`💌 From ${f.parents[0].role}`, `A card arrived with a check for ${U.money(gift)}. "Just because we're proud of you."`, 'good');
        }
        // Rare: estranged from your family, but very social: someone takes you in as family.
        if (f.fallingOut && !s.adultAdopted && s.socialLife >= 80 && U.chance(0.004)) G.prompt(s, 'adult-adoption', { last: U.pick(D.NAMES.last), host: U.pick(D.HOSTS || ['a mentor']) }, 'adult-adoption');
    };
    F.visit = (s) => {
        const f = s.family;
        if (!f) return false;
        if (s.monthly.familyVisit) return fail('Already visited', 'You already saw your family this month.');
        s.monthly.familyVisit = true;
        if (f.fallingOut && U.chance(0.6)) { F.adjustBond(s, 2); G.note('🚪 Awkward', 'You reached out. The reply was short. It\'s a start. (+2 bond)', 'info'); return true; }
        F.adjustBond(s, 6 + f.love / 20); G.adjust(s, 'happiness', 4);
        G.note('🍲 Family dinner', `${F.names(f)} made your favorite. (+bond, +4 happiness)`, 'good');
        return true;
    };
    // Ask your parents for money. They remember how often you ask, unless they're extravagantly generous.
    F.askMoney = (s) => {
        const f = s.family;
        if (!f) return false;
        const recent = f.asks.filter(m => s.month - m < 12).length;
        f.asks.push(s.month);
        const adult = s.stage === 'adult';
        const ceiling = adult ? Math.min(f.savings * 0.05, 25000) : Math.min(f.savings * 0.02 + 20, { poverty: 10, working: 20, middle: 40, upper: 100, wealthy: 500, dynasty: 2000 }[f.bracket]);
        const lavish = f.generosity >= 90;
        let p = f.generosity / 100 * (f.fallingOut ? 0.2 : 1) - (lavish ? 0 : recent * 0.15) - f.hardship * 0.2;
        if (U.chance(U.clamp(p, 0.03, lavish ? 0.98 : 0.9)) && ceiling >= 5) {
            const amt = Math.max(5, Math.round(ceiling * U.rand(0.4, 1) / 5) * 5);
            F.spend(f, amt); s.cash += amt;
            G.note('💵 They said yes', `${f.parents[0].name} handed you ${U.money(amt)}.${recent >= 2 && !lavish ? ' "But this is the last time for a while."' : lavish ? ' "Need more? Just ask, sweetie."' : ''}`, 'good');
        } else {
            if (recent >= 2 && !lavish) F.adjustBond(s, -3);
            G.note('💵 Not this time', f.hardship ? '"We really can\'t right now. Money is tight."' : recent >= 2 && !lavish ? `"You've asked ${recent} times this year. Money doesn't grow on trees." (-3 bond)` : adult ? U.pick(['"We think it\'s time you stood on your own two feet."', '"Have you looked at your own budget lately? Start there."', '"We\'re saving for retirement, honey. You\'ll figure it out."', '"Not this time. We believe in you, though."']) : '"Maybe if you do some chores."', 'info');
        }
        return true;
    };
    F.acceptAdultAdoption = (s, last) => {
        const old = s.family;
        s.formerFamilies = [...(s.formerFamilies || []), { last: old.last, parents: old.parents.map(p => p.name), why: 'estranged', month: s.month }];
        const f = F.make(s, { bracket: U.pick(['middle', 'upper', 'wealthy']), love: gauge(85, 8), generosity: gauge(65, 15), last });
        f.origin = 'adult-adopted';
        f.parents.forEach(p => { p.bond = 70; });
        s.family = f; s.adultAdopted = true;
        G.adjust(s, 'happiness', 25); G.adjust(s, 'socialLife', 10);
        G.unlock(s, 'found-family');
        G.note('🫶 Chosen family, officially', `The ${last} family legally adopted you as an adult. Holidays, birthdays, a family group chat that never stops. (+25 happiness)`, 'good');
    };

    BG.state.fixups.push((s) => { if (!s.stage) s.stage = 'adult'; });
})(window.BG = window.BG || {});
