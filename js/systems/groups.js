/* Groups & clubs: everyday groups for friends and fun, upscale ones tied to elite memberships,
   and two fictional groups (a hate group and a high-control group) that are miserable to be in. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const GR = BG.groups = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const isQueer = (s) => s.identity.sexuality !== 'Straight' || !['Male', 'Female'].includes(s.identity.gender);
    const nd = (s) => s.neuro.adhd || s.neuro.autism;

    // ---- Everyday & upscale groups ---------------------------------------------------------
    GR.available = (s, id) => { const g = D.GROUPS[id]; return g && (!g.needs || s.memberships.includes(g.needs)); };
    GR.join = (s, id) => {
        const g = D.GROUPS[id];
        if (!g || s.groups.includes(id)) return false;
        if (!GR.available(s, id)) return fail('Members only', `The ${g.name} is only for members of ${D.ELITE_CLUBS[g.needs].name}.`);
        if (s.groups.length >= GR.max(s)) return fail('Calendar full', `You can keep up with ${GR.max(s)} groups at a time. Leave one first.`);
        s.groups.push(id);
        G.adjust(s, 'socialLife', 10);
        if (id === 'dnd') G.unlock(s, 'nat-20');
        if (s.groups.length >= 3) G.unlock(s, 'social-butterfly');
        G.note(`${g.icon} Joined: ${g.name}`, `${g.desc} ${g.fee ? `${U.money(g.fee)}/mo.` : 'Free.'} (+10 social)`, 'good');
        return true;
    };
    GR.leave = (s, id) => {
        if (!s.groups.includes(id)) return false;
        s.groups = s.groups.filter(x => x !== id);
        G.note(`${D.GROUPS[id].icon} Left ${D.GROUPS[id].name}`, 'Your Tuesdays (or Fridays, or Saturdays) are free again.', 'info');
        return true;
    };
    GR.fees = (s) => s.groups.reduce((a, id) => a + (D.GROUPS[id] ? D.GROUPS[id].fee : 0), 0)
        + (s.hateGroup ? D.HATE_GROUP.fee : 0);
    GR.tithe = (s) => s.cult ? Math.max(50, Math.round(Math.max(0, s.income + (s.venture ? s.venture.salary : 0)) * D.CULT.tithe)) : 0;

    // ---- The Heritage League (fictional hate group) ----------------------------------------
    const heritage = (s) => (D.ETHNICITIES[s.identity.ethnicity] || D.ETHNICITIES.none);
    GR.joinHate = (s) => {
        if (s.hateGroup) return false;
        s.hateGroup = { months: 0 };
        const e = s.identity.ethnicity;
        const welcome = e === 'none' ? "The first thing they asked was what you \"really\" are. You didn't answer. They didn't like that."
            : e === 'mixed' ? 'They let you in, then spent the whole night asking which side of your family "counts."'
            : `They put you in the ${heritage(s).label} chapter and told you your people are better than everyone else. It sounded like a compliment and felt like poison.`;
        G.adjust(s, 'happiness', -10);
        G.note(`${D.HATE_GROUP.icon} You joined ${D.HATE_GROUP.name}`, `${welcome} (-10 happiness)`, 'bad');
        return true;
    };
    GR.leaveHate = (s) => {
        if (!s.hateGroup) return false;
        s.hateGroup = null;
        s.groupFallout = { kind: 'hate', months: 2 };
        G.adjust(s, 'happiness', 12);
        G.unlock(s, 'walked-away');
        G.note('🚪 You walked away', `You left ${D.HATE_GROUP.name}. Some old "friends" won't take it well, but you can breathe again. (+12 happiness)`, 'good');
        return true;
    };
    function tickHate(s) {
        const h = s.hateGroup;
        h.months++;
        const e = s.identity.ethnicity, p = s.partner;
        let hit = 5;
        // How they treat you depends on your background. It's bad every way.
        const lines = e === 'none' ? [
            'They demanded a DNA test to "settle" your background. You refused. Now you\'re watched at every meeting.',
            'Someone called you a "plant" in the group chat. Nobody defended you.',
            'They keep you at the edge of every room, useful but never trusted.'
        ] : e === 'mixed' ? [
            'The leader called you "half a member" as a joke. Everyone laughed. You didn\'t.',
            'They asked you to choose a side of your own family. You can\'t un-hear it.',
            'You\'re on permanent probation for being "diluted." Your dues are the same, though.'
        ] : [
            `Another meeting of blaming every other group for everything. Calling the ${heritage(s).label} chapter "superior" doesn't make anyone in it happier.`,
            'They want you to recruit your cousins. You think about what your grandmother would say.',
            `The chapter is ranking members by how "authentically ${heritage(s).label}" they are. You keep coming up short.`,
            'The hate is exhausting. Everyone in the room seems angry all the time, and now so are you.'
        ];
        if (e === 'none' || e === 'mixed') hit += 2;
        G.adjust(s, 'happiness', -hit);
        G.adjust(s, 'socialLife', -4);
        if (R.childrenHome(s).length) G.adjust(s, 'familyHappiness', -5);
        if (p && p.status !== 'seeing') {
            if (p.ethnicity && p.ethnicity !== e) {
                G.adjustPartner(s, -12);
                if (U.chance(0.35)) G.noteAs(p, `💔 ${p.name}`, `The League told you to leave ${p.name} because of {their} background. ${p.name} found out you're still a member. (-12 relationship)`, 'bad');
            } else G.adjustPartner(s, -6);
        }
        if (U.chance(0.5)) G.note(`${D.HATE_GROUP.icon} ${D.HATE_GROUP.name}`, `${U.pick(lines)} (-${hit} happiness)`, 'bad');
        // People find out.
        if (U.chance(0.1)) {
            const fired = s.income > 0 && !s.venture && s.unemployedMonths === 0 && U.chance(0.5);
            G.adjust(s, 'prestige', -15);
            G.adjust(s, 'socialLife', -20);
            const lostClubs = s.memberships.length;
            s.memberships = [];
            s.groups = s.groups.filter(id => !D.GROUPS[id].needs);
            if (fired) { s.previousIncome = s.income; s.income = 0; s.unemployedMonths = 1; s.jobOffers = []; s.job = { title: 'Job hunting', mode: 'onsite', happinessMod: 0 }; }
            G.note('📸 You were outed', `A photo of you at a League meeting went around.${fired ? ' Your employer let you go the same day.' : ''}${lostClubs ? ' Your clubs revoked your memberships.' : ''} Friends stopped answering. (-15 prestige, -20 social)`, 'bad');
        }
    }

    // ---- The Luminous Path (fictional high-control group) -----------------------------------
    GR.joinCult = (s) => {
        if (s.cult) return false;
        s.cult = { level: 0, months: 0, spent: 0, glow: 0 };
        s.cultHistory = (s.cultHistory || 0) + 1;
        G.adjust(s, 'happiness', 6);
        G.note(`${D.CULT.icon} You joined ${D.CULT.name}`, 'A free "personality assessment" at a booth downtown said you were blocked. Everyone was so warm. You signed up. They\'ll take 10% of your income as a tithe. (+6 happiness, for now)', 'info');
        return true;
    };
    GR.course = (s) => {
        const c = s.cult;
        if (!c) return false;
        if (c.level >= D.CULT.levels.length - 1) return fail('Fully Ascended', 'There is nothing left to buy. They\'ve started hinting at a secret level above this one, though.');
        const cost = D.CULT.course(c.level);
        if (s.cash < cost) return fail('Not enough cash', `The ${D.CULT.levels[c.level + 1]} course costs ${U.money(cost)}. They suggested a loan.`);
        s.cash -= cost; c.spent += cost; c.level++; c.glow = 2;
        G.adjust(s, 'happiness', 8);
        if (c.level === D.CULT.levels.length - 1) G.unlock(s, 'ascended');
        G.note(`${D.CULT.icon} You are now ${D.CULT.levels[c.level]}`, `${U.money(cost)} for a weekend of chanting and a certificate. You feel amazing. It won't last. (+8 happiness)`, 'info');
        return true;
    };
    GR.leaveCult = (s) => {
        const c = s.cult;
        if (!c) return false;
        s.cult = null;
        s.groupFallout = { kind: 'cult', months: 3 };
        G.adjust(s, 'happiness', 10);
        G.unlock(s, 'deprogrammed');
        G.note('🚪 You got out', `You left ${D.CULT.name} after spending ${U.money(c.spent)} on courses plus the tithes. They won't make it easy, but you're free. (+10 happiness)`, 'good');
        return true;
    };
    function tickCult(s) {
        const c = s.cult, p = s.partner;
        c.months++;
        const tithe = GR.tithe(s);
        c.spent += tithe;
        const hit = c.glow > 0 ? 1 : 4 + c.level;
        c.glow = Math.max(0, c.glow - 1);
        G.adjust(s, 'happiness', -hit);
        G.adjust(s, 'socialLife', -5);
        if (R.childrenHome(s).length) G.adjust(s, 'familyHappiness', -4);
        if (p && p.status !== 'seeing') G.adjustPartner(s, -5);
        const lines = [
            `They say you're unhappy because you haven't taken the ${D.CULT.levels[Math.min(c.level + 1, D.CULT.levels.length - 1)]} course yet.`,
            'A senior member suggested your old friends are "holding you back." They want you to stop seeing them.',
            `You're expected to bring in two new recruits this quarter.${p ? ` ${p.name} refused to come to the open house.` : ''}`,
            'An "ethics review" made you confess private things in front of a group. They wrote it all down.',
            'Mandatory weekend retreat. Your phone was held at the door.'
        ];
        if (U.chance(0.55)) G.note(`${D.CULT.icon} ${D.CULT.name}`, `${U.pick(lines)} (-${hit} happiness)`, 'bad');
        if (p && p.status !== 'seeing' && c.months % 6 === 0) G.note(`💔 ${p.name} is worried`, `"I don't recognize you anymore." ${p.name} has asked you to leave the Path.`, 'bad');
    }

    // ---- Monthly ---------------------------------------------------------------------------
    // ---- Unique group perks --------------------------------------------------------------------
    GR.has = (s, id) => s.groups.includes(id);
    const lovedOneQueer = (s) => (s.partner && s.partner.status !== 'seeing' && s.partner.gender && !['Male', 'Female'].includes(s.partner.gender))
        || s.children.some(c => (c.sexuality && !/straight/i.test(c.sexuality)) || (c.out && c.out.gender));
    GR.isQueer = isQueer;
    // Your own temperament, rolled the first time it matters: do you enjoy fixing things by hand?
    const crafty = (s) => { if (s.crafty === undefined) s.crafty = U.chance(0.6); return s.crafty; };

    // Everyday situations that groups change the outcome of. One may happen a month.
    const SITUATIONS = [
        { p: 0.05, run: (s) => {
            if (GR.has(s, 'knitting')) {
                if (crafty(s)) { G.adjust(s, 'happiness', 2); return ['🧵 Torn shirt? No problem', 'You ripped your favorite shirt, then mended it yourself on the couch. It looks better than before. (+2 happiness)', 'good']; }
                G.adjust(s, 'happiness', -1); return ['🧵 Torn shirt', 'You ripped your shirt. You know how to fix it, which is the annoying part: you spent your evening mending it. At least it was free. (-1 happiness)', 'info'];
            }
            s.cash -= 40; G.adjust(s, 'happiness', -3); return ['👕 Torn shirt', 'Your favorite shirt ripped on a door handle. Tailor or replacement: $40. (-3 happiness)', 'bad'];
        } },
        { p: 0.03, run: (s) => {
            if (GR.has(s, 'potluck')) { G.adjust(s, 'happiness', 1); return ['🔑 Locked out', 'You locked yourself out, but your neighbor from the potluck had a spare key. Free, and you got cookies. (+1 happiness)', 'good']; }
            s.cash -= 150; G.adjust(s, 'happiness', -3); return ['🔑 Locked out', 'You locked yourself out. The locksmith charged $150. (-3 happiness)', 'bad'];
        } },
        { p: 0.05, run: (s) => {
            const shield = GR.has(s, 'dnd') ? 2 : 0;
            G.adjust(s, 'happiness', -6 + shield * 2);
            return ['😮‍💨 Rough week', shield ? 'Work was brutal this week, but Friday\'s D&D session let you be a dragon-slayer for four hours. It helped. (-2 happiness)' : 'A brutal week at work wore you down. (-6 happiness)', shield ? 'info' : 'bad'];
        } },
        { p: 0.03, need: (s) => s.partner && s.partner.status !== 'seeing', run: (s) => {
            if (GR.has(s, 'book')) { G.adjustPartner(s, 2); return ['💬 A disagreement', `You and ${s.partner.name} disagreed about money. Months of book-club debates paid off: you actually listened. (+2 relationship)`, 'good']; }
            G.adjustPartner(s, -4); G.adjust(s, 'happiness', -2); return ['💢 An argument', `You and ${s.partner.name} had a real fight about money. (-4 relationship, -2 happiness)`, 'bad'];
        } },
        { p: 0.03, run: (s) => {
            if (!isQueer(s) && !lovedOneQueer(s)) return null;
            if (GR.has(s, 'center')) { G.adjust(s, 'happiness', -1); return ['🫂 A cruel comment', `Someone made a hateful comment${isQueer(s) ? ' about you' : ' about someone you love'}. That night, people at the center had your back. (-1 happiness)`, 'info']; }
            G.adjust(s, 'happiness', -6); return ['💔 A cruel comment', `Someone made a hateful comment${isQueer(s) ? ' about you' : ' about someone you love'}. It stuck with you. (-6 happiness)`, 'bad'];
        } }
    ];
    function tickPerks(s) {
        // Situations
        const sit = U.pick(SITUATIONS);
        if ((!sit.need || sit.need(s)) && U.chance(sit.p * 3)) { const r = sit.run(s); if (r) G.note(r[0], r[1], r[2]); }
        const has = (id) => GR.has(s, id);
        // Pickleball retirees: free money advice now and then.
        if (has('pickleball') && U.chance(0.05)) { const save = 100 + U.randInt(0, 200); s.cash += save; G.note('🏓 Advice from a retiree', `A 74-year-old on the court told you to call your insurer and ask for a better rate. It worked: ${U.money(save)} back.`, 'good'); }
        // Potluck leftovers
        if (has('potluck')) s.cash += 25;
        // Choir December concert
        if (has('choir') && (s.month % 12) === 11) { G.adjust(s, 'happiness', 8); G.note('🎄 Holiday concert', 'The choir\'s December concert sold out the church. You sang your heart out. (+8 happiness)', 'good'); }
        // Volunteering brings the kids
        if (has('volunteer')) R.childrenHome(s).filter(c => c.age >= 6 && c.age < 18).forEach(c => { c.happiness = U.clamp(c.happiness + 2, 0, 100); });
        // Queer center & queer kids
        if (has('center')) s.children.filter(c => (c.sexuality && !/straight/i.test(c.sexuality)) || (c.out && c.out.gender)).forEach(c => { c.happiness = U.clamp(c.happiness + 3, 0, 100); });
        // Tasting circle: a rare-bottle allocation to resell.
        if (has('tasting') && U.chance(0.05)) { const gain = U.randInt(800, 4000); s.cash += gain; G.note('🍷 A rare allocation', `A collector let you buy six bottles of something impossible to find. You kept one and resold the rest: +${U.money(gain)}.`, 'good'); }
        // Golf: executives notice you.
        if (has('golf') && s.job && U.chance(0.04)) { s.jobMarket = U.clamp(s.jobMarket + 10, 0, 100); G.note('⛳ On the 9th hole', 'A managing director asked for your number "in case something opens up." (+job market)', 'good'); }
        // Founders' salon: deal flow, advisors and whispers.
        if (has('salon')) {
            if (U.chance(0.15)) BG.career.makeDeals(s);
            if (s.venture && U.chance(0.12)) {
                const v = s.venture;
                v.traction = U.clamp(v.traction + 5, 0, 100);
                v.growthBoost = Math.min(0.08, v.growthBoost + 0.02);
                G.note('🕯️ An advisor at dinner', `A founder who sold their last company spent an hour fixing ${v.name}'s pricing on a napkin. (+5 traction, growth boost)`, 'good');
            } else if (U.chance(0.06)) BG.society.tip(s, '🕯️ A whisper at the salon', 0.9);
        }
    }

    GR.tick = (s) => {
        // Drop upscale groups when the membership behind them lapses.
        for (const id of [...s.groups]) if (!GR.available(s, id)) { s.groups = s.groups.filter(x => x !== id); G.note('Group closed to you', `Without your ${D.ELITE_CLUBS[D.GROUPS[id].needs].name} membership, you can't stay in the ${D.GROUPS[id].name}.`, 'info'); }
        for (const id of s.groups) {
            const g = D.GROUPS[id];
            G.adjust(s, 'socialLife', g.social);
            // The queer center: full boost if you're queer or someone you love is; allies still get a real, smaller one.
            const q = g.queer ? (isQueer(s) || lovedOneQueer(s) ? g.queer : -2) : 0;
            G.adjust(s, 'happiness', g.happy + (g.nd && nd(s) ? g.nd : 0) + q);
            if (g.prestige) G.adjust(s, 'prestige', g.prestige);
        }
        if (s.groups.length && U.chance(0.4)) {
            const g = D.GROUPS[U.pick(s.groups)];
            G.note(`${g.icon} ${g.name}`, U.pick(g.events), 'good');
            if (g.jobs && U.chance(0.25)) s.jobMarket = U.clamp(s.jobMarket + 5, 0, 100);
            if (g.biz && U.chance(0.2)) BG.career.makeDeals(s);
        }
        tickPerks(s);
        if (s.hateGroup) tickHate(s);
        if (s.cult) tickCult(s);
        // The groups you left don't let go right away.
        const f = s.groupFallout;
        if (f && f.months > 0) {
            f.months--;
            G.adjust(s, 'happiness', -4);
            G.note(f.kind === 'cult' ? `${D.CULT.icon} They keep calling` : `${D.HATE_GROUP.icon} Fallout`, f.kind === 'cult'
                ? 'Members showed up at your door "out of concern." Your old recruiter keeps texting. (-4 happiness)'
                : 'Former members sent nasty messages calling you a traitor. You blocked them. (-4 happiness)', 'bad');
            if (!f.months) s.groupFallout = null;
        }
    };
})(window.BG = window.BG || {});
