/* Holidays through the year. Month 1 is January, month 12 is December (KL.monthOfYear).
   New Year's, spring egg hunts, Mother's and Father's Day, the last day of school, the Fourth of July,
   back-to-school shopping, Halloween, Thanksgiving and the December holidays.
   Kids get things: cash, a present (a bike, a guitar...) or an outfit they don't own yet, sized to what
   the family can afford (and to whether you're the favorite). Adults get gifts from parents and partners,
   and spend money on gifts for everyone else. The wardrobe's own seasonal moments still happen too. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, KL = BG.kidlife, F = BG.family, AV = BG.av;
    const HD = BG.holidays = {};
    const age = (s) => U.age(s.month, s);
    const moy = (s) => ((s.month - 1) % 12) + 1;
    const kid = (s) => s.stage === 'child';
    const list = (a) => a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
    const alive = (s) => (s.family ? s.family.parents.filter(p => p.alive && !p.isFormerSelf) : []);
    const momOf = (s) => alive(s).find(p => ['Mom', 'Mama'].includes(p.role));
    const dadOf = (s) => alive(s).find(p => ['Dad', 'Papa'].includes(p.role));
    // What a family spends on one kid's present, by bracket.
    HD.BUDGET = { poverty: 25, working: 60, middle: 150, upper: 350, wealthy: 1500, dynasty: 5000 };
    // How you're treated changes the pile: the favorite gets more, the "other" kid less.
    HD.treat = (s) => { const f = s.family; if (!f) return 1; if (f.coldToYou) return 0.5; return f.favorite === 'me' ? 1.3 : f.favorite && f.favorite !== 'none' ? 0.8 : 1; };
    HD.budget = (s) => { const f = s.family; if (!f) return 20; return (f.billionaire ? 20000 : HD.BUDGET[f.bracket] || 60) * HD.treat(s); };

    // ---- Gifts -----------------------------------------------------------------------------------------------
    const male = (s) => ['Male', 'Trans FTM'].includes(((s.identity || {}).gender) || '');
    HD.outfit = (s, o = {}) => {
        if (!AV || !AV.WEAR || !BG.closet) return null;
        const st = AV.stage(age(s), s.endless), max = o.max ?? 1e9;
        const ok = Object.entries(AV.WEAR).filter(([id, w]) => w.price && w.price <= max && !BG.closet.owns(s, id) && (!w.stages || w.stages.includes(st))
            && !(male(s) && /dress|skirt|gown|bikini/i.test(w.name)) && (!o.filter || o.filter(w)));
        const pref = o.prefer ? ok.filter(([, w]) => o.prefer(w)) : [];
        const pick = (pref.length ? pref : ok);
        return pick.length ? U.pick(pick)[0] : null;
    };
    HD.giveOutfit = (s, id) => { s.wardrobe = [...new Set([...(s.wardrobe || []), id])]; return AV.WEAR[id].name; };
    HD.kidItem = (s, max) => {
        const k = s.kid, list = Object.entries(KL.KID_SHOP || {}).filter(([id, x]) => !x.repeat && !x.car && x.cost <= max && age(s) >= x.min && !k.gear.includes(id));
        if (!list.length) return null;
        const [id, x] = U.pick(list);
        k.gear.push(id); G.adjust(s, 'happiness', x.happy || 0);
        if (x.skill && k.skills) k.skills[x.skill[0]] = U.clamp((k.skills[x.skill[0]] || 0) + x.skill[1], 0, 100);
        if (x.pop) k.popularity = U.clamp(k.popularity + x.pop, 0, 100);
        if (x.social) G.adjust(s, 'socialLife', x.social);
        return `${x.icon} ${x.name.toLowerCase()}`;
    };
    // One present for a kid: cash, a thing, or clothes. Returns a phrase.
    HD.kidGift = (s, budget, o = {}) => {
        const roll = U.rand(0, 1);
        if (roll < 0.35 || o.cash) { const amt = Math.max(5, Math.round(budget * U.rand(0.3, 0.8) / 5) * 5); s.cash += amt; return `${U.money(amt)} in a card`; }
        if (roll < 0.7) { const it = HD.kidItem(s, budget); if (it) return `a ${it}`; }
        const id = HD.outfit(s, { max: Math.max(30, budget), prefer: o.prefer, filter: o.filter });
        if (id) return `a new ${HD.giveOutfit(s, id).toLowerCase()} (it's in your wardrobe)`;
        const amt = Math.max(5, Math.round(budget * 0.5 / 5) * 5); s.cash += amt; return `${U.money(amt)} in a card`;
    };

    // ---- The calendar ----------------------------------------------------------------------------------------
    HD.kidMonth = (s) => {
        const m = moy(s), a = age(s), f = s.family, k = s.kid; if (!k || a < 1) return;
        const fam = !!f, rich = fam && ['wealthy', 'dynasty'].includes(f.bracket), poor = fam && f.bracket === 'poverty';
        const bond = (n) => fam && F.adjustBond(s, n);
        if (m === 12) {
            if (!fam) { G.adjust(s, 'happiness', 3); G.note('🎁 The holidays', `A toy drive left a present with your name on it: ${HD.kidGift(s, 40)}. Someone you'll never meet thought of you.`, 'good'); return; }
            const n = rich ? 3 : poor ? 1 : 2, gifts = [];
            for (let i = 0; i < n; i++) gifts.push(HD.kidGift(s, HD.budget(s), { prefer: (w) => w.season === 'christmas' || w.cat === 'cozy', filter: (w) => w.cat !== 'costume' && (!w.season || w.season === 'christmas') }));
            let extra = '';
            if (U.chance(0.5)) { const amt = Math.round(U.rand(10, 60) * (rich ? 10 : 1)); s.cash += amt; extra = ` Grandma slipped you ${U.money(amt)} "for something fun."`; }
            const cold = f.coldToYou ? ` Your siblings' pile was twice as big. Nobody mentioned it.` : f.favorite && f.favorite !== 'me' && f.favorite !== 'none' && U.chance(0.4) ? ` (${(KL.bornSibs(s).find(x => x.id === f.favorite) || {}).name || 'Your sibling'}'s pile was a little bigger. Again.)` : '';
            G.adjust(s, 'happiness', f.coldToYou ? 2 : 8); bond(f.coldToYou ? 0 : 2);
            G.note(a < 7 ? '🎄 Christmas morning!' : '🎁 Holiday presents', `You got ${list(gifts)}.${extra}${cold}`, f.coldToYou ? 'info' : 'good');
        } else if (m === 1 && U.chance(0.5)) { G.adjust(s, 'happiness', 2); G.note('🎆 New Year\'s Eve', a < 10 ? U.pick(['You swore you\'d stay up until midnight. You were asleep by 10:15.', 'Sparkling cider in a fancy glass and a pot-and-pan parade at midnight.']) : U.pick(['You made it to midnight and texted everyone "happy new year" at 12:00:01.', 'Your resolution: be better. You lasted nine days.']), 'good');
        } else if (m === 4 && a <= 12 && fam && U.chance(0.7)) { const amt = Math.max(2, Math.round(HD.budget(s) / 12)); s.cash += amt; G.adjust(s, 'happiness', 4); G.note('🥚 Egg hunt', `Some of the plastic eggs had money in them: ${U.money(amt)}! The rest had jelly beans. Even the black ones.`, 'good');
        } else if (m === 5 && momOf(s) && U.chance(0.6)) { const p = momOf(s); F.adjustBond(s, 2, p.id); G.note(`💐 ${p.role}'s Day`, a < 10 ? `You made ${p.role} a card covered in glitter. ${p.name} will be finding glitter until August.` : `You made ${p.role} breakfast in bed. Burnt toast, cold coffee, and ${p.name} acted like it was a five-star hotel.`, 'good');
        } else if (m === 6) {
            const p = dadOf(s);
            if (p && U.chance(0.6)) { F.adjustBond(s, 2, p.id); G.note(`👔 ${p.role}'s Day`, a < 10 ? `You gave ${p.role} a tie you picked yourself. It has ducks on it. ${p.name} wore it to work.` : `You grilled for ${p.role}. ${p.name} hovered the whole time but let you do it.`, 'good'); }
            else if (a >= 6 && a <= 17) { G.adjust(s, 'happiness', 5); G.note('☀️ Last day of school', U.pick(['The bell rang and the whole building screamed. Summer!', 'You signed yearbooks until your hand cramped. "Stay cool, have a great summer."']), 'good'); }
        } else if (m === 7 && U.chance(0.6)) { G.adjust(s, 'happiness', 4); bond(1); G.note('🎆 Fourth of July', U.pick(['Fireworks over the park, a hot dog in each hand, and someone\'s dog terrified of the booms.', 'A neighborhood barbecue. You wrote your name in the air with a sparkler.', 'You watched the fireworks from the car roof. Best seats in town.']), 'good');
        } else if (m === 8 && a >= 5 && a <= 17 && fam) {
            if (poor) { G.note('🎒 Back to school', 'Hand-me-downs and last year\'s backpack. You made it look intentional.', 'info'); return; }
            const pays = BG.closet ? Math.min(HD.budget(s), 200) : 0, id = pays && HD.outfit(s, { max: pays, filter: (w) => !['holiday', 'costume', 'cozy'].includes(w.cat) });
            if (id) { G.adjust(s, 'happiness', 3); G.note('🎒 Back-to-school shopping', `${f.parents.find(p => p.alive) ? f.parents.find(p => p.alive).role : 'Your parent'} bought you a ${HD.giveOutfit(s, id).toLowerCase()} for the first day. It's in your wardrobe.`, 'good'); }
        } else if (m === 10 && a >= 3 && a <= 14) {
            const owns = Object.entries((AV && AV.WEAR) || {}).some(([id, w]) => w.cat === 'costume' && BG.closet && BG.closet.owns(s, id) && w.price);
            const id = fam && !owns && HD.outfit(s, { max: Math.max(40, Math.min(HD.budget(s), 120)), filter: (w) => w.cat === 'costume' });
            const candy = Math.round(U.rand(20, 80));
            G.adjust(s, 'happiness', 4);
            G.note('🎃 Halloween', `${id ? `Your family got you a ${HD.giveOutfit(s, id).toLowerCase()} (it's in your wardrobe). ` : ''}You came home with ${candy} pieces of candy and a strict trading policy.`, 'good');
        } else if (m === 11 && fam && U.chance(0.7)) { bond(2); G.adjust(s, 'happiness', 3); G.note('🦃 Thanksgiving', U.pick(['The whole family around one table. Your uncle started a debate. Your grandma ended it.', 'You were in charge of the rolls. You burned the first batch and nobody let you forget it.', 'Everyone said one thing they\'re thankful for. You said "pie." It was honest.']), 'good'); }
    };
    // College: a care package.
    HD.collegeMonth = (s) => {
        const m = moy(s), f = s.family; if (!f || !alive(s).length) return;
        if (m === 12) { const amt = Math.round(HD.budget(s) * U.rand(0.6, 1.2) / 10) * 10; s.cash += amt; G.adjust(s, 'happiness', 5); G.note('🎁 Home for the holidays', `You did laundry at home for free and your family sent you back with ${U.money(amt)} and a cooler of leftovers.`, 'good'); }
        else if (m === 10 && U.chance(0.5)) G.note('📦 Care package', 'A box from home: snacks, socks, and a note that made you call home.', 'good');
    };
    // Adults: gifts in and out.
    HD.adultMonth = (s) => {
        const m = moy(s), f = s.family, ps = alive(s), close = f && !f.fallingOut && ps.length && (F.bond(s) >= 30);
        const partner = s.partner && s.partner.status && s.partner.status !== 'none';
        const kids = (s.children || []).filter(c => c.alive !== false).length;
        const each = { budget: 40, normal: 80, comfortable: 150, lavish: 400 }[s.lifestyle] || 80;
        if (m === 12) {
            const people = (partner ? 1 : 0) + kids + (close ? 1 : 0) + 1;
            const spend = Math.round(each * people / 10) * 10; s.cash -= spend;
            const got = [];
            if (close) {
                const rich = ['wealthy', 'dynasty'].includes(f.bracket);
                if (U.chance(0.5)) { const amt = Math.round((rich ? U.rand(1000, 10000) : U.rand(25, 200)) / 5) * 5; if (f.savings == null || f.savings > amt * 3) { s.cash += amt; if (f.savings != null) f.savings -= amt; got.push(`a check for ${U.money(amt)} from your parents`); } }
                else { const id = HD.outfit(s, { max: 120, prefer: (w) => w.season === 'christmas' || w.cat === 'cozy' }); if (id) got.push(`a ${HD.giveOutfit(s, id).toLowerCase()} from your parents (it's in your wardrobe)`); }
                F.adjustBond(s, 2);
            }
            if (partner) { const id = HD.outfit(s, { max: 300, filter: (w) => !['costume'].includes(w.cat) }); got.push(id ? `a ${HD.giveOutfit(s, id).toLowerCase()} from ${s.partner.name || 'your partner'}` : `something thoughtful from ${s.partner.name || 'your partner'}`); if (typeof s.partner.score === 'number') s.partner.score = U.clamp(s.partner.score + 2, 0, 100); }
            G.adjust(s, 'happiness', 4 + (kids ? 2 : 0));
            G.note('🎁 The holidays', `You spent ${U.money(spend)} on gifts${kids ? ` (the kids' faces were worth it)` : ''}.${got.length ? ` You got ${list(got)}.` : ' A quiet one this year.'}`, 'good');
        } else if (m === 2 && partner && U.chance(0.7)) { const spend = Math.round(each * 0.8 / 5) * 5; s.cash -= spend; if (typeof s.partner.score === 'number') s.partner.score = U.clamp(s.partner.score + 2, 0, 100); G.note('💝 Valentine\'s dinner', `A table for two: ${U.money(spend)}. ${s.partner.name || 'Your partner'} was worth every cent.`, 'good');
        } else if ((m === 5 && momOf(s) || m === 6 && dadOf(s)) && close && U.chance(0.7)) { const p = m === 5 ? momOf(s) : dadOf(s); const spend = Math.round(each * 0.6 / 5) * 5; s.cash -= spend; F.adjustBond(s, 3, p.id); G.note(m === 5 ? `💐 ${p.role}'s Day` : `👔 ${p.role}'s Day`, `You sent ${p.name} ${m === 5 ? 'flowers' : 'a gift'} (${U.money(spend)}) and called. ${p.name} talked about it for a week.`, 'good');
        } else if (m === 7 && U.chance(0.4)) { G.adjust(s, 'happiness', 3); G.note('🎆 Fourth of July', U.pick(['A rooftop, a cooler and fireworks over the city.', 'A backyard barbecue. You were trusted with the grill. Mistake.']), 'good');
        } else if (m === 11 && close && U.chance(0.6)) { const trip = Math.round(U.rand(150, 600) / 10) * 10; s.cash -= trip; F.adjustBond(s, 4); G.adjust(s, 'happiness', 4); G.note('🦃 Thanksgiving at home', `Travel home: ${U.money(trip)}. Your old bedroom, your family's cooking, and the same three stories at dinner. Worth it.`, 'good');
        } else if (m === 1 && U.chance(0.4)) { G.adjust(s, 'happiness', 2); G.note('🎆 New year', U.pick(['You made a resolution to save more. Your future self says thanks.', 'Midnight, a toast, and a quiet promise to yourself.']), 'good'); }
    };
    HD.tick = (s) => {
        if (s.monthly.holidayDone || s.dead) return; s.monthly.holidayDone = true;
        if (kid(s)) HD.kidMonth(s); else if (s.stage === 'college') HD.collegeMonth(s); else HD.adultMonth(s);
    };

    // ---- Wiring: kids via the family tick, adults via the persona tick (same as the wardrobe's seasons) ------
    const ft = F.tick; F.tick = (s, ...r) => { const out = ft(s, ...r); try { if (s.stage && s.stage !== 'adult' && s.monthly) HD.tick(s); } catch (e) { console.error('holidays', e); } return out; };
    if (BG.persona && BG.persona.tick) { const pt = BG.persona.tick; BG.persona.tick = (s, ...r) => { const out = pt(s, ...r); try { if (s.monthly) HD.tick(s); } catch (e) { console.error('holidays', e); } return out; }; }
    // Kids in foster care have no family tick: their month runs from the childhood tick.
    if (BG.childhood) { const ct = BG.childhood.tick; BG.childhood.tick = (s, ...r) => { const out = ct(s, ...r); try { if (!s.family && s.monthly) HD.tick(s); } catch (e) { console.error('holidays', e); } return out; }; }
})(window.BG = window.BG || {});
