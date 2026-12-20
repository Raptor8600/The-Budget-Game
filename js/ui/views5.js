/* Screens for persona (traits, likes/dislikes, aspiration), looks & identity, genes and grandkids. */
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views;
    const { btn, card, meter, pill, esc } = V.helpers;
    const $ = U.money;
    const PS = BG.persona, HG = BG.heritage;

    // ---- Setup: personality, aspiration, eye color ---------------------------------------------------
    const setup = V.setup;
    V.setup = () => {
        const html = setup();
        const traits = Object.entries(D.PERSONA).map(([id, t]) => `<label class="trait-chip" title="${esc(t.desc)}"><input type="checkbox" name="trait_${id}"><span>${t.icon} ${t.name}</span></label>`).join('');
        const block = `<fieldset class="persona-setup"><legend>Who are they?</legend>
            <p class="muted small">Pick up to 3 personality traits (opposites like Ambitious and Laid-back can't go together; hover to read them), or let the dice decide. More traits get discovered from how you play. <b id="trait-count">0 of 3 picked</b></p>
            <div class="trait-grid">${traits}</div>
            <div class="trait-grid"><label class="trait-chip"><input type="checkbox" name="traits_random"><span>🎲 Randomize my traits instead</span></label></div>
            <div class="field-row">
                <label class="field"><span>🌠 Core aspiration <small>(their own dream, for life)</small></span><select name="aspiration"><option value="">🎲 Surprise me</option>${Object.entries(D.ASPIRATIONS).map(([id, a]) => `<option value="${id}">${a.icon} ${a.name}: ${a.goal}</option>`).join('')}</select></label>
            </div>
            <p class="muted small">The money goal below is your challenge as the player. Your character's aspiration is what <em>they</em> want out of life.</p></fieldset>`;
        return html.replace('<fieldset class="modes stages">', block + '<fieldset class="modes stages">');
    };

    // Traits on the setup screen: at most 3, no opposites together, and none while "Randomize" is on.
    V.syncTraits = () => {
        if (typeof document === 'undefined' || !document.querySelectorAll) return;
        const boxes = [...document.querySelectorAll('input[name^="trait_"]')], rnd = document.querySelector('input[name="traits_random"]');
        const picked = boxes.filter(b => b.checked).map(b => b.name.slice(6)), random = !!(rnd && rnd.checked);
        for (const b of boxes) {
            const id = b.name.slice(6), off = random || (!b.checked && (picked.length >= 3 || picked.some(x => BG.persona.clashes(x, id))));
            b.disabled = off; if (random) b.checked = false; b.parentElement.classList.toggle('disabled', off);
        }
        const note = document.getElementById('trait-count'); if (note) note.textContent = random ? 'Random traits' : `${picked.length} of 3 picked`;
    };
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', (e) => { const n = e.target && e.target.name; if (n && (n.startsWith('trait_') || n === 'traits_random')) V.syncTraits(); });

    // ---- Home: personality and dreams ------------------------------------------------------------------
    V.personaCard = (s) => {
        if (!s.persona) return '';
        const chosen = s.persona.map(id => { const t = D.PERSONA[id]; return `<li>${t.icon} <b>${t.name}</b> <small>${t.desc}</small></li>`; }).join('');
        const found = [0, 1, 2].map(i => { const id = (s.found || [])[i], t = id && D.DISCOVER[id]; return t ? `<li>${t.icon} <b>${t.name}</b> <small>${t.desc}</small> ${btn('persona-unlearn', 'Change', { arg: id, small: true, kind: 'ghost', title: `Intensive therapy and coaching: ${$(PS.UNLOCK_COST)}` })}</li>` : `<li class="muted">❔ <i>Undiscovered</i> <small>(live a certain way long enough and you'll find out)</small></li>`; }).join('');
        const a = s.aspiration && D.ASPIRATIONS[s.aspiration.id], prog = PS.progress(s);
        const asp = a ? `<h4 class="sub">🌠 Core aspiration</h4><div class="focus-box"><div>${a.icon} <b>${a.name}</b>${s.aspiration.done ? ` ${pill('Achieved!', 'good')}` : ''}</div><small>${a.goal}</small>${meter(prog * 100, { tone: 'accent' })}
            ${s.aspiration.done ? `<div class="row">${btn('aspiration', 'Choose a new dream', { small: true, kind: 'ghost' })}</div>` : ''}</div>` : '';
        const st = PS.prefState(s), bucket = D.LIFE_BUCKETS.find(x => x[0] === (s.prefs || {}).bucket);
        const prefs = s.prefsPending ? `<div class="focus-box"><b>🌱 What matters to you as ${bucket ? bucket[1].toLowerCase() : 'you are now'}?</b><small>Choose 3. These change each stage of life; your aspiration doesn't.</small>
                <div class="trait-grid">${PS.prefsFor(PS.bucket(s)).map(([id, p]) => `<label class="trait-chip ${p.like ? '' : 'dislike'}"><input type="checkbox" name="pref" value="${id}" ${(s.prefs.ids || []).includes(id) ? 'checked' : ''}><span>${p.like ? '❤️' : '🙅'} ${p.icon} ${p.name}</span></label>`).join('')}</div>
                <div class="row">${btn('prefs-save', 'Save', { small: true, kind: 'primary' })}${btn('prefs-random', '🎲 Randomize', { small: true, kind: 'ghost' })}</div></div>`
            : `<ul class="plain">${st.map(x => `<li>${x.p.like ? '❤️ Likes' : '🙅 Dislikes'} ${x.p.icon} <b>${x.p.name}</b> ${x.p.like ? (x.on ? pill('+1 😊/mo', 'good') : pill('missing it', 'info')) : (x.on ? pill('-1 😊/mo', 'bad') : pill('fine', 'info'))}</li>`).join('')}</ul>`;
        return card(`🎭 Personality & dreams`, `<h4 class="sub">Traits</h4><ul class="plain">${chosen}</ul>${s.stage === 'adult' ? `<div class="row">${btn('persona-swap', `Reinvent a trait (${$(PS.CHANGE_COST)})`, { small: true, kind: 'ghost' })}</div>` : ''}
            <h4 class="sub">Discovered</h4><ul class="plain">${found}</ul>
            ${asp}<h4 class="sub">Likes & dislikes${bucket ? ` <small>(${bucket[1].toLowerCase()})</small>` : ''}</h4>${prefs}`);
    };
    const home = V.home;
    V.home = (s) => V.lookPendingCard(s) + home(s) + V.personaCard(s) + (s.stage && s.stage !== 'adult' ? V.looksCard(s) : '');

    // ---- Life: looks, identity, genes, grandkids --------------------------------------------------------------
    V.lookPendingCard = (s) => s.lookPending ? card(`🪞 New stage, new look`, `<p class="muted small">Pick a look for this stage of your life. Your skin, eyes, natural hair color and natural hair texture come from your genes; everything else is up to you.</p>${BG.av.editor(BG.av.ensure(s.avatar, U.age(s.month, s)), BG.av.ctxFor(s), 'stage')}<div class="row">${btn('look-save', 'This is me', { arg: 'stage', kind: 'primary' })}</div>`) : '';
    V.looksCard = (s) => {
        if (s.stage && s.stage !== 'adult') return s.lookPending ? '' : card('👗 Your wardrobe', `<details class="club-details"><summary>Clothes & accessories <small>(new haircuts come with each new stage)</small></summary>${BG.av.editor(BG.av.ensure(s.avatar, U.age(s.month, s)), BG.av.ctxFor(s), 'restyle')}<div class="row">${btn('look-save', 'Save', { arg: 'restyle', small: true, kind: 'primary' })}</div></details>`);
        const g = HG.mine(s), L = D.LOOKS;
        const eyes = Object.entries(D.EYES).map(([id, n]) => `<option value="${id}">${n}</option>`).join('');
        const genders = D.GENDERS.map(x => `<option ${s.identity.gender === x ? 'selected' : ''}>${x}</option>`).join('');
        const trans = ['Trans MTF', 'Trans FTM', 'Nonbinary'].includes(s.identity.gender);
        return card('🪞 Looks & identity', `<div class="member-top">${V.face(s.avatar, { age: U.age(s.month, s) })}<div><strong>${esc(s.player.first)} ${esc(s.player.last)}</strong><small>${esc(s.identity.gender)} · ${s.eyeLook ? `${s.eyeLook} contacts` : `${HG.eyePhen(g.eyes)} eyes`}</small></div></div>
            ${BG.av.agingNote ? BG.av.agingNote(s) : ''}<details class="club-details"><summary>✂️ Change your style <small>(hair ${$(L.hair.cost)} at the salon; clothes and accessories free)</small></summary>${BG.av.editor(BG.av.ensure(s.avatar, U.age(s.month, s)), BG.av.ctxFor(s), 'restyle')}<div class="row">${btn('look-save', 'Save look', { arg: 'restyle', small: true, kind: 'primary' })}</div></details>
            <div class="row wrap"><select id="look-eyes" aria-label="Contacts">${eyes}</select>${btn('look-eyes', `${L.eyes.icon} Contacts (${$(L.eyes.cost)})`, { small: true })}${s.eyeLook ? btn('look-eyes-off', `👁️ Take contacts out (back to ${BG.persona.naturalEyes(s)})`, { small: true, kind: 'ghost' }) : ''}</div>
            <div class="row wrap">${btn('look-face', `${L.face.icon} ${L.face.name} (${U.short(L.face.cost)})`, { small: true, kind: 'ghost', title: L.face.desc })}</div>
            <h4 class="sub">Identity</h4>
            <div class="row wrap"><select id="id-gender" aria-label="Gender">${genders}</select><input id="id-name" placeholder="New first name (optional, $150)" maxlength="20">${btn('identity', 'Update', { small: true })}</div>
            ${trans ? `<div class="row wrap">${btn('hrt', s.hrt ? '💊 Stop hormones' : `💊 Start hormones (${$(L.hrt.cost)}/mo)`, { small: true, kind: s.hrt ? 'good' : '' })}${s.affirmed ? pill('🏳️‍⚧️ Surgery done', 'good') : btn('affirm-surgery', `🏳️‍⚧️ Gender-affirming surgery (${U.short(L.top.cost)})`, { small: true })}</div>` : ''}
            <h4 class="sub">🧬 Your genes <small>(what your kids can inherit)</small></h4>
            <small>${HG.describe(g, U.age(s.month, s))}<br>Copies you carry: eyes ${g.eyes.join('')}, hair ${g.hair.join('')}, curl ${g.tex.join('')}<br>Ancestry: ${HG.mixText(g.mix)}</small>`);
    };
    V.grandCard = (s) => {
        const n = HG.grandkids(s);
        if (!n) return '';
        const rows = s.children.filter(c => (c.kids || []).length).map(c => `<div><b>${esc(c.name)}${c.spouse ? ` & ${esc(c.spouse.name)}` : ''}</b>: ${c.kids.map(g => `${U.avatar(g.avatar, { age: g.age })} ${esc(g.name)} (${g.age})`).join(', ')}</div>`).join('');
        return card(`👶 Grandkids (${n})`, `${rows}<div class="row">${btn('grand-visit', '👵 Visit', { small: true, disabled: s.monthly.grandVisit })}${btn('grand-spoil', `🎁 Spoil them (${$(150 * n)})`, { small: true, kind: 'ghost' })}</div>`);
    };
    const life = V.life;
    V.life = (s) => life(s) + V.looksCard(s) + V.grandCard(s);
    V.kidExtra = (s, c) => {
        const bits = [];
        if (c.bio) bits.push(`🧬 Biological parents: ${esc(c.bio.note || '')}`);
        if (c.dna) bits.push(`${HG.describe(c.dna, c.age)} · ${HG.mixText(c.dna.mix)}`);
        if (c.spouse) bits.push(`💍 Married to ${esc(c.spouse.name)}`);
        if ((c.kids || []).length) bits.push(`👶 ${c.kids.map(g => `${esc(g.name)} (${g.age})`).join(', ')}`);
        if (s.endless && HG.frozen(s, c)) bits.push(`⏸️ Endless mode: stays ${c.age} until you're older`);
        return bits.length ? `<details class="club-details"><summary>Family & genes</summary><small>${bits.join('<br>')}</small></details>` : '';
    };
})(window.BG = window.BG || {});
