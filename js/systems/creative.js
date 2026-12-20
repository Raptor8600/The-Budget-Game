/* Creative careers: influencer, actor, painter, musician, writer. Do it on the side (2 moves a
   month) or full-time (5 moves, no salary). Builds skill and FAME, which is different from the
   prestige you earn by being rich and generous. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game;
    const CR = BG.creative = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };

    // ---- Connections: who you know from clubs, upscale groups and high society --------------
    CR.connections = (s) => Math.min(60,
        s.memberships.reduce((a, id) => a + (D.ELITE_CLUBS[id] ? D.ELITE_CLUBS[id].prestige : 0), 0)
        + s.groups.filter(id => D.GROUPS[id] && D.GROUPS[id].needs).length * 4
        + Math.floor(s.prestige / 5));
    const boost = (s) => (1 + CR.connections(s) / 50) * (BG.society.hasPerk(s, 'art') && s.creative && ['painter', 'writer'].includes(s.creative.path) ? 1.3 : 1)
        * (s.creative && s.creative.path === 'writer' ? (BG.groups.has(s, 'book') ? 1.15 : 1) * (BG.groups.has(s, 'dnd') ? 1.1 : 1) : 1);

    // ---- Buying fame ---------------------------------------------------------------------------
    // Each can be bought once a month (the publicist is a monthly retainer). Gains shrink as you get more famous.
    CR.FAME_BUYS = {
        publicist: { icon: '🗣️', name: 'Publicist on retainer', cost: 3000, monthly: true, desc: 'Your fame stops fading and grows +1 a month.' },
        bots: { icon: '🤖', name: 'Buy 50k followers', cost: 2000, fame: 1, desc: 'Cheap. Might get caught.', paths: ['influencer', 'musician'] },
        pr: { icon: '📣', name: 'PR blitz', cost: 10000, fame: 5, desc: 'Press releases, podcasts, placed stories.' },
        feature: { icon: '📰', name: 'Paid magazine feature', cost: 50000, fame: 10, desc: 'A glossy profile with a very flattering photo.' },
        party: { icon: '🥂', name: 'Star-studded launch party', cost: 250000, fame: 15, desc: 'Your club friends bring their famous friends.' },
        doc: { icon: '🎥', name: 'Vanity documentary', cost: 1000000, fame: 25, desc: 'A film about you. Critics might call it what it is.' }
    };
    CR.buyFame = (s, id) => {
        const b = CR.FAME_BUYS[id], c = s.creative;
        if (!b) return false;
        if (id === 'publicist') {
            s.publicist = !s.publicist;
            G.note('🗣️ Publicist', s.publicist ? `Hired. ${U.money(b.cost)}/mo keeps your name in the press.` : 'You let your publicist go. Your fame will fade normally.', 'info');
            return true;
        }
        if (b.paths && !(c && b.paths.includes(c.path))) return fail('Not for you', 'Followers only matter for influencers and musicians.');
        s.monthly.fameBuys = s.monthly.fameBuys || [];
        if (s.monthly.fameBuys.includes(id)) return fail('Already this month', 'Buying the same buzz twice in a month just looks desperate.');
        if (s.cash < b.cost) return fail('Not enough cash', `${b.name} costs ${U.money(b.cost)}.`);
        s.cash -= b.cost;
        s.monthly.fameBuys.push(id);
        if (c) c.active = true;
        const room = Math.max(0.15, 1 - s.fame / 110);
        G.unlock(s, 'paid-for');
        if (id === 'bots') {
            if (U.chance(0.2)) { c.followers = Math.max(0, c.followers - 20000); fame(s, -6); G.adjust(s, 'happiness', -6); G.note('🤖 Busted', 'A watchdog account exposed your bought followers. The platform purged them, and then some. (-6 fame)', 'bad'); return true; }
            c.followers += 50000; fame(s, 1);
            G.note('🤖 Followers bought', '+50k "followers." Engagement is suspicious, but the number looks great. (+1 fame)', 'info');
            return true;
        }
        if (id === 'doc' && U.chance(0.3)) { fame(s, -5); G.adjust(s, 'happiness', -10); G.note('🎥 Vanity project', 'Critics called your documentary "two hours of a rich person complimenting themselves." It became a meme, not the good kind. (-5 fame)', 'bad'); return true; }
        let gain = Math.max(1, Math.round(b.fame * room));
        if (id === 'party') gain += Math.round(CR.connections(s) / 6);
        fame(s, gain);
        if (c && (c.path === 'influencer' || c.path === 'musician')) c.followers += Math.round(b.cost * 2 * room);
        G.note(`${b.icon} ${b.name}`, `${U.money(b.cost)} well spent, probably. (+${gain} fame)`, 'good');
        if (s.fame >= 80) G.unlock(s, 'famous');
        return true;
    };

    CR.moves = (s) => s.creative && s.creative.fulltime ? 5 : 2;
    const earn = (s, amt) => {
        amt = Math.round(amt); s.cash += amt; s.taxYear.ordinary += amt;
        s.creativeEarnings = s.creativeEarnings || { current: 0, history: [] };
        s.creativeEarnings.current += amt;
        return amt;
    };
    // Steady monthly income from your body of work, paid through the monthly budget.
    CR.PASSIVE_LABEL = { influencer: 'ad revenue', musician: 'streaming', actor: 'residuals', writer: 'royalties' };
    CR.passive = (s) => {
        const c = s.creative;
        if (!c) return 0;
        let p = 0;
        if (c.path === 'influencer' && c.followers >= 10000) p += c.followers * 0.001;
        if (c.path === 'musician') p += c.followers * Math.min(c.songs, 20) * 0.0002;
        if (c.path === 'actor') p += c.residuals;
        if (c.path === 'writer') p += c.books.reduce((a, b) => a + b.royalty, 0);
        return Math.round(p);
    };
    // Being famous pays on its own: appearances, endorsements, licensing your name. Starts at fame 20.
    CR.famePay = (s) => s.fame >= 20 ? Math.round(5 * s.fame * s.fame) : 0;
    const fame = (s, n) => G.adjust(s, 'fame', n);
    const skillUp = (c, n) => { c.skill = U.clamp(c.skill + n * (c.fulltime ? 1.5 : 1), 0, 100); };

    CR.start = (s, path, fulltime) => {
        const P = D.CREATIVE_PATHS[path];
        if (!P) return false;
        if (fulltime && s.venture) return fail('One dream at a time', `You're running ${s.venture.name} full-time.`);
        const old = s.creative;
        if (old && old.path !== path) G.note('New direction', `You put ${D.CREATIVE_PATHS[old.path].name.toLowerCase()} work aside. Some of your audience follows you.`, 'info');
        s.creative = old && old.path === path ? old : {
            path, skill: old ? Math.round(old.skill * 0.3) : 10, followers: old ? Math.round(old.followers * 0.3) : 0,
            works: 0, songs: 0, books: [], progress: 0, residuals: 0, fulltime: false, months: 0
        };
        if (fulltime && !s.creative.fulltime) {
            const hadJob = BG.rules.hasJob ? BG.rules.hasJob(s) : true;
            s.prevCareer = { income: s.income || s.previousIncome, job: s.job };
            s.previousIncome = s.income || s.previousIncome;
            s.income = 0; s.unemployedMonths = 0; s.jobOffers = [];
            s.job = { title: `Full-time ${P.title}`, mode: 'remote', happinessMod: -2 };
            s.creative.fulltime = true;
            G.note(`${P.icon} Going all in`, `${hadJob ? 'You quit your job to be' : 'You\'re now'} a full-time ${P.name.toLowerCase()}. No salary now: you live off what your work earns. 5 moves a month.`, 'good');
        } else if (!old || old.path !== path) G.note(`${P.icon} New side hustle`, `You started as ${/^[aeiou]/i.test(P.name) ? "an" : "a"} ${P.name.toLowerCase()} on the side. 2 moves a month${BG.rules.hasJob(s) ? " on top of your job" : ""}.`, 'good');
        return true;
    };
    CR.quit = (s) => {
        const c = s.creative;
        if (!c) return false;
        if (c.fulltime) { s.unemployedMonths = 1; s.job = { title: 'Job hunting', mode: 'onsite', happinessMod: 0 }; }
        s.creative = null;
        G.note('Creative break', `You hung up the ${D.CREATIVE_PATHS[c.path].name.toLowerCase()} hat${c.fulltime ? ' and started looking for a regular job' : ''}. Your fame will fade over time.`, 'info');
        return true;
    };

    const use = (s) => {
        if (!s.creative) return false;
        if (s.monthly.creative >= CR.moves(s)) return fail('Creatively spent', `You've used your ${CR.moves(s)} creative moves this month.`);
        s.monthly.creative++;
        s.creative.active = true;
        return true;
    };
    const payFor = (s, cost, what) => { if (s.cash < cost) { fail('Not enough cash', `${what} costs ${U.money(cost)}.`); return false; } s.cash -= cost; return true; };

    // Every path has a "practice" move and a "big swing".
    CR.ACTIONS = {
        influencer: [
            { id: 'post', label: '📸 Post content', cost: 0 },
            // The more famous you are, the bigger (and pricier) the creator you need to move the needle.
            { id: 'collab', label: '🤳 Collab with a bigger creator', cost: 300, costFn: (s) => Math.round(300 * Math.pow(1 + s.fame / 10, 2) / 100) * 100 },
            { id: 'brand', label: '🤝 Pitch a brand deal', cost: 0, need: (c) => c.followers >= 5000, why: 'Needs 5k followers' }
        ],
        actor: [
            { id: 'class', label: '🎭 Acting class', cost: 150 },
            { id: 'audition', label: '🎬 Audition', cost: 0 }
        ],
        painter: [
            { id: 'paint', label: '🖌️ Paint', cost: 80 },
            { id: 'exhibit', label: '🖼️ Show & sell work', cost: 100, need: (c) => c.works > 0, why: 'Paint something first' }
        ],
        musician: [
            { id: 'record', label: '🎙️ Write & record a song', cost: 200 },
            { id: 'gig', label: '🎸 Play a gig', cost: 0 },
            { id: 'release', label: '💿 Release a single', cost: 300, need: (c) => c.songs > 0, why: 'Record a song first' }
        ],
        writer: [
            { id: 'write', label: '✍️ Write', cost: 0 },
            { id: 'submit', label: '📮 Submit manuscript', cost: 0, need: (c) => c.progress >= 100, why: 'Finish the draft first' }
        ]
    };

    CR.act = (s, id) => {
        const c = s.creative;
        if (!c) return false;
        const a = (CR.ACTIONS[c.path] || []).find(x => x.id === id);
        if (!a) return false;
        if (a.need && !a.need(c)) return fail('Not yet', a.why);
        if (s.monthly.creative >= CR.moves(s)) return fail('Creatively spent', `You've used your ${CR.moves(s)} creative moves this month.`);
        const cost = a.costFn ? a.costFn(s) : a.cost;
        if (cost && !payFor(s, cost, a.label)) return false;
        use(s);
        const f = s.fame;
        // Audiences saturate: growth slows as you approach the size of the internet's attention.
        const room = Math.max(0.02, 1 - c.followers / 200000000);
        switch (id) {
            // Influencer
            case 'post': {
                skillUp(c, 2);
                let gain = Math.round((Math.max(20, c.followers * U.rand(0.005, 0.025)) * (1 + c.skill / 100) + f * 30) * room);
                if (U.chance(0.03 + c.skill / 2500)) {
                    gain += Math.round((Math.min(c.followers, 5000000) * U.rand(0.3, 1) + 5000) * room);
                    fame(s, 6);
                    G.unlock(s, 'viral');
                    G.note('🔥 You went viral!', `Your post exploded. +${U.compact(gain)} followers overnight. (+6 fame)`, 'good');
                } else G.note('📸 Posted', `+${U.compact(gain)} followers.`, 'good');
                c.followers += gain;
                if (c.followers > 20000 * (1 + f / 10)) fame(s, 1);
                break;
            }
            case 'collab': {
                const gain = Math.round((Math.min(c.followers, 2000000) * 0.05 + 800 + f * 50) * room * boost(s));
                c.followers += gain; fame(s, 2); skillUp(c, 1);
                G.note('🤳 Collab', `A bigger creator featured you. +${U.compact(gain)} followers. (+2 fame)`, 'good');
                break;
            }
            case 'brand': {
                if (U.chance(0.06)) {
                    c.followers = Math.round(c.followers * 0.9); fame(s, -3); G.adjust(s, 'happiness', -8);
                    G.note('😬 Brand deal backlash', 'Your audience called the sponsored post "cringe." You lost 10% of your followers. (-3 fame)', 'bad');
                    break;
                }
                const pay = earn(s, c.followers * U.rand(0.004, 0.012) * (1 + f / 200) * boost(s));
                fame(s, 1);
                G.note('🤝 Brand deal', `A brand paid you ${U.money(pay)} for a sponsored post. (Taxed at tax season.)`, 'good');
                break;
            }
            // Actor
            case 'class': skillUp(c, 4); G.note('🎭 Acting class', `Your teacher said you "finally stopped acting." Skill ${Math.round(c.skill)}.`, 'good'); break;
            case 'audition': {
                const power = c.skill * 0.6 + f * 0.6 + CR.connections(s) * 0.5 + U.rand(0, 30);
                const got = [...D.ROLES].reverse().find(r => power >= r.need + 10 && (r.need === 0 || U.chance(0.6)));
                skillUp(c, 1);
                if (!got) { G.adjust(s, 'happiness', -3); G.note('Rejected', '"We went another direction." Every actor hears it. (-3 happiness)', 'bad'); break; }
                const pay = earn(s, got.pay * (1 + f / 100));
                c.residuals += Math.round(got.pay * 0.01);
                fame(s, got.fame);
                if (got.need >= 65) G.unlock(s, 'big-break');
                G.note('🎬 You booked it!', `${got.name}: ${U.money(pay)}. (+${got.fame} fame)`, 'good');
                break;
            }
            // Painter
            case 'paint': c.works++; skillUp(c, 3); G.note('🖌️ Painted', `You finished a piece. ${c.works} unsold work${c.works > 1 ? 's' : ''} in the studio.`, 'good'); break;
            case 'exhibit': {
                const sold = Math.min(c.works, U.randInt(0, 2) + (f > 40 ? 1 : 0) + (c.skill > 60 ? 1 : 0) + (CR.connections(s) >= 10 ? 1 : 0));
                if (!sold) { G.adjust(s, 'happiness', -2); G.note('No sales', 'Lots of people said "interesting." Nobody bought. (-2 happiness)', 'bad'); break; }
                const each = 120 * (1 + c.skill / 20) * Math.pow(1 + f / 10, 1.6) * U.rand(0.7, 1.4) * boost(s);
                const total = earn(s, each * sold);
                c.works -= sold; fame(s, sold);
                G.note('🖼️ Sold!', `${sold} piece${sold > 1 ? 's' : ''} for ${U.money(total)}. (+${sold} fame)`, 'good');
                break;
            }
            // Musician
            case 'record': c.songs++; skillUp(c, 3); G.note('🎙️ New song', `Song #${c.songs} is done.`, 'good'); break;
            case 'gig': {
                const pay = earn(s, (100 + f * 40 * U.rand(0.6, 1.4)) * boost(s));
                c.followers += U.randInt(10, 60) + f * 10; fame(s, 1); G.adjust(s, 'socialLife', 5);
                G.note('🎸 Gig', `You played a set and made ${U.money(pay)}. (+1 fame, +5 social)`, 'good');
                break;
            }
            case 'release': {
                let fans = Math.round((Math.min(c.followers, 3000000) + 500) * U.rand(0.03, 0.15) * (1 + c.skill / 100) * room);
                let fm = U.randInt(1, 4);
                if (U.chance(0.03 + c.skill / 3000)) { fans += Math.round((50000 + Math.min(c.followers, 5000000)) * room); fm += 10; G.unlock(s, 'viral'); G.note('🔥 Your single blew up', 'It is in every video on the internet.', 'good'); }
                c.followers += fans; fame(s, fm);
                G.note('💿 Single released', `+${U.compact(fans)} fans. (+${fm} fame)`, 'good');
                break;
            }
            // Writer
            case 'write': {
                const gain = Math.round(U.rand(8, 15) * (1 + c.skill / 100));
                c.progress = Math.min(100, c.progress + gain); skillUp(c, 2);
                G.note('✍️ Writing', c.progress >= 100 ? 'The draft is done! Time to submit it.' : `Draft ${c.progress}% done.`, 'good');
                break;
            }
            case 'submit': {
                if (!U.chance(0.25 + c.skill / 150 + f / 200 + CR.connections(s) / 200)) { G.adjust(s, 'happiness', -4); G.note('Rejection letter', 'Another agent passed. Revise and try again. (-4 happiness)', 'bad'); break; }
                const adv = earn(s, 5000 * (1 + c.skill / 25) * (1 + f / 20) * boost(s));
                c.books.push({ royalty: Math.round(adv * 0.02) });
                const fm = U.randInt(5, 12);
                c.progress = 0; fame(s, fm);
                G.unlock(s, 'published');
                G.note('📚 Book deal!', `A publisher bought your book with a ${U.money(adv)} advance. Royalties will trickle in. (+${fm} fame)`, 'good');
                break;
            }
        }
        if (s.fame >= 80) G.unlock(s, 'famous');
        return true;
    };

    // ---- Monthly --------------------------------------------------------------------------
    CR.tick = (s, budget) => {
        const c = s.creative;
        // Close out this month's creative earnings: moves + the passive and fame lines the budget just paid.
        const E = s.creativeEarnings = s.creativeEarnings || { current: 0, history: [] };
        const paid = budget ? budget.lines.filter(l => l.key === 'creative' || l.key === 'fame').reduce((a, l) => a + l.amount, 0) : 0;
        if (c || E.current || paid) { E.history.push(E.current + paid); if (E.history.length > 12) E.history.shift(); }
        E.last = E.current + paid;
        E.current = 0;
        if (c) {
            c.months++;
            if (!c.active && s.fame > 0 && !s.publicist) fame(s, -2);
            c.active = false;
            // A friend from the club opens a door.
            const conn = CR.connections(s);
            if (conn >= 8 && U.chance(Math.min(0.35, conn / 100))) {
                const club = s.memberships.length ? D.ELITE_CLUBS[U.pick(s.memberships)].name : 'a gala';
                const doors = {
                    influencer: () => { const g = Math.round(5000 + c.followers * 0.05); c.followers += g; return `A member of ${club} with a huge following shared your page. +${U.compact(g)} followers.`; },
                    actor: () => { const pay = earn(s, 15000 + s.fame * 500); return `A producer you know from ${club} cast you in a small part without an audition. ${U.money(pay)}.`; },
                    painter: () => { const pay = earn(s, 8000 + s.fame * 800); return `A collector from ${club} bought a piece sight unseen. ${U.money(pay)}.`; },
                    musician: () => { const pay = earn(s, 5000 + s.fame * 300); return `You played a private party for a member of ${club}. ${U.money(pay)}.`; },
                    writer: () => { c.progress = Math.min(100, c.progress + 25); return `A famous author you met at ${club} read your draft and gave notes. (+25% draft)`; }
                };
                fame(s, 2);
                G.note('🤝 Connections', `${(doors[c.path] || doors.influencer)()} (+2 fame)`, 'good');
            }
        } else if (s.fame > 0 && !s.publicist) fame(s, -1);
        if (s.publicist) fame(s, 1);

        // Life as a famous person
        const f = s.fame;
        if (f >= 30 && U.chance(0.08)) { G.adjust(s, 'happiness', 5); G.note('Fan moment 🥹', 'A stranger told you your work got them through a hard year. (+5 happiness)', 'good'); }
        if (f >= 50 && U.chance(0.07)) { G.adjust(s, 'happiness', -6); G.note('Paparazzi 📸', 'Someone posted a blurry photo of you buying toilet paper. The comments were brutal. (-6 happiness)', 'bad'); }
        if (f >= 60 && U.chance(0.05)) { const g = earn(s, 500 + f * 30); G.note('Free stuff 🎁', `Brands keep sending you things. You resold the extras for ${U.money(g)}.`, 'good'); }
        if (f >= 75 && U.chance(0.04)) { const g = earn(s, 5000 + f * 300); fame(s, 3); G.note('Talk show 📺', `You were a guest on a late-night show. ${U.money(g)} appearance fee. (+3 fame)`, 'good'); }
    };
})(window.BG = window.BG || {});
