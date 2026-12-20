/* HTML for every screen. Pure functions of state: no game rules live here. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util;
    const V = BG.views = {};
    const esc = U.esc, $ = U.money;

    // ---- Building blocks -------------------------------------------------------
    const btn = (action, label, o = {}) => `<button type="button" class="btn ${o.kind || ''} ${o.small ? 'sm' : ''} ${o.block ? 'block' : ''}" data-action="${action}"${o.arg !== undefined ? ` data-arg="${esc(o.arg)}"` : ''}${o.disabled ? ' disabled' : ''}${o.title ? ` title="${esc(o.title)}"` : ''}>${label}</button>`;
    // Cards fold up: click a card's header to collapse or expand it. Your choice is remembered (in this browser,
    // not in your save). Long, occasional-use cards start collapsed so each tab is shorter.
    const FOLD_KEY = 'bg-ui-collapsed';
    const FOLD_DEFAULT = ['Looks & identity', 'University giving', 'Achievements', 'Personality & dreams', 'Groups & clubs', 'High society', 'Put your name on it', 'Security', 'Household staff', 'Career upgrades', 'Professions', 'Politics', 'Private markets', 'Lottery corner', 'Sectors & individual stocks', 'Price history', 'Net worth over time'];
    let folds = null;
    const foldMap = () => { if (!folds) { try { folds = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}') || {}; } catch (e) { folds = {}; } } return folds; };
    const foldSave = () => { try { localStorage.setItem(FOLD_KEY, JSON.stringify(folds)); } catch (e) { /* private mode */ } };
    V.cardKey = (title) => String(title).replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}&' ]/gu, '').replace(/\s+/g, ' ').trim();
    V.isFolded = (key) => { const m = foldMap(); return key in m ? m[key] : FOLD_DEFAULT.includes(key); };
    V.setFolded = (key, on) => { foldMap()[key] = !!on; foldSave(); };
    const card = (title, body, o = {}) => {
        if (!title) return `<section class="card ${o.cls || ''}"><div class="card-body">${body}</div></section>`;
        // Some tabs (Settings) never fold: plain cards, always open.
        if (V.noFold) return `<section class="card nofold ${o.cls || ''}"><header class="card-head"><h3>${title}</h3>${o.aside ? `<div class="card-aside">${o.aside}</div>` : ''}</header><div class="card-body">${body}</div></section>`;
        const key = esc(V.cardKey(title)), shut = V.isFolded(V.cardKey(title));
        return `<section class="card ${o.cls || ''} ${shut ? 'collapsed' : ''}" data-card="${key}"><header class="card-head" title="Click to ${shut ? 'expand' : 'collapse'}"><h3><span class="fold" aria-hidden="true">${shut ? '▸' : '▾'}</span>${title}</h3>${o.aside ? `<div class="card-aside">${o.aside}</div>` : ''}</header><div class="card-body">${body}</div></section>`;
    };
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('toggle', (e) => { const d = e.target; if (d && d.dataset && d.dataset.fold) V.setFolded(d.dataset.fold, !d.open); }, true);
    // Collapsed cards leave the layout entirely (so the cards around them close the gap), and show up as small
    // buttons in a strip at the top of the tab. Click one to bring the card back.
    V.foldBar = () => `<div class="fold-bar"><div class="fold-chips" aria-label="Collapsed cards"></div><div class="fold-all"><button type="button" class="btn ghost sm" data-foldall="1">▸ Collapse all</button><button type="button" class="btn ghost sm" data-foldall="0">▾ Expand all</button></div></div>`;
    V.refreshFolds = () => {
        if (typeof document === 'undefined') return;
        const view = document.getElementById('view'), strip = view && view.querySelector('.fold-chips');
        if (!view) return;
        const shut = [...view.querySelectorAll('section.card[data-card].collapsed')];
        if (strip) strip.innerHTML = shut.length ? `<span class="muted small">Collapsed:</span>${shut.map(sec => `<button type="button" class="fold-chip" data-unfold="${esc(sec.dataset.card)}" aria-label="Show ${esc(sec.dataset.card)}" title="Show this card">${esc((sec.querySelector('h3') || {}).textContent || sec.dataset.card).replace(/^[▸▾]/, '')}</button>`).join('')}` : '';
        // Wrappers whose cards are all collapsed disappear too; a two-column row with one card left goes full width.
        view.querySelectorAll('.grid > *').forEach(el => { const cards = el.matches('section.card') ? [el] : [...el.querySelectorAll(':scope > section.card')]; el.classList.toggle('fold-empty', !el.matches('section.card') && cards.length > 0 && cards.every(c => c.classList.contains('collapsed'))); });
        view.querySelectorAll('.grid.two').forEach(g => { const vis = [...g.children].filter(c => !c.classList.contains('collapsed') && !c.classList.contains('fold-empty')); g.classList.toggle('fold-solo', vis.length === 1); g.classList.toggle('fold-empty', vis.length === 0 && g.querySelector('section.card')); });
    };
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', (e) => {
        if (!e.target.closest) return;
        const apply = (sec, shut) => { sec.classList.toggle('collapsed', shut); V.setFolded(sec.dataset.card, shut); const f = sec.querySelector('.fold'); if (f) f.textContent = shut ? '▸' : '▾'; const h = sec.querySelector('.card-head'); if (h) h.title = `Click to ${shut ? 'expand' : 'collapse'}`; };
        const all = e.target.closest('[data-foldall]');
        if (all) { const shut = all.dataset.foldall === '1'; document.querySelectorAll('#view section.card[data-card]').forEach(sec => apply(sec, shut)); V.refreshFolds(); return; }
        const chip = e.target.closest('[data-unfold]');
        if (chip) { const sec = [...document.querySelectorAll('#view section.card[data-card]')].find(x => x.dataset.card === chip.dataset.unfold); if (sec) { apply(sec, false); V.refreshFolds(); sec.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return; }
        const head = e.target.closest('.card-head');
        if (!head || e.target.closest('.card-aside button, .card-aside a, .card-aside input, .card-aside select, [data-action]')) return;
        const sec = head.closest('section.card[data-card]');
        if (sec) { apply(sec, !sec.classList.contains('collapsed')); V.refreshFolds(); }
    });
    const meter = (value, o = {}) => {
        const v = U.clamp(Math.round(value), 0, 100);
        const tone = o.tone || (v < 30 ? 'bad' : v < 60 ? 'warn' : 'good');
        return `<div class="meter ${o.cls || ''}" role="meter" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"${o.label ? ` aria-label="${esc(o.label)}"` : ''}><div class="meter-fill tone-${tone}" style="width:${v}%"></div></div>`;
    };
    const stat = (label, value, o = {}) => `<div class="kv ${o.cls || ''}"><span>${label}</span><strong>${value}</strong></div>`;
    const pill = (text, tone = 'info') => `<span class="pill tone-${tone}">${text}</span>`;
    const empty = (text) => `<p class="empty">${text}</p>`;
    const signed = (n) => `<span class="${n >= 0 ? 'pos' : 'neg'}">${$(n, { plus: true })}</span>`;
    const MKrisk = (v) => BG.market.risk(v);
    const moodLabel = (h) => h >= 90 ? 'Thriving' : h >= 75 ? 'Happy' : h >= 50 ? 'Okay' : h >= 30 ? 'Struggling' : 'Miserable';

    function sparkline(values, o = {}) {
        if (!values || values.length < 2) return `<div class="spark-empty">Play a few months to see your trend.</div>`;
        const w = o.w || 300, h = o.h || 70, pad = 4;
        const lo = Math.min(...values, o.floor ?? Infinity), hi = Math.max(...values);
        const span = hi - lo || 1;
        const pts = values.map((v, i) => [pad + (i / (values.length - 1)) * (w - pad * 2), h - pad - ((v - lo) / span) * (h - pad * 2)]);
        const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        const area = `${line} L${pts.at(-1)[0].toFixed(1)},${h} L${pts[0][0].toFixed(1)},${h} Z`;
        const up = values.at(-1) >= values[0];
        const zero = lo < 0 && hi > 0 ? `<line x1="0" x2="${w}" y1="${h - pad - ((0 - lo) / span) * (h - pad * 2)}" y2="${h - pad - ((0 - lo) / span) * (h - pad * 2)}" class="spark-zero"/>` : '';
        return `<svg class="spark ${up ? 'up' : 'down'}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(o.label || 'Trend')}">${zero}<path class="spark-area" d="${area}"/><path class="spark-line" d="${line}"/></svg>`;
    }

    // ---- Setup screen -----------------------------------------------------------
    V.setup = () => {
        const modes = Object.entries(D.MODES).filter(([id]) => id !== 'infinite').map(([id, m]) => `
            <label class="mode-card" style="--mode:${m.color}">
                <input type="radio" name="mode" value="${id}" ${id === 'medium' ? 'checked' : ''}>
                <span class="mode-name">${m.label}</span>
                <span class="mode-goal">${$(m.cash)} to start</span>
                <span class="mode-meta">${$(m.income)}/mo starting pay${m.goal ? ` · suggested goal ${U.short(m.goal)}` : ''}</span>
            </label>`).join('');
        const opts = (list, sel) => list.map(x => `<option ${x === sel ? 'selected' : ''}>${x}</option>`).join('');
        return `<div class="setup">
            <div class="setup-hero">
                <div class="setup-badge">Life-sim RPG · v2</div>
                <h1>The Budget Game</h1>
                <p class="setup-tagline">Learn real money skills by living a whole life: budgeting, debt, investing, careers, family and everything in between. Be anyone, love anyone, and see where your choices take you.</p>
                <p>Build a life, a budget and a family. Grow your net worth to the goal while staying happy. Every choice costs something.</p>
                <ul class="setup-points">
                    <li><strong>Win:</strong> net worth (after debt) reaches the goal <em>and</em> happiness is 75%+.</li>
                    <li><strong>Each month:</strong> you're paid, bills come out, and life happens. You'll get one recap.</li>
                    <li><strong>Keep going:</strong> after you win, you can keep playing the same life.</li>
                </ul>
            </div>
            <form class="setup-form card" id="setup-form">
                <h2>Start a new life</h2>
                <div class="field-row">
                    <label class="field"><span>First name</span><input name="first" maxlength="20" autocomplete="off" placeholder="Sam"></label>
                    <label class="field"><span>Last name <small>(goes on buildings someday)</small></span><input name="last" maxlength="20" autocomplete="off" placeholder="Rivera"></label>
                </div>
                <div class="field-row">
                    <label class="field"><span>Gender</span><select name="gender">${opts(D.GENDERS, 'Female')}</select></label>
                    <label class="field"><span>Sexuality</span><select name="sexuality">${opts(D.SEXUALITIES, 'Straight')}</select></label>
                </div>
                <label class="field"><span>Race / ethnicity <small>(adds cultural moments, and the real world's biases)</small></span><select name="ethnicity">${Object.entries(D.ETHNICITIES).map(([k, e]) => `<option value="${k}">${e.label}</option>`).join('')}</select></label>
                ${BG.views.avatarPicker({ base: 'woman', hair: 'classic', tone: 0 })}
                <fieldset class="modes"><legend>Difficulty</legend>${modes}</fieldset>
                <button type="submit" class="btn primary lg block">Begin life →</button>
            </form>
        </div>`;
    };

    // ---- Stat bar ---------------------------------------------------------------
    V.statbar = (s) => {
        const nw = R.netWorth(s), debt = R.debt(s), b = R.budget(s);
        const prog = R.goalProgress(s);
        const goalText = s.noGoal ? `No goal${s.endless ? ' · endless' : ''}` : s.goal ? `${Math.round(prog * 100)}% of ${U.short(s.goal)}` : `Age ${U.age(s.month)} of 99`;
        const happyOk = s.happiness >= D.WIN_HAPPINESS;
        return `
        <div class="stat-tile goal">
            <span class="stat-label">Net worth</span>
            <strong class="stat-value ${nw < 0 ? 'neg' : ''}">${$(nw)}</strong>
            <div class="goalbar" title="${s.goal ? `Goal: ${$(s.goal)} net worth and ${D.WIN_HAPPINESS}% happiness` : 'Infinite mode: reach age 99'}">${meter(prog * 100, { tone: 'accent', label: 'Goal progress' })}</div>
            <span class="stat-sub">${s.hasWon ? '🏆 Goal reached · ' : ''}${goalText}</span>
        </div>
        <div class="stat-tile"><span class="stat-label">Checking</span><strong class="stat-value ${s.cash < 0 ? 'neg' : ''}">${$(s.cash)}</strong><span class="stat-sub">cash on hand</span></div>
        <div class="stat-tile"><span class="stat-label">Savings</span><strong class="stat-value">${$(s.savings)}</strong><span class="stat-sub" title="${U.pct(R.bankApy(R.bankRate(s)), 2)} APY (compounded monthly)">${D.BANKS[s.bank].name} · ${U.pct(R.bankRate(s), 2)}/mo</span></div>
        <div class="stat-tile"><span class="stat-label">Debt</span><strong class="stat-value ${debt ? 'neg' : ''}">${$(debt)}</strong><span class="stat-sub">${s.loans.length} loan${s.loans.length === 1 ? '' : 's'}</span></div>
        <div class="stat-tile"><span class="stat-label">Happiness</span><strong class="stat-value">${s.happiness}%</strong>${meter(s.happiness, { label: 'Happiness' })}<span class="stat-sub">${moodLabel(s.happiness)}${s.goal && !s.hasWon ? (happyOk ? ' · ✓ enough to win' : ` · need ${D.WIN_HAPPINESS}% to win`) : ''}</span></div>
        <div class="stat-tile cashflow"><span class="stat-label">Monthly cash flow</span><strong class="stat-value ${b.net < 0 ? 'neg' : 'pos'}">${$(b.net, { plus: true })}</strong><span class="stat-sub">before surprises</span></div>`;
    };

    // ---- Side panel: this month ------------------------------------------------
    V.side = (s) => {
        const b = R.budget(s);
        const rows = b.lines.map(l => `<tr class="${l.amount >= 0 ? 'in' : 'out'}"><td>${esc(l.label)}${l.to === 'savings' ? ' <small>(to savings)</small>' : ''}</td><td>${$(l.amount, { plus: true })}</td></tr>`).join('');
        const blocked = BG.month.blocker(s);
        const tip = BG.views.tip(s);
        const alerts = V.alerts(s);
        return `
        <section class="card month-card">
            <header class="card-head"><h3>This month</h3><div class="card-aside">${pill(`Month ${s.month}`, 'info')}</div></header>
            <div class="card-body">
                ${(() => {
                    // Long budgets fold into "money in" and "money out" so the Next month button stays close.
                    const ins = b.lines.filter(l => l.amount >= 0), outs = b.lines.filter(l => l.amount < 0);
                    const row = l => `<tr class="${l.amount >= 0 ? 'in' : 'out'}"><td>${esc(l.label)}${l.to === 'savings' ? ' <small>(to savings)</small>' : ''}</td><td>${$(l.amount, { plus: true })}</td></tr>`;
                    if (b.lines.length <= 8) return `<table class="budget">${rows}<tfoot><tr><td>Net change</td><td>${signed(b.net)}</td></tr></tfoot></table>`;
                    const group = (key, label, list) => {
                        if (!list.length) return '';
                        const m = foldMap(), open = key in m ? !m[key] : list.length <= 8, sum = list.reduce((a, l) => a + l.amount, 0);
                        return `<details class="budget-group" data-fold="${key}" ${open ? 'open' : ''}><summary><span>${label} <small>(${list.length})</small></span><b class="${sum >= 0 ? 'pos' : 'neg'}">${$(sum, { plus: true })}</b></summary><table class="budget">${[...list].sort((a, c) => Math.abs(c.amount) - Math.abs(a.amount)).map(row).join('')}</table></details>`;
                    };
                    return `${group('budget-in', '💵 Money in', ins)}${group('budget-out', '🧾 Money out', outs)}<table class="budget"><tfoot><tr><td>Net change</td><td>${signed(b.net)}</td></tr></tfoot></table>`;
                })()}
                ${blocked ? `<p class="blocker">⏸ ${esc(blocked)}</p>` : ''}
                <button type="button" class="btn primary lg block next-month" data-action="next-month" ${blocked ? 'disabled' : ''}>Next month →</button>
                <p class="hint">Keyboard: <kbd>N</kbd> next month</p>
            </div>
        </section>
        ${alerts ? card('Needs attention', alerts, { cls: 'alerts-card' }) : ''}
        ${card('💡 Tip', `<p class="tip">${tip}</p>`, { cls: 'tip-card' })}`;
    };

    V.alerts = (s) => {
        const a = [];
        if (s.dead) a.push(`<div class="alert bad"><span>🕊️ ${esc(s.player.first)} has passed away.</span><div class="row">${btn('heir-choose', 'Choose heir', { small: true, kind: 'primary' })}${btn('life-restart', '↺ Replay this life', { small: true })}</div></div>`);
        for (const p of s.prompts) a.push(`<div class="alert good"><span>${esc(BG.promptLabel(s, p))}</span>${btn('prompt', 'Respond', { arg: p.id, small: true, kind: 'primary' })}</div>`);
        if (s.venture && s.venture.cash < 0) a.push(`<div class="alert bad"><span>🚀 ${esc(s.venture.name)} is out of money.</span>${btn('tab', 'Fix', { arg: 'hustle', small: true })}</div>`);
        if (s.bizDeals.length) a.push(`<div class="alert good"><span>🔥 Discounted business for sale.</span>${btn('tab', 'View', { arg: 'work', small: true })}</div>`);
        const vetPet = s.pendingVet && s.pets.find(p => p.id === s.pendingVet);
        if (vetPet) a.push(`<div class="alert bad"><span>🚑 ${esc(vetPet.name)} needs the vet ($450).</span><div class="row">${btn('vet-pay', 'Pay vet', { kind: 'good', small: true })}${btn('vet-decline', 'Decline', { kind: 'danger', small: true })}</div></div>`);
        if (s.jobOffers.length) a.push(`<div class="alert good"><span>💼 ${s.jobOffers.length} job offer${s.jobOffers.length > 1 ? 's' : ''} waiting.</span>${btn('tab', 'View', { arg: 'work', small: true })}</div>`);
        const overdue = s.loans.filter(l => l.type !== 'pledge' && s.month >= l.dueMonth);
        if (overdue.length) a.push(`<div class="alert bad"><span>⛓️ ${overdue.length} overdue loan${overdue.length > 1 ? 's' : ''}.</span>${btn('tab', 'Pay', { arg: 'money', small: true })}</div>`);
        if (s.cash < 0) a.push(`<div class="alert bad"><span>💳 Your checking account is overdrawn.${BG.overdraft ? ` <small>${BG.overdraft.hint(s)}</small>` : ''}</span>${btn('tab', 'Fix', { arg: 'money', small: true })}</div>`);
        if (s.socialLife < 25) a.push(`<div class="alert warn"><span>🤝 Social satisfaction is low.</span>${btn('tab', 'Go', { arg: 'life', small: true })}</div>`);
        const sickBiz = s.businesses.filter(b => b.health <= 50);
        if (sickBiz.length) a.push(`<div class="alert warn"><span>🏚️ ${sickBiz.length} business${sickBiz.length > 1 ? 'es' : ''} under 50% health.</span>${btn('tab', 'Go', { arg: 'work', small: true })}</div>`);
        if (s.partner && s.partner.score < 30) a.push(`<div class="alert warn"><span>💔 ${esc(s.partner.name)} feels neglected (${s.partner.score}%).</span>${btn('tab', 'Go', { arg: 'life', small: true })}</div>`);
        return a.join('');
    };

    V.tip = (s) => {
        const nw = R.netWorth(s);
        if (s.cash < -2000) return '<strong>Overdrawn!</strong> Move money out of savings, sell investments, or take a loan before the hole gets deeper.';
        if (R.debt(s) > 0 && R.debt(s) > s.savings * 3) return '<strong>Debt alert:</strong> loan interest is compounding every month. Pay down your highest-rate loan first.';
        if (s.happiness < 40) return '<strong>Burnout warning:</strong> happiness is low. Treat yourself, hang out with friends, or see a doctor.';
        if (s.goal && !s.hasWon && nw >= s.goal && s.happiness < D.WIN_HAPPINESS) return `<strong>So close!</strong> You have the money. Get happiness to ${D.WIN_HAPPINESS}% to win.`;
        if (s.savings < 1000 && s.month < 24) return 'Focus on a <strong>$1,000 emergency fund</strong> in savings first!';
        return D.TIPS[s.month % D.TIPS.length];
    };

    // ---- Home -------------------------------------------------------------------
    V.home = (s) => {
        const nw = R.netWorth(s), debt = R.debt(s);
        const perks = [];
        const n = s.neuro;
        if (n.adhd && !n.dxADHD) perks.push(pill('☁️ Brain fog? (undiagnosed)', 'bad'));
        if (n.autism && !n.dxAutism) perks.push(pill('🔋 Socially drained? (undiagnosed)', 'bad'));
        if (n.dxADHD) perks.push(pill(`⚡ ADHD${n.medicated ? ' 💊' : ''}`, 'warn'));
        if (n.dxAutism) perks.push(pill(`🧩 Autistic${n.medicated ? ' 💊' : ''}`, 'info'));
        if (nw >= 30000) perks.push(pill(`💎 Wealthy (+${$(R.wealthBonus(s))}/mo)`, 'good'));
        else if (nw >= 5000) perks.push(pill('🛡️ Financially secure', 'good'));
        if (R.bankTier(s).id !== 'standard') perks.push(pill(`🏦 ${R.bankTier(s).name}`, 'good'));
        if (R.bias(s) < 1) perks.push(pill('⚖️ Faces bias in hiring', 'warn'));
        if (s.venture) perks.push(pill(`🚀 Founder of ${esc(s.venture.name)}`, 'info'));
        if (s.creative) perks.push(pill(`${D.CREATIVE_PATHS[s.creative.path].icon} ${D.CREATIVE_PATHS[s.creative.path].name}`, 'info'));
        Object.entries(D.UPGRADES).forEach(([k, u]) => { if (s.upgrades[k]) perks.push(pill(`${u.icon} ${u.name}`, 'good')); });
        if (s.weddingGlow) perks.push(pill(`✨ Wedding glow (${s.weddingGlow} mo)`, 'good'));
        if (s.immunityMonths) perks.push(pill(`🩺 Immune (${s.immunityMonths} mo)`, 'good'));
        if (debt) perks.push(pill('🚩 Paying interest', 'bad'));
        if (s.barredFromAdoption) perks.push(pill('🚫 Barred from adoption', 'bad'));

        const who = `
            <div class="who">
                ${V.face(s.avatar, { age: U.age(s.month), size: 'lg' })}
                <div>
                    <div class="who-name">${esc(s.player.first)} ${esc(s.player.last)}, ${U.age(s.month)}</div>
                    <div class="who-sub">${esc(s.identity.gender)} · ${esc(s.identity.sexuality)}${s.transitionStarted ? ' · 🏳️‍⚧️ transitioning' : ''}</div>
                    <div class="who-sub">${s.unemployedMonths ? 'Job hunting' : `${esc(s.job.title)} · ${$(s.income)}/mo`}</div>
                </div>
            </div>
            <div class="bars">
                <label>Happiness <b>${s.happiness}%</b></label>${meter(s.happiness)}
                <label>Social satisfaction <b>${s.socialLife}%</b></label>${meter(s.socialLife, { tone: 'accent' })}
                <label>Stress <b>${s.stress || 0}%</b> <small>${BG.legacy.stressLabel(s.stress || 0)} · heading to ${BG.legacy.stressTarget(s)}%</small></label>${meter(s.stress || 0, { tone: (s.stress || 0) >= 60 ? 'bad' : 'warn' })}
                <details class="club-details"><summary>What's stressing you (and what helps)</summary><ul>${BG.legacy.stressSources(s).map(([l, n]) => `<li>${l}: <b class="${n < 0 ? 'pos' : ''}">${n > 0 ? '+' : ''}${n}</b></li>`).join('')}
                <li>Above 50% stress eats happiness, above 70% you get sick more and strain your relationship, and near 85%+ you can burn out. Walks, self-care, family trips, gyms and staff all bring it down.</li></ul></details>
                ${s.prestige ? `<label>Prestige <b>${s.prestige}%</b> <small>your wealth supports up to ${R.prestigeCap(s)}% · 100% is billionaire-level</small></label>${meter(s.prestige, { tone: 'warm' })}` : ''}
                ${s.fame ? `<label>Fame <b>${s.fame}</b>${BG.starPower ? ` <small>${BG.starPower.short(s)}</small>` : ''}</label>${meter(s.fame, { tone: 'pink' })}` : ''}
                ${s.partner || s.children.length || s.pets.length ? `<label>Family happiness <b>${s.familyHappiness}%</b></label>${meter(s.familyHappiness, { tone: 'warm' })}` : ''}
            </div>
            <div class="kv-grid">
                ${stat('Health', s.health === 'Healthy' ? '💚 Healthy' : '🤒 Sick')}
                ${stat('Partner', s.partner ? `${U.avatar(s.partner.avatar)} ${esc(s.partner.name)} (${s.partner.status === 'dating' ? 'steady' : s.partner.status})` : 'Single')}
                ${stat('Kids', s.children.length)}
                ${stat('Pets', s.pets.length)}
            </div>`;


        return `<div class="grid two">
            ${card('👤 Your life', who)}
            ${card('📈 Net worth over time', `${sparkline(s.netWorthHistory, { label: 'Net worth history' })}
                <div class="kv-grid">${stat('Stocks', $(R.stockValue(s)))}${stat('Bonds', $(R.bondValue(s)))}${R.privateValue(s) + R.managedValue(s) ? stat('Private & managed', $(R.privateValue(s) + R.managedValue(s))) : ''}${s.venture ? stat('Startup stake', $(R.ventureEquity(s))) : ''}${stat('Businesses', s.businesses.length ? `${$(R.bizValue(s))} (${s.businesses.length})` : 0)}${stat('Economy', `${Math.round(s.economy)}%`)}</div>`)}
        </div>
        ${card('✨ Perks & conditions', perks.length ? `<div class="pills">${perks.join('')}</div>` : empty('No perks yet. Buy upgrades and build wealth to earn some.'))}
        `;
    };

    // ---- Money ------------------------------------------------------------------
    V.money = (s) => {
        const banks = Object.entries(D.BANKS).map(([id, bk]) => {
            const rate = s.bankRates[id];
            return `
            <button type="button" class="choice ${s.bank === id ? 'on' : ''}" data-action="bank" data-arg="${id}">
                <strong>${bk.name}</strong><span>${U.pct(rate, 2)}/mo <small>(${U.pct(R.bankApy(rate), 2)} APY)</small></span><small>${bk.min ? `Needs ${$(bk.min)}+ saved` : 'No minimum'}</small>
            </button>`;
        }).join('');
        const interest = R.savingsInterest(s);
        const savings = `
            <div class="kv-grid">${stat('Checking', $(s.cash))}${stat('Savings', $(s.savings))}${stat('Next interest', $(interest))}</div>
            <div class="transfer">
                <label class="field"><span>Amount</span><input type="number" id="transfer-amt" min="1" step="any" placeholder="e.g. 500" inputmode="numeric"></label>
                <div class="quick">${[100, 500, 1000].map(v => `<button type="button" class="chip" data-fill="transfer-amt" data-value="${v}">$${v.toLocaleString()}</button>`).join('')}
                    <button type="button" class="chip" data-fill="transfer-amt" data-value="${Math.max(0, Math.floor(s.cash))}">All cash</button>
                    <button type="button" class="chip" data-fill="transfer-amt" data-value="${Math.max(0, Math.floor(s.savings))}">All savings</button></div>
                <div class="row">${btn('deposit', 'Deposit →', { kind: 'primary' })}${btn('withdraw', '← Withdraw')}</div>
            </div>`;

        const lifestyles = Object.entries(D.LIFESTYLES).map(([id, l]) => `
            <button type="button" class="choice ${s.lifestyle === id ? 'on' : ''}" data-action="lifestyle" data-arg="${id}">
                <strong>${l.label}</strong><small>${l.desc}</small>
            </button>`).join('');

        const allowed = R.bankLoanAllowed(s);
        const loanRows = s.loans.map(l => {
            const overdue = l.type !== 'pledge' && s.month >= l.dueMonth;
            return `<div class="list-row ${overdue ? 'overdue' : ''}">
                <div><strong>${l.type === 'shark' ? '🦈 Loan shark' : l.type === 'pledge' ? '📜 Share-backed loan' : '🏦 Bank loan'}</strong> <small>${U.pct(l.rate, 1)}/mo · ${l.type === 'pledge' ? 'no due date · secured by your shares' : overdue ? '<b class="neg">OVERDUE</b>' : `due month ${l.dueMonth}`}</small></div>
                <div class="row"><b>${$(l.amount)}</b>${s.cash >= l.amount ? btn('loan-pay', 'Pay off', { arg: l.id, small: true, kind: 'good' }) : btn('loan-pay-max', `Pay ${U.short(Math.floor(s.cash))} (all you have)`, { arg: l.id, small: true, disabled: s.cash < 1 })}${btn('loan-pay-part', 'Other amount', { arg: l.id, small: true, kind: 'ghost' })}</div>
            </div>`;
        }).join('') + (s.loans.length > 1 ? `<div class="row">${btn('loan-pay-all', `💸 Pay off all loans (${U.short(s.loans.reduce((a, l) => a + l.amount, 0))})`, { small: true, kind: 'good', disabled: s.cash < 1 })}</div>` : '');
        const loans = `
            <div class="loan-options">
                <div class="loan-opt">
                    <strong>🏦 Bank loan</strong>
                    <div class="row">
                        <select id="loan-amt" aria-label="Loan amount">${D.LOANS.bankAmounts.map(a => `<option value="${a}">${$(a)}</option>`).join('')}</select>
                        <select id="loan-term" aria-label="Loan term">${Object.keys(D.LOANS.bankTerms).map(t => `<option value="${t}">${t} mo · ${U.pct(R.bankLoanRate(s, +t), 1)}/mo</option>`).join('')}</select>
                        ${btn('loan-bank', 'Borrow', { kind: 'primary', disabled: !allowed.ok, title: allowed.ok ? '' : 'Needs savings of 30% of net worth' })}
                    </div>
                    <small class="${allowed.ok ? '' : 'neg'}">${allowed.ok ? 'You qualify.' : `Needs positive net worth and ${$(allowed.need)} in savings.`} Each open bank loan adds +0.5%/mo to new ones.</small>
                </div>
                <div class="loan-opt">
                    <strong>🦈 Loan shark</strong>
                    <div class="row">${btn('loan-shark', `Take ${$(D.LOANS.shark.amount)}`, { kind: 'danger' })}</div>
                    <small>${U.pct(D.LOANS.shark.rate)}/mo, due next month. Overdue = scary visits.</small>
                </div>
            </div>
            <h4 class="sub">Your loans</h4>
            ${loanRows || empty('No debt. Nice.')}`;

        return `<div class="grid two">
            ${card('🏦 Savings', savings)}
            ${card('🏛️ Banking partner', `<div class="choices">${banks}</div><small>Rates are monthly and compound monthly into savings (effective APY shown; whole-dollar rounding applies).</small>`)}
        </div>
        ${card('💳 Banking tier', `<div class="choices">${D.BANK_TIERS.map(tr => `<div class="choice ${R.bankTier(s).id === tr.id ? 'on' : ''} ${R.netWorth(s) < tr.minNW ? 'locked' : ''}"><strong>${R.netWorth(s) >= tr.minNW ? '' : '🔒 '}${tr.name}</strong><span>${tr.minNW ? `${U.short(tr.minNW)}+ net worth` : 'Everyone'}</span><small>${tr.perks}</small></div>`).join('')}</div><small>Your tier updates automatically with your net worth. The richer you are, the better the bank treats you.</small>`)}
        ${BG.views.taxCard(s)}
        ${card('🛋️ Lifestyle', `<div class="choices three">${lifestyles}</div>`)}
        ${card('💳 Loans', loans)}
        ${card('🎡 Lottery corner', `<div class="row">${btn('scratcher', 'Daily scratcher ($1)')}${btn('mega', 'Mega Millions ($10)', { kind: 'accent' })}</div><small>Scratchers win $5 one time in five. Mega Millions is one in a million.</small>`)}`;
    };

    // ---- Invest -----------------------------------------------------------------
    V.invest = (s) => {
        const st = s.stock;
        const prev = st.history.at(-2) ?? st.price;
        const change = st.price - prev;
        const pl = st.shares ? (st.price - st.avgCost) * st.shares : 0;
        const sentiment = st.sentiment > 70 ? 'Bullish 🚀' : st.sentiment < 30 ? 'Bearish 📉' : 'Neutral ⚖️';
        const valuation = st.valuation > 80 ? 'Very overbought ⚠️' : st.valuation > 65 ? 'Overbought 🚩' : st.valuation < 20 ? 'Deeply oversold 💎' : st.valuation < 35 ? 'Oversold ✨' : 'Fair value ⚖️';
        const maxBuy = Math.max(0, Math.floor(s.cash / st.price));
        const stock = `
            <div class="ticker">
                <div><span class="ticker-sym">TMKT</span><span class="ticker-name">Total Market Index</span></div>
                <div class="ticker-price">${$(st.price)} <small class="${change >= 0 ? 'pos' : 'neg'}">${change >= 0 ? '▲' : '▼'} ${$(Math.abs(change))}</small></div>
            </div>
            <div class="kv-grid">${stat('Shares held', st.shares)}${stat('Avg cost', st.shares ? $(st.avgCost) : '—')}${stat('Value', $(R.stockValue(s)))}${stat('Unrealized P/L', st.shares ? signed(pl) : '—')}</div>
            <div class="gauges">
                <div><label>Sentiment (next month) <b>${sentiment}</b></label><div class="gauge sentiment"><i style="left:${st.sentiment}%"></i></div><div class="gauge-ends"><span>Bearish</span><span>Bullish</span></div></div>
                <div><label>Valuation (now) <b>${valuation}</b></label><div class="gauge valuation"><i style="left:${U.clamp(st.valuation, 0, 100)}%"></i></div><div class="gauge-ends"><span>Oversold</span><span>Overbought</span></div></div>
            </div>
            <div class="kv-grid">${stat('Volume', `${st.volume === 'High' ? '🔥' : st.volume === 'Low' ? '💤' : '📊'} ${st.volume}`)}${stat('Economy', `${Math.round(s.economy)}%`)}</div>
            <div class="trade">
                <label class="field"><span>Shares</span><input type="number" id="stock-qty" min="1" value="1" inputmode="numeric"></label>
                <div class="quick">
                    <button type="button" class="chip" data-fill="stock-qty" data-value="10">10</button>
                    <button type="button" class="chip" data-fill="stock-qty" data-value="100">100</button>
                    <button type="button" class="chip" data-fill="stock-qty" data-value="${maxBuy}">Max buy (${maxBuy})</button>
                    <button type="button" class="chip" data-fill="stock-qty" data-value="${st.shares}">All held (${st.shares})</button>
                </div>
                <div class="row">${btn('stock-buy', 'Buy', { kind: 'good' })}${btn('stock-sell', 'Sell', { kind: 'danger', disabled: !st.shares })}</div>
                <div class="row wrap">${btn('stock-quick', `Buy half (${Math.floor(maxBuy / 2)})`, { arg: 'buy-half', small: true, kind: 'good', disabled: maxBuy < 2 })}${btn('stock-quick', `Buy max (${maxBuy})`, { arg: 'buy-max', small: true, kind: 'good', disabled: maxBuy < 1 })}${btn('stock-quick', `Sell half (${Math.floor(st.shares / 2)})`, { arg: 'sell-half', small: true, kind: 'danger', disabled: st.shares < 2 })}${btn('stock-quick', `Sell all (${st.shares})`, { arg: 'sell-all', small: true, kind: 'danger', disabled: !st.shares })}</div>
            </div>`;

        const market = s.bonds.market.map(b => `<div class="list-row">
            <div><span class="rating r-${b.rating.toLowerCase()}">${b.rating}</span> <strong>${b.name}</strong> <small>${b.duration} mo · ${U.pct(b.couponRate, 2)}/yr${b.type === 'Corp' ? ` · ${b.rating === 'CC' ? 'high' : b.rating === 'BBB' ? 'some' : 'low'} default risk` : ' · no default risk'}</small></div>
            ${btn('bond-buy', 'Buy $1k', { arg: b.id, small: true, kind: 'primary', disabled: s.cash < b.faceValue })}
        </div>`).join('');
        const holdings = s.bonds.holdings.map(b => `<div class="list-row">
            <div><span class="rating r-${b.rating.toLowerCase()}">${b.rating}</span> <strong>${b.name}</strong> <small>${U.pct(b.couponRate, 2)}/yr · ${$(Math.floor(b.faceValue * b.couponRate / 12))}/mo · matures in ${b.monthsLeft} mo</small></div>
            ${btn('bond-sell', 'Sell ($900)', { arg: b.id, small: true })}
        </div>`).join('');
        const bonds = `<div class="kv-grid">${stat('Invested', $(R.bondValue(s)))}${stat('Monthly coupons', $(R.couponIncome(s)))}</div>
            <h4 class="sub">Offerings (refresh monthly)</h4>${market || empty('Sold out this month.')}
            <h4 class="sub">Your bonds</h4>${holdings || empty('No bonds held.')}`;

        const rows = BG.market.list().map(x => {
            const a = s.assets[x.sym];
            if (!a) return '';
            const prevP = a.history.at(-2) ?? a.price, ch = (a.price - prevP) / prevP;
            return `<tr><td><span class="sym">${x.icon} ${x.sym}</span><small>${esc(x.name)}${x.kind === 'stock' ? ` · ${MKrisk(x.vol)} risk` : ''}</small></td>
                <td class="num">${$(a.price)}<small class="${ch >= 0 ? 'pos' : 'neg'}">${ch >= 0 ? '▲' : '▼'}${U.pct(Math.abs(ch), 1)}</small></td>
                <td class="num">${a.shares ? `${a.shares}<small>${signed((a.price - a.avgCost) * a.shares)}</small>` : '—'}</td>
                <td>${btn('asset-trade', 'Trade', { arg: x.sym, small: true })}</td></tr>`;
        });
        const nSec = Object.keys(D.SECTORS).length;
        const table = (list, title) => `<h4 class="sub">${title}</h4><table class="assets"><thead><tr><th>Asset</th><th>Price</th><th>Held</th><th></th></tr></thead><tbody>${list.join('')}</tbody></table>`;
        const nw = R.netWorth(s);
        const deals = Object.entries(D.PRIVATE_DEALS).map(([id, d]) => `<div class="shop-item ${nw < d.minNW ? 'locked' : ''}"><div class="shop-icon">${nw >= d.minNW ? d.icon : '🔒'}</div>
            <div class="shop-info"><strong>${d.name}</strong><small>${nw >= d.minNW ? `Min ${U.short(d.min)} · locked ${d.lock} mo · ~${U.pct(d.ret[0], 1)} to ${U.pct(d.ret[1], 1)}/mo` : `Opens at ${U.short(d.minNW)} net worth`}</small></div>
            ${btn('private-invest', 'Invest', { arg: id, small: true, kind: 'primary', disabled: nw < d.minNW || s.cash < d.min })}</div>`).join('');
        const held = s.privateHoldings.map(h => { const d = D.PRIVATE_DEALS[h.type]; return `<div class="list-row"><div><strong>${d.icon} ${d.name}</strong><small>${$(h.amount)} (in ${$(h.invested)}) · ${h.months >= d.lock ? 'unlocked' : `${d.lock - h.months} mo left`}</small></div>${btn('private-redeem', h.months >= d.lock ? 'Redeem' : 'Exit early (-15%)', { arg: h.id, small: true })}</div>`; }).join('');
        const W = D.WEALTH_MANAGER, m = s.managed;
        const mgr = m
            ? `<div class="kv-grid">${stat('Manager', esc(m.manager))}${stat('Strategy', D.STRATEGIES[m.strategy].name)}${stat('Value', $(m.amount))}${stat('Gain after fees', signed(m.amount - m.invested))}</div>
               <div class="row wrap">${btn('managed-add', 'Add money')}${btn('managed-take', 'Withdraw')}${btn('managed-strategy', 'Change strategy')}${btn('managed-fire', 'Fire manager', { kind: 'ghost' })}</div>
               <small>Fee ${U.pct(W.fee)}/yr of assets, taken monthly. Last month: ${U.pct(m.lastReturn, 1)}. This is separate from your own trading above.</small>`
            : nw >= W.minNW
                ? `<p>Hand part of your money to a professional who invests it for you, in a separate portfolio. You keep trading your own account.</p><div class="row">${btn('managed-hire', '🧑‍💼 Hire a wealth manager', { kind: 'accent' })}</div><small>Min ${$(W.min)} · ${U.pct(W.fee)}/yr fee. Managers vary in skill, and you won't know how good yours is until the reports come in.</small>`
                : `<p class="muted">🔒 Wealth managers take clients worth ${U.short(W.minNW)}+. You're at ${U.short(nw)}.</p>`;
        const limit = BG.market.pledgeLimit(s);
        const borrow = `<div class="kv-grid">${stat('Collateral', $(R.collateral(s)))}${stat('Borrowed', $(R.pledgedDebt(s)))}${stat('Can borrow', $(limit))}${stat('Rate', `${U.pct(BG.market.pledgeRate(s), 2)}/mo`)}</div>
            <div class="row">${btn('pledge-borrow', 'Borrow against shares', { kind: 'primary', disabled: R.collateral(s) < 50000 || limit <= 0 })}</div>
            <small>Rich people rarely sell: they borrow against their stock (and startup equity from Seed on). Loans aren't income, so there's no tax, and the shares keep growing. If shares fall and the loan tops 65% of their value, the bank sells some for you.</small>`;
        return `<div class="grid two">
            ${card('📈 Total market index', stock)}
            <div>
                ${card('🕰️ Price history', sparkline(st.history, { label: 'Stock price history' }))}
                ${card('🏛️ Bonds', bonds)}
            </div>
        </div>
        ${card('🧭 Sectors & individual stocks', `${table(rows.slice(0, nSec), 'Sector funds')}${table(rows.slice(nSec), 'Individual companies')}<small>Sector funds move with the market, more or less (tech swings hardest, healthcare least). Single stocks also jump on earnings and scandals. Diversify, or don't.</small>`)}
        <div class="grid two">
            ${card('🧑‍💼 Wealth manager', mgr)}
            ${BG.corp ? BG.corp.borrowCard(s) : card('📜 Borrow against your shares', borrow)}
        </div>
        ${card('🔐 Private markets', `<div class="shop">${deals}</div>${held ? `<h4 class="sub">Your commitments</h4>${held}` : ''}<small>Only for accredited investors. Higher returns than public markets, but your money is locked up. Money makes money.</small>`)}`;
    };

    // ---- Work -------------------------------------------------------------------
    V.work = (s) => {
        const market = s.jobMarket > 70 ? 'Hot 🔥' : s.jobMarket > 30 ? 'Stable 📊' : 'Cold ❄️';
        const offers = s.jobOffers.map(o => `<div class="offer tier-${o.tier}">
            <div><strong>${esc(o.title)}</strong><small>${o.mode} · ${o.happinessMod > 0 ? `stressful (+${o.happinessMod} happiness decay)` : o.happinessMod < 0 ? `relaxed (${o.happinessMod} happiness decay)` : 'balanced'}</small></div>
            <div class="row"><b>${$(o.salary)}/mo</b>${btn('job-accept', 'Accept', { arg: o.id, kind: 'good', small: true })}</div>
        </div>`).join('');
        const job = s.venture ? `<p>You're the full-time founder of <strong>${esc(s.venture.name)}</strong>, paying yourself ${$(s.venture.salary)}/mo.</p>${btn('tab', 'Go to Hustle →', { arg: 'hustle' })}`
            : s.creative && s.creative.fulltime ? `<p>You're a full-time ${esc(D.CREATIVE_PATHS[s.creative.path].name.toLowerCase())}. No salary: your work pays the bills. Right now that's ${$(BG.creative.passive(s) + BG.creative.famePay(s))}/mo in steady income, plus whatever your moves earn (${$((s.creativeEarnings || { history: [] }).history.reduce((a, b) => a + b, 0))} in the last 12 months).</p>${btn('tab', 'Go to Hustle →', { arg: 'hustle' })}`
            : !s.unemployedMonths && s.income <= 0 ? `<p>${esc(s.job.title)}. No salary coming in.</p><div class="row">${btn('find-job', '🔎 Look for a job', { kind: 'primary' })}</div>`
            : s.unemployedMonths
            ? `<p><strong>Job hunting</strong> · month ${s.unemployedMonths - 1 || 1}. Your last salary was ${$(s.previousIncome)}/mo. After 6 months you'll have to take a temp job at 60% pay.</p>
               <h4 class="sub">Offers this month</h4>${offers || empty('No offers yet. They arrive as months pass.')}`
            : `<div class="kv-grid">${stat('Title', esc(s.job.title))}${stat('Salary', `${$(s.income)}/mo`)}${stat('Work mode', s.job.mode)}${stat('Commute', `${$(R.commute(s))}/mo`)}</div>
               <div class="row">${btn('job-quit', 'Quit & job hunt', { kind: 'danger' })}</div>
               <small>Quitting drops your salary to $0 while you look. Offers depend on the job market.</small>`;

        const ups = Object.entries(D.UPGRADES).map(([id, u]) => `
            <div class="shop-item ${s.upgrades[id] ? 'owned' : ''}">
                <div class="shop-icon">${u.icon}</div>
                <div class="shop-info"><strong>${u.name}</strong><small>${u.desc}</small></div>
                ${s.upgrades[id] ? pill('Owned', 'good') : btn('upgrade', $(u.cost), { arg: id, small: true, kind: 'primary', disabled: s.cash < u.cost || (u.requires && !s.upgrades[u.requires]), title: u.requires && !s.upgrades[u.requires] ? `Needs ${D.UPGRADES[u.requires].name}` : '' })}
            </div>`).join('');

        const deals = s.bizDeals.map(d => { const b = D.BUSINESSES[d.id]; return `<div class="shop-item deal"><div class="shop-icon">${b.icon}</div><div class="shop-info"><strong>${b.name}</strong><small><s>${$(b.cost)}</s> <b>${$(d.price)}</b> · ${d.health}% health · ${esc(d.reason)}</small></div>${btn('biz-deal', 'Buy', { arg: d.id, small: true, kind: 'good', disabled: s.cash < d.price })}</div>`; }).join('');
        const biz = Object.entries(D.BUSINESSES).sort((x, y) => x[1].cost - y[1].cost).map(([id, b]) => {
            const own = s.businesses.find(x => x.id === id);
            if (!own) return `<div class="shop-item">
                <div class="shop-icon">${b.icon}</div>
                <div class="shop-info"><strong>${b.name}</strong><small>${D.BIZ_SECTORS[b.sector].icon} ${D.BIZ_SECTORS[b.sector].name} · up to ${$(b.rev)}/mo · upkeep ${$(b.maint)}</small></div>
                ${btn('biz-buy', $(b.cost), { arg: id, small: true, kind: 'primary', disabled: s.cash < b.cost })}
            </div>`;
            const mult = R.sectorMult(s, b.sector), ceo = s.ceos[R.bizTier(id).id];
            return `<div class="shop-item owned">
                <div class="shop-icon">${b.icon}</div>
                <div class="shop-info"><strong>${b.name}</strong><small>${D.BIZ_SECTORS[b.sector].icon} Worth ${$(R.businessValue(s, own))} · ${$(R.bizRevenue(s, own))}/mo at ${own.health}% health${mult !== 1 ? ` · <span class="${mult > 1 ? 'pos' : 'neg'}">news ${mult > 1 ? '+' : ''}${Math.round((mult - 1) * 100)}%</span>` : ''}</small>${meter(own.health, { tone: own.health < 25 ? 'bad' : undefined })}</div>
                <div class="col">${ceo ? pill('CEO-run', 'good') : btn('biz-maintain', `Fix +20% (${$(b.maint)})`, { arg: id, small: true, disabled: own.health >= 100 })}${btn('biz-sell', 'Sell', { arg: id, small: true, kind: 'ghost' })}</div>
            </div>`;
        }).join('');
        const ceoRows = D.BIZ_TIERS.map(t => {
            const owned = s.businesses.filter(b => R.bizTier(b.id).id === t.id), ceo = s.ceos[t.id];
            if (!owned.length && !ceo) return '';
            const rev = R.tierRevenue(s, t.id);
            return `<div class="list-row"><div><strong>${t.name}</strong><small>${owned.length} business${owned.length === 1 ? '' : 'es'} · ${$(rev)}/mo revenue${ceo ? ` · CEO ${esc(ceo.name)} ${BG.career.ceoStars(ceo.skill)} · costs ${$(t.salary + Math.round(rev * t.cut))}/mo + upkeep` : ` · a CEO costs ${$(t.salary)}/mo + ${Math.round(t.cut * 100)}% of revenue + upkeep`}</small></div>
                ${btn('ceo', ceo ? 'Let go' : `👔 Hire CEO (${$(t.hire)})`, { arg: t.id, small: true, kind: ceo ? 'ghost' : 'accent', disabled: !ceo && s.cash < t.hire })}</div>`;
        }).join('');
        const news = s.bizNews.map(n => `<span class="pill tone-${n.mult >= 1 ? 'good' : 'bad'}">${esc(n.title)} · ${n.months} mo</span>`).join('');
        const manager = `${news ? `<h4 class="sub">In the news</h4><div class="pills">${news}</div>` : ''}
            ${ceoRows ? `<h4 class="sub">Leadership</h4>${ceoRows}` : ''}
            <small>Each size tier needs its own CEO. A CEO repairs health every month and softens bad news (better CEOs, more stars, do both better), but they take a salary plus a cut of revenue. Economic news hits whole sectors. A business at 0% health can go under.</small>`;

        const bv = R.bizValue(s), nwAll = R.netWorth(s);
        const portfolio = s.businesses.length ? `<div class="kv-grid">${stat('Businesses worth', $(bv))}${stat('Share of net worth', nwAll > 0 ? U.pct(bv / nwAll, 1) : '—')}${stat('Revenue', `${$(s.businesses.reduce((a, b) => a + R.bizRevenue(s, b), 0))}/mo`)}${stat('Owned', s.businesses.length)}</div>` : '';
        return `<div class="grid two">
            ${card('💼 Your job', job)}
            ${card('📊 Job market', `<label>Market <b>${market}</b></label>${meter(s.jobMarket, { tone: 'accent' })}<p class="muted">The job market drifts toward the economy (${Math.round(s.economy)}%). Hot markets bring more, better offers.</p>`)}
        </div>
        ${card('🎓 Career upgrades', `<div class="shop">${ups}</div>`)}
        ${deals ? card('🔥 Businesses for sale (this month only)', `<div class="shop">${deals}</div>`) : ''}
        ${card('🏢 Businesses', `${portfolio}<div class="shop">${biz}</div>${manager}`)}`;

    };

    // ---- Trophies -----------------------------------------------------------------
    V.trophies = (s) => {
        const have = BG.game.unlockedAll();
        const total = D.ACHIEVEMENTS.length;
        const got = D.ACHIEVEMENTS.filter(a => have.has(a.id)).length;
        const items = D.ACHIEVEMENTS.map(a => {
            const on = have.has(a.id), thisLife = s.achievements.includes(a.id);
            return `<div class="trophy ${on ? 'on' : ''}"><div class="trophy-icon">${on ? a.icon : '🔒'}</div><strong>${a.title}</strong><small>${a.desc}</small>${thisLife ? pill('This life', 'good') : ''}</div>`;
        }).join('');
        return card(`🏆 Achievements`, `<div class="trophy-progress"><b>${got}/${total}</b> unlocked across all lives ${meter((got / total) * 100, { tone: 'accent' })}</div><div class="trophies">${items}</div>`, { aside: pill(`${s.achievements.length} this life`, 'info') });
    };

    // ---- Settings ---------------------------------------------------------------
    V.settings = (s) => `<div class="grid two">
        ${card('💾 Save', `<p class="muted">The game saves automatically in this browser after every action. Use a save code to move a life to another device.</p>
            <div class="row wrap">${btn('save-export', 'Copy save code')}${btn('save-import', 'Load save code')}</div>`)}
        ${card('🎃 Cheat console', `<div class="row"><input type="text" id="cheat-input" placeholder="Enter code..." aria-label="Cheat code" autocomplete="off">${btn('cheat', 'Apply', { kind: 'primary' })}</div><small>Psst... BudgetGameIsTheBest ?</small>`)}
    </div>
    ${card('⚙️ Game', `<div class="kv-grid">${stat('Mode', D.MODES[s.mode].label)}${stat('Goal', s.noGoal ? 'None (just live)' : s.goal ? `${$(s.goal)} + ${D.WIN_HAPPINESS}% happiness` : 'Reach age 99')}${stat('Age', s.endless ? 'Endless' : 'Normal')}${stat('Played', U.time(s.playTime))}${stat('Version', D.VERSION)}</div>
        <div class="row wrap">${btn('reset-life', '🔄 Start a new life', { kind: 'danger' })}${btn('factory-reset', '⚠️ Factory reset', { kind: 'ghost' })}</div>
        <small>A new life keeps your achievements. A factory reset wipes everything, achievements included.</small>`)}
    ${card('💜 About', `<p>The Budget Game makes learning personal finance fun and accessible: markets, saving, debt and life's surprises, with room for every identity.</p>
        <p class="row wrap" style="align-items:center;gap:.5rem"><span>Enjoying the game? Tips help keep it free.</span><a class="btn sm" href="https://venmo.com/u/Raptor8600" target="_blank" rel="noopener">💸 Tip on Venmo (@Raptor8600)</a></p>`)}`;

    // ---- Month recap ------------------------------------------------------------
    V.recap = (r) => {
        const notes = r.notes.map(n => `<li class="tone-${n.tone}"><strong>${esc(n.title)}</strong>${n.text ? `<span>${esc(n.text)}</span>` : ''}</li>`).join('');
        return `<div class="recap-stats">
                <div><span>Cash</span>${signed(r.cashDelta)}</div>
                <div><span>Net worth</span>${signed(r.nwDelta)}</div>
                <div><span>Happiness</span><span class="${r.happinessDelta >= 0 ? 'pos' : 'neg'}">${r.happinessDelta >= 0 ? '+' : ''}${r.happinessDelta}</span><small>${r.drain ? `includes −${r.drain} monthly wear` : 'wedding glow: no wear'}</small></div>
            </div>
            <details class="recap-budget"><summary>Paycheck & bills: ${signed(r.budget.net)}</summary>
                <table class="budget">${r.budget.lines.map(l => `<tr class="${l.amount >= 0 ? 'in' : 'out'}"><td>${esc(l.label)}</td><td>${$(l.amount, { plus: true })}</td></tr>`).join('')}</table>
            </details>
            ${notes ? `<ul class="recap-list">${notes}</ul>` : '<p class="empty">A quiet month. Nothing unusual happened.</p>'}`;
    };

    V.spark = (values) => sparkline(values, { label: 'Price history' });
    V.helpers = { btn, card, meter, pill, esc };
})(window.BG = window.BG || {});
