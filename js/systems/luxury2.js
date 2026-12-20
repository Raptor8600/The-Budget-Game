/* More billionaire toys, and real perks for owning them.
   Perk keys (all monthly unless noted): happy, social, fame, image (public image), stress (negative = calmer),
   threat (security threat, negative = safer), health (health score), growth (your startup's monthly growth),
   kids (kids' success points), status (status ceiling), wise (wisdom per year), prestige (once, on purchase).
   Owning certain toys together unlocks set bonuses. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, LX = BG.luxury;
    const T = D.TROPHIES;
    // Perks for the original toys.
    Object.assign(T.island, { perks: { threat: -15, stress: -2 }, perkText: 'Privacy: security threat -15, stress -2/mo' });
    Object.assign(T.yacht, { perks: { growth: 0.005, stress: -1 }, perkText: 'Host deals at sea: your startup grows +0.5%/mo faster, +3 social, +5 status' });
    Object.assign(T.media, { perkText: 'Public image +1.5/mo, and steer one headline a month' });
    Object.assign(T.team, { perks: { image: 0.5 }, perkText: 'Fame +1/mo, +8 status, a championship parade now and then' });
    Object.assign(T.space, { perkText: 'Once: +25 happiness, +8 fame, wisdom' });
    // New toys, cheapest first.
    Object.assign(T, {
        bunker: { icon: '🛡️', name: 'Doomsday bunker', cost: 20e6, minNW: 100e6, upkeep: 30000, growth: 0.001, perks: { threat: -10, stress: -2 }, perkText: 'Peace of mind: security threat -10, stress -2/mo', desc: 'Three years of food, a hydroponic garden, and a very thick door.' },
        horses: { icon: '🏇', name: 'Racehorse stable', cost: 30e6, minNW: 150e6, upkeep: 200000, growth: 0.002, happy: 2, social: 2, perkText: '+2 happiness, +2 social, and a shot at the big race every spring', desc: 'Thoroughbreds, a trainer, and a box at the track.' },
        cars: { icon: '🏎️', name: 'Hypercar collection', cost: 40e6, minNW: 200e6, upkeep: 100000, growth: 0.005, happy: 3, fame: 0.3, perkText: '+3 happiness/mo; classic cars appreciate (+0.5%/mo)', desc: 'Twelve cars you will drive twice a year each. They go up in value.' },
        jet: { icon: '🛩️', name: 'Private jet', cost: 70e6, minNW: 300e6, upkeep: 500000, growth: -0.003, happy: 2, perks: { stress: -3, growth: 0.008, threat: -3 }, perkText: 'Stress -3/mo, your startup grows +0.8%/mo faster (deals in person, anywhere), threat -3', desc: 'No security lines, no layovers, no strangers.' },
        vineyard: { icon: '🍷', name: 'Vineyard & winery', cost: 90e6, minNW: 300e6, upkeep: 0, growth: 0.004, profit: [-200000, 600000], social: 2, happy: 2, perks: { stress: -1 }, perkText: 'Makes a little money, +2 social, +2 happiness, stress -1, a great vintage some years', desc: 'Rolling hills, oak barrels, and a label with your name on it.' },
        castle: { icon: '🏰', name: 'Historic castle estate', cost: 120e6, minNW: 500e6, upkeep: 300000, growth: 0.004, social: 2, prestige: 6, perks: { kids: 3 }, perkText: '+6 prestige, +3 status, +2 social, kids grow up with history all around (+3 success)', desc: 'Nine hundred years old, forty bedrooms, one ghost (allegedly).' },
        art: { icon: '🖼️', name: 'Masterpiece art collection', cost: 250e6, minNW: 1e9, upkeep: 50000, growth: 0.006, prestige: 8, image: 0.5, perks: { wise: 2 }, perkText: '+8 prestige, public image +0.5/mo, +2 wisdom/yr; lend it to a museum for more prestige', desc: 'Old masters and modern icons. Values swing, but over decades they climb.' },
        clinic: { icon: '🧬', name: 'Private longevity clinic', cost: 150e6, minNW: 1e9, upkeep: 800000, growth: 0, perks: { health: 12, stress: -1 }, perkText: 'Health +12 (your own doctors, scans, and experimental care)', desc: 'A team of doctors whose only patient is you (and your family).' },
        resort: { icon: '⛷️', name: 'Ski resort town', cost: 400e6, minNW: 2e9, upkeep: 0, growth: 0.004, profit: [-1e6, 3e6], social: 3, happy: 2, perks: { image: 0.3 }, perkText: 'Profitable most winters, +3 social, +2 happiness, public image +0.3/mo', desc: 'A mountain, the lifts, the lodge and half the town.' },
        rocket: { icon: '🚀', name: 'Rocket company', cost: 5e9, minNW: 20e9, upkeep: 0, growth: 0.005, profit: [-30e6, 12e6], fame: 2, prestige: 20, perks: { wise: 3, image: 0.5 }, perkText: '+20 prestige, +10 status, fame +2/mo, +3 wisdom/yr; free trips to orbit', desc: 'Reusable rockets, government contracts, and a very public obsession.' }
    });
    // Order the shop by price.
    const sorted = Object.entries(T).sort(([, a], [, b]) => a.cost - b.cost);
    for (const k of Object.keys(T)) delete T[k];
    for (const [k, v] of sorted) T[k] = v;

    LX.owns = (s, id) => (s.trophies || []).some(t => t.id === id);
    LX.perk = (s, key) => (s.trophies || []).reduce((a, t) => a + (((T[t.id] || {}).perks || {})[key] || 0), 0) + LX.sets(s).reduce((a, x) => a + ((x.perks || {})[key] || 0), 0);
    // Set bonuses for owning certain toys together.
    D.TROPHY_SETS = [
        { id: 'jetset', name: '✈️ Jet set', needs: ['jet', 'yacht', 'island'], perks: { happy: 3, status: 5, stress: -2 }, desc: 'Jet, yacht and island: you can vanish whenever you like. +3 happiness, stress -2, +5 status.' },
        { id: 'oldmoney', name: '🎩 Old money', needs: ['castle', 'art', 'vineyard'], perks: { status: 8, kids: 3 }, desc: 'Castle, art and vineyard: your family looks like it has been rich for 300 years. +8 status, kids +3 success.' },
        { id: 'showman', name: '📣 Showman', needs: ['media', 'team'], perks: { fame: 1, image: 1 }, desc: 'Media empire and a team: you control the story and the scoreboard. Fame +1, image +1 a month.' },
        { id: 'frontier', name: '🌌 Frontier', needs: ['rocket', 'clinic'], perks: { health: 5, wise: 3 }, desc: 'Rockets and longevity: you plan to live long and leave the planet. Health +5, +3 wisdom/yr.' },
        { id: 'prepper', name: '🧰 Ready for anything', needs: ['bunker', 'island', 'jet'], perks: { threat: -10, stress: -2 }, desc: 'Bunker, island and jet: nothing can touch you. Threat -10, stress -2.' }
    ];
    LX.sets = (s) => D.TROPHY_SETS.filter(x => x.needs.every(id => LX.owns(s, id)));

    // ---- Hooks ----------------------------------------------------------------------------------------------------
    const tick = LX.tick;
    LX.tick = (s) => {
        tick(s);
        if (!(s.trophies || []).length) return;
        const stress = LX.perk(s, 'stress'); if (stress) G.adjust(s, 'stress', stress);
        for (const x of LX.sets(s)) { const p = x.perks; if (p.happy) G.adjust(s, 'happiness', p.happy); if (p.fame) G.adjust(s, 'fame', p.fame); if (p.image) s.publicImage = U.clamp((s.publicImage ?? 60) + p.image, 0, 100); }
        const img = (s.trophies || []).reduce((a, t) => a + (((T[t.id] || {}).perks || {}).image || 0), 0); if (img) s.publicImage = U.clamp((s.publicImage ?? 60) + img, 0, 100);
        if (s.month % 12 === 0) { const w = LX.perk(s, 'wise'); if (w) BG.upbringing.addWisdom(s, w); }
        if (s.venture) { const g = LX.perk(s, 'growth'); if (g) s.venture.revenue = Math.round(s.venture.revenue * (1 + g)); }
        // Little stories.
        if (LX.owns(s, 'horses') && s.month % 12 === 4 && U.chance(0.25)) { G.adjust(s, 'happiness', 15); G.adjust(s, 'fame', 3); const t = s.trophies.find(x => x.id === 'horses'); t.value = Math.round(t.value * 1.15); G.note('🏇 Your horse won the big race!', 'Roses, a trophy, and stud fees that just went way up. (+15 happiness, +3 fame)', 'good'); }
        if (LX.owns(s, 'vineyard') && s.month % 12 === 9 && U.chance(0.2)) { s.cash += 1500000; G.adjust(s, 'prestige', 2); G.note('🍷 A legendary vintage', 'Critics are calling this year\'s bottling one of the best ever. Pre-orders: $1.5M. (+2 prestige)', 'good'); }
        if (LX.owns(s, 'rocket') && U.chance(0.04)) { const ok = U.chance(0.8); G.adjust(s, 'fame', ok ? 3 : -2); G.note(ok ? '🚀 Launch success' : '💥 Rapid unscheduled disassembly', ok ? 'Your rocket landed itself on a barge in the ocean. The internet went wild.' : 'The rocket exploded on the pad. You call it "a learning experience".', ok ? 'good' : 'bad'); }
        if (s.artLoan && s.month >= s.artLoan) s.artLoan = 0;
    };
    const SE = BG.security;
    if (SE) { const tp = SE.threatParts; SE.threatParts = (s) => { const out = tp(s), t = LX.perk(s, 'threat'); if (t) out.push(['🛡️ Your hideaways', t]); return out; }; }
    const AG = BG.aging;
    if (AG) { const hp = AG.healthParts; AG.healthParts = (s) => { const out = hp(s), h = LX.perk(s, 'health'); if (h) out.push(['🧬 Private medical team', h]); return out; }; }
    const parts = BG.kids.successParts;
    BG.kids.successParts = (s, c) => { const out = parts(s, c), k = LX.perk(s, 'kids'); if (k && c.age < 18) { out.privilege = k; out.total = Math.round(U.clamp(out.total + k, 0, 100)); } return out; };
    const status = R.statusSources;
    R.statusSources = (s) => { const out = status(s); for (const x of LX.sets(s)) if (x.perks.status) out.push([x.name, x.perks.status]); if (s.artLoan) out.push(['🖼️ Your collection on loan to a museum', 4]); return out; };
    const buy = LX.buy;
    LX.buy = (s, id) => { const had = (s.trophies || []).length, before = LX.sets(s).map(x => x.id), r = buy(s, id); if (r) { if ((s.trophies || []).length >= 5 && had < 5) G.unlock(s, 'collector'); for (const x of LX.sets(s)) if (!before.includes(x.id)) { G.unlock(s, 'set-bonus'); G.note(`${x.name} unlocked`, x.desc, 'good'); } } return r; };
    // Lend your art to a museum for a year: prestige and image (and the art is still yours).
    LX.lendArt = (s) => {
        if (!LX.owns(s, 'art')) return false;
        if (s.artLoan) { G.note('Already on loan', 'Your collection is already hanging in a museum.', 'info'); return false; }
        s.artLoan = s.month + 12; G.adjust(s, 'prestige', 6); s.publicImage = U.clamp((s.publicImage ?? 60) + 5, 0, 100);
        G.note('🖼️ On loan', 'Your collection hangs in the city museum for a year, with your name on the wall. (+6 prestige, +5 public image, +4 status while it\'s there)', 'good');
        return true;
    };
    D.ACHIEVEMENTS.push({ id: 'collector', icon: '💎', title: 'Collector', desc: 'Own five billionaire toys at once.' }, { id: 'set-bonus', icon: '🧩', title: 'Complete the Set', desc: 'Unlock a billionaire toy set bonus.' });
})(window.BG = window.BG || {});

// ---- Screen -------------------------------------------------------------------------------------------------------------
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views, R = BG.rules, LX = BG.luxury;
    const { btn, card, pill, esc } = V.helpers;
    const card0 = V.trophyCard;
    V.trophyCard = (s) => {
        const nw = R.netWorth(s), own = s.trophies || [];
        if (nw < 75e6 && !own.length) return '';
        const items = Object.entries(D.TROPHIES).map(([id, T]) => {
            const mine = own.find(x => x.id === id), locked = nw < T.minNW;
            const money = [T.upkeep ? `upkeep ${U.short(T.upkeep)}/mo` : '', T.profit ? `earns ${U.short(T.profit[0])} to ${U.short(T.profit[1])}/mo` : '', T.growth > 0 ? `value +${U.pct(T.growth, 1)}/mo` : T.growth < 0 ? `value ${U.pct(T.growth, 1)}/mo` : ''].filter(Boolean).join(' · ');
            return `<div class="shop-item ${mine ? 'owned' : ''} ${locked ? 'locked' : ''}"><div class="shop-icon">${locked && !mine ? '🔒' : T.icon}</div><div class="shop-info"><strong>${T.name}</strong>
                <small>${mine ? `Worth ${U.short(mine.value)}` : `${U.short(T.cost)}${locked ? ` · needs ${U.short(T.minNW)} net worth` : ''}`}${money ? ` · ${money}` : ''}</small>
                ${T.perkText ? `<small class="perk">✨ ${esc(T.perkText)}</small>` : ''}</div>
                ${mine ? btn('trophy-sell', 'Sell', { arg: id, small: true, kind: 'ghost' }) : btn('trophy-buy', 'Buy', { arg: id, small: true, kind: 'primary', disabled: locked || s.cash < T.cost })}</div>`;
        }).join('');
        const sets = D.TROPHY_SETS.map(x => { const on = x.needs.every(id => LX.owns(s, id)), have = x.needs.filter(id => LX.owns(s, id)).length; return `<li class="${on ? 'on' : ''}">${x.name} <small>(${x.needs.map(id => D.TROPHIES[id].icon).join('')} ${have}/${x.needs.length})</small>: ${esc(x.desc)}</li>`; }).join('');
        const old = card0(s) || '', media = (old.match(/<h4 class="sub">📰[^<]*(?:<small>[^<]*<\/small>)?<\/h4><div class="row wrap">[\s\S]*?<\/select>[\s\S]*?<\/div>/) || [''])[0];
        const art = LX.owns(s, 'art') ? `<div class="row">${btn('art-lend', s.artLoan ? `🖼️ On loan for ${s.artLoan - s.month} more months` : '🖼️ Lend your collection to a museum (1 year)', { small: true, disabled: !!s.artLoan })}</div>` : '';
        return card('💎 Billionaire toys', `<div class="shop">${items}</div>${art}
            <h4 class="sub">🧩 Set bonuses <small>(own these together)</small></h4><ul class="perks sets">${sets}</ul>
            ${LX.owns(s, 'media') ? media : ''}`, { aside: own.length ? pill(`${own.length} owned · ${U.short(LX.value(s))}`, 'info') : '' });
    };
})(window.BG = window.BG || {});
