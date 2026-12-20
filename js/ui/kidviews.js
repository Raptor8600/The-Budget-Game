/* Screens and buttons for the fuller childhood (BG.kidlife): friends, memories, popularity and cliques,
   school activities, gigs and a kid shop, trouble and adventures with their little games, siblings,
   pets, your parents' faces and fortune, grown-up purchases, stage tips, and the start-menu code box. */
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views, G = BG.game, ui = BG.ui;
    const KL = BG.kidlife, CH = BG.childhood, F = BG.family;
    const { btn, card, meter, pill, esc } = V.helpers;
    const $ = U.money;
    const S = () => BG.state.current;
    const age = (s) => U.age(s.month, s);
    const add = (n, fn) => BG.actions && BG.actions.add && BG.actions.add(n, fn);

    // ---- Actions ---------------------------------------------------------------------------------------
    add('setup-cheat', () => {
        const input = document.getElementById('setup-cheat'), code = (input ? input.value : '').trim();
        if (!code) return;
        if (input) input.value = '';
        if (code === 'IAmTheDev') {
            const on = BG.dynasty.toggleDev(), box = document.getElementById('dev-setup');
            if (box) box.hidden = !on;
            ui.toast({ title: on ? '🛠️ Dev mode ON' : 'Dev mode off', text: on ? 'You can now choose your birth family below. Dev tools are also in Settings once you start.' : 'Dev tools hidden.', tone: 'info' });
            return;
        }
        ui.toast({ title: ['money200k', 'BudgetGameIsTheBest'].includes(code) ? 'Save that one for later' : 'Invalid code', text: ['money200k', 'BudgetGameIsTheBest'].includes(code) ? 'Money codes work once you\'re playing: Settings → Cheat console.' : 'Keep searching the forums...', tone: 'info' });
    });
    const choose = async (title, text, options, ok = 'Go') => {
        const r = await ui.dialog({ title, dismissValue: 'cancel', body: `${text ? `<p>${text}</p>` : ''}<div class="options">${options.map(([v, l, sub], i) => `<label class="option"><input type="radio" name="pick" value="${v}" ${i === 0 ? 'checked' : ''}><span>${l}${sub ? ` <small class="muted">${sub}</small>` : ''}</span></label>`).join('')}</div>`, buttons: [{ label: 'Cancel', value: 'cancel' }, { label: ok, value: 'ok', kind: 'primary' }] });
        return r.value === 'ok' ? r.form.pick : null;
    };
    add('kl-hang', (id) => KL.hang(S(), id));
    add('kl-clique', (id) => KL.joinClique(S(), id));
    add('kl-clique-leave', () => KL.leaveClique(S()));
    add('kl-school', (id) => KL.schoolAct(S(), id));
    add('kl-debate', async () => { const p = await choose('🗣️ Debate round', 'Every judge has a favorite style. Guess this one\'s.', [['logic', '🧠 Logic and evidence'], ['passion', '🔥 Passion and story'], ['rebuttal', '⚔️ Tear their case apart']], 'Argue'); if (!p) return; S()._debatePick = p; KL.schoolAct(S(), 'debateround'); });
    add('kl-gig', (id) => KL.gig(S(), id));
    add('kl-buy', (id) => KL.buy(S(), id));
    add('kl-askbuy', (id) => KL.askBuy(S(), id));
    add('kl-askpet', async () => {
        const p = await choose('🐶 Ask for a pet', 'Which pet are you begging for? Bigger pets are a harder sell.', Object.entries(KL.PETS).map(([k, i]) => [k, `${i} A ${k}`, { dog: 'hardest yes', fish: 'easiest yes' }[k] || '']), 'Ask');
        if (!p) return; S()._petAsk = p; CH.act(S(), 'askpet');
    });
    const GAME_TEXT = { aisles: 'Pick one. Somewhere, someone is watching.', push: 'How far do you push it?', fight: 'They\'re in your face. What do you do?', drinks: 'Someone hands you a cup.', speed: 'The road is empty. How fast?', height: 'Everyone\'s watching. Which one?' };
    const play = (kind) => async (id) => {
        const s = S(), c = (kind === 'adv' ? D.ADVENTURES : D.CRIMES)[id]; if (!c) return;
        const block = KL.crimeBlock(s, id, kind === 'adv'); if (block) return G.note('Can\'t do that', block, 'bad');
        const opts = KL.GAMES[c.game];
        const p = await choose(`${c.icon} ${c.name}`, `${GAME_TEXT[c.game]}${kind === 'adv' ? ' Riskier picks are more thrilling and more dangerous.' : ' Getting caught can mean grounding, a police record, or juvie.'}`, opts.map(([l, r], i) => [i, id === 'break' ? l.replace('Aisle', 'Window') : l, c.game === 'aisles' ? '' : r <= 0.6 ? 'safest' : r >= 2 ? 'very risky' : 'risky']), kind === 'adv' ? 'Do it' : 'Risk it');
        if (p === null) return; KL.play(s, kind, id, p);
    };
    add('kl-crime', play('crime'));
    add('kl-adv', play('adv'));
    add('kl-catchup', (id) => KL.catchUp(S(), id));
    add('kl-stuff', (id) => KL.buyStuff(S(), id));
    add('kl-art', (id) => KL.buyArt(S(), id));
    add('kl-sell', async (id) => { const x = (S().stuff || []).find(y => y.id === id); if (x && await ui.confirm(`Sell ${x.name}?`, `It's worth about ${$(x.value)}${x.kind === 'art' ? ' (the auction house takes 10%)' : ''}.`, 'Sell')) KL.sellStuff(S(), id); });
    add('kl-boxing', () => KL.toggleBoxing(S()));
    // Enter in the start-menu code box applies the code (not the whole form).
    if (document.addEventListener) document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target && e.target.id === 'setup-cheat') { e.preventDefault(); BG.actions.run('setup-cheat'); } }, true);

    // ---- Helpers ---------------------------------------------------------------------------------------
    const shopRow = (icon, name, sub, actions, cls = '') => `<div class="shop-item ${cls}"><div class="shop-icon">${icon}</div><div class="shop-info"><strong>${name}</strong>${sub ? `<small>${sub}</small>` : ''}</div><div class="col">${actions}</div></div>`;
    const logCard = (s) => { const log = s.log.slice(0, 14).map(l => `<li class="tone-${l.tone}"><span class="log-m">Age ${Math.max(0, Math.floor(age(s) - (s.month - l.month) / 12))}</span><div><strong>${esc(l.title)}</strong>${l.text ? ` <span>${esc(l.text)}</span>` : ''}</div></li>`).join(''); return card('📰 Life log', log ? `<ul class="log">${log}</ul>` : '<p class="empty">Nothing yet. Press Next month.</p>'); };

    // ---- Kid Home --------------------------------------------------------------------------------------
    const childHome = V.childHome;
    V.childHome = (s) => {
        const k = s.kid, a = age(s), left = CH.movesLeft(s);
        if (s.dead) return card('🕯️ This life has ended', `<p>${esc(s.player.first)} died at ${a}${s.deathCause ? `: ${esc(s.deathCause)}` : ''}. ${s.family ? `The ${esc(s.family.last)} family will never be the same.` : ''}</p><div class="row">${btn('life-restart', '↺ Replay this life from the start', { kind: 'primary' })}${btn('reset-life', 'Start a new life')}</div>`) + logCard(s);
        let html = childHome(s)
            .replace(/<h4 class="sub">play<\/h4>/, '<h4 class="sub">🧸 Play</h4>')
            .replace('data-action="child-act" data-arg="askpet"', 'data-action="kl-askpet"');
        const status = [k.injured > 0 ? `<p class="neg">🩼 Healing: ${k.injured} more month${k.injured > 1 ? 's' : ''} (one fewer move).</p>` : '', k.juvie > 0 ? `<p class="neg">🚔 In juvenile detention: ${k.juvie} more month${k.juvie > 1 ? 's' : ''}. Only studying, reading and family calls.</p>` : '', k.record ? `<small>📋 Police record: ${k.record} arrest${k.record > 1 ? 's' : ''} (3 = juvie; colleges see it).</small>` : ''].join('');
        const looks = KL.looks(s);
        const social = `<label>✨ Looks <b>${looks}</b> <small>${KL.looksLabel(looks)}</small></label>${meter(looks, { tone: 'pink' })}
            ${a >= 4 ? `<label>⭐ Popularity <b>${Math.round(k.popularity)}</b> <small>${KL.popLabel(k.popularity)}${k.clique ? ` · ${D.CLIQUES[k.clique].icon} ${D.CLIQUES[k.clique].name}` : ''}</small></label>${meter(k.popularity, { tone: 'accent' })}` : ''}
            <small>${a < 11 ? 'Looks come from your genes for now.' : 'Gym, a glow-up, clothes and the Good-looking trait raise looks. Looks, friends, your crowd and social skill drive popularity.'}</small>`;
        const friends = a >= 4 ? card(`🫂 Friends <small>(${k.friends.length})</small>`, `${k.friends.length ? `<div class="shop">${[...k.friends].sort((x, y) => y.close - x.close).map(f => shopRow(BG.friends ? BG.friends.face(s, f) : f.sex === 'girl' ? '👧' : '👦', `${esc(f.name)} <small>${KL.friendLabel(f.close)}</small>`, BG.friends ? BG.friends.sub(s, f) : `${f.vibe} · friends since age ${f.since}`, btn('kl-hang', 'Hang out', { arg: f.id, small: true, disabled: left <= 0 }) + (BG.friends ? BG.friends.buttons(s, f) : '')) + meter(f.close, { tone: 'pink' })).join('')}</div>` : '<p class="empty">No close friends yet.</p>'}<div class="row">${btn('child-act', '🤝 Try to make a new friend', { arg: 'makefriend', disabled: left <= 0 })}</div><small>Friendships fade if you never hang out. Your closest friends come with you into adult life.</small>`) : '';
        const thrills = a >= 8 ? card('😈 Trouble & thrills', `${a >= 12 ? `<h4 class="sub">Trouble <small>(you might get away with it)</small></h4><div class="row wrap">${Object.entries(D.CRIMES).map(([id, c]) => btn('kl-crime', `${c.icon} ${c.name}`, { arg: id, kind: 'ghost', disabled: left <= 0 || !!KL.crimeBlock(s, id), title: KL.crimeBlock(s, id) || c.desc })).join('')}</div>` : ''}
            <h4 class="sub">Adventures <small>(fun, and you can get hurt)</small></h4><div class="row wrap">${Object.entries(D.ADVENTURES).map(([id, c]) => btn('kl-adv', `${c.icon} ${c.name}`, { arg: id, kind: 'ghost', disabled: left <= 0 || !!KL.crimeBlock(s, id, true), title: KL.crimeBlock(s, id, true) || c.desc })).join('')}</div>
            ${KL.privilegeText(s) ? `<p class="pos">${KL.privilegeText(s)}</p>` : ''}<small>Each one is a little game: you pick how far to push it. Getting caught by police puts it on your record; three arrests (or one serious one) means juvie. Accidents can injure you, and very rarely, worse.</small>`) : '';
        const mem = k.memories.length ? card('📔 Memories', `<ul class="plain memories">${k.memories.slice(0, 10).map(m => `<li class="${m.warm ? '' : 'muted'}"><b>${esc(m.title)}</b> <small>(age ${m.a})</small><br><small>${esc(m.text)}</small></li>`).join('')}</ul>${k.memories.length > 10 ? `<details class="club-details"><summary>Older memories (${k.memories.length - 10})</summary><ul class="plain memories">${k.memories.slice(10).map(m => `<li><b>${esc(m.title)}</b> <small>(age ${m.a}) ${esc(m.text)}</small></li>`).join('')}</ul></details>` : ''}`) : '';
        return (status ? card('⚠️ Right now', status) : '') + html + `<div class="grid two">${card('✨ Looks & popularity', social)}${friends}</div>` + thrills + mem;
    };

    // ---- Family ----------------------------------------------------------------------------------------
    const family = V.family;
    V.family = (s) => {
        let html = family(s);
        const f = s.family; if (!f) return html;
        KL.initParents(s);
        const ps = f.parents.filter(p => p.alive);
        let i = 0;
        html = html.replace(/<div class="avatar sm">(👩|👨|🧑)<\/div><div><strong>([^<]*)<\/strong><small>/g, (m0, e, name) => { const p = ps[i++]; return p ? `${KL.parentFace(s, p, 'sm')}<div><strong>${name}, ${KL.parentAge(s, p)}</strong><small>${p.smarts >= 75 ? '🧠 very smart · ' : ''}` : m0; });
        const a = age(s), sibs = s.siblings || [];
        const sibRows = sibs.map(x => { const sa = KL.sibAge(s, x); return shopRow(sa < 0 ? '🤰' : BG.kin && BG.kin.ensure(s) ? BG.kin.face(s, x, sa).replace('avatar xs', 'avatar sm') : sa < 2 ? '👶' : x.sex === 'girl' ? '👧' : '👦', `${esc(x.name)}${sa >= 0 ? `, ${sa}` : ''}`, sa < 0 ? `not born yet (in ${-sa} year${sa < -1 ? 's' : ''})` : `${x.gap < 0 ? 'younger' : 'older'} ${x.sex === 'girl' ? 'sister' : 'brother'} · closeness ${Math.round(x.close)}%`, ''); }).join('');
        const pets = (f.pets || []).map(p => shopRow(KL.PETS[p.kind] || '🐾', esc(p.name), `the family ${p.kind}`, '')).join('');
        const kidStage = s.stage !== 'adult';
        const fam = card(`👫 Siblings & pets`, `${sibRows || pets ? `<div class="shop">${sibRows}${pets}</div>` : '<p class="empty">An only child, and no pets (yet).</p>'}
            ${kidStage ? `<div class="row wrap">${KL.bornSibs(s).some(x => KL.sibAge(s, x) >= 1) && a >= 1 ? btn('child-act', '👫 Play with a sibling', { arg: 'sibling', disabled: CH.movesLeft(s) <= 0 }) : ''}${(f.pets || []).length ? btn('child-act', '🐾 Play with the pet', { arg: 'petplay', disabled: CH.movesLeft(s) <= 0 }) : ''}${a >= 4 && (f.pets || []).length < 3 ? btn('kl-askpet', '🐶 Ask for a pet', { disabled: CH.movesLeft(s) <= 0 }) : ''}</div>` : ''}`);
        const worth = KL.familyWorth(f), props = f.properties || [];
        F.ensureCash(f);
        const fortune = card(props.length || worth >= 1e6 ? `${f.billionaire ? '💎' : '🏛️'} The ${esc(f.last)} fortune` : '💰 Family money', `<div class="kv-grid"><div class="kv"><span>Checking (cash)</span><strong>${$(f.cash)}</strong></div><div class="kv"><span>Savings & investments</span><strong>${$(f.savings)}</strong></div>${f.debt ? `<div class="kv"><span>Debt</span><strong class="neg">${$(-f.debt)}</strong></div>` : ''}<div class="kv"><span>Net worth</span><strong>${$(worth)}</strong></div></div><small>Monthly: ${$(F.income(f))} in, ${$(F.costs(f))} in bills${f.allowance && s.stage !== 'adult' ? `, ${$(f.allowance)} allowance (paid from checking)` : ''}.</small>${props.length ? `<ul class="plain">${props.map(p => p.crown ? `<li>🏰 ${esc(p.name)} <small>crown property: belongs to the throne, can't be sold, split or inherited</small></li>` : `<li>🏠 ${esc(p.name)} <small>${U.short(p.value)}</small></li>`).join('')}</ul>` : ''}<small>${f.billionaire ? 'Billionaires. ' : ''}When your last parent dies, the estate is split between you and your siblings (estate tax takes 40% above ${U.short(D.ESTATE_EXEMPTION || 13990000)}). If you're still a minor, your share waits in a trust until 18.</small>`);
        const gone = f.parents.filter(p => !p.alive && !p.isFormerSelf);
        const memorial = gone.length ? card('🕯️ In memory', gone.map(p => `<p>${esc(p.role)} ${esc(p.name)} <small>(died at ${p.diedAge ?? '?'})</small></p>`).join('') + (s.inherited ? `<small>You inherited ${$(s.inherited)} in all.</small>` : '')) : '';
        return html + `<div class="grid two">${fam}${fortune}</div>` + memorial;
    };
    // Adults see their parents with faces too (Life tab card) — and siblings already live in kinfolk.

    // ---- School ----------------------------------------------------------------------------------------
    const school = V.school;
    V.school = (s) => {
        const k = s.kid, a = age(s); if (!k || s.stage !== 'child') return school(s);
        const st = KL.schoolStage(a), left = CH.movesLeft(s);
        if (!st) return school(s);
        const [icon, name, hours] = KL.SCHOOLS[st];
        const acts = (KL.SCHOOL_ACTS[st] || []).map(([id, ic, label]) => id === 'debateround' ? btn('kl-debate', `${ic} ${label}`, { disabled: left <= 0 }) : btn('kl-school', `${ic} ${label}`, { arg: id, disabled: left <= 0 })).join('');
        const cliques = a >= 9 ? Object.entries(D.CLIQUES).filter(([, c]) => a >= c.min - 1).map(([id, c]) => { const on = k.clique === id, b = KL.cliqueBlock(s, id); return shopRow(c.icon, esc(c.name), `${esc(c.desc)}${b ? ` · ${b}` : ''}${c.trouble ? ' · trouble' : ''}`, on ? btn('kl-clique-leave', 'Leave', { small: true, kind: 'ghost' }) : btn('kl-clique', 'Try to fit in', { arg: id, small: true, disabled: !!b || !!k.clique || left <= 0 }), on ? 'owned' : b ? 'locked' : ''); }).join('') : '';
        const top = `<div class="grid two">${card(`${icon} ${name}`, `<p class="muted">School is ${hours}${st === 'high' ? '; a part-time job has to fit around it' : ''}.</p>
                <label>⭐ Popularity <b>${Math.round(k.popularity)}</b> <small>${KL.popLabel(k.popularity)}</small></label>${meter(k.popularity, { tone: 'accent' })}
                <h4 class="sub">At school this month <small>(${left} moves left${BG.energy ? BG.energy.tag(s) : ''})</small></h4><div class="row wrap">${acts}</div>
                <small>Every school stage has its own things to do. When you move up a school, popularity starts over, nudged by how the last one went.</small>`)}
            ${cliques ? card(`👥 Cliques${k.clique ? ` <small>(you're with ${D.CLIQUES[k.clique].name.toLowerCase()})</small>` : ''}`, `<div class="shop">${cliques}</div><small>Your crowd shapes your popularity, your skills and (for some) how much trouble you get into. One crowd at a time.</small>`) : ''}</div>`;
        return top + school(s);
    };

    // ---- Jobs, gigs & a kid shop -----------------------------------------------------------------------------
    const jobs = V.jobs;
    V.jobs = (s) => {
        const k = s.kid, a = age(s); if (!k || s.stage !== 'child') return jobs(s);
        const left = CH.movesLeft(s);
        const gigs = Object.entries(D.GIGS).filter(([, g]) => a >= g.min - 2).map(([id, g]) => { const b = KL.gigBlock(s, id); return shopRow(g.icon, esc(g.name), `${$(g.pay[0])}-${$(g.pay[1])} once · builds ${D.SKILLS[g.skill]}${b ? ` · ${b}` : ''}`, btn('kl-gig', 'Do it', { arg: id, small: true, disabled: !!b || left <= 0 }), b ? 'locked' : ''); }).join('');
        const shop = Object.entries(KL.KID_SHOP).filter(([, x]) => a >= x.min - 2).map(([id, x]) => { const b = KL.buyBlock(s, id), own = k.gear.includes(id); return shopRow(x.icon, esc(x.name), `${$(x.cost)}${KL.gearFx ? ` · ${KL.gearFx(id)}` : `${x.instrument ? ' · lets you practice (creative)' : ''}${x.looks ? ' · +looks' : ''}`}${x.car ? ' · needs a license' : ''}${b && !own ? ` · ${b}` : ''}`, own && !x.repeat ? pill('Yours', 'good') : `${btn('kl-buy', `Buy`, { arg: id, small: true, disabled: !!b || s.cash < x.cost })}${btn('kl-askbuy', 'Ask parents', { arg: id, small: true, kind: 'ghost', disabled: !!b || left <= 0 || !s.family })}`, own ? 'owned' : ''); }).join('');
        return `<div class="grid two">${card('🧺 Gigs <small>(one-off cash)</small>', `<div class="shop">${gigs}</div><small>School is full time, so these fit around it: one at a time, using a move. Some only happen in certain seasons.</small>`)}
            ${card(`🛍️ Stuff to buy <small>(you have ${$(s.cash)})</small>`, `<div class="shop">${shop}</div><small>Buy with your own money, or use a move to ask your parents (richer, more generous, closer parents say yes more).</small>`)}</div>` + (a >= 12 ? jobs(s) : card('💼 Part-time jobs', '<p class="empty">Real part-time jobs start at 12. For now: gigs!</p>'));
    };

    // ---- Stage tips -----------------------------------------------------------------------------------------
    const TIPS = {
        baby: ['Babies can\'t do much, but crying gets your needs met. Parents who respond build a strong bond.', 'Milestones (crawling, walking, first words) happen faster when your parents are paying attention.', 'Peekaboo and songs build your bond with your parents. A loved baby is a happier kid.'],
        toddler: ['If your needs keep going unmet, a tantrum is how a toddler gets noticed. With attentive parents, it just earns a time-out.', 'Blocks, dress-up and drawing build creativity early. The park builds athletics.', 'Ask for a pet! Pets make every month a little happier.'],
        kid: ['Homework help works best from a smart parent. Check their stats on the Family tab.', 'Your allowance grows with your age, your bond and your family\'s money. Talk to your parents.', 'Gigs like lemonade stands and shoveling snow pay cash and build drive. Save it, or buy something you love.', 'Friends fade if you never hang out. Pick a few and keep them close.'],
        teen: ['Popularity comes from your crowd, your looks, your friends and your social skill. Each new school resets it a bit.', 'Trouble can be fun, but arrests go on your record and colleges see it. Three and it\'s juvie.', 'Adventures are thrilling and sometimes dangerous. The riskiest choice isn\'t always worth it.', 'SAT prep, an essay and real activities matter more for college than one perfect GPA.', 'A part-time job means money now and fewer study hours. Balance it.'],
        college: ['Internships are the biggest boost to your first salary.', 'Greek life helps your network and hurts your GPA.', 'Student loans start charging when you graduate: keep them small with scholarships and a campus job.']
    };
    const tip = V.tip;
    V.tip = (s) => {
        if (!s.stage || s.stage === 'adult') return tip(s);
        const a = age(s), b = s.stage === 'college' ? 'college' : a < 2 ? 'baby' : a < 5 ? 'toddler' : a < 13 ? 'kid' : 'teen';
        return TIPS[b][s.month % TIPS[b].length];
    };

    // ---- Adults: looks, childhood friends, and things to buy -----------------------------------------------
    const looksCard = V.looksCard;
    V.looksCard = (s) => {
        const html = looksCard(s);
        if (s.stage && s.stage !== 'adult') return html;
        const v = KL.looks(s);
        return html.replace('<details class="club-details"><summary>✂️', `<label>✨ Looks <b>${v}</b> <small>${KL.looksLabel(v)}${(s.persona || []).includes('attractive') ? ' · ✨ Good-looking' : ''}</small></label>${meter(v, { tone: 'pink' })}<small>Boxing, the gym, jewelry and style help; age slowly wears on it.</small><details class="club-details"><summary>✂️`);
    };
    const life = V.life;
    V.life = (s) => {
        let html = life(s);
        if (s.stage && s.stage !== 'adult') return html;
        const friends = (s.oldFriends || []).length ? card('🫂 Childhood friends', `<div class="shop">${s.oldFriends.map(f => shopRow(BG.friends ? BG.friends.face(s, f) : f.sex === 'girl' ? '👩' : '👨', `${esc(f.name)} <small>${KL.friendLabel(f.close)}</small>`, BG.friends ? BG.friends.sub(s, f) : `friends since age ${f.since} · ${KL.friendLabel(f.close)}`, (f.alive === false ? '' : btn('kl-catchup', 'Catch up', { arg: f.id, small: true, disabled: !!s.monthly.oldFriend })) + (BG.friends ? BG.friends.buttons(s, f) : ''))).join('')}</div>`) : '';
        const own = (s.stuff || []).map(x => shopRow(x.icon, esc(x.name), `worth ${$(x.value)} · paid ${$(x.cost)}`, btn('kl-sell', 'Sell', { arg: x.id, small: true, kind: 'ghost' }), 'owned')).join('');
        const group = (kind, title) => Object.entries(D.STUFF).filter(([, x]) => x.kind === kind).map(([id, x]) => shopRow(x.icon, esc(x.name), `${$(x.cost)}${x.upkeep ? ` · ${$(x.upkeep)}/mo upkeep` : ''}`, btn('kl-stuff', 'Buy', { arg: id, small: true, disabled: s.cash < x.cost }))).join('');
        const art = KL.artMarket(s).map(a => shopRow(D.ART_TIERS[a.tier].icon, `"${esc(a.name)}"`, `${esc(a.artist)} · ${D.ART_TIERS[a.tier].name} · ${$(a.price)}`, btn('kl-art', 'Buy', { arg: a.id, small: true, disabled: s.cash < a.price }))).join('');
        const shop = card('🛍️ Things to buy', `${own ? `<h4 class="sub">Yours</h4><div class="shop">${own}</div>` : ''}
            <details class="club-details"><summary>🚗 Cars</summary><div class="shop">${group('car')}</div><small>Cars lose value every month and cost upkeep. Owning one also gives you the reliable-car commute perk.</small></details>
            <details class="club-details"><summary>🎸 Instruments</summary><div class="shop">${group('instrument')}</div></details>
            <details class="club-details"><summary>💎 Jewelry</summary><div class="shop">${group('jewelry')}</div><small>Resells below what you paid, but good pieces hold value.</small></details>
            <details class="club-details"><summary>🖼️ Invest in art</summary><div class="shop">${art}</div><small>New pieces every 3 months. Emerging artists swing wildly; blue-chip art grows slowly and steadily. Selling costs a 10% auction fee. Art counts toward your net worth.</small></details>
            <div class="row">${btn('kl-boxing', s.boxing ? '🥊 Boxing gym: member (quit)' : '🥊 Join a boxing gym ($90/mo)', { kind: s.boxing ? 'good' : '' })}</div>`);
        return html + friends + shop;
    };
})(window.BG = window.BG || {});
