/* Screens for: wisdom, traits & experience, endless skip-ahead, health & genes, security & public
   image, billionaire toys, professions, politics, and save slots. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, V = BG.views;
    const { btn, card, meter, pill, esc } = V.helpers;
    const $ = U.money;
    const UB = BG.upbringing, AG = BG.aging, SE = BG.security, P = BG.professions, PO = BG.politics, LX = BG.luxury;
    const stat = (label, value) => `<div class="kv"><span>${label}</span><strong>${value}</strong></div>`;
    const sectorPicker = (id) => `<select id="${id}" aria-label="Industry">${Object.entries(D.SECTORS).map(([k, x]) => `<option value="${k}">${x.icon} ${x.name} (stocks)</option>`).join('')}${Object.entries(D.BIZ_SECTORS).map(([k, x]) => `<option value="${k}">${x.icon || '🏪'} ${x.name} (businesses)</option>`).join('')}</select>`;

    // ---- Who you are: wisdom, traits, experience, skip ahead ----------------------------------------
    V.selfCard = (s) => {
        const w = Math.round(s.wisdom || 0), traits = (s.traits || []).map(t => `<li>${D.TRAITS[t].icon} <b>${D.TRAITS[t].name}</b>: ${D.TRAITS[t].desc}</li>`).join('');
        const apts = UB.topApts(s, 6).map(([a, v]) => `<span class="pill tone-info">${D.APTITUDES[a].icon} ${D.APTITUDES[a].name} ${v}</span>`).join('');
        const nx = s.endless && UB.nextStage(s);
        return card(`🦉 Who you are <small>${esc(UB.stageName(s))}</small>`, `<label>Wisdom <b>${w}</b> <small>${UB.wisdomLabel(w)} · dodge or soften bad luck; every hard lesson adds a little</small></label>${meter(w, { tone: 'accent' })}
            ${traits ? `<h4 class="sub">From your upbringing</h4><ul class="plain">${traits}</ul>` : s.stage === 'adult' ? '<p class="muted small">No upbringing traits: this life skipped childhood. Start as a newborn to earn them.</p>' : ''}
            ${apts ? `<h4 class="sub">Experience</h4><div class="member-tags">${apts}</div><small>Experience from clubs, activities, jobs and your major helps you get hired and promoted in related careers.</small>` : ''}
            ${BG.groups.max ? `<small>Groups you can keep up with: ${BG.groups.max(s)}.</small>` : ''}
            ${nx ? `<div class="row">${btn('skip-stage', `⏩ Skip to ${nx.name.toLowerCase()}${nx.age ? ` (${nx.age})` : ''}`, { kind: 'ghost' })}</div><small>Endless mode: skipped years bring ordinary growth only.</small>` : ''}`);
    };
    const home = V.home;
    V.home = (s) => home(s) + (s.stage === 'adult' || !s.stage ? V.selfCard(s) : '');
    const childHome = V.childHome;
    V.childHome = (s) => childHome(s) + V.selfCard(s);

    // ---- Health -----------------------------------------------------------------------------------------
    V.healthCard = (s) => {
        const h = AG.health(s), parts = AG.healthParts(s), hc = s.healthcare || 'basic';
        const sym = (s.symptoms || []).map(x => { const S = D.SYMPTOMS[x.id]; return `<li>${S.icon} <b>${S.name}</b> <small>(${x.sev >= 1.1 ? 'severe' : x.sev >= 0.7 ? 'moderate' : 'mild'}) ${S.desc}</small></li>`; }).join('');
        const risks = AG.knownRisks(s).map(([k, v]) => `${D.SYMPTOMS[k].icon} ${D.SYMPTOMS[k].name} (${v >= 2.5 ? 'very high' : v >= 1.8 ? 'high' : 'raised'})`).join(', ');
        const nw = R.netWorth(s);
        const plans = Object.entries(D.HEALTHCARE).map(([id, x]) => btn('healthcare', `${x.icon} ${x.name}${x.cost ? ` · ${U.short(x.cost)}/mo` : ''}`, { arg: id, kind: hc === id ? 'good' : '', disabled: x.minNW && nw < x.minNW, title: x.desc + (x.minNW ? ` Needs ${U.short(x.minNW)}+ net worth.` : '') })).join('');
        const lab = s.geneLab ? `<h4 class="sub">🧬 ${esc(s.geneLab.name)}</h4>
            <div class="row wrap">${Object.entries(D.GENE_EDITS).map(([id, g]) => btn('gene-edit', `${g.icon} ${g.name}${s.geneLab.edits.includes(id) ? ' ✓' : ` (${U.short(D.GENE_LAB.editCost)})`}`, { arg: id, small: true, disabled: s.geneLab.edits.includes(id), title: g.desc })).join('')}</div>
            <small>Next biological baby (your eggs or sperm; the embryo if your partner agrees), ${U.short(D.GENE_LAB.embryoCost)} per edit:</small>
            <div class="row wrap">${Object.entries(D.EMBRYO_EDITS).map(([id, g]) => btn('embryo', `${g.icon} ${g.name}`, { arg: id, small: true, kind: (s.embryoPlan || []).includes(id) ? 'good' : 'ghost', title: g.desc })).join('')}</div>`
            : nw >= D.GENE_LAB.minNW ? `<div class="row">${btn('gene-buy', `🧬 Buy a genetics company (${U.short(D.GENE_LAB.cost)})`, { kind: 'primary' })}</div><small>Edit your own genes, and your future kids'. ${U.short(400000)}/mo upkeep.</small>` : '';
        return card('🩺 Health', `<label>Health <b>${h}</b> <small>${AG.label(h)}</small></label>${meter(h)}
            <details class="club-details"><summary>What goes into it</summary><ul>${parts.map(([l, v]) => `<li>${l}: ${v > 0 ? '+' : ''}${v}</li>`).join('')}</ul></details>
            ${sym ? `<h4 class="sub">Conditions</h4><ul class="plain">${sym}</ul>` : '<p class="muted small">No conditions.</p>'}
            <small>${risks ? `Your checkups show a family risk of: ${risks}. Genes can override a healthy life, and a healthy life can beat average genes.` : 'Better healthcare plans run deeper genetic screening.'}${s.endless ? ' Endless: you won\'t grow old.' : ''}</small>
            <h4 class="sub">Healthcare</h4><div class="row wrap">${plans}</div>${lab}`);
    };
    const life = V.life;
    V.life = (s) => life(s) + V.healthCard(s);

    // ---- Security, public image, billionaire toys (Society) ---------------------------------------------------
    V.securityCard = (s) => {
        const t = SE.threat(s), nw = R.netWorth(s);
        const surv = Object.entries(D.SURVEILLANCE).map(([id, x]) => btn('surveil', `${x.icon} ${x.name}${x.cost ? ` · ${$(x.cost)}/mo` : ''}`, { arg: id, small: true, kind: (s.surveillance || 'none') === id ? 'good' : '' })).join('');
        const prot = Object.entries(D.PROTECTION).map(([id, x]) => btn('protect', `${x.icon} ${x.name}${x.cost ? ` · ${U.short(x.cost)}/mo` : ''}`, { arg: id, small: true, kind: (s.protection || 'none') === id ? 'good' : '', disabled: x.minNW && nw < x.minNW, title: (x.desc || '') + (x.minNW ? ` Needs ${U.short(x.minNW)}+.` : '') })).join('');
        const img = SE.prominent(s) ? `<label>Public image <b>${Math.round(s.publicImage ?? 60)}%</b> <small>a liked public figure is a safer one</small></label>${meter(s.publicImage ?? 60, { tone: 'pink' })}
            <div class="row wrap">${Object.entries(D.IMAGE_ACTIONS).map(([id, a]) => btn('image', `${a.icon} ${a.name}${a.cost ? ` (${U.short(a.cost)})` : ''}`, { arg: id, small: true, title: a.desc, disabled: (s.monthly.image || []).includes(id) })).join('')}</div>` : '<small>Public image starts to matter at 60% prestige, 50 fame, or in public office.</small>';
        return card('🛡️ Security', `<label>Threat level <b>${SE.label(t)}</b> <small>${SE.threatParts(s).map(([l, v]) => `${l} +${v}`).join(' · ') || 'nobody is paying attention to you'}</small></label>${meter(t, { tone: t >= 45 ? 'bad' : 'warn' })}
            <h4 class="sub">Home surveillance <small>(stops burglaries)</small></h4><div class="row wrap">${surv}</div>
            <h4 class="sub">Protection <small>(stops attacks)</small></h4><div class="row wrap">${prot}</div>${img}`);
    };
    V.trophyCard = (s) => {
        const nw = R.netWorth(s);
        if (nw < 300e6 && !(s.trophies || []).length) return '';
        const items = Object.entries(D.TROPHIES).map(([id, T]) => {
            const own = (s.trophies || []).find(x => x.id === id);
            return `<div class="shop-item ${own ? 'owned' : ''} ${nw < T.minNW ? 'locked' : ''}"><div class="shop-icon">${T.icon}</div><div class="shop-info"><strong>${T.name}</strong><small>${own ? `Worth ${U.short(own.value)}` : `${U.short(T.cost)}${T.minNW ? ` · needs ${U.short(T.minNW)} net worth` : ''}`}${T.upkeep ? ` · ${U.short(T.upkeep)}/mo upkeep` : ''}</small><small>${T.desc}</small></div>
                ${own ? btn('trophy-sell', 'Sell', { arg: id, small: true, kind: 'ghost' }) : btn('trophy-buy', 'Buy', { arg: id, small: true, kind: 'primary', disabled: nw < T.minNW || s.cash < T.cost })}</div>`;
        }).join('');
        const media = (s.trophies || []).some(t => t.id === 'media') ? `<h4 class="sub">📰 Steer a headline (once a month)</h4><div class="row wrap">${sectorPicker('headline-sector')}${btn('headline', '📈 Hype it', { arg: 'up', small: true, disabled: s.monthly.headline })}${btn('headline', '📉 Trash it', { arg: 'down', small: true, disabled: s.monthly.headline })}</div>` : '';
        return card('💎 Billionaire toys', `<div class="shop">${items}</div>${media}`);
    };
    const society = V.society;
    V.society = (s) => society(s) + `<div class="grid two">${V.securityCard(s)}${V.trophyCard(s)}</div>`;

    // ---- Professions & politics (Work) ---------------------------------------------------------------------------
    V.professionCard = (s) => {
        const p = s.profession, tr = s.training;
        const cur = p ? (() => { const T = D.PROFESSIONS[p.track]; return `<div class="focus-box"><div>${T.icon} <b>${esc(s.job.title)}</b> · ${D.BRANCHES[p.branch].name}</div><small>${p.branch === 'job' ? `${$(s.income)}/mo · ${p.level + 1 < T.ladder.length ? `next: ${T.ladder[p.level + 1][0]}` : 'top of the ladder'}` : `about ${$(p.pay)} this month (it varies)`} · ${p.months} months in</small><div class="row">${btn('prof-leave', 'Leave', { small: true, kind: 'ghost' })}</div></div>`; })() : '';
        const gig = s.sideGig ? `<p>🧑‍💻 Side gig: ${esc(D.PROFESSIONS[s.sideGig.track].freelance.title)} (~${$(s.sideGig.pay)} this month) ${btn('side-leave', 'Stop', { small: true, kind: 'ghost' })}</p>` : '';
        const train = tr ? `<p>${D.PROGRAMS[tr.id].icon} In ${esc(D.PROGRAMS[tr.id].name)}: ${tr.left} of ${tr.total} months left.</p>${meter((1 - tr.left / tr.total) * 100, { tone: 'accent' })}` : '';
        const tracks = Object.entries(D.PROFESSIONS).map(([id, T]) => {
            const q = P.qualified(s, id), apt = UB.apt(s, T.apt);
            const branches = Object.keys(D.BRANCHES).map(b => { const block = P.branchBlock(s, id, b); return btn('prof-enter', `${D.BRANCHES[b].icon} ${b === 'job' ? T.ladder[0][0] : T[b].title}`, { arg: `${id}|${b}`, small: true, disabled: !!block || (p && p.track === id && p.branch === b), title: block || D.BRANCHES[b].desc }); }).join('');
            const side = q && !s.sideGig && (s.income > 0 || s.venture) && !(p && p.track === id && p.branch === 'freelance') ? btn('prof-side', '+ side gig', { arg: id, small: true, kind: 'ghost', title: 'Freelance nights and weekends next to your job' }) : '';
            return `<div class="shop-item ${q ? '' : 'locked'}"><div class="shop-icon">${T.icon}</div><div class="shop-info"><strong>${T.name}</strong><small>${q ? 'Qualified' : `Needs ${T.need.majors ? `a ${T.need.majors.map(m => D.MAJORS[m].name.toLowerCase()).join(' / ')} degree, or ` : ''}${D.PROGRAMS[T.need.program].name.toLowerCase()}`} · ${T.ladder[0][0]} ${$(T.ladder[0][1])} → ${T.ladder.at(-1)[0]} ${$(T.ladder.at(-1)[1])}${apt ? ` · your ${D.APTITUDES[T.apt].name.toLowerCase()} experience: ${apt}` : ''}</small>${BG.comeback && BG.comeback.profHint(s, id) ? `<small class="comeback">${BG.comeback.profHint(s, id)}</small>` : ''}${q ? `<div class="row wrap">${branches}${side}</div>` : ''}</div></div>`;
        }).join('');
        const progs = Object.entries(D.PROGRAMS).map(([id, x]) => { const block = P.programBlock(s, id); return btn('program', `${x.icon} ${x.name} · ${x.months} mo${x.cost ? ` · ${U.short(x.cost)}` : ''}`, { arg: id, small: true, kind: block === 'Done' ? 'good' : '', disabled: !!block, title: `${x.desc}${block && block !== 'Done' ? ` (${block})` : ''}` }); }).join('');
        return card('🧑‍⚕️ Professions', `${cur}${gig}${train}<p class="muted small">Real careers need the right degree or training. Freelance and owning a practice pay unevenly; consulting needs seniority first.</p>
            <div class="shop">${tracks}</div><h4 class="sub">Go back to school</h4><div class="row wrap">${progs}</div>`);
    };
    V.politicsCard = (s) => {
        const p = s.politics || { history: [] }, c = p.campaign, used = s.monthly.campaign || 0, left = PO.MOVES - used;
        let body = '';
        if (c) {
            const o = PO.office(c.office);
            body += `<div class="focus-box"><div>${o.icon} <b>Running for ${o.name.toLowerCase()}</b> · ${c.months} month${c.months > 1 ? 's' : ''} to election day</div>
                <label>You <b>${c.poll.toFixed(1)}%</b> vs ${esc(c.opponent)} <b>${c.opp.toFixed(1)}%</b></label>${meter(c.poll / (c.poll + c.opp) * 100, { tone: c.poll > c.opp ? 'good' : 'warn' })}
                <small>Campaign funds ${$(c.funds)} · ${left} move${left === 1 ? '' : 's'} left this month</small>
                <div class="row wrap">${Object.entries(D.CAMPAIGN_MOVES).map(([id, m]) => btn('campaign', `${m.icon} ${m.name}${m.cost === 'scale' ? ` (${U.short(PO.adCost(s))})` : m.cost ? ` (${$(m.cost)})` : ''}`, { arg: id, small: true, disabled: left <= 0, title: m.desc })).join('')}</div>
                <div class="row">${btn('drop-campaign', 'Drop out', { small: true, kind: 'ghost' })}</div></div>`;
        }
        if (p.office) {
            const o = PO.office(p.office);
            body += `<div class="focus-box"><div>${o.icon} <b>${o.name}</b> · approval ${Math.round(p.approval)}% · term ends in ${Math.max(0, p.termEnd - s.month)} months</div>${meter(p.approval, { tone: 'accent' })}
                <div class="row wrap">${btn('govern', '🤝 Constituent outreach', { arg: 'outreach|', small: true, disabled: left <= 0 })}${btn('leave-office', 'Resign', { small: true, kind: 'ghost' })}</div>
                <h4 class="sub">🎙️ Press conference: steer the news</h4><div class="row wrap">${sectorPicker('press-sector')}${btn('press', '📈 Champion it', { arg: 'up', small: true, disabled: left <= 0 })}${btn('press', '📉 Criticize it', { arg: 'down', small: true, disabled: left <= 0 })}</div>
                <h4 class="sub">📜 Propose a law <small>(one every 6 months)</small></h4><div class="shop">${Object.entries(D.POLICIES).map(([id, L]) => `<div class="shop-item ${(s.laws || []).includes(id) ? 'owned' : ''}"><div class="shop-icon">${L.icon}</div><div class="shop-info"><strong>${L.name}</strong><small>${L.desc}</small></div>${(s.laws || []).includes(id) ? pill('Law', 'good') : btn('govern', 'Propose', { arg: `law|${id}`, small: true, disabled: left <= 0 || s.month - (p.lastLaw ?? -99) < 6 })}</div>`).join('')}</div></div>`;
        }
        const offices = D.OFFICES.map(o => { const block = PO.canRun(s, o.id); return btn('run-office', `${o.icon} ${o.name} · ${o.part ? 'part-time' : 'full-time'} ${$(o.pay)}/mo · fee ${U.short(PO.fee(o.id))}`, { arg: o.id, small: true, disabled: !!block, title: block || `Voters: ${o.voters}` }); }).join('');
        const exp = UB.apt(s, 'politics');
        return card('🏛️ Politics', `${body}${!c ? `<h4 class="sub">Run for office</h4><div class="row wrap">${offices}</div>` : ''}
            <small>${exp ? `Politics experience: ${exp}. ` : ''}Debate club, Model UN, student council, a poli-sci major, and charm all help. Offices make you a target: get security.${(s.laws || []).length ? ` Laws you passed: ${s.laws.map(id => D.POLICIES[id].icon).join(' ')}` : ''}</small>`);
    };
    const work = V.work;
    V.work = (s) => work(s) + `<div class="grid two">${V.professionCard(s)}${V.politicsCard(s)}</div>`;

    // ---- Save slots (Settings, and the start screen) -------------------------------------------------------------
    V.SLOT_COUNT = 12;
    V.slotGrid = (s, onSetup) => {
        const list = BG.state.slots().list.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
        const cells = [];
        for (const x of list) cells.push(`<button type="button" class="save-slot ${s && x.id === s.slotId ? 'current' : ''}" data-action="slot-open" data-arg="${esc(x.id)}">
            <span class="slot-face">${U.avatar(x.avatar || {}, { age: x.age })}</span><span class="slot-name">${esc(x.name)}</span>
            <span class="slot-sub">${x.status === 'died' ? '🕊️ ' : ''}Age ${x.age} · ${esc(x.stage === 'adult' ? (x.job || 'adult') : x.stage)}</span>
            <span class="slot-sub">${U.short(x.nw)}${x.happiness !== undefined ? ` · 😊 ${x.happiness}%` : ''}${x.label ? ` · ${esc(x.label)}` : ''}</span>${BG.state.points(x.id).length ? `<span class="slot-sub">📍 ${BG.state.points(x.id).length} save point${BG.state.points(x.id).length > 1 ? 's' : ''}</span>` : ''}</button>`);
        const empty = onSetup ? 0 : 1; // no cap: as many lives as the browser can hold
        for (let i = 0; i < empty; i++) cells.push(onSetup ? `<div class="save-slot empty"><span class="slot-name">Empty slot</span></div>` : `<button type="button" class="save-slot empty" data-action="slot-save-new"><span class="slot-name">＋ Empty slot</span><span class="slot-sub">Save a copy of this life here</span></button>`);
        return `<div class="slot-grid">${cells.join('')}</div>`;
    };
    V.storageLine = () => {
        const used = BG.state.storageUsed(), cap = 5e6, lives = BG.state.slots().list.length;
        const per = lives ? used / lives : 20000, room = Math.max(0, Math.floor((cap * 0.95 - used) / Math.max(4000, per)));
        return `<b>${lives} li${lives === 1 ? 'fe' : 'ves'} saved</b> (compressed) · using ${(used / 1e6).toFixed(2)} of ~5 MB · room for about ${room} more.`;
    };
    const settings = V.settings;
    V.settings = (s) => card('💾 Save slots', `${V.slotGrid(s)}<small>Your game saves itself to this browser after every move. Tap a life to load, overwrite or delete it, or to use its 3 save points. ${V.storageLine()} Saves live in this browser's storage: clearing site data erases them (use a save code to move between devices).</small>`) + settings(s);
    const setup = V.setup;
    V.setup = () => {
        const html = setup();
        const list = BG.state.slots().list;
        if (!list.length) return html;
        return html.replace('<form class="setup-form card" id="setup-form">', `<section class="card setup-saves"><h2>Continue a saved life</h2>${V.slotGrid(null, true)}</section><form class="setup-form card" id="setup-form">`);
    };
})(window.BG = window.BG || {});
