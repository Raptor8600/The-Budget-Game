/* Biotech at Scale-up.
   Scale-up is the last funding stage: a company becomes Established once its revenue covers its burn.
   A new-drug company has almost no revenue until its drug is approved, so:
   - A drug approved at a later stage brings in revenue sized to the company (it used to be a flat
     $400k/month, less than a Scale-up's burn, so approved companies could never become Established).
   - Before approval, a Scale-up drug company can raise one CROSSOVER ROUND (late-stage investors who
     back companies right before approval or an IPO) to fund its last trials.
   - Any other Scale-up C-Corp that isn't profitable yet (a marketplace, an app...) can raise one GROWTH
     ROUND instead, so running low on cash before profitability isn't a dead end. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.venture;
    const BT = BG.biotech = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    BT.APPROVAL = [400000, 400000, 800000, 1500000, 2500000, 2500000];
    BT.isDrug = (v) => !!v && v.industry === 'biotech' && v.focus === 'therapeutics';

    // Approval revenue sized to the company: patch the trial action.
    const acts = V.IND_ACTIONS && V.IND_ACTIONS.biotech, trial = acts && acts.find(a => a.id === 'trial');
    if (trial) {
        const run = trial.run;
        trial.run = (s, v) => {
            const before = v.phase || 0, r = run(s, v);
            if (before < 3 && v.phase === 3) {
                const extra = (BT.APPROVAL[v.stage] || 400000) - 400000;
                if (extra > 0) { v.revenue += extra; v.approvalV2 = true; return r.replace('+$400k/mo revenue', `+${U.short(BT.APPROVAL[v.stage])}/mo revenue`); }
                v.approvalV2 = true;
            }
            return r;
        };
    }
    // Companies approved before this fix: top up once.
    BG.state.fixups.push((s) => {
        for (const v of [s.venture, ...(s.holdings || [])]) {
            if (!BT.isDrug(v) || (v.phase || 0) < 3 || v.approvalV2) continue;
            const extra = (BT.APPROVAL[v.stage] || 400000) - 400000;
            if (extra > 0) v.revenue += extra;
            v.approvalV2 = true;
        }
    });

    // ---- One last round at Scale-up -------------------------------------------------------------------
    // Scale-up is normally the last round: a company becomes Established once revenue covers its burn.
    // A Scale-up C-Corp that isn't profitable yet can raise ONE more round so it doesn't get stuck:
    //   - a drug company: a CROSSOVER round to fund its last trials;
    //   - anything else (marketplaces, apps...): a GROWTH round to reach profitability.
    BT.lateKind = (v) => BT.isDrug(v) ? 'crossover' : 'growth';
    BT.canCrossover = (v) => !!v && v.stage === 4 && !v.crossover && !v.public && (BT.isDrug(v) ? (v.phase || 0) < 3 : V.gross(v) < V.burn(v));
    BT.lateOdds = (s, v) => {
        const base = BT.isDrug(v) ? 0.3 + (v.phase || 0) * 0.2 : 0.25 + Math.min(0.25, V.gross(v) / Math.max(1, V.burn(v)) * 0.3);
        return U.clamp(base + (v.traction - 60) / 150 + (s.economy - 50) / 250 + (s.prestige || 0) / 400, 0.1, 0.9);
    };
    const pitch = V.pitch;
    V.pitch = (s) => {
        const v = s.venture;
        if (!BT.canCrossover(v)) return pitch(s);
        const drug = BT.isDrug(v);
        if (v.termSheet) return fail('Term sheet waiting', 'You already have an offer on the table.');
        if (!V.entity(v).vc) return fail('VCs only fund C-Corps', 'Late-stage investors only buy into C-Corps.');
        if ((s.monthly.founder || 0) >= V.moves(s)) return fail('Out of hours', `You've done ${V.moves(s)} big things for ${v.name} this month.`);
        s.monthly.founder = (s.monthly.founder || 0) + 1;
        const odds = BT.lateOdds(s, v);
        if (!U.chance(odds)) {
            v.traction = U.clamp(v.traction - 1, 0, 100);
            return fail(drug ? '🧬 No crossover yet' : '📉 No growth round yet', drug ? `Late-stage funds want more data first. ${(v.phase || 0) < 2 ? 'Getting through another trial phase would help a lot.' : 'Try again next month.'} (Odds were ~${Math.round(odds * 100)}%.)`
                : `Growth investors want to see you closer to profitable: more revenue, more traction, or a leaner team. Try again next month. (Odds were ~${Math.round(odds * 100)}%.)`);
        }
        const pre = Math.max(v.valuation || 0, (v.lastPost || 0) * (drug ? 1 : 0.85), drug ? 150e6 : 50e6);
        const need = Math.max(0, V.burn(v) - V.gross(v)) * 18;            // enough for about 18 months of losses
        const amount = Math.round(Math.max(pre * U.rand(0.12, 0.22), Math.min(need, pre * 0.3)) / 1e6) * 1e6;
        v.termSheet = { amount, pre, stage: v.stage, round: drug ? 'Crossover' : 'Growth round' };
        v.crossover = true;
        G.note(drug ? '🧬 Crossover term sheet' : '📈 Growth round term sheet', `Late-stage investors offered ${U.money(amount)} at a ${U.money(pre)} valuation ${drug ? 'to get your drug through its last trials' : `to get ${v.name} to profitability`}. You'd give up ${U.pct(amount / (pre + amount), 0)} of the company. This is your one extra round at Scale-up. Accept it on the Hustle tab.`, 'good');
        return true;
    };
    BT.stepHtml = (v) => {
        if (!v || v.stage !== 4) return '';
        const can = BT.canCrossover(v);
        if (BT.isDrug(v)) {
            const ph = v.phase || 0;
            return ph >= 3 ? '' : `<li>⬜ Your drug isn't approved yet (phase ${ph + 1} of 3 next): almost no sales until then. Use <b>🏥 Run the next trial phase</b>. Approval at Scale-up brings in about ${U.short(BT.APPROVAL[4])}/month.${can ? ' Short on cash? <b>💼 Pitch VC funds</b> now raises a one-time <b>crossover round</b>.' : ''}</li>`;
        }
        return can ? '<li>⬜ Short on cash before you\'re profitable? <b>💼 Pitch VC funds</b> raises one last <b>growth round</b> (one time only).</li>' : '';
    };
})(window.BG = window.BG || {});
