/* Fund your own rounds. A stage (Seed, Series A...) is about whether the business is ready, not just who
   pays: you still need the traction and history investors would ask for. But if you have the money,
   you can put it in yourself: no pitching, no C-Corp needed, and you keep your whole stake.
   What you give up is what VCs bring besides cash: a board, hiring help and their network. Each VC
   round gives a small, lasting growth edge; self-funded companies don't get it. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.venture;
    const SF = BG.selfFund = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const MIN_MONTHS = [0, 0, 6, 18, 36];
    SF.amount = (v) => {
        const next = D.VENTURE_STAGES[v.stage + 1], ind = D.INDUSTRIES[v.industry];
        return Math.round(next.raise * (ind.multiple >= 8 ? 1.4 : ind.multiple <= 2 ? 0.5 : 1) / 1000) * 1000;
    };
    // Why you can't self-fund the next stage yet ('' = you can).
    SF.block = (s, v) => {
        if (!v) return 'No company.';
        if (v.stage === 0) return 'Launch first: build until you have a product.';
        if (v.stage >= 4) return 'Past Scale-up there are no rounds: become profitable to reach Established.';
        if (v.termSheet) return 'You have an investor offer waiting. Accept or decline it first.';
        const next = D.VENTURE_STAGES[v.stage + 1];
        if (v.traction < next.need) return `The business isn't ready for ${next.name} yet: it needs ${next.need} traction (you're at ${Math.round(v.traction)}). Money can't buy product-market fit.`;
        const mm = MIN_MONTHS[v.stage + 1] || 0;
        if (v.months < mm) return `${next.name} needs more history: around month ${mm} of ${v.name} (it's month ${v.months}).`;
        const amt = SF.amount(v);
        if (s.cash < amt) return `A ${next.name} round is about ${U.money(amt)}. You have ${U.money(s.cash)}.`;
        return '';
    };
    SF.fund = (s) => {
        const v = s.venture, block = SF.block(s, v);
        if (block) return fail('Not yet', block);
        const next = D.VENTURE_STAGES[v.stage + 1], amt = SF.amount(v), ind = D.INDUSTRIES[v.industry];
        s.cash -= amt; v.cash += amt; v.invested += amt;
        const pre = Math.round(Math.max(next.preMoney * Math.min(1.6, v.traction / next.need) * (ind.multiple / 5), v.revenue * 12 * ind.multiple) / 1000) * 1000;
        v.lastPost = Math.max(v.lastPost || 0, pre + amt);
        v.valuation = Math.max(v.valuation || 0, v.lastPost);
        v.stage = next.stage === undefined ? v.stage + 1 : next.stage;
        v.rounds = v.rounds || [];
        v.rounds.push({ round: next.name, amount: amt, post: v.lastPost, self: true });
        v.selfFunded = (v.selfFunded || 0) + 1;
        G.adjust(s, 'happiness', 4);
        G.unlock(s, 'bootstrapped');
        G.note(`💰 You funded ${next.name} yourself`, `You put ${U.money(amt)} of your own money into ${v.name}. It's now at ${next.name}, and you still own ${U.pct(v.ownership, 1)}: no investors, no board, nobody to answer to. (The catch: no VC network or hiring help.)`, 'good');
        return true;
    };
    // VC rounds bring a lasting edge: board advice, intros, recruiting.
    const fg = V.focusGrowth;
    V.focusGrowth = (s, v) => (fg ? fg(s, v) : 0) + Math.min(0.012, (v.rounds || []).filter(r => !r.self && r.round !== 'Angel').length * 0.004);
    D.ACHIEVEMENTS.push({ id: 'bootstrapped', icon: '💰', title: 'Self-Made Round', desc: 'Fund a startup round with your own money.' });
    SF.button = (s, v) => {
        if (!v || v.stage === 0 || v.stage >= 4) return '';
        const block = SF.block(s, v), next = D.VENTURE_STAGES[v.stage + 1];
        return BG.views.helpers.btn('self-fund', `💰 Fund ${next.name} yourself (${U.short(SF.amount(v))})`, { kind: 'ghost', disabled: !!block, title: block || `Keep 100% of the round. No pitch, no C-Corp needed.` });
    };
})(window.BG = window.BG || {});
