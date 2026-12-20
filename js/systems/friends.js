/* Friends are people: each has an age (and grows up and old alongside you), a face from their own genes,
   a personality (two traits), things they're into, and who they're attracted to.
   From your teens, feelings can happen either way: a friend may get a crush on you (you might hear about it),
   you may realize you like them, either of you can ask the other out. A teen romance with a friend uses the
   sweetheart system (meet the parents, breakups); as an adult, dating a friend makes them your partner.
   Friends also live their own lives: they marry other people, have kids, move away and, eventually, die. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, HG = BG.heritage, KL = BG.kidlife, KN = BG.kin, CH = BG.childhood, F = BG.family, T = BG.promptTypes;
    const FR = BG.friends = {};
    const age = (s) => U.age(s.month, s);
    const esc = U.esc;
    FR.TRAITS = {
        funny: 'funny', loyal: 'loyal', wild: 'wild', smart: 'smart', sweet: 'sweet', dramatic: 'dramatic', sporty: 'sporty', artsy: 'artsy',
        shy: 'shy', bold: 'bold', flirty: 'flirty', nerdy: 'nerdy', kind: 'kind', moody: 'moody', ambitious: 'ambitious', chill: 'chill', competitive: 'competitive', romantic: 'romantic', sarcastic: 'sarcastic', caring: 'caring'
    };
    FR.LIKES = ['video games', 'soccer', 'drawing', 'music', 'books', 'skateboarding', 'fashion', 'animals', 'coding', 'theater', 'cooking', 'anime', 'basketball', 'dance', 'horror movies', 'photography', 'hiking', 'science'];
    // Who someone is drawn to: 'f', 'm', 'any' or 'none'.
    const ORIENT = [['straight', 72], ['gay', 10], ['bi', 15], ['aro', 3]];
    const sexKey = (x) => x === 'girl' || x === 'f' ? 'f' : x === 'boy' || x === 'm' ? 'm' : 'x';
    const meKey = (s) => { const g = (s.identity || {}).gender; return ['Male', 'Trans FTM'].includes(g) ? 'm' : ['Female', 'Trans MTF'].includes(g) ? 'f' : 'x'; };
    const likesSex = (orient, mine, other) => orient === 'aro' ? false : orient === 'bi' ? true : orient === 'gay' ? mine === other : mine !== other;
    // Does the friend like your gender? (nonbinary players: bi friends always, others sometimes, decided once)
    FR.theyCould = (s, f) => { if (f.orient === 'aro') return false; const me = meKey(s); if (me === 'x') { if (f.nbOk == null) f.nbOk = f.orient === 'bi' || U.chance(0.3); return f.nbOk; } return likesSex(f.orient, sexKey(f.sex), me); };
    // Could you like them, given who you're into?
    FR.youCould = (s, f) => { const sx = (s.identity || {}).sexuality || 'Straight', me = meKey(s), them = sexKey(f.sex); if (sx === 'Aro/Ace') return false; if (sx === 'Bi' || me === 'x') return true; return sx === 'Gay' ? me === them : me !== them; };
    FR.age = (s, f) => f.born == null ? age(s) : Math.floor((s.month - f.born) / 12);

    // Older saves and new friends alike: fill in everything a friend is.
    FR.ensure = (s, f) => {
        if (!f) return f;
        const me = age(s), mine = s.dna;
        if (f.born == null) { f.born = s.month - me * 12 - U.randInt(-14, 14); }
        if (!f.dna && HG && HG.make) { const eth = mine && U.chance(0.35) && HG.mainEth ? HG.mainEth(mine.mix) : U.weighted(D.ETHNICITY_WEIGHTS); f.dna = HG.make({ ethnicity: D.ETHNICITIES[eth] ? eth : 'none', tone: U.pick((D.ETHNICITIES[eth] || D.ETHNICITIES.none).tones) }); }
        if (!f.traits) { const t = [f.vibe && FR.TRAITS[f.vibe] ? f.vibe : U.pick(Object.keys(FR.TRAITS))]; while (t.length < 2) { const x = U.pick(Object.keys(FR.TRAITS)); if (!t.includes(x)) t.push(x); } f.traits = t; }
        if (!f.likes) { const l = []; while (l.length < 2) { const x = U.pick(FR.LIKES); if (!l.includes(x)) l.push(x); } f.likes = l; }
        if (!f.orient) f.orient = U.weighted(Object.fromEntries(ORIENT));
        if (f.alive == null) f.alive = true;
        return f;
    };
    const all = (s) => [...((s.kid && s.stage !== 'adult' && s.kid.friends) || []), ...(s.oldFriends || [])];
    // Teens date teens (13+); a 17-year-old and an 18-year-old is the only crossover. Adults date adults.
    const minorRules = (s, f) => { const a = age(s), b = FR.age(s, f); if (a >= 18 && b >= 18) return true; return a >= 13 && b >= 13 && ((a < 18 && b < 18) || (Math.abs(a - b) <= 1 && Math.min(a, b) >= 17)); };
    const taken = (s) => !!((s.stage !== 'adult' && s.kid && s.kid.sweetheart) || (s.stage === 'adult' && s.partner && s.partner.status && s.partner.status !== 'none'));
    FR.canAsk = (s, f) => f.alive !== false && !f.married && f.rom !== 'dating' && !taken(s) && FR.youCould(s, f) && minorRules(s, f) && !(f.awkward && s.month - f.awkward < 6);

    // ---- Starting something ----------------------------------------------------------------------------------
    const traitsOf = (f) => f.traits || [];
    const startDating = (s, f, theyAsked) => {
        f.rom = 'dating'; f.crush = true; f.youLike = true; f.crushKnown = true; f.close = U.clamp(f.close + 10, 0, 100);
        G.adjust(s, 'happiness', 12);
        if (s.stage !== 'adult' && s.kid) {
            s.kid.sweetheart = { name: f.name, sex: f.sex, since: s.month, met: false, friendId: f.id };
            G.note(theyAsked ? `💕 You said yes to ${f.name}` : `💕 ${f.name} said yes!`, `${theyAsked ? `${f.name} asked you out, and you said yes.` : `You asked ${f.name} out and ${U.pf(f, '{they} said yes before you finished the sentence.')}`} ${U.pick(['Your friend group found out within the hour.', 'You texted each other until 2 a.m. about nothing.', 'You held hands at the movies and forgot what the movie was.', 'It\'s weird and great that it\'s someone who already knows all your stuff.'])} (+12 happiness)`, 'good');
            if (G.prompt && T && T['meet-teen']) G.prompt(s, 'meet-teen', {}, 'meet-teen');
        } else {
            const DT = BG.dating, base = DT && DT.profile ? DT.profile(s) : {};
            const pronouns = sexKey(f.sex) === 'f' ? 'she/her' : sexKey(f.sex) === 'm' ? 'he/him' : 'they/them';
            s.partner = {
                ...base, name: f.name, pronouns, age: FR.age(s, f), dna: f.dna, friendId: f.id, interests: base.interests || [], trait: (D.PARTNER_TRAITS || []).includes(cap(f.traits[0])) ? cap(f.traits[0]) : base.trait,
                status: 'seeing', score: U.clamp(48 + f.close / 3, 40, 90), dates: 1, stageMonths: 0, readyMonths: 0, finances: 'separate', sick: false, sickMonths: 0, months: 0, nudges: [], jobHunt: 0
            };
            if (f.look) s.partner.avatar = { ...(base.avatar || {}), base: pronouns === 'she/her' ? 'woman' : pronouns === 'he/him' ? 'man' : 'person', look: JSON.parse(JSON.stringify(f.look)) };
            s.matches = []; s.everDated = true; if (G.unlock) G.unlock(s, 'first-love');
            G.note(`💕 You and ${f.name}`, `${theyAsked ? `${f.name} finally said it: "I think I've liked you for a long time."` : `You told ${f.name} how you feel. ${U.pf(f, '{They} laughed, then kissed you.')}`} You're seeing each other now. (Your partner is in the Life tab.)`, 'good');
        }
    };
    const cap = (x) => x ? x[0].toUpperCase() + x.slice(1) : x;
    FR.askOut = (s, id) => {
        const f = all(s).find(x => x.id === id); if (!f) return false;
        FR.ensure(s, f);
        if (!FR.canAsk(s, f)) { G.note('Not now', taken(s) ? 'You\'re already seeing someone.' : f.married ? `${f.name} is married.` : 'It doesn\'t feel like the right time.', 'info'); return false; }
        if (s.stage !== 'adult' && CH && CH.movesLeft) { if (CH.movesLeft(s) <= 0) { G.note('Out of time', 'Try next month.', 'info'); return false; } s.monthly.child = (s.monthly.child || 0) + 1; }
        else { if (s.monthly.askedOut) { G.note('Give it a minute', 'One big question a month.', 'info'); return false; } s.monthly.askedOut = true; }
        const t = traitsOf(f), looks = KL ? KL.looks(s) : 50;
        const odds = !FR.theyCould(s, f) ? 0 : f.crush ? 0.92 : U.clamp(0.18 + f.close / 260 + looks / 500 + (t.includes('romantic') || t.includes('flirty') ? 0.08 : 0), 0.05, 0.75);
        if (U.chance(odds)) { startDating(s, f, false); return true; }
        f.awkward = s.month; f.close = U.clamp(f.close - (FR.theyCould(s, f) ? 8 : 4), 0, 100); G.adjust(s, 'happiness', -6);
        G.note(`💔 ${f.name} said no`, !FR.theyCould(s, f)
            ? U.pf(f, U.pick([`"You're one of my favorite people. But I don't like ${meKey(s) === 'f' ? 'girls' : meKey(s) === 'm' ? 'guys' : 'anyone'} like that." {They} hugged you anyway.`, `{They} told you something {they} {have}n't told many people. It isn't about you. You're still friends, maybe closer.`]))
            : U.pf(f, U.pick(['"I really like being your friend. I don\'t want to mess that up."', '{They} said {they} needed to think. Then {they} said no, kindly.', '"I\'m kind of into someone else." Ouch.', 'It got awkward for a few weeks. It\'ll pass. Probably.'])) + ' (-6 happiness)', 'bad');
        return true;
    };
    FR.breakUp = (s, id) => {
        const f = all(s).find(x => x.id === id); if (!f || f.rom !== 'dating') return false;
        if (s.kid && s.kid.sweetheart && s.kid.sweetheart.friendId === id) s.kid.sweetheart = null;
        if (s.stage === 'adult' && s.partner && s.partner.friendId === id && BG.life && BG.life.endRelationship) { BG.life.endRelationship(s, true); }
        else if (s.stage === 'adult' && s.partner && s.partner.friendId === id) { s.exes = [...(s.exes || []), s.partner.name]; s.partner = null; }
        endWith(s, f, true);
        return true;
    };
    const endWith = (s, f, you) => {
        f.rom = 'ex'; f.crush = false; f.youLike = false; f.close = U.clamp(f.close - 18, 0, 100);
        G.note(`💔 You and ${f.name}`, you ? U.pf(f, U.pick(['You ended it. {They} said {they} understood. {They} didn\'t, not yet.', 'You both cried. Then you split a pizza. Maybe you can still be friends.'])) : U.pf(f, U.pick(['It\'s over. Your friend group has to pick a lunch table now.', 'You\'re not together anymore. {They} still liked your story an hour later, which hurt in a weird way.'])), 'bad');
    };

    // ---- They ask you ------------------------------------------------------------------------------------------
    if (T) T['friend-ask'] = {
        show: (s, p) => { const f = all(s).find(x => x.id === p.fid); return f && !taken(s) && f.rom !== 'dating' ? {
            eyebrow: 'A friend', title: `💌 ${esc(f.name)} wants to ask you something`,
            body: `<p>${esc(U.pf(f, U.pick([`${f.name} has been weird all week. Finally, at the end of a long walk, {they} said it: "I like you. Like, like-like. Do you want to go out with me?"`, `${f.name} handed you a folded note. Inside: "Would you go out with me? (circle one)"`, `${f.name} took a breath: "I've had feelings for you for a while. I had to say it. Would you want to try being more than friends?"`])))}</p>`,
            buttons: [{ label: '💕 Yes!', value: 'yes', kind: 'primary' }, { label: '🫂 I just want to be friends', value: 'no' }]
        } : null; },
        resolve: (s, p, v) => {
            const f = all(s).find(x => x.id === p.fid); if (!f) return;
            if (v === 'yes' && !taken(s)) { startDating(s, f, true); return; }
            f.crush = false; f.awkward = s.month; f.close = U.clamp(f.close - 6, 0, 100);
            G.note(`🫂 You and ${f.name}`, U.pf(f, U.pick(['{They} nodded, said "okay," and changed the subject a little too fast. You\'ll be fine.', '{They} said {they} {were} glad {they} asked. Things were a little stiff for a while.'])), 'info');
        },
        // Never answered: they take the silence as a no.
        expire: (s, p) => {
            const f = all(s).find(x => x.id === p.fid); if (!f) return;
            f.crush = false; f.awkward = s.month; f.close = U.clamp(f.close - 4, 0, 100);
            G.note(`💌 ${f.name} never got an answer`, U.pf(f, '{They} took the silence as a no and stopped bringing it up.'), 'info');
        }
    };

    // ---- Monthly: friends grow up, feelings happen, lives go on -----------------------------------------------
    FR.tick = (s) => {
        const me = age(s), list = all(s);
        for (const f of list) {
            FR.ensure(s, f);
            if (f.alive === false) continue;
            const a = FR.age(s, f), t = traitsOf(f);
            // Their own life (adults).
            if (a >= 30 && KL && U.chance(KL.deathChance(a) * 0.9)) { f.alive = false; f.diedAge = a; G.adjust(s, 'happiness', -10); G.note(`🕯️ ${f.name} died`, U.pf(f, `Your friend since you were ${f.since ?? 'kids'}. {They} {were} ${a}. ${U.pick(['You spoke at the service and told the story about the two of you that always made {them} laugh.', 'You found an old photo of the two of you and couldn\'t stop looking at it.', '{Their} family asked you to say a few words. You said more than a few.'])}`), 'bad'); if (f.rom === 'dating') f.rom = 'ex'; continue; }
            if (f.rom !== 'dating' && !f.married && a >= 24 && a < 60 && U.chance(t.includes('romantic') ? 0.006 : 0.004)) { f.married = true; f.crush = false; G.adjust(s, 'happiness', 3); G.note(`💒 ${f.name} got married`, U.pf(f, U.pick([`You were in the wedding party. You gave a toast with exactly one embarrassing story.`, `{They} married someone {they} met ${U.pick(['at work', 'on an app', 'at a friend\'s party', 'in a cooking class'])}. You approve. Mostly.`, `Small wedding, big dance floor. You and ${f.name} danced to the song from when you were kids.`])) + (f.youLike ? ' A little part of you wondered what if.' : ''), f.youLike ? 'info' : 'good'); f.youLike = false; }
            if (f.married && a < 45 && (f.kids || 0) < 3 && U.chance(0.006)) { f.kids = (f.kids || 0) + 1; G.note(`👶 ${f.name} had a baby`, U.pf(f, U.pick(['You held the baby and {they} asked you to be the godparent-type person. You said yes immediately.', '{They} sent you a photo at 4 a.m. with the caption "what have I done." Adorable.'])), 'good'); }
            if (a >= 18 && U.chance(0.0015) && !f.away && f.rom !== 'dating') { f.away = true; G.note(`📦 ${f.name} moved away`, U.pf(f, `{They} got ${U.pick(['a job', 'into a program', 'a fresh start'])} across the country. You promised to call. (Catching up still works, it just takes a flight now.)`), 'info'); }
            // Feelings (from 12).
            if (me < 12 || a < 12 || f.rom === 'dating' || f.married || ((me < 18 || a < 18) && Math.abs(me - a) > 2)) continue;
            const looks = KL ? KL.looks(s) : 50;
            if (!f.crush && f.rom !== 'ex' && FR.theyCould(s, f) && f.close >= 40 && U.chance(0.01 + looks / 6000 + (t.includes('flirty') || t.includes('romantic') ? 0.01 : 0) + (f.close - 40) / 4000)) f.crush = true;
            if (f.crush && !f.crushKnown && U.chance(me < 18 ? 0.18 : 0.08)) { f.crushKnown = true; G.note(`👀 About ${f.name}...`, U.pf(f, me < 18 ? U.pick([`Word is ${f.name} likes you. Like, LIKES you. Three different people told you at lunch.`, `${f.name} keeps finding reasons to sit next to you. {Their} best friend gave you a very meaningful look.`, `You caught ${f.name} staring. {They} turned bright red.`]) : U.pick([`${f.name} has been texting you at midnight a lot lately. A mutual friend said "you know {they} like{s} you, right?"`, `${f.name} got a little quiet when you mentioned a date. Hm.`])), 'info'); }
            if (!f.youLike && f.rom !== 'ex' && FR.youCould(s, f) && f.close >= 50 && U.chance(0.008 + (f.close - 50) / 5000)) { f.youLike = true; G.note(`💘 Oh no. ${f.name}.`, U.pf(f, U.pick([`You realized you like ${f.name}. As in, more than a friend. Your stomach does a thing when {they} text{s}.`, `${f.name} laughed at your joke and something in your chest went sideways. You might have a crush.`, `You keep rereading ${f.name}'s messages. That's... new.`])) + ' (You can ask them out from your friends list.)', 'info'); }
            // They make the move.
            if (f.crush && f.close >= 55 && !taken(s) && minorRules(s, f) && !(f.awkward && s.month - f.awkward < 8) && U.chance(0.05 + (t.includes('bold') || t.includes('flirty') ? 0.05 : 0) - (t.includes('shy') ? 0.035 : 0))) { if (G.prompt) G.prompt(s, 'friend-ask', { fid: f.id }, 'friend-ask'); }
        }
        // Romances that ended elsewhere (a breakup event, a breakup in the dating system).
        for (const f of list) if (f.rom === 'dating') {
            const still = s.stage !== 'adult' ? s.kid && s.kid.sweetheart && s.kid.sweetheart.friendId === f.id : s.partner && s.partner.friendId === f.id;
            if (!still) endWith(s, f, false);
            else if (s.stage === 'adult' && s.partner.status === 'married') f.rom = 'married';
        }
        if (s.oldFriends) s.oldFriends = s.oldFriends.filter(f => f.alive !== false || s.month - (f.diedMonth ?? (f.diedMonth = s.month)) < 24);
    };
    const ftick = F.tick;
    F.tick = (s, ...r) => { const out = ftick(s, ...r); try { if (s.stage && s.stage !== 'adult' && !s.monthly.friendsDone) { s.monthly.friendsDone = true; FR.tick(s); } } catch (e) { console.error('friends', e); } return out; };
    const ptick = BG.persona.tick;
    BG.persona.tick = (s, ...r) => { const out = ptick(s, ...r); try { if (!s.monthly.friendsDone) { s.monthly.friendsDone = true; FR.tick(s); } } catch (e) { console.error('friends', e); } return out; };
    // New friends arrive fully formed.
    if (KL && KL.makeFriend) { const mk = KL.makeFriend; KL.makeFriend = (s) => { const n = (s.kid.friends || []).length, r = mk(s); for (const f of s.kid.friends.slice(n)) FR.ensure(s, f); return r; }; }
    // Hanging out with someone who has feelings (on either side) sometimes shows it.
    if (KL && KL.hang) {
        const hang = KL.hang;
        KL.hang = (s, id) => {
            const r = hang(s, id), f = s.kid && s.kid.friends.find(x => x.id === id);
            if (r && f) { FR.ensure(s, f); const shared = f.likes[0];
                if (f.crush && f.youLike && f.rom !== 'dating' && U.chance(0.35)) G.note(`💞 Almost`, U.pf(f, `You and ${f.name} were so close to saying something. Then someone walked in. {They} {are} definitely thinking about it too.`), 'info');
                else if (U.chance(0.2)) G.note(`🫂 ${f.name}`, U.pf(f, U.pick([`${f.name} got you into ${shared}. You're annoyingly into it now too.`, `${f.name} is the most ${f.traits[0]} person you know. Today proved it again.`, `You learned something new about ${f.name}: {they} {are} secretly ${f.traits[1]}.`])), 'good');
            }
            return r;
        };
    }
    // A teen romance with a friend keeps going into adult life.
    if (CH && CH.becomeAdult) {
        const ba = CH.becomeAdult;
        CH.becomeAdult = (s, o) => {
            const sw = s.kid && s.kid.sweetheart, fid = sw && sw.friendId;
            const r = ba(s, o);
            try { const f = fid && (s.oldFriends || []).find(x => x.id === fid); if (f && !s.partner) { f.rom = null; startDating(s, f, false); } } catch (e) { console.error('friends', e); }
            return r;
        };
    }

    // ---- How a friend shows up in your lists ---------------------------------------------------------------
    FR.face = (s, f) => { FR.ensure(s, f); return KN && KN.face ? `<span class="avatar xs">${KN.face(s, f, FR.age(s, f))}</span>` : (f.sex === 'girl' ? '👧' : '👦'); };
    FR.sub = (s, f) => {
        FR.ensure(s, f);
        const bits = [f.alive === false ? `† ${f.diedAge}` : `${FR.age(s, f)}`, f.traits.join(' & '), `into ${f.likes.join(' and ')}`, `friends since age ${f.since ?? '?'}`];
        if (f.rom === 'dating') bits.push('💑 dating'); else if (f.rom === 'married') bits.push('💍 your spouse'); else if (f.rom === 'ex') bits.push('ex');
        if (f.crushKnown && f.crush && f.rom !== 'dating') bits.push('💘 likes you');
        if (f.youLike && f.rom !== 'dating') bits.push('💗 your crush');
        if (f.married && f.rom !== 'married') bits.push(`married${f.kids ? `, ${f.kids} kid${f.kids > 1 ? 's' : ''}` : ''}`);
        if (f.away) bits.push('lives far away');
        return bits.map(esc).join(' · ');
    };
    FR.buttons = (s, f) => {
        const { btn } = V.helpers;
        if (f.alive === false) return '';
        if (f.rom === 'dating') return btn('fr-break', 'Break up', { arg: f.id, small: true, kind: 'ghost' });
        return FR.canAsk(s, f) && (f.youLike || f.crushKnown || age(s) >= 15) ? btn('fr-ask', '💌 Ask out', { arg: f.id, small: true }) : '';
    };
    if (BG.actions && BG.actions.add) {
        BG.actions.add('fr-ask', (id) => FR.askOut(BG.state.current, id));
        BG.actions.add('fr-break', (id) => FR.breakUp(BG.state.current, id));
    }
})(window.BG = window.BG || {});
