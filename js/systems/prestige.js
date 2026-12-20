/* Life at the top. High prestige (and fame) brings perks: people gush over you, send you free things, comp
   your dinners. How that feels depends on who you are: attention-lovers get a rush, private people get rattled.
   The flip side: friendships can start to feel hollow, especially if all your friends come from elite clubs
   and you have no everyday groups (and sometimes regardless). Your own therapy helps with that, and with stress. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules;
    const PR = BG.prestigeLife = {};
    const has = (s, ...ids) => ids.some(id => (s.persona || []).includes(id) || (s.found || []).includes(id));
    PR.lovesAttention = (s) => has(s, 'social', 'charming', 'competitive', 'partyanimal', 'ambitious');
    PR.private = (s) => has(s, 'homebody', 'anxious', 'loner', 'studious');
    PR.everyday = (s) => (s.groups || []).filter(id => D.GROUPS[id] && !D.GROUPS[id].needs).length;
    PR.level = (s) => Math.max(s.prestige || 0, (s.fame || 0) * 0.8);

    // ---- The good stuff ---------------------------------------------------------------------------------------
    const FANS = ['A whole restaurant turned around when you walked in. Someone asked you to sign a napkin.', 'Strangers at the airport recognized you and asked for selfies.', 'A magazine called you "the most interesting person in the room". Your phone has not stopped buzzing.', 'You got a standing ovation just for showing up to a charity gala.'];
    const FREEBIES = [['A designer sent you a whole wardrobe, "just because".', 4000], ['The new restaurant downtown refused to let you pay.', 600], ['A car company lent you their newest model for a year.', 9000], ['A resort comped your entire week "for the publicity".', 12000], ['Courtside seats appeared in your mailbox with a handwritten note.', 3000], ['A tech company sent you every gadget they make.', 2500]];
    const GUSH = ['A young founder told you that you were the reason they started a company.', 'Someone at the gala said meeting you was the highlight of their year.', 'A barista wrote "you inspire me" on your cup.', 'Your old teacher posted about how proud they are of you.'];
    PR.perks = (s) => {
        const lvl = PR.level(s);
        if (lvl < 40) return;
        const odds = Math.min(0.7, (lvl - 40) / 160); // about 0 at 40 prestige, ~37% a month at 100
        if (U.chance(odds)) {
            const r = Math.random();
            if (r < 0.4) {
                if (PR.lovesAttention(s)) { const h = U.randInt(5, 9); G.adjust(s, 'happiness', h); G.note('🤩 People are freaking out', `${U.pick(FANS)} You love this. (+${h} happiness)`, 'good'); }
                else if (PR.private(s)) { G.adjust(s, 'stress', 4); G.adjust(s, 'happiness', -2); G.note('📸 Too much attention', `${U.pick(FANS)} You just wanted a quiet day. (+4 stress, -2 happiness)`, 'info'); }
                else { G.adjust(s, 'happiness', 3); G.note('🌟 Recognized', `${U.pick(FANS)} A little surreal, honestly. (+3 happiness)`, 'good'); }
            } else if (r < 0.75) {
                const [txt, val] = U.pick(FREEBIES), worth = Math.round(val * (1 + lvl / 50));
                s.cash += worth; G.adjust(s, 'happiness', 3);
                s.freebies = (s.freebies || 0) + worth;
                G.note('🎁 Free stuff', `${txt} (Worth about ${U.money(worth)} you didn't have to spend. +3 happiness)`, 'good');
            } else {
                G.adjust(s, 'happiness', 4); G.adjust(s, 'socialLife', 3);
                G.note('💬 Someone gushed over you', `${U.pick(GUSH)} (+4 happiness, +3 social)`, 'good');
            }
        }
    };

    // ---- The hollow part ------------------------------------------------------------------------------------------
    const HOLLOW = ['A "friend" from the club asked you to invest in their nephew\'s startup. Again.', 'You overheard two people at the gala calculating how much you\'re worth.', 'Your birthday party was packed, but you couldn\'t name one person who would help you move.', 'An old friend only called because they needed a loan.', 'Everyone laughs at your jokes. Even the bad ones. Especially the bad ones.', 'You realized you haven\'t had a real conversation in weeks.'];
    PR.hollowOdds = (s) => {
        const lvl = PR.level(s);
        if (lvl < 50) return 0;
        const base = (lvl - 50) / 650; // up to ~8%/mo at 100
        const noGroups = PR.everyday(s) === 0 ? 1.8 : 1; // elite-only social life is the worst for this
        const therapy = s.therapyPlan ? 0.4 : 1;
        return base * noGroups * therapy * (s.partner && s.partner.status === 'married' ? 0.8 : 1);
    };
    PR.hollow = (s) => {
        if (!U.chance(PR.hollowOdds(s))) return;
        s.hollow = U.clamp((s.hollow || 0) + 1, 0, 6);
        G.adjust(s, 'socialLife', -8); G.adjust(s, 'happiness', -5);
        const tip = PR.everyday(s) === 0 ? ' Everyone you know is from the clubs. An everyday group (Society tab) might help, or talking to a therapist.' : ' Talking it through with a therapist could help.';
        G.note('🥀 Friendships feel hollow', `${U.pick(HOLLOW)} Do they like you, or your money?${tip} (-8 social, -5 happiness)`, 'bad');
    };
    // Lingering hollowness weighs on you until you deal with it.
    PR.weight = (s) => { if (s.hollow) { G.adjust(s, 'happiness', -Math.min(3, s.hollow * 0.5)); if (s.month % 6 === 0) s.hollow = Math.max(0, s.hollow - 1); } };

    // ---- Your own therapy (not family therapy) ------------------------------------------------------------------------
    PR.sessionCost = (s) => R.netWorth(s) >= 10e6 ? 600 : 200;
    PR.planCost = (s) => R.netWorth(s) >= 10e6 ? 2400 : 700;
    PR.session = (s) => {
        const cost = PR.sessionCost(s);
        if (s.monthly.therapy) { G.note('Already went', 'One extra session a month is plenty. A weekly plan works better for ongoing stuff.', 'info'); return false; }
        if (s.cash < cost) { G.note('Not enough cash', `A session costs ${U.money(cost)}.`, 'bad'); return false; }
        s.cash -= cost; s.monthly.therapy = true;
        const healed = s.hollow > 0;
        s.hollow = Math.max(0, (s.hollow || 0) - 2);
        G.adjust(s, 'stress', -10); G.adjust(s, 'happiness', 6); BG.upbringing.addWisdom(s, 0.5);
        if (BG.legacy && BG.legacy.relieve) BG.legacy.relieve(s, 4);
        G.note('🛋️ Therapy', `${healed ? 'You talked about the people around you, and which friendships are real. You feel steadier.' : U.pick(['You talked through what has been weighing on you. You feel lighter.', 'Your therapist asked one question that rearranged your whole week.', 'You cried a little. It helped a lot.'])} (-10 stress, +6 happiness)`, 'good');
        G.unlock(s, 'therapy');
        return true;
    };
    PR.togglePlan = (s) => {
        s.therapyPlan = !s.therapyPlan;
        G.note(s.therapyPlan ? '🛋️ Weekly therapy' : 'Therapy paused', s.therapyPlan ? `A standing weekly session (${U.money(PR.planCost(s))}/mo): stress keeps dropping, hollow moments come less often and fade faster.` : 'You stopped your weekly sessions. You can restart anytime.', 'info');
        if (s.therapyPlan) G.unlock(s, 'therapy');
        return true;
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.therapyPlan && (!s.stage || s.stage === 'adult')) { const amt = -PR.planCost(s); b.lines.push({ key: 'therapy', label: '🛋️ Weekly therapy', amount: amt }); b.toCash += amt; b.net += amt; }
        return b;
    };
    PR.tick = (s) => {
        PR.perks(s); PR.hollow(s); PR.weight(s);
        if (s.therapyPlan) { G.adjust(s, 'stress', -4); G.adjust(s, 'happiness', 2); if (s.hollow && U.chance(0.5)) s.hollow--; }
    };
    const st = BG.society.tick;
    BG.society.tick = (s) => { st(s); PR.tick(s); };
    D.ACHIEVEMENTS.push({ id: 'therapy', icon: '🛋️', title: 'Doing the Work', desc: 'Go to your own therapy.' });
})(window.BG = window.BG || {});

// ---- Screen -------------------------------------------------------------------------------------------------------------
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views, PR = BG.prestigeLife;
    const { btn, card, pill, meter } = V.helpers;
    PR.therapyRow = (s) => `<div class="row wrap">${btn('therapy-session', `🛋️ Your own therapy session (${U.money(PR.sessionCost(s))})`, { disabled: !!s.monthly.therapy })}${btn('therapy-plan', s.therapyPlan ? `🛋️ Weekly therapy: ON (${U.money(PR.planCost(s))}/mo)` : `🗓️ Start weekly therapy (${U.money(PR.planCost(s))}/mo)`, { kind: s.therapyPlan ? 'good' : '' })}</div>`;
    PR.card = (s) => {
        const lvl = PR.level(s);
        if (lvl < 30 && !s.hollow) return '';
        const you = PR.lovesAttention(s) ? 'You love the spotlight: the attention gives you a rush.' : PR.private(s) ? "You're a private person: the attention can rattle you." : 'The attention is a little surreal, but fine.';
        const groups = PR.everyday(s);
        return card('🌟 Life at the top', `<p class="muted">The higher your prestige and fame, the more often strangers gush over you, brands send free things, and restaurants won't let you pay. ${you}</p>
            <div class="kv-grid"><div class="stat-tile"><span class="stat-label">Perks chance</span><strong class="stat-value">${Math.round(U.clamp((lvl - 40) / 160, 0, 0.7) * 100)}%/mo</strong><span class="stat-sub">${s.freebies ? `${U.money(s.freebies)} in free stuff so far` : 'grows with prestige'}</span></div>
            <div class="stat-tile"><span class="stat-label">Hollow friendships risk</span><strong class="stat-value">${Math.round(PR.hollowOdds(s) * 100)}%/mo</strong><span class="stat-sub">${groups ? `${groups} everyday group${groups > 1 ? 's' : ''} keep you grounded` : 'no everyday groups: higher risk'}</span></div></div>
            ${s.hollow ? `<label>Feeling hollow <b>${s.hollow}/6</b></label>${meter(s.hollow / 6 * 100, { tone: 'bad' })}` : ''}
            <p class="muted small">Everyday groups (D&D, a running club, a choir...) and your own therapy lower the risk. Therapy also takes the edge off stress.</p>
            ${PR.therapyRow(s)}`);
    };
    const society = V.society;
    V.society = (s) => PR.card(s) + society(s);
})(window.BG = window.BG || {});

// ---- Renown: what prestige turns into once it's maxed out -------------------------------------------------------------
// Prestige stops at 100. Anything you earn past that (a new toy, a big gift, another club) becomes renown instead,
// which has no ceiling. Renown makes the perks of fame stronger and unlocks milestones.
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, PR = BG.prestigeLife;
    D.RENOWN_MILESTONES = [
        { at: 10, icon: '📰', name: 'Magazine cover', text: 'You made the cover of a big business magazine: "The Unstoppable".', happy: 8, fame: 2 },
        { at: 25, icon: '🎤', name: 'Commencement speaker', text: 'A famous university asked you to give the graduation speech. Clips of it went viral.', happy: 10, fame: 3, image: 4 },
        { at: 50, icon: '🎬', name: 'A biopic', text: 'A studio is making a movie about your life. You get a say in who plays you.', happy: 15, fame: 5 },
        { at: 100, icon: '🗿', name: 'A statue in your hometown', text: 'Your hometown unveiled a bronze statue of you. It is slightly more handsome than you.', happy: 15, fame: 4, image: 5 },
        { at: 200, icon: '📖', name: 'In the history books', text: 'Schoolkids now learn about you. There is a word for "doing it your way" that is just your last name.', happy: 20, fame: 6, image: 5 }
    ];
    PR.renown = (s) => s.renown || 0;
    PR.renownTitle = (r) => r >= 200 ? 'Legend' : r >= 100 ? 'Icon' : r >= 50 ? 'Household name' : r >= 25 ? 'Notable' : r > 0 ? 'Rising' : '';
    PR.nextMilestone = (s) => D.RENOWN_MILESTONES.find(m => PR.renown(s) < m.at);
    const adjust = G.adjust;
    G.adjust = (s, key, delta) => {
        if (key !== 'prestige' || !(delta > 0) || (s.prestige || 0) + delta <= 100) return adjust(s, key, delta);
        const room = Math.max(0, 100 - (s.prestige || 0));
        if (room) adjust(s, key, room);
        if ((s.prestige || 0) < 100) return; // capped by wealth, not maxed: that's a different ceiling
        const extra = Math.round(delta - room);
        if (extra <= 0) return;
        s.renown = PR.renown(s) + extra;
        if (extra >= 3) G.note('✨ Renown', `Your prestige is already maxed, so this counts as renown: +${extra} (now ${s.renown}${PR.renownTitle(s.renown) ? `, ${PR.renownTitle(s.renown)}` : ''}). Renown makes the perks of fame stronger and has no ceiling.`, 'good');
        for (const m of D.RENOWN_MILESTONES) if (s.renown >= m.at && !(s.renownHit || []).includes(m.at)) {
            s.renownHit = [...(s.renownHit || []), m.at];
            G.adjust(s, 'happiness', m.happy); if (m.fame) G.adjust(s, 'fame', m.fame); if (m.image) s.publicImage = U.clamp((s.publicImage ?? 60) + m.image, 0, 100);
            G.note(`${m.icon} ${m.name}`, `${m.text} (+${m.happy} happiness${m.fame ? `, +${m.fame} fame` : ''})`, 'good');
            if (m.at >= 100) G.unlock(s, 'legend');
        }
    };
    // Renown pushes the good side of fame further: more freebies and fan moments, a steadier public image.
    const level = PR.level;
    PR.level = (s) => level(s) + Math.min(60, PR.renown(s) * 0.4);
    const tick = PR.tick;
    PR.tick = (s) => { tick(s); const r = PR.renown(s); if (r >= 25 && (s.publicImage ?? 60) < 55 + Math.min(25, r / 8)) s.publicImage = U.clamp((s.publicImage ?? 60) + 0.5, 0, 100); };
    // Hollow friendships don't get worse just from renown.
    const hollowOdds = PR.hollowOdds;
    PR.hollowOdds = (s) => { const keep = s.renown; s.renown = 0; const o = hollowOdds(s); s.renown = keep; return o; };
    D.ACHIEVEMENTS.push({ id: 'legend', icon: '🗿', title: 'Living Legend', desc: 'Reach 100 renown (prestige earned past the max).' });
    BG.state.fixups.push((s) => { if (s.renown === undefined) s.renown = 0; });

    const V = BG.views;
    PR.renownBox = (s) => {
        const r = PR.renown(s), next = PR.nextMilestone(s);
        if ((s.prestige || 0) < 100 && !r) return `<small class="muted">✨ Once prestige hits 100%, anything past it turns into <b>renown</b>, which has no ceiling.</small>`;
        return `<div class="stat-tile"><span class="stat-label">✨ Renown</span><strong class="stat-value">${r}${PR.renownTitle(r) ? ` · ${PR.renownTitle(r)}` : ''}</strong><span class="stat-sub">${next ? `next: ${next.icon} ${next.name} at ${next.at}` : 'every milestone reached'}</span></div>
            <small>Prestige is maxed, so new prestige (toys, gifts, clubs, naming) becomes renown. Renown raises your perks chance (fan moments, free stuff) and keeps your public image up.</small>`;
    };
    // Lower the perks chance cap so renown has room to matter.
    const card = PR.card;
    PR.card = (s) => card(s).replace(/(<p class="muted small">Everyday groups)/, `${PR.renownBox(s)}$1`);
})(window.BG = window.BG || {});
