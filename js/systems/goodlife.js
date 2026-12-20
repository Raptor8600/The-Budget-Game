/* A good life, not a rich one. Money isn't the only way to "win."
   Every month you're content (happy enough, not stressed out, with people around you, and not grinding a
   startup or living lavishly), it counts toward a quiet ladder: Content, Settled, Rooted, Well-lived, A life
   well lived. A steady streak brings perks you can't buy: small simple pleasures (morning coffee on the porch,
   the block party, teaching a kid to ride a bike), a little more happiness and less stress each month, better
   health, and a closer partner. Your net worth doesn't matter here, but simple pleasures feel different on
   a yacht, so they need a life that isn't lavish. You can also choose a four-day week: less pay, more life.
   Also here: achievements for the luck of the draw (born royal, a famous parent, the favorite child, old
   money, billionaires, red hair...), and the Trophies tab grouped by kind. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, R = BG.rules, F = BG.family, CH = BG.childhood;
    const GL = BG.goodlife = {};
    const age = (s) => U.age(s.month, s);
    const esc = U.esc;
    const say = (t, x, tone = 'good') => { G.note(t, x, tone); return true; };

    GL.TIERS = [
        [12, '🌱', 'Content', 'A year of a life that feels like enough.'],
        [60, '🌿', 'Settled', 'Five years of good, ordinary days.'],
        [120, '🌳', 'Rooted', 'Ten years. People know your name around here.'],
        [240, '🏡', 'Well-lived', 'Twenty years of a life you actually like.'],
        [420, '🕊️', 'A life well lived', 'Thirty-five years. Whatever the bank says, you won.']
    ];
    GL.state = (s) => (s.goodLife = s.goodLife || { months: 0, streak: 0, best: 0, moments: 0, fav: [], tier: -1 });
    GL.tier = (s) => { const g = GL.state(s); let t = -1; GL.TIERS.forEach(([m], i) => { if (g.months >= m) t = i; }); return t; };
    // What's in the way of contentment this month (empty = content).
    GL.blockers = (s) => {
        const b = [];
        if (s.happiness < 55) b.push('happiness under 55%');
        if ((s.stress || 0) > 45) b.push('stress over 45%');
        if ((s.socialLife || 0) < 40) b.push('social life under 40%');
        if (s.venture) b.push('running a startup');
        if (s.lifestyle === 'lavish') b.push('a lavish lifestyle');
        if (s.health === 'Sick') b.push('being sick');
        return b;
    };
    GL.content = (s) => !GL.blockers(s).length;

    // ---- Simple pleasures: only for a content, unhurried life ----
    const P = (when, icon, text, o = {}) => ({ when, icon, text, ...o });
    GL.PLEASURES = [
        P(() => true, '☕', 'Coffee on the front step while the street woke up. Nowhere to be for an hour.'),
        P(() => true, '🌅', 'You caught the sunset on the walk home and just stood there until it was over.'),
        P(() => true, '🍝', 'You made your grandmother\'s recipe from memory. It tasted exactly right.'),
        P(() => true, '📚', 'A whole Sunday with a book. You finished it and immediately started it over.'),
        P(() => true, '🧑‍🍳', 'The person at the bakery started your order as soon as you walked in. You\'re a regular now.'),
        P(() => true, '🌧️', 'Rain on the windows, soup on the stove, nothing on the calendar.'),
        P(() => true, '🎣', 'A morning at the lake. You didn\'t catch anything. It was perfect anyway.'),
        P(() => true, '🏘️', 'The block party: someone brought a grill, someone brought a guitar, the kids ran wild until dark.', { social: 3 }),
        P(() => true, '🌻', 'You grew tomatoes this year. Ugly, lumpy, the best you\'ve ever eaten.'),
        P(() => true, '🎳', 'League night. Your team is terrible. Nobody cares. Best night of the week.', { social: 3 }),
        P(() => true, '🛠️', 'You fixed the wobbly table yourself. It took all afternoon and you are unreasonably proud.'),
        P(() => true, '🌌', 'You drove out past the city lights and lay on the hood looking at stars.'),
        P((s) => (s.oldFriends || []).some(f => f.alive !== false && !f.away), '📞', 'An old friend called just to talk. Two hours went by.', { social: 4 }),
        P((s) => s.partner && ['dating', 'engaged', 'married'].includes(s.partner.status), '💞', 'A slow Saturday with {partner}: pancakes, a walk, a nap. Nothing special. Everything special.', { partner: 3 }),
        P((s) => s.partner && s.partner.status === 'married', '💃', 'You and {partner} danced in the kitchen to a song from when you met.', { partner: 3 }),
        P((s) => (s.children || []).some(c => c.age >= 4 && c.age <= 9), '🚲', 'You taught {kid} to ride a bike. The moment you let go and they didn\'t notice: you\'ll remember that.', { kids: 4 }),
        P((s) => (s.children || []).some(c => c.age >= 2 && c.age <= 12), '🏕️', 'A blanket fort in the living room with {kid}. You slept in it. Your back has opinions.', { kids: 4 }),
        P((s) => (s.children || []).some(c => c.age >= 13), '🚗', 'A long drive with {kid}. Somewhere around the second hour, they actually started talking.', { kids: 4 }),
        P((s) => (s.pets || []).length > 0, '🐾', '{pet} fell asleep on your feet. You didn\'t move for an hour.'),
        P((s) => age(s) >= 55, '🪑', 'You sat on the porch and waved at everyone who walked by. Most of them waved back.'),
        P((s) => age(s) >= 60 && (s.children || []).some(c => c.age >= 25), '👵', 'The grandkids visited and broke something. Worth it.'),
        P((s) => s.family && s.family.parents && s.family.parents.some(p => p.alive), '🏠', 'Sunday dinner at your parents\'. Same table, same arguments, same pie.')
    ];
    GL.pleasure = (s) => {
        const opts = GL.PLEASURES.filter(p => p.when(s)); if (!opts.length) return;
        const p = U.pick(opts), g = GL.state(s);
        const kid = (s.children || []).filter(c => c.alive !== false)[0], pet = (s.pets || [])[0];
        const text = p.text.replace('{partner}', s.partner ? esc(s.partner.name) : 'your partner').replace('{kid}', kid ? esc(kid.name) : 'your kid').replace('{pet}', pet ? esc(pet.name) : 'Your pet');
        const hap = U.randInt(3, 6);
        G.adjust(s, 'happiness', hap); G.adjust(s, 'stress', -3);
        if (p.social) G.adjust(s, 'socialLife', p.social);
        if (p.partner && s.partner && G.adjustPartner) G.adjustPartner(s, p.partner);
        if (p.kids) (s.children || []).forEach(c => { if (c.happiness !== undefined) c.happiness = U.clamp(c.happiness + p.kids, 0, 100); });
        g.moments++; g.fav = [`${p.icon} ${text}`, ...g.fav].slice(0, 6);
        if (g.moments >= 50) G.unlock(s, 'small-joys');
        G.note(`${p.icon} A simple pleasure`, `${text} (+${hap} happiness, -3 stress)`, 'good');
    };

    GL.tick = (s) => {
        if (s.stage !== 'adult' || s.dead || age(s) < 18) return;
        const g = GL.state(s);
        // A four-day week ends when you change jobs (a new job is full-time).
        if (s.slowWeek && (!s.job || s.job.title !== s.slowWeek.job || s.income <= 0)) { delete s.slowWeek; }
        if (GL.content(s)) {
            g.months += s.slowWeek ? 2 : 1; g.streak++; g.best = Math.max(g.best, g.streak);
            if (g.streak >= 6) { G.adjust(s, 'happiness', 1.5); G.adjust(s, 'stress', -1.5); if (s.partner && G.adjustPartner && U.chance(0.3)) G.adjustPartner(s, 1); }
            const lavishFree = s.lifestyle !== 'lavish' && R.netWorth(s) < 5e6;
            if (lavishFree && U.chance(0.12 + Math.min(0.13, g.streak / 240) + (s.slowWeek ? 0.06 : 0))) GL.pleasure(s);
        } else g.streak = Math.floor(g.streak / 2);
        const t = GL.tier(s);
        if (t > g.tier) {
            g.tier = t; const [, icon, name, desc] = GL.TIERS[t];
            G.note(`${icon} ${name}`, `${desc} (${Math.floor(g.months / 12)} good years so far.)`, 'good');
            if (t >= 0) G.unlock(s, 'content');
            if (t >= 4) G.unlock(s, 'well-lived');
        }
        if (g.months >= 120 && R.netWorth(s) < 1e6) G.unlock(s, 'simple-life');
        if (s.job && s.job.title && !s.venture) { s.sameJob = s.sameJob && s.sameJob.title === s.job.title ? { ...s.sameJob, n: s.sameJob.n + 1 } : { title: s.job.title, n: 1 }; if (s.sameJob.n >= 240 && s.income > 0) G.unlock(s, 'lifer'); }
    };

    // Four-day week: 80% of the pay, more of your life.
    GL.slow = (s) => {
        if (s.slowWeek) {
            if (s.job && s.job.title === s.slowWeek.job) s.income = Math.round(s.income / 0.8);
            delete s.slowWeek;
            return say('📅 Back to five days', 'You told your manager you\'re back full-time. Your paycheck went back up.', 'info');
        }
        if (!s.job || s.income <= 0 || s.venture) return G.note('No job to slow down', 'You need a regular job to ask for a four-day week.', 'bad'), false;
        s.slowWeek = { job: s.job.title, since: s.month };
        s.income = Math.round(s.income * 0.8);
        G.adjust(s, 'stress', -8); G.adjust(s, 'happiness', 5);
        G.unlock(s, 'enough');
        return say('🌿 A four-day week', `Your manager said yes. 80% of the pay (${U.money(s.income)}/mo now), and every Friday is yours. Good months count double toward a good life, and simple pleasures come more often. (-8 stress, +5 happiness)`);
    };

    // Healthier when life is unhurried.
    if (BG.aging && BG.aging.healthParts) { const hp = BG.aging.healthParts; BG.aging.healthParts = (s) => { const p = hp(s); const g = s.goodLife; if (g && g.streak >= 12) p.push(['🌿 Unhurried life', 4]); return p; }; }

    // ---- The card (Life tab) ----
    GL.card = (s) => {
        if (s.stage !== 'adult' || !V.helpers) return '';
        const { btn, card, meter, pill } = V.helpers, g = GL.state(s), t = GL.tier(s), next = GL.TIERS[t + 1];
        const bl = GL.blockers(s);
        const ladder = GL.TIERS.map(([m, icon, name], i) => `<span class="pill ${i <= t ? 'good' : ''}" title="${m / 12} good years">${icon} ${name}</span>`).join(' ');
        return card('🌿 A good life', `<p class="small muted">Not everything is about money. Every month you're content counts: happy enough (55%+), not stressed out (45% or less), people around you (social 40%+), and no startup grind or lavish living. A steady streak brings simple pleasures, a little extra happiness, better health and a closer partner.</p>
            <label>${t >= 0 ? `${GL.TIERS[t][1]} <b>${GL.TIERS[t][2]}</b>` : 'Just getting started'} <small>${Math.floor(g.months / 12)}y ${g.months % 12}m of good months${next ? ` · next: ${next[1]} ${next[2]} at ${next[0] / 12} years` : ''}</small></label>${meter(next ? (g.months / next[0]) * 100 : 100, { tone: 'good' })}
            <div class="row wrap small">${ladder}</div>
            <p class="small">${bl.length ? `This month isn't counting: ${bl.join(', ')}.` : `✅ This month counts. Streak: <b>${g.streak} month${g.streak === 1 ? '' : 's'}</b>${g.streak >= 6 ? ' (perks on)' : ' (perks start at 6)'}.`} ${g.moments ? `${g.moments} simple pleasure${g.moments === 1 ? '' : 's'} so far.` : ''}</p>
            ${g.fav.length ? `<details class="club-details"><summary>Recent simple pleasures</summary><ul class="plain small">${g.fav.map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}
            ${s.job && (s.income > 0 || s.slowWeek) && !s.venture ? `<div class="row wrap">${btn('gl-slow', s.slowWeek ? '📅 Go back to five days' : '🌿 Ask for a four-day week (80% pay)', { small: true, kind: s.slowWeek ? '' : 'good', title: 'Less money, more life: good months count double and simple pleasures come more often.' })}${s.slowWeek ? pill('Four-day week', 'good') : ''}</div>` : ''}`);
    };
    const life = V.life;
    V.life = (s) => { const h = life(s); return s.stage === 'adult' && !s.dead ? GL.card(s) + h : h; };

    // ---- Luck of the draw ----
    D.ACHIEVEMENTS.push(
        { id: 'content', icon: '🌱', title: 'Content', desc: 'Have a year of good, unhurried months.', cat: 'good' },
        { id: 'simple-life', icon: '🏡', title: 'The Simple Life', desc: 'Ten good years, with a net worth under $1M.', cat: 'good' },
        { id: 'well-lived', icon: '🕊️', title: 'A Life Well Lived', desc: 'Thirty-five years of good months.', cat: 'good' },
        { id: 'small-joys', icon: '☕', title: 'Small Joys', desc: 'Have 50 simple pleasures.', cat: 'good' },
        { id: 'enough', icon: '⚖️', title: 'Enough', desc: 'Trade some pay for a four-day week.', cat: 'good' },
        { id: 'lifer', icon: '🗓️', title: 'Twenty Years at the Same Desk', desc: 'Keep the same ordinary job for 20 years.', cat: 'good' },
        { id: 'golden-child', icon: '⭐', title: 'The Golden Child', desc: 'Rare: turn out to be your parents\' favorite over your siblings.', cat: 'luck' },
        { id: 'born-royal', icon: '👑', title: 'Born Royal', desc: 'Very rare: be born into a royal family.', cat: 'luck' },
        { id: 'nepo-baby', icon: '🌟', title: 'Nepo Baby', desc: 'Rare: be born to a famous parent.', cat: 'luck' },
        { id: 'silver-spoon', icon: '🥄', title: 'Silver Spoon', desc: 'Rare: be born into old money.', cat: 'luck' },
        { id: 'billion-baby', icon: '💎', title: 'Billionaire Baby', desc: 'Very rare: be born to billionaires.', cat: 'luck' },
        { id: 'redhead', icon: '🦊', title: 'Born a Redhead', desc: 'Rare: natural red hair, from genes both parents carried.', cat: 'luck' },
        { id: 'full-house', icon: '🏠', title: 'Full House', desc: 'Be born with 4 or more siblings.', cat: 'luck' },
        { id: 'only-child', icon: '🧍', title: 'Only Child', desc: 'Grow up with no brothers or sisters.', cat: 'luck' },
        { id: 'chosen', icon: '🫶', title: 'Chosen', desc: 'Be adopted.', cat: 'luck' },
        { id: 'hard-start', icon: '🏚️', title: 'Hard Start', desc: 'Be born into a struggling family with a parent who has a record.', cat: 'hard' },
        { id: 'rags-riches', icon: '📈', title: 'Rags to Riches', desc: 'Born into a struggling family, reach a $1M net worth.', cat: 'hard' },
        { id: 'first-gen', icon: '🎓', title: 'First Generation', desc: 'Graduate college when neither parent has a degree.', cat: 'hard' }
    );
    GL.luck = (s) => {
        const f = s.family, HG = BG.heritage;
        if (f) {
            if (f.royal && !s.luckRoyalSeen) { s.luckRoyalSeen = 1; G.unlock(s, 'born-royal'); }
            if (f.celeb) G.unlock(s, 'nepo-baby');
            if (f.favorite === 'me' && !f.forceFav && (s.siblings || []).length) G.unlock(s, 'golden-child'); // only children are always the favorite
            if (f.bracket === 'dynasty' && f.origin === 'birth') G.unlock(s, 'silver-spoon');
            if (f.billionaire && f.origin === 'birth') G.unlock(s, 'billion-baby');
            if (['adopted', 'adult-adopted'].includes(f.origin)) G.unlock(s, 'chosen');
            if (f.bracket === 'poverty' && BG.record && BG.record.parent(s)) G.unlock(s, 'hard-start');
            if (f.bracket === 'poverty' && f.origin === 'birth') s.bornPoor = true;
        }
        const sibs = s.siblings || [];
        if (sibs.length >= 4) G.unlock(s, 'full-house');
        if (s.stage === 'adult' && age(s) >= 18 && s.family && !sibs.length && !s.siblingsEverHad) G.unlock(s, 'only-child');
        if (sibs.length) s.siblingsEverHad = true;
        try { if (s.dna && HG) { if (s.dna.hair && HG.hairPhen(s.dna.hair) === 'red') G.unlock(s, 'redhead'); } } catch (e) { }
        if (s.bornPoor && s.stage === 'adult' && R.netWorth(s) >= 1e6) G.unlock(s, 'rags-riches');
    };
    // First-generation graduate.
    if (CH && CH.becomeAdult) {
        const ba = CH.becomeAdult;
        CH.becomeAdult = (s, o = {}) => {
            const firstGen = o && o.degree && s.family && s.family.parents.length && s.family.parents.every(p => !p.degree);
            const out = ba(s, o);
            if (firstGen) { G.unlock(s, 'first-gen'); G.note('🎓 First in the family', 'Nobody in your family had a degree before you. At graduation, your family cheered the loudest.', 'good'); }
            return out;
        };
    }

    // ---- Trophies, grouped ----
    GL.CATS = [['luck', '🍀 Luck of the draw', 'Things that happen to you at birth. Pure chance.'], ['good', '🌿 A good life', 'For living well, not just getting rich.'], ['hard', '⛓️ Hard starts & comebacks', 'For making it from a tough beginning.'], ['other', '🏆 Everything else', '']];
    V.trophies = (s) => {
        const { card, meter, pill } = V.helpers;
        const have = G.unlockedAll(), total = D.ACHIEVEMENTS.length, got = D.ACHIEVEMENTS.filter(a => have.has(a.id)).length;
        const tile = (a) => { const on = have.has(a.id), mine = s.achievements.includes(a.id); return `<div class="trophy ${on ? 'on' : ''}"><div class="trophy-icon">${on ? a.icon : '🔒'}</div><strong>${a.title}</strong><small>${a.desc}</small>${mine ? pill('This life', 'good') : ''}</div>`; };
        const groups = GL.CATS.map(([cat, name, desc]) => {
            const list = D.ACHIEVEMENTS.filter(a => (a.cat || 'other') === cat); if (!list.length) return '';
            const n = list.filter(a => have.has(a.id)).length;
            return `<h4 class="sub">${name} <small>(${n}/${list.length})</small></h4>${desc ? `<p class="small muted">${desc}</p>` : ''}<div class="trophies">${list.map(tile).join('')}</div>`;
        }).join('');
        return (V.leaderboard ? V.leaderboard(s) : '') + card('🏆 Achievements', `<div class="trophy-progress"><b>${got}/${total}</b> unlocked across all lives ${meter((got / total) * 100, { tone: 'accent' })}</div>${groups}`, { aside: pill(`${s.achievements.length} this life`, 'info') });
    };
    // Some existing achievements belong in the new groups.
    const move = { 'night-school': 'hard', 'found-family': 'hard', 'late-bloomer-parent': 'good', grandparent: 'good', 'happy-family': 'good', village: 'good', 'gym-rat': 'good', 'social-butterfly': 'good', 'chosen-family': 'good', crowned: 'luck' };
    for (const a of D.ACHIEVEMENTS) if (move[a.id] && !a.cat) a.cat = move[a.id];

    const wrap = (obj, key) => { const fn = obj[key]; obj[key] = (s, ...r) => { const out = fn(s, ...r); try { if (s && !s.dead && s.monthly && !s.monthly.goodDone) { s.monthly.goodDone = 1; GL.luck(s); GL.tick(s); } } catch (e) { console.error('goodlife', e); } return out; }; };
    wrap(F, 'tick'); wrap(BG.persona, 'tick');
    // Luck shows up right at birth too.
    if (BG.kidlife) { const init = BG.kidlife.initFamily; BG.kidlife.initFamily = (s, o) => { init(s, o); try { GL.luck(s); } catch (e) { console.error('goodlife luck', e); } }; }
    if (BG.actions && BG.actions.add) BG.actions.add('gl-slow', () => GL.slow(BG.state.current));
})(window.BG);
