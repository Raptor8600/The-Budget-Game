/* Siblings, one at a time.
   - Adopted siblings: some families adopt (a sibling can be adopted at birth, or join the family later at
     any age from foster care). They don't share your genes or looks. If you were adopted, your parents'
     own kids are biological siblings to each other but not to you.
   - Every sibling has their own relationship with you, from "can't stand each other" to "best friends".
     On the Family tab each one has their own buttons: hang out, help with homework or ask for advice
     (depending on who's older), stick up for them, prank them, or tell on them. Each costs one of your
     moves for the month, like everything else you do as a kid.
   - Relationships drift on their own: a favorite sibling breeds rivalry, close siblings look out for you.
   - "Play with your sibling" in the Home menu is gone; family game night took its place. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, KL = BG.kidlife, F = BG.family, CH = BG.childhood, V = BG.views;
    const SB = BG.siblings = {};
    const age = (s) => U.age(s.month, s);
    const kid = (s) => s.stage === 'child';
    const word = (x) => (x.sex === 'girl' ? 'sister' : 'brother');

    SB.label = (c) => c >= 85 ? '💞 Best friends' : c >= 65 ? '😊 Close' : c >= 45 ? '🙂 Fine' : c >= 25 ? '😤 Rivals' : '🙅 Can\'t stand each other';
    const bump = (x, n) => { x.close = U.clamp((x.close ?? 55) + n, 0, 100); };

    // ---- Adopted siblings -------------------------------------------------------------------------------------
    // When siblings are made, a few are adopted.
    const make = KL.makeSiblings;
    KL.makeSiblings = (s, n, ...r) => {
        const out = make(s, n, ...r);
        for (const x of s.siblings || []) if (x.adopted == null) x.adopted = U.chance(0.05);
        return out;
    };
    // Now and then a family adopts a kid who's already a few years old.
    SB.adoptTick = (s) => {
        const f = s.family; if (!f || !kid(s) || f.futureSibs === 'none' || (f.love ?? 60) < 55 || f.bracket === 'poverty') return;
        if (!f.together || (s.siblings || []).length >= 4 || !U.chance(f.futureSibs === 'more' ? 0.002 : 0.0007)) return;
        const sex = U.pick(['girl', 'boy']), years = U.randInt(1, 10);
        const x = { id: U.uid(), name: KL.sibName(s, sex), sex, gap: years - age(s), job: 'Student', close: U.randInt(30, 55), last: f.last, adopted: true, joined: s.month };
        if (x.gap === 0) x.gap = -1;
        (s.siblings = s.siblings || []).push(x);
        G.adjust(s, 'happiness', 4);
        G.note('🏡 A new sibling', `Your parents are adopting ${x.name}, ${years} years old, from foster care. ${x.name} showed up with one backpack and didn't say much the first week. You're a ${x.gap < 0 ? 'big' : 'little'} ${['Female', 'Trans MTF'].includes((s.identity || {}).gender) ? 'sister' : ['Male', 'Trans FTM'].includes((s.identity || {}).gender) ? 'brother' : 'sibling'} now${x.gap < 0 ? '' : ' again'}.`, 'good');
    };

    // ---- One-on-one ---------------------------------------------------------------------------------------------
    SB.can = (s, x, what) => {
        const a = age(s), b = KL.sibAge(s, x), older = b > a;
        if (b < 1 || a < 2) return false;
        if (what === 'hang') return true;
        if (what === 'help') return !older && a >= 7 && b >= 5 && b <= 17;
        if (what === 'advice') return older && a >= 8;
        if (what === 'defend') return a >= 6 && b >= 5 && b <= 17;
        if (what === 'prank') return a >= 4;
        if (what === 'tattle') return a >= 4 && b >= 3;
        return false;
    };
    SB.do = (s, key) => {
        const [id, what] = String(key).split(':'), x = (s.siblings || []).find(y => y.id === id), k = s.kid;
        if (!x || !k || !kid(s) || !SB.can(s, x, what)) return false;
        if (CH.movesLeft(s) <= 0) { G.note('That\'s enough for this month', 'Try again next month.', 'bad'); return false; }
        s.monthly.child = (s.monthly.child || 0) + 1;
        const b = KL.sibAge(s, x), w = word(x), little = b < age(s), cl = x.close ?? 55;
        const sk = (n, v) => { if (k.skills) k.skills[n] = U.clamp((k.skills[n] || 0) + v, 0, 100); };
        if (what === 'hang') {
            bump(x, cl < 25 ? 3 : 6); G.adjust(s, 'happiness', 4);
            return G.note(`👫 You and ${x.name}`, cl < 25 ? `You tried. ${x.name} put headphones on ten minutes in. Still, it's a start.` : little ? U.pick([`You built a blanket fort with your little ${w}. ${x.name} declared it a country.`, `You let ${x.name} pick the movie. It was the same movie as last time.`, `You taught ${x.name} a card game and lost on purpose. Mostly on purpose.`]) : U.pick([`${x.name} let you hang out with ${x.name}'s friends. You played it cool.`, `You and ${x.name} stayed up way too late talking.`, `${x.name} drove you to get milkshakes. Windows down, music up.`]), 'good');
        }
        if (what === 'help') {
            bump(x, 7); sk('smarts', 0.6); if (x.behave != null) x.behave += 4;
            return G.note(`📚 Homework with ${x.name}`, `You helped ${x.name} with ${b < 9 ? 'spelling words' : b < 13 ? 'long division' : 'algebra'}. Explaining it made it click for you too.`, 'good');
        }
        if (what === 'advice') {
            bump(x, 5); sk('social', 0.8); G.adjust(s, 'happiness', 2);
            return G.note(`🗣️ Advice from ${x.name}`, cl >= 45 ? U.pick([`${x.name} told you exactly which teachers to avoid. Priceless.`, `You asked ${x.name} about a friend problem. ${x.name}'s advice was annoyingly good.`, `${x.name} said "everybody feels like that at your age." It helped more than you expected.`]) : `${x.name} said "figure it out yourself." Then, an hour later, texted you actual advice.`, 'good');
        }
        if (what === 'defend') {
            bump(x, 10); G.adjust(s, 'happiness', 3);
            if (U.chance(0.25)) { k.trouble = U.clamp(k.trouble + 4, 0, 100); return G.note(`🛡️ You stuck up for ${x.name}`, `Someone was picking on ${x.name}, so you stepped in. You got detention. ${x.name} saved you the good seat at dinner for a week.`, 'info'); }
            return G.note(`🛡️ You stuck up for ${x.name}`, `A kid was giving ${x.name} a hard time. You said one sentence and it stopped. ${x.name} won't forget it.`, 'good');
        }
        if (what === 'prank') {
            G.adjust(s, 'happiness', 4);
            if (cl >= 60 && U.chance(0.6)) { bump(x, 2); return G.note(`😈 Pranked ${x.name}`, `Plastic wrap on ${x.name}'s door. ${x.name} laughed, then swore revenge. A war has begun.`, 'good'); }
            const caught = U.chance(0.35); bump(x, -6); if (caught) { k.trouble = U.clamp(k.trouble + 3, 0, 100); if (s.family) F.adjustBond(s, -1); }
            return G.note(`😈 Pranked ${x.name}`, `Salt in ${x.name}'s cereal. ${x.name} was NOT amused${caught ? ', and your parents heard about it' : ''}.`, 'info');
        }
        if (what === 'tattle') {
            bump(x, -10); if (s.family) F.adjustBond(s, 1); if (x.behave != null) x.behave -= 6;
            return G.note(`🙊 You told on ${x.name}`, U.pick([`${x.name} got grounded. ${x.name} knows it was you.`, `Your parents thanked you. ${x.name} hasn't spoken to you since.`, `It worked. ${x.name} lost phone privileges. You lost a little sibling trust.`]), 'info');
        }
        return false;
    };
    if (BG.actions && BG.actions.add) BG.actions.add('sib-do', (k) => SB.do(BG.state.current, k));
    SB.buttons = (s, x) => {
        if (!kid(s) || !V || !V.helpers || KL.sibAge(s, x) < 1) return '';
        const { btn } = V.helpers, none = CH.movesLeft(s) <= 0;
        const b = (what, label) => (SB.can(s, x, what) ? btn('sib-do', label, { arg: `${x.id}:${what}`, small: true, kind: 'ghost', disabled: none }) : '');
        return `<div class="row wrap">${b('hang', '🤝 Hang out')}${b('help', '📚 Help with homework')}${b('advice', '🗣️ Ask for advice')}${b('defend', '🛡️ Stick up for')}${b('prank', '😈 Prank')}${b('tattle', '🙊 Tell on')}</div>`;
    };

    // ---- Drift ------------------------------------------------------------------------------------------------
    SB.tick = (s) => {
        const f = s.family; if (!f || !kid(s)) return;
        for (const x of KL.bornSibs(s)) {
            if (x.alive === false || KL.sibAge(s, x) < 1) continue;
            x.close = x.close ?? 55;
            x.close = U.clamp(x.close + (55 - x.close) * 0.01 + U.gauss() * 0.6 + (f.favorite === x.id ? -0.3 : f.favorite === 'me' ? -0.15 : 0), 0, 100);
            if (x.close >= 80 && U.chance(0.015)) G.note(`💞 ${x.name}`, U.pick([`${x.name} covered for you when you got home late. You owe ${x.name} one.`, `${x.name} split birthday money with you "because."`, `You and ${x.name} have a secret handshake. It has 14 steps.`]), 'good');
            else if (x.close < 25 && U.chance(0.02)) { G.adjust(s, 'happiness', -2); G.note(`😤 ${x.name}`, U.pick([`${x.name} read your diary out loud at dinner.`, `You and ${x.name} fought over the front seat. Nobody won. You both ended up in the back.`, `${x.name} "accidentally" broke your favorite thing.`]), 'bad'); }
            if (x.adopted && x.joined && s.month - x.joined === 12) G.note(`🏡 ${x.name}'s first year`, `It's been a year since ${x.name} joined the family. ${x.name} laughs at dinner now. You hadn't noticed when that started.`, 'good');
        }
    };
    { const ft = F.tick; F.tick = (s, ...r) => { const out = ft(s, ...r); try { SB.adoptTick(s); SB.tick(s); } catch (e) { console.error('siblings', e); } return out; }; }

    // ---- Home menu: replace "Play with your sibling" with family game night --------------------------------------
    if (D.CHILD_ACTIONS) {
        const i = D.CHILD_ACTIONS.findIndex(a => a.id === 'sibling');
        const night = { id: 'gamenight', icon: '🎲', label: 'Ask for a family game night', age: [4, 17], kind: 'bond' };
        if (i >= 0) D.CHILD_ACTIONS.splice(i, 1, night); else D.CHILD_ACTIONS.push(night);
    }
    const act = CH.act;
    CH.act = (s, id, ...r) => {
        if (id !== 'gamenight') return act(s, id, ...r);
        const f = s.family;
        if (!f || !f.parents.some(p => p.alive)) { G.note('🎲 Game night', 'There\'s nobody to play with right now.', 'info'); return false; }
        if (CH.movesLeft(s) <= 0) { G.note('That\'s enough for this month', 'Try again next month.', 'bad'); return false; }
        s.monthly.child = (s.monthly.child || 0) + 1;
        const yes = U.chance(0.35 + (f.love ?? 60) / 140 - (f.hardship || 0) * 0.08);
        if (!yes) { G.note('🎲 Game night', U.pick(['"Not tonight, sweetie. Long day."', 'Everyone was "too tired." Everyone was on their phones.']), 'info'); return true; }
        F.adjustBond(s, 3); G.adjust(s, 'happiness', 6);
        const sibs = KL.bornSibs(s).filter(x => KL.sibAge(s, x) >= 3); sibs.forEach(x => bump(x, 3));
        G.note('🎲 Family game night', `${U.pick(['Monopoly. It ended in a lawsuit-level argument over Boardwalk.', 'Charades: your parent acted out a movie nobody under 40 has seen.', 'Uno. Someone stacked four +4s and the table erupted.', 'A 1,000-piece puzzle. You found the last edge piece under the couch.'])}${sibs.length ? ` Even ${sibs.map(x => x.name).join(' and ')} put ${sibs.length > 1 ? 'their' : 'the'} phone${sibs.length > 1 ? 's' : ''} down.` : ''}`, 'good');
        return true;
    };
})(window.BG = window.BG || {});
