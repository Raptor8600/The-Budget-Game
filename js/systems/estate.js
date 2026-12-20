/* Estate planning: passing money to your heirs the way rich families actually do.
   Without a plan, an estate above the exemption pays 40% estate tax, and probate court takes ~3%.
   - Anyone can give each child the annual gift-tax exclusion ($19k a year, $38k if married) tax-free.
   - A lawyer unlocks the bigger tools (better lawyers know more of them):
       Capable:       📜 Revocable living trust: skips probate.
       Experienced:   💍 Portability election: married couples get two exemptions; 🏦 dynasty trust:
                      move money out of your estate now (uses your lifetime exemption) and it grows tax-free.
       Professional:  📈 GRAT: your companies' future growth passes outside the estate (~30% of their value).
       Elite:         👪 Family limited partnership: valuation discounts on family companies (30%, 35% with an accountant).
       Legendary:     🛡️ ILIT: a life-insurance trust sized to pay the estate tax, paid out tax-free.
   Also fixes a double count: companies pass to your heir as companies, so they no longer also count
   toward the cash split. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, DY = BG.dynasty, AD = BG.advisors, LG = BG.legacy;
    const EP = BG.estatePlan = {};
    const $ = U.money, esc = U.esc;
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const married = (s) => !!(s.partner && s.partner.status === 'married');
    const lawyer = (s) => AD ? AD.level(s, 'lawyer') : -1;
    const acct = (s) => AD ? AD.level(s, 'accountant') : -1;
    EP.ANNUAL = 19000;
    EP.TOOLS = {
        trust: { icon: '📜', name: 'Revocable living trust', lvl: 0, fee: 5000, desc: 'Your assets pass through a trust instead of probate court, which takes about 3% of the estate and months of delay.' },
        portability: { icon: '💍', name: 'Portability election', lvl: 1, fee: 3000, married: true, desc: 'Your spouse\'s unused exemption carries over: the tax-free amount doubles.' },
        grat: { icon: '📈', name: 'GRAT (annuity trust)', lvl: 2, fee: 25000, biz: true, desc: 'Your companies\' future growth passes to your kids outside the estate: about 30% of their value escapes estate tax.' },
        flp: { icon: '👪', name: 'Family limited partnership', lvl: 3, fee: 50000, biz: true, desc: 'Holding the family companies in a partnership lets appraisers apply "lack of control" discounts: 30% off their taxable value (35% with an accountant).' },
        ilit: { icon: '🛡️', name: 'Life-insurance trust (ILIT)', lvl: 4, fee: 10000, desc: 'A policy owned by a trust, sized to cover the estate tax bill. Paid to your heirs tax-free. Costs a monthly premium.' }
    };
    EP.plan = (s) => (s.estatePlan = s.estatePlan || {});
    EP.biz = (s) => (LG ? LG.holdingsValue(s) : 0) + (s.venture && s.venture.stage >= 5 ? R.ventureEquity(s) : 0);
    // A startup that isn't established yet: an adult heir can take it over (so it passes in kind); a minor
    // heir's executor sells it at its valuation (so it's part of the cash).
    // Passive-income businesses, billionaire toys and the gene lab pass to the heir as themselves too.
    EP.assetsInKind = (s) => R.bizValue(s) + (BG.luxury ? BG.luxury.value(s) : 0) + (s.geneLab ? D.GENE_LAB.cost * 0.6 : 0);
    EP.startupInKind = (s) => s.venture && s.venture.stage < 5 && s._heirAdult ? R.ventureEquity(s) : 0;
    EP.heirs = (s) => s.children.filter(c => !c.relinquished);

    // ---- Your will -------------------------------------------------------------------------------------
    // equal: split evenly · heir: whoever carries on the family gets it all · one: a named kid gets it all
    // custom: your own percentages. Companies and other assets always pass to the heir as themselves.
    EP.will = (s) => s.will || { mode: 'equal' };
    EP.fraction = (s, kidId) => {
        const kids = EP.heirs(s), w = EP.will(s);
        if (!kids.length) return 0;
        if (w.mode === 'heir') return s._heirId ? (kidId === s._heirId ? 1 : 0) : 1;
        if (w.mode === 'one') return kids.some(k => k.id === w.kid) ? (kidId === w.kid ? 1 : 0) : 1 / kids.length;
        if (w.mode === 'custom') { const tot = kids.reduce((a, k) => a + ((w.pct || {})[k.id] || 0), 0); return tot > 0 ? ((w.pct || {})[kidId] || 0) / tot : 1 / kids.length; }
        return 1 / kids.length;
    };
    EP.willText = (s) => {
        const kids = EP.heirs(s), w = EP.will(s);
        if (w.mode === 'heir') return 'Everything goes to whichever kid carries on the family.';
        if (w.mode === 'one') { const k = kids.find(x => x.id === w.kid); return k ? `Everything goes to ${esc(k.name)}.` : 'Split evenly.'; }
        if (w.mode === 'custom') return kids.map(k => `${esc(k.name)} ${Math.round(EP.fraction(s, k.id) * 100)}%`).join(' · ');
        return `Split evenly${kids.length > 1 ? `: ${Math.round(100 / kids.length)}% each` : ''}.`;
    };
    EP.setWill = (s, w) => {
        const kids = EP.heirs(s), before = s.will ? kids.filter(k => EP.fraction(s, k.id) === 0).map(k => k.id) : [];
        s.will = w;
        // Kids cut out of the will (when it isn't "whoever carries on") tend to find out.
        if (w.mode !== 'heir') for (const k of kids) if (EP.fraction(s, k.id) === 0 && !before.includes(k.id) && k.age >= 13) { k.happiness = U.clamp((k.happiness ?? 70) - 10, 0, 100); if (k.closeness !== undefined) k.closeness = U.clamp(k.closeness - 10, 0, 100); }
        G.note('📜 Will updated', EP.willText(s), 'info');
        return true;
    };

    // ---- The math ------------------------------------------------------------------------------------
    const raw = DY.estate;
    EP.calc = (s, plan) => {
        const base = raw(s), P = plan || EP.plan(s), gross = base.gross, pledge = base.pledge;
        const biz = Math.min(EP.biz(s), gross);
        const gratOut = P.grat ? Math.round(biz * 0.3) : 0;
        const flpDisc = P.flp ? Math.round((biz - gratOut) * (acct(s) >= 0 ? 0.35 : 0.3)) : 0;
        const exemption = Math.max(0, D.ESTATE_EXEMPTION * (P.portability && married(s) ? 2 : 1) - (s.giftsUsed || 0));
        const probate = P.trust ? 0 : Math.round(gross * 0.03);
        const taxable = Math.max(0, gross - pledge - gratOut - flpDisc - exemption);
        const tax = Math.round(taxable * 0.4);
        const net = Math.max(0, gross - pledge - tax - probate);
        const insurance = P.ilit ? (P.coverage || 0) : 0, trust = Math.round(s.dynastyTrust || 0);
        const heirs = base.heirs, inKind = Math.min(gross, biz + EP.startupInKind(s) + EP.assetsInKind(s));
        const cash = Math.max(0, net - inKind);
        const pool = cash + insurance + trust, frac = s._heirId ? EP.fraction(s, s._heirId) : 1 / Math.max(1, heirs.length);
        const share = heirs.length ? Math.round(pool * frac) : 0;
        return { ...base, gross, pledge, biz, gratOut, flpDisc, exemption, probate, taxable, tax, net, insurance, trust, inKind, cash, heirs, share, pool };
    };
    DY.estate = (s) => EP.calc(s);
    EP.noPlan = (s) => EP.calc(s, {});
    EP.toHeirs = (e) => e.net + e.insurance + e.trust;

    // ---- Tools ---------------------------------------------------------------------------------------
    EP.block = (s, id) => {
        const T = EP.TOOLS[id], P = EP.plan(s);
        if (P[id]) return 'Already set up.';
        if (lawyer(s) < T.lvl) return `Needs ${T.lvl === 0 ? 'a' : 'an'} ${D.STAFF_LEVELS[T.lvl].toLowerCase()} lawyer or better${lawyer(s) < 0 ? ' (hire one in Society: needs $1M+ net worth)' : ''}.`;
        if (T.married && !married(s)) return 'Only for married couples.';
        if (T.biz && EP.biz(s) <= 0) return 'Only helps if you own an established company or holdings.';
        if (s.cash < T.fee) return `Costs ${$(T.fee)} in legal fees.`;
        return '';
    };
    EP.setup = (s, id) => {
        const T = EP.TOOLS[id], b = T && EP.block(s, id);
        if (!T) return false;
        if (b) return fail('Not yet', b);
        s.cash -= T.fee;
        const P = EP.plan(s); P[id] = s.month;
        if (id === 'ilit') { P.coverage = Math.max(1e6, Math.round(EP.calc(s).tax / 1e5) * 1e5); }
        G.note(`${T.icon} ${T.name}`, `Your lawyer set it up (${$(T.fee)}). ${T.desc}${id === 'ilit' ? ` Coverage: ${$(P.coverage)}, premium ${$(EP.premium(s))}/mo.` : ''}`, 'good');
        if (Object.keys(EP.TOOLS).every(k => P[k] || (EP.TOOLS[k].married && !married(s)) || (EP.TOOLS[k].biz && EP.biz(s) <= 0))) G.unlock(s, 'estate-planned');
        return true;
    };
    EP.cancel = (s, id) => { const P = EP.plan(s); if (!P[id]) return false; delete P[id]; if (id === 'ilit') delete P.coverage; G.note('Plan changed', `You dropped the ${EP.TOOLS[id].name.toLowerCase()}.`, 'info'); return true; };
    EP.premium = (s) => { const P = EP.plan(s); return P.ilit ? Math.round((P.coverage || 0) * 0.012 / 12) : 0; };

    // Annual exclusion gifts: tax-free, once a year, to every child.
    EP.giftAmount = (s) => EP.ANNUAL * (married(s) ? 2 : 1);
    EP.canGift = (s) => EP.heirs(s).length && s.giftYear !== Math.floor(s.month / 12);
    EP.gift = (s) => {
        const kids = EP.heirs(s), amt = EP.giftAmount(s), total = kids.length * amt;
        if (!kids.length) return fail('No kids', 'Annual gifts go to your children.');
        if (!EP.canGift(s)) return fail('Already given this year', 'The annual exclusion resets every year.');
        if (s.cash < total) return fail('Not enough cash', `${kids.length} × ${$(amt)} = ${$(total)}.`);
        s.cash -= total; s.giftYear = Math.floor(s.month / 12);
        for (const c of kids) c.giftFund = (c.giftFund || 0) + amt;
        G.note('🎁 Annual gifts', `You gave each of your ${kids.length} kid${kids.length > 1 ? 's' : ''} ${$(amt)}${married(s) ? ' (you and your spouse each gave the max)' : ''}. Tax-free, and it's out of your estate. It waits for them in their own accounts.`, 'good');
        return true;
    };
    // Dynasty trust: big gifts that use your lifetime exemption and grow outside the estate.
    EP.fundTrust = (s, amt) => {
        amt = Math.round(amt);
        if (lawyer(s) < 1) return fail('Needs a lawyer', `A dynasty trust needs an ${D.STAFF_LEVELS[1].toLowerCase()} lawyer or better.`);
        if (!(amt > 0) || s.cash < amt) return fail('Not enough cash', `You have ${$(s.cash)}.`);
        const left = Math.max(0, D.ESTATE_EXEMPTION * (EP.plan(s).portability && married(s) ? 2 : 1) - (s.giftsUsed || 0));
        if (amt > left) return fail('Over your exemption', `You have ${$(left)} of lifetime exemption left. Gifts above it would be taxed at 40% now.`);
        s.cash -= amt; s.giftsUsed = (s.giftsUsed || 0) + amt; s.dynastyTrust = (s.dynastyTrust || 0) + amt;
        G.note('🏦 Dynasty trust', `${$(amt)} moved into the family dynasty trust. It grows outside your estate, so the growth is never taxed when you die.`, 'good');
        return true;
    };

    // ---- Monthly -------------------------------------------------------------------------------------
    const tick = DY.tick;
    DY.tick = (s, ...a) => {
        const r = tick(s, ...a);
        if (s.dynastyTrust > 0) s.dynastyTrust = Math.round(s.dynastyTrust * 1.005);
        for (const c of s.children) if (c.giftFund > 0) c.giftFund = Math.round(c.giftFund * 1.004);
        return r;
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s), p = EP.premium(s);
        if (p && (!s.stage || s.stage === 'adult')) { b.lines.push({ key: 'ilit', label: '🛡️ Life-insurance trust premium', amount: -p }); b.toCash -= p; b.net -= p; }
        return b;
    };
    // The heir also gets their own gift account.
    const cont = DY.continueAs;
    DY.continueAs = (kidId, died) => {
        const old = BG.state.current, c = old.children.find(k => k.id === kidId), fund = c ? Math.round(c.giftFund || 0) : 0;
        let e = null, nop = null;
        old._heirAdult = !!(died && c && c.age >= 18); old._heirId = kidId;
        const e2 = died ? EP.calc(old) : null; // recompute with the heir known
        const startup = died && old.venture && old.venture.stage < 5 ? { ...old.venture, termSheet: null, offer: null } : null;
        const r = cont(kidId, died);
        delete old._heirAdult;
        const n = BG.state.current;
        if (r && n !== old && died && e2 && e2.heirs.length > 1) {
            const sib = e2.heirs.filter(k => k.id !== kidId).map(k => `${k.name} ${$(Math.round(e2.pool * EP.fraction(old, k.id)))}`).join(', ');
            G.note('📜 The will was read', `${EP.willText(old).replace(/([^.])$/, '$1.')} You got ${$(e2.share)} in cash${e2.inKind ? ', plus the family companies and assets' : ''}. Your siblings: ${sib}.`, 'info');
        }
        delete old._heirId;
        if (r && n !== old && died) {
            const assets = { businesses: JSON.parse(JSON.stringify(old.businesses || [])), trophies: JSON.parse(JSON.stringify(old.trophies || [])), geneLab: !!old.geneLab };
            const what = EP.assetList(assets);
            if (what) {
                if (n.stage === 'adult') { EP.giveAssets(n, assets); G.note('🗝️ What you inherited', `${what} are yours now.${assets.trophies.length ? ' Toys come with their upkeep: sell any you can\'t afford.' : ''}`, 'good'); }
                else { n.pendingAssets = assets; G.note('🗝️ Held in trust', `${what} are held in trust and run by a trustee until you turn 18.`, 'info'); }
            }
        }
        if (r && n !== old && startup) {
            const val = Math.max(0, Math.round(startup.valuation * startup.ownership));
            if (n.stage === 'adult') { n.inheritedVenture = startup; G.prompt(n, 'inherit-startup', {}, 'inherit-startup'); }
            else G.note(`🏷️ ${startup.name} was sold`, `You were too young to run ${startup.name}, so the estate's executor sold ${old.player.first}'s ${U.pct(startup.ownership, 0)} stake for its fair value, ${$(val)}. That money is part of your inheritance, held in trust.`, 'info');
        }
        if (r && n !== old) {
            if (fund) { if (n.stage === 'adult') n.cash += fund; else n.trustFund = (n.trustFund || 0) + fund; }
            if (died && e2) { e = e2; old._heirAdult = !!(c && c.age >= 18); nop = EP.noPlan(old); delete old._heirAdult; delete old._heirId;
                const saved = EP.toHeirs(e) - EP.toHeirs(nop);
                const bits = [e.probate ? null : 'no probate', e.gratOut ? `GRAT moved ${U.short(e.gratOut)} out` : null, e.flpDisc ? `FLP discount ${U.short(e.flpDisc)}` : null, e.insurance ? `insurance paid ${U.short(e.insurance)} tax-free` : null, e.trust ? `dynasty trust ${U.short(e.trust)}` : null, fund ? `your own gift account ${U.short(fund)}` : null].filter(Boolean);
                if (saved > 0 || fund) G.note('⚖️ The estate plan worked', `${bits.join(', ')}. Compared to no plan, the family kept ${$(Math.max(0, saved))} more.`, 'good');
            }
        }
        return r;
    };
    EP.assetList = (a) => {
        const bits = [];
        for (const b of a.businesses || []) bits.push(`${(D.BUSINESSES[b.id] || {}).icon || '🏪'} ${(D.BUSINESSES[b.id] || {}).name || b.id}`);
        for (const x of a.trophies || []) bits.push(`${(D.TROPHIES[x.id] || {}).icon || '💎'} ${(D.TROPHIES[x.id] || {}).name || x.id}`);
        if (a.geneLab) bits.push('🧬 the genetics lab');
        return bits.length ? bits.join(', ') : '';
    };
    EP.giveAssets = (s, a) => {
        s.businesses = [...(s.businesses || []), ...(a.businesses || [])];
        s.trophies = s.trophies || [];
        for (const x of a.trophies || []) if (!s.trophies.some(y => y.id === x.id)) s.trophies.push({ ...x, inherited: true });
        if (a.geneLab) s.geneLab = true;
    };
    const adultHook = DY.adultHook;
    DY.adultHook = (s, ...rest) => {
        const r = adultHook(s, ...rest);
        if (s.pendingAssets && s.stage === 'adult') { const what = EP.assetList(s.pendingAssets); EP.giveAssets(s, s.pendingAssets); s.pendingAssets = null; if (what) G.note('🗝️ Out of trust', `At 18, ${what} came out of trust. They're yours to run (or sell).`, 'good'); }
        return r;
    };
    EP.takeStartup = (s) => {
        const v = s.inheritedVenture;
        if (!v) return false;
        if (s.venture) return fail('Already running a company', `You're running ${s.venture.name}. Sell one or the other.`);
        if (BG.rules.hasJob(s)) s.prevCareer = { income: s.income, job: s.job };
        s.previousIncome = s.income || s.previousIncome;
        s.income = 0; s.unemployedMonths = 0; s.jobOffers = [];
        if (s.creative) s.creative.fulltime = false;
        s.job = { title: 'Founder & CEO', mode: 'remote', happinessMod: 2 };
        s.venture = v; s.inheritedVenture = null;
        G.note(`🚀 You took over ${v.name}`, `It's yours now: ${U.pct(v.ownership, 0)} of the company, ${D.VENTURE_STAGES[v.stage].name} stage, ${v.team || 1} on the team. You left your job to run it.`, 'good');
        return true;
    };
    EP.sellStartup = (s) => {
        const v = s.inheritedVenture;
        if (!v) return false;
        const val = Math.max(0, Math.round(v.valuation * v.ownership));
        s.cash += val; s.inheritedVenture = null;
        G.note(`🏷️ Sold ${v.name}`, `You sold the ${U.pct(v.ownership, 0)} stake you inherited for its fair value: ${$(val)}. No capital-gains tax: inherited assets get a "stepped-up" cost basis, so only growth after you inherited them would be taxed.`, 'good');
        return true;
    };
    BG.promptTypes['inherit-startup'] = {
        show: (s) => { const v = s.inheritedVenture; return v ? {
            eyebrow: 'Your inheritance', title: `🚀 ${esc(v.name)} is yours now`,
            body: `<p>Your parent's startup wasn't established yet, so there's no CEO to run it for you. It's at the <b>${D.VENTURE_STAGES[v.stage].name}</b> stage, worth ${$(v.valuation)} (your stake: ${U.pct(v.ownership, 0)}, ${$(Math.round(v.valuation * v.ownership))}).</p><p class="muted">Take it over and it becomes your full-time job. Or sell the stake for its fair value: inherited, so no capital-gains tax.</p>`,
            buttons: [{ label: '💰 Sell it', value: 'sell' }, { label: '🚀 Take it over', value: 'take', kind: 'primary' }]
        } : null; },
        resolve: (s, p, v) => v === 'take' ? EP.takeStartup(s) : EP.sellStartup(s),
        expire: () => { }
    };
    const plabel = BG.promptLabel;
    BG.promptLabel = (s, p) => p.type === 'inherit-startup' ? `🚀 Decide what to do with ${s.inheritedVenture ? s.inheritedVenture.name : 'the startup'}` : plabel(s, p);
    const tick2 = DY.tick;
    DY.tick = (s, ...a) => { const r = tick2(s, ...a); if (s.inheritedVenture && !s.prompts.some(p => p.type === 'inherit-startup')) G.prompt(s, 'inherit-startup', {}, 'inherit-startup'); return r; };
    D.ACHIEVEMENTS.push({ id: 'estate-planned', icon: '⚖️', title: 'Death and Taxes', desc: 'Set up every estate-planning tool that applies to you.' });

    // ---- UI ------------------------------------------------------------------------------------------
    EP.card = (s) => {
        if ((s.stage && s.stage !== 'adult') || !EP.heirs(s).length) return '';
        const H = BG.views.helpers, w = EP.will(s), kids = EP.heirs(s);
        const willBox = `<h4 class="sub">📜 Your will</h4><p class="small">${EP.willText(s)}</p><div class="row wrap">${[['equal', '⚖️ Split evenly'], ['heir', '👑 All to my heir'], ['one', '🎯 All to one kid'], ['custom', '✏️ Set percentages']].map(([m, l]) => H.btn('will-set', l, { arg: m, small: true, kind: w.mode === m ? 'primary' : 'ghost', disabled: kids.length < 2 && m !== 'equal' && m !== 'heir' })).join('')}</div><small class="muted">Cash, insurance and trust money follow your will. Companies, businesses and toys always go to the kid who carries on the family. "All to my heir" means whoever you continue as gets everything.</small>`;
        if (R.netWorth(s) < 1e6 && lawyer(s) < 0 && !s.giftYear && !s.dynastyTrust) return H.card('📜 Your will', willBox.replace('<h4 class="sub">📜 Your will</h4>', ''));
        const _h = BG.views.helpers, P = EP.plan(s), e = EP.calc(s), nop = EP.noPlan(s);
        const row = (l, v, cls) => `<tr class="${cls || ''}"><td>${l}</td><td>${v}</td></tr>`;
        const table = `<table class="sale-q"><tbody>
            ${row('Your estate today', $(e.gross))}
            ${e.pledge ? row('− Pledged to charity', $(e.pledge)) : ''}
            ${row('Tax-free exemption', $(e.exemption) + (P.portability && married(s) ? ' (doubled)' : '') + (s.giftsUsed ? ` (after ${U.short(s.giftsUsed)} of lifetime gifts)` : ''))}
            ${e.gratOut ? row('📈 Passed outside by the GRAT', $(e.gratOut)) : ''}${e.flpDisc ? row('👪 FLP valuation discount', $(e.flpDisc)) : ''}
            ${row('− Estate tax (40% of the rest)', $(e.tax))}${row('− Probate', e.probate ? $(e.probate) : 'none (living trust)')}
            ${e.insurance ? row('+ 🛡️ Insurance, tax-free', $(e.insurance)) : ''}${e.trust ? row('+ 🏦 Dynasty trust', $(e.trust)) : ''}
            ${row('<b>Your heirs would get</b>', `<b>${$(EP.toHeirs(e))}</b>`, 'sale-profit')}
            ${row('Without any plan', `${$(EP.toHeirs(nop))}${EP.toHeirs(e) > EP.toHeirs(nop) ? ` <small class="pos">(plan saves ${U.short(EP.toHeirs(e) - EP.toHeirs(nop))})</small>` : ''}`)}
        </tbody></table><small class="muted">${e.inKind ? `Companies pass to your heir as companies (${U.short(e.inKind)}); the cash is divided by your will, below.` : 'The money is divided by your will, below.'}</small>`;
        const tools = Object.entries(EP.TOOLS).map(([id, T]) => {
            const b = EP.block(s, id);
            return `<div class="shop-item ${P[id] ? 'owned' : ''}"><div class="shop-icon">${T.icon}</div><div class="shop-info"><strong>${T.name}</strong><small>${T.desc}</small>${!P[id] && b ? `<small class="muted">${b}</small>` : ''}</div>
                <div class="col">${P[id] ? H.btn('estate-cancel', 'Drop', { arg: id, small: true, kind: 'ghost' }) : H.btn('estate-tool', `Set up (${U.short(T.fee)})`, { arg: id, small: true, kind: 'primary', disabled: !!b })}</div></div>`;
        }).join('');
        const gifts = `<div class="row wrap">${H.btn('estate-gift', `🎁 Give each kid ${$(EP.giftAmount(s))} this year (tax-free)`, { kind: 'ghost', disabled: !EP.canGift(s), title: EP.canGift(s) ? '' : 'Already given this year' })}${H.btn('estate-trust', '🏦 Fund a dynasty trust', { kind: 'ghost', disabled: lawyer(s) < 1, title: lawyer(s) < 1 ? 'Needs an experienced lawyer' : '' })}</div>`;
        return H.card('⚖️ Estate plan', `${table}${willBox}<h4 class="sub">Gifts while you're alive</h4>${gifts}<h4 class="sub">Your lawyer's toolkit <small>(${lawyer(s) >= 0 ? `${D.STAFF_LEVELS[lawyer(s)]} lawyer` : 'no lawyer yet'})</small></h4><div class="shop">${tools}</div>`);
    };
    const life = BG.views.life;
    BG.views.life = (s) => life(s) + EP.card(s);
})(window.BG = window.BG || {});
