/* The clothes store: buy tops (dresses, shirts, hoodies, jackets, suits, tanks...), keep them in your wardrobe,
   and wear any of them from the look editor. Basics (tee, button-up, hoodie...) everyone already has.
   Kids pay from their own cash, unless the item is cheap enough for their family to pick up the bill. */
(function (BG) {
    const U = BG.util, G = BG.game, V = BG.views, AV = BG.av, F = BG.family;
    const { card, esc } = V.helpers;
    const $ = U.money;
    const kid = (s) => s.stage && s.stage !== 'adult';
    // What a family will pay for one top, by bracket (a billionaire's kid gets anything).
    const PARENT_PAYS = { poverty: 0, working: 15, middle: 50, upper: 150, wealthy: 1500, dynasty: 1e9 };
    const CL = BG.closet = {};
    CL.owns = (s, id) => !AV.WEAR[id].price || (s.wardrobe || []).includes(id) || (s.avatar && s.avatar.look && s.avatar.look.wear === id);
    CL.parentPays = (s, price) => kid(s) && s.family && s.family.parents.some(p => p.alive) && price <= (s.family.billionaire ? 1e9 : PARENT_PAYS[s.family.bracket] || 0);
    CL.buy = (s, id) => {
        const w = AV.WEAR[id]; if (!w || CL.owns(s, id)) return false;
        const ctx = AV.ctxFor(s); if (!AV.fits(w, ctx)) { G.note('Not your size', `The ${w.name.toLowerCase()} doesn't come in your size yet.`, 'bad'); return false; }
        const parents = CL.parentPays(s, w.price);
        if (!parents && s.cash < w.price) { G.note('Not enough cash', `The ${w.name.toLowerCase()} costs ${$(w.price)}.`, 'bad'); return false; }
        if (parents) F.spend(s.family, w.price); else s.cash -= w.price;
        s.wardrobe = [...new Set([...(s.wardrobe || []), id])];
        // It goes in your wardrobe; you choose when to put it on (Wear).
        s.styled = true;
        G.adjust(s, 'happiness', w.price >= 1000 ? 5 : w.price >= 200 ? 3 : 2);
        if (w.price >= 600 && !kid(s)) G.adjust(s, 'prestige', 1);
        G.note(`🛍️ New ${w.name.toLowerCase()}`, `${parents ? `Your family paid (${$(w.price)}).` : `${$(w.price)}.`} It's in your wardrobe: press Wear to put it on.`, 'good');
        return true;
    };
    CL.wear = (s, id) => {
        if (!AV.WEAR[id] || !CL.owns(s, id)) return false;
        const ctx = AV.ctxFor(s), look = AV.ensure(s.avatar, ctx.age); look.wear = id; AV.sanitize(look, ctx);
        s.avatar.look = look; return true;
    };
    CL.card = (s) => {
        if (!s.avatar) return '';
        const ctx = AV.ctxFor(s), look = AV.ensure(s.avatar, ctx.age), st = ctx.stage;
        const items = Object.entries(AV.WEAR).filter(([, w]) => AV.fits(w, ctx));
        const sections = Object.entries(AV.WEAR_CATS).map(([cat, label]) => {
            const rows = items.filter(([, w]) => w.cat === cat).map(([id, w]) => {
                const own = CL.owns(s, id), on = look.wear === id, fam = !own && CL.parentPays(s, w.price);
                const prev = AV.svg({ ...s.avatar, look: { ...look, wear: id } }, { age: ctx.age });
                const act = on ? '<span class="pill good">Wearing</span>' : own ? `<button type="button" class="btn sm" data-action="cl-wear" data-arg="${id}">Wear</button>` : `<button type="button" class="btn sm ${fam ? 'primary' : ''}" data-action="cl-buy" data-arg="${id}" ${!fam && s.cash < w.price ? 'disabled' : ''}>${fam ? 'Ask for it' : `Buy ${$(w.price)}`}</button>`;
                return `<div class="shop-item"><div class="avatar cl-prev" aria-hidden="true">${prev}</div><div class="shop-info"><strong>${esc(w.name)}</strong><small>${!w.price ? 'Basic (you have it)' : own ? 'In your wardrobe' : fam ? `${$(w.price)} · your family will pay` : $(w.price)}</small></div><div class="col">${act}</div></div>`;
            }).join('');
            return rows ? `<h4 class="sub">${label}</h4><div class="shop">${rows}</div>` : '';
        }).join('');
        const owned = items.filter(([id, w]) => w.price && CL.owns(s, id)).length, buyable = items.filter(([, w]) => w.price).length;
        return card('🛍️ Clothes store', `<details class="club-details"><summary>Tops, dresses, jackets, suits, pajamas, onesies and costumes <small>(${owned}/${buyable} owned · outfit color is picked in your look)</small></summary>${sections}</details>`);
    };
    const looks = V.looksCard;
    V.looksCard = (s) => { const h = looks(s); return h + (s.lookPending ? '' : CL.card(s)); };
    if (BG.actions && BG.actions.add) {
        BG.actions.add('cl-buy', (id) => CL.buy(BG.state.current, id));
        BG.actions.add('cl-wear', (id) => CL.wear(BG.state.current, id));
    }
    // A new life keeps the top picked at setup (even a fancy one) in its wardrobe.
    const apply = AV.applySetup;
    AV.applySetup = (s, form) => { apply(s, form); const w = s.avatar && s.avatar.look && s.avatar.look.wear; if (w && AV.WEAR[w] && AV.WEAR[w].price) s.wardrobe = [...new Set([...(s.wardrobe || []), w])]; };
})(window.BG = window.BG || {});
