/* How your parents react depends on where you stand with them:
   ⭐ the favorite (adored, spoiled, forgiven), 💛 good standing (warm, fair), 🧊 bad standing (cold, strict,
   or a sibling is clearly preferred). Neutral standing keeps the ordinary reactions.
   Covers everyday kid actions, getting caught, getting busted, and little unprompted moments each month. */
(function (BG) {
    const U = BG.util, G = BG.game, F = BG.family, CH = BG.childhood, KL = BG.kidlife;
    const age = (s) => U.age(s.month, s);
    const alive = (f) => f ? f.parents.filter(p => p.alive) : [];
    const PM = BG.parentmood = {};

    // ---- Standing ---------------------------------------------------------------------------------------
    PM.favSib = (s) => { const f = s.family; if (!f || !f.favorite || ['me', 'none'].includes(f.favorite)) return null; return (s.siblings || []).find(x => x.id === f.favorite) || null; };
    PM.standing = (s) => {
        const f = s.family; if (!f || !alive(f).length) return null;
        const bond = F.bond(s);
        if (f.favorite === 'me') return 'fav';
        if (bond < 35 || (PM.favSib(s) && bond < 60)) return 'bad';
        if (bond >= 65) return 'good';
        return null;
    };
    PM.LABEL = { fav: '⭐ The favorite', good: '💛 Good standing', bad: '🧊 Bad standing' };
    PM.text = (s) => { const t = PM.standing(s); return t ? PM.LABEL[t] + (t === 'bad' && PM.favSib(s) ? ` (${PM.favSib(s).name} is the favorite)` : '') : '😐 Neutral standing'; };

    // ---- Reactions to what you do -----------------------------------------------------------------------
    // Each tier: [[title, text, happiness, bond, extra(s, k, f)?], ...]; one is picked. {p} = a parent, {sib} = the favored sibling.
    const sk = (k, key, n) => { k.skills[key] = U.clamp(k.skills[key] + n, 0, 100); };
    const tr = (k, n) => { k.trouble = U.clamp(k.trouble + n, 0, 100); };
    const R = PM.REACT = {
        crayons: {
            fav: [['🖍️ A masterpiece!', '{p} saw the mural on the hallway wall, sighed a long sigh... then laughed, took twenty photos and said "our little artist." {They} painted around it for a month.', 7, 2, (s, k) => { tr(k, 1); sk(k, 'creative', 2.5); }],
                ['🖍️ Framed (sort of)', '{p} put tape around your wall drawing like a picture frame. "Okay, but no more. ...It IS really good though."', 6, 2, (s, k) => sk(k, 'creative', 2)]],
            good: [['🖍️ Busted, gently', '{p} sighed, handed you a sponge, then a giant roll of paper: "Walls are for houses. Paper is for art."', 3, 1, (s, k) => { tr(k, 2); sk(k, 'creative', 2); }]],
            bad: [['🖍️ In big trouble', '{p} saw the wall and went quiet in the scary way. You scrubbed until your arms hurt, and your crayons went in the trash.', -6, -2, (s, k) => tr(k, 4)],
                ['🖍️ "Why can\'t you be like {sib}?"', '{p} pointed at the wall. "{sib} never did this." You scrubbed it off alone.', -7, -3, (s, k) => tr(k, 4), 'sib']]
        },
        tantrum: {
            fav: [['💢 Melted their heart', 'You screamed in the store. {p} sighed, picked you up, and somehow you left with a cookie and a balloon.', 5, 1, (s, k) => tr(k, 2)]],
            good: [['💢 Calm and firm', '{p} knelt down and waited until you were done. "Big feelings. I get it. Still no." Then a hug.', 1, 2, (s, k) => tr(k, 1)]],
            bad: [['💢 Time-out, long one', '{p} didn\'t even look up. "Your room. Now." You missed dinner with everyone.', -7, -3, (s, k) => tr(k, 4)],
                ['💢 "{sib} never acts like this"', 'Everyone stared. {p} said it loud enough for the whole store: "{sib} never acts like this."', -8, -3, (s, k) => tr(k, 3), 'sib']]
        },
        toy: {
            fav: [['🎈 Yes, of course', '{p} said yes before you finished asking, and grabbed a second one "just because."', 10, 2, (s, k, f) => F.spend(f, 60 * (1 + rich(f)))],
                ['🎈 The big one', 'You asked for the small one. {p} got you the big one. "You deserve it, sweetheart."', 11, 2, (s, k, f) => F.spend(f, 90 * (1 + rich(f)))]],
            good: [['🎈 A deal', '{p} said yes, if you helped with dishes all week. Worth it.', 7, 1, (s, k, f) => F.spend(f, 30 * (1 + rich(f)))], ['🎈 Birthday list', '"Put it on your birthday list." Fair.', -1, 0]],
            bad: [['🎈 No', '"You don\'t take care of the toys you have." End of discussion.', -5, -1], ['🎈 {sib} got one, though', '{p} said no. Then bought {sib} the exact thing last week. You noticed.', -8, -2, null, 'sib']]
        },
        snack: {
            fav: [['🍪 Special treat', '{p} made you your favorite and cut the crusts off in a heart shape.', 5, 2]],
            good: [['🍪 Snack time', '{p} cut up apple slices with peanut butter. Not a cookie, but good.', 3, 1]],
            bad: [['🍪 "Dinner\'s in an hour"', '{p} didn\'t look up from {their} phone. You ate dry cereal from the box.', -3, -1]]
        },
        nightmare: {
            fav: [['🌙 The safest place', '{p} scooped you into the big bed before you even said anything, and checked under your bed with a flashlight. Twice.', 8, 3]],
            good: [['🌙 Back to sleep', '{p} walked you back, left the hall light on, and sat with you until you dozed off.', 6, 2]],
            bad: [['🌙 "You\'re too old for this"', '{p} sent you back to bed. You lay awake listening to the house creak.', -6, -2]]
        },
        park: {
            fav: [['🛝 A whole day out', '{p} cleared {their} afternoon: park, ice cream, and the fancy playground across town.', 8, 3, (s, k) => sk(k, 'athletic', 1.5)]],
            good: [['🛝 The park', '{p} pushed you on the swings "one more time" about twenty times.', 6, 2, (s, k) => sk(k, 'athletic', 1.5)]],
            bad: [['🛝 "Not today"', '"I\'m busy." You watched other kids at the park from the window.', -4, -1], ['🛝 Only because {sib} wanted to', 'You went, because {sib} asked. {p} spent the whole time watching {sib}.', 1, -1, null, 'sib']]
        },
        zoo: {
            fav: [['🦒 VIP zoo day', '{p} booked the behind-the-scenes tour. You fed a giraffe. A GIRAFFE.', 10, 3, (s, k, f) => F.spend(f, 150 * (1 + rich(f)))]],
            good: [['🦒 Zoo trip', 'A Saturday at the zoo. The penguins were the best part.', 7, 2, (s, k, f) => F.spend(f, 60)]],
            bad: [['🦒 Maybe someday', '"Do you know how much the zoo costs?" You watched a nature documentary instead.', -4, -1]]
        },
        bake: {
            fav: [['🧁 Head chef', '{p} let you crack ALL the eggs, lick the bowl, and bragged about "your" cookies to the neighbors.', 7, 3, (s, k) => sk(k, 'creative', 1)]],
            good: [['🧁 Baking', 'Flour on your nose, slightly burnt edges, best cookies ever.', 6, 2, (s, k) => sk(k, 'creative', 1)]],
            bad: [['🧁 "You\'ll make a mess"', '{p} shooed you out of the kitchen. The cookies were for a party you weren\'t invited to.', -4, -1]]
        },
        dressup: {
            fav: [['👑 The star of the show', '{p} stopped everything for your fashion show, clapped after every outfit, and posted the photos everywhere.', 7, 2, (s, k) => sk(k, 'creative', 1.5)]],
            good: [['👑 Dress-up', 'You wore {p}\'s shoes and a towel cape. {p} played the evil villain.', 5, 2, (s, k) => sk(k, 'creative', 1.5)]],
            bad: [['👑 "Put my things back"', '{p} found you in {their} closet and was NOT amused.', -3, -1, (s, k) => tr(k, 1)]]
        },
        chores: {
            fav: [['🧹 Overpaid', 'You did half the chores. {p} paid double and called you "the best helper in the world."', 4, 1, (s, k, f) => { const pay = 10 + rich(f) * 15; s.cash += pay; k.earned += pay; }]],
            good: [['🧹 Chores done', 'Fair pay for fair work. {p} said thanks and meant it.', 1, 1, (s, k, f) => { const pay = 5 + rich(f) * 5; s.cash += pay; k.earned += pay; }]],
            bad: [['🧹 Not good enough', '{p} redid everything you did, sighing loudly. No pay: "You missed a spot."', -4, -1]]
        },
        talk: {
            fav: [['💬 All ears', '{p} put down everything to listen, asked a million questions, and said "you can always tell me anything."', 5, 5, (s, k) => tr(k, -5)]],
            good: [['💬 A real conversation', 'They listened. Actually listened.', 3, 4, (s, k) => tr(k, -4)]],
            bad: [['💬 Half-listening', 'You talked. {p} said "mm-hm" and kept scrolling. Then {they} asked if you\'d done your chores.', -3, 1], ['💬 About {sib} again', 'You tried to talk about your day. It turned into a conversation about {sib}\'s.', -4, 0, null, 'sib']]
        },
        song: {
            fav: [['🎶 Your song', '{p} sang the silly song {they} made up just for you. Every verse. Twice.', 5, 3]],
            good: [['🎶 A song', '{p} sang "Twinkle Twinkle" and did the hand motions.', 4, 2]],
            bad: [['🎶 Quiet', '"Not tonight." The door clicked shut.', -3, -1]]
        },
        practice: {
            fav: [['🎸 A private concert', 'You practiced. {p} called it "a private concert", filmed it, and sent it to the whole family.', 5, 2, (s, k) => sk(k, 'creative', 1.5)]],
            good: [['🎸 Practice', '{p} said "that\'s getting really good" from the other room.', 3, 1, (s, k) => sk(k, 'creative', 1.5)]],
            bad: [['🎸 "Can you keep it down?"', '{p} shut your door. You practiced quieter, and worse.', -2, -1, (s, k) => sk(k, 'creative', 0.8)]]
        }
    };
    const rich = (f) => Math.max(0, Object.keys(BG.data.FAMILY_BRACKETS).indexOf(f.bracket));
    PM.PASS = new Set(['makefriend', 'homework', 'sibling', 'petplay', 'friends', 'practice', 'gym']);
    PM.react = (s, id, extra) => {
        const t = PM.standing(s), set = R[id] && R[id][t]; if (!set) return null;
        const sib = PM.favSib(s), opts = set.filter(o => o[5] !== 'sib' || sib), o = U.pick(opts.length ? opts : set);
        const f = s.family, k = s.kid, p = U.pick(alive(f));
        const fill = (x) => U.pf(p, x.replace(/\{p\}/g, p.role).replace(/\{sib\}/g, sib ? sib.name : 'your sibling'));
        G.adjust(s, 'happiness', extra ? Math.round(o[2] / 2) : o[2]); F.adjustBond(s, o[3]);
        if (o[4]) o[4](s, k, f);
        G.note(fill(o[0]), `${fill(o[1])} (${PM.LABEL[t]})`, o[2] < 0 ? 'bad' : 'good');
        return true;
    };
    // Take over these actions when your standing changes how they go; neutral keeps the old ones.
    const act = CH.act;
    CH.act = (s, id) => {
        if (!R[id] || !s.kid || !PM.standing(s) || (s.family && s.family.hardship >= 2 && id === 'toy')) return act(s, id);
        if (!CH.actions(s).some(x => x.id === id)) return act(s, id);
        if (CH.movesLeft(s) <= 0) return act(s, id); // the usual "that's enough" message
        // Actions that change something real (a new friend, homework done, time with a sibling or pet) run as
        // normal first; your parent's reaction is added on top. The rest are replaced by the reaction.
        if (PM.PASS.has(id)) {
            const before = (s.kid.friends || []).length, r = act(s, id);
            if (r && (id !== 'makefriend' || (s.kid.friends || []).length > before)) PM.react(s, id, true);
            return r;
        }
        s.monthly.child = (s.monthly.child || 0) + 1;
        return PM.react(s, id) || act(s, id);
    };

    // ---- Getting caught ----------------------------------------------------------------------------------
    const caught = CH.caught;
    CH.caught = (s, what) => {
        const t = PM.standing(s), f = s.family, k = s.kid;
        if (!t || !f || !k) return caught(s, what);
        const p = U.pick(alive(f)).role, sib = PM.favSib(s);
        if (t === 'fav') { F.adjustBond(s, -1); G.adjust(s, 'happiness', -1); return G.note('😮‍💨 A sigh and a hug', `${p} caught you ${what}. A long sigh, a "you scared me half to death," and a hug. No punishment, just a promise you made. (${PM.LABEL.fav})`, 'info'); }
        if (t === 'good') { F.adjustBond(s, -3); k.grounded = Math.max(k.grounded, 1); G.adjust(s, 'happiness', -4); return G.note('💬 Disappointed, not angry', `${p} caught you ${what}. "We trust you. Don't make that harder." Grounded for a month. (${PM.LABEL.good})`, 'info'); }
        F.adjustBond(s, -9); k.grounded = Math.max(k.grounded, 3); G.adjust(s, 'happiness', -12);
        return G.note('🔒 The hammer came down', `${p} caught you ${what}. Phone taken, grounded for three months${sib ? `, and a speech about how ${sib.name} would never do this` : ', and "this is exactly what we expected from you"'}. (${PM.LABEL.bad})`, 'bad');
    };
    // Busted by the police (or a store): a reaction from home on top of everything else.
    if (KL.busted) {
        const busted = KL.busted;
        KL.busted = (s, ...rest) => {
            const out = busted(s, ...rest), t = PM.standing(s), f = s.family;
            if (t && f && alive(f).length) {
                const p = U.pick(alive(f)).role;
                if (t === 'fav') { F.adjustBond(s, 1); G.note('🚗 The car ride home', U.pf(p, `${p} didn't yell. {They} squeezed your hand and said "we'll handle it, you're still my baby." Then bought you a milkshake. (${PM.LABEL.fav})`), 'info'); }
                else if (t === 'good') G.note('🚗 The car ride home', `${p} was quiet the whole way, then said: "I'm not giving up on you. But this stops now." (${PM.LABEL.good})`, 'info');
                else { F.adjustBond(s, -5); G.adjust(s, 'happiness', -5); G.note('🚗 The car ride home', U.pf(p, `${p} didn't say a word. At home {they} told the family "I'm done with this one." (${PM.LABEL.bad})`), 'bad'); }
            }
            return out;
        };
    }

    // ---- Little moments, unprompted ----------------------------------------------------------------------
    PM.MOMENTS = {
        fav: [['⭐ Bragging rights', '{p} bragged about you to the neighbors for twenty minutes. You were standing right there. Mortifying. Amazing.', 3, 1],
            ['🎁 Just because', '{p} came home with a present "because it made me think of you."', 5, 2, (s, k, f) => F.spend(f, 50 * (1 + rich(f)))],
            ['😇 Can do no wrong', 'You broke a lamp. {p} blamed the dog.', 3, 1],
            ['🙄 "Not fair!"', '{sib} complained that you get away with everything. {p} said "that\'s not true" and winked at you.', 2, 1, null, 'sib']],
        good: [['🧲 On the fridge', '{p} stuck your latest drawing (or test) on the fridge.', 3, 1], ['🍿 Family movie night', 'Popcorn, blankets, and {p} fell asleep halfway through. Perfect.', 4, 2], ['🫂 A random hug', '{p} hugged you out of nowhere. "Just because."', 3, 1]],
        bad: [['🪑 Forgotten', '{p} forgot to pick you up. You waited on the school steps for an hour.', -6, -2], ['📸 Not in the picture', 'The new family photo on the wall: {p} picked one where you\'re blinking.', -3, -1],
            ['⚖️ The comparison', '"{sib} got straight As at your age." You\'ve heard it a hundred times.', -5, -1, null, 'sib'], ['🍽️ Silent dinner', 'Nobody asked about your day. You cleared your own plate.', -3, -1],
            ['🙄 Blamed', '{sib} broke the vase. Somehow you got grounded for it.', -6, -2, (s, k) => { k.grounded = Math.max(k.grounded, 1); }, 'sib']]
    };
    PM.tick = (s) => {
        if (!s.kid || s.stage === 'adult' || age(s) < 3) return;
        const t = PM.standing(s); if (!t || !U.chance(0.06)) return;
        const sib = PM.favSib(s), list = PM.MOMENTS[t].filter(o => (o[5] !== 'sib' || (t === 'fav' ? (s.siblings || []).length : sib)) && (!BG.variety || BG.variety.petsOk(s, o[1])));
        if (!list.length) return;
        const o = U.pick(list), f = s.family, k = s.kid, p = U.pick(alive(f)).role;
        const other = sib || U.pick(KL.bornSibs ? KL.bornSibs(s) : []) || { name: 'your sibling' };
        const fill = (x) => U.pf(p, x.replace(/\{p\}/g, p).replace(/\{sib\}/g, other.name));
        G.adjust(s, 'happiness', o[2]); F.adjustBond(s, o[3]); if (o[4]) o[4](s, k, f);
        G.note(fill(o[0]), `${fill(o[1])} (${PM.LABEL[t]})`, o[2] < 0 ? 'bad' : 'good');
    };
    const ftick = F.tick;
    F.tick = (s, ...r) => { const out = ftick(s, ...r); try { PM.tick(s); } catch (e) { console.warn('parent mood', e); } return out; };
})(window.BG = window.BG || {});
