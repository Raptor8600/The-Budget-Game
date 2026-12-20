/* The wider family, briefly: grandparents, aunts and uncles, cousins, step-family, siblings-in-law, nieces and
   nephews, and your partner's family. Everyone related to you by blood shares your genes: your parents carry
   one half of yours each, your siblings are mixes of your parents, and so on up and across the tree.
   They grow old and die (a grandparent on the throne is the monarch, so their death passes the crown), they
   marry and have kids, and they turn up in your life now and then. A short family tree card shows them all. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, HG = BG.heritage, KL = BG.kidlife;
    const KN = BG.kin = {};
    const AV = () => BG.av;
    const age = (s) => U.age(s.month, s);
    const yrs = (s, born) => Math.floor((s.month - born) / 12);
    const esc = U.esc;
    const OLD_F = ['Rose', 'Dorothy', 'Margaret', 'Ruth', 'Helen', 'Josephine', 'Marjorie', 'Evelyn', 'Irene', 'Beatrice', 'Lorraine', 'Gloria', 'Mabel', 'Ines', 'Rosa', 'Mei Lin', 'Esperanza', 'Hazel', 'Pearl', 'Agnes'];
    const OLD_M = ['Walter', 'Harold', 'Frank', 'Arthur', 'George', 'Eugene', 'Raymond', 'Albert', 'Leonard', 'Earl', 'Howard', 'Ernesto', 'Hiroshi', 'Clarence', 'Stanley', 'Otis', 'Vernon', 'Wendell', 'Abe', 'Rudy'];
    const nameFor = (sex, old) => old ? U.pick(sex === 'f' ? OLD_F : OLD_M) : U.pick(D.NAMES[sex === 'f' ? 'girl' : 'boy'] || D.NAMES.girl);

    // ---- Genetics ------------------------------------------------------------------------------------------------
    const ethOf = (dna) => { const m = HG.mainEth ? HG.mainEth(dna.mix) : ''; return m && D.ETHNICITIES && D.ETHNICITIES[m] ? m : 'none'; };
    // Someone who could have married into this family: same background most of the time.
    KN.outsider = (dna) => { const eth = dna && U.chance(0.8) ? ethOf(dna) : (U.weighted(D.ETHNICITY_WEIGHTS || { none: 1 })); const tone = dna && dna.tone ? U.clamp(Math.round(dna.tone + U.gauss() * 0.7), 1, 5) : 3; return HG.make({ ethnicity: eth, tone }); };
    // A parent of `child`: carries one of each of the child's pairs (which = 0 or 1), the other from anywhere.
    KN.parentOf = (child, which) => {
        const other = KN.outsider(child), out = {};
        for (const k of ['eyes', 'hair', 'tex', 'gray', 'bald', 'freckles']) out[k] = [child[k][which % 2], U.pick(other[k])];
        out.tone = child.tone ? U.clamp(Math.round(child.tone + U.gauss() * 0.5), 1, 5) : 0;
        out.mix = { ...(child.mix || { unknown: 100 }) };
        return out;
    };
    KN.childOf = (a, b) => HG.cross(a, b || KN.outsider(a));
    const fem = (sex) => sex === 'f' || sex === 'girl' || sex === 'woman';
    KN.lookFor = (x, a, s) => {
        if (!AV() || !x.dna) return null;
        const base = fem(x.sex) ? 'woman' : 'man', st = AV().stage(Math.max(0, a), s && s.endless);
        if (!x.look) x.look = AV().fromDna(x.dna, Math.max(0, a), base, s && s.endless);
        else if (x.look.stage !== st) AV().sanitize(x.look, { age: Math.max(0, a), stage: st, masc: base === 'man' });
        return x.look;
    };
    KN.face = (s, x, a) => { const l = KN.lookFor(x, a, s); return l && V.face ? V.face({ base: l.base, look: l }, { age: Math.max(0, a), size: 'xs' }) : `<span class="kin-emoji">${fem(x.sex) ? '👩' : '👨'}</span>`; };

    // ---- Building the family -------------------------------------------------------------------------------------
    const adoptedFam = (f) => f && ['adopted', 'adult-adopted', 'guardian', 'foster'].includes(f.origin);
    KN.ensure = (s) => {
        if (!s.family || !HG || !HG.make) return null;
        const f = s.family;
        if (!s.dna) s.dna = HG.make({ ethnicity: (s.identity || {}).ethnicity, tone: s.avatar && s.avatar.look ? s.avatar.look.skin : 3 });
        // Parents
        f.parents.forEach((p, i) => {
            if (!p.dna) p.dna = adoptedFam(f) ? KN.outsider(s.dna) : KN.parentOf(s.dna, i);
            if (!p.dnaLook && AV() && KL.parentAge) {
                const keep = p.look || {}; p.look = null;
                const l = KN.lookFor({ dna: p.dna, sex: ['she'].includes(U.proKey(p)) ? 'f' : 'm' }, KL.parentAge(s, p), s);
                if (l) { if (keep.glasses) l.glasses = keep.glasses; if (keep.outfit) l.outfit = keep.outfit; if (!fem(U.proKey(p) === 'she' ? 'f' : 'm') && keep.facial) l.facial = keep.facial; l.grayAge = keep.grayAge || l.grayAge; p.look = l; }
                else p.look = keep;
                p.dnaLook = true;
            }
        });
        const pd = f.parents.map(p => p.dna);
        // Siblings: mixes of your parents.
        for (const x of s.siblings || []) if (!x.dna) x.dna = x.adopted ? KN.outsider(null) : KN.childOf(pd[0], pd[1]);
        // The wider family.
        const k = s.kin = s.kin || { gps: [], aunts: [], step: null, inlaws: null, seen: {} };
        k.seen = k.seen || {};
        f.parents.forEach((p, i) => {
            if (k.gps.some(g => g.side === p.id)) return;
            const r = f.royal, royalSide = r && r.blood === p.id, lateSex = U.pick(['f', 'm']);
            for (const sex of ['f', 'm']) {
                const born = (p.born ?? s.month - 30 * 12) - U.randInt(22, 38) * 12, a = yrs(s, born);
                const aliveOdds = a < 60 ? 0.97 : a < 70 ? 0.85 : a < 80 ? 0.6 : a < 90 ? 0.3 : 0.05;
                const g = { id: U.uid(), side: p.id, sex, role: sex === 'f' ? 'Grandma' : 'Grandpa', name: nameFor(sex, true), born, alive: U.chance(aliveOdds), dna: KN.parentOf(p.dna, sex === 'f' ? 0 : 1) };
                if (!g.alive) g.diedAge = U.randInt(Math.max(55, a - 25), Math.max(56, a - 1));
                if (royalSide && r.monarch && r.monarch.name && r.monarch.sex === sex) { Object.assign(g, { name: r.monarch.name, born: r.monarch.born, alive: r.monarch.alive !== false, monarch: true }); }
                else if (royalSide && p.monarch && sex === lateSex) { g.alive = false; g.diedAge = g.diedAge || U.randInt(70, 90); g.lateMonarch = true; }
                k.gps.push(g);
            }
            // Aunts and uncles on this side, with their spouses and kids.
            const n = Number(U.weighted([[0, 25], [1, 35], [2, 25], [3, 15]]));
            const [gm, gp] = k.gps.filter(g => g.side === p.id);
            for (let j = 0; j < n; j++) {
                const sex = U.pick(['f', 'm']), born = (p.born ?? s.month - 360) + U.pick([-1, 1]) * U.randInt(1, 10) * 12;
                const au = { id: U.uid(), side: p.id, sex, role: sex === 'f' ? 'Aunt' : 'Uncle', name: nameFor(sex), born, alive: yrs(s, born) < 75 || U.chance(0.5), dna: KN.childOf(gm.dna, gp.dna), kids: [] };
                if (U.chance(0.7)) au.spouse = { name: nameFor(sex === 'f' ? 'm' : 'f'), sex: sex === 'f' ? 'm' : 'f' };
                const kids = au.spouse ? Number(U.weighted([[0, 20], [1, 30], [2, 35], [3, 15]])) : (U.chance(0.2) ? 1 : 0);
                const sp = KN.outsider(au.dna);
                for (let c = 0; c < kids; c++) { const cs = U.pick(['f', 'm']); au.kids.push({ id: U.uid(), sex: cs, name: nameFor(cs), born: born + U.randInt(24, 40) * 12, dna: KN.childOf(au.dna, sp) }); }
                k.aunts.push(au);
            }
        });
        // Partner's family, once you're married.
        if (s.partner && s.partner.status === 'married' && (!k.inlaws || k.inlaws.of !== s.partner.name)) {
            const ps = Number(U.weighted([[0, 25], [1, 40], [2, 25], [3, 10]]));
            const pdna = s.partner.dna || KN.outsider(null), pAge = s.partner.age || age(s), pBorn = s.month - pAge * 12;
            const ipar = ['f', 'm'].map((sx, i) => { const born = pBorn - U.randInt(24, 38) * 12; return { id: U.uid(), sex: sx, name: nameFor(sx, true), born, alive: yrs(s, born) < 70 ? U.chance(0.93) : U.chance(0.55), dna: KN.parentOf(pdna, i) }; });
            k.inlaws = { of: s.partner.name, parents: ipar, sibs: Array.from({ length: ps }, () => { const sx = U.pick(['f', 'm']); return { id: U.uid(), sex: sx, name: nameFor(sx), born: pBorn + U.randInt(-8, 8) * 12, alive: true, dna: KN.childOf(ipar[0].dna, ipar[1].dna), spouse: U.chance(0.5) ? nameFor(sx === 'f' ? 'm' : 'f') : null }; }) };
        }
        KN.fill(s, k);
        return k;
    };
    // Everyone gets a personality; blood relatives tend to share the family's (a stubborn streak runs in families).
    KN.TRAITS = ['Warm', 'Stubborn', 'Funny', 'Quiet', 'Bossy', 'Generous', 'Nosy', 'Gentle', 'Dramatic', 'Hardworking', 'Adventurous', 'Old-fashioned', 'Artsy', 'Sporty', 'Bookish', 'Easygoing', 'Proud', 'Anxious', 'Charming', 'Blunt'];
    const traitFrom = (...rel) => { const pool = rel.filter(r => r && r.trait); return pool.length && U.chance(0.45) ? U.pick(pool).trait : U.pick(KN.TRAITS); };
    KN.fill = (s, k) => {
        const spouseOf = (x, sexHint) => { if (x.spouse && typeof x.spouse === 'object') { const sp = x.spouse; sp.sex = sp.sex || sexHint; if (sp.born == null) sp.born = (x.born ?? s.month - 360) + U.randInt(-5, 5) * 12; if (!sp.dna) sp.dna = KN.outsider(x.dna); if (sp.alive == null) sp.alive = true; if (!sp.trait) sp.trait = U.pick(KN.TRAITS); } };
        const gp = (side) => k.gps.filter(g => g.side === side);
        for (const g of k.gps) if (!g.trait) g.trait = U.pick(KN.TRAITS);
        for (const au of k.aunts) { if (!au.trait) au.trait = traitFrom(...gp(au.side)); spouseOf(au); for (const c of au.kids) { if (!c.trait) c.trait = traitFrom(au, au.spouse); if (c.alive == null) c.alive = true; } }
        for (const x of s.siblings || []) { if (!x.trait) x.trait = traitFrom(...(s.family.parents || [])); spouseOf(x); for (const c of x.kids || []) { if (!c.trait) c.trait = traitFrom(x, x.spouse); if (c.alive == null) c.alive = true; } }
        if (k.step) { const sp = k.step.spouse; if (sp.born == null) sp.born = s.month - U.randInt(35, 55) * 12; if (!sp.dna) sp.dna = KN.outsider(null); if (!sp.trait) sp.trait = U.pick(KN.TRAITS); if (sp.alive == null) sp.alive = true; for (const c of k.step.kids) { if (!c.trait) c.trait = traitFrom(sp); if (c.alive == null) c.alive = true; } }
        if (k.inlaws) { for (const p of k.inlaws.parents) { if (p.born == null) p.born = s.month - U.randInt(55, 75) * 12; if (!p.dna) p.dna = KN.outsider(s.partner && s.partner.dna); if (!p.trait) p.trait = U.pick(KN.TRAITS); if (!p.id) p.id = U.uid(); } for (const x of k.inlaws.sibs) { if (x.born == null) x.born = s.month - U.randInt(20, 50) * 12; if (!x.dna) x.dna = KN.childOf(k.inlaws.parents[0].dna, k.inlaws.parents[1].dna); if (!x.trait) x.trait = traitFrom(...k.inlaws.parents); if (x.alive == null) x.alive = true; if (!x.id) x.id = U.uid(); } }
    };
    // "Brown eyes, dark curly hair": what the genes show.
    KN.looks = (dna) => { if (!dna || !HG.eyePhen) return ''; const hair = HG.hairPhen(dna.hair), tex = HG.texPhen(dna.tex); return `${HG.eyePhen(dna.eyes)} eyes, ${hair === 'dark' ? 'dark' : hair === 'blond' ? 'blond' : 'red'} ${tex} hair`; };

    // ---- Monthly life of the family ----------------------------------------------------------------------------
    const relTo = (s, g) => { const p = s.family.parents.find(x => x.id === g.side); return p ? `${p.role === 'Mom' || p.role === 'Mama' ? 'your mom' : p.role === 'Dad' || p.role === 'Papa' ? 'your dad' : `your ${p.role.toLowerCase()}`}'s ${g.sex === 'f' ? 'mother' : 'father'}` : ''; };
    KN.tick = (s) => {
        const k = KN.ensure(s); if (!k) return;
        const f = s.family, r = f.royal, minor = s.stage && s.stage !== 'adult';
        // Grandparents grow old.
        for (const g of k.gps) {
            if (!g.alive) continue;
            const a = yrs(s, g.born);
            if (g.monarch) { if (!(r && r.monarch && r.monarch.name === g.name && r.monarch.alive !== false)) { g.alive = false; g.diedAge = a; g.wasMonarch = true; } continue; }
            if (U.chance(KL.deathChance(a) * 1.15)) {
                g.alive = false; g.diedAge = a;
                G.adjust(s, 'happiness', minor ? -6 : -4); if (minor && s.kid && s.kid.memories) s.kid.memories.unshift({ title: `🕯️ Saying goodbye to ${g.role} ${g.name}`, text: U.pf(g, 'You held the program at the funeral and didn\'t really understand. You do now, a little.'), a: age(s), warm: false });
                const gift = !minor && KL.familyWorth && KL.familyWorth(f) > 2e6 ? Math.round(KL.familyWorth(f) * 0.002 / Math.max(1, (s.siblings || []).length + 1) / 1000) * 1000 : 0;
                if (gift) s.cash += gift;
                G.note(`🕯️ ${g.role} ${g.name} died`, U.pf(g, `${((t) => t ? t[0].toUpperCase() + t.slice(1) : 'Your grandparent')(relTo(s, g))} passed away at ${a}. ${U.pick([`You found {their} reading glasses on the kitchen table, folded like {they} {were} coming right back.`, `The whole family came. Somebody told the story about the fishing trip and everyone laughed and cried at the same time.`, `{They} left a note for each grandkid. Yours said "Be brave. Be kind. Call your mother."`, `You keep thinking of something you wanted to tell {them}.`, `{Their} garden is still blooming. Nobody can bring themselves to touch it.`])}${gift ? ` {They} left you ${U.money(gift)}.` : ''}`), 'bad');
            }
        }
        // Aunts and uncles: aging, weddings, new cousins.
        for (const au of k.aunts) {
            if (!au.alive) continue;
            const a = yrs(s, au.born);
            if (U.chance(KL.deathChance(a))) { au.alive = false; au.diedAge = a; G.adjust(s, 'happiness', -3); G.note(`🕯️ ${au.role} ${au.name} died`, U.pf(au, `{They} {were} ${a}. ${au.kids.length ? `Your cousin${au.kids.length > 1 ? 's' : ''} ${au.kids.map(c => c.name).join(' and ')} spoke at the funeral.` : 'The family gathered at the old house.'}`), 'bad'); continue; }
            if (!au.spouse && a >= 22 && a < 60 && U.chance(0.003)) { au.spouse = { name: nameFor(au.sex === 'f' ? 'm' : 'f'), sex: au.sex === 'f' ? 'm' : 'f' }; G.adjust(s, 'happiness', 4); G.note(`💒 ${au.role} ${au.name}'s wedding`, `${au.name} married ${au.spouse.name}. ${U.pick(['You danced with every single relative.', 'The cake leaned. Nobody cared.', 'You were the flower kid and took the job very seriously.', 'Your cousins and you hid under the head table all night.'])}`, 'good'); }
            if (au.spouse && a >= 24 && a <= 44 && au.kids.length < 4 && U.chance(0.006)) { const cs = U.pick(['f', 'm']); const c = { id: U.uid(), sex: cs, name: nameFor(cs), born: s.month, dna: KN.childOf(au.dna, KN.outsider(au.dna)) }; au.kids.push(c); G.note('👶 A new cousin', `${au.role} ${au.name} had a baby: ${c.name}. ${U.pick(['Tiny fists, huge lungs.', 'Everyone says the baby has the family nose.', 'You got to hold the baby. You were terrified.'])}`, 'good'); }
        }
        // Siblings grow up, marry (siblings-in-law) and have kids (nieces and nephews).
        for (const x of s.siblings || []) {
            const a = KL.sibAge(s, x); if (a < 22 || x.dead) continue;
            if (!x.spouse && U.chance(0.006)) { const sx = U.chance(0.9) ? (x.sex === 'girl' ? 'm' : 'f') : (x.sex === 'girl' ? 'f' : 'm'); x.spouse = { name: nameFor(sx), sex: sx }; G.adjust(s, 'happiness', 4); G.note(`💒 ${x.name} got married`, U.pf(x, `Your ${x.sex === 'girl' ? 'sister' : 'brother'} married ${x.spouse.name}. ${U.pick([`You gave a toast and only cried once.`, `{They} looked happier than you've ever seen {them}.`, `${x.spouse.name} hugged you and said "I've heard SO much about you." You wonder what.`])} (${x.spouse.name} is your ${sx === 'f' ? 'sister' : 'brother'}-in-law now.)`), 'good'); }
            if (x.spouse && a <= 44 && (x.kids || []).length < 4 && U.chance(0.007)) { const cs = U.pick(['f', 'm']); x.kids = x.kids || []; const c = { id: U.uid(), sex: cs, name: nameFor(cs), born: s.month, dna: KN.childOf(x.dna, KN.outsider(x.dna)) }; x.kids.push(c); G.adjust(s, 'happiness', 5); G.note(`👶 You're an ${minor ? 'aunt or uncle' : (['Female', 'Trans MTF'].includes((s.identity || {}).gender) ? 'aunt' : ['Male', 'Trans FTM'].includes((s.identity || {}).gender) ? 'uncle' : 'auntie/uncle')}!`, `${x.name} had a baby ${cs === 'f' ? 'girl' : 'boy'}: ${c.name}. ${U.pick(['They put the baby in your arms and you forgot how to breathe.', 'Your sibling looks exhausted and completely in love.', 'You bought the loudest toy in the store. Payback for every time they woke you up.'])}`, 'good'); }
        }
        // Divorced parents sometimes remarry: step-family.
        if (!f.together && f.divorceMonth !== undefined && !k.step && s.month - f.divorceMonth > 18 && U.chance(0.012)) {
            const p = U.pick(f.parents.filter(x => x.alive)); if (p) {
                const sx = U.proKey(p) === 'she' ? 'm' : U.proKey(p) === 'he' ? 'f' : U.pick(['f', 'm']), sp = { name: nameFor(sx), sex: sx, role: sx === 'f' ? 'Stepmom' : 'Stepdad' };
                sp.dna = KN.outsider(null); sp.born = s.month - U.randInt(32, 55) * 12; sp.alive = true;
                const n = Number(U.weighted([[0, 35], [1, 35], [2, 25], [3, 5]])), kids = Array.from({ length: n }, () => { const cs = U.pick(['f', 'm']); return { id: U.uid(), sex: cs, name: nameFor(cs), born: s.month - U.randInt(Math.max(0, age(s) - 6), age(s) + 6) * 12, dna: KN.childOf(sp.dna, KN.outsider(sp.dna)), alive: true }; });
                k.step = { parent: p.id, spouse: sp, kids };
                G.adjust(s, 'happiness', minor ? U.pick([-6, -2, 3]) : 1);
                G.note(`💍 ${p.role} remarried`, U.pf(p, `${p.role} married ${sp.name}. You have a ${sp.role.toLowerCase()} now${n ? `, and ${n} step-sibling${n > 1 ? 's' : ''}: ${kids.map(c => c.name).join(', ')}` : ''}. ${minor ? U.pick(['You wore uncomfortable shoes and smiled for photos.', 'You are not sure how you feel about it. Probably several things at once.', `${sp.name} tried really hard. Maybe too hard. It was kind of sweet.`]) : 'You gave a toast. It went better than expected.'}`), 'info');
            }
        }
        // Everyone else in the family ages too: in-laws, people who married in, cousins, nieces and nephews.
        const others = [
            ...(k.inlaws ? k.inlaws.parents.map(p => [p, `${p.sex === 'f' ? 'Mother' : 'Father'}-in-law`, 1.1]) : []), ...(k.inlaws ? k.inlaws.sibs.map(x => [x, `${x.sex === 'f' ? 'Sister' : 'Brother'}-in-law`, 1]) : []),
            ...k.aunts.filter(a => a.spouse && typeof a.spouse === 'object').map(a => [a.spouse, `${a.role} ${a.name}'s ${a.spouse.sex === 'f' ? 'wife' : 'husband'}`, 1]),
            ...k.aunts.flatMap(a => a.kids.map(c => [c, 'Cousin', 1])), ...(k.step ? [[k.step.spouse, k.step.spouse.role, 1], ...k.step.kids.map(c => [c, 'Step-sibling', 1])] : [])
        ];
        for (const [x, role, m] of others) {
            if (x.alive === false || x.born == null) continue;
            const a = yrs(s, x.born); if (a < 1) continue;
            if (U.chance(KL.deathChance(a) * m)) { x.alive = false; x.diedAge = a; G.adjust(s, 'happiness', -2); G.note(`🕯️ ${role} ${x.name} died`, U.pf(x, `{They} {were} ${a}. ${U.pick(['The family gathered and told stories about {them} all night.', 'You went to the service and signed the guest book.', 'Somebody played {their} favorite song at the end. Everyone lost it.'])}`), 'bad'); }
        }
        // Run-ins with the family (more often while you're young).
        if (U.chance(minor ? 0.16 : 0.06)) KN.event(s);
    };

    // ---- Moments with the wider family ---------------------------------------------------------------------------
    const aliveGps = (s) => (s.kin ? s.kin.gps : []).filter(g => g.alive);
    const cousins = (s) => (s.kin ? s.kin.aunts : []).flatMap(au => au.kids.map(c => ({ ...c, au }))).filter(c => yrs(s, c.born) >= 0);
    const aliveAunts = (s) => (s.kin ? s.kin.aunts : []).filter(a => a.alive);
    // [when(s, minor), weight, run(s) -> [title, text, tone] ]
    KN.EVENTS = [
        // Grandparents
        [(s, m) => aliveGps(s).length, 3, (s) => { const g = U.pick(aliveGps(s)); G.adjust(s, 'happiness', 4); return [`🍪 At ${g.role} ${g.name}'s`, U.pf(g, U.pick([`{They} let you eat cookies for breakfast and told you not to tell anyone.`, `{They} taught you a card game that is definitely cheating. You won anyway.`, `You looked through old photo albums. {They} {were} so young once. {They} had YOUR face.`, `{They} fell asleep in the armchair with the TV on. You covered {them} with a blanket.`, `{They} showed you how to make {their} famous dumplings. Yours were ugly and delicious.`, `{They} slipped you a $20 "for emergencies." It was for candy.`, `You helped {them} with the garden. {They} named every single plant like a pet.`, `{They} told you about the first time {they} met your grandparent. Neither of you said anything for a minute after.`, `{They} still can't work the phone. You fixed it. You are a genius, apparently.`, `{They} knitted you something. It is enormous. You will wear it forever.`])), 'good']; }],
        [(s, m) => aliveGps(s).some(g => yrs(s, g.born) >= 70) && !m, 2, (s) => { const g = U.pick(aliveGps(s).filter(x => yrs(s, x.born) >= 70)); G.adjust(s, 'familyHappiness', 3); return [`📞 ${g.role} called`, U.pf(g, U.pick([`{They} just wanted to hear your voice. You talked for an hour. {They} asked about everything.`, `{They} needed help with the TV remote. Over the phone. It took forty minutes and it was the best part of your week.`, `{They} {are} getting forgetful. {They} called you by your parent's name twice. You didn't correct {them}.`])), 'info']; }],
        [(s, m) => aliveGps(s).some(g => [80, 90, 100].includes(yrs(s, g.born))), 3, (s) => { const g = aliveGps(s).find(x => [80, 90, 100].includes(yrs(s, x.born))); G.adjust(s, 'happiness', 5); return [`🎂 ${g.role} ${g.name} turned ${yrs(s, g.born)}`, U.pf(g, `The whole family packed into one room. {They} blew out the candles in one go and looked very pleased with {themself}.`), 'good']; }],
        [(s, m) => aliveGps(s).some(g => g.monarch), 4, (s) => { const g = aliveGps(s).find(x => x.monarch); G.adjust(s, 'happiness', 4); return [`👑 Tea with the ${g.sex === 'f' ? 'Queen' : 'King'}`, U.pf(g, U.pick([`Your grandparent the monarch let you sit on the throne "just for a second." The guards pretended not to see.`, `{They} showed you the crown jewels after closing. "One day, maybe." You weren't sure if {they} {were} joking.`, `At the state dinner {they} winked at you across a table of forty ambassadors.`, `{They} told you the secret to a good royal wave: "Wrist, not elbow. Never elbow."`])), 'good']; }],
        [(s, m) => aliveGps(s).length && m, 2, (s) => { const g = U.pick(aliveGps(s)); G.adjust(s, 'happiness', 6); s.cash += 0; return [`🎣 A day with ${g.role}`, U.pf(g, U.pick([`{They} took you fishing. You caught nothing and talked about everything.`, `{They} taught you to whistle with two fingers. Your parents are furious.`, `{They} took you to the old neighborhood and showed you where {they} grew up.`, `You built a birdhouse together. It is crooked. It is perfect.`])), 'good']; }],
        // Aunts, uncles, cousins
        [(s, m) => aliveAunts(s).length, 3, (s) => { const au = U.pick(aliveAunts(s)); G.adjust(s, 'happiness', 3); return [`🎩 ${au.role} ${au.name}`, U.pf(au, U.pick([`{They} did the coin-behind-the-ear trick. You are too old for it. You laughed anyway.`, `{They} told you a story about your parent as a kid that your parent DID NOT want told.`, `{They} gave you advice nobody asked for and it turned out to be right.`, `{They} brought the loud board game and accused everyone of cheating. Classic.`, `{They} {are} the cool one. {They} let you try {their} sunglasses and told you to stay weird.`, `{They} asked about your crush at the dinner table. In front of everyone.`])), 'good']; }],
        [(s, m) => cousins(s).length && m, 3, (s) => { const c = U.pick(cousins(s)); G.adjust(s, 'happiness', 5); G.adjust(s, 'socialLife', 3); return [`🏕️ With cousin ${c.name}`, U.pf(c, U.pick([`A sleepover at {their} house. You stayed up until 3 a.m. making a "movie" on {their} phone.`, `{They} taught you every swear word {they} knew. Your vocabulary has grown.`, `You two built a fort in the backyard and refused to come in for dinner.`, `{They} got the bigger slice of cake. You will remember this.`, `{They} gave you {their} old bike. It's slightly too big. You love it.`, `You and {them} snuck out to the gas station for slushies. Nobody noticed. Probably.`])), 'good']; }],
        [(s, m) => cousins(s).length, 2, (s) => { const c = U.pick(cousins(s)); G.adjust(s, 'happiness', -2); return [`😤 Cousin drama`, U.pf(c, U.pick([`${c.name} told the whole family your secret. You are not speaking to {them}. (For a week.)`, `Your parent compared you to ${c.name} again. "{They} {are} on the honor roll, you know."`, `${c.name} broke your favorite thing and said it was already broken.`])), 'bad']; }],
        [(s, m) => cousins(s).some(c => yrs(s, c.born) >= 17) && !m, 1, (s) => { const c = U.pick(cousins(s).filter(x => yrs(s, x.born) >= 17)); G.adjust(s, 'socialLife', 3); return [`🍻 Catching up with ${c.name}`, U.pf(c, U.pick([`You and your cousin grabbed drinks. {They} {are} going through it. You listened.`, `${c.name} asked for career advice. You gave it like you knew what you were talking about.`, `You laughed about the fort, the slushies, everything. Some people you never have to explain yourself to.`])), 'good']; }],
        // The whole family
        [(s, m) => (s.kin.aunts.length || aliveGps(s).length) && (s.month % 12 === 6 || s.month % 12 === 7), 4, (s) => { G.adjust(s, 'happiness', 5); G.adjust(s, 'familyHappiness', 4); return ['🧺 Family reunion', U.pick(['Forty relatives, one park, three coolers of potato salad. Somebody brought name tags. Nobody used them.', 'The three-legged race got competitive. Your uncle pulled a hamstring.', 'Someone made matching T-shirts with an old family photo on them. You will wear it to bed for years.', 'Your great-aunt told you that you look exactly like your grandparent did at your age. She cried a little.']), 'good']; }],
        [(s, m) => (s.kin.aunts.length || aliveGps(s).length) && s.month % 12 === 11, 5, (s) => { G.adjust(s, 'happiness', 5); return ['🎄 The big family holiday', U.pick(['The kids\' table was the best table. Obviously.', 'Grandma\'s house smelled like cinnamon and someone was arguing about politics in the kitchen. Perfect.', 'The cousins put on a play. You were the narrator. It ran forty minutes over.', 'Secret Santa: you got socks. You gave socks. The circle of life.']), 'good']; }],
        [(s, m) => s.kin.step && s.kin.step.kids.length, 2, (s) => { const c = U.pick(s.kin.step.kids); return [`🏠 With your step-sibling ${c.name}`, U.pf(c, U.pick([`Weird at first. Then you found out {they} love{s} the same show. Less weird.`, `{They} borrowed your stuff without asking. You took it back. War.`, `{They} covered for you with the parents. Maybe {they} {are} okay.`])), 'info']; }],
        [(s, m) => (s.siblings || []).some(x => (x.kids || []).length), 2, (s) => { const x = U.pick((s.siblings || []).filter(y => (y.kids || []).length)), c = U.pick(x.kids); G.adjust(s, 'happiness', 4); return [`🧸 ${c.name} (your ${c.sex === 'f' ? 'niece' : 'nephew'})`, U.pf(c, U.pick([`{They} {are} obsessed with you. You are the fun one. You intend to keep it that way.`, `You babysat. {They} drew on the wall. You understand your parents better now.`, `{They} said your name for the first time. Your sibling is jealous.`])), 'good']; }]
    ];
    KN.event = (s) => {
        const minor = s.stage && s.stage !== 'adult';
        const ok = KN.EVENTS.filter(([w]) => { try { return w(s, minor); } catch { return false; } });
        if (!ok.length) return false;
        const pick = U.weighted(ok.map((e, i) => [i, e[1]]));
        const [t, x, tone] = ok[pick][2](s);
        G.note(t, x, tone);
        return true;
    };

    // Runs every month, as a kid or an adult.
    const ftick = BG.family.tick;
    BG.family.tick = (s, ...rest) => { const r = ftick(s, ...rest); try { if (s.stage && s.stage !== 'adult') KN.tick(s); } catch (e) { console.error('kin', e); } return r; };
    const ptick = BG.persona.tick;
    BG.persona.tick = (s, ...rest) => { const r = ptick(s, ...rest); try { KN.tick(s); } catch (e) { console.error('kin', e); } return r; };

    // ---- The family tree card -------------------------------------------------------------------------------------
    const who = (s, x, a, extra) => `<span class="kin-person ${x.alive === false ? 'gone' : ''}" title="${esc([x.trait, KN.looks(x.dna)].filter(Boolean).join(' · '))}">${KN.face(s, x, a)}<span>${esc(x.name)}<small>${x.alive === false ? ` † ${x.diedAge ?? ''}` : ` ${Math.max(0, a)}`}${extra ? ` · ${extra}` : ''}${x.trait && x.alive !== false ? ` · ${esc(x.trait.toLowerCase())}` : ''}</small></span></span>`;
    KN.treeCard = (s) => {
        const k = KN.ensure(s); if (!k) return '';
        const f = s.family, R = f.royal;
        const sides = f.parents.map(p => {
            const gps = k.gps.filter(g => g.side === p.id), aunts = k.aunts.filter(a => a.side === p.id);
            const gtitle = (g) => g.monarch && g.alive ? (R && BG.highlife ? BG.highlife.RULER[R.kind][g.sex] : 'Monarch') : g.lateMonarch || g.wasMonarch ? 'the late monarch' : '';
            return `<div class="kin-side"><b>${esc(p.role)}'s side</b> <small class="muted">(${esc(p.name)}${p.alive ? '' : ', †'})</small>
                <div class="kin-row">${gps.map(g => who(s, g, g.alive ? yrs(s, g.born) : g.diedAge, [g.role, gtitle(g)].filter(Boolean).join(', '))).join('')}</div>
                ${aunts.length ? `<div class="kin-row">${aunts.map(a => who(s, a, a.alive ? yrs(s, a.born) : a.diedAge, `${a.role.toLowerCase()}${a.spouse ? ` + ${esc(a.spouse.name)}` : ''}`)).join('')}</div>` : ''}
                ${aunts.some(a => a.kids.length) ? `<div class="kin-row small">Cousins: ${aunts.flatMap(a => a.kids).filter(c => yrs(s, c.born) >= 0).map(c => who(s, c, c.alive === false ? c.diedAge : yrs(s, c.born))).join('')}</div>` : ''}</div>`;
        }).join('');
        const sibs = (s.siblings || []).filter(x => KL.sibAge(s, x) >= 0);
        const sibRow = sibs.length ? `<div class="kin-side"><b>Siblings</b><div class="kin-row">${sibs.map(x => who(s, { ...x, sex: x.sex === 'girl' ? 'f' : 'm', alive: !x.dead }, KL.sibAge(s, x), [x.spouse ? `+ ${esc(x.spouse.name)} (in-law)` : '', (x.kids || []).length ? `kids: ${x.kids.map(c => esc(c.name)).join(', ')}` : ''].filter(Boolean).join(' · '))).join('')}</div></div>` : '';
        const step = k.step ? `<div class="kin-side"><b>Step-family</b> <small class="muted">${esc(k.step.spouse.role)} ${esc(k.step.spouse.name)}</small>${k.step.kids.length ? `<div class="kin-row">${k.step.kids.map(c => who(s, c, c.alive === false ? c.diedAge : yrs(s, c.born), 'step-' + (c.sex === 'f' ? 'sister' : 'brother'))).join('')}</div>` : ''}</div>` : '';
        const inl = k.inlaws ? `<div class="kin-side"><b>${esc(k.inlaws.of)}'s family</b> <small class="muted">(in-laws)</small><div class="kin-row">${k.inlaws.parents.map(p => who(s, p, p.alive === false ? p.diedAge : yrs(s, p.born), `${p.sex === 'f' ? 'mother' : 'father'}-in-law`)).join('')}${k.inlaws.sibs.map(x => who(s, x, x.alive === false ? x.diedAge : yrs(s, x.born), `${x.sex === 'f' ? 'sister' : 'brother'}-in-law${x.spouse ? ` + ${esc(x.spouse)}` : ''}`)).join('')}</div></div>` : '';
        return V.helpers.card('🌳 Family tree', `${sides}${sibRow}${step}${inl}<small class="muted">Everyone related by blood shares your genes: look for the family eyes and hair.</small>`);
    };
    // Kids: Family tab. Adults: Life tab.
    const fam = V.family;
    V.family = (s) => fam(s) + (s.family ? KN.treeCard(s) : '');
    const life = V.life;
    V.life = (s) => life(s) + (s.family && (!s.stage || s.stage === 'adult') ? KN.treeCard(s) : '');
})(window.BG = window.BG || {});
