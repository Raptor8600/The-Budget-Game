/* Leaderboard: this browser's records across every life you've played.
   Records live in the meta store (like achievements), so deleting a save slot doesn't erase them. */
(function (BG) {
    const D = BG.data, U = BG.util, R = BG.rules, V = BG.views;
    const { card, pill, esc } = V.helpers;
    const LB = BG.leaderboard = {};

    // A family is keyed by its founder's save slot, so generation 1 and its heirs land in the same tree.
    LB.treeId = (s) => (s.dynasty && s.dynasty.ancestors && s.dynasty.ancestors[0] && s.dynasty.ancestors[0].slot) || s.slotId;
    // Record the current life after every save.
    LB.record = (s) => {
        if (!s || !s.started || !s.slotId) return;
        const meta = BG.state.meta();
        const rec = meta.records = meta.records || { trees: {}, lives: {} };
        let nw = 0; try { nw = Math.round(R.netWorth(s)); } catch { }
        const kids = (s.children || []).filter(c => !c.relinquished).length;
        const grand = BG.heritage ? BG.heritage.grandkids(s) : 0;
        const dyn = s.dynasty || { id: s.slotId, name: s.player.last, generation: 1, ancestors: [] };
        const name = `${s.player.first} ${s.player.last}`;
        const prev = rec.lives[s.slotId] || {};
        rec.lives[s.slotId] = {
            name, family: dyn.name, avatar: s.avatar, age: Math.max(prev.age || 0, U.age(s.month, s)), nw: Math.max(prev.nw ?? -Infinity, nw),
            kids: Math.max(prev.kids || 0, kids), grand: Math.max(prev.grand || 0, grand), fame: Math.max(prev.fame || 0, Math.round(s.fame || 0)), dead: !!s.dead
        };
        const treeId = LB.treeId(s);
        const t = rec.trees[treeId] || { name: dyn.name, gens: 0, members: [] };
        t.name = dyn.name; t.gens = Math.max(t.gens, dyn.generation || 1);
        t.members = [...new Set([...(dyn.ancestors || []).map(a => a.name), ...t.members, name])];
        t.founder = (dyn.ancestors && dyn.ancestors[0] && dyn.ancestors[0].name) || t.founder || name;
        t.current = name; t.avatar = s.avatar; t.updated = Date.now();
        rec.trees[treeId] = t;
        BG.state.saveMeta(meta);
    };
    const save = BG.state.save.bind(BG.state);
    BG.state.save = function () { const r = save(...arguments); try { LB.record(this.current); } catch (e) { console.warn('leaderboard', e); } return r; };

    LB.boards = () => {
        const rec = (BG.state.meta().records) || { trees: {}, lives: {} };
        const lives = Object.values(rec.lives), trees = Object.values(rec.trees);
        const top = (list, key, n = 5) => list.filter(x => (x[key] ?? 0) > 0).sort((a, b) => b[key] - a[key]).slice(0, n);
        return {
            trees: trees.filter(t => t.gens > 0).sort((a, b) => b.gens - a.gens || b.members.length - a.members.length).slice(0, 5),
            rich: top(lives, 'nw'), old: top(lives, 'age'), kids: top(lives, 'kids'), grand: top(lives, 'grand'), fame: top(lives, 'fame')
        };
    };
    const medal = (i) => ['🥇', '🥈', '🥉', '4.', '5.'][i];
    const row = (i, av, label, value, sub) => `<li class="lb-row"><span class="lb-rank">${medal(i)}</span>${av ? U.avatar(av) : ''}<span class="lb-name">${label}${sub ? `<small>${sub}</small>` : ''}</span><b>${value}</b></li>`;
    V.leaderboard = (s) => {
        const b = LB.boards(), cur = LB.treeId(s);
        const list = (title, items, fmt) => `<div class="lb-board"><h4 class="sub">${title}</h4>${items.length ? `<ol class="lb">${items.map(fmt).join('')}</ol>` : '<p class="muted small">Nobody yet.</p>'}</div>`;
        const trees = list('🌳 Longest family tree', b.trees, (t, i) => row(i, t.avatar, `The ${esc(t.name)} family`, `${t.gens} gen${t.gens > 1 ? 's' : ''}`, `${t.members.length} played · founded by ${esc(t.founder)}${t.current ? ` · now ${esc(t.current)}` : ''}`));
        return card('🏅 Leaderboard', `<p class="muted small">Your records across every life in this browser. A family tree grows every time you continue as one of your kids, whether your character died or passed the torch early.</p>
            <div class="lb-grid">${trees}
            ${list('💰 Richest', b.rich, (x, i) => row(i, x.avatar, esc(x.name), U.short(x.nw)))}
            ${list('🎂 Longest life', b.old, (x, i) => row(i, x.avatar, esc(x.name), `${x.age}`, x.dead ? 'passed away' : 'still going'))}
            ${list('👨‍👩‍👧‍👦 Most kids', b.kids, (x, i) => row(i, x.avatar, esc(x.name), x.kids))}
            ${list('👵 Most grandkids', b.grand, (x, i) => row(i, x.avatar, esc(x.name), x.grand))}
            ${list('🌟 Most famous', b.fame, (x, i) => row(i, x.avatar, esc(x.name), x.fame))}</div>`, { aside: b.trees.some(t => t === (BG.state.meta().records || { trees: {} }).trees[cur]) ? pill('Your family is on the board', 'good') : '' });
    };
    const trophies = V.trophies;
    V.trophies = (s) => V.leaderboard(s) + trophies(s);
})(window.BG = window.BG || {});
