/* Growing up, part three: who you hang out with, how your parents pick favorites, and foster care.
   - Friends and your standing at school: every friend has their own standing (popular, normal, a loner).
     Being close to popular kids pulls your popularity up; being close to kids nobody likes pulls it down.
     Friends' personalities rub off too: wild friends get you into trouble, smart ones get you studying.
   - Favorites: parents with more than one kid have a style. "Everyone is equal" (strictly fair),
     "the favorite no matter what" (one kid, for reasons nobody can explain, forever), or "conditional"
     (whoever's behaving best right now: good grades and no trouble can win it, trouble can lose it).
   - Foster care: a kid who's constantly in serious trouble, with cold or harsh parents, can be handed
     over to the state. Foster homes differ (a kind foster parent, a strict one, a group home), kids
     get moved around, and anyone still in care at 18 ages out with a small state stipend.
   - Adoption: almost every adoptive family loves their kid exactly like their own. Rarely, and mostly
     when the parents weren't very loving people to begin with, an adoptive kid gets treated worse than
     the family's other kids. The game says plainly that it's these particular parents, not adoption. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, KL = BG.kidlife, F = BG.family, FR = BG.friends, CH = BG.childhood;
    const KW = BG.kidworld = {};
    const age = (s) => U.age(s.month, s);
    const kid = (s) => s.stage === 'child';
    const sibs = (s) => (KL.bornSibs ? KL.bornSibs(s) : []);

    // ---- Friends and your standing -----------------------------------------------------------------------
    const UP = ['bold', 'funny', 'sporty', 'flirty', 'wild'], DOWN = ['shy', 'nerdy', 'moody', 'dramatic'];
    KW.ensureFriend = (f) => {
        if (!f || f.pop != null) return f;
        const t = f.traits || [f.vibe];
        f.pop = U.clamp(Math.round(45 + U.gauss() * 18 + t.filter(x => UP.includes(x)).length * 8 - t.filter(x => DOWN.includes(x)).length * 8), 3, 97);
        return f;
    };
    KW.standing = (f) => f.pop >= 75 ? '🔥 popular' : f.pop >= 55 ? 'well liked' : f.pop >= 30 ? null : '🥀 a loner';
    if (FR) {
        const ens = FR.ensure; FR.ensure = (s, f, ...r) => KW.ensureFriend(ens(s, f, ...r));
        const sub = FR.sub; FR.sub = (s, f, ...r) => { const out = sub(s, f, ...r); const st = s.stage !== 'adult' && f.alive !== false && KW.standing(KW.ensureFriend(f)); return st ? `${out} · ${U.esc(st)} at school` : out; };
    }
    // How much your friends move your popularity (about -8 to +10 at the extremes).
    KW.friendPull = (s) => {
        const fr = ((s.kid && s.kid.friends) || []).filter(f => f.alive !== false && !f.away).map(KW.ensureFriend);
        if (!fr.length) return 0;
        const w = fr.reduce((a, f) => a + (f.close || 40) / 100, 0);
        const avg = fr.reduce((a, f) => a + (f.close || 40) / 100 * (f.pop - 45), 0) / w;
        return U.clamp(avg * 0.28 * Math.min(1, fr.length / 3), -8, 10);
    };
    KW.friendTick = (s) => {
        const k = s.kid; if (!k || age(s) < 6) return;
        const pull = KW.friendPull(s);
        k.popularity = U.clamp(k.popularity + pull * 0.08, 0, 100);
        // Friends drift too, and their personalities rub off.
        for (const f of k.friends || []) {
            if (f.alive === false) continue; KW.ensureFriend(f);
            f.pop = U.clamp(f.pop + U.gauss() * 0.8 + (k.popularity - f.pop) * 0.004 * (f.close || 40) / 50, 3, 97);
            const t = f.traits || [f.vibe], close = (f.close || 40) >= 55;
            if (!close) continue;
            if (t.includes('wild')) k.trouble = U.clamp(k.trouble + 0.25, 0, 100);
            if (t.includes('smart') || t.includes('nerdy') || t.includes('ambitious')) k.studied = (k.studied || 0) + 0.08;
            if (t.includes('sporty') && k.skills) k.skills.athletic = U.clamp(k.skills.athletic + 0.04, 0, 100);
            if (t.includes('kind') || t.includes('caring')) G.adjust(s, 'happiness', U.chance(0.2) ? 1 : 0);
        }
        // Now and then, the social math shows.
        const best = [...(k.friends || [])].filter(f => f.alive !== false && !f.away).sort((a, b) => b.close - a.close)[0];
        if (best && U.chance(0.025)) {
            KW.ensureFriend(best);
            if (best.pop >= 75) { k.popularity = U.clamp(k.popularity + 2, 0, 100); G.note('🎉 Plus one', `${best.name} got you into a party you never would have been invited to. People who never talked to you said hi in the hall Monday.`, 'good'); }
            else if (best.pop < 30 && k.popularity >= 45) { k.popularity = U.clamp(k.popularity - 2, 0, 100); best.close = Math.min(100, best.close + 3); G.note('🙄 Who you sit with', `Some kids made fun of you for hanging out with ${best.name}. You sat with ${best.name} anyway. ${best.name} noticed.`, 'info'); }
            else if (best.pop < 30) { G.note('🫂 Your people', `You and ${best.name} aren't popular, but you have a running joke nobody else gets. That counts for a lot.`, 'good'); }
        }
    };

    // ---- Favorites ---------------------------------------------------------------------------------------------
    KW.STYLES = {
        equal: { icon: '⚖️', name: 'Everyone is equal', text: 'Your parents are strict about fairness. Same-size slices, same curfew, same everything.' },
        fixed: { icon: '⭐', name: 'A favorite, no matter what', text: 'One kid is the favorite, and nothing anyone does will change it.' },
        conditional: { icon: '📈', name: 'Favorite depends on behavior', text: 'Whoever is behaving best right now gets the special treatment. It can change.' }
    };
    KW.REASONS = ['for reasons nobody can explain', 'because they\'re the baby of the family', 'because they were the first', 'because they "look just like Grandma"', 'because they like the same team', 'since the day they were born'];
    KW.myScore = (s) => { const k = s.kid; return (k.gpa || 2.5) * 15 + (60 - (k.trouble || 0) * 0.6) + (F.bond(s) - 50) / 5 + Math.min(10, k.chores || 0); };
    KW.sibScore = (x) => (x.behave = x.behave ?? U.randInt(60, 105));
    KW.favTick = (s) => {
        const f = s.family; if (!f || !kid(s) || age(s) < 4) return;
        const list = sibs(s); if (!list.length) return;
        // Pick a style once.
        if (!f.favStyle) {
            if (f.forceFav) f.favStyle = 'fixed';
            else if (f.coldToYou) f.favStyle = 'fixed';
            else { const love = f.love ?? 60; f.favStyle = U.weighted([['equal', 25 + (love - 50) / 2], ['fixed', 32], ['conditional', 38]]); }
            if (f.favStyle === 'equal') f.favorite = 'none';
            if (f.favStyle === 'fixed' && (!f.favorite || f.favorite === 'none')) f.favorite = f.forceFav ? 'me' : f.coldToYou ? U.pick(list).id : U.chance(1 / (1 + list.length)) ? 'me' : U.pick(list).id;
            if (f.favStyle === 'fixed') f.favWhy = U.pick(KW.REASONS);
            if (f.favStyle === 'conditional') f.favorite = null;
            const S = KW.STYLES[f.favStyle], fav = list.find(x => x.id === f.favorite);
            G.note(`${S.icon} How your parents play favorites`, f.favStyle === 'fixed' ? (f.favorite === 'me' ? `Nobody says it out loud, but everyone knows: you're the favorite, ${f.favWhy}.` : `Nobody says it out loud, but everyone knows: ${fav ? fav.name : 'your sibling'} is the favorite, ${f.favWhy}.`) : S.text, f.favorite === 'me' || f.favStyle !== 'fixed' ? 'info' : 'bad');
        }
        if (f.forceFav) { f.favStyle = 'fixed'; f.favorite = 'me'; }
        if (f.favStyle === 'equal') { f.favorite = 'none'; if (U.chance(0.01)) G.note('⚖️ Fair is fair', U.pick(['You complained your sibling got more. Your parent got out a measuring cup.', 'Two kids, two identical birthday budgets, down to the dollar.', 'Your parents split the last cookie with a knife and a ruler.']), 'info'); return; }
        if (f.favStyle === 'conditional') {
            for (const x of list) x.behave = U.clamp(KW.sibScore(x) + U.gauss() * 2.5, 30, 130);
            if (s.month % 3 === 0) {
                const me = KW.myScore(s), top = list.reduce((a, x) => (x.behave > a.behave ? x : a), list[0]);
                const want = me > top.behave + 3 ? 'me' : top.behave > me + 3 ? top.id : f.favorite;
                if (want && want !== f.favorite) {
                    const was = f.favorite; f.favorite = want;
                    if (want === 'me') { G.adjust(s, 'happiness', 4); G.note('🌟 The golden child (for now)', 'Good grades and staying out of trouble: your parents keep bragging about you to everyone. Enjoy it while it lasts.', 'good'); }
                    else if (was === 'me') { G.adjust(s, 'happiness', -4); G.note('📉 Lost the crown', `After your last few months, ${top.name} is the golden child now. Your parents didn't say it. They didn't have to.`, 'bad'); }
                    else G.note('🔄 New favorite', `${top.name} is on a roll and your parents can't stop talking about it.`, 'info');
                }
            }
        }
        // Effects (same as before): the favorite gets warmth and money; the others feel it.
        if (f.favorite === 'me') { F.adjustBond(s, 0.25); return; }
        const fav = list.find(x => x.id === f.favorite); if (!fav) return;
        F.adjustBond(s, f.favStyle === 'conditional' ? -0.08 : -0.15);
        if (U.chance(0.025)) { G.adjust(s, 'happiness', -3); G.note('😔 Second best', U.pick([`${fav.name} got the bigger room. Again.`, `Your parents missed your recital for ${fav.name}'s game.`, `"Why can't you be more like ${fav.name}?"`]), 'bad'); }
    };
    KL.favTick = KW.favTick;
    const favText = KL.favText;
    KL.favText = (s) => {
        const f = s.family; if (!f || !f.favStyle) return favText(s);
        const S = KW.STYLES[f.favStyle], fav = sibs(s).find(x => x.id === f.favorite);
        const who = f.favorite === 'me' ? 'You\'re the favorite' : fav ? `${fav.name} is the favorite` : f.favStyle === 'conditional' ? 'Nobody\'s the favorite right now' : '';
        return `${S.icon} ${S.name}${f.favStyle === 'equal' ? '' : `: ${who}${f.favStyle === 'fixed' && f.favWhy ? `, ${f.favWhy}` : ''}`}.${f.favStyle === 'conditional' && f.favorite !== 'me' ? ' Good grades and no trouble could change that.' : ''}`;
    };

    // ---- Foster care -------------------------------------------------------------------------------------------
    KW.HOMES = {
        kind: { icon: '🏡', name: 'with a kind foster parent', happy: 0, trouble: -0.4, text: ['Your foster parent packs your lunch with a note in it. Every day.', 'Your foster parent taught you to ride a bike. You\'re a little old for it. Nobody made a big deal.'] },
        strict: { icon: '📏', name: 'in a strict foster home', happy: -1, trouble: -0.8, text: ['Lights out at nine. Chores before school. No exceptions.', 'Your foster parent checks your homework every night. It\'s annoying. Your grades went up.'] },
        group: { icon: '🏢', name: 'in a group home', happy: -2, trouble: 0.4, text: ['Twelve kids, two staff, one TV. You learned to guard your stuff.', 'An older kid at the group home looks out for you. You\'re not sure why.'] }
    };
    // A terrible kid + harsh, unloving parents: the state steps in.
    KW.crisisTick = (s) => {
        const f = s.family, k = s.kid; if (!f || !k || !kid(s) || f.solid) return;
        const a = age(s), harsh = (f.love ?? 60) < 35 && ((f.strictness ?? 50) > 60 || (f.love ?? 60) < 22);
        if (a >= 8 && k.trouble >= 75 && harsh && U.chance(0.012 + (k.trouble - 75) / 1500)) F.giveUp(s, 'behavior');
        // Adoptive parents who treat you badly: a caseworker notices.
        else if (f.coldToYou && F.bond(s) < 15 && U.chance(0.02)) F.giveUp(s, 'caseworker');
    };
    const giveUp = F.giveUp;
    F.giveUp = (s, why, ...r) => {
        if (why !== 'behavior' && why !== 'caseworker') { const out = giveUp(s, why, ...r); KW.placeFoster(s, true); return out; }
        const f = s.family, k = s.kid;
        k.history.foster = true;
        s.formerFamilies = [...(s.formerFamilies || []), { last: f.last, parents: f.parents.map(p => p.name), why: why === 'behavior' ? 'gave up on you' : 'removed by a caseworker', month: s.month }];
        s.family = null; s.fosterMonths = 0; s.siblings = [];
        G.adjust(s, 'happiness', -30);
        G.note('🧳 Foster care', why === 'behavior'
            ? `After the latest call from the police, ${f.parents[0].name} signed what the social worker put in front of them: "We can't handle you anymore." Most parents would have kept fighting for you. Yours didn't. (-30 happiness)`
            : `A caseworker visited and saw how the ${f.last}s treat you compared to their other kids. You're being moved to a foster home. "This isn't what adoption is supposed to look like," she said. "It's not you." (-30 happiness)`, 'bad');
        KW.placeFoster(s, true);
        return true;
    };
    KW.placeFoster = (s, first) => {
        if (s.family || !s.kid) return;
        const k = s.kid, a = age(s);
        const home = U.weighted([['kind', 45], ['strict', 30], ['group', a >= 12 || k.trouble >= 60 ? 40 : 15]]);
        s.foster = { home, homes: ((s.foster && s.foster.homes) || 0) + 1, since: s.month };
        const H = KW.HOMES[home];
        if (!first) { k.popularity = U.clamp(k.popularity - 6, 0, 100); G.adjust(s, 'happiness', -4); }
        G.note(`${H.icon} ${first ? 'Your first foster placement' : 'Moved again'}`, `You're living ${H.name}${first ? '' : ' now: new house, new rules, probably a new school'}. ${U.pick(H.text)}`, home === 'group' ? 'bad' : 'info');
    };
    KW.fosterTick = (s) => {
        if (s.family || !s.kid || !kid(s)) { if (s.family && s.foster) s.foster = null; return; }
        if (!s.foster) KW.placeFoster(s, true);
        const H = KW.HOMES[s.foster.home], k = s.kid;
        G.adjust(s, 'happiness', H.happy); k.trouble = U.clamp(k.trouble + H.trouble, 0, 100);
        if (U.chance(0.035)) KW.placeFoster(s, false);
        else if (U.chance(0.03)) G.note(`${H.icon} Foster life`, U.pick([...H.text, 'Your caseworker visited and asked how you\'re doing. You said "fine." She wrote it down.', 'A volunteer mentor took you out for pancakes. Just because.']), 'info');
    };
    // Aging out at 18 while still in care.
    const becomeAdult = CH.becomeAdult;
    CH.becomeAdult = (s, ...r) => {
        const inCare = !s.family && s.kid && s.kid.history && s.kid.history.foster;
        const out = becomeAdult(s, ...r);
        if (inCare) { s.cash += 1500; s.foster = null; G.note('🎒 Aged out of foster care', `You turned 18 in the system. The state gave you ${U.money(1500)} to start out, and you qualify for up to $5,000 a year toward college or training. Plenty of kids who age out go on to do great things. You plan to be one of them.`, 'info'); }
        return out;
    };

    // ---- Adoption ----------------------------------------------------------------------------------------------
    const adopt = F.adopt;
    F.adopt = (s, ...r) => {
        const old = s.siblings || [];
        if (old.length) s.formerSiblings = [...(s.formerSiblings || []), ...old];
        const out = adopt(s, ...r);
        const f = s.family; if (!f) return out;
        s.foster = null;
        // Their own kids (if any).
        if (KL.makeSiblings) { KL.makeSiblings(s, Number(U.weighted([[0, 45], [1, 35], [2, 20]]))); (s.siblings || []).forEach(x => { x.gap = Math.abs(x.gap); x.bio = true; }); }
        // Rare: parents who were never very loving treat the adopted kid worse.
        const love = f.love ?? 70, p = love < 50 ? 0.3 : love < 65 ? 0.08 : love < 80 ? 0.02 : 0.004;
        if (U.chance(p)) {
            f.coldToYou = true;
            if (!(s.siblings || []).length && KL.makeSiblings) { KL.makeSiblings(s, 1); s.siblings.forEach(x => { x.gap = Math.abs(x.gap) || 2; x.bio = true; }); }
        }
        return out;
    };
    KW.adoptTick = (s) => {
        const f = s.family; if (!f || f.origin !== 'adopted' || !kid(s)) return;
        if (!f.coldToYou) {
            if (U.chance(0.008)) G.note('💞 Your family', U.pick([`${f.parents[0].name} still tells the story of the day they met you like it's the best day of their life.`, 'Someone at school asked about your "real" parents. You said "I live with them." You meant it.', 'Your family celebrates your adoption day every year with cake. It\'s your favorite holiday.']), 'good');
            return;
        }
        F.adjustBond(s, -0.3); G.adjust(s, 'happiness', -1);
        if (!f.coldNoted && s.month - (f.adoptedMonth ?? (f.adoptedMonth = s.month)) >= 4) {
            f.coldNoted = true;
            G.note('🥀 Something\'s off', `The ${f.last}s treat their own kids differently than they treat you. Most adoptive parents love their kids exactly like their own: that's the whole point. These two just aren't very loving people, and it shows. It's not about you, and it's not what adoption usually looks like.`, 'bad');
        } else if (U.chance(0.04)) {
            const sib = sibs(s)[0], name = sib ? sib.name : 'their kid';
            G.note('😶 Not quite family', U.pick([`${name} got a new phone. You got ${name}'s old one, with the cracked screen.`, `The family photo on the wall was taken before you came. Nobody's taken a new one.`, `"${name}, honey" and then "you" in the same sentence.`, `They went to ${name}'s game. You took the bus home from yours.`]), 'bad');
        }
    };
    // Smaller allowance for the "other" kid.
    if (KL.kidMoneyBase) { const mb = KL.kidMoneyBase; KL.kidMoneyBase = (s) => mb(s) * (s.family && s.family.coldToYou ? 0.6 : 1); }

    // ---- Wiring: after the family's monthly tick (kids), and the childhood tick (foster kids have no family) ----
    const ft = F.tick;
    F.tick = (s, ...r) => {
        const out = ft(s, ...r);
        try { if (kid(s) && s.kid) { KW.friendTick(s); KW.adoptTick(s); KW.crisisTick(s); } } catch (e) { console.error('kidworld', e); }
        return out;
    };
    const ct = CH.tick;
    CH.tick = (s, ...r) => { const out = ct(s, ...r); try { if (!s.family) KW.fosterTick(s); else if (s.foster) s.foster = null; } catch (e) { console.error('kidworld', e); } return out; };
})(window.BG = window.BG || {});
