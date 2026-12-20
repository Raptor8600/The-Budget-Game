/* Family time and self-defense.
   - Good standing (or a warm bond) unlocks special time with your parents: a few things you can ask for each
     month, as a kid or a grown-up. The favorite gets the deluxe version, but good standing is enough.
   - Ordinary family life happens more often, especially while you're a kid: small everyday moments.
   - Martial arts and boxing build real self-defense. It matters when things get unsafe: muggings, fights,
     a stranger who follows you, an attack on a public figure, a rough night on the street. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, F = BG.family;
    const FT = BG.familytime = {}, DF = BG.defense = {};
    const age = (s) => U.age(s.month, s);
    const kid = (s) => s.stage && s.stage !== 'adult';
    const alive = (s) => s.family ? s.family.parents.filter(p => p.alive) : [];
    const PM = () => BG.parentmood;

    // ===== Self-defense ======================================================================================
    // Every month of martial arts or boxing adds training. 36 months makes you genuinely hard to push around.
    DF.training = (s) => {
        let n = 0; const k = s.kid;
        if (k && (k.clubs || []).includes('martial')) n += 1.2;
        if (k && (k.clubs || []).includes('boxing')) n += 1;
        if (s.boxing) n += 1;
        if (s.campus && (s.campus.clubs || []).some(c => /martial|box|karate|judo/i.test(c))) n += 1;
        return n;
    };
    DF.level = (s) => U.clamp((s.defense || 0) / 36, 0, 1);
    DF.label = (s) => { const l = DF.level(s); return l >= 0.9 ? '🥋 Black-belt level' : l >= 0.6 ? '🥋 Well trained' : l >= 0.3 ? '🥋 Some training' : l > 0 ? '🥋 Beginner' : ''; };
    DF.tick = (s) => {
        if (s.monthly.dfDone) return; s.monthly.dfDone = true;
        const n = DF.training(s);
        if (n) { const before = DF.level(s); s.defense = Math.min(60, (s.defense || 0) + n); if (before < 0.6 && DF.level(s) >= 0.6) G.note('🥋 You can handle yourself', 'All those hours of training show. You walk differently now: calm, aware, balanced. People notice.', 'good'); }
        else if (s.defense) s.defense = Math.max(s.defense * 0.995, 0); // it fades slowly, never fully
        DF.maybeUnsafe(s);
    };
    // Odds of getting out of a bad spot on your own.
    DF.odds = (s, base = 0.15) => U.clamp(base + DF.level(s) * 0.65 + (s.gym ? 0.05 : 0), 0.05, 0.92);
    const UNSAFE = [
        { min: 10, text: 'An older kid cornered you behind the school and demanded your stuff.', kidOnly: true, loss: 20 },
        { min: 12, text: 'Some teenagers started shoving you on the walk home.', kidOnly: true, loss: 0 },
        { min: 14, text: 'At a party, a guy wouldn\'t take no for an answer and grabbed your arm.', loss: 0 },
        { min: 16, text: 'A man followed you off the bus, closer and closer, all the way down a dark street.', loss: 60 },
        { min: 18, text: 'Someone tried to grab your bag in a parking garage.', loss: 300 },
        { min: 18, text: 'Two men cornered you outside an ATM.', loss: 400 },
        { min: 18, text: 'A drunk stranger picked a fight with you outside a bar.', loss: 0 },
        { min: 18, text: 'Someone tried to pull you out of your car at a red light.', loss: 500 }
    ];
    DF.unsafeChance = (s) => {
        const a = age(s); if (a < 10) return 0;
        const k = BG.housing && s.housing && s.housing.cur ? s.housing.cur.kind : '';
        let p = 0.008;
        if (k === 'street') p *= 5; else if (k === 'car') p *= 3; else if (k === 'couch') p *= 1.5;
        if (s.kid && (s.kid.trouble || 0) > 40) p *= 1.6;
        if (BG.highlife && BG.highlife.isRoyal && BG.highlife.isRoyal(s)) p *= 0.4; // protection officers
        return p;
    };
    DF.maybeUnsafe = (s) => { if (U.chance(DF.unsafeChance(s))) DF.encounter(s); };
    DF.encounter = (s, forced) => {
        const a = age(s), list = UNSAFE.filter(e => a >= e.min && (!e.kidOnly || kid(s))), e = forced || U.pick(list); if (!e) return;
        const lvl = DF.level(s), trained = lvl >= 0.3;
        if (U.chance(DF.odds(s))) {
            G.adjust(s, 'stress', 3); G.adjust(s, 'happiness', trained ? 3 : 0);
            const how = trained ? U.pick(['Your training took over: you broke the grip, stepped off the line and they ended up on the ground. You didn\'t even think.', 'You blocked, created distance and stood your ground exactly the way your coach drilled it. They backed off fast.', 'One clean move and it was over. You walked away shaking, but completely unhurt.', 'You stayed calm, kept your hands up and talked them down. They could tell you knew what you were doing.']) : U.pick(['You yelled, ran, and didn\'t stop until you were somewhere bright and busy.', 'You got lucky: a car pulled in and they scattered.', 'You shoved them and bolted. Heart pounding for an hour.']);
            if (trained && s.kid) s.kid.popularity = U.clamp((s.kid.popularity || 0) + 2, 0, 100);
            return G.note(trained ? '🥋 You defended yourself' : '😮‍💨 You got away', `${e.text} ${how}`, trained ? 'good' : 'info');
        }
        const loss = Math.min(Math.max(0, s.cash), e.loss); s.cash -= loss;
        G.adjust(s, 'happiness', -8); G.adjust(s, 'stress', 10);
        if (U.chance(0.3 * (1 - lvl)) && BG.kidlife && BG.kidlife.injure && kid(s)) BG.kidlife.injure(s, 1, '🩹 Bruised and shaken');
        G.note('😰 A scary moment', `${e.text} ${loss ? `They got away with ${U.money(loss)}. ` : ''}You're okay, mostly. You keep replaying it.${lvl < 0.3 ? ' (Martial arts or boxing would help you handle moments like this.)' : ''}`, 'bad');
    };

    // ===== Special time with your parents (good standing) ======================================================
    FT.eligible = (s) => { const t = PM() ? PM().standing(s) : null; return alive(s).length && !(s.family && s.family.fallingOut) && (t === 'fav' || t === 'good' || F.bond(s) >= (kid(s) ? 70 : 60)); };
    const P = (p, t) => U.pf(p, t.replace(/\{p\}/g, p.role));
    // id: {icon, name, kid: true/false/'both', min, cost, run(s, p, fav) -> [title, text]}
    FT.ACTS = {
        daytrip: { icon: '🚗', name: 'Ask for a day out, just the two of you', who: 'both', min: 4, cost: 80, lines: ['{p} took you to the coast. You ate fries on the sea wall and the gulls tried to steal them.', 'A day at the museum. {p} read every single placard out loud in a fake posh voice.', '{p} let you pick the whole day. You picked the arcade, a terrible movie and two desserts. {They} said yes to all of it.', 'You drove nowhere in particular with the windows down. {p} let you pick the music. {They} even pretended to like it.', 'A long walk in the woods. {p} told you about being your age and how scared {they} {were} all the time.', '{p} took the day off work "for a doctor\'s appointment." The doctor was a mini-golf course.', 'The two of you went to the old diner from {their} childhood. Same booth. Same pie.', 'You went thrifting. {p} found a jacket from the year {they} graduated and modeled it in the aisle.'] },
        cook: { icon: '🍳', name: 'Cook dinner together', who: 'both', min: 5, cost: 15, lines: ['{p} taught you the family recipe. "Don\'t write it down. It lives in your hands." You burned the first batch. The second was perfect.', 'Flour on the ceiling. Somehow. {p} laughed until {they} cried.', 'You made pancakes for dinner and called it "breakfast for supper night." A new tradition.', '{p} let you run the kitchen. You were very bossy. The pasta was excellent.', 'You chopped onions together and both cried and both blamed the onions.', '{p} showed you how {their} own parent used to make soup when anyone was sick. Now you know too.'] },
        talk: { icon: '🌙', name: 'Have a late-night talk', who: 'both', min: 7, cost: 0, lines: ['You sat on the porch steps past midnight. {p} told you {they} {were} proud of you, out of nowhere.', 'You asked {p} if {they} ever felt lost. {They} said "Every day, kiddo. You just keep walking."', 'You told {p} about the thing you\'ve been scared to say. {They} just held you. Nothing changed and everything changed.', '{p} told you the story of the day you were born. You\'ve heard it before. It hits different at night.', 'You both couldn\'t sleep. Hot chocolate, kitchen table, the whole world quiet.', '{p} admitted {they} {don\'t} have it all figured out. Somehow that made you feel better.', 'You talked about your future. {p} didn\'t tell you what to do. {They} just asked good questions.'] },
        teach: { icon: '🛠️', name: 'Ask them to teach you something', who: 'both', min: 6, cost: 0, skill: true, lines: ['{p} taught you to change a tire. You will tell everyone about this.', '{p} taught you to fold a fitted sheet. It\'s still a mystery, but now a shared one.', '{p} showed you how to fix a leaky faucet. You got soaked. Worth it.', '{p} taught you {their} old card trick. Now you can ruin parties too.', '{p} taught you to balance a checkbook. You pretended to be bored. You were secretly fascinated.', '{p} taught you to drive stick in an empty parking lot. You stalled 40 times. {They} never raised {their} voice.', '{p} showed you how to plant tomatoes. "Now you have to keep them alive." The pressure.'] },
        event: { icon: '🎟️', name: 'Ask to go to a game or concert', who: 'kid', min: 6, cost: 150, lines: ['{p} got tickets to the big game. You screamed yourself hoarse and {they} bought you the foam finger.', 'Your first concert. {p} stood behind you the whole time so you could see. {They} knew all the words. Embarrassing. Amazing.', 'A real theater show. {p} cried at the sad song and pretended {they} had something in {their} eye.', 'Front-row seats at the circus. You were brave enough to volunteer. {p} filmed the whole thing.'] },
        sleepin: { icon: '🛌', name: 'Lazy Sunday together', who: 'kid', min: 3, cost: 0, lines: ['Cartoons, cereal and pajamas until noon. {p} declared it a "no-shoes day."', 'You built a pillow fort in the living room and {p} crawled in too. {They} barely fit.', '{p} read to you, even though you can read yourself now. You didn\'t point that out.', 'You both napped on the couch in a sunbeam like two cats.'] },
        sunday: { icon: '🍲', name: 'Sunday dinner at your parents\' place', who: 'adult', min: 18, cost: 0, lines: ['Same table, same chairs. {p} still saves you the crispy corner of the lasagna.', '{p} sent you home with four containers of leftovers and a hug that lasted a little too long. In a good way.', 'Your old bedroom is an office now, but {p} kept your trophies on the shelf.', '{p} wanted to hear everything about your life. Actually listened. You stayed until eleven.', 'You helped {p} with the dishes and it felt like being twelve again.', '{p} pulled out old baby photos at dinner. Your partner pretended to be embarrassed and loved it.'] },
        advice: { icon: '🧭', name: 'Ask for their advice', who: 'adult', min: 18, cost: 0, wisdom: true, lines: ['"{p}, how did you know?" {They} thought about it a long time. "I didn\'t. I chose." It stuck with you.', '{p} told you about {their} worst mistake, so you wouldn\'t make it. You probably will anyway, but now you\'ll know.', '{p}\'s advice: "Sleep on it. Then call me." You did. It was the right call.', '{p} said "You already know what you want to do. You just want permission." {They} {were} right.'] },
        trip: { icon: '✈️', name: 'Take them on a trip', who: 'adult', min: 22, cost: 1500, payYou: true, lines: ['You took {p} to the place {they} always talked about going. {They} stood there and didn\'t say anything for a long time.', 'A week by the lake. {p} beat you at cards every single night and gloated every single time.', 'A road trip, just the two of you, like when you were small but with you driving now.', 'You booked {p} the nice hotel. {They} called it "too much" and then used every single robe and tiny shampoo.'] }
    };
    FT.list = (s) => Object.entries(FT.ACTS).filter(([, x]) => age(s) >= x.min && (x.who === 'both' || (x.who === 'kid') === kid(s)));
    FT.recent = (s, id) => ((s.ftSeen || {})[id] || []);
    FT.line = (s, id) => {
        const x = FT.ACTS[id], seen = (s.ftSeen = s.ftSeen || {})[id] = s.ftSeen[id] || [];
        let i = U.randInt(0, x.lines.length - 1); for (let t = 0; t < 8 && seen.includes(i); t++) i = U.randInt(0, x.lines.length - 1);
        seen.push(i); while (seen.length > Math.min(4, x.lines.length - 1)) seen.shift();
        return x.lines[i];
    };
    FT.do = (s, id) => {
        const x = FT.ACTS[id]; if (!x || !FT.eligible(s)) return false;
        if (s.monthly.famTime) return G.note('📅 Already did something together', 'One special outing a month. Next month!', 'info'), false;
        const t = PM() ? PM().standing(s) : null, fav = t === 'fav';
        const p = U.pick(alive(s)), f = s.family;
        if (x.payYou) { if (s.cash < x.cost) return G.note('💸 Not enough cash', `This one costs about ${U.money(x.cost)}.`, 'bad'), false; s.cash -= x.cost; }
        else if (x.cost && f) F.spend(f, x.cost * (fav ? 2 : 1));
        s.monthly.famTime = true;
        F.adjustBond(s, fav ? 4 : 3, p.id); G.adjust(s, 'happiness', fav ? 7 : 5); G.adjust(s, 'stress', -3); G.adjust(s, 'familyHappiness', 3);
        if (x.wisdom) G.adjust(s, 'wisdom', 2);
        if (x.skill && s.kid && s.kid.skills) { const k = U.pick(['smarts', 'creative', 'athletic', 'social'].filter(k => k in s.kid.skills)); if (k) s.kid.skills[k] = Math.min(100, s.kid.skills[k] + 1.2); }
        const extra = fav ? U.pick([' On the way home {p} said "you\'re my favorite person." You both know {they} mean{s} it.', ' {p} took about a hundred photos.', ' {They} bought you a little something to remember it by.']) : '';
        G.note(P(p, `${x.icon} ${{ daytrip: 'A day out with {p}', cook: 'Cooking with {p}', talk: 'A late-night talk', teach: '{p} taught you something', event: 'A big night out', sleepin: 'Lazy Sunday', sunday: 'Sunday dinner', advice: '{p}\'s advice', trip: 'A trip with {p}' }[id] || x.name}`), P(p, FT.line(s, id) + extra), 'good');
        return true;
    };
    FT.card = (s) => {
        if (!s.family || !alive(s).length) return '';
        const { btn, card } = V.helpers;
        if (!FT.eligible(s)) return card('💛 Time with your parents', `<p class="muted small">Special time together unlocks when you're in good standing with your parents (or close to them). Be kind, help out, keep your grades up.</p>`);
        const t = PM() ? PM().standing(s) : null, used = s.monthly.famTime;
        return card('💛 Time with your parents', `<p class="small muted">${t === 'fav' ? '⭐ You\'re the favorite: everything is a little more special.' : 'You\'re in good standing, so you get real one-on-one time.'} One a month.</p>
            <div class="row wrap">${FT.list(s).map(([id, x]) => btn('ft-do', `${x.icon} ${x.name}${x.payYou ? ` (${U.money(x.cost)})` : ''}`, { arg: id, disabled: used })).join('')}</div>`);
    };

    // ===== Everyday family life (more of it while you're a kid) ================================================
    // [min age, max age, weight, lines, happiness, bond]
    FT.DAILY = [
        [3, 12, 3, ['{p} made pancakes in the shape of your initials.', '{p} let you help wash the car. You mostly washed {p}.', 'The power went out. {p} lit candles and told ghost stories that weren\'t scary at all.', '{p} found your lost stuffed animal in the dryer. A miracle.', '{p} tucked a note in your lunchbox: a doodle of a dog wearing sunglasses.', 'You and {p} had a staring contest. {They} lost on purpose.', 'You fell asleep in the car and {p} carried you all the way inside.', '{p} danced in the kitchen while making dinner. Badly. You joined in.', 'Rainy day: board games, popcorn and {p} accusing everyone of cheating.', '{p} let you stay up to watch a meteor shower. You saw three.'], 4, 1],
        [6, 12, 2, ['{p} came to your school play and clapped way too loud.', '{p} braided your hair (or tried to) before school. It held until recess.', '{p} helped you build a volcano for the science fair. It erupted all over the kitchen table.', 'You got a splinter. {p} took it out with tweezers and a lot of drama.', '{p} pretended to be a monster and chased you around the yard until both of you collapsed.'], 4, 1],
        [12, 17, 3, ['{p} drove you and your friends to the mall and pretended not to know you. Respect.', '{p} knocked before coming in your room. Growth.', '{p} slipped you $20 "for the weekend, don\'t tell the others."', '{p} tried to use slang at dinner. Nobody recovered.', '{p} waited up for you. Didn\'t lecture. Just said "glad you\'re home."', '{p} taught you to parallel park. Nobody died. Barely.', '{p} left a plate of food in the microwave for when you got home late.', 'You caught {p} listening to your music in the car. {They} denied it.', '{p} helped you get ready for the dance and got weirdly emotional about it.'], 3, 1],
        [12, 17, 1, ['{p} read your texts over your shoulder. You are NEVER speaking again. (Until dinner.)', '{p} said "because I said so." The worst four words.', 'You fought with {p} about your curfew. Doors were slammed.'], -3, -1],
        [3, 17, 2, ['You spilled an entire glass of juice on your homework. It was unreadable. {p} wrote a note to your teacher.', 'Family game night got heated. Someone flipped the board. (It was {p}.)', 'Road trip! Six hours, one car, one argument about the radio and one perfect sunset.', 'The whole family piled onto the couch for a movie. Nobody could move. Nobody wanted to.', '{p} burned dinner so you had cereal and called it "breakfast for dinner." Best night of the month.'], 4, 1]
    ];
    FT.daily = (s) => {
        const a = age(s), list = FT.DAILY.filter(d => a >= d[0] && a <= d[1]); if (!list.length || !alive(s).length) return;
        const d = list[U.weighted(list.map((x, i) => [i, x[2]]))], p = U.pick(alive(s));
        const seen = s.ftDaily = s.ftDaily || []; let line = U.pick(d[3]); for (let t = 0; t < 6 && seen.includes(line); t++) line = U.pick(d[3]);
        seen.push(line); while (seen.length > 12) seen.shift();
        G.adjust(s, 'happiness', d[4]); F.adjustBond(s, d[5]);
        G.note(P(p, d[4] < 0 ? '🙄 Ugh, parents' : U.pick(['🏡 At home', '💛 Family life', '🏠 A little moment'])), P(p, line), d[4] < 0 ? 'bad' : 'good');
    };

    // ===== Hooks =================================================================================================
    const ptick = BG.persona.tick;
    BG.persona.tick = (s, ...r) => { const out = ptick(s, ...r); try { DF.tick(s); } catch (e) { console.error('defense', e); } return out; };
    const ftick = F.tick;
    F.tick = (s, ...r) => {
        const out = ftick(s, ...r);
        try { if (kid(s) && age(s) >= 3 && s.family && !(s.family.fallingOut) && U.chance(0.22)) FT.daily(s); DF.tick(s); } catch (e) { console.error('familytime', e); }
        return out;
    };

    if (BG.actions && BG.actions.add) BG.actions.add('ft-do', (id) => FT.do(BG.state.current, id));
    // Family tab for kids, Life tab for adults.
    const fam = V.family;
    V.family = (s) => fam(s) + FT.card(s);
    const life = V.life;
    V.life = (s) => life(s) + (!kid(s) ? FT.card(s) : '');
})(window.BG = window.BG || {});
