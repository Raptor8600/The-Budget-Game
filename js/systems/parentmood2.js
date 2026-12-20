/* More parenting, and the nepo-baby years.
   Kids: reactions for nearly every childhood action, nurturing moments for each age (sick days, first days of
   school, learning to ride a bike, heartbreak, report cards, injuries...), all shaped by your standing.
   Adults: parents who love you swoop in: a phone call that lands a job, a family seat at the company, money for
   your startup, an introduction to their rich friends, bailouts when things go wrong, and Sunday-dinner warmth. */
(function (BG) {
    const U = BG.util, G = BG.game, F = BG.family, CH = BG.childhood, KL = BG.kidlife, PM = BG.parentmood, D = BG.data;
    const age = (s) => U.age(s.month, s);
    const alive = (f) => f ? f.parents.filter(p => p.alive) : [];
    const sk = (k, key, n) => { if (k && k.skills) k.skills[key] = U.clamp(k.skills[key] + n, 0, 100); };
    const tr = (k, n) => { if (k) k.trouble = U.clamp(k.trouble + n, 0, 100); };
    const rich = (f) => Math.max(0, Object.keys(D.FAMILY_BRACKETS).indexOf(f.bracket));
    const $ = U.money;

    // ---- More reactions to kid actions (same format as PM.REACT) -----------------------------------------
    Object.assign(PM.REACT, {
        cry: {
            fav: [['🍼 Scooped up', '{p} was there before the second wail, humming the song only you get.', 7, 3], ['🍼 Both of them', 'Both parents raced to you. They argued about who gets to hold you.', 7, 3]],
            good: [['🍼 Comforted', '{p} rocked you until your breathing slowed.', 6, 2]],
            bad: [['🍼 Left to cry', 'You cried a long time. Someone came, eventually, looking tired and annoyed.', -5, -1]]
        },
        cuddle: {
            fav: [['🤗 The best cuddles', '{p} wrapped you in a blanket burrito and called you "my whole heart."', 7, 3]],
            good: [['🤗 Cuddles', '{p} held you on the couch through a whole cartoon.', 5, 2]],
            bad: [['🤗 "Not now"', '{p} was busy. You hugged your pillow instead.', -3, -1]]
        },
        read: {
            fav: [['📖 Every voice', '{p} did all the voices, read it three times, and let you stay up "just ten more minutes."', 6, 3, (s, k) => sk(k, 'smarts', 1.2)]],
            good: [['📖 Story time', '{p} read you a story and you fell asleep before the end.', 5, 2, (s, k) => sk(k, 'smarts', 1)]],
            bad: [['📖 One page', '{p} read one page fast and turned off the light.', -2, 0, (s, k) => sk(k, 'smarts', 0.3)]]
        },
        bath: {
            fav: [['🛁 Bubble kingdom', '{p} made you a bubble beard and a bubble crown. Royal bath.', 5, 2]],
            good: [['🛁 Bath time', 'Splashes, rubber duck, warm towel straight from the dryer.', 4, 2]],
            bad: [['🛁 Quick and done', 'In, scrubbed, out. Soap in your eyes. Nobody noticed.', -2, 0]]
        },
        peekaboo: {
            fav: [['🙈 Peekaboo!', '{p} played until YOU got bored, which was never.', 6, 3]],
            good: [['🙈 Peekaboo!', 'You laughed so hard you got hiccups.', 5, 2]],
            bad: [['🙈 Phone face', '{p} was looking at {their} phone. You peekaboo\'d at nobody.', -2, -1]]
        },
        blocks: {
            fav: [['🧱 The architect', '{p} called your tower "a skyscraper" and kept it standing for a week.', 5, 2, (s, k) => sk(k, 'creative', 1.5)]],
            good: [['🧱 Tower!', '{p} built the base, you built the top.', 4, 2, (s, k) => sk(k, 'creative', 1.5)]],
            bad: [['🧱 "Pick those up"', 'You built it. {p} tripped on it and yelled.', -3, -1, (s, k) => sk(k, 'creative', 0.8)]]
        },
        hide: {
            fav: [['🫣 "Where did my little one go?"', '{p} looked everywhere except the obvious place, on purpose, for ten minutes.', 6, 3]],
            good: [['🫣 Hide-and-seek', '{p} found you. Then you found {them}. Then dinner.', 5, 2]],
            bad: [['🫣 Nobody came', 'You hid for an hour. Nobody was seeking.', -5, -2]]
        },
        homework: {
            fav: [['✏️ Homework, with snacks', '{p} sat with you, made it a game, and said "you\'re so smart" every five minutes.', 3, 3, (s, k) => { k.studied += 2; sk(k, 'smarts', 1.5); }]],
            good: [['✏️ Homework help', '{p} walked you through it without just giving the answer.', 1, 2, (s, k) => { k.studied += 1.8; sk(k, 'smarts', 1.2); }]],
            bad: [['✏️ "Figure it out"', '{p} glanced at it, sighed, and said "it\'s not that hard."', -4, -1, (s, k) => { k.studied += 0.6; }], ['✏️ "{sib} never needed help"', 'You asked for help. You got a lecture about {sib}.', -5, -2, (s, k) => { k.studied += 0.5; }, 'sib']]
        },
        playdate: {
            fav: [['🧃 The best house on the block', '{p} made fancy snacks, built a blanket fort and let you stay up late. Your friend wants to live here.', 7, 2, (s, k) => sk(k, 'social', 1.5)]],
            good: [['🧃 Playdate', 'Juice boxes, a backyard, and a new best friend.', 5, 1, (s, k) => sk(k, 'social', 1.2)]],
            bad: [['🧃 "Not in my house"', '{p} said no. Your friend went to someone else\'s house.', -4, -1]]
        },
        sleepover: {
            fav: [['🌙 Epic sleepover', '{p} rented movies, ordered pizza and pretended not to hear the giggling at 2 a.m.', 8, 2, (s, k) => sk(k, 'social', 1.5)]],
            good: [['🌙 Sleepover', 'Pizza, a scary movie, and a "lights out" that nobody obeyed.', 6, 1, (s, k) => sk(k, 'social', 1.2)]],
            bad: [['🌙 Not allowed', '"You can\'t even keep your room clean." No sleepover.', -5, -1]]
        },
        sibling: {
            fav: [['👫 Playing together', 'You and your sibling played for hours. {p} said "you\'re such a good big kid" (to you, not your sibling).', 5, 2]],
            good: [['👫 Sibling time', '{p} watched you two play and looked happy.', 4, 1]],
            bad: [['👫 Blamed for the fight', 'You two fought. {p} only asked {sib}\'s side.', -5, -2, null, 'sib']]
        },
        makefriend: {
            fav: [['🤝 A new friend', 'You made a friend. {p} invited {their} whole family for dinner within a week.', 5, 2, (s, k) => sk(k, 'social', 1.5)]],
            good: [['🤝 A new friend', '{p} asked about your new friend all through dinner.', 4, 1, (s, k) => sk(k, 'social', 1.2)]],
            bad: [['🤝 A new friend', '{p} didn\'t ask. You told your stuffed animals about it.', 2, 0, (s, k) => sk(k, 'social', 1)]]
        },
        gym: {
            fav: [['🏋️ Gym buddy', '{p} bought you a gym membership, new shoes, and started coming with you.', 5, 2, (s, k) => sk(k, 'athletic', 1.8)]],
            good: [['🏋️ Workout', '{p} drove you and said "proud of you for sticking with it."', 3, 1, (s, k) => sk(k, 'athletic', 1.5)]],
            bad: [['🏋️ Workout', '"Is that where my money goes?" You went anyway.', 1, -1, (s, k) => sk(k, 'athletic', 1.2)]]
        },
        glowup: {
            fav: [['🪞 Glow-up', '{p} took you shopping, then to a salon, then out for lunch. "You look amazing, honey."', 7, 2, (s, k, f) => F.spend(f, 120 * (1 + rich(f)))]],
            good: [['🪞 Glow-up', '{p} said you look great and helped you pick a jacket.', 4, 1]],
            bad: [['🪞 "Who are you trying to impress?"', '{p} rolled {their} eyes at the new look.', -3, -1]]
        },
        readalone: {
            fav: [['📕 A whole bookshelf', 'You finished a book. {p} bought you the whole series and a reading lamp.', 4, 2, (s, k) => sk(k, 'smarts', 1.4)]],
            good: [['📕 Reading', '{p} asked what happens next. You told {them} everything.', 3, 1, (s, k) => sk(k, 'smarts', 1.2)]],
            bad: [['📕 Reading alone', 'Quiet afternoon. Nobody asked about the book.', 1, 0, (s, k) => sk(k, 'smarts', 1)]]
        },
        petplay: {
            fav: [['🐾 Pet time', 'You and the pet napped in the sun. {p} took a photo for the family album.', 5, 1]],
            good: [['🐾 Pet time', 'Fetch, belly rubs, and a very tired pet.', 4, 1]],
            bad: [['🐾 Pet time', 'The pet is the only one happy to see you. That\'s okay. It\'s a lot.', 3, 0]]
        },
        friends: {
            fav: [['🛹 Out with friends', '{p} slipped you money "for snacks" and said "text me, have fun!"', 7, 1, (s) => { s.cash += 20; }]],
            good: [['🛹 Out with friends', '"Home by ten." You were home by 10:04. They let it slide.', 6, 0]],
            bad: [['🛹 Out with friends', 'You left without saying where. Nobody asked.', 5, -1]]
        }
    });

    // Notes about one parent: {they}/{their} become she/he/they for that parent.
    const PNOTE = (p, title, text, tone) => G.note(U.pf(p, title), U.pf(p, text), tone);

    // ---- Nurturing moments, by age --------------------------------------------------------------------
    // [title, text, happiness, bond, extra?, flag?, minAge, maxAge]
    const M = PM.MOMENTS2 = {
        fav: [
            ['🧸 Tucked in', '{p} tucked you in, kissed your forehead twice, and left the door open "just a crack."', 4, 2, null, null, 1, 8],
            ['🦷 The tooth fairy', 'You lost a tooth. The tooth fairy left $20 and a glittery note in {p}\'s handwriting.', 6, 2, (s) => { s.cash += 20; }, null, 5, 9],
            ['🚲 No training wheels', '{p} ran beside the bike holding the seat, then let go. You didn\'t notice until you were flying. {They} cried.', 8, 3, (s, k) => sk(k, 'athletic', 2), null, 4, 8],
            ['🎒 First day', '{p} took 400 photos on your first day of school and cried in the car.', 5, 3, null, null, 5, 6],
            ['🥪 Lunchbox notes', 'Every day this month, a note in your lunchbox: "You are my sunshine." You keep them all.', 5, 3, null, null, 5, 11],
            ['🤒 Sick day', 'You had a fever. {p} stayed home, made soup, and watched every movie you wanted.', 4, 4, null, null, 2, 13],
            ['🎭 Front row', 'You were "Tree #3" in the school play. {p} gave a standing ovation. Alone.', 6, 2, null, null, 5, 12],
            ['📣 Loudest in the stands', '{p} made a sign with your face on it for your game. Embarrassing. Amazing.', 6, 2, null, null, 7, 17],
            ['🛡️ On your side', 'A teacher was unfair to you. {p} was in the principal\'s office the next morning.', 4, 3, null, null, 6, 17],
            ['💔 Heartbreak', 'Your first heartbreak. {p} brought ice cream, a blanket, and said "they never deserved you."', 6, 4, null, null, 12, 17],
            ['🚗 Driving lessons', '{p} taught you to drive. {They} only grabbed the door handle twice.', 5, 3, null, null, 15, 17],
            ['🎂 The birthday', 'A surprise party with all your friends, a cake shaped like your favorite thing, and a present you didn\'t even ask for.', 8, 3, (s, k, f) => F.spend(f, 200 * (1 + rich(f))), null, 3, 17],
            ['🫶 "I\'m proud of you"', '{p} said it out of nowhere, for nothing in particular. You think about it a lot.', 5, 3, null, null, 8, 17],
            ['🎓 The college visit', '{p} took you to tour colleges and bought a sweatshirt from every one.', 4, 2, null, null, 15, 17]
        ],
        good: [
            ['🧸 Tucked in', '{p} checked under the bed for monsters. All clear.', 3, 2, null, null, 1, 8],
            ['🦷 The tooth fairy', 'A tooth under the pillow, $2 in the morning.', 3, 1, (s) => { s.cash += 2; }, null, 5, 9],
            ['🚲 Learning to ride', '{p} spent a Saturday teaching you to ride. Scraped knees, big grin.', 5, 2, (s, k) => sk(k, 'athletic', 1.5), null, 4, 8],
            ['🎒 First day', '{p} walked you to the door and gave you a thumbs-up through the window.', 3, 2, null, null, 5, 6],
            ['🤒 Sick day', '{p} called in, brought you crackers and checked your temperature every hour.', 3, 3, null, null, 2, 13],
            ['🎭 In the audience', '{p} made it to the school play and waved when you looked.', 4, 2, null, null, 5, 12],
            ['📣 At the game', '{p} was in the stands, cheering at the right times.', 4, 1, null, null, 7, 17],
            ['💔 Heartbreak', '{p} found you crying and just sat with you. No speeches.', 4, 3, null, null, 12, 17],
            ['🚗 Driving lessons', 'An empty parking lot, {p}, and a lot of patience.', 3, 2, null, null, 15, 17],
            ['🎂 The birthday', 'Cake, candles, and your favorite dinner.', 5, 2, null, null, 3, 17]
        ],
        bad: [
            ['🧸 Lights out', '"Go to sleep." The door shut all the way.', -2, -1, null, null, 1, 8],
            ['🦷 Forgotten', 'The tooth fairy forgot. {p} said "maybe you were bad."', -4, -1, null, null, 5, 9],
            ['🎒 First day', 'You walked into school alone. {p} had "a thing."', -4, -1, null, null, 5, 6],
            ['🤒 Sick day', 'You were sick. {p} left you with cereal and went to work.', -4, -1, null, null, 2, 13],
            ['🎭 Empty seat', 'You looked for {p} during the school play. The seat was empty.', -6, -2, null, null, 5, 12],
            ['📣 At {sib}\'s game instead', 'Your game and {sib}\'s were the same day. Guess whose {p} went to.', -6, -2, null, 'sib', 7, 17],
            ['💔 Heartbreak', '"You\'ll get over it." {p} changed the channel.', -4, -1, null, null, 12, 17],
            ['🎂 The birthday', 'Your birthday was a store-bought cupcake. {sib}\'s had a bouncy castle.', -6, -2, null, 'sib', 3, 17],
            ['🎂 The birthday', '{p} remembered at dinner. Mostly.', -4, -1, null, null, 3, 17]
        ]
    };
    PM.moment2 = (s) => {
        const t = PM.standing(s); if (!t || !U.chance(0.07)) return;
        const a = age(s), sib = PM.favSib(s);
        const list = M[t].filter(o => a >= o[6] && a <= o[7] && (o[5] !== 'sib' || sib));
        if (!list.length) return;
        const o = U.pick(list), f = s.family, k = s.kid, p = U.pick(alive(f)).role;
        const fill = (x) => U.pf(p, x.replace(/\{p\}/g, p).replace(/\{sib\}/g, sib ? sib.name : 'your sibling'));
        G.adjust(s, 'happiness', o[2]); F.adjustBond(s, o[3]); if (o[4]) o[4](s, k, f);
        G.note(fill(o[0]), `${fill(o[1])} (${PM.LABEL[t]})`, o[2] < 0 ? 'bad' : 'good');
    };

    // ---- Report cards and injuries, through your standing ----------------------------------------------
    const chTick = CH.tick;
    CH.tick = (s, ...r) => {
        const out = chTick(s, ...r);
        try {
            const k = s.kid, t = PM.standing(s);
            if (k && t && s.stage !== 'adult') {
                PM.moment2(s);
                if (age(s) >= 6 && s.month % 12 === 6 && k.gpa) {
                    const p = U.pick(alive(s.family)).role, g = k.gpa, sib = PM.favSib(s);
                    let msg, h = 0, b = 0;
                    if (t === 'fav') { msg = g >= 3 ? `${p} framed your report card and took you to your favorite restaurant.` : `${p} looked at the grades, sighed, and said "grades aren't everything, sweetie. Let's get you a tutor." Then ice cream.`; h = 4; b = 2; }
                    else if (t === 'good') { msg = g >= 3 ? `${p} put it on the fridge and high-fived you.` : `${p} sat down with you to make a plan for next year. No yelling.`; h = 2; b = 1; }
                    else { msg = g >= 3.5 ? `${p} said "fine" and moved on.${sib ? ` ${sib.name}'s grades got a dinner out.` : ''}` : `${p} read it out loud at dinner. "Embarrassing." Grounded.`; h = -4; b = -2; if (g < 3) k.grounded = Math.max(k.grounded, 1); }
                    G.adjust(s, 'happiness', h); F.adjustBond(s, b);
                    PNOTE(p, '📄 What they said about your report card', `${msg} (${PM.LABEL[t]})`, h < 0 ? 'bad' : 'good');
                }
            }
        } catch (e) { console.warn('parent moments', e); }
        return out;
    };
    if (KL.injure) {
        const injure = KL.injure;
        KL.injure = (s, months, what) => {
            const out = injure(s, months, what), t = PM.standing(s), f = s.family;
            if (t && f && alive(f).length && s.kid && !s.dead) {
                const p = U.pick(alive(f)).role;
                if (t === 'fav') { F.adjustBond(s, 3); G.adjust(s, 'happiness', 3); PNOTE(p, '🏥 At your bedside', `${p} slept in the hospital chair every night and brought your favorite stuffed animal. (${PM.LABEL.fav})`, 'good'); }
                else if (t === 'good') { F.adjustBond(s, 2); G.adjust(s, 'happiness', 2); PNOTE(p, '🏥 Taken care of', `${p} brought you soup, a stack of comics, and signed your cast. (${PM.LABEL.good})`, 'good'); }
                else { F.adjustBond(s, -2); G.adjust(s, 'happiness', -3); PNOTE(p, '🏥 "What were you thinking?"', `${p} was more upset about the bill than about you. (${PM.LABEL.bad})`, 'bad'); }
            }
            return out;
        };
    }

    // ---- Adults: the family connection -----------------------------------------------------------------
    // How much pull they have: rich, famous and royal families open far more doors.
    PM.pull = (s) => { const f = s.family; return f ? rich(f) + (f.celeb ? 2 : 0) + (f.royal ? 3 : 0) + (f.billionaire ? 2 : 0) : 0; };
    PM.adultOk = (s) => s.stage === 'adult' && s.family && alive(s.family).length > 0 && !s.dead;
    // [chance they help] by standing.
    const WILL = { fav: 1, good: 0.8, null: 0.5, bad: 0.15 };
    PM.ASKS = {
        call: { icon: '📞', name: 'Ask them to make a phone call', desc: 'A job offer from a friend of the family, with a title and salary you didn\'t quite earn.', cd: 6 },
        family: { icon: '🏢', name: 'Join the family business', desc: 'A real executive job at the family company.', cd: 12, minPull: 4 },
        invest: { icon: '💸', name: 'Ask them to invest in your company', desc: 'Family money for your startup, usually with no strings.', cd: 12, need: (s) => !!s.venture },
        intro: { icon: '🥂', name: 'Get introduced to their rich friends', desc: 'Dinners with the people who decide things.', cd: 6 },
        advice: { icon: '🧭', name: 'Ask for career advice', desc: 'They\'ve seen it all. Well, some of it.', cd: 2 }
    };
    PM.askLeft = (s, id) => { const f = s.family, x = PM.ASKS[id], last = ((f && f.nepo) || {})[id]; return last === undefined ? 0 : Math.max(0, x.cd - (s.month - last)); };
    const nepoTitle = (s) => { const f = s.family, pull = PM.pull(s); return pull >= 7 ? U.pick(['Vice President of Strategy', 'Managing Director', 'Head of Special Projects', 'Chief of Staff to the CEO']) : pull >= 5 ? U.pick(['Director of Partnerships', 'Senior Associate', 'Head of Business Development']) : pull >= 3 ? U.pick(['Senior Analyst', 'Account Manager', 'Project Lead']) : U.pick(['Associate', 'Coordinator', 'Assistant Manager']); };
    PM.ask = (s, id) => {
        if (!PM.adultOk(s)) return false;
        const f = s.family, x = PM.ASKS[id], t = PM.standing(s), p = U.pick(alive(f)).role, pull = PM.pull(s);
        if (!x || (x.need && !x.need(s)) || (x.minPull && pull < x.minPull) || PM.askLeft(s, id) > 0) return false;
        f.nepo = { ...(f.nepo || {}), [id]: s.month };
        const yes = U.chance(WILL[t]);
        const tag = t ? ` (${PM.LABEL[t]})` : '';
        if (!yes) { F.adjustBond(s, -1); G.adjust(s, 'happiness', -3); return PNOTE(p, `${x.icon} ${p} said no`, (t === 'bad' ? `"You made your bed." ${PM.favSib(s) ? `{They} helped ${PM.favSib(s).name} last month, though.` : ''}` : '"You need to do this on your own, kiddo."') + tag, 'bad'); }
        const boost = { fav: 1.2, good: 1.1, null: 1, bad: 0.9 }[t];
        if (id === 'call' || id === 'family') {
            const base = Math.max(s.previousIncome || 0, s.income || 0, 2500 + pull * 700);
            const mult = (id === 'family' ? U.rand(1.6, 2.3) : U.rand(1.1, 1.3)) * boost * (1 + pull * 0.08);
            const title = id === 'family' ? `${U.pick(['Vice President', 'Executive Vice President', 'Head of Operations', 'Chief Strategy Officer'])}, ${f.last} ${U.pick(['Holdings', 'Group', '& Co.', 'Enterprises'])}` : `${nepoTitle(s)} at a family friend's ${U.pick(['firm', 'company', 'fund', 'agency'])}`;
            const offer = { id: U.uid(), tier: 'nepo', title, salary: Math.floor(base * mult / 10) * 10, happinessMod: id === 'family' ? 1 : 2, mode: U.pick(['onsite', 'hybrid']), nepo: true };
            s.jobOffers = [offer, ...(s.jobOffers || [])];
            F.adjustBond(s, 1);
            return PNOTE(p, id === 'family' ? `${x.icon} A seat at the family company` : `${x.icon} ${p} made a call`, `${id === 'family' ? `"There's always a place for you here." ` : `One lunch, one phone call. `}Offer: ${title}, ${$(offer.salary)}/mo. It's waiting on the Work tab.${t === 'fav' ? ' "Don\'t thank me. That\'s what family is for."' : ''}${tag}`, 'good');
        }
        if (id === 'invest') {
            const v = s.venture, pot = Math.max(0, (f.savings || 0) + (f.cash || 0));
            const amt = Math.round(Math.min(pot * { fav: 0.15, good: 0.07, null: 0.03, bad: 0.01 }[t], 50e6) / 1000) * 1000;
            if (amt < 1000) return PNOTE(p, '💸 They don\'t have it', `${p} wanted to help, but there's nothing to spare.${tag}`, 'info');
            F.spend(f, amt); v.cash += amt; v.invested = (v.invested || 0) + amt;
            const strings = t === 'fav' ? 'No strings. "Pay us back never."' : t === 'good' ? '{They} took a tiny stake (3%).' : '{They} want{s} 10% and a seat at the table.';
            if (t === 'good') v.ownership *= 0.97; else if (t !== 'fav') v.ownership *= 0.9;
            F.adjustBond(s, 1);
            return PNOTE(p, '💸 Family money', `${p} wired ${$(amt)} into ${v.name}. ${strings}${tag}`, 'good');
        }
        if (id === 'intro') {
            const n = Math.round((2 + pull) * boost);
            s.prestige = U.clamp((s.prestige || 0) + n, 0, 100); G.adjust(s, 'socialLife', 4);
            if (s.venture) s.venture.traction = Math.min(100, s.venture.traction + n);
            return PNOTE(p, '🥂 The right people', `${p} brought you to dinner with ${pull >= 6 ? 'a senator, two CEOs and a man who owns an island' : pull >= 3 ? 'a few executives and a local politician' : '{their} boss and some neighbors who "know people"'}. (+${n} prestige${s.venture ? ', +traction' : ''})${tag}`, 'good');
        }
        if (id === 'advice') {
            s.wisdom = (s.wisdom || 0) + 1; G.adjust(s, 'happiness', t === 'bad' ? -1 : 3); G.adjust(s, 'stress', t === 'bad' ? 2 : -4); F.adjustBond(s, t === 'bad' ? 0 : 2);
            return PNOTE(p, '🧭 Career advice', `${p}: "${U.pick(['Always negotiate. Always.', 'Your boss is a person too. Find out what they\'re scared of.', 'Never be the smartest person in the room for long.', 'Save half of every raise.', 'Don\'t burn bridges. You never know.'])}"${t === 'fav' ? ' Then {they} paid for lunch and told you you\'re going to be huge.' : t === 'bad' ? ' Then a long list of everything you\'ve done wrong.' : ''}${tag}`, t === 'bad' ? 'info' : 'good');
        }
        return true;
    };

    // They notice when things go wrong (and right), and swoop in.
    PM.adultTick = (s) => {
        if (!PM.adultOk(s)) return;
        const f = s.family, t = PM.standing(s), p = U.pick(alive(f)).role, pull = PM.pull(s), cool = (k, n) => { f.swoop = f.swoop || {}; if (f.swoop[k] !== undefined && s.month - f.swoop[k] < n) return false; f.swoop[k] = s.month; return true; };
        // Lost your job: they make calls before you even ask.
        if (s.unemployedMonths === 1 && (t === 'fav' || t === 'good') && cool('job', 6)) {
            const base = Math.max(s.previousIncome || 0, 3500), sal = Math.floor(base * U.rand(1.1, 1.4) * (t === 'fav' ? 1.2 : 1) * (1 + pull * 0.05) / 10) * 10;
            s.jobOffers = [{ id: U.uid(), tier: 'nepo', title: `${nepoTitle(s)} at a family friend's firm`, salary: sal, happinessMod: 1, mode: 'hybrid', nepo: true }, ...(s.jobOffers || [])];
            const rent = t === 'fav' ? Math.round(Math.min(((f.savings || 0) + (f.cash || 0)) * 0.05, 6000 + pull * 4000) / 100) * 100 : 0;
            if (rent > 0) { F.spend(f, rent); s.cash += rent; }
            PNOTE(p, '🦸 They swooped in', `${p} heard you lost your job and had an offer lined up by Friday (${$(sal)}/mo, on the Work tab).${rent ? ` {They} also sent ${$(rent)} "for rent, don't argue."` : ''} (${PM.LABEL[t]})`, 'good');
        }
        // Your startup is running out of money.
        if (s.venture && s.venture.cash < 0 && t && cool('bail', 12)) {
            const need = -s.venture.cash, pot = Math.max(0, (f.savings || 0) + (f.cash || 0));
            if (t === 'fav' || (t === 'good' && pot > need * 4)) {
                const amt = Math.round(Math.min(pot * 0.2, need * (t === 'fav' ? 2 : 1.2)) / 1000) * 1000;
                if (amt >= 1000) { F.spend(f, amt); s.venture.cash += amt; s.venture.invested = (s.venture.invested || 0) + amt; PNOTE(p, '🦸 The family bailout', `${s.venture.name} was out of cash. ${p} wired ${$(amt)} before payroll bounced. "Believe in yourself. We do." (${PM.LABEL[t]})`, 'good'); }
            } else if (t === 'bad') PNOTE(p, '😒 "Told you so"', `${p} heard ${s.venture.name} is broke. {They} called just to say {they} saw it coming. (${PM.LABEL.bad})`, 'bad');
        }
        // Drowning in debt or overdrawn: the favorite gets rescued.
        if (s.cash < 0 && t === 'fav' && cool('debt', 12)) {
            const amt = Math.round(Math.min(-s.cash + 2000, ((f.savings || 0) + (f.cash || 0)) * 0.1) / 100) * 100;
            if (amt > 0) { F.spend(f, amt); s.cash += amt; PNOTE(p, '🦸 Overdraft? What overdraft?', `${p} noticed (somehow) and covered ${$(amt)}. "We don't talk about it." (${PM.LABEL.fav})`, 'good'); }
        }
        // Adult warmth (and coldness), now and then.
        if (U.chance(0.05)) {
            const A = {
                fav: [['🍝 Sunday dinner', '{p} made your favorite and sent you home with leftovers for a week.', 4, 2], ['📦 Care package', 'A box arrived: cookies, socks, vitamins, and a note: "So proud of you."', 4, 2], ['📞 Just checking in', '{p} called to hear your voice. Forty minutes about nothing.', 3, 2], ['🏠 "Your room is still here"', '{p} kept your room exactly how you left it. "Come home anytime."', 3, 2], ['💳 Lunch is on them', '{p} insisted on paying for lunch. And dinner. And your parking.', 3, 1, (s) => { s.cash += 150; }]],
                good: [['🍝 Sunday dinner', 'Dinner at your parents\' place. Same stories, same jokes. Nice.', 3, 2], ['📞 Checking in', '{p} called. "Just making sure you\'re eating."', 2, 1], ['🧰 Moving day', '{p} showed up with a truck and fixed your wobbly shelf.', 3, 2]],
                bad: [['📵 Silence', 'Your parents haven\'t called in two months.', -3, -1], ['🍝 Tense dinner', 'Holiday dinner. {p} asked everyone about their lives, except you.', -4, -1], ['📸 Not tagged', 'A family photo online. Everyone tagged but you.', -3, -1]]
            }[t];
            if (A) { const o = U.pick(A); G.adjust(s, 'happiness', o[2]); F.adjustBond(s, o[3]); if (o[4]) o[4](s); PNOTE(p, o[0], `${o[1].replace(/\{p\}/g, p)} (${PM.LABEL[t]})`, o[2] < 0 ? 'bad' : 'good'); }
        }
    };
    const pt = BG.persona && BG.persona.tick;
    if (pt) BG.persona.tick = (s, ...r) => { const out = pt(s, ...r); try { PM.adultTick(s); } catch (e) { console.warn('family help', e); } return out; };
    // A new job: they react.
    const C = BG.career;
    if (C && C.accept) {
        const accept = C.accept;
        C.accept = (s, id) => {
            const offer = (s.jobOffers || []).find(o => o.id === id), ok = accept(s, id), t = PM.adultOk(s) ? PM.standing(s) : null;
            if (ok && t && offer) {
                const p = U.pick(alive(s.family)).role;
                const line = t === 'fav' ? `${p} threw you a party and told every relative${offer.nepo ? ' (leaving out the part where {they} got you the job)' : ''}.` : t === 'good' ? `${p} sent a "congrats!!!" text with nine emojis.` : `${p}: "${offer.nepo ? 'You only got that because of us.' : 'About time.'}"`;
                F.adjustBond(s, t === 'bad' ? -1 : 2); G.adjust(s, 'happiness', t === 'bad' ? -2 : 3);
                PNOTE(p, '📣 Your parents heard', `${line} (${PM.LABEL[t]})`, t === 'bad' ? 'bad' : 'good');
            }
            return ok;
        };
    }

    // ---- The card (Work tab, and Home) -----------------------------------------------------------------
    PM.card = (s) => {
        if (!PM.adultOk(s)) return '';
        const { card, esc } = BG.views.helpers, t = PM.standing(s), pull = PM.pull(s);
        const rows = Object.entries(PM.ASKS).filter(([, x]) => (!x.need || x.need(s)) && (!x.minPull || pull >= x.minPull)).map(([id, x]) => {
            const wait = PM.askLeft(s, id);
            return `<div class="shop-item"><div class="shop-icon">${x.icon}</div><div class="shop-info"><strong>${esc(x.name)}</strong><small>${esc(x.desc)}${wait ? ` · ask again in ${wait} mo` : ''}</small></div><div class="col"><button type="button" class="btn sm" data-action="pm-ask" data-arg="${id}" ${wait ? 'disabled' : ''}>Ask</button></div></div>`;
        }).join('');
        const odds = Math.round(WILL[t] * 100);
        return card('👪 Family connections', `<p class="small">${PM.text(s)} · they say yes about ${odds}% of the time · family pull ${'★'.repeat(Math.min(10, pull)) || 'none'}</p><div class="shop">${rows}</div><small>Parents who adore you also step in on their own when you lose a job, your company runs dry, or you're overdrawn.</small>`);
    };
    const V = BG.views;
    const work = V.work;
    if (work) V.work = (s) => work(s) + PM.card(s);
    if (BG.actions && BG.actions.add) BG.actions.add('pm-ask', (id) => PM.ask(BG.state.current, id));
})(window.BG = window.BG || {});
