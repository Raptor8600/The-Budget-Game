/* Family background: what you pick up from growing up around your parents' work.
   Nobody sits you down and teaches it. You just hear the dinner-table talk for years, and some of it sticks.
   - Exposure builds every month you live with a parent, faster when you're close. A parent who died or
     left early rubs off less. Starting a life as an adult gives you a smaller, assumed version.
   - Effects are small on purpose: a little skill drift as a kid, a head start in matching careers
     (aptitudes) when you grow up, and a few quiet lifelong nudges (fewer break-ins with a cop parent,
     smaller lawsuit settlements with a lawyer parent, getting sick a little less with a nurse parent...).
   - Most backgrounds carry a small downside too. Some give the family a little local reputation (prestige).
   - Shown on the Family tab (Life tab for adults) as "What you picked up at home"; otherwise it only shows up as an
     occasional line when it kicks in. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, UB = BG.upbringing, CH = BG.childhood, V = BG.views;
    const BK = BG.background = {};
    const age = (s) => U.age(s.month, s);
    const adult = (s) => !s.stage || s.stage === 'adult';

    // ---- Backgrounds -------------------------------------------------------------------------------------
    // skill: kid skill drift per month at full exposure. apt: aptitude points at 18 at full exposure.
    // rep: prestige from how people see the family. up/down: what the Family tab says.
    BK.TAGS = {
        business: { icon: '📊', name: 'Business at the dinner table', skill: { business: 0.05, drive: 0.02 }, apt: { business: 14 }, up: 'You think in deals and margins without trying.', down: 'Work stress follows you home, like it did for them.',
            lines: ['In a meeting, you knew exactly when to stop talking. You\'ve watched it done a thousand times.', 'You read a contract and spotted the bad clause in a minute. Dinner-table training.'] },
        law: { icon: '⚖️', name: 'Raised by a lawyer', skill: { smarts: 0.03, social: 0.02 }, apt: { law: 14 }, up: 'You know your rights, and lawsuits cost you less.', down: 'You win arguments with your partner. That\'s not always a win.',
            lines: ['A landlord tried to keep your deposit. You quoted the statute. You got it back.', 'Someone threatened to sue you. You calmly asked them to put it in writing. They didn\'t.'] },
        money: { icon: '🧮', name: 'Grew up around money people', skill: { business: 0.03, smarts: 0.02 }, apt: { accounting: 14, business: 4 }, up: 'You catch fees and bad deals before they catch you.', down: 'Spending on yourself comes with a little guilt.',
            lines: ['You found a ${n} fee buried in a bill and got it refunded. You could hear your parent cheering.', 'You negotiated a lower rate on a bill in one phone call: ${n} saved.'] },
        medical: { icon: '🩺', name: 'Medical family', skill: { smarts: 0.03 }, apt: { medicine: 12, care: 6 }, up: 'You notice warning signs early and get sick a little less.', down: 'You worry about every cough.',
            lines: ['You noticed a friend\'s symptoms and made them see a doctor. They\'re glad they did.', 'You cleaned and wrapped a cut like a pro. Years of watching.'] },
        teach: { icon: '🍎', name: 'Raised by a teacher', skill: { smarts: 0.04, drive: 0.02 }, apt: { writing: 6, care: 6 }, grades: true, up: 'Good study habits stuck: a little better grades, and you keep learning.', down: null,
            lines: ['You explained something to a coworker so clearly they finally got it.', 'You read before bed every night. You never questioned why.'] },
        cop: { icon: '🚓', name: 'A cop\'s kid', skill: { athletic: 0.03, social: 0.01 }, apt: { service: 12 }, defense: 10, rob: 0.75, rep: 2, up: 'You can handle yourself, you lock up right, and break-ins are less likely.', down: 'Some people are a little guarded around you.',
            lines: ['You noticed someone casing the parking lot and moved your car. Habit.', 'You always sit facing the door. You never thought about why.'] },
        military: { icon: '🎖️', name: 'Military family', skill: { athletic: 0.03, drive: 0.03 }, apt: { service: 10 }, defense: 8, rob: 0.85, rep: 3, calm: true, up: 'Disciplined, steady under stress, and people respect the family\'s service.', down: 'You\'re a little rigid, and new places never feel like home for long.',
            lines: ['You were up at 0600 on a Saturday without an alarm. You blame your parent.', 'A crisis hit at work. Everyone panicked except you.'] },
        trades: { icon: '🔧', name: 'Grew up in the trades', skill: { drive: 0.03, athletic: 0.02 }, apt: {}, fixer: true, up: 'You fix things yourself instead of paying someone.', down: null,
            lines: ['The {thing} broke. You fixed it in 20 minutes and saved ${n}.', 'A repair shop quoted you ${n}. You did it yourself on a Sunday.'] },
        tech: { icon: '💻', name: 'Tech household', skill: { smarts: 0.04 }, apt: { tech: 14 }, up: 'Computers just make sense to you.', down: null,
            lines: ['You fixed the office printer. Everyone treats you like a wizard now.', 'You automated a boring task at work in an afternoon.'] },
        politics: { icon: '🏛️', name: 'Grew up around power', skill: { social: 0.05 }, apt: { politics: 14, law: 4 }, charm: 2, up: 'A little extra charisma, and politics comes naturally.', down: 'You care a little too much what people think.',
            lines: ['You worked a room at a party and left with three new contacts.', 'You remembered everyone\'s name. People noticed.'] },
        creative: { icon: '🎨', name: 'Creative family', skill: { creative: 0.06 }, apt: { art: 8, music: 6, acting: 6 }, up: 'You grew up around art: creative skills come easier.', down: 'Pressure to be special: an ordinary life can sting.',
            lines: ['You sketched something on a napkin and a stranger asked to buy it.', 'You hummed a melody all day. It might be a song.'] },
        scrappy: { icon: '💪', name: 'Grew up getting by', skill: { drive: 0.05 }, apt: {}, calm: true, up: 'You know how to work, stretch a dollar and stay calm when things go wrong.', down: 'When money runs low, the old fear comes back.',
            lines: ['Everyone panicked when the budget got cut. You\'ve lived on less. You were fine.', 'You made a week of meals for $30. Your coworkers asked for the recipes.'] },
        oldmoney: { icon: '🏛️', name: 'Old money', skill: { social: 0.04, business: 0.02 }, apt: { business: 8 }, rep: 2, up: 'You know how to move in rich circles.', down: 'You never really learned what things cost.',
            lines: ['You knew which fork to use. Someone at the table noticed.', 'A family friend made one phone call for you. Doors opened.'] },
        community: { icon: '🤝', name: 'A family people trust', skill: { social: 0.03 }, apt: { care: 8 }, rep: 2, up: 'Your family name means something locally.', down: null,
            lines: ['Someone recognized your last name and smiled. "Your family helped mine when we needed it."', 'A neighbor from your hometown still asks about your parents every time they see you.'] }
    };
    // Parent jobs to backgrounds (a job can teach a couple of things).
    BK.JOBS = {
        'Cashier': ['scrappy'], 'Home health aide': ['scrappy', 'medical'], 'Dishwasher': ['scrappy'], 'Warehouse picker': ['scrappy'], 'Between jobs': ['scrappy'],
        'Truck driver': ['trades'], 'Electrician': ['trades'], 'Nursing assistant': ['medical'], 'Mechanic': ['trades'], 'Retail manager': ['business'], 'Line cook': ['scrappy'],
        'Teacher': ['teach', 'community'], 'Nurse': ['medical', 'community'], 'Accountant': ['money'], 'Police officer': ['cop'], 'IT support': ['tech'], 'Pharmacist': ['medical'],
        'Software engineer': ['tech'], 'Dentist': ['medical'], 'Engineer': ['tech', 'trades'], 'Marketing director': ['business', 'creative'], 'Lawyer': ['law'],
        'Surgeon': ['medical'], 'Partner at a law firm': ['law', 'politics'], 'Company VP': ['business'], 'Real estate developer': ['business', 'money'], 'Hedge fund manager': ['money', 'business'],
        'Heir to the family fortune': ['oldmoney'], 'Chair of the family company': ['business', 'oldmoney'], 'Philanthropist': ['oldmoney', 'community', 'politics'], 'Private equity founder': ['business', 'money'],
        'Army sergeant': ['military'], 'Marine': ['military'], 'Navy sailor': ['military'], 'Coast Guard petty officer': ['military', 'community'], 'Army officer': ['military'], 'Air Force officer': ['military', 'tech'], 'Navy officer': ['military'], 'Space Force officer': ['military', 'tech']
    };
    BK.FULL = 120; // close-months of exposure for the full effect (about 10 years)

    BK.state = (s) => (s.bg = s.bg || { exp: {}, applied: false });
    BK.level = (s, tag) => U.clamp(((s.bg && s.bg.exp[tag]) || 0) / BK.FULL, 0, 1);
    BK.tags = (s) => Object.keys(BK.TAGS).filter(t => BK.level(s, t) >= 0.15).sort((a, b) => BK.level(s, b) - BK.level(s, a));
    BK.tagsOfParent = (s, p) => [...(BK.JOBS[p.job] || []), ...(p === (s.family && s.family.parents[0]) && s.family.celeb ? ['creative'] : [])];
    // How much a parent rubs off this month: closeness, and whether you live with them.
    BK.weight = (s, p) => {
        const f = s.family; if (!p.alive || p.isFormerSelf) return 0;
        let w = 0.35 + 0.65 * U.clamp((p.bond ?? 60) / 100, 0, 1);
        if (!f.together && f.parents.length > 1) { const i = f.parents.indexOf(p), c = f.custody; w *= (c === i || c === p.id || c === p.role || c === ['a', 'b'][i]) ? 1 : (c == null || c === 'split' || c === 'shared') ? 0.75 : 0.4; }
        if (p.deployed > 0) w *= 0.5;
        return w;
    };
    BK.kidTick = (s) => {
        const f = s.family, k = s.kid; if (!f || !k || age(s) < 3) return;
        const st = BK.state(s), got = {};
        for (const p of f.parents) { const w = BK.weight(s, p); if (!w) continue; for (const t of BK.tagsOfParent(s, p)) got[t] = Math.max(got[t] || 0, w); }
        for (const [t, w] of Object.entries(got)) {
            st.exp[t] = Math.min(BK.FULL * 1.2, (st.exp[t] || 0) + w);
            const T = BK.TAGS[t], lv = BK.level(s, t);
            if (k.skills) for (const [n, v] of Object.entries(T.skill || {})) if (k.skills[n] != null) k.skills[n] = U.clamp(k.skills[n] + v * (0.4 + lv), 0, 100);
            if (T.grades && age(s) >= 6 && k.gpa) k.gpa = Math.min(4, Math.round((k.gpa + 0.006 * lv) * 1000) / 1000);
        }
    };
    // Starting a life as an adult: assume you grew up with these parents (a bit weaker).
    BK.seed = (s) => {
        const f = s.family, st = BK.state(s); if (!f || Object.keys(st.exp).length) return;
        for (const p of f.parents) for (const t of BK.tagsOfParent(s, p)) st.exp[t] = Math.max(st.exp[t] || 0, BK.FULL * 0.6);
    };
    // Turning 18: the head start lands.
    BK.apply = (s) => {
        const st = BK.state(s); if (st.applied) return; st.applied = true;
        const tags = BK.tags(s); if (!tags.length) return;
        let rep = 0;
        for (const t of tags) {
            const T = BK.TAGS[t], lv = BK.level(s, t);
            for (const [a, n] of Object.entries(T.apt || {})) UB.addApt(s, a, Math.round(n * lv));
            if (T.defense) s.defense = Math.min(60, (s.defense || 0) + T.defense * lv);
            rep = Math.max(rep, (T.rep || 0) * lv);
        }
        if (rep >= 0.5) s.prestige = U.clamp((s.prestige || 0) + Math.round(rep), 0, 100);
    };

    // ---- Lifelong nudges (read by other systems) ----------------------------------------------------------
    const best = (s, key) => BK.tags(s).reduce((m, t) => BK.TAGS[t][key] ? Math.min(m, 1 - (1 - BK.TAGS[t][key]) * BK.level(s, t)) : m, 1);
    BK.robMult = (s) => best(s, 'rob');                                          // security.js: break-in chance
    BK.sickMult = (s) => 1 - 0.1 * BK.level(s, 'medical');                       // life.js: chance of getting sick
    if (BG.liability) { const LI = BG.liability, dm = LI.damageMult; LI.damageMult = (s, ...r) => dm(s, ...r) * (1 - 0.08 * BK.level(s, 'law')); }
    if (BG.romance && BG.romance.attractParts) {
        const RO = BG.romance, parts = RO.attractParts;
        RO.attractParts = (s, ...r) => {
            const out = parts(s, ...r);
            if (BK.level(s, 'politics') >= 0.4) out.push(['🎙️ Natural charisma', Math.round(2 * BK.level(s, 'politics'))]);
            if (BK.level(s, 'military') >= 0.6) out.push(['🎖️ A little rigid', -1]);
            return out;
        };
    }
    // Kid in trouble with a lawyer parent you grew up with: a better story (parentjobs.js handles getting out).

    // Adult months: small upsides and downsides, now and then.
    BK.adultTick = (s) => {
        if (!adult(s) || !s.bg) return;
        if (!s.bg.applied) BK.apply(s);
        const lv = (t) => BK.level(s, t), say = (t, tone = 'good') => { const T = BK.TAGS[t]; return (x) => G.note(`${T.icon} ${T.name}`, x, tone); };
        const n = () => U.randInt(4, 18) * 25;
        // Upsides with money attached
        if (lv('trades') && U.chance(0.012 * lv('trades'))) { const amt = n() + 100; s.cash += amt; say('trades')(U.pick(BK.TAGS.trades.lines).replace('{thing}', U.pick(['dishwasher', 'car', 'garbage disposal', 'washing machine', 'light fixture'])).replace('{n}', U.money(amt).slice(1))); }
        if (lv('money') && U.chance(0.01 * lv('money'))) { const amt = n(); s.cash += amt; say('money')(U.pick(BK.TAGS.money.lines).replace('{n}', U.money(amt).slice(1))); }
        // Quiet lines for the rest
        for (const t of ['business', 'law', 'medical', 'teach', 'cop', 'military', 'tech', 'politics', 'creative', 'scrappy', 'oldmoney', 'community'])
            if (lv(t) && U.chance(0.004 * lv(t))) { say(t, 'info')(U.pick(BK.TAGS[t].lines)); if (t === 'teach') UB.addWisdom(s, 1); break; }
        // Steadiness under stress
        if ((lv('military') || lv('scrappy')) && s.stress > 50 && U.chance(0.3 * Math.max(lv('military'), lv('scrappy')))) G.adjust(s, 'stress', -1);
        // Downsides
        if (lv('business') && s.income > 0 && U.chance(0.08 * lv('business'))) G.adjust(s, 'stress', 1);
        if (lv('medical') && U.chance(0.04 * lv('medical'))) G.adjust(s, 'stress', 1);
        if (lv('politics') && U.chance(0.04 * lv('politics'))) G.adjust(s, 'stress', 1);
        if (lv('law') && s.partner && typeof s.partner.score === 'number' && U.chance(0.1 * lv('law'))) s.partner.score = U.clamp(s.partner.score - 0.5, 0, 100);
        if (lv('money') && s.lifestyle === 'lavish' && U.chance(0.08 * lv('money'))) G.adjust(s, 'happiness', -1);
        if (lv('scrappy') && s.cash < 1500 && U.chance(0.25 * lv('scrappy'))) G.adjust(s, 'stress', 2);
        if (lv('oldmoney') && s.cash < 5000 && U.chance(0.2 * lv('oldmoney'))) G.adjust(s, 'happiness', -1);
        if (lv('creative') && (s.fame || 0) < 10 && age(s) >= 24 && age(s) <= 40 && s.month - (s.bg.ordinary || -999) > 60 && U.chance(0.006 * lv('creative'))) { s.bg.ordinary = s.month; G.adjust(s, 'happiness', -3); G.note('🎨 An ordinary life', 'Your family always expected you\'d do something special. Some days, a normal job feels like letting them down.', 'info'); }
    };

    // ---- Wiring ----------------------------------------------------------------------------------------------
    { const tick = CH.tick; CH.tick = (s, ...r) => { const out = tick(s, ...r); try { if (s.stage === 'child') BK.kidTick(s); } catch (e) { console.error('background', e); } return out; }; }
    { const ba = CH.becomeAdult; CH.becomeAdult = (s, ...r) => { const out = ba(s, ...r); try { BK.apply(s); } catch (e) { console.error('background', e); } return out; }; }
    { const sa = UB.startAt; UB.startAt = (s, ...r) => { const out = sa(s, ...r); try { if (adult(s)) { BK.seed(s); BK.apply(s); } } catch (e) { console.error('background', e); } return out; }; }
    if (BG.professions && BG.professions.tick) { const pt = BG.professions.tick; BG.professions.tick = (s, ...r) => { const out = pt(s, ...r); try { BK.adultTick(s); } catch (e) { console.error('background', e); } return out; }; }

    // ---- Family tab ------------------------------------------------------------------------------------------
    BK.card = (s) => {
        const tags = BK.tags(s); if (!tags.length || !V || !V.helpers) return '';
        const { card, esc } = V.helpers;
        const word = (lv) => lv >= 0.8 ? 'deep' : lv >= 0.45 ? 'some' : 'a little';
        const rows = tags.map(t => { const T = BK.TAGS[t]; return `<li>${T.icon} <b>${esc(T.name)}</b> <small class="muted">(${word(BK.level(s, t))})</small><br><small>${esc(T.up)}${T.down ? ` <span class="muted">Downside: ${esc(T.down)}</span>` : ''}</small></li>`; }).join('');
        return card('🏡 What you picked up at home', `<p class="muted small">${adult(s) ? 'Nobody taught you these on purpose. You grew up around them.' : 'You\'re soaking this up just by being around. The closer you are to a parent, the more rubs off.'}</p><ul class="plain">${rows}</ul>`);
    };
    if (V && V.family) { const fam = V.family; V.family = (s, ...r) => fam(s, ...r) + BK.card(s); }
    if (V && V.life) { const life = V.life; V.life = (s, ...r) => life(s, ...r) + (adult(s) ? BK.card(s) : ''); } // adults have no Family tab
})(window.BG = window.BG || {});
