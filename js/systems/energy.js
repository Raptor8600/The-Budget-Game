/* Energy: how much you can fit into a month depends on your body.
   A fit, healthy person gets extra moves; a sick, injured or worn-down one gets fewer.
   Kids: athletic skill, sports/gym/boxing, and being sick. Adults: the health score (gym, clubs, stress,
   conditions, healthcare...) plus strength training (boxing, self-defense, the Fitness buff trait), minus old age.
   The bonus applies to kid/teen/college moves, hangouts and things to do at home in full, and to business and creative moves at half. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, R = BG.rules, CH = BG.childhood, AG = BG.aging;
    const EN = BG.energy = {};
    const age = (s) => U.age(s.month, s);

    // Score 0-100 plus the parts that went into it (shown in the Health card).
    // steady: leave out being sick right now (used to decide when to tell you about a lasting change).
    EN.parts = (s, steady) => {
        const a = age(s), parts = [], k = s.kid;
        const sick = !steady && s.health === 'Sick';
        if (k && s.stage !== 'adult') {
            const ath = (k.skills && k.skills.athletic) || 0;
            parts.push(['Baseline', 55]);
            if (ath) parts.push(['🏃 Athletic skill', Math.round(ath * 0.35)]);
            if (s.gym || s.boxing) parts.push([s.boxing ? '🥊 Boxing' : '🏋️ Gym', 6]);
            if ((k.extras || []).includes('sports') || (k.clubs || []).some(x => D.CLUBS && D.CLUBS[x] && D.CLUBS[x].kind === 'sport')) parts.push(['⚽ On a team', 5]);
            if (k.injured > 0) parts.push(['🩹 Injured', -15]);
        } else {
            parts.push(['❤️ Health', AG ? AG.health(s) : 60]);
            if (s.boxing) parts.push(['🥊 Boxing', 4]);
            const dl = BG.defense ? BG.defense.level(s) : 0; if (dl >= 0.2) parts.push(['🥋 Self-defense training', Math.round(dl * 8)]);
            if ((s.persona || []).includes('gymrat')) parts.push(['💪 Fitness buff', 4]);
            if (!s.endless && a >= 85) parts.push(['🕰️ Age', -15]); else if (!s.endless && a >= 75) parts.push(['🕰️ Age', -8]);
        }
        // Adults' health score already counts being sick (-10), so the extra hit is smaller.
        if (sick) parts.push(['🤒 Sick', k && s.stage !== 'adult' ? -25 : -15]);
        return parts;
    };
    EN.score = (s, steady) => Math.round(U.clamp(EN.parts(s, steady).reduce((t, p) => t + p[1], 0), 0, 100));
    // Extra (or fewer) moves: +2 at 90+, +1 at 75+, -1 under 40, -2 under 20. Babies and toddlers: none.
    EN.bonus = (s, steady) => {
        if (age(s) < 5) return 0;
        const e = EN.score(s, steady);
        return e >= 90 ? 2 : e >= 75 ? 1 : e < 20 ? -2 : e < 40 ? -1 : 0;
    };
    EN.half = (s) => { const b = EN.bonus(s); return b >= 2 ? 1 : b <= -1 ? -1 : 0; };
    EN.label = (e) => e >= 90 ? 'Boundless' : e >= 75 ? 'Energetic' : e >= 40 ? 'Normal' : e >= 20 ? 'Tired' : 'Drained';
    // A short note for "moves left" headings, e.g. "⚡ +1 from your energy".
    EN.tag = (s, half) => {
        const b = half ? EN.half(s) : EN.bonus(s); if (!b) return '';
        return ` · <span title="Energy ${EN.score(s)}/100 (${EN.label(EN.score(s))}). Fitness and health give extra moves; being sick, hurt or out of shape costs them.">${b > 0 ? '⚡' : '🥱'} ${b > 0 ? '+' : ''}${b} from ${b > 0 ? 'your energy' : 'low energy'}</span>`;
    };

    // ---- Apply to every monthly limit ----
    const movesLeft = CH.movesLeft;
    CH.movesLeft = (s) => movesLeft(s) + EN.bonus(s);
    CH.maxMoves = (s) => CH.movesLeft(s) + (s.monthly.child || 0);

    const social = R.socialMovesMax;
    R.socialMovesMax = (s) => Math.max(1, social(s) + EN.bonus(s));

    if (BG.housing && BG.housing.actsMax) { const hm = BG.housing.actsMax; BG.housing.actsMax = (s) => Math.max(1, hm(s) + EN.bonus(s)); }
    if (BG.venture) { const vm = BG.venture.moves; BG.venture.moves = (s) => Math.max(1, vm(s) + (s ? EN.half(s) : 0)); }
    if (BG.creative) { const cm = BG.creative.moves; BG.creative.moves = (s) => Math.max(1, cm(s) + EN.half(s)); }

    // ---- Health card: show energy and what it gives ----
    if (V.healthCard) {
        const hc = V.healthCard;
        V.healthCard = (s) => {
            const e = EN.score(s), b = EN.bonus(s), h = EN.half(s), parts = EN.parts(s);
            const eff = b ? `${b > 0 ? '+' : ''}${b} hangout${Math.abs(b) > 1 ? 's' : ''} a month${h ? `, ${h > 0 ? '+' : ''}${h} business and creative move${Math.abs(h) > 1 ? 's' : ''}` : ''}` : 'no extra moves (75+ gives +1, 90+ gives +2)';
            const box = `<label>⚡ Energy <b>${e}</b> <small>${EN.label(e)}: ${eff}</small></label>${BG.views.helpers.meter ? BG.views.helpers.meter(e, { tone: 'accent' }) : ''}
                <details class="club-details"><summary>What gives you energy</summary><ul>${parts.map(([l, v]) => `<li>${l}: ${l.startsWith('❤️') ? v : (v > 0 ? '+' : '') + v}</li>`).join('')}</ul><small>Gyms, run club, pickleball, boxing and self-defense raise it. Stress, sickness, conditions and old age lower it.</small></details>`;
            return hc(s).replace(/(<details class="club-details">)/, box + '$1');
        };
    }

    // Tell the player once when they first earn (or lose) a move.
    const tick = (s) => {
        if (!s || s.dead) return;
        s.monthly = s.monthly || {};
        if (s.monthly.energyDone) return; s.monthly.energyDone = 1;
        // Only lasting changes (not a month with the flu), and at most one note a year.
        const b = EN.bonus(s, true), last = s.energyLast || 0;
        if (b !== last && age(s) >= 5 && s.month - (s.energyNoted ?? -99) >= 12) {
            s.energyNoted = s.month;
            if (b > last && b > 0) G.note('⚡ Full of energy', `You're fit and healthy enough to fit more into a month: ${b} extra move${b > 1 ? 's' : ''} for ${s.stage === 'adult' ? 'hangouts and things at home' : 'school, friends and fun'}${b >= 2 && s.stage === 'adult' ? ', plus one more for your business or creative work' : ''}. (Energy ${EN.score(s)})`, 'good');
            else if (b < last && b < 0) G.note('🥱 Running on empty', `${(s.symptoms || []).length ? 'Your health conditions' : 'Being out of shape and worn down'} means you can do less each month: ${b} move${b < -1 ? 's' : ''}. Exercise, rest and healthcare help. (Energy ${EN.score(s)})`, 'bad');
            s.energyLast = b;
        }
    };
    if (BG.persona && BG.persona.tick) { const pt = BG.persona.tick; BG.persona.tick = (s, ...r) => { const out = pt(s, ...r); try { tick(s); } catch (e) { console.error(e); } return out; }; }
    if (BG.family && BG.family.tick) { const ft = BG.family.tick; BG.family.tick = (s, ...r) => { const out = ft(s, ...r); try { tick(s); } catch (e) { console.error(e); } return out; }; }
})(window.BG);
