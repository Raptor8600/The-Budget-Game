/* v2.1 screens: Life (dating, family, self-care), Hustle (founder + creative careers),
   Society (prestige, clubs, philanthropy), plus shared pieces like avatars and dating profiles. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util;
    const V = BG.views;
    const { btn, card, meter, pill } = V.helpers;
    const esc = U.esc, $ = U.money;
    const empty = (t) => `<p class="empty">${t}</p>`;
    const stat = (label, value) => `<div class="kv"><span>${label}</span><strong>${value}</strong></div>`;

    V.face = (av, o = {}) => `<div class="avatar ${o.size || ''}" aria-hidden="true">${U.avatar(av, { age: o.age })}</div>`;
    const GRp = { available: (s, id) => BG.groups.available(s, id) };
    const KIDS_WISH = { yes: '👶 Wants kids', maybe: '🤷 Open to kids', no: "🚫 Doesn't want kids" };

    V.profileCard = (p, o = {}) => `<div class="profile ${o.compact ? 'compact' : ''}">
        <div class="profile-top">${V.face(p.avatar, { size: o.compact ? '' : 'lg' })}<div>
            <div class="who-name">${esc(p.name)}, ${p.age} <small>${esc(p.pronouns)}</small></div>
            <div class="who-sub">💼 ${esc(p.job.title)}${o.salary ? ` · ${$(p.job.salary)}/mo` : ''}</div>
            <div class="who-sub">${esc((D.ETHNICITIES[p.ethnicity] || {}).label || '')}</div>
        </div></div>
        ${p.lookingFor ? `<div class="profile-line">🤝 <span>Looking for ${esc(p.lookingFor)}</span></div>` : ''}<div class="profile-line">✨ <span>Dream: ${esc(U.pw(p, p.dream))}</span></div>
        <div class="pills">${(p.traits || [p.trait]).map(t => pill(esc(t), 'info')).join('')}${p.interests.map(i => pill(D.INTERESTS[i], 'good')).join('')}</div>
        <div class="profile-line">💬 <span>${esc(p.style || '')}</span></div>
        <div class="profile-line"><span>${KIDS_WISH[p.wantsKids] || ''}</span></div>
    </div>`;

    // ---- Setup avatar picker -----------------------------------------------------------
    V.avatarPicker = (av, prefix = '') => {
        const chips = (name, entries, sel) => entries.map(([v, label]) => `<label class="radio-chip"><input type="radio" name="${prefix}${name}" value="${v}" ${String(v) === String(sel) ? 'checked' : ''}><span>${label}</span></label>`).join('');
        return `<div class="avatar-picker">
            <div class="avatar xl" id="${prefix}avatar-preview" aria-live="polite">${U.avatar(av)}</div>
            <div class="avatar-opts">
                <div class="field"><span>Face</span><div class="radio-row">${chips('base', Object.entries(D.FACE_BASES).map(([k, l]) => [k, `<i class="em" data-k="base" data-v="${k}">${U.avatar({ ...av, base: k })}</i> ${l}`]), av.base)}</div></div>
                <div class="field"><span>Skin tone</span><div class="radio-row">${chips('tone', D.SKIN_LABELS.map((l, i) => [i, `<i class="em" data-k="tone" data-v="${i}" title="${l}">${U.avatar({ base: av.base, tone: i })}</i>`]), av.tone)}</div></div>
                <div class="field"><span>Hair</span><div class="radio-row">${chips('hair', Object.entries(D.HAIR).map(([k, l]) => [k, `<i class="em" data-k="hair" data-v="${k}">${U.avatar({ ...av, hair: k })}</i> ${l}`]), av.hair)}</div></div>
            </div>
        </div>`;
    };

    // ---- Life ------------------------------------------------------------------------
    function relationship(s) {
        const p = s.partner, exp = s.monthly.experiences;
        if (!p) {
            const left = BG.dating.SWIPES_PER_MONTH - s.monthly.swipes;
            const matches = s.matches.map(m => `<div class="match">
                ${V.face(m.avatar)}
                <div class="match-info"><strong>${esc(m.name)}, ${m.age}</strong><small>${esc(m.job.title)} · ${m.interests.map(i => D.INTERESTS[i].split(' ')[0]).join(' ')}</small></div>
                <div class="row">${btn('match-view', 'Profile', { arg: m.id, small: true, kind: 'ghost' })}${btn('match-ask', BG.aro.is(s) ? 'Hang out' : 'Ask out', { arg: m.id, small: true, kind: 'primary' })}${btn('match-unmatch', '✕', { arg: m.id, small: true, kind: 'ghost', title: 'Unmatch' })}</div>
            </div>`).join('');
            const aro = BG.aro.is(s);
            return `<p>${aro ? BG.aro.words.single : "You're single"}${s.exes.length ? ` (${aro ? 'past' : 'exes'}: ${s.exes.map(esc).join(', ')})` : ''}${aro ? '' : '.'}</p>
                <div class="row">${btn('dating-app', `${aro ? BG.aro.words.app : '💘 Open the dating app'} (${$(BG.dating.SWIPE_COST)}) · ${left} left`, { kind: 'accent', disabled: left <= 0 })}</div>
                <small>${aro ? BG.aro.words.hint : 'Read each profile and choose how to reach out: the right opener for the right person raises your odds, and what they love decides which dates go well.'}</small>
                ${BG.datingPlus ? BG.datingPlus.filterForm(s) : ''}
                <h4 class="sub">Matches</h4>${matches || empty('No matches yet.')}`;
        }
        const pl = BG.aro.platonic(s), AW = BG.aro.words;
        const stage = pl ? (p.status === 'seeing' ? `${AW.status.seeing} · ${p.dates} hangout${p.dates === 1 ? '' : 's'}` : AW.status[p.status]) : { seeing: `Seeing each other · ${p.dates} date${p.dates === 1 ? '' : 's'}`, dating: 'Going steady 💑', engaged: 'Engaged 💍', married: 'Married 💒' }[p.status];
        const head = `<div class="partner">${V.face(p.avatar, { age: p.age })}
            <div><div class="who-name">${esc(p.name)} <small>${esc(p.pronouns)}</small></div>
            <div class="who-sub">${stage}${p.sick ? ' · 🤒 sick' : ''}</div>
            <div class="who-sub">💼 ${esc(p.job.title)} · ${$(p.job.salary)}/mo${p.jobHunt ? ' · 🔎 job hunting' : ''}</div></div>
            ${btn('partner-view', 'Profile', { arg: 'partner', small: true, kind: 'ghost' })}</div>${BG.spouse ? BG.spouse.box(s, p) : ''}`;
        if (p.status === 'seeing') {
            const ready = p.dates >= 2;
            return `${head}
                <label>${pl ? AW.meter : 'Chemistry'} <b>${Math.round(p.score)}%</b></label>${meter(p.score, { tone: 'pink' })}
                <div class="pills">${p.interests.map(i => pill(D.INTERESTS[i], 'good')).join('')}</div>
                <small>💬 ${esc(p.style)}</small>
                <h4 class="sub">${pl ? 'Getting close' : 'Dating'} <small>(${exp}/3 ${pl ? 'hangouts' : 'dates'} this month)</small></h4>
                <div class="row wrap">${btn('date-plan', `${pl ? AW.plan : '🗓️ Plan date #'}${p.dates + 1}`, { kind: 'primary', disabled: exp >= 3 })}${btn('ask-steady', pl ? AW.steady : '💑 Ask to go steady', { disabled: !ready, title: ready ? '' : 'Go on at least 2 dates first' })}${btn('gift', '🎁 Small gift ($50)', { arg: 'small' })}${btn('break-up', 'End things', { kind: 'danger' })}</div>`;
        }
        const milestones = [];
        if (p.status === 'dating') milestones.push(btn('propose', pl ? AW.propose : '💍 Propose (ring $2,000 if yes)', { kind: 'accent', disabled: p.score < 50, title: p.score < 50 ? 'Needs 50%+ relationship' : '' }));
        if (p.status === 'engaged') milestones.push(btn('wedding', pl ? AW.elope : '✈️ Elope ($500)', { arg: 'elope' }), btn('wedding', pl ? AW.lavish : '💒 Lavish wedding ($5,000)', { arg: 'lavish', kind: 'accent' }));
        milestones.push(btn('break-up', pl ? (p.status === 'married' ? AW.divorce : AW.breakup) : p.status === 'married' ? '⚖️ File for divorce' : '💔 Break up', { kind: 'danger' }));
        const recent = p.nudges.filter(m => s.month - m < 12).length;
        return `${head}
            <label>${pl ? AW.meter : 'Relationship'} <b>${Math.round(p.score)}%</b></label>${meter(p.score, { tone: p.score < 30 ? 'bad' : 'pink' })}
            <small>✨ Dream: ${esc(U.pw(p, p.dream))} · ${esc(p.trait)}${p.traits && p.traits[1] ? ` & ${esc(p.traits[1])}` : ''} · ${p.finances === 'merged' ? 'shared finances' : 'separate finances'}</small>
            <h4 class="sub">Together <small>(${exp}/3 this month)</small></h4>
            <div class="row wrap">${btn('date-night', pl ? AW.night : '🍷 Date night ($0-$250)', { disabled: exp >= 3 })}${btn('spend-time', pl ? AW.time : '🕰️ Quality time ($100)', { disabled: exp >= 3 })}${btn('gift', pl ? AW.small : '🎁 Gift ($50)', { arg: 'small' })}${btn('gift', pl ? AW.big : '💎 Jewelry ($500)', { arg: 'large' })}</div>
            <div class="row wrap">${btn('partner-nudge', '💼 Encourage a better job', { disabled: p.jobHunt > 0, title: `Asked ${recent}× in the last year. How ${U.pro(p).they} take${U.pro(p).s} it depends on ${U.pro(p).their} personality.` })}${['engaged', 'married'].includes(p.status) ? btn('partner-help', s.partnerHelps ? '🏡 Partner helps run the house: ON' : '🏡 Partner helps run the house: OFF', { kind: s.partnerHelps ? 'good' : 'ghost', title: 'They take initiative: meal prep, bills, repairs, kids, pets, savings' }) : ''}</div>
            <h4 class="sub">Milestones</h4><div class="row wrap">${milestones.join('')}</div>`;
    }

    function kidCard(s, c) {
        const tags = [];
        if (c.age >= 18) tags.push(pill('🎓 Adult', 'info'));
        else if (!c.withPlayer) tags.push(pill('🏘️ With other parent', 'info'));
        if (c.sick) tags.push(pill('🤒 Sick', 'bad'));
        if (c.dx && c.dx.autism) tags.push(pill('🧩 Autistic', 'info'));
        if (c.dx && c.dx.adhd) tags.push(pill('⚡ ADHD', 'warn'));
        if (c.dx && c.dx.dyslexia) tags.push(pill('📖 Dyslexic', 'info'));
        if (c.out && c.out.gender) tags.push(pill(c.gender === 'nonbinary' ? '🏳️‍⚧️ Nonbinary' : '🏳️‍⚧️ Trans', 'good'));
        if (c.sexuality && c.sexuality !== 'Straight') tags.push(pill(`🏳️‍🌈 ${esc(c.sexuality)}`, 'good'));
        if (c.rejected) tags.push(pill('💔 Hurt', 'bad'));
        if (c.parent !== 'single' && c.parent) tags.push(pill(`with ${esc(c.parent)}`, 'info'));
        const clubs = (c.clubs || []).map(id => `<span class="pill tone-${c.reluctant && c.reluctant[id] ? 'warn' : 'good'}">${D.CLUBS[id].icon} ${esc(D.CLUBS[id].name)}${btn('kid-quit-club', '×', { arg: `${c.id}|${id}`, small: true, kind: 'ghost', title: 'Quit' })}</span>`).join('');
        const canClub = c.age >= 4 && c.age < 18 && (c.clubs || []).length < D.MAX_CLUBS;
        const K = BG.kids, LG = BG.legacy;
        const sp = c.skills ? K.successParts(s, c) : null;
        const skills = c.skills ? `<details class="club-details"><summary>Skills & future ${c.age < 18 ? K.stars(sp.total) : ''}</summary><ul>
            ${K.topSkills(c).map(([k, n]) => `<li>${D.SKILLS[k]} <b>${Math.round(n)}</b></li>`).join('')}
            ${c.age < 18 ? `<li>🎯 Set up for success: <b>${sp.total}%</b> (${U.pro(c).their} skills ${Math.round(sp.own)}, home life ${Math.round(sp.home)}, family money ${Math.round(sp.money)}, connections ${sp.network}${sp.legacy ? `, family business ${sp.legacy}` : ''}${sp.fund ? `, college fund ${Math.round(sp.fund)}` : ''}${sp.parent ? `, a parent who works with kids +${sp.parent}` : ''})</li><li>Clubs, tutors, a happy home and your network all raise it.</li>` : ''}</ul></details>` : '';
        const role = LG.roleOf(c);
        const roleBtns = (c.age >= 14) ? Object.entries(LG.ROLES).filter(([, r]) => c.age >= 18 ? r.adult : r.teen).map(([id, r]) => {
            const block = LG.canRole(s, c, id), on = role === id;
            return block && !on ? '' : btn('kid-role', `${r.icon} ${on ? `${r.label}: ON` : r.label}`, { arg: `${c.id}|${on ? 'none' : id}`, small: true, kind: on ? 'good' : 'ghost', title: r.desc });
        }).join('') : '';
        const adult = c.adult ? `<small>💼 ${esc(c.adult.career)} · ${$(c.adult.income)}/mo · ${esc(c.adult.college)}${role && role.startsWith('heir') ? ' · 👑 runs a family company' : role && role.startsWith('holding') ? ' · works at a family company' : ''}</small>` : '';
        return `<div class="member ${c.withPlayer ? '' : 'away'}">
            <div class="member-top">${V.face(c.avatar, { age: c.age, size: 'sm' })}<div><strong>${esc(c.name)}</strong><small>age ${c.age} · ${esc(BG.kids.pronouns(c))} · ${esc(c.personality)}</small></div></div>
            <div class="member-tags">${tags.join('')}</div>
            ${clubs ? `<div class="member-tags">${clubs}</div>` : ''}
            ${c.age < 18 ? meter(c.happiness, { tone: 'pink' }) : ''}
            ${adult}${skills}
            ${c.age < 18 ? `<div class="row wrap">${canClub ? btn('kid-club', '🏅 Club or sport', { arg: c.id, small: true }) : ''}${btn('kid-gift', '🎁 Gift', { arg: c.id, small: true })}${c.age >= 6 ? btn('kid-allowance', c.allowance ? `🪙 ${$(c.allowance)}/mo` : '🪙 Allowance', { arg: c.id, small: true }) : ''}${c.grounded ? pill('🔒 Grounded', 'warn') : ''}${BG.kids.canRelinquish(s, c) ? btn('kid-give-up', 'Give up', { arg: c.id, small: true, kind: 'ghost' }) : ''}</div>` : ''}
            ${!c.relinquished ? `<div class="row">${btn('pass-torch', `🌳 Play as ${U.pro(c).them} (no heir perk)`, { arg: c.id, small: true, kind: 'ghost', title: `Pass the torch early. Your character stays alive as ${U.pro(c).their} parent.` })}</div>` : ''}
            ${roleBtns ? `<div class="row wrap">${roleBtns}</div>` : ''}
            ${BG.adultKids ? BG.adultKids.box(s, c) : ''}
            ${V.kidExtra ? V.kidExtra(s, c) : ''}
        </div>`;
    }
    function petCard(s, pet) {
        return `<div class="member pet">
            <div class="member-top"><div class="avatar sm">${D.PET_KINDS[pet.kind] || '🐾'}</div><div><strong>${esc(pet.name)}${pet.bandana ? ' 🏳️‍🌈' : ''}</strong><small>${Math.floor(pet.months / 12)}y ${pet.months % 12}m</small></div></div>
            <div class="member-tags">${pet.sick ? pill(s.pendingVet === pet.id ? '🚑 Needs vet' : '🤒 Sick', 'bad') : pill('Happy', 'good')}</div>
            <div class="row">${btn('pet-rename', '✏️ Rename', { arg: pet.id, small: true })}${btn('pet-rehome', 'Rehome', { arg: pet.id, small: true, kind: 'ghost' })}</div>
        </div>`;
    }

    // More than 5 kids and pets: each card folds into one small row (face, name, age); click to open it.
    V.COMPACT_AFTER = 5;
    V.members = (s, cards) => {
        if (cards.length <= V.COMPACT_AFTER) return `<div class="members">${cards.join('')}</div>`;
        const fold = (html) => {
            const lines = html.trim().split('\n'), open = lines[0].match(/^<div class="member([^"]*)">$/);
            if (!open || !/^\s*<div class="member-top">/.test(lines[1] || '') || lines.at(-1).trim() !== '</div>') return html;
            return `<details class="member folded${open[1]}"><summary>${lines[1].trim()}</summary>${lines.slice(2, -1).join('\n')}</details>`;
        };
        return `<p class="muted small">${cards.length} kids and pets: click anyone to see more.</p><div class="members compact">${cards.map(fold).join('')}</div>`;
    };

    V.life = (s) => {
        const p = s.partner;
        const canKid = s.children.length < D.MAX_CHILDREN;
        const fam = (p && p.status !== 'seeing') || s.children.length;
        const family = `
            ${s.children.length || s.pets.length ? V.members(s, [...s.children.map(c => kidCard(s, c)), ...s.pets.map(x => petCard(s, x))]) : empty('No kids or pets yet.')}
            <div class="row wrap">
                ${btn('have-baby', p && p.status === 'married' ? '👶 Have a baby' : '👶 Have a baby (donor / surrogate)', { disabled: !canKid })}
                ${btn('adopt-child', '🏠 Adopt a child ($1,000)', { disabled: !canKid || s.barredFromAdoption })}
                ${btn('adopt-pet', '🐾 Adopt a pet ($300)')}
                ${s.pets.length ? btn('vet-auto', s.vetAuto ? '🩺 Vet: always pay' : '🩺 Vet: ask each time', { kind: s.vetAuto ? 'good' : 'ghost', title: 'Switch between paying the vet automatically and being asked' }) : ''}
                ${btn('pet-insurance', s.petInsurance ? '🛡️ Cancel pet insurance' : `🛡️ Pet insurance (${$(D.COSTS.petInsurance)}/pet)`, { kind: s.petInsurance ? 'ghost' : '' })}
            </div>
            <small>${s.children.length}/${D.MAX_CHILDREN} children. Kids cost ${$(D.COSTS.child)}/mo while they live with you, plus any clubs.${BG.fertility && canKid ? `${BG.fertility.tooOldForBaby(s) ? ' 👶 Past the age to have a baby.' : ''}${!BG.fertility.canAdopt(s) ? ` 🏠 Past the age to adopt (${BG.fertility.ADOPT_MAX}).` : ''}` : ''}</small>
            <h4 class="sub">Together</h4>
            <div class="row wrap">
                ${btn('family-outing', '📸 Family outing ($50)')}
                ${btn('family-experience', `🎢 Family experience${s.monthly.familyTrip ? ' (done)' : ''}`, { disabled: !fam || s.monthly.familyTrip, kind: 'accent' })}
                ${btn('family-therapy', '🛋️ Family therapy ($500)')}
                ${BG.prestigeLife ? BG.prestigeLife.therapyRow(s) : ''}
            </div>`;

        const maxMoves = R.socialMovesMax(s), n = s.neuro;
        const care = Object.entries(D.SELF_CARE).map(([id, x]) => btn('self-care', `${x.icon} ${x.name} (${$(x.cost)})`, { arg: id })).join('');
        const wellbeing = `
            <label>Social satisfaction <b>${s.socialLife}%</b></label>${meter(s.socialLife, { tone: 'accent' })}
            <div class="row wrap">
                ${btn('hang-out', `🍻 Hang out ($40) · ${maxMoves - s.monthly.socialMoves} left`, { disabled: s.monthly.socialMoves >= maxMoves, title: BG.energy && BG.energy.bonus(s) ? `Your energy changes this by ${BG.energy.bonus(s) > 0 ? '+' : ''}${BG.energy.bonus(s)}` : '' })}
                ${btn('walk', `🚶 Walk (free) · ${2 - s.monthly.walks} left`, { disabled: s.monthly.walks >= 2 })}
                ${btn('treat', '🎮 Treat yourself ($200)')}
            </div>
            <h4 class="sub">Gym <small>(you go automatically)</small></h4>
            <div class="row wrap">${Object.entries(D.GYMS).map(([id, g]) => btn('gym', `${g.icon} ${g.name} (${$(g.fee)}/mo)`, { arg: id, kind: s.gym === id ? 'good' : '', title: g.desc })).join('')}${s.gym ? btn('gym', 'Cancel', { arg: 'none', kind: 'ghost' }) : ''}</div>
            ${s.gym ? `<small>${D.GYMS[s.gym].icon} Member for ${s.gymMonths} month${s.gymMonths === 1 ? '' : 's'}. Last month you went ${s.gymVisits || 0} times.</small>` : ''}
            <h4 class="sub">Self-care</h4>
            <div class="row wrap">${care}</div>
            <small>The hair salon can change your look. Repeat visits in one month help a bit less.</small>
            <h4 class="sub">Health</h4>
            <div class="row wrap">
                ${btn('doctor', '🩺 Household checkup ($1,500)', { kind: 'good' })}
                ${n.dxADHD || n.dxAutism ? btn('meds', n.medicated ? '💊 Stop medication' : `💊 Start medication (${$(D.COSTS.medication)}/mo)`) : ''}
            </div>
            <small>${s.immunityMonths ? `Immune to sickness for ${s.immunityMonths} more month${s.immunityMonths > 1 ? 's' : ''}.` : 'A checkup prevents sickness for 6 months and can diagnose ADHD/autism.'}</small>`;

        const identity = `<div class="who">${V.face(s.avatar, { age: U.age(s.month), size: 'lg' })}<div>
                <div class="who-name">${esc(s.player.first)} ${esc(s.player.last)}</div>
                <div class="who-sub">${s.identity.ethnicity === 'none' || !D.ETHNICITIES[s.identity.ethnicity] ? 'Background not specified' : esc(D.ETHNICITIES[s.identity.ethnicity].label)}</div></div></div>
            <div class="kv-grid">${stat('Gender', esc(s.identity.gender))}${stat('Sexuality', esc(s.identity.sexuality))}</div>
            <div class="row wrap">${btn('transition', '🏳️‍⚧️ Gender-affirming care ($5,000)')}${btn('sexuality', '🏳️‍🌈 Explore sexuality ($500)')}</div>`;

        const groupList = Object.entries(D.GROUPS).filter(([id, g]) => !g.needs || GRp.available(s, id) || s.memberships.length).map(([id, g]) => {
            const inIt = s.groups.includes(id), open = GRp.available(s, id);
            return `<div class="shop-item ${inIt ? 'owned' : ''} ${open ? '' : 'locked'}"><div class="shop-icon">${open ? g.icon : '🔒'}</div>
                <div class="shop-info"><strong>${g.name}</strong><small>${open ? `${g.desc} ${g.fee ? `${$(g.fee)}/mo` : 'Free'}` : `For ${D.ELITE_CLUBS[g.needs].name} members`}</small>
                <details class="club-details"><summary>What it gives you</summary><ul><li>😊 +${g.happy} happiness, +${g.social} social a month</li>${(D.GROUP_PERKS[id] || []).map(p => `<li>${p}</li>`).join('')}</ul></details></div>
                ${inIt ? btn('group-leave', 'Leave', { arg: id, small: true, kind: 'ghost' }) : open ? btn('group-join', 'Join', { arg: id, small: true, kind: 'primary', disabled: s.groups.length >= BG.groups.max(s) }) : ''}</div>`;
        }).join('');
        const hg = s.hateGroup, cu = s.cult;
        const dark = `<h4 class="sub">Darker corners</h4>
            <div class="shop-item ${hg ? 'owned bad' : ''}"><div class="shop-icon">${D.HATE_GROUP.icon}</div>
                <div class="shop-info"><strong>${D.HATE_GROUP.name}</strong><small>${hg ? `Member for ${hg.months} month${hg.months === 1 ? '' : 's'}. You are miserable here.` : 'A hate group with a chapter for every background. It tells everyone their own people are better. How they treat you depends on yours. Nobody is happy in it.'}</small></div>
                ${hg ? btn('hate-leave', 'Walk away', { small: true, kind: 'good' }) : btn('hate-join', 'Join', { small: true, kind: 'danger' })}</div>
            <div class="shop-item ${cu ? 'owned bad' : ''}"><div class="shop-icon">${D.CULT.icon}</div>
                <div class="shop-info"><strong>${D.CULT.name}</strong><small>${cu ? `${D.CULT.levels[cu.level]} · ${$(BG.groups.tithe(s))}/mo tithe · ${$(cu.spent)} spent so far` : 'A "self-improvement" movement with very expensive courses, a 10% tithe, and a lot of rules about who you can see.'}</small></div>
                <div class="col">${cu ? `${cu.level < D.CULT.levels.length - 1 ? btn('cult-course', `Next course (${$(D.CULT.course(cu.level))})`, { small: true }) : ''}${btn('cult-leave', 'Get out', { small: true, kind: 'good' })}` : btn('cult-join', 'Join', { small: true, kind: 'danger' })}</div></div>
            <small>Both are fictional. Joining either one makes life worse, every time.</small>`;
        const groups = `<p class="muted">Groups give you friends, steady social satisfaction and happiness every month. You can keep up with ${BG.groups.max(s)} at a time (${s.groups.length}/${BG.groups.max(s)}). Exclusive clubs unlock fancier ones.</p><div class="shop">${groupList}</div>${dark}`;

        return `<div class="grid two">
            ${card(BG.aro.platonic(s) ? '🤝 Your person' : '❤️ Relationship', relationship(s))}
            ${card('🏠 Family & pets', family)}
        </div>
        <div class="grid two">
            ${card('🌿 Wellbeing', wellbeing)}
            ${card('🪞 Identity', identity)}
        </div>
        ${card('🎲 Groups & clubs', groups)}`;
    };

    // ---- Hustle ------------------------------------------------------------------------
    function founder(s) {
        const v = s.venture;
        if (!v) {
            const inds = Object.entries(D.INDUSTRIES).map(([id, x]) => `<div class="shop-item">
                <div class="shop-icon">${x.icon}</div>
                <div class="shop-info"><strong>${x.name}</strong><small>${$(x.seed)} to start (+ filing fee) · ${x.multiple >= 8 ? 'huge upside, big risk' : x.multiple <= 2 ? 'steady, low multiple' : 'balanced'}</small>${id === 'brand' ? `<small>🛍️ Your own line of beauty, apparel, snacks, supplements and more.${s.fame >= 10 || (s.creative && s.creative.followers >= 5000) ? ` <b>You have an audience:</b> pick "Creator-led brand" and your fans become your first customers.` : ''}</small>` : ''}</div>
                ${btn('venture-found', 'Found', { arg: id, small: true, kind: 'primary', disabled: s.cash < x.seed })}
            </div>`).join('');
            return `<p>${BG.rules.hasJob(s) ? 'Quit your job and build' : 'Build'} a real company. Grow it from an idea to an established business, raise money, pay yourself what you want, and sell it for far more than you put in. Or lose it all.</p>
                <div class="shop">${inds}</div>
                <small>Founding replaces your job. Your salary comes from the company's bank account, not a paycheck.</small>`;
        }
        const ind = D.INDUSTRIES[v.industry];
        const steps = D.VENTURE_STAGES.map((st, i) => `<li class="${i < v.stage ? 'done' : i === v.stage ? 'on' : ''}" title="${esc(D.STAGE_PLAIN[i] || '')}">${st.name}</li>`).join('');
        const runway = BG.venture.runway(v);
        const next = D.VENTURE_STAGES[v.stage + 1];
        const left = BG.venture.moves(s) - s.monthly.founder, teamMv = BG.venture.teamMoves(v), nextMv = BG.venture.nextTeamMoves(v);
        const ts = v.termSheet ? (() => {
            const t = v.termSheet, dil = t.amount / (t.pre + t.amount), post = t.pre + t.amount, after = v.ownership * (1 - dil), angel = t.round === 'Angel';
            return `<div class="alert good offer-explain"><span><b>📝 ${esc(t.round)} offer (a "term sheet")</b>
                <ul class="plain">
                    <li>${angel ? 'A wealthy individual (an "angel" investor)' : 'A venture capital fund'} wants to put <b>${$(t.amount)}</b> into ${esc(v.name)} in exchange for <b>${U.pct(dil, 1)}</b> of the company.</li>
                    <li>The money goes into <b>company cash</b> (not your pocket), to hire people and grow.</li>
                    <li>They're saying the company is worth <b>${U.short(t.pre)}</b> before their money ("pre-money") and <b>${U.short(post)}</b> after it ("post-money").</li>
                    <li>You'd own <b>${U.pct(after, 1)}</b> instead of ${U.pct(v.ownership, 1)}: a smaller slice, but of a bigger company. On paper your stake would be worth about <b>${U.short(post * after)}</b>.</li>
                    <li>${angel ? 'Taking it doesn\'t change your stage, but the cash buys you time (runway).' : `Accepting moves ${esc(v.name)} up to the <b>${esc(t.round)}</b> stage.`} Declining changes nothing: you can pitch again later.</li>
                </ul></span><div class="row">${btn('venture-terms', 'Accept', { arg: 'yes', small: true, kind: 'good' })}${btn('venture-terms', 'Decline', { arg: 'no', small: true })}</div></div>`; })() : '';
        const offer = v.offer ? `<div class="alert good offer-explain"><span><b>🤝 ${esc(v.offer.buyer)} wants to buy ${esc(v.name)}</b>
                <ul class="plain">
                    <li>They'd pay <b>${$(v.offer.price)}</b> for the whole company.</li>
                    <li>You own ${U.pct(v.ownership, 1)}, so <b>${$(v.offer.price * v.ownership)}</b> of that is yours. The rest goes to your investors${v.ownership >= 0.999 ? ' (you have none, so it\'s all yours)' : ''}.</li>
                    <li>Selling ends your time running it: you walk away with the cash.</li>
                </ul>${BG.offers ? BG.offers.explain(s, v.offer) : ''}</span><div class="row">${btn('venture-sell', 'Sell', { small: true, kind: 'good' })}${btn('venture-decline', 'Decline', { small: true })}</div></div>` : '';
        const F = BG.venture.focusOf(v);
        const indMoves = BG.venture.indActions(v).map(a => {
            const block = BG.venture.actionBlock(v, a), cost = BG.venture.actionCost(v, a);
            return btn('venture-ind', `${a.icon} ${a.label}${cost ? ` (${U.short(cost)})` : ''}`, { arg: a.id, disabled: left <= 0 || !!block || v.cash < cost, title: block || a.tip || (v.cash < cost ? `Company cash: ${$(v.cash)}` : '') });
        }).join('');
        const focusBox = F ? `<div class="focus-box"><div><strong>${F.icon} ${F.name}</strong> · profit margin: <b>${BG.venture.marginLabel(v)}</b>${F.needsLicense && !v.licensed ? ` <span class="neg">(no ${F.licenseName || 'license'} yet!)</span>${F.licenseHow ? ` <small class="muted">${F.licenseHow} to fix the margin.</small>` : ''}` : ''}</div><small>${F.how}</small></div>` : '';
        return `<div class="venture-head"><div class="shop-icon">${F ? F.icon : ind.icon}</div><div><div class="who-name">${esc(v.name)}</div><div class="who-sub">${F ? F.name : ind.name} · ${BG.venture.entity(v).icon} ${BG.venture.entity(v).name} · month ${v.months} · team of ${v.team}</div></div></div>
            <ol class="stages">${steps}</ol>
            ${focusBox}
            ${ts}${offer}
            <div class="kv-grid">
                ${stat('Company cash', `<span class="${v.cash < 0 ? 'neg' : ''}">${$(v.cash)}</span>`)}${stat('Revenue', `${$(v.revenue)}/mo`)}${stat('After cost of sales', `${$(BG.venture.gross(v))}/mo`)}${stat('Burn', `${$(BG.venture.burn(v))}/mo`)}
                ${stat('Runway', runway === Infinity ? 'Profitable ✅' : `${runway} mo`)}${stat('Valuation', $(v.valuation))}${stat('Your stake', `${U.pct(v.ownership, 1)} · ${$(R.ventureEquity(s))}`)}
            </div>
            ${nextStageBox(s, v)}
            <details class="plain-help"><summary>❓ What's traction${next && v.stage < 4 ? ` and what's "${esc(next.name)}"` : ''}?</summary>
                <p><b>Traction</b> is proof people want what you're building: users, sales, buzz. Building product and doing sales & marketing raise it; setbacks lower it.</p>
                ${v.stage === 0 ? `<p>At <b>${next.need}</b> traction you <b>launch</b> automatically and become a startup.</p>`
                : next && v.stage < 4 ? `<p><b>${esc(next.name)}:</b> ${D.STAGE_PLAIN[v.stage + 1]}</p><p>"${next.need} for ${esc(next.name)}" means: at ${next.need} traction, investors start taking a ${esc(next.name)} round seriously. Click <b>💼 Pitch VC funds</b> to try. You can pitch earlier, but your odds are lower. If they say yes, you get an <b>offer</b> (above) you can accept or turn down.${BG.venture.entity(v).vc ? '' : ` <b>Note:</b> VC funds only invest in C-Corps, so as ${(/^(LLC|S-)/.test(BG.venture.entity(v).name) ? 'an' : 'a')} ${BG.venture.entity(v).name} you'd need to convert first (or find an angel investor).`}</p>`
                : v.stage === 4 ? `<p>No more rounds to raise. Make more than you spend (revenue after costs ≥ burn) and ${esc(v.name)} becomes <b>Established</b>.</p>` : ''}
                <p class="muted small">Where you are: <b>${esc(D.VENTURE_STAGES[v.stage].name)}</b>. ${D.STAGE_PLAIN[v.stage]}</p>
            </details>
            ${BG.team ? BG.team.card(s, v) : ''}
            <h4 class="sub">This month <small>(${left} move${left === 1 ? '' : 's'} left of ${BG.venture.moves(s)}${BG.energy ? BG.energy.tag(s, 1) : ''}${teamMv ? `: +${teamMv} from your team of ${v.team}` : ''}${nextMv ? ` · ${nextMv[0]} people = ${BG.venture.ACTIONS_PER_MONTH + nextMv[1]} moves` : ''})</small></h4>
            <div class="row wrap">
                ${btn('venture-act', '🛠️ Build product', { arg: 'build', disabled: left <= 0 })}
                ${btn('venture-act', '📣 Sales & marketing', { arg: 'sell', disabled: left <= 0 })}
                ${btn('venture-hire', '🤝 Hire', { disabled: left <= 0 })}
                ${BG.selfFund ? BG.selfFund.button(s, v) : ''}
                ${btn('venture-act', '💼 Pitch VC funds', { arg: 'pitch', kind: 'accent', disabled: left <= 0 || v.stage === 0 || (v.stage >= 4 && !(BG.biotech && BG.biotech.canCrossover(v))) || !BG.venture.entity(v).vc, title: !BG.venture.entity(v).vc ? 'VC funds only invest in C-Corps' : v.stage >= 5 ? 'Established companies fund themselves' : v.stage === 4 ? (BG.biotech && BG.biotech.canCrossover(v) ? (BG.biotech.isDrug(v) ? 'Raise a one-time crossover round to finish your trials' : 'Raise one last growth round to reach profitability (one time only)') : `Scale-up is the last funding stage${v.crossover ? ' (you already used your extra round)' : ''}: become profitable (revenue after costs covers the burn) to become Established`) : '' })}
                ${btn('venture-act', '👼 Find an angel', { arg: 'angel', disabled: left <= 0 || !BG.venture.entity(v).angels, title: BG.venture.entity(v).angels ? 'A wealthy individual invests for a slice' : 'Sole proprietorships can\'t take investors' })}
            </div>
            ${indMoves ? `<h4 class="sub">${ind.icon} ${ind.name} moves</h4><div class="row wrap">${indMoves}</div>` : ''}
            <h4 class="sub">Money</h4>
            <div class="row wrap">
                ${btn('venture-salary', `💵 Your salary: ${$(v.salary)}/mo`)}
                ${btn('venture-inject', '💵 Put in your own cash')}
                ${btn('venture-loan', `🏦 Business loan${BG.venture.loanBalance(v) ? ` (owes ${U.short(BG.venture.loanBalance(v))})` : ''}`)}
                ${BG.bizLoans ? BG.bizLoans.button(s, 'venture') : ''}${BG.buyout ? BG.buyout.button(s, 'venture') : ''}
                ${BG.venture.entity(v).vc ? '' : btn('venture-convert', `🏛️ Convert to C-Corp (${$(D.CONVERT_FEE)})`, { kind: 'ghost' })}
                ${btn('venture-act', '🤵 Look for a buyer', { arg: 'seek', disabled: left <= 0 || v.stage < 1 })}
                ${v.stage >= 3 && !v.public ? btn('venture-secondary', '💰 Sell 10% of your stake') : ''}
                ${btn('venture-fire', '✂️ Lay someone off', { kind: 'ghost', disabled: v.team <= 1 })}
                ${F ? btn('venture-pivot', '🔄 Pivot', { kind: 'ghost', disabled: left <= 0 }) : ''}
                ${BG.rebrand ? BG.rebrand.button(s, 'venture') : ''}
                ${btn('venture-close', 'Shut down', { kind: 'danger' })}
            </div>
            <small>${BG.venture.entity(v).icon} <strong>${BG.venture.entity(v).name}:</strong> ${BG.venture.entity(v).desc}</small>
            ${BG.liability ? BG.liability.box(s, v) : ''}
            ${legacyBox(s, v, 'venture')}
            ${BG.corp ? BG.corp.publicBox(s, v, 'venture') : ''}
            <small>💡 Founder salary isn't withheld, so it's all taxed at tax season. Many rich founders pay themselves little and <strong>borrow against their company</strong> instead (Invest tab): loans aren't income, so they aren't taxed. Hold 3-5 years before selling and up to $15M of the gain can be tax-free.</small>`;
    }

    function creative(s) {
        const c = s.creative;
        const fameBar = BG.starPower ? BG.starPower.box(s) : `<label>Fame <b>${s.fame}</b></label>${meter(s.fame, { tone: 'pink' })}`;
        const conn = BG.creative.connections(s);
        const buys = Object.entries(BG.creative.FAME_BUYS).filter(([, b]) => !b.paths || (c && b.paths.includes(c.path))).map(([id, b]) => {
            const done = (s.monthly.fameBuys || []).includes(id);
            return id === 'publicist'
                ? btn('buy-fame', s.publicist ? `🗣️ Publicist: ON (${$(b.cost)}/mo)` : `🗣️ Hire a publicist (${$(b.cost)}/mo)`, { arg: id, kind: s.publicist ? 'good' : '', title: b.desc })
                : btn('buy-fame', `${b.icon} ${b.name} (${U.short(b.cost)})`, { arg: id, disabled: done || s.cash < b.cost, title: done ? 'Already this month' : b.desc });
        }).join('');
        const ce = s.creativeEarnings || { current: 0, history: [] };
        const passiveNow = BG.creative.passive(s), fameNow = BG.creative.famePay(s);
        const earnings = `<h4 class="sub">💵 Income <small>(no salary: this is what your work and fame pay)</small></h4>
            <div class="kv-grid">
                ${stat('Earned last month', `${ce.last !== undefined || ce.history.length ? $(ce.last ?? ce.history[ce.history.length - 1]) : '<small>after your first month</small>'}${ce.current > 0 ? ` <small>(+${$(ce.current)} from moves so far this month)</small>` : ''}`)}
                ${c ? stat(`Monthly ${BG.creative.PASSIVE_LABEL[c.path]}`, passiveNow ? `${$(passiveNow)}/mo` : `<small>${{ influencer: 'starts at 10k followers', streamer: 'starts at 1k followers', shortform: 'starts at 10k followers', musician: 'release songs, grow fans', actor: 'book roles', writer: 'publish a book' }[c.path]}</small>`) : ''}
                ${stat('Fame pay (appearances)', fameNow ? `${$(fameNow)}/mo` : '<small>starts at fame 20</small>')}
                ${stat('Last 12 months', $(ce.history.reduce((a, b) => a + b, 0)))}
            </div>
            <small>Moves pay right away. Monthly ${c ? BG.creative.PASSIVE_LABEL[c.path] : 'income'} and fame pay show up in "This month" and arrive when you click Next month. Nothing is withheld: it's all taxed at tax season.</small>`;
        const buyFame = `<h4 class="sub">Buy fame <small>(once a month each)</small></h4><div class="row wrap">${buys}</div>
            <small>🤝 Connections: <b>${conn}</b>${conn ? ` (×${(1 + conn / 50).toFixed(2)} on pay and reach)` : ''}. Elite club memberships, upscale groups and prestige get you auditions, collectors, shout-outs and book blurbs.</small>`;
        if (!c) {
            const paths = Object.entries(D.CREATIVE_PATHS).map(([id, x]) => `<div class="shop-item">
                <div class="shop-icon">${x.icon}</div><div class="shop-info"><strong>${x.name}</strong><small>${{ influencer: 'Followers, brand deals, ad revenue', actor: 'Auditions, roles, residuals', painter: 'Paint, exhibit, sell', musician: 'Songs, gigs, streaming', writer: 'Write, submit, royalties', streamer: 'Go live, raid, subs & donations (Glitch)', shortform: '60-second videos, huge reach, tiny payouts (TokTik)' }[id] || ''}</small></div>
                ${BG.comeback && BG.comeback.creativeHint(s, id) ? `<small class="comeback">${esc(BG.comeback.creativeHint(s, id))}</small>` : ''}
                <div class="col">${btn('creative-start', 'On the side', { arg: `${id}|side`, small: true })}${btn('creative-start', 'Full-time', { arg: `${id}|full`, small: true, kind: 'primary', disabled: !!s.venture })}</div>
            </div>`).join('');
            return `${s.fame || (s.creativeEarnings && s.creativeEarnings.history.some(x => x)) ? fameBar : ''}${BG.fameplus ? BG.fameplus.box(s) : ''}<p>Try a creative career. On the side you get 2 moves a month. Full-time you get 5, but no salary.</p><div class="shop">${paths}</div>${s.fame >= 20 || ce.history.some(x => x) ? earnings : ''}${buyFame}`;
        }
        const P = D.CREATIVE_PATHS[c.path], left = BG.creative.moves(s) - s.monthly.creative;
        const statsByPath = {
            influencer: [stat('Followers', U.compact(c.followers))],
            actor: [stat('Residuals', `${$(c.residuals)}/mo`)],
            painter: [stat('Unsold works', c.works)],
            musician: [stat('Fans', U.compact(c.followers)), stat('Songs', c.songs)],
            writer: [stat('Draft', `${c.progress}%`), stat('Books', c.books.length)],
            streamer: [stat('Followers', U.compact(c.followers))],
            shortform: [stat('Followers', U.compact(c.followers))]
        }[c.path] || [];
        const actions = BG.creative.ACTIONS[c.path].filter(a => !a.hidden || !a.hidden(s)).map(a => btn('creative-act', `${a.label}${(a.costFn ? a.costFn(s) : a.cost) ? ` (${$(a.costFn ? a.costFn(s) : a.cost)})` : ''}`, { arg: a.id, disabled: left <= 0 || (a.need && !a.need(c)), title: a.need && !a.need(c) ? a.why : '' })).join('');
        return `<div class="venture-head"><div class="shop-icon">${P.icon}</div><div><div class="who-name">${P.name}</div><div class="who-sub">${c.fulltime ? 'Full-time' : 'On the side'} · ${c.months} months in</div></div></div>
            ${fameBar}
            ${BG.starPower ? BG.starPower.skillLine(c) : `<label>Skill <b>${Math.round(c.skill)}</b></label>`}${meter(c.skill, { tone: 'accent' })}
            <div class="kv-grid">${statsByPath.join('')}</div>
            ${earnings}
            <h4 class="sub">Moves <small>(${left} left this month${BG.energy ? BG.energy.tag(s, 1) : ''})</small></h4>
            <div class="row wrap">${actions}</div>
            ${BG.creatorBiz ? BG.creatorBiz.box(s) : ''}
            ${BG.fameplus ? BG.fameplus.box(s) : ''}
            <div class="row wrap">${c.fulltime ? '' : btn('creative-start', '🚀 Go full-time', { arg: `${c.path}|full`, disabled: !!s.venture })}${btn('creative-switch', 'Try something else', { kind: 'ghost' })}${btn('creative-quit', c.fulltime ? 'Quit & find a job' : 'Stop', { kind: 'ghost' })}</div>
            ${buyFame}
            <small>Fame fades if you go a month without creating (unless you pay a publicist). It's separate from prestige, which comes from wealth and giving.</small>`;
    }

    // The company's next stage of life, as a clear goal with steps.
    function nextStageBox(s, v) {
        const St = D.VENTURE_STAGES, next = St[v.stage + 1], total = St.length;
        const tr = Math.round(v.traction), step = (done, html) => `<li class="${done ? 'done' : ''}">${done ? '✅' : '⬜'} ${html}</li>`;
        const bar = meter(v.traction, { tone: 'accent' });
        if (!next) return `<div class="next-stage done-all"><div class="ns-title">🏛️ ${esc(v.name)} is <b>Established</b>: the final stage. It pays for itself now.</div><label>Traction <b>${tr}</b></label>${bar}</div>`;
        const head = `<div class="ns-title">🎯 Next stage of ${esc(v.name)}'s life: <b>${esc(next.name)}</b> <small class="muted">(stage ${v.stage + 2} of ${total})</small></div>`;
        const plain = `<p class="muted small">${D.STAGE_PLAIN[v.stage + 1]}</p>`;
        let steps;
        if (v.stage === 0) {
            steps = step(tr >= next.need, `Reach <b>${next.need} traction</b> (you're at ${tr}) by building product and talking to customers. At ${next.need} you <b>launch</b> automatically.`);
        } else if (v.stage >= 4) {
            const g = BG.venture.gross(v), b = BG.venture.burn(v);
            steps = step(g >= b, `Make more than you spend: revenue after costs <b>${$(g)}</b> vs. burn <b>${$(b)}</b> a month. Once it covers the burn, ${esc(v.name)} becomes Established automatically. <small class="muted">(No more funding rounds at this stage: grow revenue or cut the team.)</small>`) + (BG.biotech ? BG.biotech.stepHtml(v) : '');
        } else {
            const vc = BG.venture.entity(v).vc, ts = v.termSheet && v.termSheet.round === next.name;
            steps = [
                vc ? '' : step(false, `Convert to a <b>C-Corp</b> if you want VC money (they only invest in those). Not needed if you fund it yourself.`),
                step(tr >= next.need, `Reach <b>${next.need} traction</b> (you're at ${tr}). That's when investors start taking a ${esc(next.name)} round seriously.`),
                step(ts, `Click <b>💼 Pitch VC funds</b> and get an offer${tr < next.need ? ' (you can try earlier, but odds are lower)' : ''}. <b>Or</b>, if you have about ${$(BG.selfFund ? BG.selfFund.amount(v) : 0)}, <b>💰 fund it yourself</b>: you keep 100%, but miss out on VCs' network and hiring help.`),
                step(false, ts ? `<b>Accept the ${esc(next.name)} offer above</b>, and ${esc(v.name)} moves up to ${esc(next.name)}.` : `Accept the offer: the money comes in and ${esc(v.name)} moves up to ${esc(next.name)}.`)
            ].join('');
        }
        return `<div class="next-stage">${head}<details class="ns-how" data-ns-how ${NS_OPEN.open ? 'open' : ''}><summary>How to get there</summary>${plain}<ol class="ns-steps">${steps}</ol></details><label>Traction <b>${tr}${v.stage < 4 ? ` / ${next.need}` : ''}</b></label>${bar}</div>`;
    }
    // Remember whether "How to get there" is open (saved in this browser), so it stays that way between months.
    const NS_OPEN = { open: (() => { try { return localStorage.getItem('bg-ns-how') !== '0'; } catch (e) { return true; } })() };
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('toggle', (e) => { const d = e.target; if (!d || !d.hasAttribute || !d.hasAttribute('data-ns-how')) return; NS_OPEN.open = d.open; try { localStorage.setItem('bg-ns-how', d.open ? '1' : '0'); } catch (x) {} }, true);

    // Family business, M&A and stepping back: only for established companies.
    function legacyBox(s, v, which) {
        const LG = BG.legacy;
        if (v.stage < 5) return v.held ? '' : `<small class="muted">🏛️ Reach <b>Established</b> to unlock family business, mergers & acquisitions, and stepping back to start something new.</small>`;
        const fam = s.children.filter(c => c.adult && c.adult.role && (c.adult.role === 'venture' && !v.held || c.adult.role.endsWith(v.uid || '#')));
        const deals = Object.entries(LG.DEALS).map(([size, d]) => { const p = LG.dealPrice(s, v, size); return btn('acquire', `${d.icon} ${d.label} (${U.short(p.price)})`, { arg: `${which}|${size}`, title: `Adds about ${$(p.rev)}/mo revenue` }); }).join('');
        const heirs = s.children.filter(c => c.adult);
        const famBlock = LG.familyBlock ? LG.familyBlock(s, v) : '', retakeBlock = v.held && LG.retakeBlock ? LG.retakeBlock(s, v) : '';
        return `<h4 class="sub">🏛️ Legacy & deals</h4>
            ${fam.length ? `<small>👨‍👧 Family working here: ${fam.map(c => esc(c.name)).join(', ')}${!v.held ? ` (saving ${$(BG.venture.familyDiscount(v))}/mo in pay)` : ''}</small>` : ''}
            <div class="row wrap">${btn('family-biz', v.familyBiz ? '🏡 Family business: ON (turn off)' : '🏡 Make it a family business', { arg: which, kind: v.familyBiz ? 'good' : '', disabled: !!famBlock, title: famBlock || 'Kids learn the business, family works at half pay, and it builds your legacy each year' })}
            ${!v.held ? btn('graduate', '🪑 Step back & start something new', { kind: 'accent', title: heirs.length ? 'Hand it to a hired CEO or one of your grown kids' : 'Hand it to a hired CEO' }) : `${btn('holding-retake', '🔁 Take back the reins', { arg: which, disabled: !!retakeBlock, title: retakeBlock || 'Run it yourself again, as your day job' })}${btn('holding-ceo', '👔 Change CEO', { arg: which, kind: 'ghost', title: 'Hired CEO or one of your grown kids' })}${btn('holding-sell', '💰 Sell it', { arg: which, kind: 'ghost' })}`}</div>
            ${famBlock ? `<small class="muted">🏡 ${esc(famBlock)}</small>` : ''}${v.held && retakeBlock ? `<small class="muted">🔁 ${esc(retakeBlock)}</small>` : ''}
            <div class="row wrap">${deals}${v.merged ? '' : btn('merge', '🤝 Merger of equals', { arg: which, title: 'Double the size, half your stake' })}</div>${BG.dealskill ? BG.dealskill.line(s) : ''}
            <small>${LG.ownsBank(s) ? '🏦 <b>You own a bank:</b> acquisitions cost less, borrow more, and go smoother.' : '💡 Owning an established <b>bank</b> (Bank & finance startup) makes acquisitions cheaper and easier to finance.'} Company cash pays first; lenders cover the rest.</small>`;
    }
    // What the CEO is paid vs. what you take home from the company, and what the other option would look like.
    function ceoVsYou(s, h, heir) {
        const LG = BG.legacy, pay = LG.ceoPay(h), mine = LG.dividend(h);
        const who = heir ? `👑 ${esc(heir.name)} (CEO)` : '🧑‍💼 Hired CEO';
        const kids = s.children.filter(c => c.adult && c.id !== h.ceo);
        // The other choice: a hired CEO if family runs it now, or a family CEO if you have grown kids.
        let alt = '';
        if (heir || kids.length) {
            const was = h.ceo; h.ceo = heir ? 'hire' : kids[0].id;
            const altPay = LG.ceoPay(h), altMine = LG.dividend(h);
            h.ceo = was;
            const diff = altMine - mine;
            alt = `<br><small class="muted">With ${heir ? 'a hired CEO' : 'one of your kids as CEO'}: they'd get ${$(altPay)}/mo and your dividend would be ${$(altMine)}/mo (${diff >= 0 ? '+' : '−'}${$(Math.abs(diff))}).</small>`;
        }
        return `<div class="ceo-vs"><span>${who} gets <b>${$(pay)}/mo</b></span><span>You get <b>${$(mine)}/mo</b> <small class="muted">(dividend on your ${U.pct(h.ownership, 1)})</small></span></div>
            <small class="muted">The CEO's pay comes out before profit. Half of what's left is paid out as dividends, and you get your share of that.</small>${alt}`;
    }
    // Remember which holdings are expanded, so clicking a button inside one doesn't collapse it.
    const OPEN_HOLDINGS = new Set();
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('toggle', (e) => { const d = e.target; if (!d || !d.dataset || !d.dataset.holding) return; if (d.open) OPEN_HOLDINGS.add(d.dataset.holding); else OPEN_HOLDINGS.delete(d.dataset.holding); }, true);
    function holdings(s) {
        const LG = BG.legacy, hs = s.holdings || [];
        if (!hs.length) return '';
        const tot = hs.reduce((a, h) => a + h.valuation * h.ownership, 0), div = hs.reduce((a, h) => a + LG.dividend(h), 0);
        const sorted = [...hs].sort((a, b) => b.valuation * b.ownership - a.valuation * a.ownership);
        return card('🏛️ Your holdings', `<p class="muted">Established companies you've stepped back from. They pay you dividends (half their profit, times your stake) every month. Click one to manage it.</p>
            <div class="kv-grid">${stat('Companies', hs.length)}${stat('Your stakes', U.short(tot))}${stat('Dividends', `${$(div)}/mo`)}</div>
            <div class="holding-list">${sorted.map(h => {
                const F = BG.venture.focusOf(h), heir = h.ceo !== 'hire' && s.children.find(c => c.id === h.ceo);
                return `<details class="holding" data-holding="${esc(h.uid)}" ${OPEN_HOLDINGS.has(h.uid) ? 'open' : ''}><summary><span class="h-name">${F ? F.icon : D.INDUSTRIES[h.industry].icon} <b>${esc(h.name)}</b>${h.familyBiz ? ' 🏡' : ''}${h.public ? ` ${pill('$' + esc(h.public.ticker), 'info')}` : ''}${heir ? ' 👑' : ''}</span><span class="h-nums">${U.short(h.valuation * h.ownership)} · ${$(LG.dividend(h))}/mo</span></summary>
                    <div class="kv-grid">${stat('Revenue', `${$(h.revenue)}/mo`)}${stat('Your stake', `${U.pct(h.ownership, 1)} · ${U.short(h.valuation * h.ownership)}`)}${stat('Your dividend', `${$(LG.dividend(h))}/mo`)}${stat('Run by', heir ? `👑 ${esc(heir.name)}` : 'Hired CEO')}${stat('Company cash', $(h.cash))}</div>
                    ${ceoVsYou(s, h, heir)}
                    ${legacyBox(s, h, h.uid)}${BG.corp ? BG.corp.publicBox(s, h, h.uid) : ''}${BG.rebrand ? `<div class="row">${BG.rebrand.button(s, h.uid)}${BG.bizLoans ? BG.bizLoans.button(s, h.uid) : ''}${BG.buyout ? BG.buyout.button(s, h.uid) : ''}</div>` : ''}</details>`;
            }).join('')}</div>
            <small>🏰 Legacy: ${s.legacy || 0} family-business year${s.legacy === 1 ? '' : 's'}.</small>`);
    }
    V.hustle = (s) => `<div class="grid two">
        ${card('🚀 Your startup', founder(s))}
        ${card('🌟 Creative career', creative(s))}
        ${holdings(s)}
    </div>`;

    // ---- Society ------------------------------------------------------------------------
    V.society = (s) => {
        const nw = R.netWorth(s);
        const nClubs = Object.keys(D.ELITE_CLUBS).length;
        const clubRows = Object.entries(D.ELITE_CLUBS).map(([id, c], rank) => {
            const member = s.memberships.includes(id), invited = s.eliteInvites.includes(id);
            const groups = Object.values(D.GROUPS).filter(g => g.needs === id).map(g => `${g.icon} ${g.name}`);
            const staffLvl = Math.min(4, Math.floor(rank * 5 / nClubs));
            const details = `<details class="club-details"><summary>What it gives you</summary><ul>
                <li>😊 +${c.happy} happiness and +${c.social} social a month</li>
                <li>🎩 +${c.prestige} prestige while you're a member (and ${c.prestige} creative connections)</li>
                ${c.perks.map(p => `<li>${D.PERK_INFO[p]}</li>`).join('')}
                ${groups.length ? `<li>🎟️ Unlocks the ${groups.join(', ')} (Life tab → Groups)</li>` : ''}
                <li>🛎️ Household staff up to <b>${D.STAFF_LEVELS[staffLvl]}</b> quality</li>
                <li>💳 ${$(c.join)} to join, ${$(c.monthly)}/mo after</li></ul></details>`;
            return `<div class="shop-item club ${member ? 'owned' : ''} ${!invited && !member ? 'locked' : ''}">
                <div class="shop-icon">${invited || member ? c.icon : '🔒'}</div>
                <div class="shop-info"><strong>${c.name}</strong><small>${member ? `Member · ${$(c.monthly)}/mo` : invited ? `Invited · ${$(c.join)} to join, then ${$(c.monthly)}/mo` : `Invites arrive at ${U.short(c.minNW)} net worth`}</small>${details}</div>
                ${member ? btn('club-leave', 'Leave', { arg: id, small: true, kind: 'ghost' }) : invited ? btn('club-join', 'Join', { arg: id, small: true, kind: 'primary', disabled: s.cash < c.join }) : ''}
            </div>`;
        });
        // Clubs you're already in fold away; the list focuses on what you can join next and what's still locked.
        const ids = Object.keys(D.ELITE_CLUBS);
        const mine = ids.map((id, i) => s.memberships.includes(id) ? clubRows[i] : '').join('');
        const open = ids.map((id, i) => !s.memberships.includes(id) && s.eliteInvites.includes(id) ? clubRows[i] : '').join('');
        const locked = ids.map((id, i) => !s.memberships.includes(id) && !s.eliteInvites.includes(id) ? clubRows[i] : '').join('');
        const clubs = `${mine ? `<details class="club-details mine"><summary>Your clubs (${s.memberships.length}): details and leave</summary><div class="shop">${mine}</div></details>` : ''}
            ${open ? `<h4 class="sub">Invitations you can accept</h4>${open}` : ''}
            ${locked ? `<h4 class="sub">Not invited yet</h4>${locked}` : '<p class="muted">You\'ve been invited everywhere. There is nowhere left to climb.</p>'}`;
        const lvl = BG.society.topLevel(s);
        const staffCard = Object.entries(D.STAFF).filter(([kind, S]) => !S.kidsOnly || (s.staff || {})[kind] || BG.society.tutorKids(s).length).map(([kind, S]) => {
            const lvl = BG.society.staffLevel(s, kind);
            const cur = (s.staff || {})[kind], cost = BG.society.staffCost(s, kind), premium = cur && lvl < cur.level;
            const perks = (l) => S.perkText ? S.perkText(l) : S.kidsOnly ? `+${S.smarts[l]} smarts a month for each school-age kid` : `+${S.happy[l]} happiness${S.family ? `, +${S.family[l]} family, happier kids` : `, +${S.social[l]} social`}, +${S.partner[l]} partner a month`;
            return `<div class="shop-item ${cur ? 'owned' : ''}"><div class="shop-icon">${S.icon}</div>
                <div class="shop-info"><strong>${cur ? `${esc(cur.name)} · ${D.STAFF_LEVELS[cur.level]} ${S.name.toLowerCase()}` : S.name}</strong>
                <small>${cur ? `${$(cost)}/mo${premium ? ' <span class="neg">(150%: you left the club that referred them)</span>' : ''} · ${perks(cur.level)}` : lvl >= 0 ? `${D.STAFF_LEVELS[lvl]} quality available: ${$(S.cost[lvl])}/mo` : (S.kidsOnly ? 'Needs a club referral, $1M+ net worth, or 25%+ prestige' : 'Needs a high-society membership for a referral')}${S.kidsOnly && lvl >= 0 ? ' <small>(tutor quality follows your best of: club, net worth, prestige)</small>' : ''}</small>
                <small>${S.desc}</small></div>
                <div class="col">${lvl >= 0 && (!cur || cur.level < lvl) ? btn('staff-hire', cur ? 'Upgrade' : 'Hire', { arg: kind, small: true, kind: 'primary' }) : ''}${cur ? btn('staff-fire', 'Let go', { arg: kind, small: true, kind: 'ghost' }) : ''}</div></div>`;
        }).join('');
        const causeOpts = Object.entries(D.CAUSES).map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
        const naming = Object.entries(D.NAMING).filter(([, n]) => !n.hidden).map(([id, n]) => { const lo = BG.giving.termCost(n.cost, n.years, n.minYears || n.years); return `<div class="shop-item">
            <div class="shop-icon">${n.icon}</div><div class="shop-info"><strong>${n.name}</strong><small>"${esc(n.label(BG.society.lastName(s)))}" · ${n.minYears || n.years}-${n.maxYears || n.years} years · from ${U.short(lo)}</small></div>
            ${btn('name-gift', 'Choose term', { arg: id, small: true, kind: 'primary', disabled: s.cash + s.daf < lo })}
        </div>`; }).join('');
        const named = s.namedThings.map(n => {
            const N = BG.giving.specOf(s, n) || { icon: '🏷️' }, left = n.expires - s.month, y = Math.floor(left / 12), m = left % 12, rq = BG.giving.renewQuote(s, n);
            return `<li class="${left <= 24 ? 'ending' : ''}"><div>${N.icon} <strong>${esc(n.label)}</strong><small>${n.school ? esc(D.COLLEGES[n.school].name) : D.CAUSES[n.cause] || ''} · ${n.years ? `${n.years}-year term · ` : ''}${y ? `${y}y ` : ''}${m}m left</small></div>${left <= 24 && rq ? btn('name-renew', `Renew (from ${U.short(BG.giving.termCost(rq.n.cost, rq.n.years, rq.n.minYears))})`, { arg: n.id, small: true, kind: 'primary' }) : ''}</li>`;
        }).join('');
        const cool = BG.society.pledgeCooldown(s), curP = s.pledge && D.PLEDGES[s.pledge];
        const pledges = Object.entries(D.PLEDGES).map(([id, p]) => {
            const on = s.pledge === id, locked = p.minNW && nw < p.minNW;
            return `<div class="shop-item ${on ? 'owned' : ''} ${locked ? 'locked' : ''}"><div class="shop-icon">${Math.round(p.pct * 100)}%</div>
                <div class="shop-info"><strong>${p.name}</strong><small>About <b>${$(Math.max(0, nw * p.pct))}</b> at today's net worth${locked ? ` · for people worth ${U.short(p.minNW)}+` : ''}</small>
                <details class="club-details"><summary>What it means</summary><ul>${p.effects.map(e => `<li>${e}</li>`).join('')}</ul></details></div>
                ${on ? pill('Your pledge', 'good') : btn('pledge', curP ? (p.pct > curP.pct ? 'Raise to this' : 'Lower to this') : 'Pledge', { arg: id, small: true, kind: curP && p.pct < curP.pct ? 'ghost' : 'primary', disabled: locked || (!!cool && curP && p.pct < curP.pct), title: cool && curP && p.pct < curP.pct ? `You can lower it again in ${cool} months` : '' })}</div>`;
        }).join('');
        return `<div class="grid two">
            ${card('🎩 Prestige', `<label>Prestige <b>${s.prestige}%</b> <small>· your ceiling: ${R.prestigeCap(s)}%${s.renown ? ` · ✨ renown ${s.renown} (prestige earned past 100)` : ''}</small></label>${meter(s.prestige, { tone: 'warm' })}
                ${R.statusSources(s).length ? `<details class="club-details"><summary>Status beyond money (+${R.statusBonus(s)} to your ceiling, and a floor you'll rise to)</summary><ul>${R.statusSources(s).map(([l, p]) => `<li>${esc(l)}: +${p}</li>`).join('')}</ul></details>` : ''}
                <small>Prestige is measured against the richest people alive: 100% is billionaire-level. Roughly every 10× in net worth raises how high it can go by 20 points ($1M ≈ 40%, $10M ≈ 60%, $100M ≈ 80%, $1B = 100%).</small>
                <p class="muted">Prestige is fame for the wealthy: earned by giving, naming things, pledges and exclusive memberships. It opens doors (investors, buyers, matches) and lifts your mood at 25+. It slowly fades unless something keeps it up.</p>
                <div class="kv-grid">${stat('Total given', $(s.totalDonated))}${stat('Donor-advised fund', $(s.daf))}${stat('Estate pledge', s.pledge ? `${Math.round(D.PLEDGES[s.pledge].pct * 100)}% (~${U.short(BG.society.pledgeValue(s))})` : 'None')}</div>
                <h4 class="sub">Your name on things <small>(naming rights are temporary)</small></h4>${named ? `<ul class="named">${named}</ul>` : empty('Nothing yet. A bench is a fine start.')}`)}
            ${card('🥂 High society', `<p class="muted">People in your tax bracket invite you as your net worth climbs. Membership costs money, but brings happiness, friends, prestige and inside connections. Tap "What it gives you" on any club.</p><div class="shop">${clubs}</div>`)}
        </div>
        ${card('🛎️ Household staff', `<p class="muted">Your highest club membership decides how good the staff you can hire are (${lvl >= 0 ? `right now: <b>${D.STAFF_LEVELS[lvl]}</b>` : 'join any club to get a referral'}). If you leave, they stay, but cost 50% more.</p><div class="shop">${staffCard}</div>`)}
        <div class="grid two">
            ${card('💝 Give', `<div class="transfer">
                    <div class="row"><label class="field"><span>Amount</span><input type="number" id="give-amt" min="10" step="any" placeholder="e.g. 1000" inputmode="numeric"></label>
                    <label class="field"><span>Cause</span><select id="give-cause">${causeOpts}</select></label></div>
                    <div class="row">${btn('donate', 'Donate', { kind: 'primary' })}${btn('daf-fund', 'Put in donor-advised fund')}${btn('crt-fund', 'Charitable trust')}</div>
                </div>
                <small><strong>Donate:</strong> deductible (up to 60% of income); comes out of your DAF first if it's big enough. <strong>DAF:</strong> deduct now, give later (min $5k). <strong>Charitable remainder trust:</strong> pays you 5%/yr for life, you deduct 30% now, charity gets the rest (min $100k).</small>
                <h4 class="sub">Pledge your estate</h4>
                <p class="muted">A pledge is a public promise to leave a <b>percentage</b> of your estate to charity when you die. Because it's a percentage, the dollar amount rises and falls with your net worth. Today, ${curP ? `your ${Math.round(curP.pct * 100)}% is worth about <b>${$(BG.society.pledgeValue(s))}</b>` : 'you have no pledge'}. You keep using your money while you live, and there's no tax break until it's actually given.</p>
                <p class="muted">You can raise it anytime, but only lower it once a year. Raising brings prestige (and family reactions); lowering costs some face; withdrawing entirely costs more.${cool && curP ? ` You can lower it again in ${cool} months.` : ''}</p>
                <div class="shop">${pledges}</div>
                ${s.pledge ? `<div class="row">${btn('pledge-revoke', 'Withdraw pledge', { kind: 'ghost' })}</div>` : ''}`)}
            ${card('🏛️ Put your name on it', `<div class="shop">${naming}</div>`)}
        </div>`;
    };

    // ---- Money: taxes card (used by views.js) -----------------------------------------------------
    V.taxCard = (s) => {
        const e = R.taxEstimate(s);
        const last = s.lastTax;
        return card('🧾 Taxes', `<div class="kv-grid">
                ${stat('Other income so far', $(e.ordinary))}${stat('Gains so far', $(s.taxYear.gains + s.taxYear.exitGains))}${stat('Donations so far', $(s.taxYear.donations))}${stat('Est. due at tax season', `<span class="${e.due > 0 ? 'neg' : 'pos'}">${$(e.due)}</span>`)}
            </div>
            ${e.prepaid ? `<p class="small">🧾 Already paid this year through the monthly "taxes set aside": <b>${$(e.prepaid)}</b> (counted in the estimate above).</p>` : ""}
            <small>Tax on non-salary income is set aside every month (the "Taxes set aside" line in This month), so tax day only settles what is left: investment gains, donations, and any difference. Tax season is every 12 months (next: month ${Math.ceil(s.month / 12) * 12}). Paychecks are already withheld. Business income, founder salary, interest, creative income and investment gains are settled then. Donations are deductible. Loans are never taxed.${last ? ` Last year: ${last.total >= 0 ? `paid ${$(last.total)}` : `refund of ${$(-last.total)}`}.` : ''}</small>`);
    };
})(window.BG = window.BG || {});
