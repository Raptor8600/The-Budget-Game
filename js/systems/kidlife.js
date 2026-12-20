/* Growing up, fuller: toddler play, warm (or lonely) memories, siblings and family pets, parents who
   look like you and grow old, old-money estates and inheritance, school stages with popularity,
   cliques and friends, gigs, kid shopping, teen trouble (with little minigames) and risky adventures,
   a looks meter for everyone, and grown-up purchases (cars, instruments, boxing, jewelry, art). */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const F = BG.family, CH = BG.childhood;
    const KL = BG.kidlife = {};
    const age = (s) => U.age(s.month, s);
    const say = (t, x, tone = 'good') => { G.note(t, x, tone); return true; };
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const sk = (s, k, n) => { const v = s.kid.skills[k]; s.kid.skills[k] = U.clamp(v + (n > 0 ? n * Math.pow(1 - v / 100, 1.6) : n), 0, 100); };
    const RICH = ['wealthy', 'dynasty'];
    const rank = (f) => Object.keys(D.FAMILY_BRACKETS).indexOf(f ? f.bracket : 'poverty');
    const alive = (f) => f ? f.parents.filter(p => p.alive) : [];
    const kidOK = (s) => s.stage === 'child' && s.kid;
    KL.birthday = (s) => ((s.lifeMonths || 0) % 12) === 0;

    // ---- Attractive trait & looks ------------------------------------------------------------------
    D.PERSONA.attractive = { icon: '✨', name: 'Good-looking', desc: 'Heads turn. Popularity, dates and first impressions all go a little better.', love: 0.25, image: 0.2, looks: 20 };
    KL.looksBase = (s) => U.clamp(Math.round(s.looksBase ?? 50), 5, 95);
    KL.initLooks = (s) => {
        if (s.looksBase === undefined) s.looksBase = U.clamp(Math.round(50 + U.gauss() * 10 + ((s.persona || []).includes('attractive') ? 22 : 0)), 22, 95);
        if (s.looks === undefined) s.looks = s.looksBase;
    };
    KL.looks = (s) => Math.round(U.clamp(s.looks ?? 50, 0, 100));
    KL.looksLabel = (v) => v >= 85 ? 'Stunning' : v >= 70 ? 'Very attractive' : v >= 55 ? 'Cute' : v >= 40 ? 'Average' : v >= 25 ? 'Plain' : 'Rough around the edges';
    KL.addLooks = (s, n, cap = 25) => { KL.initLooks(s); s.looks = U.clamp(Math.min(s.looks + n, KL.looksBase(s) + cap), 0, 100); };
    KL.looksTick = (s) => {
        KL.initLooks(s);
        const a = age(s), base = KL.looksBase(s) - (a > 45 ? (a - 45) * 0.6 : 0) + (s.gym || s.boxing ? 4 : 0);
        s.looks = s.looks + (base - s.looks) * 0.04;
    };

    // ---- Family extras: parents' age, smarts and look; siblings; pets; estates ----------------------
    const PET_NAMES = ['Biscuit', 'Pepper', 'Mochi', 'Rex', 'Luna', 'Waffles', 'Ziggy', 'Bean', 'Nugget', 'Scout', 'Pickles', 'Daisy'];
    const PETS = { dog: '🐕', cat: '🐈', bunny: '🐇', fish: '🐠', hamster: '🐹', bird: '🐦', lizard: '🦎' };
    KL.PETS = PETS;
    const PROPS = {
        wealthy: [['Lake house', 1.2e6, 3.5e6], ['Ski condo in the mountains', 0.9e6, 2.5e6], ['Beach house', 1.5e6, 4e6], ['Rental duplexes downtown', 0.8e6, 2e6]],
        dynasty: [['Townhouse on the Upper East Side', 14e6, 40e6], ['Ski chalet in Aspen', 8e6, 25e6], ['Vineyard in Napa', 12e6, 60e6], ['Oceanfront estate in Palm Beach', 20e6, 90e6], ['Family office tower', 60e6, 250e6], ['Private island', 15e6, 80e6], ['Horse ranch in Montana', 6e6, 30e6], ['Villa on Lake Como', 18e6, 70e6], ['Art collection', 10e6, 120e6], ['Superyacht', 30e6, 150e6]]
    };
    KL.makeEstate = (f, billion) => {
        if (!RICH.includes(f.bracket)) { f.properties = []; return; }
        const list = [...PROPS[f.bracket]].sort(() => Math.random() - 0.5).slice(0, f.bracket === 'dynasty' ? U.randInt(3, billion ? 7 : 5) : U.randInt(1, 2));
        f.properties = list.map(([name, lo, hi]) => ({ name, value: Math.round(U.rand(lo, hi) * (billion ? 2 : 1) / 1e4) * 1e4 }));
        if (billion) { f.billionaire = true; f.savings = Math.round(U.rand(1e9, 8e9) / 1e6) * 1e6; f.parents.forEach(p => { p.income = Math.round(U.rand(1e6, 4e6) / 1e3) * 1e3 / Math.max(1, f.parents.length); p.job = U.pick(['Founder of a global brand', 'Chair of the family conglomerate', 'Shipping magnate', 'Hotel empire heir']); }); }
    };
    // Crown property (a royal castle) belongs to the throne, not the family: it isn't counted, split or sold.
    KL.propValue = (f) => (f && f.properties ? f.properties.reduce((a, p) => a + (p.crown ? 0 : p.value), 0) : 0);
    KL.familyWorth = (f) => f ? Math.round((f.cash || 0) + f.savings + KL.propValue(f) - f.debt) : 0;
    const look = (s) => (BG.av && s.avatar ? BG.av.ensure(s.avatar, age(s)) : null);
    KL.parentLook = (s, p) => {
        if (p.look) return p.look;
        const me = look(s) || {};
        const fem = ['Mom', 'Mama', 'Aunt', 'Grandma'].includes(p.role);
        p.look = { skin: me.skin ?? 2, eyes: me.eyes || 'brown', hair: U.chance(0.7) ? (me.hair || 'brown') : U.pick(['black', 'darkbrown', 'brown', 'blond', 'red']), tex: me.tex || 'straight', freckles: !!me.freckles, base: fem ? 'woman' : 'man',
            styles: { adult: fem ? U.pick(['long', 'longside', 'bob', 'ponytail', 'bun']) : U.pick(['short', 'sidepart', 'buzz', 'slicked']), elder: fem ? 'bob' : 'short' },
            outfit: U.pick(['teal', 'navy', 'red', 'green', 'gray']), facial: fem ? 'none' : U.pick(['none', 'none', 'stubble', 'beard']), glasses: U.chance(0.35) ? 'round' : 'none', acc: 'none', grayAge: U.randInt(45, 62) };
        if (me.tex && !(BG.av.STYLES[p.look.styles.adult].tex || [me.tex]).includes(me.tex)) p.look.styles.adult = fem ? 'bob' : 'short';
        return p.look;
    };
    KL.parentAge = (s, p) => Math.floor((s.month - p.born) / 12);
    KL.parentFace = (s, p, size = 'sm') => BG.views && BG.views.face ? BG.views.face({ base: p.look.base, look: p.look }, { age: KL.parentAge(s, p), size }) : '';
    KL.initParents = (s) => {
        const f = s.family; if (!f) return;
        for (const p of f.parents) {
            if (p.born === undefined) p.born = s.month - (age(s) + U.randInt(24, 36)) * 12 - U.randInt(0, 11);
            if (p.smarts === undefined) p.smarts = U.clamp(Math.round((p.degree ? 68 : 45) + U.gauss() * 14), 10, 99);
            KL.parentLook(s, p);
        }
        if (!f.pets) f.pets = [];
        if (!f.properties) KL.makeEstate(f, false);
    };
    KL.makeSiblings = (s, n) => {
        const fams = s.family ? s.family.last : s.player.last;
        s.siblings = [];
        for (let i = 0; i < n; i++) s.siblings.push((() => {
            const sex = U.pick(['girl', 'boy']);
            return { id: U.uid(), name: KL.sibName(s, sex), sex, gap: U.pick([-6, -4, -3, -2, -1, 1, 2, 3, 5, 7]), job: 'Student', close: U.randInt(40, 75), last: fams };
        })());
    };
    // A sibling name nobody in the family already has.
    KL.sibName = (s, sex) => { const taken = new Set([s.player && s.player.first, ...(s.siblings || []).map(x => x.name), ...(s.family ? s.family.parents.map(p => p.name) : [])]); const list = (D.NAMES[sex] || D.NAMES.girl).filter(n => !taken.has(n)); return U.pick(list.length ? list : D.NAMES[sex] || D.NAMES.girl); };
    KL.sibAge = (s, x) => age(s) + x.gap;
    KL.bornSibs = (s) => (s.siblings || []).filter(x => KL.sibAge(s, x) >= 0);
    KL.addPet = (f, kind) => { kind = PETS[kind] ? kind : U.pick(['dog', 'dog', 'cat', 'cat', 'fish', 'hamster', 'bunny']); const p = { id: U.uid(), name: U.pick(PET_NAMES), kind }; f.pets.push(p); return p; };
    // Called right after a new life is created. o = dev choices.
    KL.initFamily = (s, o = {}) => {
        KL.initLooks(s); if (!s.stuff) s.stuff = [];
        if (!s.family) return;
        const f = s.family;
        KL.initParents(s);
        if (o.billion || (f.bracket === 'dynasty' && !o.noBillion && U.chance(0.15))) KL.makeEstate(f, true);
        const n = o.siblings !== undefined ? o.siblings : Number(U.weighted([[0, 22], [1, 38], [2, 25], [3, 10], [4, 5]]));
        KL.makeSiblings(s, o.order === 'middle' ? Math.max(2, n) : n);
        KL.arrangeSiblings(s, o, o.siblings !== undefined);
        f.futureSibs = o.future || 'random';
        f.forceFav = o.favorite === 'me'; f.favorite = f.forceFav ? 'me' : null;
        f.solid = o.solid === 'yes' && f.together && alive(f).length >= 2; if (f.solid) f.stability = 100;
        f.pets = [];
        if (o.pet && o.pet !== 'none') KL.addPet(f, o.pet === 'random' ? null : o.pet);
        else if (o.pet === undefined && U.chance([0.25, 0.4, 0.5, 0.55, 0.6, 0.6][rank(f)])) KL.addPet(f);
    };
    const newKid = CH.newKid;
    CH.newKid = () => Object.assign(newKid(), { popularity: 40, friends: [], memories: [], record: 0, juvie: 0, injured: 0, unmet: 0, gear: [], clique: null });
    // Old saves.
    BG.state.fixups.push((s) => {
        if (!s.started) return;
        KL.initLooks(s);
        if (s.family) KL.initParents(s);
        if (s.kid) { const k = s.kid; k.popularity ??= 40; k.friends ??= []; k.memories ??= []; k.record ??= 0; k.juvie ??= 0; k.injured ??= 0; k.unmet ??= 0; k.gear ??= []; k.clique ??= null; }
        if (!s.stuff) s.stuff = [];
    });

    // ---- Money from your parents depends on your age, your bond and what they have -------------------
    KL.kidMoneyBase = (s) => {
        const f = s.family; if (!f) return 0;
        const wealth = Math.max(5000, KL.familyWorth(f) + F.income(f) * 12);
        const a = age(s), bond = F.bond(s);
        return 5 * Math.pow(wealth / 10000, 0.45) * (0.5 + Math.max(0, a - 6) * 0.12) * (0.6 + bond / 100) * (0.5 + f.generosity / 100) * (f.hardship ? 0.5 : 1);
    };
    CH.setAllowance = (s) => {
        const f = s.family, a = age(s);
        if (!f || a < 6 || a > 17) { if (f) f.allowance = 0; return; }
        if (f.givesAllowance && !f.allowance) {
            f.allowance = Math.max(2, Math.round(KL.kidMoneyBase(s)));
            G.note('🪙 An allowance!', `Your parents will give you ${U.money(f.allowance)}/mo. ${f.generosity < 30 ? '"Don\'t spend it all at once."' : 'Spend it, save it, it\'s yours.'} (It grows as you get older and closer to them.)`, 'good');
        }
    };
    const askMoney = F.askMoney;
    F.askMoney = (s) => {
        const f = s.family;
        if (!f || s.stage === 'adult') return askMoney(s);
        const recent = f.asks.filter(m => s.month - m < 12).length; f.asks.push(s.month);
        const lavish = f.generosity >= 90, bond = F.bond(s);
        const p = f.generosity / 100 * (f.fallingOut ? 0.2 : 1) + (bond - 50) / 250 - (lavish ? 0 : recent * 0.15) - f.hardship * 0.2;
        if (U.chance(U.clamp(p, 0.03, lavish ? 0.98 : 0.9))) {
            const amt = Math.max(1, Math.round(KL.kidMoneyBase(s) * U.rand(0.6, 2.2)));
            BG.family.spend(f, amt); s.cash += amt;
            return say('💵 They said yes', `${alive(f)[0].name} handed you ${U.money(amt)}.${amt > 500 ? ' (Rich-kid money.)' : ''} How much you get depends on your age, how close you are and what they have.`);
        }
        if (recent >= 2 && !lavish) F.adjustBond(s, -3);
        G.note('💵 Not this time', f.hardship ? '"We really can\'t right now. Money is tight."' : recent >= 2 && !lavish ? `"You've asked ${recent} times this year." (-3 bond)` : '"Maybe if you do some chores."', 'info');
        return true;
    };

    // ---- More things to do as a little kid (and with your family) -----------------------------------
    // Old "Cry for a snack" is now a baby's cry (any need); snacks are their own thing.
    const cry = D.CHILD_ACTIONS.find(x => x.id === 'cry'); if (cry) Object.assign(cry, { label: 'Cry (hungry, tired or wet)', age: [0, 2], kl: true });
    const snack = D.CHILD_ACTIONS.find(x => x.id === 'snack'); if (snack) Object.assign(snack, { age: [2, 12], kl: true });
    const tantrum = D.CHILD_ACTIONS.find(x => x.id === 'tantrum'); if (tantrum) Object.assign(tantrum, { kl: true, label: 'Throw a tantrum', age: [2, 7] });
    const hw = D.CHILD_ACTIONS.find(x => x.id === 'homework'); if (hw) hw.kl = true;
    D.CHILD_ACTIONS.push(
        { id: 'peekaboo', icon: '🙈', label: 'Play peekaboo', age: [0, 2], kind: 'play', kl: true },
        { id: 'bath', icon: '🛁', label: 'Splash in the bath', age: [0, 4], kind: 'play', kl: true },
        { id: 'song', icon: '🎶', label: 'Ask for a song', age: [0, 5], kind: 'need', kl: true },
        { id: 'blocks', icon: '🧱', label: 'Build a block tower', age: [1, 5], kind: 'play', kl: true },
        { id: 'park', icon: '🛝', label: 'Ask to go to the park', age: [1, 9], kind: 'want', kl: true },
        { id: 'nightmare', icon: '🌙', label: 'Climb into their bed after a bad dream', age: [2, 7], kind: 'need', kl: true },
        { id: 'crayons', icon: '🖍️', label: 'Draw on the walls', age: [2, 5], kind: 'trouble', kl: true },
        { id: 'dressup', icon: '👑', label: 'Play dress-up', age: [2, 8], kind: 'play', kl: true },
        { id: 'hide', icon: '🫣', label: 'Play hide-and-seek', age: [3, 10], kind: 'play', kl: true },
        { id: 'bake', icon: '🧁', label: 'Help bake cookies', age: [3, 11], kind: 'play', kl: true },
        { id: 'zoo', icon: '🦒', label: 'Beg to go to the zoo', age: [2, 10], kind: 'want', kl: true },
        { id: 'sibling', icon: '👫', label: 'Play with your sibling', age: [1, 17], kind: 'bond', kl: true },
        { id: 'petplay', icon: '🐾', label: 'Play with the family pet', age: [1, 17], kind: 'bond', kl: true },
        { id: 'askpet', icon: '🐶', label: 'Ask for a pet', age: [4, 17], kind: 'ask', kl: true },
        { id: 'makefriend', icon: '🤝', label: 'Try to make a new friend', age: [4, 17], kind: 'fun', kl: true },
        { id: 'practice', icon: '🎸', label: 'Practice your instrument', age: [5, 17], kind: 'fun', kl: true },
        { id: 'gym', icon: '🏋️', label: 'Go to the gym', age: [12, 17], kind: 'fun', kl: true },
        { id: 'glowup', icon: '🪞', label: 'Work on your look', age: [11, 17], kind: 'fun', kl: true },
        { id: 'readalone', icon: '📕', label: 'Read a book on your own', age: [6, 17], kind: 'school', kl: true }
    );
    const actions = CH.actions;
    CH.actions = (s) => actions(s).filter(x => {
        const f = s.family, k = s.kid;
        if (s.stage === 'college') return !x.kl;
        if (x.id === 'sibling') return KL.bornSibs(s).some(y => KL.sibAge(s, y) >= 1) && f;
        if (x.id === 'petplay') return f && f.pets && f.pets.length;
        if (x.id === 'askpet') return f && (f.pets || []).length < 3;
        if (x.id === 'practice') return k.gear.some(g => KL.KID_SHOP[g] && KL.KID_SHOP[g].instrument);
        if (['peekaboo', 'bath', 'song', 'blocks', 'park', 'nightmare', 'dressup', 'hide', 'bake', 'zoo'].includes(x.id)) return !!f;
        if (k.juvie > 0 && !['study', 'readalone', 'talk', 'homework'].includes(x.id)) return false;
        return true;
    });
    const SNACKS = {
        poverty: ['a sleeve of saltines', 'half a banana', 'a spoonful of peanut butter', 'store-brand cheese puffs'],
        working: ['goldfish crackers', 'apple slices', 'a juice box', 'a granola bar', 'string cheese'],
        middle: ['goldfish crackers', 'apple slices with peanut butter', 'a popsicle', 'fruit snacks', 'a cheese stick and grapes', 'animal crackers'],
        upper: ['organic veggie straws', 'a smoothie', 'yogurt with berries', 'homemade banana bread', 'hummus and pita chips'],
        wealthy: ['a fruit platter the housekeeper cut into stars', 'macarons', 'a fresh-squeezed juice', 'a little charcuterie board'],
        dynasty: ['the chef\'s mini croissants', 'chocolate-dipped strawberries on a silver tray', 'caviar on a cracker (you hated it)', 'a cheese plate flown in from France']
    };
    const unmet = (s, n = 1) => { s.kid.unmet = U.clamp((s.kid.unmet || 0) + n, 0, 6); };
    KL.act = (s, id) => {
        const k = s.kid, f = s.family || { love: 30, generosity: 15, strictness: 50, hardship: 1, parents: [], pets: [], bracket: 'poverty', savings: 0 };
        const love = f.love, gen = f.generosity;
        const responds = U.chance(0.25 + love / 140 - f.hardship * 0.1);
        const p0 = alive(f)[0] || { role: 'Someone', name: 'someone' };
        const who = U.pick(alive(f).length ? alive(f) : [p0]);
        const met = (h = 5, bond = 3) => { G.adjust(s, 'happiness', h); F.adjustBond(s, bond); k.unmet = Math.max(0, (k.unmet || 0) - 1); };
        switch (id) {
            case 'cry': {
                const need = U.pick([['hungry', '🍼 Fed', 'A warm bottle and a burp on the shoulder.'], ['tired', '😴 Rocked to sleep', `${who.role} rocked you and hummed until your eyes closed.`], ['wet', '🧷 Fresh diaper', 'Clean, dry and very offended by the cold wipe.'], ['lonely', '🤗 Picked up', U.pf(who, 'You just wanted to be held. {They} held you.')]]);
                if (responds) { met(6, 3); return say(need[1], need[2]); }
                unmet(s); G.adjust(s, 'happiness', -5); return say('😭 Nobody came', `You were ${need[0]}. You cried until you wore yourself out.`, 'bad');
            }
            case 'snack': {
                if (responds || U.chance(gen / 100)) { met(3, 1); return say('🍪 Snack secured', `You got ${U.pick(SNACKS[f.bracket] || SNACKS.middle)}.`); }
                if (f.hardship >= 2) { unmet(s); return say('🍪 The cupboard was bare', '"There\'s nothing until dinner, baby." Your tummy growled.', 'bad'); }
                return say('🍪 "Dinner\'s in an hour"', 'Denied.', 'info');
            }
            case 'tantrum': {
                k.trouble = U.clamp(k.trouble + 2, 0, 100);
                if ((k.unmet || 0) >= 2 || (f.love < 40 && U.chance(0.6))) {
                    k.unmet = 0; G.adjust(s, 'happiness', 8); F.adjustBond(s, 2); if (s.family) s.family.love = U.clamp(s.family.love + 1, 0, 100);
                    return say('💢 They finally noticed', `Your needs had been going unmet. The screaming worked: ${who.role} stopped everything, fed you, held you, and paid more attention after. (+8 happiness, ${U.pro(who).they} got a little more loving)`);
                }
                if (f.strictness > 60) { G.adjust(s, 'happiness', -3); return say('💢 Time-out', 'Four minutes on the step. It felt like four hours. (Tantrums work best when you really are being ignored.)', 'info'); }
                if (U.chance(0.45)) { G.adjust(s, 'happiness', 4); return say('💢 It worked', 'Your parent caved. You learned something dangerous.', 'info'); }
                return say('💢 Ignored', 'You screamed for 10 minutes. Nobody budged.', 'info');
            }
            case 'homework': {
                const helpers = alive(f); if (!helpers.length || !responds) return say('✏️ On your own', '"Figure it out, that\'s what school\'s for."', 'info');
                const best = helpers.reduce((a, b) => (b.smarts > a.smarts ? b : a));
                const eff = best.smarts / 100;
                k.studied += 0.4 + eff * 1.8; sk(s, 'smarts', 0.4 + eff * 2); F.adjustBond(s, 2);
                return say('✏️ Homework help', best.smarts >= 75 ? `${best.role} explained it better than your teacher did. It finally clicked. (big boost: ${U.pro(best)["they're"]} really smart)` : best.smarts >= 50 ? `${best.role} sat with you until you got it. (+grades)` : `${best.role} tried, but got it wrong too. You laughed about it. (small boost: school wasn't their thing)`, best.smarts >= 50 ? 'good' : 'info');
            }
            case 'peekaboo': met(5, 3); return say('🙈 Peekaboo!', `${who.role} hid behind ${U.pro(who).their} hands and you laughed so hard you got the hiccups.`);
            case 'bath': met(4, 2); return say('🛁 Bath time', U.pick(['Bubbles on your head like a crown.', 'You soaked the whole bathroom. Worth it.', 'The rubber duck and you had a long talk.']));
            case 'song': if (responds) { met(4, 3); sk(s, 'creative', 1); return say('🎶 A song', `${who.role} sang ${U.pick(['"Twinkle Twinkle"', U.pf(who, 'the silly song {they} made up just for you'), U.pf(who, 'an old song from {their} childhood')])}. You'll remember it forever.`); } unmet(s); return say('🎶 Quiet', 'Nobody sang tonight.', 'info');
            case 'blocks': sk(s, 'creative', 1.5); sk(s, 'smarts', 0.8); G.adjust(s, 'happiness', 4); return say('🧱 Tower!', U.pick(['Nine blocks high before the dog knocked it over.', 'You built a castle and declared yourself king.', 'Knocking it down was the best part.']));
            case 'park': { if (!responds && !U.chance(0.3)) return say('🛝 "Not today"', 'It\'s raining. (It wasn\'t raining.)', 'info'); met(7, 2); sk(s, 'athletic', 1.5); G.adjust(s, 'socialLife', 4); return say('🛝 The park', U.pick(['Swings, slides and a new best friend for 20 minutes.', 'You found the perfect stick.', 'You went down the big slide by yourself!'])); }
            case 'nightmare': if (responds) { met(7, 4); return say('🌙 Safe', `${who.role} lifted the blanket without a word. You fell asleep listening to ${U.pro(who).their} heartbeat.`); } unmet(s); G.adjust(s, 'happiness', -5); return say('🌙 "Go back to bed"', 'You lay awake watching the closet door.', 'bad');
            case 'crayons': { k.trouble = U.clamp(k.trouble + 3, 0, 100); sk(s, 'creative', 2); if (f.strictness > 55) { G.adjust(s, 'happiness', -2); return say('🖍️ Masterpiece (busted)', 'A mural of the whole family on the hallway wall. You scrubbed it off with a sponge.', 'info'); } G.adjust(s, 'happiness', 5); return say('🖍️ Masterpiece', `${who.role} sighed, then took a picture of it before painting over it.`); }
            case 'dressup': sk(s, 'creative', 1.5); sk(s, 'social', 0.5); G.adjust(s, 'happiness', 5); return say('👑 Dress-up', U.pick(['You were a firefighter-princess-dinosaur.', `You wore ${who.role}'s shoes and ${U.pro(who).their} reading glasses.`, 'A cape made from a bath towel. Unstoppable.']));
            case 'hide': { met(5, 2); return say('🫣 Hide-and-seek', U.pick(['You hid in the laundry basket for 25 minutes. Nobody found you. You fell asleep.', `${who.role} pretended not to see your feet sticking out of the curtain.`, 'You giggled and gave yourself away every single time.'])); }
            case 'bake': if (responds) { met(6, 4); sk(s, 'creative', 1); return say('🧁 Baking', 'Flour everywhere, a cracked egg on the floor, and the best cookies in history.'); } return say('🧁 "Not now"', 'The kitchen stayed clean. Too clean.', 'info');
            case 'zoo': {
                const cost = 40 + rank(f) * 25;
                if (f.hardship >= 2 || !U.chance(0.3 + gen / 150)) return say('🦒 "Maybe for your birthday"', 'You drew giraffes all week instead.', 'info');
                if (s.family) BG.family.spend(s.family, cost); met(10, 3); sk(s, 'smarts', 1);
                return say(RICH.includes(f.bracket) ? '🦒 A private zoo tour' : '🦒 The zoo!', RICH.includes(f.bracket) ? 'A keeper let you feed a giraffe by hand.' : 'The penguins were your favorite. You bought a plush one.');
            }
            case 'sibling': {
                const sib = U.pick(KL.bornSibs(s).filter(y => KL.sibAge(s, y) >= 1));
                sib.close = U.clamp(sib.close + 6, 0, 100); G.adjust(s, 'happiness', 5);
                const word = sib.sex === 'girl' ? 'sister' : 'brother';
                return say(`👫 You and ${sib.name}`, sib.gap < 0 ? U.pick([`You taught your little ${word} how to build a fort.`, `${sib.name} followed you around all day. You pretended to hate it.`, `You read ${sib.name} a bedtime story.`]) : U.pick([`Your big ${word} let you play video games with ${U.pro(sib).them}!`, `${sib.name} taught you a secret handshake.`, `${sib.name} stuck up for you at the bus stop.`]));
            }
            case 'petplay': {
                const pet = U.pick(f.pets); G.adjust(s, 'happiness', 6);
                return say(`${PETS[pet.kind]} ${pet.name}`, { dog: `${pet.name} brought you the ball 47 times. You threw it 47 times.`, cat: `${pet.name} let you pet them exactly three times, then bit you lovingly.`, fish: `You watched ${pet.name} swim in circles. Very calming.`, hamster: `${pet.name} ran in the wheel while you cheered.`, bunny: `${pet.name} did a happy hop (a "binky").`, bird: `${pet.name} learned to say your name. Sort of.`, lizard: `${pet.name} sat on your shoulder like a tiny dragon.` }[pet.kind] || 'Best friends.');
            }
            case 'askpet': {
                if (!s.family) return say('🐶 No', 'No pets in foster care.', 'info');
                const kind = s._petAsk || 'dog'; delete s._petAsk;
                const pricey = { dog: 1, cat: 0.6, bunny: 0.4, fish: 0, hamster: 0.1, bird: 0.3, lizard: 0.3 }[kind] || 0.5;
                const odds = U.clamp(0.15 + gen / 200 + F.bond(s) / 400 - (f.strictness - 50) / 300 - pricey * 0.15 - f.hardship * 0.25 + rank(f) * 0.04 - f.pets.length * 0.15 + (age(s) >= 10 ? 0.08 : 0), 0.03, 0.9);
                if (!U.chance(odds)) { G.adjust(s, 'happiness', -2); return say('🐶 "Who\'s going to walk it?"', `Your parents said no to a ${kind} (odds were about ${Math.round(odds * 100)}%). Ask again when you're older or show you're responsible.`, 'info'); }
                const pet = KL.addPet(s.family, kind); BG.family.spend(s.family, 150 + pricey * 400); G.adjust(s, 'happiness', 15);
                return say(`${PETS[pet.kind]} Meet ${pet.name}!`, `Your parents said YES. ${pet.name} the ${kind} is part of the family now.`);
            }
            case 'makefriend': return KL.makeFriend(s);
            case 'practice': { const g = k.gear.find(x => KL.KID_SHOP[x] && KL.KID_SHOP[x].instrument); sk(s, 'creative', 1.6); sk(s, 'drive', 0.5); G.adjust(s, 'happiness', 3); if (s.family) F.adjustBond(s, 1); return say(`${KL.KID_SHOP[g].icon} Practice`, U.pick(['Scales, then the song you actually wanted to learn.', 'Your fingers hurt. You\'re getting better.', 'Your family pretended to love the concert in the living room.'])); }
            case 'gym': {
                const cost = 10;
                if (s.cash >= cost) s.cash -= cost; else if (s.family && !s.family.hardship) BG.family.spend(s.family, cost); else return fail('🏋️ Can\'t afford it', 'A day pass is $10.');
                sk(s, 'athletic', 2); KL.addLooks(s, 1.5); G.adjust(s, 'happiness', 3);
                return say('🏋️ Gym', U.pick(['You figured out the machines without asking anyone.', 'Someone\'s older brother showed you how to squat properly.', 'Sore tomorrow, strong forever.']));
            }
            case 'glowup': { KL.addLooks(s, 2.5); G.adjust(s, 'happiness', 3); k.popularity = U.clamp(k.popularity + 1, 0, 100); return say('🪞 Glow-up', U.pick(['A new skincare routine (four steps, very serious).', 'You finally found a haircut that works.', 'You put together an outfit that got a compliment.'])); }
            case 'readalone': sk(s, 'smarts', 1.2); sk(s, 'creative', 0.6); G.adjust(s, 'happiness', 2); return say('📕 Lost in a book', U.pick(['You read until 2 a.m. with a flashlight.', 'A fantasy series with nine books. You\'re on book four.', 'A mystery you solved before the detective did.']));
        }
        return false;
    };
    const act = CH.act;
    CH.act = (s, id) => {
        const x = D.CHILD_ACTIONS.find(a => a.id === id);
        if (!x || !x.kl || !s.kid) return act(s, id);
        if (CH.movesLeft(s) <= 0) return fail('That\'s enough for this month', s.kid.grounded > 0 ? 'You\'re grounded, so you have fewer chances to do things.' : 'Try again next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        const r = KL.act(s, id);
        if (r === false) s.monthly.child--;
        return r;
    };
    // Injuries and juvie cost you moves.
    const movesLeft = CH.movesLeft;
    CH.movesLeft = (s) => movesLeft(s) - (s.kid && s.kid.injured > 0 ? 1 : 0) - (s.kid && s.kid.juvie > 0 ? 1 : 0);

    // Boxing for kids, and debate from 9.
    D.CLUBS.boxing = { icon: '🥊', name: 'Boxing', fee: 90, minAge: 8, kind: 'sport' };
    if (D.CLUB_SKILLS) D.CLUB_SKILLS.boxing = { athletic: 1.3, drive: 0.7 };
    if (D.CLUBS.debate) D.CLUBS.debate.minAge = 9;

    // ---- Friends -------------------------------------------------------------------------------------
    KL.makeFriend = (s) => {
        const k = s.kid, a = age(s);
        const odds = U.clamp(0.3 + k.skills.social / 200 + k.popularity / 300 + KL.looks(s) / 600 - k.friends.length * 0.06, 0.08, 0.92);
        if (!U.chance(odds)) { G.adjust(s, 'happiness', -2); return say('🤝 Didn\'t click', U.pick(['You said hi. They said "ok." That was it.', 'You sat next to someone at lunch. They moved.', 'You almost said something, then didn\'t.']), 'info'); }
        const sex = U.pick(['girl', 'boy']), f = { id: U.uid(), name: U.pick(D.NAMES[sex]), sex, close: U.randInt(30, 50), since: a, vibe: U.pick(['funny', 'loyal', 'wild', 'smart', 'sweet', 'dramatic', 'sporty', 'artsy']) };
        k.friends.push(f); if (k.friends.length > 8) k.friends.sort((x, y) => y.close - x.close).length = 8;
        G.adjust(s, 'happiness', 5); G.adjust(s, 'socialLife', 6);
        return say(`🤝 New friend: ${f.name}`, a < 7 ? `You and ${f.name} both liked the same dinosaur. Best friends now.` : `${f.name} is ${f.vibe}. You just get each other.`);
    };
    KL.hang = (s, id) => {
        const k = s.kid, f = k.friends.find(x => x.id === id);
        if (!f) return false;
        if (CH.movesLeft(s) <= 0) return fail('Out of time', 'Try next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        f.close = U.clamp(f.close + U.randInt(6, 12), 0, 100); f.seen = s.month;
        G.adjust(s, 'happiness', 6); G.adjust(s, 'socialLife', 8); sk(s, 'social', 1);
        const a = age(s);
        if (f.vibe === 'wild' && a >= 13 && U.chance(0.25)) { k.trouble = U.clamp(k.trouble + 5, 0, 100); return say(`😈 With ${f.name}`, `${f.name} talked you into something you probably shouldn't have done. (+trouble)`, 'info'); }
        return say(`🫂 With ${f.name}`, a < 9 ? U.pick([`You and ${f.name} built a secret base under the stairs.`, `${f.name} came over and you played until dinner.`]) : a < 13 ? U.pick([`Bikes, a gas-station slushie and no plan. Perfect.`, `You and ${f.name} made a YouTube video nobody will ever see.`]) : U.pick([`You and ${f.name} talked about everything until 3 a.m.`, `${f.name} drove you around with the windows down.`, `You and ${f.name} split fries and complained about everyone.`]));
    };
    KL.friendLabel = (c) => c >= 80 ? 'Best friend' : c >= 55 ? 'Close friend' : c >= 30 ? 'Friend' : 'Drifting apart';

    // ---- School stages, popularity, cliques, activities --------------------------------------------------
    KL.schoolStage = (a) => a < 3 ? null : a < 5 ? 'pre' : a < 11 ? 'elem' : a < 14 ? 'middle' : a < 18 ? 'high' : null;
    KL.SCHOOLS = { pre: ['🖍️', 'Preschool', 'half days, snacks and naps'], elem: ['🍎', 'Elementary school', 'full time, 8 a.m. to 3 p.m.'], middle: ['📓', 'Middle school', 'full time, 8 a.m. to 3 p.m.'], high: ['🏫', 'High school', 'full time, 7:30 a.m. to 2:30 p.m.'] };
    D.CLIQUES = {
        jocks: { icon: '🏈', name: 'The jocks', min: 13, need: ['athletic', 50], pop: 12, skill: 'athletic', desc: 'Games, practice, and the best table in the cafeteria.' },
        populars: { icon: '💅', name: 'The popular kids', min: 12, need: ['social', 55], looks: 60, pop: 20, skill: 'social', desc: 'Everyone knows your name. Some of them even like you.' },
        nerds: { icon: '🤓', name: 'The nerds', min: 10, need: ['smarts', 50], pop: -4, skill: 'smarts', desc: 'Card games, AP classes and inside jokes in Latin.' },
        theater: { icon: '🎭', name: 'Theater kids', min: 11, need: ['creative', 45], pop: 3, skill: 'creative', desc: 'Loud, dramatic, and somehow always singing.' },
        band: { icon: '🎺', name: 'Band kids', min: 11, need: ['creative', 35], pop: 0, skill: 'creative', desc: 'Band camp stories nobody asked for. You love it.' },
        gamers: { icon: '🎮', name: 'Gamers', min: 9, need: ['smarts', 30], pop: -2, skill: 'smarts', desc: 'Discord servers and all-night raids.' },
        skaters: { icon: '🛹', name: 'Skaters', min: 11, need: ['athletic', 30], pop: 4, skill: 'athletic', trouble: 1, desc: 'Ollies in the parking lot. Security knows your name.' },
        rebels: { icon: '🖤', name: 'The rebels', min: 12, need: ['social', 30], pop: 6, skill: 'social', trouble: 3, desc: 'Skipping, smoking behind the gym, too cool for all of it.' },
        debaters: { icon: '🗣️', name: 'Debate crowd', min: 11, need: ['smarts', 40], pop: 1, skill: 'social', desc: 'You argue for fun. Teachers dread you.' },
        artsy: { icon: '🎨', name: 'Art kids', min: 10, need: ['creative', 40], pop: 2, skill: 'creative', desc: 'Paint on your jeans and a sketchbook that never leaves your hand.' }
    };
    KL.cliqueBlock = (s, id) => { const c = D.CLIQUES[id], k = s.kid; if (age(s) < c.min) return `Ages ${c.min}+`; if (k.skills[c.need[0]] < c.need[1]) return `Needs ${D.SKILLS[c.need[0]]} ${c.need[1]}+`; if (c.looks && KL.looks(s) < c.looks && k.popularity < 60) return `Needs looks ${c.looks}+ or popularity 60+`; return ''; };
    KL.joinClique = (s, id) => {
        const c = D.CLIQUES[id], k = s.kid; if (!c) return false;
        const b = KL.cliqueBlock(s, id); if (b) return fail('Not your crowd (yet)', b);
        if (CH.movesLeft(s) <= 0) return fail('Out of time', 'Try next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        const odds = U.clamp(0.4 + (k.skills[c.need[0]] - c.need[1]) / 100 + k.popularity / 300 + KL.looks(s) / 500, 0.1, 0.92);
        if (!U.chance(odds)) { G.adjust(s, 'happiness', -4); return say(`${c.icon} Not this time`, `You sat at their table. Nobody made room. (Odds were about ${Math.round(odds * 100)}%. Try again.)`, 'info'); }
        k.clique = id; G.adjust(s, 'happiness', 8); G.adjust(s, 'socialLife', 10);
        return say(`${c.icon} You're in: ${c.name}`, c.desc);
    };
    KL.leaveClique = (s) => { const k = s.kid; if (!k.clique) return false; G.note('👋 Left the group', `You drifted away from ${D.CLIQUES[k.clique].name.toLowerCase()}.`, 'info'); k.clique = null; return true; };
    KL.popLabel = (v) => v >= 85 ? 'Everyone knows you' : v >= 65 ? 'Popular' : v >= 45 ? 'Well liked' : v >= 25 ? 'Under the radar' : 'An outcast';
    // School activities: different at each stage. Each uses a move.
    KL.SCHOOL_ACTS = {
        pre: [['circle', '🟣', 'Sing at circle time', { social: 1.5 }, 2], ['fingerpaint', '🎨', 'Finger-paint a masterpiece', { creative: 2 }, 1], ['naptime', '😴', 'Actually nap at nap time', {}, 0], ['sharing', '🧸', 'Share your toy', { social: 2 }, 3]],
        elem: [['showtell', '🦖', 'Show-and-tell', { social: 1.5, creative: 1 }, 4], ['kickball', '⚾', 'Kickball at recess', { athletic: 2 }, 3], ['classpet', '🐹', 'Take the class pet home for the weekend', { drive: 1 }, 3], ['bookfair', '📚', 'Book fair day', { smarts: 1.5 }, 1], ['fieldtrip', '🚌', 'Field trip', { smarts: 1, social: 1 }, 2], ['spellquiz', '🐝', 'Class spelling bee', { smarts: 2 }, 2], ['talent', '🎤', 'School talent show', { creative: 2 }, 5]],
        middle: [['dance', '🪩', 'Go to the school dance', { social: 2 }, 6], ['sciproj', '🌋', 'Build a science-fair volcano', { smarts: 2 }, 1], ['lunchtable', '🍱', 'Find a new lunch table', { social: 1.5 }, 4], ['yearbook', '📸', 'Join the yearbook committee', { creative: 1.5 }, 3], ['mathleague', '➗', 'Math league meet', { smarts: 2 }, 0], ['pe', '🏃', 'Go all-out in gym class', { athletic: 2 }, 2]],
        high: [['homecoming', '👑', 'Go to homecoming', { social: 2 }, 8], ['prom', '💃', 'Go to prom', { social: 2.5 }, 10], ['ap', '🧪', 'Take an AP class', { smarts: 2.5 }, 0], ['play', '🎭', 'Audition for the school play', { creative: 2.5 }, 5], ['pep', '📣', 'Pep rally', { social: 1 }, 4], ['president', '🗳️', 'Run for class president', { social: 2, drive: 1 }, 8], ['debateround', '🗣️', 'Compete in a debate round', { social: 1.5, smarts: 1.5 }, 3]]
    };
    KL.schoolAct = (s, id) => {
        const k = s.kid, st = KL.schoolStage(age(s)), row = (KL.SCHOOL_ACTS[st] || []).find(x => x[0] === id);
        if (!row) return false;
        if (CH.movesLeft(s) <= 0) return fail('Out of time', 'Try next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        const [, icon, label, skills, pop] = row;
        for (const [n, v] of Object.entries(skills)) sk(s, n, v);
        const power = Object.keys(skills).reduce((a, n) => a + k.skills[n], 0) / Math.max(1, Object.keys(skills).length) + KL.looks(s) / 10 + U.gauss() * 18;
        const good = power > 45;
        k.popularity = U.clamp(k.popularity + (good ? pop / 2 : -Math.ceil(pop / 3)), 0, 100);
        G.adjust(s, 'happiness', good ? 6 : -2);
        if (id === 'president') { if (power > 70) { k.leadership = true; return say('🗳️ You won!', 'Class president. Your speech promised longer lunch. (+leadership for college apps)'); } return say('🗳️ You lost', 'The kid who promised a pizza party won. Politics.', 'info'); }
        if (id === 'debateround') return KL.debate(s);
        if (id === 'prom' || id === 'homecoming') { const fr = k.friends[0]; return say(`${icon} ${label.replace('Go to ', '')}`, good ? `${fr ? `You went with ${fr.name} and a group.` : 'You went with a group.'} You danced, took a hundred photos, and someone cried in the bathroom (happily).` : 'You stood by the wall most of the night. The DJ played your song at least.', good ? 'good' : 'info'); }
        return say(`${icon} ${label}`, good ? U.pick(['It went great. People noticed.', 'You nailed it.', 'Best day of the month.']) : U.pick(['It was... fine.', 'Not your finest moment, but you showed up.', 'Somebody laughed. Not with you.']), good ? 'good' : 'info');
    };
    // Debate: pick a strategy, the judge has a hidden preference.
    KL.debate = (s) => {
        const k = s.kid, styles = ['logic', 'passion', 'rebuttal'];
        const pick = s._debatePick && styles.includes(s._debatePick) ? s._debatePick : U.pick(styles); delete s._debatePick;
        const judge = U.pick(styles), skill = (k.skills.social + k.skills.smarts) / 2 + (k.clubs.includes('debate') ? 12 : 0) + (k.clique === 'debaters' ? 6 : 0);
        const win = U.chance(U.clamp(0.2 + skill / 150 + (pick === judge ? 0.3 : 0), 0.05, 0.95));
        k.debateWins = (k.debateWins || 0) + (win ? 1 : 0);
        if (win) { G.adjust(s, 'happiness', 6); k.popularity = U.clamp(k.popularity + 2, 0, 100); return say('🗣️ You won the round', `You went with ${pick}; the judge loved ${judge}. ${pick === judge ? 'You read the room perfectly.' : 'You won anyway on skill.'} (${k.debateWins} wins so far)`); }
        return say('🗣️ Lost the round', `You led with ${pick}; the judge wanted ${judge}. Next time read the judge first.`, 'info');
    };
    // ---- Gigs (one-off cash) ---------------------------------------------------------------------------
    D.GIGS = {
        lemonade: { icon: '🍋', name: 'Lemonade stand', min: 6, months: [5, 6, 7, 8], pay: [8, 40], skill: 'business', desc: 'Summer only.' },
        rake: { icon: '🍂', name: 'Rake neighbors\' leaves', min: 8, months: [9, 10, 11], pay: [20, 60], skill: 'drive', desc: 'Fall only.' },
        snow: { icon: '❄️', name: 'Shovel snow', min: 9, months: [12, 1, 2, 3], pay: [25, 80], skill: 'drive', desc: 'Winter only, after a storm.' },
        dogwalk: { icon: '🐕', name: 'Walk dogs', min: 9, pay: [20, 70], skill: 'drive' },
        petsit: { icon: '🐈', name: 'Pet-sit for a neighbor', min: 10, pay: [30, 90], skill: 'social' },
        sell: { icon: '🧸', name: 'Sell old toys online', min: 11, pay: [15, 120], skill: 'business' },
        babysit1: { icon: '🍼', name: 'Babysit for one night', min: 12, pay: [40, 100], skill: 'social' },
        tutor1: { icon: '📐', name: 'Tutor a younger kid', min: 13, pay: [30, 90], skill: 'smarts' },
        carwash1: { icon: '🧽', name: 'Wash a neighbor\'s car', min: 11, pay: [15, 40], skill: 'drive' }
    };
    KL.monthOfYear = (s) => ((s.month - 1) % 12) + 1;
    KL.gigBlock = (s, id) => { const g = D.GIGS[id]; if (age(s) < g.min) return `Ages ${g.min}+`; if (g.months && !g.months.includes(KL.monthOfYear(s))) return g.desc; return ''; };
    KL.gig = (s, id) => {
        const g = D.GIGS[id], k = s.kid; if (!g) return false;
        const b = KL.gigBlock(s, id); if (b) return fail('Not right now', b);
        if (CH.movesLeft(s) <= 0) return fail('Out of time', 'School comes first. Try next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        const rich = s.family ? 1 + rank(s.family) * 0.15 : 1;
        const pay = Math.round(U.rand(g.pay[0], g.pay[1]) * (0.7 + k.skills[g.skill] / 150) * rich);
        s.cash += pay; k.earned += pay; sk(s, g.skill, 1); sk(s, 'drive', 0.5);
        return say(`${g.icon} ${g.name}`, `You made ${U.money(pay)}. ${U.pick(['Your own money. It feels different.', 'Your hands are tired. Your wallet isn\'t.', 'A regular customer, maybe!'])}`);
    };

    // ---- Kid shopping ---------------------------------------------------------------------------------
    KL.KID_SHOP = {
        bike: { icon: '🚲', name: 'Bike', cost: 150, min: 5, happy: 6, skill: ['athletic', 2] },
        skateboard: { icon: '🛹', name: 'Skateboard', cost: 90, min: 8, happy: 5, skill: ['athletic', 2], pop: 2 },
        console: { icon: '🎮', name: 'Video game console', cost: 400, min: 7, happy: 10, pop: 2 },
        phone: { icon: '📱', name: 'Phone', cost: 300, min: 10, happy: 8, pop: 4, social: 6 },
        clothes: { icon: '👟', name: 'New clothes & sneakers', cost: 140, min: 8, happy: 5, looks: 4, pop: 2, repeat: true },
        guitar: { icon: '🎸', name: 'Guitar', cost: 180, min: 7, happy: 4, instrument: true },
        keyboard: { icon: '🎹', name: 'Keyboard', cost: 250, min: 5, happy: 4, instrument: true },
        drums: { icon: '🥁', name: 'Drum kit', cost: 600, min: 8, happy: 6, instrument: true },
        violin: { icon: '🎻', name: 'Violin', cost: 300, min: 5, happy: 3, instrument: true },
        gloves: { icon: '🥊', name: 'Boxing gloves', cost: 60, min: 8, happy: 3, skill: ['athletic', 1] },
        beater: { icon: '🚙', name: 'Used car (a beater)', cost: 3500, min: 16, happy: 15, pop: 6, car: true, needs: 'license' },
        newcar: { icon: '🚗', name: 'Brand-new car', cost: 24000, min: 16, happy: 25, pop: 12, car: true, needs: 'license' }
    };
    KL.buyBlock = (s, id) => { const x = KL.KID_SHOP[id], k = s.kid; if (age(s) < x.min) return `Ages ${x.min}+`; if (x.needs && !k.milestones[x.needs]) return 'Needs a driver\'s license'; if (!x.repeat && k.gear.includes(id)) return 'You have one'; if (x.car && k.gear.some(g => KL.KID_SHOP[g] && KL.KID_SHOP[g].car)) return 'You have a car'; return ''; };
    const gotIt = (s, id) => {
        const x = KL.KID_SHOP[id], k = s.kid;
        if (!x.repeat) k.gear.push(id);
        G.adjust(s, 'happiness', x.happy || 0);
        if (x.skill) sk(s, x.skill[0], x.skill[1]);
        if (x.looks) KL.addLooks(s, x.looks);
        if (x.pop) k.popularity = U.clamp(k.popularity + x.pop, 0, 100);
        if (x.social) G.adjust(s, 'socialLife', x.social);
    };
    KL.buy = (s, id) => {
        const x = KL.KID_SHOP[id]; if (!x) return false;
        const b = KL.buyBlock(s, id); if (b) return fail('Can\'t buy that', b);
        if (s.cash < x.cost) return fail('Not enough money', `${x.name} costs ${U.money(x.cost)}. You have ${U.money(s.cash)}. Ask your parents, or earn it.`);
        s.cash -= x.cost; gotIt(s, id);
        return say(`${x.icon} Bought: ${x.name}`, `With your own money (${U.money(x.cost)}). It feels earned.`);
    };
    KL.askBuy = (s, id) => {
        const x = KL.KID_SHOP[id], f = s.family; if (!x) return false;
        const b = KL.buyBlock(s, id); if (b) return fail('Can\'t get that', b);
        if (!f) return fail('No one to ask', 'Foster parents can\'t cover extras.');
        if (CH.movesLeft(s) <= 0) return fail('Not this month', 'Ask next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        const budget = Math.max(50, (KL.familyWorth(f) + F.income(f) * 12) / 400);
        const odds = U.clamp(0.15 + f.generosity / 180 + F.bond(s) / 400 - x.cost / budget * 0.5 - f.hardship * 0.3 + (age(s) >= 16 && x.car && RICH.includes(f.bracket) ? 0.3 : 0), 0.02, 0.95);
        if (!U.chance(odds)) return say(`${x.icon} "Save up for it"`, `Your parents said no to the ${x.name.toLowerCase()} (odds were about ${Math.round(odds * 100)}%).`, 'info');
        BG.family.spend(f, x.cost); gotIt(s, id);
        return say(`${x.icon} ${x.car ? 'Keys in your hand!' : 'They said yes!'}`, `Your parents bought you the ${x.name.toLowerCase()}.${x.car ? ' A bow on the hood and everything.' : ''}`);
    };

    // ---- Teen trouble and adventures (with little minigames) -------------------------------------------
    // Each "game" asks you to pick; the risks you see are the real odds.
    D.CRIMES = {
        shoplift: { icon: '🛍️', name: 'Shoplift', min: 12, game: 'aisles', reward: [15, 80], heat: 0.25, trouble: 8, desc: 'Three aisles. The guard watches one.' },
        graffiti: { icon: '🎨', name: 'Tag a wall', min: 12, game: 'push', reward: [0, 0], heat: 0.12, trouble: 6, pop: 3, desc: 'Each extra letter: more cred, more risk.' },
        mailbox: { icon: '📫', name: 'Smash mailboxes', min: 13, game: 'push', reward: [0, 0], heat: 0.15, trouble: 8, pop: 2, desc: 'Push your luck down the street.' },
        fight: { icon: '👊', name: 'Pick a fight', min: 12, game: 'fight', reward: [0, 0], heat: 0.2, trouble: 10, desc: 'Swing, talk, or walk.' },
        party: { icon: '🍺', name: 'Drink at a party', min: 14, game: 'drinks', reward: [0, 0], heat: 0.15, trouble: 7, pop: 4, desc: 'How many do you have?' },
        joyride: { icon: '🚘', name: 'Joyride a "borrowed" car', min: 14, game: 'speed', reward: [0, 0], heat: 0.3, trouble: 14, pop: 5, desc: 'How fast do you go?' },
        break: { icon: '🏚️', name: 'Break into an empty house', min: 15, game: 'aisles', reward: [40, 300], heat: 0.35, trouble: 16, desc: 'Three windows. One has an alarm.' }
    };
    D.ADVENTURES = {
        cliff: { icon: '🌊', name: 'Cliff jumping', min: 12, game: 'height', desc: 'Pick the ledge.' },
        skate: { icon: '🛹', name: 'Skate the big stairs', min: 10, game: 'height', desc: 'Pick the set.' },
        dirtbike: { icon: '🏍️', name: 'Ride a dirt bike', min: 13, game: 'speed', desc: 'How fast on the trails?' },
        roof: { icon: '🏢', name: 'Climb the water tower', min: 13, game: 'height', desc: 'How high do you go?' },
        sled: { icon: '🛷', name: 'Sled Dead Man\'s Hill', min: 8, game: 'speed', winter: true, desc: 'Winter only.' },
        urbex: { icon: '🔦', name: 'Explore an abandoned factory', min: 13, game: 'push', desc: 'How deep do you go?' }
    };
    // The choices each game offers: [label, risk mult, reward mult].
    KL.GAMES = {
        aisles: [['Aisle 1', 1, 1], ['Aisle 2', 1, 1], ['Aisle 3', 1, 1]],
        push: [['Do a little and leave', 0.6, 0.6], ['Keep going', 1.2, 1.2], ['Go all out', 2, 1.8]],
        fight: [['Swing first', 1.3, 1.4], ['Trash-talk them down', 0.8, 0.8], ['Walk away', 0.2, 0.2]],
        drinks: [['Just one', 0.5, 0.5], ['A few', 1.2, 1.2], ['Keep up with the seniors', 2.2, 1.8]],
        speed: [['Cruise', 0.5, 0.5], ['Fast', 1.2, 1.2], ['Floor it', 2.4, 2]],
        height: [['The low one', 0.5, 0.5], ['The middle one', 1.2, 1.2], ['The highest', 2.5, 2]]
    };
    KL.crimeBlock = (s, id, adv) => { const c = (adv ? D.ADVENTURES : D.CRIMES)[id], k = s.kid; if (age(s) < c.min) return `Ages ${c.min}+`; if (c.winter && ![12, 1, 2].includes(KL.monthOfYear(s))) return 'Winter only'; if (k.juvie > 0) return 'You\'re in juvenile detention'; if (k.injured > 0 && adv) return 'Still healing'; return ''; };
    // Death in childhood (accidents). Ends this life; the game asks you to start a new one.
    // Rich kids: 0 none, 1 wealthy, 2 old money, 3 billionaires. Lawyers, fixers and the best doctors.
    KL.privilege = (s) => { const f = s.family; if (!f || s.stage === 'adult') return 0; return f.billionaire ? 3 : f.bracket === 'dynasty' ? 2 : f.bracket === 'wealthy' ? 1 : 0; };
    KL.privilegeText = (s) => ['', '💼 Wealthy family: a lawyer on call, fewer consequences, and the best doctors money can buy.', '👑 Old money: the family lawyer makes trouble disappear, and you get world-class medical care. You\'re close to untouchable.', '💎 Billionaire family: lawyers, fixers and a private medevac. You are basically invincible.'][KL.privilege(s)];
    KL.die = (s, cause) => {
        const p = KL.privilege(s);
        if (p && U.chance([0, 0.92, 0.97, 0.99][p])) { // a medevac, a trauma team on call, a miracle money can buy
            KL.injure(s, U.randInt(2, 4), `🚁 It should have killed you (${cause}). A private medevac helicopter got you to a trauma center in minutes, and the best surgeons in the state were waiting`);
            return;
        }
        s.dead = true; s.deathMonth = s.month; s.deathCause = cause; G.note('🕯️ A life cut short', `${s.player.first} died at ${age(s)}: ${cause}.`, 'bad'); };
    KL.injure = (s, months, what) => {
        const k = s.kid, p = KL.privilege(s);
        if (p) { // beyond excellent care: private suite, top specialists, a physical therapist at home
            months = Math.max(1, Math.ceil(months * [1, 0.5, 0.4, 0.3][p]));
            const bill = Math.round((8000 + months * 15000) * p);
            k.injured = Math.max(k.injured, months); G.adjust(s, 'happiness', -5); BG.family.spend(s.family, bill);
            G.note('🏥 Injured, and cared for like royalty', `${what}. A private hospital suite, the country's top specialist flown in, and a physical therapist at home every day. Back on your feet in ${months} month${months > 1 ? 's' : ''}, good as new. (Your parents paid ${U.money(bill)} without blinking.)`, 'info');
            return;
        }
        k.injured = Math.max(k.injured, months); G.adjust(s, 'happiness', -12);
        const bill = 400 + months * 600; if (s.family) BG.family.spend(s.family, bill); else s.cash -= Math.round(bill / 4);
        sk(s, 'athletic', -2);
        G.note('🩼 Injured', `${what}. ${months} month${months > 1 ? 's' : ''} to heal (one fewer move each month). Medical bills: ${U.money(bill)}${s.family ? ' (your parents paid)' : ''}.`, 'bad');
    };
    KL.play = (s, kind, id, choice) => {
        const adv = kind === 'adv', c = (adv ? D.ADVENTURES : D.CRIMES)[id], k = s.kid;
        if (!c) return false;
        const b = KL.crimeBlock(s, id, adv); if (b) return fail('Can\'t do that', b);
        if (CH.movesLeft(s) <= 0) return fail('Out of time', 'Try next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        const opts = KL.GAMES[c.game], o = opts[U.clamp(Number(choice) || 0, 0, opts.length - 1)];
        const adventurous = (s.persona || []).includes('adventurous');
        if (adv) {
            const skill = k.skills.athletic / 100;
            const hurt = U.clamp(0.06 * o[1] * (1.3 - skill), 0.005, 0.45), dead = hurt * (o[1] >= 2 ? 0.06 : 0.015);
            if (U.chance(dead)) { KL.die(s, `a ${c.name.toLowerCase()} accident`); return true; }
            if (U.chance(hurt)) { KL.injure(s, o[1] >= 2 ? U.randInt(3, 6) : U.randInt(1, 2), `${c.icon} ${c.name} went wrong: ${U.pick(['a broken arm', 'a sprained ankle', 'stitches in your chin', 'a concussion', 'a cracked collarbone'])}`); return true; }
            const thrill = Math.round(6 * o[2]); G.adjust(s, 'happiness', thrill + (adventurous ? 3 : 0)); sk(s, 'athletic', o[2]); k.popularity = U.clamp(k.popularity + Math.round(o[2] * 2), 0, 100);
            return say(`${c.icon} ${c.name}`, `${o[0]}: ${U.pick(['Your heart is still pounding.', 'Everyone filmed it. You\'re a legend for a week.', 'You did it and you\'re fine. Barely.'])} (+${thrill} happiness)`);
        }
        // Crimes.
        let caught = false, extra = '';
        if (c.game === 'aisles') { const guard = U.randInt(0, 2), cam = U.chance(0.1); caught = Number(choice) === guard || cam; extra = Number(choice) === guard ? `The guard was right there in ${id === 'break' ? 'window' : 'aisle'} ${guard + 1}.` : cam ? `You dodged the guard (${id === 'break' ? 'window' : 'aisle'} ${guard + 1}), but a hidden camera caught you.` : `The guard was in ${id === 'break' ? 'window' : 'aisle'} ${guard + 1}.`; }
        else caught = U.chance(U.clamp((c.heat * o[1] + k.record * 0.04) * [1, 0.55, 0.4, 0.3][KL.privilege(s)], 0.01, 0.85));
        const priv = KL.privilege(s);
        if (caught && priv && U.chance([0, 0.45, 0.6, 0.75][priv])) { caught = false; extra += ` They caught you, then recognized the ${s.family.last} name. A phone call later, it never happened.`; }
        if (c.game === 'fight' && Number(choice) !== 2) { const dl = BG.defense ? BG.defense.level(s) : 0, win = U.chance(U.clamp(0.3 + k.skills.athletic / 150 + dl * 0.45, 0.1, 0.95)); if (dl >= 0.3) G.note(win ? '🥋 Training pays off' : '🥋 Not your day', win ? 'You kept your guard up, slipped the first swing and ended it fast. Nobody is picking on you again.' : 'Even with your training, it was two on one. You held your own, though.', win ? 'good' : 'info'); if (!win && U.chance(0.35)) KL.injure(s, 1, '👊 You lost the fight: a black eye and a split lip'); }
        if ((c.game === 'speed' && Number(choice) === 2 && U.chance(0.06)) || (c.game === 'drinks' && Number(choice) === 2 && U.chance(0.02))) { if (U.chance(c.game === 'speed' ? 0.25 : 0.4)) { KL.die(s, c.game === 'speed' ? 'a car crash while joyriding' : 'alcohol poisoning at a party'); return true; } KL.injure(s, U.randInt(2, 5), c.game === 'speed' ? '🚘 You wrapped the car around a pole' : '🚑 Your friends called 911 when you wouldn\'t wake up'); caught = true; }
        k.trouble = U.clamp(k.trouble + c.trouble * o[1], 0, 100);
        if (!caught) {
            const take = c.reward[1] ? Math.round(U.rand(c.reward[0], c.reward[1]) * o[2]) : 0; s.cash += take;
            G.adjust(s, 'happiness', 5); if (c.pop) k.popularity = U.clamp(k.popularity + Math.round(c.pop * o[2]), 0, 100);
            return say(`${c.icon} Got away with it`, `${o[0]}. ${extra}${take ? ` You walked off with ${U.money(take)} worth of stuff.` : ' Nobody saw a thing.'} (+trouble)`, 'info');
        }
        return KL.busted(s, c, extra);
    };
    KL.busted = (s, c, extra = '') => {
        const k = s.kid;
        const police = U.chance(0.45 + k.record * 0.1);
        const ing = { shoplift: 'shoplifting', graffiti: 'tagging a wall', mailbox: 'smashing mailboxes', fight: 'fighting', party: 'drinking at a party', joyride: 'joyriding in a stolen car', break: 'breaking into a house' }[Object.keys(D.CRIMES).find(k2 => D.CRIMES[k2] === c)] || 'getting into trouble';
        if (!police) { CH.caught(s, ing); return say(`${c.icon} Busted`, `${extra} A neighbor called your parents instead of the cops.`, 'bad'); }
        const priv = KL.privilege(s);
        if (priv) { // the family lawyer
            const fee = Math.round(U.rand(5000, 25000) * priv / 500) * 500, clean = U.chance([0, 0.85, 0.95, 1][priv]);
            const who = s.family.parents.filter(p => p.alive)[0];
            BG.family.spend(s.family, fee); G.adjust(s, 'happiness', -2);
            if (!clean) k.record++;
            if (s.family.strictness > 65) CH.caught(s, ing);
            return say('⚖️ The family lawyer handled it', `${extra} You were arrested, and home before dinner. ${who ? who.role + '\'s' : 'The family'} lawyer ${clean ? 'got the charges dropped and your record sealed. Officially, nothing happened.' : 'got it down to community service (it still went on your record).'} Legal fees: ${U.money(fee)}. No juvie for kids like you.`, 'info');
        }
        k.record++; G.adjust(s, 'happiness', -10); if (s.family) F.adjustBond(s, -8);
        if (k.record >= 3 || c.trouble >= 14) {
            const m = U.randInt(2, 6); k.juvie = m; k.trouble = U.clamp(k.trouble + 10, 0, 100); k.history.juvie = true;
            return say(`🚔 Juvenile detention`, `${extra} Arrested (${k.record} on your record). A judge sent you to juvie for ${m} months: no fun, fewer moves, and colleges will see it.`, 'bad');
        }
        if (s.family) BG.family.spend(s.family, 500);
        CH.caught(s, ing);
        return say(`🚓 Arrested`, `${extra} The police brought you home in the back of a cruiser. Your parents paid a $500 fine. That's ${k.record} on your record; three and it's juvie.`, 'bad');
    };

    // ---- Memories: the moments that make a childhood ----------------------------------------------------
    // [min age, max age, when(s), warm text, cold text (unloved home), happiness]
    const M = (a, b, title, warm, cold, h = 5, when) => ({ a, b, title, warm, cold, h, when });
    KL.MEMORIES = [
        M(0, 1, '😊 First smile', (s, p) => U.pf(p, `You smiled at ${p.name} for the first time. {They} cried a little.`), () => 'You smiled at the ceiling fan. It didn\'t smile back.', 3),
        M(0, 2, '🦷 First tooth', (s, p) => `Your first tooth came in. ${p.role} took 40 photos of it.`, () => 'Your first tooth came in. Nobody noticed for a week.', 2),
        M(0, 3, '💤 Fell asleep on a chest', (s, p) => U.pf(p, `You fell asleep on ${p.role}'s chest during a ball game. {They} didn't move for two hours.`), null, 4),
        M(2, 4, '❄️ First snow', (s, p) => `You saw snow for the first time. ${p.role} helped you catch flakes on your tongue.`, () => 'You watched the snow from the window by yourself.', 4),
        M(2, 6, '🏰 Blanket fort', (s, p) => `You and ${p.role} built a blanket fort and ate dinner in it.`, null, 5),
        M(3, 5, '🎒 First day of preschool', (s, p) => U.pf(p, `${p.role} walked you to the door. You didn't cry. {They} did.`), () => 'You walked in alone. The other kids had their parents.', 3),
        M(5, 8, '🦷 Lost a tooth', (s, p) => `The tooth fairy left you ${U.money([1, 2, 5, 5, 20, 100][rank(s.family)])}!`, () => 'You lost a tooth. The tooth fairy forgot.', 4, (s) => true),
        M(5, 9, '🏊 Learned to swim', (s, p) => `${p.role} held you up until you said "let go." You swam.`, null, 5),
        M(4, 12, '🎂 Birthday party', (s, p) => `${['A cake in the kitchen and three friends', 'Pizza, a bounce house and your whole class', 'A party at a trampoline park', 'A pony, a magician and a professional photographer', 'A party on the family yacht', 'A party with a celebrity performer flown in'][rank(s.family)]}. Best birthday ever.`, () => 'Your birthday came and went. Someone remembered at dinner.', 7, (s) => KL.birthday(s)),
        M(3, 12, '🎄 Holiday morning', (s, p) => `You woke everyone up at 5 a.m. ${['One small present, wrapped with love', 'A pile of presents and pancakes', 'Too many presents to count'][Math.min(2, Math.floor(rank(s.family) / 2))]}.`, () => 'The holidays were quiet. Too quiet.', 6, (s) => KL.monthOfYear(s) === 12),
        M(6, 13, '🚗 Family road trip', (s, p) => RICH.includes(s.family.bracket) ? 'A family trip to Europe. You ate gelato every single day.' : 'A road trip with bad snacks and the same five songs. You loved it.', () => 'Your family didn\'t go anywhere this summer.', 7, (s) => [6, 7, 8].includes(KL.monthOfYear(s))),
        M(7, 12, '🌌 Stargazing', (s, p) => `${p.role} woke you up at night to watch a meteor shower from the backyard.`, null, 5),
        M(8, 13, '🎭 Your recital', (s, p) => `${p.role} was in the front row, filming the whole thing, waving.`, () => 'You looked for your parents in the audience. Their seats were empty.', 5),
        M(10, 14, '🏀 Coached you', (s, p) => `${p.role} spent all weekend teaching you to shoot free throws.`, null, 4),
        M(12, 16, '💘 First crush', () => `You can't stop thinking about ${U.pick(D.NAMES[U.pick(['girl', 'boy'])])} from ${U.pick(['math', 'homeroom', 'the bus'])}.`, null, 4),
        M(13, 17, '💔 First heartbreak', (s, p) => `It ended. ${p.role} brought you ice cream and didn't say "I told you so."`, () => 'It ended. You cried in your room. Nobody knocked.', -4),
        M(15, 17, '🚙 Driving lessons', (s, p) => `${p.role} gripped the door handle the whole time but said you did great.`, () => 'You learned to drive from YouTube videos and a friend\'s older brother.', 4),
        M(13, 17, '🌙 Late-night talk', (s, p) => `You and ${p.role} talked in the kitchen until 1 a.m. about life, regrets and what you want to be.`, null, 6),
        M(14, 17, '🎤 First concert', () => 'Your first real concert. Your ears rang for two days.', null, 6)
    ];
    KL.memoryTick = (s) => {
        const k = s.kid, a = age(s), f = s.family;
        if (!kidOK(s) || !U.chance(0.33)) return;
        const warm = f && f.love >= 40 && alive(f).length;
        const list = KL.MEMORIES.filter(m => a >= m.a && a <= m.b && (!m.when || m.when(s)) && !k.memories.some(x => x.title === m.title && (m.when ? x.a === a : true)) && (warm || m.cold));
        if (!list.length) return;
        const m = U.pick(list), p = warm ? U.pick(alive(f)) : null;
        const text = warm ? m.warm(s, p) : m.cold(s, p);
        if (warm && /tooth fairy left/.test(text)) s.cash += [1, 2, 5, 5, 20, 100][rank(f)];
        G.adjust(s, 'happiness', warm ? m.h : -3); if (warm) F.adjustBond(s, 2);
        k.memories.unshift({ title: m.title, text, a, warm: !!warm }); if (k.memories.length > 40) k.memories.length = 40;
        G.note(m.title, text, warm ? 'good' : 'bad');
    };

    // ---- Parents grow old; when they die you inherit -----------------------------------------------------
    KL.deathChance = (a) => a < 45 ? 0.00006 : a < 65 ? 0.0002 * Math.pow(1.08, a - 45) : Math.min(0.4, 0.0009 * Math.pow(1.095, a - 65));
    KL.parentTick = (s) => {
        const f = s.family; if (!f || s.dead) return;
        KL.initParents(s);
        for (const p of f.parents) {
            if (!p.alive || p.isFormerSelf) continue;
            if (s.endless && s.stage !== 'adult') continue;
            if (U.chance(KL.deathChance(KL.parentAge(s, p)))) KL.parentDies(s, p);
        }
    };
    KL.ESTATE_TAX = 0.4;
    KL.parentDies = (s, p) => {
        const f = s.family, a = age(s), pa = KL.parentAge(s, p);
        p.alive = false; p.died = s.month; p.diedAge = pa;
        const kid = s.stage !== 'adult';
        G.adjust(s, 'happiness', kid ? -30 : -15); if (s.kid) s.kid.history.loss = true;
        G.note(`🕯️ ${p.role} passed away`, `${p.name} died at ${pa}. ${p.bond >= 70 ? 'You were so close. The house is so quiet now.' : p.bond < 35 ? 'Things were complicated between you. Grief is complicated too.' : `You miss ${U.pro(p).them} already.`}`, 'bad');
        const left = alive(f);
        const heirs = 1 + KL.bornSibs(s).length;
        if (left.length && f.together) { // the surviving spouse keeps the household; a small bequest to each kid
            const gift = Math.round(Math.max(0, KL.familyWorth(f)) * 0.04 / heirs);
            if (gift >= 100) KL.receive(s, gift, `${p.name}'s will left each child a gift`);
            return;
        }
        // Last parent (or divorced): the estate is split between you and your siblings.
        const gross = Math.max(0, KL.familyWorth(f)) * (left.length ? 0.5 : 1);
        const tax = Math.max(0, gross - (D.ESTATE_EXEMPTION || 13990000)) * KL.ESTATE_TAX;
        const share = Math.round((gross - tax) / heirs);
        const crownProps = (f.properties || []).filter(x => x.crown), ownProps = (f.properties || []).filter(x => !x.crown);
        if (!left.length) { f.savings = 0; f.cash = 0; f.debt = 0; f.properties = crownProps; } else { f.savings = Math.round(f.savings * 0.5); f.cash = Math.round((f.cash || 0) * 0.5); f.properties = [...crownProps, ...ownProps.filter((x, i) => i % 2)]; }
        if (share > 0) KL.receive(s, share, `The estate${ownProps.length && !left.length ? ', homes and all,' : ''} was split ${heirs} way${heirs > 1 ? 's' : ''}${tax ? ` after ${U.money(tax)} in estate tax` : ''}`);
        if (!left.length && kid) KL.guardian(s);
    };
    KL.receive = (s, amt, why) => {
        if (s.stage !== 'adult') { s.trustFund = (s.trustFund || 0) + amt; G.note('📜 Inheritance (in trust)', `${why}: ${U.money(amt)} is yours, held in a trust fund until you turn 18.`, 'info'); }
        else { s.cash += amt; G.note('📜 Inheritance', `${why}: ${U.money(amt)} landed in your checking account.`, 'good'); }
        s.inherited = (s.inherited || 0) + amt;
    };
    // An orphaned kid moves in with an aunt or uncle (same last name, a bracket near the old family).
    KL.guardian = (s) => {
        const old = s.family, br = Object.keys(D.FAMILY_BRACKETS)[U.clamp(rank(old) + U.randInt(-2, 0), 0, 5)];
        const single = U.chance(0.4);
        const nf = F.make(s, { bracket: br, single, last: old.last, love: U.randInt(45, 85) });
        nf.parents.forEach(p => { p.role = ['Mom', 'Mama'].includes(p.role) ? 'Aunt' : 'Uncle'; p.bond = 40; p.look = null; });
        nf.origin = 'guardian'; nf.pets = old.pets || []; nf.properties = [];
        s.formerFamilies = [...(s.formerFamilies || []), { last: old.last, parents: old.parents.map(p => p.name), why: 'both parents died', month: s.month }];
        s.family = nf; KL.initParents(s);
        G.note('🏠 Living with family', `You moved in with your ${nf.parents.map(p => `${p.role.toLowerCase()} ${p.name}`).join(' and ')}. ${D.FAMILY_BRACKETS[br].name}, ${nf.home}. ${nf.pets.length ? `${nf.pets[0].name} came with you.` : ''}`, 'info');
    };

    // ---- Monthly --------------------------------------------------------------------------------------
    const ftick = F.tick;
    F.tick = (s, ...r) => { const out = ftick(s, ...r); KL.parentTick(s); return out; };
    const tick = CH.tick;
    CH.tick = (s, budget) => {
        const out = tick(s, budget);
        if (!kidOK(s)) return out;
        const k = s.kid, a = age(s);
        KL.looksTick(s);
        if (k.injured > 0) k.injured--;
        if (k.juvie > 0) { G.adjust(s, 'happiness', -4); if (--k.juvie === 0) G.note('🚪 Out of juvie', 'You\'re home. Everyone is watching to see what you do next.', 'info'); }
        if (s.family && s.family.love < 35 && U.chance(0.3)) unmet(s);
        // Popularity drifts toward what you bring.
        const cl = k.clique && D.CLIQUES[k.clique];
        const target = 4 + k.skills.social * 0.3 + KL.looks(s) * 0.22 + (cl ? cl.pop : 0) + Math.min(8, k.friends.length * 1.5) + (k.gear.includes('phone') ? 2 : 0) + (k.trouble > 30 && k.trouble < 70 ? 3 : k.trouble >= 70 ? -6 : 0) + (s.family && s.family.reputation > 40 ? 3 : 0);
        k.popularity = U.clamp(k.popularity + (target - k.popularity) * 0.08, 0, 100);
        if (cl) { sk(s, cl.skill, 0.4); if (cl.trouble) k.trouble = U.clamp(k.trouble + cl.trouble * 0.5, 0, 100); }
        // Friendships fade without time together; best friends come with stories.
        for (const fr of k.friends) fr.close = U.clamp(fr.close - (fr.seen && s.month - fr.seen < 2 ? 0 : 1.5), 0, 100);
        const lost = k.friends.filter(fr => fr.close <= 5); if (lost.length) { k.friends = k.friends.filter(fr => fr.close > 5); G.note('🍂 Drifted apart', `You and ${lost.map(x => x.name).join(' and ')} don't really talk anymore.`, 'info'); }
        if (k.friends.length && U.chance(0.06)) { const fr = U.pick(k.friends); G.adjust(s, 'happiness', 3); G.note(`🫂 ${fr.name}`, U.pick([`${fr.name} saved you a seat without being asked.`, `${fr.name} remembered your birthday before anyone else.`, `${fr.name} stuck up for you when someone was mean.`]), 'good'); fr.close = U.clamp(fr.close + 4, 0, 100); }
        // Siblings being born.
        for (const x of s.siblings || []) if (KL.sibAge(s, x) === 0 && !x.bornNoted && KL.birthday(s)) { x.bornNoted = true; G.note(`👶 A baby ${x.sex === 'girl' ? 'sister' : 'brother'}!`, `${x.name} was born. You're a big ${['Female', 'Trans MTF'].includes(s.identity.gender) ? 'sister' : ['Male', 'Trans FTM'].includes(s.identity.gender) ? 'brother' : 'sibling'} now.`, 'good'); G.adjust(s, 'happiness', 6); }
        // A new school: popularity resets, skewed by how the last one went.
        const st = KL.schoolStage(a);
        if (st && k.schoolStage !== st) {
            const prev = k.popularity;
            if (k.schoolStage) { k.popularity = U.clamp(38 + (prev - 50) * 0.45 + k.skills.social / 10 + U.gauss() * 6, 5, 90); k.clique = null; G.note(`${KL.SCHOOLS[st][0]} Starting ${KL.SCHOOLS[st][1].toLowerCase()}`, `New school, new hallways. ${prev >= 60 ? 'Your reputation got here before you did.' : prev < 30 ? 'A fresh start. Nobody here knows the old you.' : 'Some faces you know, a lot you don\'t.'} (Popularity now ${Math.round(k.popularity)}.)`, 'info'); }
            k.schoolStage = st;
        }
        // Teens who live dangerously sometimes pay for it.
        if (a >= 13 && U.chance(0.002 + k.trouble / 20000 + ((s.persona || []).includes('adventurous') ? 0.002 : 0))) {
            if (U.chance(0.08)) KL.die(s, U.pick(['a car accident', 'a drowning at the quarry', 'a fall from a rooftop']));
            else KL.injure(s, U.randInt(1, 3), `🚑 ${U.pick(['You fell off a friend\'s trampoline', 'You crashed your bike', 'A pickup game of football got rough', 'You slipped on ice'])}`);
        }
        KL.memoryTick(s);
        return out;
    };
    // College applications see your record.
    const strength = CH.strength;
    CH.strength = (s) => { const r = strength(s); const rec = s.kid ? -(s.kid.record || 0) * 4 - (s.kid.history.juvie ? 6 : 0) : 0; if (rec) { r.parts.record = rec; r.total = Math.round(U.clamp(r.total + rec, 0, 100)); } return r; };
    // Childhood friends come with you into adult life.
    const becomeAdult = CH.becomeAdult;
    CH.becomeAdult = (s, o) => {
        if (s.kid && s.kid.friends && s.kid.friends.length) s.oldFriends = [...s.kid.friends].sort((a, b) => b.close - a.close).slice(0, 4).map(f => ({ ...f, close: Math.round(f.close * 0.8) }));
        return becomeAdult(s, o);
    };
    KL.catchUp = (s, id) => {
        const f = (s.oldFriends || []).find(x => x.id === id); if (!f) return false;
        if (s.monthly.oldFriend) return fail('Already caught up', 'One catch-up a month.');
        s.monthly.oldFriend = true; f.close = U.clamp(f.close + 10, 0, 100);
        G.adjust(s, 'happiness', 5); G.adjust(s, 'socialLife', 6);
        return say(`🫂 ${f.name}`, U.pick([`Dinner with ${f.name}. Two hours felt like ten minutes.`, `${f.name} called. You talked about the old days until midnight.`, `You and ${f.name} did the dumb thing you used to do as kids. Still fun.`]));
    };
    const atick = F.adultTick;
    if (atick) F.adultTick = (s, ...r) => { const out = atick(s, ...r); for (const f of s.oldFriends || []) f.close = U.clamp(f.close - 0.12, 0, 100); s.oldFriends = (s.oldFriends || []).filter(f => f.close > 3); KL.looksTick(s); return out; };

    // ---- Grown-up things to buy: cars, instruments, boxing, jewelry, art ----------------------------------
    D.STUFF = {
        usedcar: { kind: 'car', icon: '🚙', name: 'Used sedan', cost: 9000, dep: 0.01, upkeep: 180, happy: 0, image: 0 },
        suv: { kind: 'car', icon: '🚐', name: 'Family SUV', cost: 38000, dep: 0.012, upkeep: 320, happy: 1, image: 0 },
        sports: { kind: 'car', icon: '🏎️', name: 'Sports car', cost: 95000, dep: 0.014, upkeep: 650, happy: 2, image: 1 },
        luxury: { kind: 'car', icon: '🚘', name: 'Luxury sedan', cost: 160000, dep: 0.013, upkeep: 900, happy: 2, image: 2 },
        supercar: { kind: 'car', icon: '🏁', name: 'Supercar', cost: 380000, dep: 0.009, upkeep: 2500, happy: 3, image: 3 },
        guitar: { kind: 'instrument', icon: '🎸', name: 'Guitar', cost: 700, dep: 0.004, upkeep: 0, happy: 1 },
        piano: { kind: 'instrument', icon: '🎹', name: 'Grand piano', cost: 25000, dep: 0.003, upkeep: 30, happy: 1, image: 1 },
        drums: { kind: 'instrument', icon: '🥁', name: 'Drum kit', cost: 1800, dep: 0.006, upkeep: 0, happy: 1 },
        violin: { kind: 'instrument', icon: '🎻', name: 'Violin', cost: 3000, dep: 0.002, upkeep: 0, happy: 1 },
        watch: { kind: 'jewelry', icon: '⌚', name: 'Luxury watch', cost: 12000, dep: -0.002, upkeep: 0, happy: 0, image: 1, looks: 2 },
        necklace: { kind: 'jewelry', icon: '📿', name: 'Gold necklace', cost: 4500, dep: 0.001, upkeep: 0, happy: 0, looks: 2 },
        diamonds: { kind: 'jewelry', icon: '💎', name: 'Diamond set', cost: 85000, dep: 0.003, upkeep: 0, happy: 1, image: 2, looks: 4 },
        ring: { kind: 'jewelry', icon: '💍', name: 'Statement ring', cost: 2500, dep: 0.002, upkeep: 0, happy: 0, looks: 1 }
    };
    D.ART_TIERS = {
        emerging: { icon: '🖌️', name: 'Emerging artist', cost: [3000, 20000], drift: 0.002, vol: 0.09 },
        established: { icon: '🖼️', name: 'Established artist', cost: [60000, 450000], drift: 0.004, vol: 0.035 },
        bluechip: { icon: '🏛️', name: 'Blue-chip masterpiece', cost: [2e6, 25e6], drift: 0.005, vol: 0.015 }
    };
    const ART_NAMES = ['Untitled (Blue)', 'Morning at the Harbor', 'Study in Red', 'The Quiet Room', 'Fragments No. 7', 'Self-Portrait with Cat', 'Composition IV', 'Field of Static', 'After the Rain', 'Neon Saint', 'Still Life with Lemons', 'The Long Table'];
    KL.artMarket = (s) => {
        if (!s.artMarket || s.artMarket.month !== Math.floor(s.month / 3)) s.artMarket = { month: Math.floor(s.month / 3), list: Object.entries(D.ART_TIERS).flatMap(([t, x]) => [0, 1].map(() => ({ id: U.uid(), tier: t, name: U.pick(ART_NAMES), artist: `${U.pick(D.NAMES.girl.concat(D.NAMES.boy))} ${U.pick(D.NAMES.last)}`, price: Math.round(U.rand(x.cost[0], x.cost[1]) / 100) * 100 }))) };
        return s.artMarket.list;
    };
    KL.stuffValue = (s) => (s.stuff || []).reduce((a, x) => a + (x.value || 0), 0);
    KL.buyStuff = (s, id) => {
        const x = D.STUFF[id]; if (!x) return false;
        if (s.cash < x.cost) return fail('Not enough cash', `${x.name} costs ${U.money(x.cost)}.`);
        if (x.kind === 'car' && s.upgrades.car && !s.stuff.some(y => y.kind === 'car')) s.carFromUpgrade = true;
        s.cash -= x.cost; s.stuff.push({ id: U.uid(), type: id, kind: x.kind, name: x.name, icon: x.icon, cost: x.cost, value: x.cost * (x.kind === 'car' ? 0.85 : x.kind === 'jewelry' ? 0.7 : 0.8), bought: s.month });
        if (x.kind === 'car') s.upgrades.car = true;
        if (x.looks) KL.addLooks(s, x.looks, 30);
        G.adjust(s, 'happiness', 6 + (x.happy || 0) * 2);
        return say(`${x.icon} Bought: ${x.name}`, `${U.money(x.cost)}.${x.kind === 'car' ? ' Cars lose value fast: it\'s worth less the moment you drive off the lot.' : x.kind === 'jewelry' ? ' Jewelry resells for less than you paid (dealers take a cut), but good pieces hold value.' : ' Playing it lifts your mood.'}`);
    };
    KL.buyArt = (s, id) => {
        const a = KL.artMarket(s).find(x => x.id === id); if (!a) return false;
        if (s.cash < a.price) return fail('Not enough cash', `${a.name} is ${U.money(a.price)}.`);
        s.cash -= a.price; s.artMarket.list = s.artMarket.list.filter(x => x !== a);
        s.stuff.push({ id: U.uid(), type: 'art', kind: 'art', tier: a.tier, name: `"${a.name}" by ${a.artist}`, icon: D.ART_TIERS[a.tier].icon, cost: a.price, value: a.price, bought: s.month });
        G.adjust(s, 'happiness', 4); if (a.tier === 'bluechip') G.adjust(s, 'prestige', 3);
        return say('🖼️ Art acquired', `You bought "${a.name}" by ${a.artist} for ${U.money(a.price)}. Art can rise or fall; emerging artists are the wildest bets. Selling costs a 10% auction fee.`);
    };
    KL.sellStuff = (s, id) => {
        const x = (s.stuff || []).find(y => y.id === id); if (!x) return false;
        const fee = x.kind === 'art' ? 0.1 : 0, got = Math.round(x.value * (1 - fee));
        s.cash += got; s.stuff = s.stuff.filter(y => y !== x);
        if (x.kind === 'car' && !s.stuff.some(y => y.kind === 'car') && !s.carFromUpgrade) s.upgrades.car = false;
        const gain = got - x.cost;
        return say(`🏷️ Sold ${x.name}`, `${U.money(got)}${fee ? ' after the auction house\'s 10%' : ''} (${gain >= 0 ? 'a gain of ' : 'a loss of '}${U.money(Math.abs(gain))}).`, gain >= 0 ? 'good' : 'info');
    };
    KL.toggleBoxing = (s) => { s.boxing = !s.boxing; return say(s.boxing ? '🥊 Joined a boxing gym' : '🥊 Quit boxing', s.boxing ? '$90/mo. Less stress, better shape, and you can take a punch now.' : 'Your gloves are hanging on a hook.', 'info'); };
    KL.stuffTick = (s) => {
        for (const x of s.stuff || []) {
            if (x.kind === 'art') { const t = D.ART_TIERS[x.tier]; x.value = Math.max(50, Math.round(x.value * (1 + t.drift + U.gauss() * t.vol))); continue; }
            const d = D.STUFF[x.type]; if (!d) continue;
            x.value = Math.max(Math.round(d.cost * (x.kind === 'car' ? 0.2 : 0.35)), Math.round(x.value * (1 - d.dep)));
            if (d.happy && s.month - x.bought < 24) G.adjust(s, 'happiness', d.happy * 0.5);
            if (d.image) s.publicImage = U.clamp((s.publicImage || 0) + d.image * 0.05, 0, 100);
        }
        if (s.boxing) { s.stress = U.clamp((s.stress || 0) - 2, 0, 100); KL.addLooks(s, 0.4, 20); }
    };
    const nw = R.netWorth;
    R.netWorth = (s) => nw(s) + KL.stuffValue(s);
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        const add = (key, label, amt) => { if (!amt) return; b.lines.push({ key, label, amount: -Math.round(amt) }); b.toCash -= Math.round(amt); b.net -= Math.round(amt); };
        const up = (s.stuff || []).reduce((a, x) => a + ((D.STUFF[x.type] || {}).upkeep || 0), 0);
        add('stuff-upkeep', '🚗 Car & collection upkeep', up);
        if (s.boxing) add('boxing', '🥊 Boxing gym', 90);
        return b;
    };
    const ptick = BG.persona.tick;
    BG.persona.tick = (s, ...r) => { const out = ptick(s, ...r); if (!s.stage || s.stage === 'adult') KL.stuffTick(s); return out; };

    // ---- Birth order, babies on the way, the favorite child, and a rock-solid marriage ------------------
    const carrier = (f) => alive(f).find(p => ['Mom', 'Mama'].includes(p.role)) || alive(f)[0];
    // Older siblings have positive gaps, younger ones negative (born later, if a parent is young enough).
    KL.arrangeSiblings = (s, o = {}, keepCount) => {
        const sibs = s.siblings || [], f = s.family;
        const flip = (x, older) => { x.gap = (older ? 1 : -1) * Math.abs(x.gap); };
        if (o.order === 'oldest') sibs.forEach(x => flip(x, false));
        else if (o.order === 'youngest') sibs.forEach(x => flip(x, true));
        else if (o.order === 'middle') sibs.forEach((x, i) => flip(x, i % 2 === 0));
        if (o.future === 'none' && !o.order) sibs.forEach(x => flip(x, true));
        const c = f && carrier(f);
        if (c && !keepCount && !o.order) s.siblings = sibs.filter(x => x.gap > 0 || KL.parentAge(s, c) - x.gap <= 44);
    };
    KL.sibTick = (s) => {
        const f = s.family; if (!f || s.stage === 'adult' || f.futureSibs === 'none') return;
        const c = carrier(f); if (!c) return;
        const pending = (s.siblings || []).some(x => KL.sibAge(s, x) < 0);
        const kids = 1 + (s.siblings || []).length;
        if (pending || KL.parentAge(s, c) > 43 || (!f.together && alive(f).length > 1)) return;
        const p = (f.futureSibs === 'more' ? 0.025 : 0.0035) * (kids >= 4 ? 0.25 : kids >= 3 ? 0.5 : 1) * (alive(f).length < 2 ? 0.3 : 1);
        if (!U.chance(p)) return;
        const sex = U.pick(['girl', 'boy']);
        (s.siblings = s.siblings || []).push({ id: U.uid(), name: KL.sibName(s, sex), sex, gap: -1, job: 'Student', close: U.randInt(50, 80), last: f.last });
        G.note('🍼 Big news', `${F.names(f)} sat you down: there's a baby on the way! You'll be a big ${['Female', 'Trans MTF'].includes(s.identity.gender) ? 'sister' : ['Male', 'Trans FTM'].includes(s.identity.gender) ? 'brother' : 'sibling'} by your next birthday.`, 'good');
    };
    // Parents with more than one kid often have a favorite.
    KL.favTick = (s) => {
        const f = s.family; if (!f || s.stage === 'adult' || age(s) < 4) return;
        const sibs = KL.bornSibs(s); if (!sibs.length) return;
        if (f.forceFav) f.favorite = 'me';
        if (!f.favorite) { f.favorite = U.chance(0.3) ? 'none' : U.chance(1 / (1 + sibs.length)) ? 'me' : U.pick(sibs).id; if (f.favorite === 'me') G.note('⭐ The favorite', 'Nobody says it out loud, but everyone knows: you\'re the favorite.', 'good'); }
        if (f.favorite === 'me') { F.adjustBond(s, 0.25); return; }
        const fav = sibs.find(x => x.id === f.favorite); if (!fav) { if (f.favorite !== 'none') f.favorite = null; return; }
        F.adjustBond(s, -0.15);
        if (U.chance(0.025)) { G.adjust(s, 'happiness', -3); G.note('😔 Second best', U.pick([`${fav.name} got the bigger room. Again.`, `Your parents missed your recital for ${fav.name}'s game.`, `"Why can't you be more like ${fav.name}?"`]), 'bad'); }
    };
    KL.favText = (s) => { const f = s.family; if (!f || !f.favorite || f.favorite === 'none') return ''; if (f.favorite === 'me') return '⭐ You\'re the favorite child.'; const x = (s.siblings || []).find(y => y.id === f.favorite); return x ? `Your parents favor ${x.name}.` : ''; };
    const moneyBase = KL.kidMoneyBase;
    KL.kidMoneyBase = (s) => moneyBase(s) * (s.family && s.family.favorite === 'me' ? 1.3 : s.family && s.family.favorite && s.family.favorite !== 'none' ? 0.8 : 1);
    const marriage = F.marriage;
    F.marriage = (s) => { const f = s.family; if (f && f.solid && f.together) { f.stability = 100; return; } return marriage(s); };
    const ftick2 = F.tick;
    F.tick = (s, ...r) => { const out = ftick2(s, ...r); try { KL.sibTick(s); KL.favTick(s); if (s.family && s.family.solid && s.family.together) s.family.stability = 100; } catch (e) { console.warn('sib tick', e); } return out; };
})(window.BG = window.BG || {});
