/* Your stuff, at home. One card on the Home tab gathers what you own and what makes a place feel lived in:
   your wardrobe (switch outfits right there), your bed, your desk and remote setup, home comforts (a big TV,
   an espresso machine, plants, a hot tub...), your instruments, cars and jewelry, and things to do with them.
   Kids get "Your room": a fun bed, fairy lights, a fish tank, a telescope. Parents pay for the cheap stuff.
   Comforts help a little every month and turn up in small slice-of-life moments. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, AV = BG.av, F = BG.family, H = BG.housing;
    const HS = BG.homestuff = {};
    const $ = U.money, esc = U.esc;
    const kid = (s) => s.stage && s.stage !== 'adult';
    const age = (s) => U.age(s.month, s);
    const away = (s) => H && s.housing && s.housing.cur && ['street', 'car'].includes(s.housing.cur.kind);

    // ---- Beds (adults). The luxury bed is the old upgrade, so it keeps working exactly as before. ----
    HS.BEDS = {
        mattress: { icon: '🛏️', name: 'Air mattress', cost: 0, hap: -0.6, stress: 0.4 },
        basic: { icon: '🛏️', name: 'Basic bed', cost: 0, hap: 0, stress: 0 },
        foam: { icon: '🛏️', name: 'Memory-foam bed', cost: 600, hap: 0.5, stress: -0.5 },
        luxury: { icon: '🛌', name: 'Luxury bed', cost: 1200, upgrade: 'bed', hap: 0, stress: -0.6 },
        royal: { icon: '👑', name: 'Four-poster bed', cost: 9000, hap: 1.2, stress: -1, prestige: true }
    };
    HS.bed = (s) => s.upgrades && s.upgrades.bed && (!s.bed || s.bed === 'basic' || s.bed === 'foam' || s.bed === 'mattress') ? 'luxury' : s.bed || 'basic';
    // ---- Home comforts (adults) ----
    HS.COMFORTS = {
        plants: { icon: '🪴', name: 'Houseplants', cost: 120, hap: 0.3, stress: -0.3, lines: ['You talked to your plants this morning. The fern seemed to appreciate it.', 'A new leaf on the monstera! You told three people about it.', 'You watered the plants in your socks with the radio on. A perfect ten minutes.'] },
        nook: { icon: '📚', name: 'Reading nook', cost: 300, hap: 0.3, stress: -0.4, wisdom: 0.1, lines: ['A whole rainy afternoon in the reading nook. You finished the book and just sat there.', 'You fell asleep in the nook with a book on your face. Ideal.', 'Tea, a blanket, a mystery novel. Nobody needs you for three hours.'] },
        espresso: { icon: '☕', name: 'Espresso machine', cost: 450, hap: 0.4, lines: ['Your morning latte art looked like a heart. Mostly. A lumpy heart.', 'Coffee on the front step, watching the street wake up.', 'You made a guest the best coffee of their life. You will be talking about this.'] },
        tv: { icon: '📺', name: 'Big-screen TV', cost: 900, hap: 0.5, lines: ['Movie night: popcorn, lights off, phone in another room. Bliss.', 'You watched an entire season in one weekend. No regrets. Some regrets.', 'The big game on the big screen. Your living room was louder than the stadium.'] },
        gaming: { icon: '🎮', name: 'Gaming setup', cost: 1800, hap: 0.6, stress: -0.4, lines: ['You and your friends gamed until 3 a.m. trash-talking over headsets.', 'You finally beat the boss that\'s been beating you for weeks.', 'A cozy farming game for two hours. Your crops are thriving. Your real life plants are jealous.'] },
        homegym: { icon: '🏋️', name: 'Home gym', cost: 2500, stress: -0.6, looks: 0.25, defense: 0.2, lines: ['A morning workout in your garage gym. You felt unstoppable all day.', 'You set a new personal best and had nobody to tell, so you told the mirror.', 'Punching bag session after a rough day. The bag lost.'] },
        bath: { icon: '🛁', name: 'Clawfoot tub', cost: 3500, hap: 0.5, stress: -0.6, lines: ['A long bath with a candle and a podcast. You came out a new person.', 'Bubble bath. You made a bubble beard. You are a grown adult.'] },
        hottub: { icon: '♨️', name: 'Hot tub', cost: 7000, hap: 0.6, stress: -1, social: true, lines: ['Friends in the hot tub under the stars. Nobody wanted to get out into the cold.', 'You soaked in the hot tub while it snowed. Peak life.', 'Late-night hot tub talk. Somebody cried. In a good way.'] },
        studio: { icon: '🎙️', name: 'Home music studio', cost: 6000, hap: 0.4, music: true, lines: ['You recorded a song in your home studio. It\'s rough, but it\'s yours.', 'You stayed up mixing a track until the birds started singing.'] }
    };
    // ---- Your room (kids). One bed style, and fun extras. Families pay for cheap things. ----
    HS.KIDBEDS = { bunk: { icon: '🪜', name: 'Bunk bed', cost: 250 }, loft: { icon: '🧗', name: 'Loft bed with a desk', cost: 450 }, canopy: { icon: '🏰', name: 'Canopy bed', cost: 400 }, racecar: { icon: '🏎️', name: 'Race-car bed', cost: 300 }, hammock: { icon: '🌴', name: 'Hammock chair', cost: 120 } };
    HS.ROOM = {
        nightlight: { icon: '🌙', name: 'Star nightlight', cost: 20, min: 2, lines: ['Your nightlight put stars on the ceiling. You counted them until you fell asleep.'] },
        fairy: { icon: '✨', name: 'Fairy lights', cost: 30, min: 6, lines: ['You lay on your bed under the fairy lights and planned your whole future.', 'Fairy lights on, music low, door closed. Your own little world.'] },
        posters: { icon: '🖼️', name: 'Posters for your walls', cost: 25, min: 6, lines: ['You rearranged your posters for the fifth time. Now the room is perfect.'] },
        beanbag: { icon: '🫘', name: 'Giant beanbag', cost: 60, min: 4, lines: ['You sank into the beanbag with a comic and didn't move for three hours.'] },
        fishtank: { icon: '🐠', name: 'Fish tank', cost: 120, min: 5, lines: ['You named every fish. One of them is clearly the leader. His name is Captain.', 'You watched the fish for twenty minutes. Very calming. Very important research.'] },
        telescope: { icon: '🔭', name: 'Telescope', cost: 180, min: 7, smart: true, lines: ['You saw the rings of Saturn through your telescope. Actual rings. You ran to get your parent.', 'You stayed up looking at the moon. Every crater has a name now. Your names.'] },
        console: { icon: '🎮', name: 'Game console', cost: 400, min: 7, lines: ['You and your sibling had a tournament. The controller got thrown. (Gently.)', 'One more level. One more level. It\'s midnight.'] },
        desk: { icon: '🖥️', name: 'Desk and a lamp', cost: 90, min: 6, smart: true, lines: ['A real desk for homework. You did it there exactly once and then went back to the floor.'] }
    };
    const PARENT_PAYS = { poverty: 0, working: 30, middle: 150, upper: 450, wealthy: 5000, dynasty: 1e9 };
    HS.parentPays = (s, cost) => kid(s) && s.family && s.family.parents.some(p => p.alive) && cost <= (s.family.billionaire ? 1e9 : PARENT_PAYS[s.family.bracket] || 0);
    const pay = (s, cost) => { if (!cost) return 'free'; if (HS.parentPays(s, cost)) { F.spend(s.family, cost); return 'family'; } if (s.cash < cost) return null; s.cash -= cost; return 'you'; };

    HS.buy = (s, kind, id) => {
        if (kind === 'bed') {
            const b = HS.BEDS[id]; if (!b || HS.bed(s) === id) return false;
            if (b.upgrade) return BG.career.buyUpgrade(s, b.upgrade) && (s.bed = 'luxury', true);
            if (!pay(s, b.cost)) return G.note('💸 Not enough cash', `${b.name}: ${$(b.cost)}.`, 'bad'), false;
            s.bed = id; G.adjust(s, 'happiness', 4);
            return G.note(`${b.icon} ${b.name}`, U.pick(['The first night you slept like a baby. A rested, well-supported baby.', 'You lay down "just to test it" and woke up three hours later.', 'Your back sent a thank-you note.']), 'good'), true;
        }
        if (kind === 'kidbed') {
            const b = HS.KIDBEDS[id]; if (!b || s.kidBed === id) return false;
            const who = pay(s, b.cost); if (!who) return G.note('💸 Not enough cash', `${b.name}: ${$(b.cost)}.`, 'bad'), false;
            s.kidBed = id; G.adjust(s, 'happiness', 6);
            return G.note(`${b.icon} A ${b.name.toLowerCase()}!`, `${who === 'family' ? 'Your family got it for you. ' : ''}${U.pick(['You slept in it the first night like it was a castle.', 'You made everyone come see it. Twice.', 'Best. Bed. Ever.'])}`, 'good'), true;
        }
        const T = kind === 'room' ? HS.ROOM : HS.COMFORTS, x = T[id], key = kind === 'room' ? 'room' : 'comforts';
        if (!x || (s[key] || []).includes(id)) return false;
        const who = pay(s, x.cost); if (!who) return G.note('💸 Not enough cash', `${x.name}: ${$(x.cost)}.`, 'bad'), false;
        s[key] = [...(s[key] || []), id]; G.adjust(s, 'happiness', 4);
        return G.note(`${x.icon} ${x.name}`, `${who === 'family' ? 'Your family got it for you. ' : ''}${x.lines[0]}`, 'good'), true;
    };
    HS.sell = (s, id) => { if (!(s.comforts || []).includes(id)) return false; const x = HS.COMFORTS[id]; s.comforts = s.comforts.filter(c => c !== id); const back = Math.round(x.cost * 0.3); s.cash += back; return G.note(`🏷️ Sold the ${x.name.toLowerCase()}`, `${$(back)} back. Less to dust.`, 'info'), true; };

    // ---- Doing things with your stuff (uses one of your 3 monthly home moves for adults) ----
    const left = (s) => H ? H.actsMax(s) - ((s.monthly && s.monthly.homeActs) || 0) : 3;
    HS.USES = {
        instrument: (s, x) => [`${x.icon} You played your ${x.name.toLowerCase()}`, U.pick(['An hour that felt like five minutes. Your fingers remember more than you do.', 'You played the song from your childhood and had to stop halfway through. Good stop.', 'A neighbor knocked. You braced for a complaint. They asked what the song was.', 'You wrote something new. Just a few bars, but they\'re yours.', 'You played badly and loudly and it was the best mood of the week.']), 4, -3],
        car: (s, x) => [`${x.icon} A drive in your ${x.name.toLowerCase()}`, U.pick(['No destination. Windows down, music up, the long way home.', 'You drove to the lookout and watched the city lights come on.', 'Car wash, fresh air freshener, a full tank. You feel like a new person.', 'You sang at a red light. The person in the next car joined in.', 'A road trip to a town you\'ve never been to. Best pie of your life at a gas station diner.']), 4, -3],
        jewelry: (s, x) => [`${x.icon} You dressed up`, U.pick(['You wore the good jewelry to the grocery store. Why not.', 'A night out, dressed to the nines. Somebody asked if you were famous.']), 3, -1],
        art: (s, x) => [`${x.icon} You sat with your art`, U.pick(['You noticed something new in the painting today. You always do.', 'A guest stood in front of it for ten minutes. You pretended not to watch.']), 3, -2]
    };
    HS.use = (s, id) => {
        if (!kid(s) && left(s) <= 0) return G.note('⏳ That\'s enough for this month', 'You\'ve used your home moves this month.', 'info'), false;
        let t, x, hap, str;
        if (id.startsWith('c:')) { const c = HS.COMFORTS[id.slice(2)]; if (!c || !(s.comforts || []).includes(id.slice(2))) return false; [t, x, hap, str] = [`${c.icon} ${c.name}`, U.pick(c.lines), 4, -3]; if (c.social) G.adjust(s, 'socialLife', 3); if (c.music && s.creative !== undefined) G.adjust(s, 'happiness', 1); }
        else { const it = (s.stuff || []).find(y => y.id === id); if (!it || !HS.USES[it.kind]) return false; [t, x, hap, str] = HS.USES[it.kind](s, it); }
        if (away(s)) { x += ' (It isn\'t the same without a home to go back to.)'; hap = Math.round(hap / 2); }
        if (!kid(s)) s.monthly.homeActs = ((s.monthly && s.monthly.homeActs) || 0) + 1;
        G.adjust(s, 'happiness', hap); G.adjust(s, 'stress', str);
        return G.note(t, x, 'good'), true;
    };
    HS.wear = (s) => { const el = typeof document !== 'undefined' && document.querySelector('select.hs-wear'); const id = el && el.value; return id && BG.closet ? BG.closet.wear(s, id) && (G.note('👗 Outfit changed', `You're wearing your ${AV.WEAR[id].name.toLowerCase()} now.`, 'info'), true) : false; };

    // ---- Monthly effects + little moments ----
    HS.tick = (s) => {
        if (s.monthly.hsDone) return; s.monthly.hsDone = true;
        if (away(s)) return;
        if (kid(s)) {
            const r = s.room || []; if (r.length || s.kidBed) G.adjust(s, 'happiness', 0.2 * r.length + (s.kidBed ? 0.4 : 0));
            if (r.some(id => HS.ROOM[id] && HS.ROOM[id].smart) && s.kid && s.kid.skills) s.kid.skills.smarts = Math.min(100, (s.kid.skills.smarts || 0) + 0.15);
            if (r.length && U.chance(0.08)) { const x = HS.ROOM[U.pick(r)]; if (x) G.note(`${x.icon} In your room`, U.pick(x.lines), 'good'); }
            return;
        }
        const b = HS.BEDS[HS.bed(s)] || HS.BEDS.basic;
        G.adjust(s, 'happiness', b.hap); G.adjust(s, 'stress', b.stress); if (b.prestige && U.chance(0.1)) G.adjust(s, 'prestige', 1);
        for (const id of s.comforts || []) {
            const c = HS.COMFORTS[id]; if (!c) continue;
            if (c.hap) G.adjust(s, 'happiness', c.hap); if (c.stress) G.adjust(s, 'stress', c.stress); if (c.wisdom) G.adjust(s, 'wisdom', c.wisdom);
            if (c.looks && BG.kidlife) BG.kidlife.addLooks(s, c.looks, 20); if (c.defense) s.defense = Math.min(60, (s.defense || 0) + c.defense);
        }
        if ((s.comforts || []).length && U.chance(0.12)) { const c = HS.COMFORTS[U.pick(s.comforts)]; if (c) G.note(`${c.icon} At home`, U.pick(c.lines), 'good'); }
    };
    const ptick = BG.persona.tick;
    BG.persona.tick = (s, ...r) => { const out = ptick(s, ...r); try { HS.tick(s); } catch (e) { console.error('homestuff', e); } return out; };
    const ftick = F.tick;
    F.tick = (s, ...r) => { const out = ftick(s, ...r); try { if (kid(s)) HS.tick(s); } catch (e) { console.error('homestuff', e); } return out; };

    // ---- The card ----
    HS.card = (s) => {
        const { btn, card, pill } = V.helpers;
        const look = s.avatar && AV ? AV.ensure(s.avatar, age(s)) : null, ctx = AV ? AV.ctxFor(s) : null;
        const owned = AV && ctx ? Object.entries(AV.WEAR).filter(([id, w]) => AV.fits(w, ctx) && (BG.closet ? BG.closet.owns(s, id) : !w.price)) : [];
        const cats = AV ? AV.WEAR_CATS : {};
        const wardrobe = look ? `<h4 class="sub">👗 Your wardrobe <small>(${owned.filter(([, w]) => w.price).length} bought + basics)</small></h4>
            <div class="row wrap"><select id="hs-wear-${look.wear}" class="hs-wear" aria-label="Outfit">${Object.entries(cats).map(([cat, label]) => { const o = owned.filter(([, w]) => w.cat === cat); return o.length ? `<optgroup label="${esc(label)}">${o.map(([id, w]) => `<option value="${id}" ${look.wear === id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select>${btn('hs-wear', 'Wear it', { small: true })}<small class="muted">Wearing: ${esc((AV.WEAR[look.wear] || { name: 'T-shirt' }).name)}. More in the clothes store.</small></div>` : '';
        if (kid(s)) {
            if (age(s) < 2) return '';
            const bed = s.kidBed ? HS.KIDBEDS[s.kidBed] : null;
            const tag = (cost) => cost ? (HS.parentPays(s, cost) ? `${$(cost)} · family pays` : $(cost)) : '';
            const beds = Object.entries(HS.KIDBEDS).filter(([id]) => id !== s.kidBed).map(([id, b]) => btn('hs-buy', `${b.icon} ${b.name} (${tag(b.cost)})`, { arg: `kidbed:${id}`, small: true, disabled: !HS.parentPays(s, b.cost) && s.cash < b.cost })).join('');
            const have = (s.room || []).map(id => HS.ROOM[id]).filter(Boolean);
            const shop = Object.entries(HS.ROOM).filter(([id, x]) => age(s) >= x.min && !(s.room || []).includes(id)).map(([id, x]) => btn('hs-buy', `${x.icon} ${x.name} (${tag(x.cost)})`, { arg: `room:${id}`, small: true, disabled: !HS.parentPays(s, x.cost) && s.cash < x.cost })).join('');
            return card('🛏️ Your room', `<p class="small">${bed ? `${bed.icon} You sleep in a <b>${bed.name.toLowerCase()}</b>.` : '🛏️ A plain old bed.'} ${have.length ? have.map(x => `${x.icon} ${x.name}`).join(' · ') : 'Nothing on the walls yet.'}</p>
                ${shop ? `<div class="row wrap">${shop}</div>` : ''}<details class="club-details"><summary>A new bed</summary><div class="row wrap">${beds}</div></details>`);
        }
        const b = HS.bed(s), stuff = s.stuff || [], usesLeft = left(s);
        const comfy = s.comforts || [];
        const bedRow = `<h4 class="sub">🛏️ Bed</h4><p class="small">${HS.BEDS[b].icon} <b>${HS.BEDS[b].name}</b></p><div class="row wrap">${Object.entries(HS.BEDS).filter(([id, x]) => x.cost > ((HS.BEDS[b] || {}).cost || 0)).map(([id, x]) => btn('hs-buy', `${x.icon} ${x.name} (${$(x.cost)})`, { arg: `bed:${id}`, small: true, disabled: s.cash < x.cost })).join('')}</div>`;
        const desk = `<h4 class="sub">🖥️ Desk & tech</h4><div class="row wrap">${['remote', 'mansion'].map(id => { const u = D.UPGRADES[id]; return s.upgrades[id] ? pill(`${u.icon} ${u.name}`, 'good') : btn('upgrade', `${u.icon} ${u.name} (${$(u.cost)})`, { arg: id, small: true, disabled: s.cash < u.cost, title: u.desc }); }).join('')}</div>`;
        const comforts = `<h4 class="sub">🛋️ Home comforts</h4>${comfy.length ? `<div class="row wrap">${comfy.map(id => { const c = HS.COMFORTS[id]; return c ? btn('hs-use', `${c.icon} ${c.name}`, { arg: `c:${id}`, small: true, disabled: usesLeft <= 0 }) : ''; }).join('')}</div>` : ''}
            <details class="club-details"><summary>Shop for your home</summary><div class="row wrap">${Object.entries(HS.COMFORTS).filter(([id]) => !comfy.includes(id)).map(([id, c]) => btn('hs-buy', `${c.icon} ${c.name} (${$(c.cost)})`, { arg: `comfort:${id}`, small: true, disabled: s.cash < c.cost })).join('')}</div>${comfy.length ? `<div class="row wrap">${comfy.map(id => btn('hs-sell', `Sell ${HS.COMFORTS[id].name.toLowerCase()}`, { arg: id, small: true, kind: 'ghost' })).join('')}</div>` : ''}</details>`;
        const groups = { instrument: '🎸 Instruments', car: '🚗 Cars', jewelry: '💍 Jewelry', art: '🖼️ Art' };
        const things = Object.entries(groups).map(([k, label]) => { const xs = stuff.filter(x => x.kind === k); return xs.length ? `<h4 class="sub">${label}</h4><div class="row wrap">${xs.map(x => HS.USES[k] ? btn('hs-use', `${x.icon} ${esc(x.name)}${k === 'instrument' ? ': play' : k === 'car' ? ': go for a drive' : ''}`, { arg: x.id, small: true, disabled: usesLeft <= 0 }) : '').join('')}</div>` : ''; }).join('');
        const none = !stuff.length ? '<p class="muted small">No cars, instruments or jewelry yet. You can buy them in the Life tab.</p>' : '';
        return card('🛋️ Your stuff', `${away(s) ? '<p class="small muted">Most of your things are in a storage unit until you have a place again.</p>' : ''}<p class="small muted">Using things takes one of your ${H ? H.ACTS_PER_MONTH : 3} home moves a month (${Math.max(0, usesLeft)} left).</p>${wardrobe}${bedRow}${desk}${comforts}${things}${none}`);
    };
    if (BG.actions && BG.actions.add) {
        BG.actions.add('hs-buy', (arg) => { const [k, id] = String(arg).split(':'); return HS.buy(BG.state.current, k, id); });
        BG.actions.add('hs-sell', (id) => HS.sell(BG.state.current, id));
        BG.actions.add('hs-use', (id) => HS.use(BG.state.current, id));
        BG.actions.add('hs-wear', () => HS.wear(BG.state.current));
    }
    const home = V.home;
    V.home = (s) => { const h = home(s); if (s.dead) return h; return h + HS.card(s); };
    // The luxury bed upgrade and the new bed ladder stay in step.
    const buyUp = BG.career.buyUpgrade;
    BG.career.buyUpgrade = (s, id) => { const ok = buyUp(s, id); if (ok && id === 'bed') s.bed = 'luxury'; return ok; };
})(window.BG = window.BG || {});
