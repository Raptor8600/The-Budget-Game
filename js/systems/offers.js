/* Offers to buy your startup: Decline and Decide later now mean different things.
   - DECLINE: the buyer walks away and word gets around that you're not selling. No new unsolicited offers
     for about 6 months (unless you put the company up for sale), and your team is fired up (+3 traction).
     Sometimes (1 in 5) the same buyer comes back 2-4 months later with a higher price.
   - DECIDE LATER: the offer stays open until the end of next month (the deadline is shown). While it sits,
     the buyer may sweeten it or get cold feet and lower it. Let it run out and they withdraw. */
(function (BG) {
    const U = BG.util, G = BG.game, V = BG.venture;
    const OF = BG.offers = {};
    const $ = U.money;
    OF.COOLDOWN = 6;
    OF.deadline = (o) => o.month + 2;                  // you first see it the month after it arrives; open through the month after that
    OF.monthsLeft = (s, o) => Math.max(0, OF.deadline(o) - s.month);

    // The choices, in plain words (pop-up and Hustle tab).
    OF.explain = (s, o) => `<ul class="plain small">
        <li><b>Decline:</b> they walk away. No new offers for about ${OF.COOLDOWN} months (unless you put ${U.esc(s.venture.name)} up for sale), and your team is fired up (+3 traction). Sometimes a buyer comes back later with more.</li>
        <li><b>Decide later:</b> the offer stays open until the <b>end of ${OF.monthsLeft(s, o) ? 'next' : 'this'} month</b>. While you wait they may raise it, or get cold feet and lower it. If time runs out, they withdraw.</li>
    </ul>`;
    V.declineOffer = (s) => {
        const v = s.venture, o = v && v.offer;
        if (!o) return true;
        v.offer = null;
        s.prompts = s.prompts.filter(p => p.key !== 'venture-offer');
        v.offerCooldown = s.month + OF.COOLDOWN;
        v.traction = U.clamp(v.traction + 3, 0, 100);
        if (U.chance(0.2)) v.comeback = { buyer: o.buyer, price: Math.round(o.price * U.rand(1.15, 1.3) / 1000) * 1000, month: s.month + U.randInt(2, 4) };
        G.note('🙅 Offer declined', `${o.buyer} walked away. Word gets around that ${v.name} isn't for sale: no new offers for about ${OF.COOLDOWN} months, unless you put it up for sale. Your team loved hearing it. (+3 traction)`, 'info');
        return true;
    };

    const tick = V.tick;
    V.tick = (s, ...a) => {
        const v = s.venture, before = v && v.offer;
        const r = tick(s, ...a);
        const now = s.venture;
        if (!now || now !== v) return r;
        // A new unsolicited offer during the cool-down doesn't happen (selling on purpose still works).
        if (now.offer && now.offer !== before && (now.offerCooldown || 0) > s.month && !(now.seeking > 0)) {
            now.offer = null;
            s.prompts = s.prompts.filter(p => p.key !== 'venture-offer');
        }
        // The buyer you turned down comes back with more.
        if (now.comeback && s.month >= now.comeback.month && !now.offer) {
            const c = now.comeback; now.comeback = null;
            now.offer = { price: c.price, buyer: c.buyer, month: s.month, returning: true };
            G.prompt(s, 'venture-offer', {}, 'venture-offer');
        }
        // An offer you're sitting on: it moves, or it runs out.
        if (before && now.offer === before && s.month > before.month && before.drifted !== s.month) {
            before.drifted = s.month;
            if (U.chance(0.35)) { const old = before.price; before.price = Math.round(old * U.rand(1.05, 1.12) / 1000) * 1000; G.note('📈 They raised their offer', `${before.buyer} doesn't want to lose ${now.name}: the offer went from ${$(old)} to ${$(before.price)}. It's open until the end of this month.`, 'good'); }
            else if (U.chance(0.25)) { const old = before.price; before.price = Math.round(old * U.rand(0.85, 0.93) / 1000) * 1000; G.note('📉 They lowered their offer', `${before.buyer} got cold feet while you waited: ${$(old)} → ${$(before.price)}. It's open until the end of this month.`, 'bad'); }
        }
        if (before && !now.offer && !before.returningHandled && now.offer !== before) {
            before.returningHandled = true;
            G.note('⌛ Offer withdrawn', `You took too long: ${before.buyer} withdrew their ${$(before.price)} offer for ${now.name}. Offers may come again later.`, 'info');
        }
        return r;
    };
})(window.BG = window.BG || {});
