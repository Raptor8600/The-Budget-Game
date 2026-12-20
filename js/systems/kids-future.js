/* Kids' futures: skills that grow with their clubs, personality and home life; a "set up for success"
   score; and launching into adulthood at 18 with a career that reflects how they were raised. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const K = BG.kids;

    D.SKILLS = { smarts: '🧠 Smarts', athletic: '💪 Athletic', creative: '🎨 Creative', social: '🗣️ Social', drive: '🔥 Drive', business: '💼 Business' };

    // More clubs, including pricier ones that give a real head start.
    Object.assign(D.CLUBS, {
        entrepreneurs: { icon: '💼', name: 'Young Entrepreneurs', fee: 40, minAge: 11, kind: 'biz' },
        mathletes: { icon: '➗', name: 'Mathletes', fee: 20, minAge: 9, kind: 'brainy' },
        equestrian: { icon: '🏇', name: 'Equestrian riding', fee: 700, minAge: 7, kind: 'sport', elite: true },
        prep: { icon: '🎓', name: 'Elite summer prep academy', fee: 1200, minAge: 13, kind: 'brainy', elite: true },
        volunteer: { icon: '🤲', name: 'Youth volunteering', fee: 0, minAge: 10, kind: 'social' }
    });
    for (const k of ['Studious', 'Curious', 'Rambunctious']) D.CLUB_AFFINITY[k] = [...new Set([...D.CLUB_AFFINITY[k], 'biz'])];
    D.CLUB_AFFINITY.Kind.push('social');

    // Monthly skill gains from each club (reluctant kids get half: they're there, but not really).
    D.CLUB_SKILLS = {
        soccer: { athletic: 1, social: 0.5, drive: 0.3 }, basketball: { athletic: 1, social: 0.4, drive: 0.4 }, swim: { athletic: 1.2, drive: 0.5 },
        martial: { athletic: 0.8, drive: 0.8 }, dance: { athletic: 0.6, creative: 0.8 }, theater: { creative: 0.8, social: 0.8 },
        art: { creative: 1.2 }, piano: { creative: 0.8, smarts: 0.4, drive: 0.5 }, band: { creative: 0.8, social: 0.5 },
        chess: { smarts: 1, drive: 0.3 }, robotics: { smarts: 1, business: 0.3, creative: 0.3 }, coding: { smarts: 1, business: 0.3 },
        debate: { social: 1, smarts: 0.6, drive: 0.4 }, scouts: { drive: 0.8, social: 0.5, athletic: 0.3 }, gsa: { social: 1 },
        entrepreneurs: { business: 1.3, drive: 0.6, social: 0.3 }, mathletes: { smarts: 1.2 },
        equestrian: { athletic: 0.9, drive: 0.6, social: 0.4 },
        prep: { smarts: 1.6, drive: 0.8, business: 0.3 }, volunteer: { social: 1, drive: 0.4 }
    };
    const PERSONALITY_SKILLS = {
        Active: { athletic: 0.3 }, Studious: { smarts: 0.3 }, Rambunctious: { drive: 0.2, athletic: 0.2 }, Chill: { social: 0.2 },
        Kind: { social: 0.3 }, Creative: { creative: 0.3 }, Quiet: { creative: 0.15, smarts: 0.15 }, Curious: { smarts: 0.2, business: 0.1 }
    };

    K.initSkills = (c) => {
        if (c.skills) return;
        c.skills = {};
        for (const k of Object.keys(D.SKILLS)) c.skills[k] = Math.round(U.clamp(8 + Math.random() * 15 + Math.min(c.age, 18) * 1.5, 0, 60));
    };
    K.topSkills = (c) => Object.entries(c.skills || {}).sort((a, b) => b[1] - a[1]);
    K.interest = (c) => (c.adult && c.adult.interest) || (K.topSkills(c)[0] || ['social'])[0];

    // How well set up for life a kid is (0-100): their own skills, plus everything your money and network give them.
    K.successParts = (s, c) => {
        const top = K.topSkills(c), sk = c.skills || {};
        const own = ((top[0] ? top[0][1] : 0) + (top[1] ? top[1][1] : 0)) / 2 * 0.45 + (sk.drive || 0) * 0.15;
        const home = (c.happiness || 0) * 0.1 - (c.rejected ? 10 : 0);
        const nw = Math.max(10000, R.netWorth(s));
        const pledged = s.pledge ? D.PLEDGES[s.pledge].pct : 0;
        const money = U.clamp((Math.log10(nw) - 4) * 4, 0, 16) * (1 - pledged * 0.4); // less to fall back on
        const network = Math.min(10, s.memberships.length * 2 + (s.prestige >= 50 ? 3 : 0));
        const legacy = BG.legacy && BG.legacy.familyBusiness(s) ? 5 : 0;
        const fund = Math.min(10, (c.fund || 0) / 10000 * 2.5); // college fund: up to +10 at $40k
        return { own, home, money, network, legacy, fund, total: Math.round(U.clamp(own + home + money + network + legacy + fund, 0, 100)) };
    };
    K.success = (s, c) => K.successParts(s, c).total;
    K.stars = (score) => '🌟'.repeat(Math.max(1, Math.round(score / 20))) + '☆'.repeat(5 - Math.max(1, Math.round(score / 20)));

    // ---- Growing up --------------------------------------------------------------------------
    K.growSkills = (s, c) => {
        K.initSkills(c);
        const add = (k, n) => { c.skills[k] = U.clamp(c.skills[k] + n, 0, 100); };
        const mood = 0.5 + (c.happiness || 50) / 160; // happy kids learn more
        for (const id of c.clubs || []) {
            const g = D.CLUB_SKILLS[id] || {};
            for (const [k, n] of Object.entries(g)) add(k, n * mood * (c.reluctant && c.reluctant[id] ? 0.5 : 1));
        }
        for (const [k, n] of Object.entries(PERSONALITY_SKILLS[c.personality] || {})) add(k, n);
        if (c.dx && c.dx.autism && c.dx.autism) add('smarts', 0.1);
        if (c.dx && c.dx.adhd) add('creative', 0.1);
        const nanny = s.staff && s.staff.nanny;
        if (nanny && c.withPlayer) add('smarts', 0.1 + nanny.level * 0.08);
        const tutor = s.staff && s.staff.tutor;
        if (tutor && c.withPlayer && c.age >= 5) { add('smarts', D.STAFF.tutor.smarts[tutor.level]); add('drive', 0.2); }
        if (c.spoiled > 0) { add('drive', -0.3); c.spoiled = Math.max(0, c.spoiled - 0.1); }
        if (BG.legacy && BG.legacy.familyBusiness(s) && c.age >= 10) add('business', 0.2); // dinner-table business talk
        // Everyone grows a little just by growing up.
        for (const k of Object.keys(D.SKILLS)) add(k, 0.08);
    };

    // ---- Launching into adulthood --------------------------------------------------------------
    const CAREERS = {
        smarts: [['Lab tech', 'Software engineer', 'Doctor'], ['Research scientist', 'Engineer', 'Surgeon']],
        athletic: [['Gym trainer', 'Physical therapist', 'Coach'], ['Pro athlete', 'Sports agent', 'Olympic coach']],
        creative: [['Barista who paints', 'Graphic designer', 'Architect'], ['Art director', 'Film director', 'Famous artist']],
        social: [['Retail manager', 'Teacher', 'Lawyer'], ['Diplomat', 'Partner at a law firm', 'Politician']],
        drive: [['Shift lead', 'Operations manager', 'Consultant'], ['VP of operations', 'Management consultant', 'COO']],
        business: [['Sales rep', 'Financial analyst', 'Investment banker'], ['Startup founder', 'Private equity partner', 'CEO']]
    };
    K.launch = (s, c) => {
        if (c.adult) return;
        K.initSkills(c);
        const score = K.success(s, c), interest = K.interest(c);
        const tier = score < 35 ? 0 : score < 55 ? 1 : score < 75 ? 2 : 3;
        const pool = CAREERS[interest] || CAREERS.social;
        const career = tier === 3 ? U.pick(pool[1]) : pool[0][Math.min(2, tier)];
        const income = Math.round([2200, 4200, 8000, 16000][tier] * U.rand(0.85, 1.2) / 50) * 50;
        const college = tier === 0 ? 'skipped college' : tier === 1 ? 'went to community college' : tier === 2 ? 'went to a state university' : U.pick(['got into an Ivy', 'got a full scholarship to a top university', 'went to an elite university']);
        c.adult = { career, income, tier, interest, college, role: null, score };
        const label = ['still finding {their} footing', 'building a steady life', 'thriving', 'a rising star'][tier];
        G.noteAs(c, `🎓 ${c.name} is launching`, `${c.name} ${college} and is ${label} as a ${career.toLowerCase()} (${U.money(income)}/mo). {They} were ${score}% set up for success: ${K.stars(score)}`, tier >= 2 ? 'good' : 'info');
        if (tier === 3) G.unlock(s, 'star-kid');
    };

    // Adults: careers grow, and sometimes they call.
    K.tickAdult = (s, c) => {
        const a = c.adult;
        if (!a) return;
        if (!a.role) a.income = Math.round(a.income * (1 + 0.002 + a.tier * 0.001));
        if (a.tier >= 2 && U.chance(0.01)) { const gift = Math.round(a.income * 0.5); s.cash += gift; G.adjust(s, 'happiness', 5); G.note(`🎁 From ${c.name}`, `${c.name} sent you ${U.money(gift)} "for everything." (+5 happiness)`, 'good'); }
        if (a.tier === 0 && U.chance(0.02)) {
            if (s.cash > 2000) { s.cash -= 800; G.noteAs(c, `📞 ${c.name} called`, `${c.name} came up short on rent. You sent ${U.money(800)}. {They} promised to pay you back.`, 'info'); if (U.chance(0.2)) { a.tier = 1; a.income = Math.max(a.income, 3800); G.noteAs(c, `💪 ${c.name} found {their} feet`, `With a little help, ${c.name} landed a steadier job.`, 'good'); } }
            else { G.adjust(s, 'familyHappiness', -4); G.note(`📞 ${c.name} called`, `${c.name} needed help with rent and you couldn't give it. (-4 family)`, 'bad'); }
        }
    };

    // ---- Gifts -------------------------------------------------------------------------------------
    D.KID_GIFTS = {
        toy: { icon: '🧸', name: 'A fun surprise', cost: 50, happy: 6, minAge: 0 },
        tech: { icon: '🎮', name: 'Game console or new phone', cost: 600, happy: 14, minAge: 6 },
        trip: { icon: '🏕️', name: 'A camp or trip they\'ve wanted', cost: 1500, happy: 16, minAge: 8, skill: ['drive', 4] },
        car: { icon: '🚗', name: 'Their first car', cost: 15000, happy: 30, minAge: 16, skill: ['drive', 2] },
        fund: { icon: '🎓', name: 'Money into their college fund', cost: 10000, happy: 3, minAge: 0, fund: true }
    };
    const JEALOUS = { Kind: 0.15, Chill: 0.2, Quiet: 0.3, Studious: 0.35, Curious: 0.4, Creative: 0.45, Active: 0.5, Rambunctious: 0.6 };
    K.gift = (s, kidId, giftId, everyone) => {
        const g = D.KID_GIFTS[giftId];
        const kids = s.children.filter(c => c.age < 18 && c.age >= g.minAge && (everyone || c.id === kidId));
        if (!g || !kids.length) return false;
        const cost = g.cost * kids.length;
        if (s.cash < cost) return fail('Not enough cash', `That costs ${U.money(cost)}.`);
        s.cash -= cost;
        const lines = [];
        for (const c of kids) {
            K.initSkills(c);
            c.happiness = U.clamp(c.happiness + g.happy, 0, 100);
            if (g.skill) c.skills[g.skill[0]] = U.clamp(c.skills[g.skill[0]] + g.skill[1], 0, 100);
            if (g.fund) c.fund = (c.fund || 0) + g.cost;
            else c.spoiled = (c.spoiled || 0) + (g.cost >= 600 ? 1 : 0.3); // too many big gifts and they stop trying
            c.lastGift = s.month;
        }
        let text = everyone ? `Everyone got ${g.name.toLowerCase()}. No fights, just happy kids. (+${g.happy} happiness each)` : `${kids[0].name} got ${g.name.toLowerCase()}. (+${g.happy} kid happiness)`;
        if (everyone && kids.length > 1) G.adjust(s, 'familyHappiness', 5);
        if (g.fund) text += ` ${kids.map(c => c.name).join(' & ')}'s college fund: ${kids.map(c => U.money(c.fund)).join(', ')}. It helps them launch.`;
        if (!everyone && !g.fund) {
            const sibs = R.childrenHome(s).filter(c => c.age < 18 && c.id !== kidId && c.age >= 4 && !(c.lastGift >= s.month - 2));
            for (const c of sibs) if (U.chance((JEALOUS[c.personality] || 0.4) * Math.min(2, g.cost / 300 + 0.3))) {
                c.happiness = U.clamp(c.happiness - Math.round(g.happy * 0.7), 0, 100);
                lines.push(`${c.name} is jealous: "Why does ${kids[0].name} get everything?" (-${Math.round(g.happy * 0.7)} happiness)`);
            }
        }
        const spoiled = kids.find(c => c.spoiled >= 4);
        if (spoiled) lines.push(`${spoiled.name} is getting a little spoiled. Their drive is slipping.`);
        G.note(`${g.icon} A gift`, [text, ...lines].join(' '), lines.length ? 'info' : 'good');
        return true;
    };

    // ---- Allowance (you as the parent). Ages 6-17. Kids don't mind never getting one,
    // but they notice when it goes up or down.
    D.ALLOWANCE_AGES = [6, 17];
    K.setAllowance = (s, kidId, amount) => {
        const c = s.children.find(k => k.id === kidId);
        if (!c || c.age < 6 || c.age > 17) return false;
        amount = Math.max(0, Math.round(amount || 0));
        const old = c.allowance || 0;
        if (amount === old) return false;
        c.allowance = amount;
        K.initSkills(c);
        if (old === 0) { c.happiness = U.clamp(c.happiness + 8, 0, 100); G.noteAs(c, '🪙 An allowance!', `${c.name} gets ${U.money(amount)}/mo now. {They} already have plans for it.`, 'good'); }
        else if (amount === 0) { c.happiness = U.clamp(c.happiness - 12, 0, 100); G.noteAs(c, '🪙 Allowance cancelled', `${c.name} is NOT happy about losing {their} ${U.money(old)}/mo. (-12 happiness)`, 'bad'); }
        else if (amount > old) { const n = Math.min(12, Math.round((amount - old) / Math.max(5, old) * 8) + 2); c.happiness = U.clamp(c.happiness + n, 0, 100); G.note('🪙 A raise!', `${c.name}'s allowance went from ${U.money(old)} to ${U.money(amount)}. (+${n} happiness)`, 'good'); }
        else { const n = Math.min(15, Math.round((old - amount) / Math.max(5, old) * 12) + 3); c.happiness = U.clamp(c.happiness - n, 0, 100); G.note('🪙 Allowance cut', `${c.name}'s allowance dropped from ${U.money(old)} to ${U.money(amount)}. "That's so unfair!" (-${n} happiness)`, 'bad'); }
        return true;
    };

    // ---- Misbehavior & grounding -----------------------------------------------------------------
    const TROUBLE = {
        young: ['drew on the living room wall in permanent marker', 'bit another kid at daycare', 'flushed your keys down the toilet', 'threw a tantrum in the grocery store'],
        kid: ['lied about finishing {their} homework', 'broke a neighbor\'s window with a ball', 'got sent to the principal\'s office', 'snuck candy money from your wallet'],
        teen: ['snuck out after curfew', 'got caught vaping behind the school', 'crashed the car into the mailbox', 'skipped school three days in a row', 'threw a party while you were away']
    };
    const RISK = { Rambunctious: 0.05, Active: 0.03, Curious: 0.03, Creative: 0.02, Chill: 0.02, Quiet: 0.01, Studious: 0.01, Kind: 0.01 };
    K.misbehave = (s, c) => {
        const pool = c.age < 6 ? TROUBLE.young : c.age < 13 ? TROUBLE.kid : TROUBLE.teen;
        G.prompt(s, 'kid-misbehave', { kidId: c.id, what: U.pick(pool) }, `kid-mis-${c.id}`);
    };
    K.discipline = (s, kidId, how) => {
        const c = s.children.find(k => k.id === kidId);
        if (!c) return;
        K.initSkills(c);
        const teen = c.age >= 13;
        if (how === 'ground') {
            c.grounded = 2; c.happiness = U.clamp(c.happiness - 6, 0, 100); c.skills.drive = U.clamp(c.skills.drive + 2, 0, 100);
            c.trouble = Math.max(0, (c.trouble || 0) - 2);
            if (teen && U.chance(0.25)) { c.trouble = (c.trouble || 0) + 1; G.adjust(s, 'familyHappiness', -5); G.note('🚪 Slammed door', `${c.name} is grounded for two weeks and furious about it. Teens push back. (-6 kid happiness, -5 family)`, 'bad'); }
            else G.noteAs(c, '🔒 Grounded', `${c.name} is grounded: no phone, no friends, two weeks. {They'll} think twice. (-6 kid happiness, +drive)`, 'info');
        } else if (how === 'talk') {
            c.skills.social = U.clamp(c.skills.social + 2, 0, 100);
            if (U.chance(teen ? 0.55 : 0.7)) { c.trouble = Math.max(0, (c.trouble || 0) - 2); c.happiness = U.clamp(c.happiness + 3, 0, 100); G.noteAs(c, '💬 A real talk', `You sat down with ${c.name} and listened. {They} apologized, and meant it. (+3 kid happiness)`, 'good'); }
            else { c.trouble = (c.trouble || 0) + 1; G.noteAs(c, '💬 In one ear...', `You talked it through with ${c.name}. {They} nodded a lot. You're not sure it landed.`, 'info'); }
        } else {
            c.trouble = (c.trouble || 0) + 2; c.skills.drive = U.clamp(c.skills.drive - 2, 0, 100);
            G.note('🤷 Let it slide', `You let it go. ${c.name} noticed there were no consequences. (-drive)`, 'info');
        }
    };

    // Hook into birthdays and the monthly kid tick.
    const birthday = K.birthday;
    K.birthday = (s, c) => { birthday(s, c); if (c.age === 18) K.launch(s, c); };
    const tick = K.tick;
    K.tick = (s) => {
        tick(s);
        for (const c of s.children) {
            if (c.age < 18) {
                K.growSkills(s, c);
                if (c.allowance && c.withPlayer) { c.money = (c.money || 0) + c.allowance; if (c.skills) c.skills.business = U.clamp(c.skills.business + 0.05, 0, 100); } // learning to manage money
                if (c.grounded > 0) c.grounded--;
                else if (c.withPlayer && c.age >= 3 && U.chance(((RISK[c.personality] || 0.02) + (c.trouble || 0) * 0.01 + (c.happiness < 40 ? 0.02 : 0) + (c.spoiled >= 4 ? 0.02 : 0)) * (s.staff && s.staff.nanny ? 0.7 : 1))) K.misbehave(s, c);
            } else { if (c.allowance) c.allowance = 0; if (!c.adult) K.launch(s, c); K.tickAdult(s, c); }
        }
    };
    const make = K.make;
    K.make = (s, o) => { const c = make(s, o); K.initSkills(c); return c; };

    BG.state.fixups.push((s) => { for (const c of s.children) { K.initSkills(c); if (c.age >= 18 && !c.adult) K.launch(s, c); } });
})(window.BG = window.BG || {});
