/* Heritage: genes you pass on (Punnett-square style), donors, surrogates and adoption, grandkids,
   kid ages in endless mode, careers with kids (better parenting), divorce lawyers (married friends
   keep their distance), and chefs. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game, K = BG.kids, L = BG.life;
    const HG = BG.heritage = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };

    // ---- New careers --------------------------------------------------------------------------------
    D.APTITUDES.cooking = { icon: '🍳', name: 'Cooking' };
    Object.assign(D.PROGRAMS, {
        teachcert: { icon: '🍎', name: 'Teaching certificate', months: 12, cost: 6000, pay: 0, desc: 'Alternative certification: student teaching plus the state exam.' },
        socialwork: { icon: '🧸', name: 'Master of social work', months: 24, cost: 45000, pay: 0, needs: 'bachelor', desc: 'Field placements in schools, hospitals and child welfare.' },
        counseling: { icon: '🛋️', name: 'Counseling / child psychology master\'s', months: 24, cost: 50000, pay: 0, needs: 'bachelor', desc: 'Licensed to work with kids and families.' },
        childcare: { icon: '🧩', name: 'Early-childhood certificate', months: 4, cost: 1500, pay: 0, desc: 'CPR, development basics, and a background check.' },
        culinary: { icon: '🔪', name: 'Culinary school', months: 12, cost: 22000, pay: 0, desc: 'Knife skills, sauces, 5am shifts and burns on your forearms.' }
    });
    Object.assign(D.PROFESSIONS, {
        teacher: { icon: '🍎', name: 'Teaching', apt: 'care', kids: true, need: { majors: ['education', 'psych'], program: 'teachcert' },
            ladder: [['Elementary teacher', 4100, 36], ['Lead teacher', 4900, 48], ['Assistant principal', 7200, 60], ['Principal', 9500, 72], ['Superintendent', 15000, 0]],
            freelance: { title: 'Private tutor', pay: [800, 7000] }, own: { title: 'Tutoring center owner', cost: 30000, pay: [2000, 22000] }, consult: { title: 'Education consultant', pay: [5000, 12000], level: 2 } },
        specialed: { icon: '🧩', name: 'Special education', apt: 'care', kids: true, need: { majors: ['education', 'psych'], program: 'teachcert' },
            ladder: [['Special ed aide', 3300, 24], ['Special education teacher', 4800, 48], ['Behavior specialist', 6200, 60], ['Special ed director', 8800, 0]],
            freelance: { title: 'ABA therapist (contract)', pay: [1500, 8000] }, own: { title: 'Therapy center owner', cost: 90000, pay: [3000, 35000] }, consult: { title: 'Inclusion consultant', pay: [5000, 12000], level: 2 } },
        counselor: { icon: '🛋️', name: 'Child counseling', apt: 'care', kids: true, need: { majors: ['psych'], program: 'counseling' },
            ladder: [['School counselor', 4800, 36], ['Child therapist', 6500, 48], ['Clinical director', 9000, 0]],
            freelance: { title: 'Private-practice therapist (part-time)', pay: [1500, 9000] }, own: { title: 'Family therapy practice owner', cost: 40000, pay: [3000, 30000] }, consult: { title: 'School mental-health consultant', pay: [6000, 13000], level: 1 } },
        cps: { icon: '🏠', name: 'Child protective services', apt: 'care', kids: true, need: { majors: ['psych', 'education', 'criminal', 'polisci'], program: 'socialwork' },
            ladder: [['CPS caseworker', 4200, 36], ['Senior caseworker', 5200, 48], ['CPS supervisor', 6800, 60], ['Child welfare director', 9800, 0]],
            freelance: { title: 'Guardian ad litem (contract)', pay: [1200, 6000] }, own: { title: 'Foster care agency founder', cost: 60000, pay: [2000, 20000] }, consult: { title: 'Child welfare consultant', pay: [5000, 11000], level: 2 } },
        childcare: { icon: '🧸', name: 'Childcare', apt: 'care', kids: true, need: { majors: ['education', 'psych', 'nursing'], program: 'childcare' },
            ladder: [['Daycare assistant', 2700, 18], ['Preschool teacher', 3400, 36], ['Daycare director', 5000, 0]],
            freelance: { title: 'Nanny', pay: [2500, 6500] }, own: { title: 'Daycare owner', cost: 70000, pay: [2000, 20000] }, consult: { title: 'Childcare licensing consultant', pay: [4000, 9000], level: 1 } },
        familylaw: { icon: '💔', name: 'Family law (divorce)', apt: 'law', divorce: true, need: { program: 'lawschool' },
            ladder: [['Family law associate', 9000, 36], ['Divorce attorney', 13000, 48], ['Senior divorce attorney', 21000, 60], ['Family law partner', 36000, 0]],
            freelance: { title: 'Divorce mediator', pay: [4000, 14000] }, own: { title: 'Divorce firm owner', cost: 40000, pay: [4000, 70000] }, consult: { title: 'Custody consultant', pay: [9000, 22000], level: 1 } },
        chef: { icon: '👩‍🍳', name: 'Culinary', apt: 'cooking', need: { program: 'culinary' },
            ladder: [['Line cook', 3100, 24], ['Sous chef', 4700, 36], ['Head chef', 6900, 48], ['Executive chef', 10500, 72], ['Celebrity chef', 22000, 0]],
            freelance: { title: 'Private chef', pay: [2500, 14000] }, own: { title: 'Restaurant owner', cost: 250000, pay: [-8000, 45000] }, consult: { title: 'Restaurant consultant', pay: [6000, 15000], level: 2 } }
    });

    // ---- Careers with kids make you a better parent ------------------------------------------------
    HG.kidCareer = (s) => !!(s.profession && D.PROFESSIONS[s.profession.track].kids);
    HG.divorceLawyer = (s) => !!(s.profession && D.PROFESSIONS[s.profession.track].divorce);
    // 0..1. Doing it now counts fully; years of it stay with you.
    HG.parenting = (s) => {
        const yrs = (s.kidCareerMonths || 0) / 12;
        return U.clamp((HG.kidCareer(s) ? 0.5 : 0) + Math.min(0.5, yrs * 0.08), 0, 1);
    };
    const grow = K.growSkills;
    K.growSkills = (s, c) => {
        grow(s, c);
        const p = HG.parenting(s);
        if (!p || !c.withPlayer) return;
        for (const k of ['smarts', 'social', 'drive']) c.skills[k] = U.clamp(c.skills[k] + 0.2 * p, 0, 100);
        c.happiness = U.clamp(c.happiness + p, 0, 100);
        if (p >= 0.5 && c.dx && (c.dx.autism || c.dx.adhd || c.dx.dyslexia)) c.supported = true; // you know exactly which accommodations to ask for
    };
    const parts = K.successParts;
    K.successParts = (s, c) => { const out = parts(s, c), p = HG.parenting(s); if (p && c.age < 18) { out.parent = Math.round(8 * p); out.total = Math.round(U.clamp(out.total + out.parent, 0, 100)); } return out; };
    const misbehave = K.misbehave;
    K.misbehave = (s, c) => {
        const p = HG.parenting(s);
        if (p && U.chance(p * 0.5)) { if (U.chance(0.15)) G.note('🧠 Caught it early', `You spotted the signs before ${c.name} acted out, the way you do with kids at work. Crisis avoided.`, 'good'); return; }
        return misbehave(s, c);
    };

    // ---- Divorce lawyers: married couples keep you at arm's length ---------------------------------
    const hang = L.hangOut;
    L.hangOut = (s) => {
        const before = s.socialLife, ok = hang(s);
        if (ok && HG.divorceLawyer(s) && s.socialLife > before) { G.adjust(s, 'socialLife', -6); if (U.chance(0.3)) G.note('💔 Occupational hazard', 'The married couples left early. One of them asked, half-joking, for your card "just in case." (-6 social)', 'info'); }
        return ok;
    };

    // ---- Genes -------------------------------------------------------------------------------------
    // Eyes: B (brown) > G (green) > b (blue). Hair color: D (dark) > L (blond) > r (red).
    // Texture: C (curly) incomplete over s (straight). E early graying (shows 35+), P pattern baldness (shows 30+ in men).
    // Freckles F dominant. Skin tone is polygenic: a blend of both parents. Ethnicity is a percentage mix.
    D.EYES = { brown: '🟤 Brown', green: '🟢 Green', blue: '🔵 Blue', hazel: '🟠 Hazel' };
    const pick2 = (a) => [U.pick(a), U.pick(a)];
    const EYE_POOL = { white: ['B', 'G', 'b', 'b', 'b'], none: ['B', 'B', 'G', 'b'] };
    const HAIR_POOL = { white: ['D', 'D', 'L', 'L', 'r'], none: ['D', 'D', 'D', 'D', 'L'] };
    const pool = (P, eth) => P[eth === 'white' ? 'white' : 'none'];
    HG.eyePhen = (g) => g.includes('B') ? (g.includes('G') ? 'hazel' : 'brown') : g.includes('G') ? 'green' : 'blue';
    HG.hairPhen = (g) => g.includes('D') ? 'dark' : g.includes('L') ? 'blond' : 'red';
    HG.texPhen = (g) => g[0] === 'C' && g[1] === 'C' ? 'curly' : g.includes('C') ? 'wavy' : 'straight';
    // Build someone's genes so they match how they look.
    HG.make = (o = {}) => {
        const eth = o.ethnicity || 'none', hair = o.hair || 'classic', mix = o.mix || HG.mixOf(eth);
        let eyes = pick2(pool(EYE_POOL, eth));
        if (o.eyes === 'brown') eyes = ['B', U.pick(['B', 'b', 'G'])]; else if (o.eyes === 'hazel') eyes = ['B', 'G'];
        else if (o.eyes === 'green') eyes = ['G', U.pick(['G', 'b'])]; else if (o.eyes === 'blue') eyes = ['b', 'b'];
        let hc = pick2(pool(HAIR_POOL, eth));
        if (hair === 'red') hc = ['r', 'r']; else if (hair === 'blond') hc = ['L', U.pick(['L', 'r'])]; else if (hc.every(x => x !== 'D')) hc = ['D', hc[1]];
        const curlyEth = ['black', 'latino', 'mixed', 'pacific'].includes(eth);
        const tex = hair === 'curly' ? ['C', U.chance(0.7) ? 'C' : 's'] : [U.chance(curlyEth ? 0.6 : 0.2) ? 'C' : 's', 's'];
        return { eyes, hair: hc, tex, gray: [U.chance(0.25) ? 'E' : 'e', 'e'], bald: [U.chance(0.4) ? 'p' : 'P', U.chance(0.5) ? 'p' : 'P'], freckles: [U.chance(eth === 'white' ? 0.3 : 0.05) ? 'F' : 'f', 'f'], tone: o.tone ?? 3, mix };
    };
    HG.mixOf = (eth) => {
        if (eth === 'mixed') { const a = U.pick(['white', 'black', 'latino', 'eastasian', 'southasian']); let b = U.pick(['white', 'black', 'latino', 'eastasian', 'southasian', 'mena', 'indigenous']); if (b === a) b = 'pacific'; return { [a]: 50, [b]: 50 }; }
        return eth && eth !== 'none' ? { [eth]: 100 } : { unknown: 100 };
    };
    HG.random = () => { const eth = U.weighted(D.ETHNICITY_WEIGHTS); const tones = D.ETHNICITIES[eth].tones; return { ...HG.make({ ethnicity: eth, tone: U.pick(tones) }), eth }; };
    const passOne = (pair) => U.pick(pair);
    HG.cross = (a, b) => {
        const kid = {};
        for (const k of ['eyes', 'hair', 'tex', 'gray', 'bald', 'freckles']) kid[k] = [passOne(a[k]), passOne(b[k])];
        const ta = a.tone || 0, tb = b.tone || 0;
        kid.tone = ta === 0 && tb === 0 ? 0 : U.clamp(Math.round(((ta || tb) + (tb || ta)) / 2 + U.gauss() * 0.45), 1, 5);
        const mix = {};
        for (const [k, v] of Object.entries(a.mix || {})) mix[k] = (mix[k] || 0) + v / 2;
        for (const [k, v] of Object.entries(b.mix || {})) mix[k] = (mix[k] || 0) + v / 2;
        kid.mix = mix;
        return kid;
    };
    // Punnett odds for one trait: all four combinations.
    HG.odds = (a, b, key) => {
        const phen = key === 'eyes' ? HG.eyePhen : key === 'hair' ? HG.hairPhen : HG.texPhen, out = {};
        for (const x of a[key]) for (const y of b[key]) { const p = phen([x, y]); out[p] = (out[p] || 0) + 25; }
        return out;
    };
    HG.oddsText = (a, b) => ['eyes', 'hair', 'tex'].map(k => `${{ eyes: '👁️', hair: '💇', tex: '〰️' }[k]} ${Object.entries(HG.odds(a, b, k)).sort((x, y) => y[1] - x[1]).map(([p, v]) => `${p} ${v}%`).join(' · ')}`).join('<br>');
    HG.mixText = (mix) => Object.entries(mix || {}).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k === 'unknown' ? 'Not specified' : (D.ETHNICITIES[k] || { label: k }).label} ${Math.round(v)}%`).join(', ');
    HG.mainEth = (mix) => { const e = Object.entries(mix || {}).filter(([k]) => k !== 'unknown').sort((a, b) => b[1] - a[1]); return !e.length ? 'none' : e.length > 1 && e[1][1] >= 25 ? 'mixed' : e[0][0]; };
    // What the genes look like at a given age (youth vs adult traits).
    HG.look = (g, age, sex) => {
        const hc = HG.hairPhen(g.hair), tex = HG.texPhen(g.tex);
        let hair = hc === 'red' ? 'red' : hc === 'blond' ? 'blond' : tex === 'curly' ? 'curly' : 'classic';
        if (age < 6 && hc === 'dark' && g.hair.includes('L')) hair = 'blond'; // baby blond that darkens
        if (age >= 35 && g.gray.includes('E')) hair = 'white';
        if (age >= 30 && sex === 'boy' && g.bald[0] === 'p' && g.bald[1] === 'p') hair = 'bald';
        return { hair, tone: g.tone, eyes: HG.eyePhen(g.eyes) };
    };
    HG.describe = (g, age) => [`${D.EYES[HG.eyePhen(g.eyes)]} eyes`, `${HG.hairPhen(g.hair)} ${HG.texPhen(g.tex)} hair`, g.freckles.includes('F') ? 'freckles' : '', age >= 18 && g.gray.includes('E') ? 'grays early' : ''].filter(Boolean).join(' · ');
    HG.mine = (s) => {
        if (!s.dna) s.dna = HG.make({ ethnicity: s.identity && s.identity.ethnicity, hair: s.avatar && s.avatar.hair, tone: s.avatar ? s.avatar.tone : 3, eyes: s.eyes });
        return s.dna;
    };
    HG.partnerDna = (p) => {
        if (!p) return null;
        if (!p.dna) p.dna = HG.make({ ethnicity: p.ethnicity, hair: p.avatar && p.avatar.hair, tone: p.avatar ? p.avatar.tone : 3 });
        return p.dna;
    };
    // Donors you can choose from: three profiles.
    HG.donors = (s) => {
        s.donorPool = s.donorPool && s.donorPool.month === s.month ? s.donorPool : { month: s.month, list: Array.from({ length: 3 }, () => { const r = HG.random(); return { id: U.uid(), dna: r, eth: r.eth, height: U.pick(['5\'6"', '5\'9"', '5\'11"', '6\'1"', '6\'3"']), edu: U.pick(['grad student', 'nurse', 'engineer', 'musician', 'teacher', 'PhD']) }; }) };
        return s.donorPool.list;
    };

    // Kid creation: genes from whoever the biological parents are.
    const PERS = { optimist: 'Chill', social: 'Kind', creative: 'Creative', ambitious: 'Active', nerdy: 'Curious', homebody: 'Quiet', kind: 'Kind', adventurous: 'Rambunctious', studious: 'Studious' };
    const make = K.make;
    K.make = (s, o) => {
        const c = make(s, o);
        const bio = o.bio || (o.adopted ? { method: 'adopted' } : { method: 'together', other: s.partner && s.partner.name === o.parent ? 'partner' : 'unknown' });
        let a, b;
        if (bio.method === 'adopted') { const r = HG.random(); a = r; b = HG.random(); bio.note = 'birth parents unknown'; }
        else {
            a = HG.mine(s);
            if (bio.donor) { b = bio.donor.dna; bio.note = `you & an anonymous donor${bio.method === 'surrogate' ? ', carried by a surrogate' : ''}`; }
            else if (bio.other === 'partner' && s.partner) { b = HG.partnerDna(s.partner); bio.note = `you & ${s.partner.name}${bio.method === 'surrogate' ? ', carried by a surrogate' : ''}`; }
            else { b = HG.random(); bio.note = 'you & someone from your past'; }
        }
        c.dna = HG.cross(a, b); delete c.dna.eth;
        c.bio = { method: bio.method, note: bio.note };
        const lk = HG.look(c.dna, c.age, c.sex);
        c.avatar.hair = lk.hair; c.avatar.tone = lk.tone;
        // Personality runs in families (sometimes).
        if (bio.method !== 'adopted' && U.chance(0.4)) { const t = U.pick([...(s.persona || []), ...((s.partner && s.partner.traits) || []).map(x => x.toLowerCase())]); if (PERS[t]) c.personality = PERS[t]; }
        return c;
    };
    HG.restyle = (c) => { if (!c.dna || c.styled) return; const lk = HG.look(c.dna, c.age, c.sex); c.avatar.hair = lk.hair; };

    // Having a baby: together, with a donor, or with a surrogate.
    D.BABY_METHODS = {
        together: { icon: '💞', name: 'Together', cost: 2000, desc: 'With your spouse. Genes from both of you.' },
        donor: { icon: '🧪', name: 'IVF with a donor', cost: 15000, desc: 'Sperm or egg donor: your genes plus a donor\'s. Works single or partnered.' },
        surrogate: { icon: '🤰', name: 'Surrogate', cost: 120000, desc: 'Someone carries the baby for you. Genes from you and your spouse, or you and a donor.' }
    };
    HG.haveBaby = (s, name, sex, method, donorId) => {
        const M = D.BABY_METHODS[method];
        if (!M) return false;
        const married = s.partner && s.partner.status === 'married';
        if (method === 'together') return L.haveBaby(s, name, sex);
        if (!L.canAddChild(s)) return fail('Family full', `You already have ${D.MAX_CHILDREN} children, the most for one life.`);
        if (s.cash < M.cost) return fail('Not enough cash', `${M.name} costs ${U.money(M.cost)}.`);
        const donor = donorId ? HG.donors(s).find(d => d.id === donorId) : null;
        if (method === 'donor' && !donor) return fail('Pick a donor', 'Choose one of the donor profiles.');
        if (method === 'surrogate' && !married && !donor) return fail('Pick a donor', 'Without a spouse, a surrogate pregnancy needs a donor too.');
        if (U.chance(method === 'donor' ? 0.3 : 0.2)) { s.cash -= Math.round(M.cost * 0.6); G.adjust(s, 'happiness', -8); G.note(`${M.icon} Not this time`, `The cycle didn't take. It happens a lot; you can try again. (${U.money(-Math.round(M.cost * 0.6))}, -8 happiness)`, 'bad'); return true; }
        s.cash -= M.cost;
        const parent = married && (method === 'surrogate' && !donor) ? s.partner.name : married ? s.partner.name : 'single';
        s.children.push(K.make(s, { name, sex, age: 0, parent, bio: { method, donor, other: method === 'surrogate' && !donor ? 'partner' : null } }));
        const c = s.children.at(-1);
        if (BG.aging.applyEmbryo) BG.aging.applyEmbryo(s, c);
        if (parent === 'single') G.unlock(s, 'single-parent');
        G.adjust(s, 'familyHappiness', 10); G.adjust(s, 'happiness', 10);
        G.note('Congratulations! 🍼', `Welcome to the world, ${c.name}! ${M.icon} ${M.name}: ${c.bio.note}. ${HG.describe(c.dna, 0)}. Monthly costs went up by ${U.money(D.COSTS.child)}.`, 'good');
        return true;
    };

    // ---- Grandkids ---------------------------------------------------------------------------------
    const spouseFor = (c) => {
        const same = c.sexuality === 'Gay' || (c.sexuality === 'Bi' && U.chance(0.35));
        const g = c.gender === 'girl' ? (same ? 'she/her' : 'he/him') : c.gender === 'boy' ? (same ? 'he/him' : 'she/her') : U.pick(['she/her', 'he/him', 'they/them']);
        const pool = g === 'she/her' ? D.NAMES.fem : g === 'he/him' ? D.NAMES.masc : D.NAMES.nb;
        const eth = U.weighted(D.ETHNICITY_WEIGHTS), avatar = BG.dating.makeAvatar(g, eth);
        return { name: U.pick(pool), pronouns: g, ethnicity: eth, avatar, dna: HG.make({ ethnicity: eth, hair: avatar.hair, tone: avatar.tone }), traits: [U.pick(D.PARTNER_TRAITS), U.pick(D.PARTNER_TRAITS)], since: 0 };
    };
    HG.grandkids = (s) => s.children.reduce((a, c) => a + ((c.kids || []).length), 0);
    HG.capFor = (s, c) => {
        // Endless: kids can't outgrow you. Young adults have young kids; you never have an elderly kid.
        if (!s.endless) return 999;
        return Math.max(0, Math.min(U.age(s.month, s) - 18, 58));
    };
    HG.frozen = (s, c) => c.age >= HG.capFor(s, c);
    const birthday = K.birthday;
    K.birthday = (s, c) => {
        birthday(s, c);
        HG.restyle(c);
        for (const g of c.kids || []) { g.age++; if (g.dna) { const lk = HG.look(g.dna, g.age, g.sex); g.avatar.hair = lk.hair; } }
        if (c.age < 21 || c.relinquished) return;
        const a = c.adult || {};
        if (!c.spouse && c.age <= 45 && U.chance(c.age < 26 ? 0.06 : 0.11)) {
            c.spouse = spouseFor(c);
            G.adjust(s, 'happiness', 6); G.adjust(s, 'familyHappiness', 5);
            G.note(`💍 ${c.name} got married`, `${c.name} married ${c.spouse.name}. You ${s.cash > 20000 ? 'helped pay for the wedding and' : ''} cried during the vows. (+6 happiness)`, 'good');
            if (s.cash > 20000) s.cash -= 8000;
        }
        const wantsMore = (c.kids || []).length < (a.tier >= 2 ? 2 : 3);
        const capOk = !s.endless || (c.age - 18) > 0;
        if ((c.spouse || c.age >= 30) && wantsMore && c.age <= 43 && capOk && U.chance(c.spouse ? 0.17 : 0.03)) {
            const sex = U.pick(['girl', 'boy']);
            const other = c.spouse ? c.spouse.dna : HG.random();
            const dna = HG.cross(c.dna || HG.make({ hair: c.avatar.hair, tone: c.avatar.tone }), other); delete dna.eth;
            const g = { id: U.uid(), name: U.pick(D.NAMES[sex]), sex, gender: sex, age: 0, dna, avatar: { base: sex === 'girl' ? 'woman' : 'man', ...HG.look(dna, 0, sex) } };
            delete g.avatar.eyes;
            if (BG.av) g.avatar.look = BG.av.fromDna(dna, 0, g.avatar.base, s.endless);
            c.kids = c.kids || []; c.kids.push(g);
            const first = HG.grandkids(s) === 1;
            G.adjust(s, 'happiness', first ? 15 : 8); G.adjust(s, 'familyHappiness', 8);
            if (first) G.unlock(s, 'grandparent');
            if (HG.grandkids(s) >= 5) G.unlock(s, 'grand-dynasty');
            G.note(first ? '👶 You\'re a grandparent!' : '👶 Another grandkid', `${c.name}${c.spouse ? ` and ${c.spouse.name}` : ''} had a baby ${sex}: ${g.name}. ${HG.describe(dna, 0)}. (+${first ? 15 : 8} happiness)`, 'good');
        }
    };
    // Grandkids bring joy, and visits are a thing.
    HG.visit = (s) => {
        if (!HG.grandkids(s)) return fail('No grandkids yet', 'Give it time.');
        if (s.monthly.grandVisit) return fail('Already visited', 'You saw them this month. Let their parents breathe.');
        s.monthly.grandVisit = true;
        G.adjust(s, 'happiness', 8); G.adjust(s, 'socialLife', 6); G.adjust(s, 'familyHappiness', 4);
        const all = s.children.flatMap(c => (c.kids || []).map(g => g.name));
        G.note('👵 Grandparent day', `${U.pick(all)} ${U.pick(['showed you a drawing of you as a dinosaur', 'beat you at cards and gloated', 'fell asleep on your shoulder', 'asked how old you were "in dinosaur years"'])}. (+8 happiness, +6 social)`, 'good');
        return true;
    };
    HG.spoil = (s) => {
        const n = HG.grandkids(s), cost = 150 * n;
        if (!n) return false;
        if (s.cash < cost) return fail('Not enough cash', `${U.money(cost)} for presents.`);
        s.cash -= cost; G.adjust(s, 'happiness', 5);
        G.note('🎁 Spoiled them rotten', `Presents for ${n} grandkid${n > 1 ? 's' : ''}. Their parents sighed. (-${U.money(cost)}, +5 happiness)`, 'good');
        return true;
    };

    // ---- Monthly -------------------------------------------------------------------------------------
    HG.tick = (s) => {
        if (HG.kidCareer(s)) s.kidCareerMonths = (s.kidCareerMonths || 0) + 1;
        const n = HG.grandkids(s);
        if (n) G.adjust(s, 'happiness', Math.min(2, n * 0.4));
        if (HG.divorceLawyer(s) && U.chance(0.04)) { G.adjust(s, 'socialLife', -6); G.note('💔 Awkward', U.pick(['A married friend stopped inviting you to couples\' nights after you represented their neighbor.', 'At a wedding, the groom\'s mother asked if you were "here on business."', 'Your friends\' marriage hit a rough patch and both of them avoided you, just in case.']) + ' (-6 social)', 'info'); }
        // Grow your own look with age (graying, etc.).
        if (s.dna && !s.styled && U.age(s.month, s) >= 30 && s.month % 12 === 0) { const lk = HG.look(s.dna, U.age(s.month, s), ['Male', 'Trans FTM'].includes(s.identity.gender) ? 'boy' : 'girl'); if (lk.hair === 'white' || lk.hair === 'bald') { if (s.avatar.hair !== lk.hair) G.note('🪞 Hello, genetics', lk.hair === 'white' ? 'Your first gray hairs. Your mom had them at this age too.' : 'Your hairline is doing what your grandfather\'s did.', 'info'); s.avatar.hair = lk.hair; } }
    };
    // Endless: a kid at the cap stops aging. (Hooked into life.js's aging loop.)

    // ---- Heirs bring their family with them ---------------------------------------------------------------
    const cont = BG.dynasty.continueAs;
    BG.dynasty.continueAs = (kidId, died) => {
        const old = BG.state.current, c = old.children.find(k => k.id === kidId);
        const ok = cont(kidId, died);
        if (!ok || !c) return ok;
        const n = BG.state.current;
        n.dna = c.dna || n.dna;
        if (c.age >= 18 && c.spouse) {
            const sp = c.spouse;
            n.partner = { ...BG.dating.profile(n), name: sp.name, pronouns: sp.pronouns, ethnicity: sp.ethnicity, avatar: sp.avatar, dna: sp.dna, traits: sp.traits, trait: sp.traits[0], status: 'married', score: 75, dates: 30, stageMonths: 0, readyMonths: 0, finances: 'separate', sick: false, sickMonths: 0, months: 60, nudges: [], jobHunt: 0 };
            if (sp.platonic || n.identity.sexuality === 'Aro/Ace') n.partner.platonic = true;
        }
        if (c.age >= 18) for (const g of c.kids || []) {
            const k = K.make(n, { name: g.name, sex: g.sex, age: g.age, parent: c.spouse ? c.spouse.name : 'single', bio: { method: 'together', other: 'partner' } });
            k.dna = g.dna; k.avatar = { ...k.avatar, ...g.avatar };
            n.children.push(k);
        }
        // Your siblings stay in the story as aunts and uncles to your kids.
        n.siblings = old.children.filter(k => k.id !== kidId).map(k => ({ name: k.name, age: k.age, career: k.adult ? k.adult.career : 'Student' }));
        if ((c.kids || []).length) G.note('🌳 Your family came with you', `${c.spouse ? `${c.spouse.name} and ` : ''}${c.kids.length} kid${c.kids.length > 1 ? 's' : ''} (${c.kids.map(g => g.name).join(', ')}) are yours to raise now.`, 'info');
        BG.state.save();
        return ok;
    };

    // ---- Save fix-ups ----------------------------------------------------------------------------------
    BG.state.fixups.push((s) => {
        if (s.stage === 'adult' || s.stage === undefined) HG.mine(s);
        for (const c of s.children || []) if (!c.dna) { c.dna = HG.cross(HG.mine(s), s.partner && c.parent === s.partner.name ? HG.partnerDna(s.partner) : HG.random()); delete c.dna.eth; c.bio = c.bio || { method: c.adopted ? 'adopted' : 'together', note: c.adopted ? 'birth parents unknown' : 'you & ' + (c.parent === 'single' ? 'someone from your past' : c.parent) }; c.styled = true; }
    });
})(window.BG = window.BG || {});
