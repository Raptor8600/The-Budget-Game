/* Screens for housing: "Where you live" (Home tab) with the Home menu and your properties, and a popup to
   find a new place (rentals, homes for sale, and the bottom rungs: parents, a couch, your car, the street). */
(function (BG) {
    const U = BG.util, V = BG.views, H = BG.housing, G = BG.game, R = BG.rules;
    const { btn, card, meter, esc } = V.helpers;
    const $ = U.money;
    const adult = (s) => !s.stage || s.stage === 'adult';

    const costLine = (s) => H.monthlyLines(s).filter(l => !/^h-(mort|tax|tenant)-/.test(l.key) || (H.where(s) && H.where(s).id && l.key.endsWith(H.where(s).id))).reduce((a, l) => a + l.amount, 0);
    const placeInfo = (s, c) => {
        if (c.kind === 'rent') return `<p>${esc(c.addr)} · ${c.beds} bed${c.beds > 1 ? 's' : ''} · renting at <b>${$(c.rent)}/mo</b> · lease renews in ${12 - ((s.month - (c.lastRaise || c.since)) % 12)} mo</p><p class="small muted">${esc(H.HOODS[c.hood].vibe)}</p>`;
        if (c.kind === 'owned') return `<p>${esc(c.addr)} · ${c.beds} bed${c.beds > 1 ? 's' : ''} · worth <b>${$(c.value)}</b>${c.loan > 0 ? ` · mortgage left ${$(c.loan)} at ${(c.rate * 100).toFixed(2)}%` : ' · paid off'} · equity <b>${$(c.value - (c.loan || 0))}</b></p><label class="small">Condition ${c.condition}%</label>${meter(c.condition, { tone: c.condition < 45 ? 'bad' : 'good' })}<p class="small muted">${esc(H.HOODS[c.hood].vibe)}</p>`;
        return {
            street: '<p>No address, no locker, no door. Job hunting is much harder (most employers never call back), you get sick more, and things get stolen. The library, community meals and housing programs are your way out.</p>',
            car: `<p>Your car is your home${c.vanLevel ? ` (build-out level ${c.vanLevel}/3)` : ''}. Cheap, sometimes beautiful, often cold. Lose the car and you lose your home.</p>`,
            couch: `<p>On ${esc(c.host || 'a friend')}'s couch until month ${c.until}. ${c.until - s.month <= 1 ? '<b>Time\'s nearly up.</b>' : `${c.until - s.month} months left.`}</p>`,
            parents: `<p>Back in your old room. ${c.chip ? `You chip in ${$(c.chip)}/mo.` : 'Rent-free.'} Close to family, a little short on privacy.</p>`,
            castle: '<p>The royal castle. The crown pays for everything. You couldn\'t sell it if you wanted to.</p>',
            program: '<p>A small supportive-housing one-bedroom. Rent is capped at 30% of your income (max $450), and a caseworker checks in.</p>'
        }[c.kind] || '';
    };
    V.homeCard = (s) => {
        if (!adult(s) || s.dead) return '';
        H.ensure(s);
        const c = H.where(s), h = H.state(s), acts = H.actsFor(s), used = (s.monthly && s.monthly.homeActs) || 0, left = H.actsMax(s) - used;
        const monthly = costLine(s);
        const menu = acts.map(a => btn('home-act', `${a.icon} ${a.name}`, { arg: a.id, small: true, disabled: left <= 0 })).join('');
        const others = h.owned.filter(p => !(c && c.kind === 'owned' && c.id === p.id)).map(p => {
            const T = H.TYPES[p.type], k = H.ownCosts(p);
            const status = p.listed ? `🪧 For sale (about ${Math.max(0, p.listed.months - (s.month - p.listed.since))} mo left)` : p.tenant ? `🔑 Rented to ${esc(p.tenant.name)} at ${$(p.tenant.rent)}/mo` : '🕸️ Empty';
            return `<div class="shop-item"><div class="shop-icon">${T.icon}</div><div class="shop-info"><strong>${esc(p.addr)}</strong><small>${p.beds}-bed ${esc(T.name.toLowerCase())}, ${esc(H.HOODS[p.hood].name)} · worth ${$(p.value)}${p.loan > 0 ? ` · owes ${$(p.loan)}` : ''} · costs ${$(k.mortgage + k.tax + k.upkeep)}/mo<br>${status}</small></div>
                <div class="row wrap">${btn('home-move', 'Move in', { arg: 'own:' + p.id, small: true, kind: 'ghost' })}${p.tenant ? btn('home-tenant-out', 'End lease', { arg: p.id, small: true, kind: 'ghost' }) : btn('home-rentout', 'Rent it out', { arg: p.id, small: true, kind: 'ghost', disabled: !!p.listed })}${p.listed ? btn('home-unlist', 'Take off market', { arg: p.id, small: true, kind: 'ghost' }) : btn('home-sell', 'Sell', { arg: p.id, small: true, kind: 'ghost' })}</div></div>`;
        }).join('');
        const castle = c && c.kind !== 'castle' && BG.highlife && BG.highlife.castle && BG.highlife.castle(s) && !(s.royalty && (s.royalty.stripped || s.royalty.exiled)) ? btn('home-move', '🏰 Move back to the castle', { arg: 'castle', small: true, kind: 'ghost' }) : '';
        const late = h.late ? `<p class="neg small">⚠️ ${c.kind === 'owned' ? `${h.late} missed mortgage payment${h.late > 1 ? 's' : ''}: four and the bank forecloses.` : `Rent is ${h.late} month${h.late > 1 ? 's' : ''} late: three and you're evicted.`}</p>` : '';
        return card(`🏠 Where you live`, `<h3 class="sub">${esc(H.label(c))}</h3>${placeInfo(s, c)}${late}
            <p class="small">Housing costs: <b>${monthly < 0 ? '−' : ''}${$(Math.abs(monthly))}/mo</b>${h.owned.length ? ` · equity in your homes: <b>${$(H.equity(s))}</b>` : ''} · mortgage rates today: ${(H.mortgageRate(s) * 100).toFixed(2)}%</p>
            <h4 class="sub">🛋️ At home <small>(${left} of ${H.actsMax(s)} left this month${BG.energy ? BG.energy.tag(s) : ''})</small></h4><div class="row wrap">${menu || '<span class="muted small">Nothing to do here.</span>'}</div>
            ${others ? `<h4 class="sub">🏘️ Your other properties</h4><div class="shop">${others}</div>` : ''}
            <div class="row wrap">${btn('home-find', '🔑 Find a new place', { kind: 'primary', small: true })}${castle}</div>`);
    };

    // ---- Find a place popup --------------------------------------------------------------------------------
    const opt = (v, label, sub, dis) => `<label class="option${dis ? ' locked' : ''}"><input type="radio" name="pick" value="${esc(v)}" ${dis ? 'disabled' : ''}><span>${label}${sub ? ` <small class="muted">${sub}</small>` : ''}</span></label>`;
    H.findBody = (s) => {
        const L = H.listings(s), c = H.cur(s) || {};
        const rentals = L.filter(p => !p.forSale).sort((a, b) => a.rent - b.rent).map(p => {
            const ok = H.canRent(s, p), T = H.TYPES[p.type];
            return opt('rent:' + p.id, `${T.icon} ${p.beds}-bed ${esc(T.name.toLowerCase())}, ${esc(H.HOODS[p.hood].name)} · <b>${$(p.rent)}/mo</b>`, `${esc(p.addr)} · condition ${p.condition}% · ${p.pets ? 'pets OK' : 'no pets'} · deposit ${$(p.rent)}${ok.ok ? (ok.how === 'cosigner' ? ' · needs a parent to co-sign' : '') : ' · ❌ you won\'t be approved'}`);
        }).join('');
        const sales = L.filter(p => p.forSale).sort((a, b) => a.price - b.price).map(p => {
            const T = H.TYPES[p.type], q = H.buyQuote(s, p, 0.2);
            return opt('buy:' + p.id, `${T.icon} ${p.beds}-bed ${esc(T.name.toLowerCase())}, ${esc(H.HOODS[p.hood].name)} · <b>${$(p.price)}</b>`, `${esc(p.addr)} · condition ${p.condition}% · 20% down: ${$(q.due)} cash today, about ${$(q.monthly)}/mo all-in`);
        }).join('');
        const par = (s.family && s.family.parents || []).filter(p => p.alive);
        const castleOk = BG.highlife && BG.highlife.castle && BG.highlife.castle(s) && !(s.royalty && (s.royalty.stripped || s.royalty.exiled));
        const other = [
            castleOk && c.kind !== 'castle' ? opt('castle', '🏰 Move back to the castle', 'Free. The crown pays.') : '',
            c.kind !== 'parents' ? opt('parents', `🏠 Move back in with your parents`, par.length ? 'Free or cheap. They have to say yes.' : 'Your parents are gone.', !par.length) : '',
            c.kind !== 'couch' ? opt('couch', '🛋️ Crash on a friend\'s couch', '$150/mo for groceries, up to 6 months. Needs friends (social life).') : '',
            c.kind !== 'car' ? opt('car', '🚐 Live in your car', H.hasCar(s) ? 'About $180/mo for gas and a gym pass to shower.' : 'You need a car first.', !H.hasCar(s)) : '',
            c.kind !== 'street' ? opt('street', '🎒 Give up your place (no fixed address)', 'Costs almost nothing. Costs almost everything else.') : ''
        ].join('');
        return `<p class="small muted">New listings come up every few months. Renting: landlords want income of 2.5× the rent (or a year of rent saved, or a parent to co-sign). Buying: 3% closing costs, and the bank caps your mortgage payments at 40% of household income. Moving out of a home you own keeps it: sell it or rent it out from the Home tab.</p>
            <h4 class="sub">🔑 For rent</h4><div class="options">${rentals}</div>
            <h4 class="sub">🏡 For sale</h4><div class="options">${sales}</div>
            <label class="field"><span>Down payment (if buying)</span><select name="down"><option value="0.2">20% down (standard)</option><option value="0.1">10% down (higher rate)</option><option value="0.05">5% down (higher rate)</option><option value="cash">Pay in cash</option></select></label>
            <h4 class="sub">🧭 Other options</h4><div class="options">${other}</div>`;
    };
    H.openFind = async (s) => {
        const r = await BG.ui.dialog({ title: '🔑 Find a place to live', eyebrow: `Now: ${H.label(H.where(s))}`, wide: true, dismissValue: 'cancel', body: H.findBody(s),
            buttons: [{ label: 'Cancel', value: 'cancel' }, { label: '🔄 See new listings ($0)', value: 'refresh' }, { label: 'Move', value: 'ok', kind: 'primary' }] });
        if (r.value === 'refresh') { H.listings(s, true); return H.openFind(s); }
        if (r.value !== 'ok' || !r.form.pick) return false;
        const [kind, id] = r.form.pick.split(':');
        if (kind === 'rent') return H.rent(s, id);
        if (kind === 'buy') {
            const p = H.listings(s).find(x => x.id === id), q = p && H.buyQuote(s, p, r.form.down);
            if (!p) return false;
            const ok = await BG.ui.confirm(`Buy ${p.addr}?`, `${$(p.price)}. ${q.loan ? `${$(q.dp)} down + ${$(q.closing)} closing costs = ${$(q.due)} today. Mortgage ${$(q.loan)} at ${(q.rate * 100).toFixed(2)}%: ${$(q.payment)}/mo, about ${$(q.monthly)}/mo with tax, upkeep and utilities.` : `${$(q.due)} cash including closing costs. About ${$(q.monthly)}/mo in tax, upkeep and utilities.`}`, 'Buy it');
            return ok ? H.buy(s, id, r.form.down) : false;
        }
        if (['parents', 'couch', 'car', 'street', 'castle'].includes(kind)) {
            if (kind === 'street' && !(await BG.ui.confirm('Give up your place?', 'You\'ll have no fixed address. It is very hard to get back from.', 'Do it', 'danger'))) return false;
            return H.moveTo(s, kind);
        }
        return false;
    };

    // ---- Wiring ---------------------------------------------------------------------------------------------
    const home = V.home;
    V.home = (s) => { const h = home(s); if (!adult(s) || s.dead) return h; const i = h.indexOf('</section>'); const extra = V.homeCard(s); return i < 0 ? h + extra : h.slice(0, i + 10) + extra + h.slice(i + 10); };
    const S = () => BG.state.current;
    const add = BG.actions && BG.actions.add ? BG.actions.add : () => { };
    add('home-act', (id) => H.act(S(), id));
    add('home-find', () => H.openFind(S()));
    add('home-move', (k) => H.moveTo(S(), k));
    add('home-sell', async (id) => { const p = H.state(S()).owned.find(x => x.id === id); if (p && await BG.ui.confirm(`Sell ${p.addr}?`, `Worth about ${$(p.value)}. Agents take 6%, the mortgage gets paid off, and it takes 1-3 months to sell.`, 'List it')) return H.list(S(), id); return false; });
    add('home-unlist', (id) => H.unlist(S(), id));
    add('home-rentout', (id) => H.rentOut(S(), id));
    add('home-tenant-out', (id) => H.evictTenant(S(), id));
})(window.BG = window.BG || {});
