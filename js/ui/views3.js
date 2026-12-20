/* Screens for lives that start in childhood (Home, Family, School, Jobs, College), your parents
   as an adult, characters & family tree, and the dev panel. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, V = BG.views;
    const { btn, card, meter, pill, esc } = V.helpers;
    const $ = U.money;
    const F = BG.family, CH = BG.childhood;
    const age = (s) => U.age(s.month, s);
    const stat = (label, value) => `<div class="kv"><span>${label}</span><strong>${value}</strong></div>`;
    const gaugeRow = (f, g) => { const v = f[g], G2 = D.GAUGES[g]; const pct = g === 'reputation' ? (v + 100) / 2 : v; return `<label>${G2.icon} ${G2.name} <b>${F.label(g, v)}</b> <small>${g === 'reputation' ? (v > 0 ? '+' : '') + Math.round(v) : Math.round(v) + '%'}</small></label>${meter(pct, { tone: g === 'reputation' ? (v < 0 ? 'bad' : 'warm') : g === 'love' ? 'pink' : 'accent' })}`; };
    const lifeStage = (a) => a < 2 ? 'Baby' : a < 5 ? 'Toddler' : a < 13 ? 'Kid' : a < 18 ? 'Teen' : 'Adult';

    // ---- Stat bar & Home for kids / college students ----------------------------------------------
    const statbar = V.statbar;
    V.statbar = (s) => {
        if (!s.stage || s.stage === 'adult') return statbar(s);
        const k = s.kid, c = s.college;
        return `<div class="stat-tile"><span class="stat-label">Age</span><strong class="stat-value">${age(s)}</strong><span class="stat-sub">${s.stage === 'college' ? 'College' : lifeStage(age(s))}</span></div>
            <div class="stat-tile"><span class="stat-label">Your cash</span><strong class="stat-value ${s.cash < 0 ? 'neg' : ''}">${$(s.cash)}</strong><span class="stat-sub">${s.family && s.family.allowance ? `allowance ${$(s.family.allowance)}/mo` : 'no allowance'}</span></div>
            <div class="stat-tile"><span class="stat-label">${c ? 'College GPA' : 'Grades'}</span><strong class="stat-value">${c ? c.gpa.toFixed(2) : age(s) >= 6 ? k.gpa.toFixed(2) : '—'}</strong><span class="stat-sub">${c ? `Year ${c.year} of ${c.years}` : age(s) >= 6 ? 'GPA' : 'not in school yet'}</span></div>
            <div class="stat-tile"><span class="stat-label">Happiness</span><strong class="stat-value">${s.happiness}%</strong>${meter(s.happiness, { label: 'Happiness' })}<span class="stat-sub">&nbsp;</span></div>
            <div class="stat-tile"><span class="stat-label">${s.family ? 'Family bond' : 'Family'}</span><strong class="stat-value">${s.family ? F.bond(s) + '%' : s.homeless ? 'Couch-surfing' : 'Foster care'}</strong><span class="stat-sub">${s.family ? esc(s.family.last) + ' family' : ''}</span></div>
            ${c ? `<div class="stat-tile"><span class="stat-label">Student loans</span><strong class="stat-value ${c.loans ? 'neg' : ''}">${$(c.loans)}</strong><span class="stat-sub">${esc(D.COLLEGES[c.id].name)}</span></div>` : ''}`;
    };

    const KIND_LABEL = { milestone: '🌱 Growing up', need: '🤲 Needs', want: '✨ Wants', ask: '🙏 Asking your parents', school: '📚 School', bond: '💬 Family', fun: '🎉 Fun', trouble: '😈 Trouble' };
    V.childHome = (s) => {
        const k = s.kid, a = age(s), f = s.family, left = CH.movesLeft(s);
        const groups = {};
        for (const x of CH.actions(s)) (groups[x.kind] = groups[x.kind] || []).push(x);
        const actions = Object.entries(groups).map(([kind, xs]) => `<h4 class="sub">${KIND_LABEL[kind] || kind}</h4><div class="row wrap">${xs.map(x => btn('child-act', `${x.icon} ${x.label}`, { arg: x.id, disabled: left <= 0, kind: kind === 'trouble' ? 'ghost' : '' })).join('')}</div>`).join('');
        const miles = Object.keys(k.milestones).map(m => pill(`✓ ${D.MILESTONES[m]}`, 'good')).join('');
        const where = s.stage === 'college' ? `📚 ${esc(D.COLLEGES[s.college.id].name)}` : f ? `${D.FAMILY_BRACKETS[f.bracket].icon} ${esc(f.home)}` : s.homeless ? '🛋️ A friend\'s couch' : '🧳 Foster care';
        return `<div class="grid two">
            ${card('👤 You', `<div class="who">${V.face(s.avatar, { age: a, size: 'lg' })}<div><div class="who-name">${esc(s.player.first)} ${esc(s.player.last)}, ${a}</div><div class="who-sub">${s.stage === 'college' ? 'College student' : lifeStage(a)} · ${where}</div></div></div>
                <label>Happiness <b>${s.happiness}%</b></label>${meter(s.happiness)}
                <label>Friends & social life <b>${s.socialLife}%</b></label>${meter(s.socialLife, { tone: 'accent' })}
                ${a >= 5 ? `<label>Trouble <b>${Math.round(k.trouble)}%</b> <small>${k.trouble >= 70 ? 'delinquent' : k.trouble >= 40 ? 'a handful' : 'mostly good'}</small></label>${meter(k.trouble, { tone: k.trouble >= 60 ? 'bad' : 'warn' })}` : ''}
                ${k.grounded > 0 ? `<p class="neg">🔒 Grounded for ${k.grounded} more month${k.grounded > 1 ? 's' : ''} (one fewer move each month).</p>` : ''}
                ${miles ? `<div class="member-tags">${miles}</div>` : ''}
                ${s.trustFund ? `<small>🔐 Trust fund: ${$(s.trustFund)} unlocks at 18.</small>` : ''}
                ${s.perks && s.perks.heir ? `<small>👑 Heir of ${esc(s.perks.from)}.</small>` : ''}`)}
            ${card(`🧸 This month <small>(${left} of ${CH.maxMoves ? CH.maxMoves(s) : D.CHILD_MOVES} moves left${BG.energy ? BG.energy.tag(s) : ''})</small>`, actions || '<p class="empty">Nothing to do right now. Hit Next month.</p>')}
        </div>
        ${card('🧠 Your skills', `<div class="kv-grid">${Object.entries(k.skills).map(([n, v]) => stat(D.SKILLS[n], Math.round(v))).join('')}</div><small>Clubs, school, jobs and your home life shape these. They decide your college chances and first job.</small>`)}`;
    };
    const home = V.home;
    V.home = (s) => (!s.stage || s.stage === 'adult' ? home(s) : V.childHome(s));

    // ---- Family -------------------------------------------------------------------------------------
    V.family = (s) => {
        const f = s.family;
        if (!f) return card('🏠 Family', s.homeless ? '<p>You\'re couch-surfing with a friend\'s family. You can still go to school.</p>' : `<p>You're in foster care. Families are looking to adopt; younger kids get adopted faster. Hang in there.</p>${(s.formerFamilies || []).length ? `<small>Before: the ${s.formerFamilies.map(x => esc(x.last)).join(', then the ')} family.</small>` : ''}`);
        const B = D.FAMILY_BRACKETS[f.bracket];
        const parents = f.parents.filter(p => p.alive).map(p => `<div class="member"><div class="member-top"><div class="avatar sm">${['Mom', 'Mama'].includes(p.role) ? '👩' : ['Dad', 'Papa'].includes(p.role) ? '👨' : '🧑'}</div><div><strong>${esc(p.role)}: ${esc(p.name)}</strong><small>${esc(p.job)}${BG.parentjobs ? BG.parentjobs.badge(p) : ''}${p.income ? ` · ${$(p.income)}/mo` : ''}${p.degree ? ' · college grad' : ''}${p.isFormerSelf ? ' · (your previous character)' : ''}</small></div></div><label>Bond <b>${p.bond}%</b></label>${meter(p.bond, { tone: 'pink' })}</div>`).join('');
        const adult = !s.stage || s.stage === 'adult';
        return `<div class="grid two">
            ${card(`${B.icon} The ${esc(f.last)} family`, `<p class="muted">${B.name} · ${esc(f.home)}${f.origin === 'adopted' ? ' · adopted you' : f.origin === 'adult-adopted' ? ' · your chosen family' : ''}${!f.together && f.parents.length > 1 ? ' · divorced' : ''}${f.custody === 'shared' ? ' · you split time between homes' : ''}</p>
                <div class="members">${parents}</div>
                <div class="row wrap">${adult ? btn('family-visit', '🍲 Visit / call', { disabled: s.monthly.familyVisit }) : ''}${btn('family-ask', '💵 Ask for money')}</div>
                ${f.fallingOut ? '<p class="neg">🧊 You and your parents aren\'t really speaking.</p>' : ''}`)}
            ${card('📊 What they\'re like', `${['love', 'generosity', 'strictness'].map(g => gaugeRow(f, g)).join('')}${f.together ? gaugeRow(f, 'stability') : ''}${gaugeRow(f, 'reputation')}
                <small>${f.generosity >= 90 ? 'They\'ll give you almost anything, as often as you ask.' : 'They remember how often you ask for money.'}</small>`)}
        </div>
        ${card('💰 Family money', `<div class="kv-grid">${stat('Household income', `${$(F.income(f))}/mo`)}${stat('Savings', $(f.savings))}${stat('Debt', $(f.debt))}${stat('Money stress', ['Comfortable', 'Tight', 'Drowning'][f.hardship])}${!adult ? stat('Your allowance', f.allowance ? `${$(f.allowance)}/mo` : f.givesAllowance ? 'Not yet' : 'They don\'t do allowances') : ''}</div>
            <small>Your family budgets every month too: income, bills, debt. Hard times mean no extras, more fighting, and in the worst cases, a family can fall apart.</small>`)}`;
    };

    // ---- School -------------------------------------------------------------------------------------
    V.school = (s) => {
        const k = s.kid, a = age(s);
        if (!k) return '';
        if (a < 4) return card('📚 School', '<p class="empty">Too little for school. For now, the whole world is your classroom.</p>');
        const clubs = Object.entries(D.CLUBS).filter(([, c]) => a >= c.minAge).map(([id, c]) => {
            const on = k.clubs.includes(id);
            return `<div class="shop-item ${on ? 'owned' : ''}"><div class="shop-icon">${c.icon}</div><div class="shop-info"><strong>${esc(c.name)}</strong><small>${$(c.fee)}/mo (your parents pay) · ${Object.keys(D.CLUB_SKILLS[id] || {}).map(x => D.SKILLS[x]).join(', ')}</small></div>${on ? btn('child-quit-club', 'Quit', { arg: id, small: true, kind: 'ghost' }) : btn('child-club', 'Ask to join', { arg: id, small: true, disabled: k.clubs.length >= D.MAX_CLUBS })}</div>`;
        }).join('');
        const extras = Object.entries(D.EXTRAS).filter(([, e]) => a >= e.age).map(([id, e]) => {
            const on = k.extras.includes(id), wins = k.awards.filter(x => x.id === id);
            return `<div class="shop-item ${on ? 'owned' : ''}"><div class="shop-icon">${e.icon}</div><div class="shop-info"><strong>${esc(e.name)}</strong><small>${D.SKILLS[e.skill]}${e.leadership ? ' · leadership' : ''}${e.service ? ` · ${k.serviceHours} hours so far` : ''}${wins.length ? ` · 🏅 ${wins.map(w => ['school', 'regional', 'state', 'NATIONAL'][w.level]).join(', ')}` : ''}</small></div>${on ? btn('extra-quit', 'Quit', { arg: id, small: true, kind: 'ghost' }) : btn('extra-join', 'Join', { arg: id, small: true, disabled: k.extras.length >= D.MAX_EXTRAS })}</div>`;
        }).join('');
        let college = '';
        if (a >= 15 && s.stage === 'child') {
            const st = CH.strength(s);
            const apps = Object.entries(D.COLLEGES).map(([id, c]) => {
                const applied = k.applied.includes(id), chance = Math.round(CH.admitChance(s, id) * 100);
                return `<div class="shop-item ${applied ? 'owned' : ''}"><div class="shop-icon">${c.icon}</div><div class="shop-info"><strong>${esc(c.name)}</strong><small>${$(c.tuition)}/yr · ${c.selectivity ? `your odds ~${chance}%` : 'open admission'}${c.years ? ` · ${c.years}-year` : ''} · ${esc(c.desc)}</small></div>${applied ? pill('Applied', 'good') : btn('college-apply', `Apply (${$(D.APP_FEE)})`, { arg: id, small: true, disabled: a < 17 || k.applied.length >= D.MAX_APPLICATIONS, title: a < 17 ? 'Applications open at 17' : '' })}</div>`;
            }).join('');
            const sch = Object.entries(D.SCHOLARSHIPS).map(([id, x]) => `<li>${esc(x.name)} <small>(${x.amount > 100000 ? 'full tuition' : $(x.amount) + '/yr'}): ${esc(x.why)}</small></li>`).join('');
            college = card('🎓 College', `<label>Application strength <b>${st.total}/100</b></label>${meter(st.total, { tone: 'accent' })}
                <small>Grades ${Math.round(st.parts.grades)} · tests ${Math.round(st.parts.tests)} (SAT ${k.sat || '—'}) · essay ${Math.round(st.parts.essay)} · activities ${Math.round(st.parts.activities)} · awards ${st.parts.awards} · leadership ${st.parts.leadership} · your story ${st.parts.story}${st.parts.trouble ? ` · trouble ${st.parts.trouble}` : ''}</small>
                <div class="shop">${apps}</div>
                <details class="club-details"><summary>Scholarships you could win</summary><ul>${sch}</ul></details>
                <small>${a < 17 ? 'Applications open at 17. ' : ''}Decisions arrive on your 18th birthday, with scholarship offers and what your parents will chip in.</small>`);
        }
        return `<div class="grid two">
            ${card('📄 Grades', a >= 6 ? `<label>GPA <b>${k.gpa.toFixed(2)}</b></label>${meter(k.gpa / 4 * 100, { tone: k.gpa >= 3 ? 'accent' : k.gpa < 2 ? 'bad' : 'warn' })}<small>Studying, homework help, smarts and a calm home raise it. Trouble, too many work hours and stress lower it. Report cards come once a year.</small>` : '<p>Preschool! Finger paint and nap time.</p>')}
            ${card(`🏅 Clubs & sports <small>(${k.clubs.length}/${D.MAX_CLUBS})</small>`, `<div class="shop">${clubs}</div>`)}
        </div>
        ${a >= 8 ? card(`🏆 Extracurriculars & competitions <small>(${k.extras.length}/${D.MAX_EXTRAS})</small>`, `<div class="shop">${extras}</div><small>Competitions happen about once a year. Wins can go school → regional → state → national, and colleges love them.</small>`) : ''}
        ${college}`;
    };

    // ---- Teen jobs ----------------------------------------------------------------------------------
    V.jobs = (s) => {
        const k = s.kid;
        if (!k) return '';
        const list = Object.entries(D.TEEN_JOBS).map(([id, j]) => {
            const on = k.job === id, block = CH.jobBlock(s, id);
            return `<div class="shop-item ${on ? 'owned' : ''} ${block ? 'locked' : ''}"><div class="shop-icon">${j.icon}</div><div class="shop-info"><strong>${esc(j.name)}</strong><small>~${$(j.pay)}/mo · ${j.hours} hrs/week · builds ${D.SKILLS[j.skill]}${block ? ` · ${block}` : ''}</small><small>${esc(j.desc)}</small></div>${on ? btn('teen-quit', 'Quit', { small: true, kind: 'ghost' }) : btn('teen-job', 'Apply', { arg: id, small: true, disabled: !!block || !!k.job })}</div>`;
        }).join('');
        return card('💼 Jobs & hustles', `<p class="muted">Earn your own money. More hours means more cash, but less time to study.${k.earned ? ` You've earned ${$(k.earned)} so far.` : ''}</p><div class="shop">${list}</div>`);
    };

    // ---- College ------------------------------------------------------------------------------------
    V.college = (s) => {
        const c = s.college, k = s.kid;
        if (!c) return '';
        const col = D.COLLEGES[c.id], M = D.MAJORS[c.major], left = CH.movesLeft(s);
        const clubs = Object.entries(D.CAMPUS_CLUBS).map(([id, x]) => { const on = c.clubs.includes(id); return `<div class="shop-item ${on ? 'owned' : ''}"><div class="shop-icon">${x.icon}</div><div class="shop-info"><strong>${esc(x.name)}</strong><small>${D.SKILLS[x.skill]}${x.jobs ? ' · helps land internships' : ''}</small></div>${on ? btn('college-act', 'Leave', { arg: `leaveclub|${id}`, small: true, kind: 'ghost' }) : btn('college-act', 'Join', { arg: `club|${id}`, small: true, disabled: c.clubs.length >= 3 })}</div>`; }).join('');
        const greek = Object.entries(D.GREEK).map(([id, g]) => btn('college-act', c.greek === id ? `${g.icon} ${g.name}: member (leave)` : `${g.icon} Rush ${g.name.toLowerCase()} (${$(g.cost)}/mo)`, { arg: `greek|${id}`, kind: c.greek === id ? 'good' : '', disabled: (!!c.greek && c.greek !== id) || (!c.greek && left <= 0), title: g.desc })).join('');
        const jobs = Object.entries(D.CAMPUS_JOBS).map(([id, j]) => btn('college-act', c.job === id ? `${j.icon} ${j.name}: working (quit)` : `${j.icon} ${j.name} (${$(j.pay)}/mo)`, { arg: `job|${id}`, kind: c.job === id ? 'good' : '', disabled: !!c.job && c.job !== id })).join('');
        const majors = Object.entries(D.MAJORS).filter(([id]) => id !== c.major).map(([id, m]) => `<option value="${id}">${m.icon} ${m.name}</option>`).join('');
        return `<div class="grid two">
            ${card(`${col.icon} ${esc(col.name)}`, `<div class="kv-grid">${stat('Major', `${M.icon} ${M.name}`)}${stat('Year', `${c.year} of ${c.years}`)}${stat('GPA', c.gpa.toFixed(2))}${stat('Student loans', $(c.loans))}${stat('Scholarships', `${$(c.scholarship)}/yr`)}${stat('Internships', c.internships)}</div>
                ${meter(c.gpa / 4 * 100, { tone: 'accent' })}
                <h4 class="sub">This month <small>(${left} moves left${BG.energy ? BG.energy.tag(s) : ''})</small></h4>
                <div class="row wrap">${btn('child-act', '📚 Study', { arg: 'study', disabled: left <= 0 })}${btn('college-act', '🎉 Go to a party', { arg: 'party|', disabled: left <= 0 })}${btn('college-act', '💼 Apply for an internship', { arg: 'intern|', disabled: left <= 0 })}${btn('child-act', '🛹 Hang out', { arg: 'friends', disabled: left <= 0 })}${s.family ? btn('child-act', '💬 Call home', { arg: 'talk', disabled: left <= 0 }) : ''}</div>
                <div class="row"><select id="major-pick" aria-label="Change major">${majors}</select>${btn('change-major', 'Change major', { kind: 'ghost' })}</div>
                <small>First job after graduation ≈ ${$(M.salary)}/mo, adjusted for your GPA, school prestige, internships and network.</small>`)}
            ${card('🏛️ Greek life', `<div class="row wrap">${greek}</div><small>Big social life, a network that hires, and lower grades.</small>`)}
        </div>
        ${card('🎭 Campus clubs <small>(up to 3)</small>', `<div class="shop">${clubs}</div>`)}
        ${card('☕ Campus jobs', `<div class="row wrap">${jobs}</div><small>Pay goes to your living costs. More hours, lower GPA.</small>`)}`;
    };

    // ---- Adult: your parents (in the Life tab) -----------------------------------------------------
    const life = V.life;
    V.life = (s) => {
        const f = s.family;
        const parents = f ? card(`👪 Your parents · the ${esc(f.last)} family`, `<p class="muted">${f.parents.filter(p => p.alive).map(p => `${esc(p.role)} ${esc(p.name)} (bond ${p.bond}%)`).join(' · ')}${f.origin === 'adult-adopted' ? ' · your chosen family' : ''}</p>
            <div class="row wrap">${btn('family-visit', '🍲 Visit / call', { disabled: s.monthly.familyVisit })}${btn('family-ask', '💵 Ask for money')}${btn('tab', 'Details', { arg: 'family', kind: 'ghost' })}</div>
            ${f.fallingOut ? '<small class="neg">🧊 Estranged. Very social people sometimes find a chosen family.</small>' : ''}`) : '';
        return life(s) + parents;
    };

    // ---- Settings: characters, family tree, dev tools -------------------------------------------------
    const settings = V.settings;
    V.characters = (s) => {
        const sl = BG.state.slots();
        const byDyn = {};
        for (const x of sl.list) (byDyn[x.dynasty] = byDyn[x.dynasty] || []).push(x);
        const trees = Object.values(byDyn).map(list => {
            list.sort((a, b) => a.generation - b.generation);
            return `<div class="tree"><h4 class="sub">🌳 The ${esc(list[0].family)} line</h4>${list.map(x => {
                const parent = list.find(p => p.id === x.parent);
                return `<div class="shop-item ${x.id === s.slotId ? 'owned' : ''}"><div class="shop-icon">${U.avatar(x.avatar || {}, { age: x.age })}</div><div class="shop-info"><strong>${esc(x.name)}${x.id === s.slotId ? ' (playing)' : ''}</strong><small>Gen ${x.generation} · age ${x.age} · ${x.status === 'died' ? '🕊️ passed away' : x.status === 'retired' ? '🪑 passed the torch' : x.stage === 'adult' ? 'adult' : x.stage} · net worth ${U.short(x.nw)}${parent ? ` · child of ${esc(parent.name)}` : ''}</small></div>
                    <div class="col">${x.id !== s.slotId && x.status === 'alive' ? btn('slot-switch', 'Play', { arg: x.id, small: true, kind: 'primary' }) : ''}${x.id !== s.slotId ? btn('slot-delete', 'Delete', { arg: x.id, small: true, kind: 'ghost' }) : ''}</div></div>`;
            }).join('')}</div>`;
        }).join('');
        return card('👥 Characters & family tree', `${trees || '<p class="empty">Just you so far.</p>'}<small>Every life saves separately. When a character dies of old age, you can continue as one of their kids, who inherits the estate and a legacy perk. You can also pass the torch early (from a kid's card in Life), with no perk.</small>`);
    };
    V.devPanel = (s) => !BG.dynasty.isDev() ? '' : card('🛠️ Dev tools', `<div class="row wrap"><input type="number" id="dev-cash" placeholder="Amount" aria-label="Cash amount" min="0">${btn('dev-cash', '➕ Add to checking', { arg: 'add', kind: 'primary' })}${btn('dev-cash', '➖ Remove from checking', { arg: 'remove', kind: 'ghost' })}</div>
        ${s.family ? `<div class="row wrap">${Object.keys(D.GAUGES).map(g => `<label class="field"><span>${D.GAUGES[g].icon} ${D.GAUGES[g].name}</span><input type="number" id="dev-g-${g}" value="${s.family[g]}" min="${g === 'reputation' ? -100 : 0}" max="100"></label>`).join('')}<label class="field"><span>Family bracket</span><select id="dev-bracket">${Object.entries(D.FAMILY_BRACKETS).map(([k, b]) => `<option value="${k}" ${k === s.family.bracket ? 'selected' : ''}>${b.icon} ${b.name}</option>`).join('')}</select></label></div>${btn('dev-family', 'Apply family settings')}` : ''}
        <div class="row wrap"><input type="number" id="dev-prestige" placeholder="Prestige 0-100" aria-label="Prestige">${btn('dev-prestige', 'Set prestige')}</div>
        <small>Only visible in dev mode (type the dev code in the cheat console again to turn it off).</small>`);
    V.settings = (s) => settings(s) + V.characters(s) + (BG.dynasty.isDev() ? card('🛠️ Dev tools', '<p class="small">Dev tools moved to their own <b>🛠️ Dev</b> tab.</p>') : '');

    // The exact-age box follows the stage you pick: only ages inside that stage (and none for adult starts).
    V.syncMinorAge = () => {
        if (typeof document === 'undefined' || !document.querySelector) return;
        const pick = document.querySelector('input[name="stage"]:checked'), box = document.querySelector('input[name="minor_age"]'), lab = document.getElementById('minor-age-label');
        if (!box) return;
        const st = pick && D.START_STAGES[pick.value];
        if (!st || !st.kid) { box.disabled = true; box.value = ''; box.placeholder = 'Only for kid stages'; if (lab) lab.textContent = 'Exact starting age (optional): pick a kid stage first'; return; }
        const [lo, hi] = st.range || [st.age, st.age];
        box.disabled = lo === hi; box.min = lo; box.max = hi; box.placeholder = `${st.age}`;
        if (box.value !== '' && (Number(box.value) < lo || Number(box.value) > hi)) box.value = '';
        if (lab) lab.textContent = lo === hi ? `Exact starting age: ${lo} (${st.name.toLowerCase()})` : `Exact starting age (optional, ${lo}-${hi} for a ${st.name.toLowerCase()})`;
    };
    if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('change', (e) => { if (e.target && e.target.name === 'stage') V.syncMinorAge(); });
        document.addEventListener('input', (e) => { const b = e.target; if (b && b.name === 'minor_age' && b.value !== '') { const n = Number(b.value); if (n > Number(b.max)) b.value = b.max; } });
    }
    // Goal and age follow the difficulty: the default goal shows the chosen difficulty's suggestion, and
    // endless mode can only be picked for a no-goal life.
    V.syncGoal = () => {
        if (typeof document === 'undefined' || !document.querySelector) return;
        const mode = document.querySelector('input[name="mode"]:checked'), opt = document.getElementById('goal-default');
        const m = mode && D.MODES[mode.value];
        if (opt && m && m.goal) opt.textContent = `${U.short(m.goal)} (${m.label}'s suggested goal)`;
        const goal = document.querySelector('select[name="goal_amt"]'), ageSel = document.querySelector('select[name="age_mode"]');
        if (!goal || !ageSel) return;
        const endless = ageSel.querySelector('option[value="endless"]'), none = goal.value === 'none';
        if (endless) { endless.disabled = !none; endless.textContent = none ? 'Endless: no dying of old age' : 'Endless: no dying of old age (pick "No goal" first)'; }
        if (!none && ageSel.value === 'endless') ageSel.value = 'normal';
    };
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', (e) => { const n = e.target && e.target.name; if (n === 'mode' || n === 'goal_amt' || n === 'age_mode') V.syncGoal(); });
    // Dev fields on the setup screen.
    const setup = V.setup;
    V.setup = () => {
        const html = setup();
        const dev = BG.dynasty.isDev();
        const stages = Object.entries(D.START_STAGES).map(([id, st]) => `<label class="mode-card"><input type="radio" name="stage" value="${id}" ${id === 'young' ? 'checked' : ''}><span class="mode-name">${st.icon} ${st.name}</span><span class="mode-meta">Age ${st.age}${st.desc ? ` · ${st.desc}` : st.kid ? ' · random birth family' : ''}</span></label>`).join('');
        const goals = [[100000, '$100k'], [250000, '$250k'], [500000, '$500k'], [1e6, '$1 million'], [10e6, '$10 million'], [100e6, '$100 million'], [1e9, '$1 billion'], ['none', 'No goal (just live)']];
        const start = `<fieldset class="modes stages"><legend>Where does your story start?</legend>${stages}</fieldset>
            <label class="field"><span id="minor-age-label">Exact starting age (optional): pick a kid stage first</span><input type="number" name="minor_age" min="0" max="17" placeholder="Only for kid stages" disabled></label>
            <p class="setup-warn">⚠️ ${BG.upbringing.WARN} Starting as a newborn gets you all of it.</p>
`;
        const goalAge = `<div class="field-row">
                <label class="field"><span>🎯 Goal</span><select name="goal_amt"><option value="" id="goal-default">${U.short(D.MODES.medium.goal)} (Medium's suggested goal)</option>${goals.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
                <label class="field"><span>⏳ Age</span><select name="age_mode"><option value="normal">Normal: you grow old and die</option><option value="endless" disabled>Endless: no dying of old age (pick "No goal" first)</option></select></label>
            </div>
            <p class="muted small">Difficulty sets how much money you start with. Your goal is the net worth you're aiming for (with ${D.WIN_HAPPINESS}% happiness); it starts at the difficulty's suggestion and you can change it. With a goal you age normally. Endless (no dying of old age, longer stages) is only for "No goal" lives.</p>`;
        const num = (name, label, lo, hi) => `<label class="field"><span>${label}</span><input type="number" name="${name}" min="${lo}" max="${hi}" placeholder="Random"></label>`;
        const devBlock = `<fieldset class="dev-setup" id="dev-setup" ${dev ? '' : 'hidden'}><legend>🛠️ Dev: choose your birth family</legend>
                <p class="muted small">Leave anything blank (or on Random) to roll it.</p>
                <div class="field-row">
                    <label class="field"><span>Tax bracket</span><select name="dev_bracket"><option value="">Random</option>${Object.entries(D.FAMILY_BRACKETS).map(([k, b]) => `<option value="${k}">${b.icon} ${b.name}</option>`).join('')}<option value="billion">💎 Old money: billionaires</option></select></label>
                    <label class="field"><span>Famous?</span><select name="dev_special"><option value="">Random (rare)</option><option value="none">Ordinary family</option><option value="celeb">🌟 A celebrity parent</option><option value="royal">👑 Royal family</option></select></label>
                    <label class="field"><span>Parent with a record?</span><select name="dev_record"><option value="">Random (rare)</option><option value="none">No</option><option value="served">⛓️ Served time before you were born</option><option value="inside">⛓️ In prison right now</option></select></label>
                    <label class="field"><span>Parents</span><select name="dev_single"><option value="">Random</option><option value="mf">👩‍👨 Mom &amp; Dad</option><option value="ff">👩‍👩 Two moms</option><option value="mm">👨‍👨 Two dads</option><option value="no">Two parents (random)</option><option value="mom">👩 Single mom</option><option value="dad">👨 Single dad</option><option value="yes">Single parent (random)</option></select></label>
                </div>
                <div class="field-row">
                    ${num('dev_siblings', '👫 Siblings (0-8)', 0, 8)}
                    <label class="field"><span>🐾 Family pet</span><select name="dev_pet"><option value="">Random</option><option value="none">No pet</option>${Object.entries(BG.kidlife ? BG.kidlife.PETS : {}).map(([k, i]) => `<option value="${k}">${i} ${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select></label>
                </div>
                <div class="field-row">
                    <label class="field"><span>🧒 Birth order</span><select name="dev_order"><option value="">Random</option><option value="oldest">Oldest</option><option value="middle">Middle (2+ siblings)</option><option value="youngest">Youngest</option></select></label>
                    <label class="field"><span>🍼 More babies later</span><select name="dev_future"><option value="">Random</option><option value="more">Likely</option><option value="none">Never</option></select></label>
                </div>
                <div class="field-row">
                    <label class="field"><span>⭐ Favorite child</span><select name="dev_fav"><option value="">Random</option><option value="me">Always me</option></select></label>
                    <label class="field"><span>💍 Parents' marriage</span><select name="dev_solid"><option value="">Random</option><option value="yes">Rock solid (never divorce)</option></select></label>
                </div>
                <div class="field-row">${['love', 'generosity', 'strictness', 'stability'].map(g => num('dev_' + g, `${D.GAUGES[g].icon} ${D.GAUGES[g].name} (0-100)`, 0, 100)).join('')}${num('dev_reputation', `${D.GAUGES.reputation.icon} Reputation (-100 to 100)`, -100, 100)}</div>
            </fieldset>`;
        const cheat = `<details class="club-details setup-cheat"><summary>🎃 Have a code?</summary><div class="row"><input type="text" id="setup-cheat" placeholder="Enter code..." aria-label="Cheat code" autocomplete="off"><button type="button" class="btn" data-action="setup-cheat">Apply</button></div><small>Money codes work once you're playing (Settings tab).</small></details>`;
        return html.replace('<fieldset class="modes"><legend>Difficulty</legend>', start + '<fieldset class="modes"><legend>Difficulty</legend>').replace('<button type="submit"', goalAge + devBlock + cheat + '<button type="submit"');
    };
})(window.BG = window.BG || {});
