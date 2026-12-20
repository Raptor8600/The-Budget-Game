/* Aro/Ace: no romantic or sexual desire. You can still find "your person": a best friend and housemate you
   build a life with. It runs on the same path as dating (meet → get close → best friends → move in → life partners),
   keeping shared finances, a shared home, co-parenting and household help, with every romantic moment
   swapped for a platonic one. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, DT = BG.dating, L = BG.life, PS = BG.persona;
    const AR = BG.aro = {};
    if (!D.SEXUALITIES.includes('Aro/Ace')) D.SEXUALITIES.push('Aro/Ace');

    AR.is = (s) => !!(s && s.identity && s.identity.sexuality === 'Aro/Ace');
    // Is this relationship platonic? Aro/Ace players' relationships always are; a partner can also stay platonic after you come out differently.
    AR.platonic = (s) => AR.is(s) || !!(s && s.partner && s.partner.platonic);

    // ---- Words -------------------------------------------------------------------------------------------
    AR.words = {
        status: { seeing: 'Getting to know each other', dating: 'Best friends 🤝', engaged: 'Getting ready to move in 📦', married: 'Life partners 🏡 (housemates)' },
        app: '🤝 Open the friendship app', ask: 'Hang out', meter: 'Friendship', single: "You're single, and that's a whole life on its own.",
        hint: "Looking for a best friend to build a life with: a housemate, a platonic partner, your person. No romance, no pressure.",
        plan: '🗓️ Plan hangout #', steady: '🤝 Ask to be best friends', propose: '🏡 Ask to move in together',
        elope: '📦 Just move in ($500)', lavish: '🎉 Commitment & housewarming party ($5,000)',
        night: '🎲 Game night ($0-$250)', time: '🕰️ Day together ($100)', small: '🎁 Small gift ($50)', big: '🎁 Big gift ($500)',
        breakup: '👋 Part ways', divorce: '📦 Move out & split the household', together: 'Together', milestones: 'Milestones'
    };
    AR.w = (s, key, romantic) => AR.platonic(s) ? AR.words[key] : romantic;

    // Rewrite romantic notes that dating code produces while a platonic relationship is involved.
    const SWAPS = [
        [/First date 💕/g, 'First hangout 🤝'], [/Bad first date 😬/g, 'Awkward first hangout 😬'], [/You're seeing each other now!/g, "You're becoming close friends!"],
        [/I didn't feel a spark/g, "I don't think we click"], [/Date #/g, 'Hangout #'], [/💞|💕|💑|💘|💍|💒|🍷/g, '🤝'],
        [/It's official 🤝/g, 'Best friends 🤝'], [/asked you to go steady and you said yes! You're a couple now\./g, "asked to be your best friend for real. You said yes!"],
        [/You asked (.+?) to go steady and (they|she|he) said yes! You're a couple now\./g, (m, n, w) => `You asked ${n} to be your best friend for real. ${w[0].toUpperCase() + w.slice(1)} said yes!`],
        [/go steady/g, 'be best friends'], [/ask me to be yours/g, 'ask me to be your best friend'], [/got together/g, 'became best friends'],
        [/(They|She|He) said yes! 🤝/g, "Let's move in! 🏡"], [/You and (.+?) are engaged\. Time to plan the wedding\. \(-\$2,000 ring\)/g, "You and $1 are moving in together. Time to find a place."],
        [/(They|She|He) said no 💔/g, 'Not ready to move in'], [/looked at the ring for a long time\. "I'm not ready\." You returned the ring\./g, 'thought about it for a long time. "I\'m not ready to share a lease yet."'],
        [/got engaged/g, 'moved in with their best friend'], [/proposal/g, 'move-in talk'], [/propose/g, 'ask to move in'],
        [/Tired of waiting 💔/g, 'Tired of waiting'], [/It's over 💔/g, 'Parting ways'], [/You broke up with/g, 'You parted ways with'], [/ left 💔/g, ' moved on'],
        [/ended things\./g, 'decided to move on.'], [/Divorce finalized ⚖️/g, 'Moved out 📦'], [/Asset division/g, 'Splitting the household'],
        [/Three dates a month/g, 'Three hangouts a month'], [/dates this month/g, 'hangouts this month'], [/No dates this month/g, 'No hangouts this month'],
        [/is a lot for date/g, 'is a lot for hangout'], [/the date/g, 'the hangout'], [/\bdate\b/g, 'hangout'], [/\bdates\b/g, 'hangouts'], [/Engaged! 🤝/g, 'Moving in! 🏡'], [/proposed and you said yes!/g, 'asked to move in together and you said yes!'], [/Heartbreak/g, 'Hurt'],
        [/chemistry/g, 'friendship'], [/relationship/g, 'friendship'], [/Relationship collapsed/g, 'Friendship fell apart'],
        [/Your half of the hangout/g, 'Your half of the plans'], [/the wedding/g, 'the move-in'], [/wedding/g, 'move-in party'],
        [/scared (.+?) off\./g, 'made $1 feel rushed.'], [/realize you want different things/g, 'realize you want different things']
    ];
    AR.rewrite = (t) => SWAPS.reduce((x, [a, b]) => x.replace(a, b), String(t || ''));
    let depth = 0, active = false;
    const note = G.note;
    G.note = (title, text, tone) => active && depth ? note(AR.rewrite(title), AR.rewrite(text), tone) : note(title, text, tone);
    const scoped = (obj, name, pick = (a) => a[0]) => {
        const f = obj[name]; if (!f) return;
        obj[name] = function (...a) {
            const s = pick(a) || BG.state.current, outer = depth === 0;
            if (outer) active = AR.platonic(s);
            depth++;
            try { return f.apply(this, a); } finally { depth--; if (depth === 0) active = false; }
        };
    };
    // Romance achievements don't fit a platonic path; Chosen Family does.
    const ROMANTIC_ACH = ['first-love', 'going-steady', 'bold-move', 'heartbreaker'];
    const unlock = G.unlock;
    G.unlock = (s, id) => active && depth && ROMANTIC_ACH.includes(id) ? false : unlock(s, id);
    ['askOut', 'planDate', 'makeSteady', 'askSteady', 'tick', 'like'].forEach(n => scoped(DT, n));
    ['gift', 'endRelationship', 'breakUp'].forEach(n => scoped(L, n));

    // ---- Who you meet ------------------------------------------------------------------------------------------
    const mp = R.matchPronouns;
    R.matchPronouns = (s) => AR.is(s) ? D.PRONOUNS : mp(s);
    const LOOKING = ['a best friend to share a home with', 'a platonic life partner', 'a housemate who feels like family', 'someone to grow old with, no romance required', 'their person (platonic)'];
    const profile = DT.profile;
    DT.profile = (s) => { const p = profile(s); if (AR.is(s)) { p.platonic = true; p.lookingFor = U.pick(LOOKING); } return p; };

    // ---- Milestones ---------------------------------------------------------------------------------------------
    const propose = DT.propose;
    DT.propose = (s) => {
        const p = s.partner;
        if (!AR.platonic(s) || !p || p.status !== 'dating') return propose(s);
        if (p.score < 50) { G.note('Not yet', `You and ${p.name} should be closer first. Get your friendship over 50%.`, 'bad'); return false; }
        const chance = U.clamp((p.score - 45) / 45 + (p.stageMonths >= 6 ? 0.1 : -0.25), 0.03, 0.97);
        if (U.chance(chance)) {
            p.status = 'engaged'; p.stageMonths = 0; p.readyMonths = 0;
            G.adjust(s, 'happiness', 15);
            G.note("Let's move in! 🏡", `${p.name} said yes. You're going to share a home and build a life together as best friends.`, 'good');
            return true;
        }
        G.adjustPartner(s, -8); G.adjust(s, 'happiness', -8);
        G.note('Not ready yet', `${p.name}: "I love what we have. I'm just not ready to share a lease." (-8 friendship, -8 happiness)`, 'bad');
        return true;
    };
    L.propose = (s) => DT.propose(s);
    const wedding = L.wedding;
    L.wedding = (s, style) => {
        const p = s.partner;
        if (!AR.platonic(s) || !p || p.status !== 'engaged') return wedding(s, style);
        const party = style === 'lavish';
        if (s.cash < (party ? 5000 : 500)) { G.note('Not enough cash', party ? 'The party costs $5,000.' : 'Moving costs $500.', 'bad'); return false; }
        s.cash -= party ? 5000 : 500;
        p.status = 'married'; p.platonic = true; p.stageMonths = 0; p.finances = 'merged';
        s.happiness = 100;
        if (party) s.weddingGlow = 6;
        G.unlock(s, 'chosen-family');
        G.note('Home together 🏡', party
            ? `You threw a commitment and housewarming party with ${p.name}. Everyone you love was there. You're life partners now: shared home, shared finances, no romance required. Happiness maxed, and the glow means no happiness decay for 6 months.`
            : `You and ${p.name} moved in together. Shared home, shared bills, best friends for life. Happiness maxed.`, 'good');
        return true;
    };

    // ---- Time together --------------------------------------------------------------------------------------------
    const NIGHTS = {
        partnerPays: ['${name} insisted on covering takeout and a new board game. You stayed up way too late playing it.', '${name} treated you to a movie marathon. Three films, two pizzas, zero regrets.'],
        cheap: ['Game night at home. ${name} flipped the board when they lost. You will never let them forget it.', 'You and ${name} made a blanket fort and watched a documentary about octopuses.', 'Cheap tacos and a long walk. You talked about everything.'],
        standard: ['Trivia night at the bar. You and ${name} came in second and are already planning revenge.', 'Bowling with ${name}. They got a strike and did a victory lap of the whole alley.', 'Escape room! You got out with 40 seconds left.'],
        expensive: ['Concert tickets for the band you both love. You screamed every lyric together.', 'A full day at the theme park. ${name} rode the big coaster three times.', 'A cooking class together. You made pasta from scratch and it was actually good.']
    };
    const DAYS = ['You and ${name} spent Saturday repotting every plant in the house.', 'Long walk with ${name} and a coffee that turned into a three-hour talk.', '${name} helped you finally assemble that bookshelf. Only one spare screw.',
        'You binged a whole season of a show with ${name}. No regrets.', 'You and ${name} went thrift shopping and found matching ugly sweaters.', '${name} taught you how to make their grandma\'s soup.',
        'You went to the farmers market with ${name} and came home with way too many peaches.', 'Road trip to nowhere with ${name}. Great playlist, terrible gas station snacks.'];
    const HOME = {
        joy: ['You and ${name} hosted a dinner for friends. Your home felt full in the best way.', '${name} left a note on the fridge: "proud of you." It made your whole week.', 'Lazy Sunday with ${name}: pancakes, crosswords, and the cat on both your laps.'],
        conflict: ['You and ${name} argued about whose turn it was to do the dishes. It got heated.', '${name} ate the leftovers you were saving. Words were exchanged.', 'You clashed with ${name} about the thermostat. Again.'],
        resolution: ['You and ${name} made a chore chart. It is laminated. Peace has returned.', 'You and ${name} talked through a rough patch over tea. You feel closer.']
    };
    AR.HOME = HOME;
    const fill = (t, s) => U.pf(s.partner, t.replace(/\$\{name\}/g, s.partner.name));
    const exp = (s) => { if (s.monthly.experiences >= 3) { G.note('Give it a rest', `You've already done 3 things with ${s.partner.name} this month.`, 'info'); return false; } s.monthly.experiences++; return true; };
    const dateNight = L.dateNight;
    L.dateNight = (s) => {
        if (!AR.platonic(s) || !s.partner || s.partner.status === 'seeing') return dateNight(s);
        const r = Math.random(), merged = s.partner.finances === 'merged';
        let cat, cost, happy, score;
        if (!merged && r < 0.25) [cat, cost, happy, score] = ['partnerPays', 0, 12, 5];
        else if (r < (merged ? 0.2 : 0.5)) [cat, cost, happy, score] = ['cheap', 20, 5, 3];
        else if (r < (merged ? 0.6 : 0.8)) [cat, cost, happy, score] = ['standard', 100, 9, 5];
        else[cat, cost, happy, score] = ['expensive', 250, 20, 10];
        if (s.cash < cost) { G.note('Plans canceled', 'You need $250 on hand for tonight.', 'bad'); return false; }
        if (!exp(s)) return false;
        s.cash -= cost;
        G.adjust(s, 'happiness', happy); G.adjustPartner(s, score);
        G.note('Game night 🎲', `${fill(U.pick(NIGHTS[cat]), s)} (+${happy} happiness, +${score} friendship)`, 'good');
        return true;
    };
    const spendTime = L.spendTime;
    L.spendTime = (s) => {
        const p = s.partner;
        if (!AR.platonic(s) || !p || p.status === 'seeing') return spendTime(s);
        if (s.cash < 100) { G.note('Not enough cash', 'A day together costs $100.', 'bad'); return false; }
        if (!exp(s)) return false;
        s.cash -= 100;
        if (p.finances === 'separate' && p.score > 85 && p.status !== 'dating' && U.chance(0.25)) {
            p.finances = 'merged'; s.savings += 2000; G.adjustPartner(s, 10);
            G.noteAs(p, 'Sharing the bills 🏡', `${p.name} suggests a joint household account and adds $2,000 to your savings. Living together, {they'll} chip in every month.`, 'good');
            return true;
        }
        if (p.status === 'married') {
            const rr = Math.random(), cat = rr < 0.15 ? 'conflict' : rr < 0.3 ? 'resolution' : 'joy';
            const happy = cat === 'joy' ? U.randInt(8, 13) : cat === 'conflict' ? -U.randInt(8, 12) : U.randInt(2, 5);
            const score = cat === 'joy' ? U.randInt(5, 10) : cat === 'conflict' ? -U.randInt(4, 8) : U.randInt(8, 12);
            G.adjust(s, 'happiness', happy); G.adjustPartner(s, score); G.adjust(s, 'familyHappiness', 5);
            G.note(`Home with ${p.name}`, `${fill(U.pick(HOME[cat]), s)} (${happy > 0 ? '+' : ''}${happy} happiness, ${score > 0 ? '+' : ''}${score} friendship)`, cat === 'conflict' ? 'bad' : 'good');
        } else {
            G.adjust(s, 'happiness', 5); G.adjustPartner(s, 10);
            G.note(`Time with ${p.name} 🕰️`, `${fill(U.pick(DAYS), s)} (+5 happiness, +10 friendship)`, 'good');
        }
        return true;
    };
    const gift = L.gift;
    L.gift = (s, size) => {
        if (!AR.platonic(s) || !s.partner) return gift(s, size);
        const big = size === 'large';
        if (s.cash < (big ? 500 : 50)) { G.note('Not enough cash', 'That gift costs more than you have.', 'bad'); return false; }
        s.cash -= big ? 500 : 50; G.adjustPartner(s, big ? 15 : 5);
        G.noteAs(s.partner, 'Gift given 🎁', `You gave ${s.partner.name} ${big ? 'the thing {they}\'ve wanted for years' : 'a small, thoughtful gift'}. (+${big ? 15 : 5} friendship)`, 'good');
        return true;
    };
    // Babies: platonic partners co-parent, via a donor, surrogate or adoption.
    const haveBaby = BG.heritage.haveBaby;
    BG.heritage.haveBaby = (s, name, sex, method, donorId) => {
        if (method === 'together' && AR.platonic(s)) { G.note('Pick another way', 'You and your partner are platonic: use a donor, a surrogate, or adopt. You can co-parent either way.', 'info'); return false; }
        return haveBaby(s, name, sex, method, donorId);
    };

    // ---- Coming out as Aro/Ace (or out of it) --------------------------------------------------------------------------
    const change = L.changeSexuality;
    L.changeSexuality = (s, sexuality) => {
        const wasAro = AR.is(s), r = change(s, sexuality);
        if (!r) return r;
        const p = s.partner;
        if (AR.is(s)) {
            s.monthsSinceSexualityChange = 0;
            AR.fixTraits(s);
            if (p && !p.platonic) {
                if (p.status !== 'seeing' && (p.score >= 55 || p.status === 'married') && U.chance(0.6)) {
                    p.platonic = true; G.adjustPartner(s, -10);
                    G.noteAs(p, `${p.name} is staying 🤝`, `You told ${p.name} you don't feel romantic or sexual attraction. After a long talk, {they} said: "You're my person either way." Your relationship is platonic now. (-10 for the adjustment)`, 'good');
                } else {
                    G.noteAs(p, `${p.name} needed something different`, `You told ${p.name} the truth. {They} need romance in a partner, and you don't want to pretend. You parted kindly.`, 'info');
                    L.endRelationship(s, true);
                }
            }
        } else if (wasAro && p && p.platonic) G.note(`You and ${p.name}`, `Your platonic partnership with ${p.name} stays exactly what it is.`, 'info');
        return r;
    };

    // ---- No romantic desire: no romantic pressure in your persona or likes ---------------------------------------
    AR.fixTraits = (s) => {
        if (!AR.is(s) || !(s.persona || []).includes('romantic')) return;
        const ids = Object.keys(D.PERSONA).filter(id => id !== 'romantic' && !s.persona.includes(id) && !s.persona.some(x => x !== 'romantic' && PS.clashes(x, id)));
        s.persona = s.persona.map(x => x === 'romantic' ? U.pick(ids) : x);
    };
    AR.fixPrefs = (s) => {
        if (!AR.is(s) || !s.prefs || !s.prefs.ids.includes('romance')) return;
        s.prefs.ids = s.prefs.ids.filter(x => x !== 'romance');
        const add = Object.entries(D.PREFS).filter(([id, p]) => id !== 'romance' && p.b.includes(s.prefs.bucket) && !s.prefs.ids.includes(id)).map(([id]) => id);
        if (add.length) s.prefs.ids.push(U.pick(add));
    };
    const prefsFor = PS.prefsFor;
    PS.prefsFor = (b) => { const list = prefsFor(b); return AR.is(BG.state.current) ? list.filter(([id]) => id !== 'romance') : list; };
    const pt = PS.tick;
    PS.tick = (s) => { AR.fixPrefs(s); return pt(s); };

    // Kids can be Aro/Ace too, and their partners are platonic.
    if (D.KID_RATES && D.KID_RATES.sexuality) D.KID_RATES.sexuality = D.KID_RATES.sexuality.map(([k, w]) => [k === 'Ace' ? 'Aro/Ace' : k, w]);
    const kb = BG.kids.birthday;
    BG.kids.birthday = (s, c) => { const had = !!c.spouse; kb(s, c); if (!had && c.spouse && c.sexuality === 'Aro/Ace') c.spouse.platonic = true; };

    BG.state.fixups.push((s) => {
        if (s.identity && s.identity.sexuality === 'Ace') s.identity.sexuality = 'Aro/Ace';
        for (const c of s.children || []) { if (c.sexuality === 'Ace') c.sexuality = 'Aro/Ace'; if (c.hidden && c.hidden.sexuality === 'Ace') c.hidden.sexuality = 'Aro/Ace'; if (c.spouse && c.sexuality === 'Aro/Ace') c.spouse.platonic = true; }
        if (AR.is(s) && s.partner) s.partner.platonic = true;
        AR.fixTraits(s); AR.fixPrefs(s);
    });
    // Pop-up asks from a platonic partner.
    const T = BG.promptTypes || {};
    const ASKS = {
        'npc-date': (s, p, r) => { const m = s.matches.find(x => x.id === p.matchId); return { ...r, eyebrow: 'Friendship app', title: `${U.esc(m.name)} wants to hang out! 🤝`, body: AR.rewrite(r.body).replace('Want to get', 'Want to grab') }; },
        'npc-steady': (s, p, r) => ({ ...r, eyebrow: `Hangout #${s.partner.dates}`, title: `${U.esc(s.partner.name)} wants to be best friends 🤝`, body: `<p>"Honestly? You're my favorite person. Best friends, officially?"</p>` }),
        'npc-propose': (s, p, r) => ({ ...r, eyebrow: 'A big moment', title: `${U.esc(s.partner.name)} wants to move in together 🏡`, body: `<p>"What if we got a place together? Split the rent, cook dinner, build a life. No romance, just us."</p>` })
    };
    for (const [type, f] of Object.entries(ASKS)) {
        const h = T[type]; if (!h) continue;
        const show = h.show; h.show = (s, p) => { const r = show(s, p); return r && AR.platonic(s) ? f(s, p, r) : r; };
        scoped(h, 'resolve'); scoped(h, 'expire');
    }
    const label = BG.promptLabel;
    if (label) BG.promptLabel = (s, p) => {
        const t = label(s, p);
        if (!AR.platonic(s)) return t;
        const who = s.partner ? s.partner.name : 'Someone';
        return { 'npc-date': '🤝 A match wants to hang out', 'npc-steady': `🤝 ${who} wants to be best friends`, 'npc-propose': `🏡 ${who} wants to move in together` }[p.type] || t;
    };
    D.ACHIEVEMENTS.push({ id: 'chosen-family', icon: '🏡', title: 'Chosen Family', desc: 'Build a home with a platonic life partner.' });
})(window.BG = window.BG || {});
