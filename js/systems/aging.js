/* Aging & health: everyone has genes (some people are prone to things no matter how well they
   live), a health score from how they live, symptoms that can show up with age, healthcare
   tiers, and for billionaires, a private genetics lab. Endless mode: no growing old. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const AG = BG.aging = {};
    const UB = BG.upbringing;
    const age = (s) => U.age(s.month, s);
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };

    // ---- Genes ---------------------------------------------------------------------------------
    AG.makeGenes = (a, b) => {
        const risk = {};
        for (const k of Object.keys(D.SYMPTOMS)) {
            const inherited = a && b ? Math.sqrt((a.risk[k] || 1) * (b.risk[k] || 1)) : 1;
            risk[k] = Math.round(U.clamp(inherited * Math.exp(U.gauss() * (a ? 0.35 : 0.6)), 0.15, 4) * 100) / 100;
        }
        const lon = a && b ? (a.longevity + b.longevity) / 2 + U.gauss() * 0.15 : U.gauss() * 0.35;
        return { risk, longevity: Math.round(U.clamp(lon, -1, 1.5) * 100) / 100, severity: Math.round(U.clamp(1 + U.gauss() * 0.3, 0.5, 1.8) * 100) / 100 };
    };
    AG.genes = (s) => (s.genes = s.genes || AG.makeGenes());
    // What a checkup can tell you (needs better healthcare to see more).
    AG.knownRisks = (s) => {
        const tier = s.healthcare || 'basic', n = { basic: 1, premium: 2, concierge: 4, elite: 9, longevity: 9 }[tier];
        return Object.entries(AG.genes(s).risk).sort((a, b) => b[1] - a[1]).slice(0, n).filter(([, v]) => v >= 1.3);
    };

    // ---- Health score (0-100) ------------------------------------------------------------------
    AG.healthParts = (s) => {
        const parts = [['Baseline', 60]];
        const gym = { basic: 6, studio: 9, luxury: 12 }[s.gym]; if (gym) parts.push(['🏋️ Gym', gym]);
        if (BG.groups.has(s, 'run')) parts.push(['🏃 Run club', 8]);
        if (BG.groups.has(s, 'pickleball')) parts.push(['🏓 Pickleball', 5]);
        if (UB.has(s, 'athlete')) parts.push(['🏅 Lifelong athlete', 8]);
        if ((s.stress || 0) > 40) parts.push(['😮‍💨 Stress', -Math.round((s.stress - 40) / 3)]);
        if (s.lifestyle === 'lavish') parts.push(['🍷 Rich food & late nights', -3]);
        if (s.health === 'Sick') parts.push(['🤒 Sick right now', -10]);
        const sy = (s.symptoms || []).length; if (sy) parts.push([`🩹 ${sy} condition${sy > 1 ? 's' : ''}`, -sy * 4]);
        const hc = { premium: 3, concierge: 6, elite: 9, longevity: 12 }[s.healthcare]; if (hc) parts.push([`${D.HEALTHCARE[s.healthcare].icon} ${D.HEALTHCARE[s.healthcare].name}`, hc]);
        if (s.happiness >= 80) parts.push(['😊 Happy', 3]);
        return parts;
    };
    AG.health = (s) => Math.round(U.clamp(AG.healthParts(s).reduce((a, p) => a + p[1], 0), 0, 100));
    AG.label = (h) => h >= 85 ? 'Excellent' : h >= 70 ? 'Good' : h >= 50 ? 'Fair' : h >= 30 ? 'Poor' : 'Failing';

    // ---- Symptoms --------------------------------------------------------------------------------
    AG.symptom = (s, id) => (s.symptoms || []).find(x => x.id === id);
    AG.effect = (s, field) => (s.symptoms || []).reduce((a, x) => a + (D.SYMPTOMS[x.id][field] || 0) * x.sev, 0);
    function onset(s) {
        const a = age(s), h = AG.health(s), g = AG.genes(s), hc = D.HEALTHCARE[s.healthcare || 'basic'];
        for (const [id, S] of Object.entries(D.SYMPTOMS)) {
            if (a < S.onset || AG.symptom(s, id)) continue;
            if (s.endless && S.onset >= 50) continue; // endless: you never really grow old
            const years = s.endless ? 0 : (a - S.onset) / 10;
            const p = S.base * (1 + years) * g.risk[id] * Math.max(0.35, 1.5 - h / 100) * hc.risk;
            if (U.chance(p)) {
                const sev = Math.round(g.severity * hc.severity * U.rand(0.6, 1.3) * 100) / 100;
                s.symptoms.push({ id, sev, since: s.month });
                G.note(`${S.icon} Diagnosed: ${S.name}`, `${S.desc} ${g.risk[id] >= 1.8 ? 'It runs in your family: there wasn\'t much you could have done.' : h >= 75 ? 'Even healthy people get this sometimes.' : 'Your doctor gently mentioned lifestyle.'} ${hc.severity < 1 ? 'Your healthcare team caught it early.' : ''}`, 'bad');
            }
        }
    }
    function treat(s) {
        const tier = s.healthcare || 'basic';
        const manage = { basic: 0.02, premium: 0.05, concierge: 0.08, elite: 0.12, longevity: 0.18 }[tier];
        const cure = { basic: 0, premium: 0.003, concierge: 0.008, elite: 0.02, longevity: 0.04 }[tier];
        for (const x of [...s.symptoms]) {
            if (U.chance(cure)) { s.symptoms = s.symptoms.filter(y => y !== x); G.note(`✨ ${D.SYMPTOMS[x.id].name}: resolved`, 'A new treatment worked. Your doctors are thrilled; so are you. (+8 happiness)', 'good'); G.adjust(s, 'happiness', 8); continue; }
            if (x.sev > 0.35 && U.chance(manage)) x.sev = Math.round(x.sev * 0.85 * 100) / 100;
        }
    }

    // ---- Monthly ---------------------------------------------------------------------------------
    AG.tick = (s) => {
        s.symptoms = s.symptoms || [];
        onset(s); treat(s);
        const happy = AG.effect(s, 'happy'), social = AG.effect(s, 'social');
        if (happy) G.adjust(s, 'happiness', Math.round(happy));
        if (social) G.adjust(s, 'socialLife', Math.round(social));
        // Old age itself, softened by good health. Endless lives never get here.
        const a = age(s);
        if (!s.endless && a >= 70) {
            const d = Math.max(0, (a >= 80 ? 3 : 1.5) - AG.health(s) / 60);
            if (d) G.adjust(s, 'happiness', -Math.round(d));
            if (a >= 72 && U.chance(0.02)) G.note('👴 Slowing down', U.pick(['Stairs have opinions now.', 'You fell asleep during a movie you picked.', 'A grandkid had to show you a new phone feature. Twice.']), 'info');
        }
    };
    // Budget: healthcare plan, condition costs, lost work.
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        const add = (key, label, amount) => { amount = Math.round(amount); if (!amount) return; b.lines.push({ key, label, amount }); b.toCash += amount; b.net += amount; };
        const hc = D.HEALTHCARE[s.healthcare || 'basic'];
        add('healthcare', `${hc.icon} ${hc.name}`, -hc.cost);
        add('medical', '💊 Treatment for your conditions', -AG.effect(s, 'cost') * hc.severity);
        const work = AG.effect(s, 'work');
        if (work && s.income > 0) add('sickdays', '🩹 Fewer hours (health)', -s.income * Math.min(0.4, work));
        if (s.geneLab) add('genelab', '🧬 Genetics lab upkeep', -400000);
        return b;
    };
    const stress = BG.legacy.stressSources;
    BG.legacy.stressSources = (s) => { const out = stress(s); const st = Math.round(AG.effect(s, 'stress')); if (st) out.push(['🩹 Health conditions', st]); return out; };

    // Death from old age, now shaped by genes, health, conditions and healthcare.
    BG.dynasty.deathChance = (s) => {
        const a = age(s);
        if (s.endless || a < 60) return 0;
        const g = AG.genes(s), hc = D.HEALTHCARE[s.healthcare || 'basic'];
        let p = 0.0009 * Math.pow(1.095, a - 65 - g.longevity * 6);
        p *= Math.max(0.35, 1.6 - AG.health(s) / 100) * hc.death;
        for (const x of s.symptoms || []) if (D.SYMPTOMS[x.id].death) p *= 1 + (D.SYMPTOMS[x.id].death - 1) * x.sev;
        return Math.min(0.5, p);
    };

    // ---- Healthcare & the gene lab --------------------------------------------------------------------
    AG.setHealthcare = (s, id) => {
        const hc = D.HEALTHCARE[id];
        if (!hc) return false;
        if (hc.minNW && R.netWorth(s) < hc.minNW) return fail('Not available to you', `${hc.name} takes ${U.short(hc.minNW)}+ net worth.`);
        s.healthcare = id;
        G.note(`${hc.icon} ${hc.name}`, `${hc.desc}${hc.cost ? ` ${U.money(hc.cost)}/mo.` : ''}`, 'info');
        return true;
    };
    AG.buyLab = (s) => {
        if (s.geneLab) return false;
        if (R.netWorth(s) < D.GENE_LAB.minNW) return fail('Billionaires only', `A private genetics lab takes ${U.short(D.GENE_LAB.minNW)} net worth.`);
        if (s.cash < D.GENE_LAB.cost) return fail('Not enough cash', `Acquiring a genetics company costs ${U.money(D.GENE_LAB.cost)} in cash.`);
        s.cash -= D.GENE_LAB.cost; s.geneLab = { name: `${s.player.last} Genomics`, edits: [] };
        G.unlock(s, 'gene-lab');
        G.note('🧬 You bought a genetics company', `${s.geneLab.name} is yours: scientists, sequencers, and a waiting list you skip. You can now edit your own genes and, with your partner\'s agreement, your future children\'s.`, 'good');
        return true;
    };
    const SELF = { longevity: (g) => { g.longevity = Math.min(1.5, g.longevity + 0.5); }, heart: (g) => { g.risk.heart = 0.3; }, mind: (g) => { g.risk.memory = 0.3; }, joints: (g) => { g.risk.arthritis = 0.3; g.risk.back = 0.3; } };
    AG.editSelf = (s, id) => {
        if (!s.geneLab || !SELF[id]) return false;
        if (s.geneLab.edits.includes(id)) return fail('Already done', 'That edit is already in your cells.');
        if (s.cash < D.GENE_LAB.editCost) return fail('Not enough cash', `Each therapy costs ${U.money(D.GENE_LAB.editCost)}.`);
        s.cash -= D.GENE_LAB.editCost; SELF[id](AG.genes(s)); s.geneLab.edits.push(id);
        if (U.chance(0.08)) { G.adjust(s, 'happiness', -10); s.health = 'Sick'; G.note(`🧬 ${D.GENE_EDITS[id].name}: rough recovery`, 'The therapy worked, but your body fought it for a month. (-10 happiness)', 'bad'); }
        else G.note(`🧬 ${D.GENE_EDITS[id].name}`, `${D.GENE_EDITS[id].desc} The lab says it took.`, 'good');
        return true;
    };
    // Plan edits for your next biological baby (your eggs or sperm, or the embryo if your partner agrees).
    AG.planEmbryo = (s, id) => {
        if (!s.geneLab || !D.EMBRYO_EDITS[id]) return false;
        s.embryoPlan = s.embryoPlan || [];
        if (s.embryoPlan.includes(id)) { s.embryoPlan = s.embryoPlan.filter(x => x !== id); return true; }
        const p = s.partner;
        if (p && ['dating', 'engaged', 'married'].includes(p.status) && !s.partnerOkGenes) {
            if (!U.chance(U.clamp(p.score / 100 + 0.1 - (id === 'healthy' ? -0.3 : 0), 0.05, 0.95))) {
                BG.game.adjustPartner && BG.game.adjustPartner(s, -5);
                return fail(`${p.name} said no`, `"I'm not designing our kid like a car." Screening for disease might be an easier conversation. (-5 partner)`);
            }
            s.partnerOkGenes = true;
            G.note(`💬 ${p.name} agreed`, 'After a long talk, you\'re on the same page about the embryo plan.', 'good');
        }
        s.embryoPlan.push(id);
        return true;
    };
    function applyEmbryo(s, c) {
        const plan = s.embryoPlan || [];
        if (!plan.length || !c) return;
        const cost = plan.length * D.GENE_LAB.embryoCost;
        s.cash -= cost;
        c.genes = c.genes || AG.makeGenes(AG.genes(s), AG.makeGenes());
        if (plan.includes('healthy')) for (const k of Object.keys(c.genes.risk)) c.genes.risk[k] = Math.min(c.genes.risk[k], 0.6);
        if (plan.includes('longlife')) c.genes.longevity = Math.min(1.5, c.genes.longevity + 0.6);
        if (c.skills && plan.includes('athletic')) c.skills.athletic = Math.min(100, c.skills.athletic + 15);
        if (c.skills && plan.includes('bright')) c.skills.smarts = Math.min(100, c.skills.smarts + 15);
        c.designed = plan.slice();
        G.note('🧬 Edited at the lab', `${c.name}'s genome was shaped by ${s.geneLab.name}: ${plan.map(x => D.EMBRYO_EDITS[x].name.toLowerCase()).join(', ')}. (${U.money(cost)})`, 'info');
        s.embryoPlan = []; s.partnerOkGenes = false;
    }
    // Every kid inherits genes; biological babies can be edited.
    const make = BG.kids.make;
    BG.kids.make = (s, o) => { const c = make(s, o); c.genes = AG.makeGenes(o.adopted ? null : AG.genes(s), o.adopted ? null : AG.makeGenes()); return c; };
    const baby = BG.life.haveBaby;
    BG.life.haveBaby = (s, name, sex) => { const n = s.children.length; const ok = baby(s, name, sex); if (ok && s.children.length > n) applyEmbryo(s, s.children.at(-1)); return ok; };
    BG.aging.applyEmbryo = applyEmbryo;
    const nw = R.netWorth;
    R.netWorth = (s) => nw(s) + (s.geneLab ? D.GENE_LAB.cost * 0.6 : 0);

    BG.state.fixups.push((s) => { if (!s.genes) s.genes = AG.makeGenes(); if (!s.symptoms) s.symptoms = []; if (!s.healthcare) s.healthcare = 'basic'; });
})(window.BG = window.BG || {});
