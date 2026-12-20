/* Illness, for you and your family, at any age.
   - Everyday bugs: colds, the flu, strep throat, stomach bugs, ear infections (little kids), pneumonia.
     Much more common in winter (December-February), less in summer. Kids catch more; a sick person at
     home makes it more likely. You can go back to the doctor as many times as you need: antibiotics
     fix strep and ear infections, early antivirals help the flu, and for a cold the doctor mostly says
     "rest and fluids". Untreated pneumonia can turn dangerous.
   - Serious illness: leukemia (mostly kids, usually curable), cancer (risk climbs with age; some types are
     very curable, some aren't), type 1 diabetes (lifelong, managed), asthma (kids, often outgrown).
     Type 2 diabetes and heart trouble for adults already live in aging.js; family members can get them here.
   - Odds depend on your genes (passed down from your parents unless you were adopted) and your health:
     for adults the health score in aging.js; for kids, being active, happy and not growing up in hardship.
   - Better healthcare (adults) or more money (kids' families) means better odds and lower bills.
   - Dev tools: "No ailments" keeps YOU from ever getting sick. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, F = BG.family, KL = BG.kidlife, R = BG.rules, AG = BG.aging, V = BG.views;
    const IL = BG.illness = {};
    const age = (s) => U.age(s.month, s);
    const moy = (s) => ((s.month - 1) % 12) + 1;
    const adult = (s) => !s.stage || s.stage === 'adult';

    // ---- Everyday illnesses ----------------------------------------------------------------------------------
    // base: monthly chance (adult, average health, mid-season). doc: chance a visit fixes it. len: months.
    IL.ACUTE = {
        cold: { icon: '🤧', name: 'a cold', base: 0.035, kid: 3, doc: 0.15, len: [1, 2], happy: -2, winter: true, docNo: 'The doctor said it\'s a virus: rest, fluids, and time. Antibiotics won\'t help.' },
        flu: { icon: '🤒', name: 'the flu', base: 0.01, kid: 2, doc: 0.55, len: [1, 2], happy: -6, winter: true, docYes: 'Antivirals, caught early. The fever broke two days later.', docNo: 'Too late for antivirals to do much. Rest, fluids, and riding it out.' },
        strep: { icon: '😖', name: 'strep throat', base: 0.005, kid: 3, doc: 0.9, len: [2, 3], happy: -4, winter: true, docYes: 'A quick swab, a positive test, and antibiotics. You felt human again in two days.', docNo: 'The rapid test came back negative. They\'re sending it to the lab.' },
        stomach: { icon: '🤢', name: 'a stomach bug', base: 0.008, kid: 1.6, doc: 0.1, len: [1, 1], happy: -4, docNo: 'The doctor said it has to run its course. Crackers and ginger ale.' },
        ear: { icon: '👂', name: 'an ear infection', base: 0.002, kid: 12, maxAge: 9, doc: 0.85, len: [1, 3], happy: -4, winter: true, docYes: 'One look in your ear, a bottle of pink medicine, and it was gone in a few days.', docNo: 'Fluid behind the eardrum. Come back if it\'s not better in a week.' },
        pneumonia: { icon: '🫁', name: 'pneumonia', base: 0.0006, kid: 1.3, doc: 0.75, len: [2, 4], happy: -8, winter: true, danger: true, docYes: 'A chest X-ray, antibiotics, and two weeks of rest. Your lungs cleared up.', docNo: 'They changed your antibiotics. Come back if your breathing gets worse.' }
    };
    IL.season = (s, A) => { if (!A.winter) return 1; const m = moy(s); return [12, 1, 2].includes(m) ? 2.5 : [11, 3].includes(m) ? 1.6 : [4, 10].includes(m) ? 0.9 : 0.3; };
    IL.COPAY = { basic: 150, premium: 40, concierge: 0, elite: 0, longevity: 0 };

    // ---- Serious illness -------------------------------------------------------------------------------------
    // risk(a): monthly chance at average genes and health. cure: chance treatment works (before healthcare).
    IL.SERIOUS = {
        leukemia: { icon: '🎗️', name: 'Leukemia', gene: 'leukemia', life: 0.3, risk: (a) => a <= 15 ? (a >= 2 && a <= 6 ? 0.00006 : 0.00003) : 0.000008 * (1 + Math.max(0, a - 40) / 15), cure: (a) => a < 18 ? 0.9 : 0.6, treat: 24, cost: 900,
            dx: 'Weeks of bruises and being tired all the time, then a blood test. The doctors were calm and kind, and they said the words "very treatable."' },
        cancer: { icon: '🎗️', name: 'Cancer', gene: 'cancer', life: 0.6, risk: (a) => a < 20 ? 0.000004 : 0.000022 * Math.exp((a - 35) / 11), types: [['skin cancer', 30, 0.97, 4], ['breast cancer', 22, 0.9, 12], ['prostate cancer', 18, 0.96, 8], ['colon cancer', 14, 0.68, 12], ['lung cancer', 10, 0.28, 14], ['pancreatic cancer', 6, 0.12, 10]], cost: 1100,
            dx: 'A routine checkup turned into a scan, then a biopsy.' },
        t1d: { icon: '💉', name: 'Type 1 diabetes', gene: 't1d', life: 0, chronic: true, risk: (a) => a >= 3 && a <= 20 ? 0.000025 : a > 20 && a < 40 ? 0.000006 : 0, cost: 250,
            dx: 'Always thirsty, always tired, losing weight for no reason. Your pancreas stopped making insulin. It\'s lifelong, but with insulin and checking your blood sugar, you can do anything anyone else can.' },
        asthma: { icon: '🌬️', name: 'Asthma', gene: 'asthma', life: 0, chronic: true, outgrow: true, risk: (a) => a >= 2 && a <= 12 ? 0.0008 : a < 40 ? 0.00008 : 0, cost: 40,
            dx: 'Wheezing that wouldn\'t stop and a scary night out of breath. Now you have an inhaler that goes everywhere with you.' },
        diabetes2: { icon: '🩸', name: 'Type 2 diabetes', gene: 'diabetes', life: 0, chronic: true, family: true, risk: (a) => a < 35 ? 0 : 0.0001 * (1 + (a - 35) / 15), cost: 200, dx: 'High blood sugar on a routine test. Diet, exercise and medication from here on.' },
        heart: { icon: '❤️‍🩹', name: 'Heart disease', gene: 'heart', life: 0.35, chronic: true, family: true, risk: (a) => a < 45 ? 0 : 0.00008 * Math.exp((a - 45) / 14), cost: 300, dx: 'Chest pain on the stairs, then a stress test. Medication, a stent, and a cardiologist on speed dial.' }
    };

    // ---- Genes and health ------------------------------------------------------------------------------------
    const GENES = ['immune', 'leukemia', 'cancer', 't1d', 'asthma', 'diabetes', 'heart'];
    IL.makeGenes = (a, b) => Object.fromEntries(GENES.map(k => [k, Math.round(U.clamp((a && b ? Math.sqrt((a[k] || 1) * (b[k] || 1)) : 1) * Math.exp(U.gauss() * (a && b ? 0.3 : 0.5)), 0.2, 4) * 100) / 100]));
    IL.genesOf = (x) => (x.illGenes = x.illGenes || IL.makeGenes());
    IL.myGenes = (s) => {
        if (s.illGenes) return s.illGenes;
        const f = s.family, adopted = s.kid && s.kid.history && s.kid.history.adopted;
        const ps = f && !adopted && f.origin !== 'adopted' ? f.parents.filter(p => !p.isFormerSelf).slice(0, 2) : [];
        return (s.illGenes = ps.length === 2 ? IL.makeGenes(IL.genesOf(ps[0]), IL.genesOf(ps[1])) : IL.makeGenes());
    };
    // Siblings share their parents' genes (unless adopted).
    IL.sibGenes = (s, x) => {
        if (x.illGenes) return x.illGenes;
        const ps = s.family && !x.adopted ? s.family.parents.filter(p => !p.isFormerSelf).slice(0, 2) : [];
        return (x.illGenes = ps.length === 2 ? IL.makeGenes(IL.genesOf(ps[0]), IL.genesOf(ps[1])) : IL.makeGenes());
    };
    IL.kidHealth = (s) => {
        const k = s.kid || {}, f = s.family;
        const br = f ? { poverty: -8, working: -3, middle: 0, upper: 2, wealthy: 4, dynasty: 4 }[f.bracket] || 0 : -6;
        const chronic = (s.diseases || []).filter(d => d.phase !== 'cured').length * 6;
        return U.clamp(62 + ((k.skills && k.skills.athletic) || 10) / 4 + ((s.happiness ?? 60) - 50) / 6 + br - ((f && f.hardship) || 0) * 3 - chronic, 5, 100);
    };
    IL.health = (s) => adult(s) && AG && AG.health ? AG.health(s) : IL.kidHealth(s);
    IL.healthMult = (h) => Math.max(0.4, 1.6 - h / 100);

    // ---- You ------------------------------------------------------------------------------------------------
    IL.isOff = (s) => !!s.noAilments;
    IL.catch = (s, id, why) => {
        if (IL.isOff(s) || s.ill) return false;
        const A = IL.ACUTE[id];
        s.ill = { id, left: U.randInt(A.len[0], A.len[1]), since: s.month, visits: 0, visitMonth: 0 };
        s.health = 'Sick'; s.sickMonths = 0; s.illSick = true;
        G.adjust(s, 'happiness', A.happy);
        G.note(`${A.icon} You caught ${A.name}`, `${why || ''}${U.pick(id === 'cold' ? ['Sneezing, a stuffy nose and a box of tissues by the bed.', 'A scratchy throat turned into a full-blown cold overnight.'] : id === 'flu' ? ['Fever, chills and aching everywhere. You couldn\'t get out of bed.', 'It hit like a truck: 102 degrees and shaking.'] : id === 'strep' ? ['Swallowing feels like gargling glass.'] : id === 'stomach' ? ['You spent the night on the bathroom floor. Enough said.'] : id === 'ear' ? ['Your ear hurts so much you can\'t sleep.'] : ['A cough that won\'t quit and every breath hurts.'])}${adult(s) ? '' : ' You stayed home from school.'} The doctor can help with some of these (Home tab).`, 'bad');
        return true;
    };
    IL.diagnose = (s, holder, id, isMe) => {
        const S = IL.SERIOUS[id], a = isMe ? age(s) : holder._age;
        const d = { id, since: s.month, phase: S.chronic ? 'chronic' : 'treatment', left: S.treat || 0 };
        if (S.types) { const [name, , cure, months] = U.weighted(S.types.map(t => [t, t[1]])); d.name = name; d.cureBase = cure; d.left = months; }
        else d.name = S.name.toLowerCase();
        if (!S.chronic) {
            const cureBase = d.cureBase ?? S.cure(a);
            const hc = isMe && adult(s) ? D.HEALTHCARE[s.healthcare || 'basic'].death : 1;
            const rich = s.family && ['wealthy', 'dynasty'].includes(s.family.bracket) && (!isMe || !adult(s)) ? 0.75 : 1;
            d.works = U.chance(1 - (1 - cureBase) * hc * rich);
            if (!d.works) d.failAt = Math.max(2, Math.round(d.left * U.rand(0.4, 0.9)));
        }
        (holder.diseases = holder.diseases || []).push(d);
        return d;
    };
    IL.meTick = (s) => {
        if (IL.isOff(s)) { s.ill = null; s.diseases = []; s.symptoms = []; if (s.illSick || s.health === 'Sick') { s.health = 'Healthy'; s.sickMonths = 0; } s.illSick = false; return; }
        const a = age(s), h = IL.health(s), g = IL.myGenes(s), k = s.kid;
        // Cured some other way (a doctor parent, a recovery elsewhere).
        if (s.ill && s.illSick && s.health === 'Healthy') IL.clearIll(s);
        // An illness running its course.
        if (s.ill) {
            const A = IL.ACUTE[s.ill.id]; s.ill.left--; s.health = 'Sick'; s.sickMonths = 0;
            if (k) k.studied = Math.max(0, (k.studied || 0) - 1); else G.adjust(s, 'stress', 2);
            G.adjust(s, 'happiness', Math.round(A.happy / 2));
            if (A.danger && s.ill.visits === 0 && s.month - s.ill.since >= 1 && U.chance((a < 5 || a >= 70 ? 0.05 : 0.01) * IL.healthMult(h))) {
                s.dead = true; s.deathMonth = s.month; s.deathCause = 'pneumonia'; G.note('🕯️ Pneumonia', `${s.player.first} never saw a doctor, and the pneumonia got worse instead of better.`, 'bad'); return;
            }
            if (s.ill.left <= 0) { G.note('😌 Feeling better', `You got over ${A.name}.`, 'good'); IL.clearIll(s); }
        } else {
            // Catching something. Sick people at home make it more likely.
            const house = (s.monthly && s.monthly.houseSick) ? 1.5 : 1;
            for (const [id, A] of Object.entries(IL.ACUTE)) {
                if (A.maxAge && a > A.maxAge) continue;
                const kidM = a < 18 ? A.kid : 1, old = a >= 70 ? 1.6 : 1;
                if (U.chance(A.base * kidM * old * IL.season(s, A) * g.immune * IL.healthMult(h) * house)) { IL.catch(s, id, house > 1 ? 'Somebody at home had it first. ' : ''); break; }
            }
        }
        IL.seriousTick(s, s, a, h, g, true);
    };
    IL.clearIll = (s) => { s.ill = null; if (s.illSick && !(s.diseases || []).some(d => d.phase === 'treatment' || d.phase === 'terminal')) { s.health = 'Healthy'; s.sickMonths = 0; } s.illSick = false; };
    // Serious illness for anyone (you or a family member). Returns 'died' if it killed them.
    IL.seriousTick = (s, x, a, h, g, isMe) => {
        x.diseases = x.diseases || [];
        const who = isMe ? 'You' : x.name, whose = isMe ? 'your' : `${x.name}'s`;
        for (const [id, S] of Object.entries(IL.SERIOUS)) {
            if (isMe && S.family) continue; // you get these through aging.js
            if (x.diseases.some(d => d.id === id && d.phase !== 'cured')) continue;
            const life = S.life ? IL.healthMult(h) * S.life + (1 - S.life) : 1;
            if (U.chance(S.risk(a) * (g[S.gene] || 1) * life)) {
                if (!isMe) x._age = a;
                const d = IL.diagnose(s, x, id, isMe);
                if (isMe) { G.adjust(s, 'happiness', S.chronic ? -10 : -20); G.adjust(s, 'stress', S.chronic ? 5 : 15); if (!S.chronic) { s.health = 'Sick'; s.illSick = true; } }
                else { G.adjust(s, 'happiness', S.chronic ? -3 : -10); if (s.monthly) s.monthly.houseWorry = true; }
                G.note(`${S.icon} ${isMe ? 'Diagnosed' : `${x.role || x.name} diagnosed`}: ${d.name}`, isMe ? `${S.dx}${S.chronic ? '' : ` Treatment starts now: about ${d.left} months.`}${(g[S.gene] || 1) >= 1.8 ? ' It runs in your family.' : ''}` : U.pf ? U.pf(x, `${x.name} has ${d.name}. ${S.chronic ? '{They} will manage it for the rest of {their} life.' : `Treatment starts right away: about ${d.left} months. {They} said not to worry. You worried.`}`) : `${x.name} has ${d.name}.`, 'bad');
                break;
            }
        }
        for (const d of [...x.diseases]) {
            const S = IL.SERIOUS[d.id];
            if (d.phase === 'treatment') {
                d.left--; d.month = (d.month || 0) + 1;
                if (isMe) { G.adjust(s, 'happiness', -2); s.health = 'Sick'; s.sickMonths = 0; s.illSick = true; if (s.kid) s.kid.studied = Math.max(0, (s.kid.studied || 0) - 1); }
                if (!d.works && d.month >= d.failAt) {
                    d.phase = 'terminal'; d.left = U.randInt(4, 18);
                    G.note(`${S.icon} The treatment isn't working`, isMe ? `The doctors were honest with you: ${d.name} isn't responding. They talked about time, comfort, and the things that matter most.` : `${x.name}'s doctors said the treatment isn't working. The family is spending every day they can together.`, 'bad');
                    if (!isMe) G.adjust(s, 'happiness', -10);
                } else if (d.left <= 0 && d.works) {
                    d.phase = 'remission'; d.since = s.month;
                    if (isMe) { IL.clearIll(s); G.adjust(s, 'happiness', 20); }
                    else G.adjust(s, 'happiness', 10);
                    G.note(`🎉 ${isMe ? 'In remission!' : `${x.name} is in remission`}`, isMe ? `You rang the bell. Treatment worked: no sign of ${d.name}. Checkups every few months for the next five years.` : `${x.name} rang the bell at the end of treatment. No sign of ${d.name}. The whole family cried.`, 'good');
                }
            } else if (d.phase === 'terminal') {
                d.left--; if (isMe) { G.adjust(s, 'happiness', -3); s.health = 'Sick'; s.illSick = true; }
                if (d.left <= 0) return IL.dies(s, x, d, isMe);
            } else if (d.phase === 'remission') {
                if (U.chance(0.002)) { d.phase = 'treatment'; d.left = 12; d.month = 0; d.works = U.chance(0.55); d.failAt = 6; G.note(`${S.icon} It came back`, `${isMe ? 'Your' : `${x.name}'s`} ${d.name} came back. Another round of treatment starts now.`, 'bad'); }
                else if (s.month - d.since >= 60) { d.phase = 'cured'; G.note('🎗️ Five years clear', `${isMe ? 'You\'re' : `${x.name} is`} officially cancer-free: five years without a sign of ${d.name}.`, 'good'); }
            } else if (d.phase === 'chronic') {
                if (S.outgrow && a >= 12 && a <= 19 && U.chance(0.012)) { d.phase = 'cured'; G.note(`${S.icon} Outgrew it`, `${isMe ? 'You haven\'t' : `${x.name} hasn't`} needed an inhaler in a year. The doctor says ${isMe ? 'you' : 'they'} outgrew the asthma.`, 'good'); continue; }
                if (d.id === 'asthma' && [12, 1, 2].includes(moy(s)) && U.chance(0.08)) { if (isMe) G.adjust(s, 'happiness', -3); G.note('🌬️ Asthma flare', isMe ? 'Cold air set off your asthma: a night in urgent care with a nebulizer. You\'re okay.' : `${x.name} had a bad asthma night in urgent care. ${isMe ? '' : 'They\'re okay now.'}`, 'bad'); }
                if (d.id === 't1d' && U.chance(0.02)) { if (isMe) G.adjust(s, 'stress', 3); G.note('💉 Blood sugar crash', isMe ? 'Your blood sugar dropped during practice. Juice box, sit down, ten scary minutes. You\'re fine.' : `${x.name}'s blood sugar dropped and everyone scrambled for juice. ${x.name} is fine.`, 'info'); }
                if (S.life && U.chance(0.0015 * IL.healthMult(h) * (a >= 70 ? 3 : 1))) return IL.dies(s, x, d, isMe);
            }
        }
        x.diseases = x.diseases.filter(d => d.phase !== 'cured' || s.month - d.since < 120);
        return null;
    };
    IL.dies = (s, x, d, isMe) => {
        const S = IL.SERIOUS[d.id];
        if (isMe) { s.dead = true; s.deathMonth = s.month; s.deathCause = d.name; G.note(`🕯️ ${S.name}`, `${s.player.first} died of ${d.name}, surrounded by people who loved them.`, 'bad'); return 'died'; }
        x.diseases = x.diseases.filter(y => y !== d);
        if (x._kind === 'parent') { G.note(`🕯️ ${S.name}`, `${x.name} fought ${d.name} for as long as anyone could.`, 'bad'); KL.parentDies(s, x); return 'died'; }
        x.alive = false; x.diedAge = x._age; G.adjust(s, 'happiness', x._kind === 'child' ? -40 : -20);
        G.note(`🕯️ ${x.name} died`, `${x.name} died of ${d.name} at ${x._age}. ${x._kind === 'sibling' ? 'Your family will never be the same size again.' : x._kind === 'child' ? 'No parent should outlive their child.' : 'You held their hand at the end.'}`, 'bad');
        return 'died';
    };

    // ---- Your family -----------------------------------------------------------------------------------------
    IL.members = (s) => {
        const out = [], f = s.family;
        if (f) for (const p of f.parents) if (p.alive && !p.isFormerSelf && KL.parentAge) out.push([p, 'parent', KL.parentAge(s, p), IL.genesOf(p)]);
        for (const x of (KL.bornSibs ? KL.bornSibs(s) : [])) if (x.alive !== false) out.push([x, 'sibling', KL.sibAge(s, x), IL.sibGenes(s, x)]);
        if (adult(s)) for (const c of s.children || []) if (c.alive !== false && typeof c.age === 'number') out.push([c, 'child', c.age, IL.genesOf(c)]);
        return out;
    };
    IL.familyTick = (s) => {
        const famH = s.family ? 60 + ({ poverty: -10, working: -4, middle: 0, upper: 3, wealthy: 6, dynasty: 6 }[s.family.bracket] || 0) : 60;
        for (const [x, kind, a, g] of IL.members(s)) {
            if (a == null || a < 0) continue;
            x._kind = kind; x._age = a;
            // Everyday bugs: just a note now and then, and it can spread to you.
            if (!x.sickUntil || s.month > x.sickUntil) {
                const flu = U.chance(0.012 * IL.season(s, IL.ACUTE.flu) * (g.immune || 1));
                if (flu || U.chance(0.03 * IL.season(s, IL.ACUTE.cold) * (g.immune || 1))) {
                    x.sickUntil = s.month + 1; if (s.monthly) s.monthly.houseSick = true;
                    if (U.chance(0.25)) G.note(flu ? '🤒 Flu in the house' : '🤧 Sniffles', `${x.role ? `${x.role}` : x.name} ${flu ? 'has the flu and is quarantined in the bedroom.' : 'has a cold and is going through tissues like it\'s a sport.'}${kind === 'parent' && !adult(s) && U.chance(0.5) ? ' You brought soup. (It was from a can. It still counted.)' : ''}`, 'info');
                }
            }
            if (IL.seriousTick(s, x, a, famH, g, false) === 'died' && s.dead) return;
        }
    };

    // ---- Doctor visits -----------------------------------------------------------------------------------------
    IL.copay = (s) => adult(s) ? (IL.COPAY[s.healthcare || 'basic'] ?? 150) : 0;
    IL.visitsLeft = (s) => (s.ill ? 3 - (s.ill.visitMonth === s.month ? s.ill.visitsThis || 0 : 0) : 0);
    IL.doctor = (s) => {
        const ill = s.ill; if (!ill) { G.note('🩺 Doctor', 'You\'re not sick right now.', 'info'); return false; }
        if (IL.visitsLeft(s) <= 0) { G.note('🩺 Doctor', 'The office says to give it a few days before coming back. Try again next month.', 'info'); return false; }
        const A = IL.ACUTE[ill.id], cost = IL.copay(s);
        if (cost && s.cash < cost) { G.note('🩺 Can\'t afford the visit', `It\'s a ${U.money(cost)} copay.`, 'bad'); return false; }
        s.cash -= cost;
        if (ill.visitMonth !== s.month) { ill.visitMonth = s.month; ill.visitsThis = 0; }
        ill.visitsThis++; ill.visits++;
        // Flu medicine works best early; strep and ear infections are about getting the right test or antibiotic.
        let p = A.doc;
        if (ill.id === 'flu' && s.month > ill.since) p *= 0.4;
        if (['strep', 'pneumonia', 'ear'].includes(ill.id) && ill.visits > 1) p = Math.min(0.97, p + 0.1);
        if (ill.id === 'cold' || ill.id === 'stomach') p += 0.05 * (ill.visits - 1);
        const who = adult(s) ? '' : `${(s.family && s.family.parents.find(x => x.alive) || {}).role || 'An adult'} took you in. `;
        if (U.chance(p)) { G.note(`🩺 ${A.icon} Back on your feet`, `${who}${A.docYes || 'The doctor found the right fix and you bounced back fast.'}${cost ? ` (${U.money(cost)} copay)` : ''}`, 'good'); G.adjust(s, 'happiness', 3); IL.clearIll(s); return true; }
        if (U.chance(0.4) && ill.left > 1) ill.left--;
        G.note(`🩺 ${A.icon} Doctor visit`, `${who}${A.docNo || 'Not much to do but wait it out.'} You can try again if it doesn't get better.${cost ? ` (${U.money(cost)} copay)` : ''}`, 'info');
        return true;
    };
    if (BG.actions && BG.actions.add) {
        BG.actions.add('ill-doctor', () => IL.doctor(BG.state.current));
        BG.actions.add('dev-noill', () => { const s = BG.state.current; s.noAilments = !s.noAilments; if (s.noAilments) IL.meTick(s); G.note('🛠️ No ailments', s.noAilments ? 'You won\'t get sick, diagnosed or hurt by illness. (Your family still can.)' : 'Illness is back on.', 'info'); return true; });
    }
    if (G.makeSick) { const ms = G.makeSick; G.makeSick = (s, ...r) => (IL.isOff(s) ? undefined : ms(s, ...r)); }
    if (AG && AG.healthParts) {
        const hp = AG.healthParts;
        AG.healthParts = (s) => { const out = hp(s); for (const d of s.diseases || []) { const S = IL.SERIOUS[d.id]; const n = d.phase === 'treatment' || d.phase === 'terminal' ? -15 : d.phase === 'chronic' ? -4 : d.phase === 'remission' ? -2 : 0; if (n) out.push([`${S.icon} ${S.name}`, n]); } return out; };
    }
    // Adult bills: treatment and chronic care, cheaper with better healthcare.
    if (R && R.budget) {
        const budget = R.budget;
        R.budget = (s, ...r) => {
            const b = budget(s, ...r); if (!adult(s) || !b || !b.lines) return b;
            const tier = s.healthcare || 'basic', share = { basic: 1, premium: 0.45, concierge: 0.15, elite: 0, longevity: 0 }[tier] ?? 1;
            const cost = Math.round((s.diseases || []).reduce((a, d) => a + (['treatment', 'terminal'].includes(d.phase) || d.phase === 'chronic' ? IL.SERIOUS[d.id].cost : 0), 0) * share);
            if (cost) { b.lines.push({ key: 'illness', label: '🎗️ Treatment and medication', amount: -cost }); b.toCash -= cost; b.net -= cost; }
            return b;
        };
    }

    // ---- Wiring: once a month, every stage ------------------------------------------------------------------
    IL.tick = (s) => {
        if (!s.monthly || s.monthly.illDone || s.dead) return; s.monthly.illDone = true;
        try { IL.familyTick(s); if (!s.dead) IL.meTick(s); } catch (e) { console.error('illness', e); }
    };
    { const ft = F.tick; F.tick = (s, ...r) => { const out = ft(s, ...r); IL.tick(s); return out; }; }
    if (BG.childhood) { const ct = BG.childhood.tick; BG.childhood.tick = (s, ...r) => { const out = ct(s, ...r); IL.tick(s); return out; }; }
    if (BG.persona && BG.persona.tick) { const pt = BG.persona.tick; BG.persona.tick = (s, ...r) => { const out = pt(s, ...r); IL.tick(s); return out; }; }
    if (AG && AG.tick) { const at = AG.tick; AG.tick = (s, ...r) => { const out = at(s, ...r); if (IL.isOff(s)) { s.symptoms = []; if (s.health === 'Sick') s.health = 'Healthy'; } return out; }; }

    // ---- Home tab card --------------------------------------------------------------------------------------------
    IL.card = (s) => {
        if (!V || !V.helpers) return '';
        const { card, btn, esc } = V.helpers, rows = [];
        if (s.ill) { const A = IL.ACUTE[s.ill.id], c = IL.copay(s); rows.push(`<div class="shop-item"><div class="shop-icon">${A.icon}</div><div class="shop-info"><strong>You have ${esc(A.name)}</strong><small>${s.ill.left} more month${s.ill.left === 1 ? '' : 's'} if it runs its course · ${s.ill.visits} doctor visit${s.ill.visits === 1 ? '' : 's'} so far</small></div>${btn('ill-doctor', `🩺 See a doctor${c ? ` (${U.money(c)})` : ''}`, { small: true, disabled: IL.visitsLeft(s) <= 0 })}</div>`); }
        const phase = { treatment: 'in treatment', terminal: 'treatment isn\'t working', remission: 'in remission', chronic: 'managing it', cured: 'cured' };
        for (const d of s.diseases || []) if (d.phase !== 'cured') rows.push(`<div class="shop-item"><div class="shop-icon">${IL.SERIOUS[d.id].icon}</div><div class="shop-info"><strong>You: ${esc(d.name)}</strong><small>${phase[d.phase]}${d.phase === 'treatment' ? ` · about ${Math.max(1, d.left)} months to go` : ''}</small></div></div>`);
        for (const [x] of IL.members(s)) for (const d of x.diseases || []) if (d.phase !== 'cured') rows.push(`<div class="shop-item"><div class="shop-icon">${IL.SERIOUS[d.id].icon}</div><div class="shop-info"><strong>${esc(x.role ? `${x.role} (${x.name})` : x.name)}: ${esc(d.name)}</strong><small>${phase[d.phase]}</small></div></div>`);
        if (!rows.length) return '';
        return card('🩺 Health', `<div class="shop">${rows.join('')}</div>${s.ill ? '<p class="muted small">Antibiotics fix strep, ear infections and pneumonia. Flu medicine works best in the first month. For a cold, mostly time. You can go back up to 3 times a month.</p>' : ''}`);
    };
    if (V && V.home) { const home = V.home; V.home = (s, ...r) => IL.card(s) + home(s, ...r); }
    if (V && V.dev) { const dv = V.dev; V.dev = (s, ...r) => { const out = dv(s, ...r); if (!V.helpers || !BG.dynasty || !BG.dynasty.isDev || !BG.dynasty.isDev()) return out; const { card, btn } = V.helpers; return out + card('🩺 Health', `<div class="row wrap">${btn('dev-noill', `${s.noAilments ? '✅' : '⬜'} No ailments (you never get sick)`, { small: true, kind: s.noAilments ? 'good' : 'ghost' })}</div>`); }; }
})(window.BG = window.BG || {});
