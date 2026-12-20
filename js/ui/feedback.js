/* Toasts (quick feedback) and a queued modal dialog that replaces prompt()/confirm()/alert(). */
(function (BG) {
    const U = BG.util;
    const ui = BG.ui = BG.ui || {};

    const TONE_ICON = { good: '✅', bad: '⚠️', info: 'ℹ️', trophy: '🏆' };

    // ---- Toasts --------------------------------------------------------------
    ui.toast = (note) => {
        const host = document.getElementById('toasts');
        if (!host) return;
        const el = document.createElement('div');
        el.className = `toast tone-${note.tone || 'info'}`;
        el.setAttribute('role', note.tone === 'bad' ? 'alert' : 'status');
        el.innerHTML = `<div class="toast-icon">${TONE_ICON[note.tone] || 'ℹ️'}</div>
            <div class="toast-body"><strong>${U.esc(note.title)}</strong>${note.text ? `<span>${U.esc(note.text)}</span>` : ''}</div>
            <button class="toast-x" aria-label="Dismiss">×</button>`;
        const close = () => { el.classList.add('leaving'); setTimeout(() => el.remove(), 200); };
        el.querySelector('.toast-x').onclick = close;
        host.prepend(el);
        while (host.children.length > 4) host.lastElementChild.remove();
        setTimeout(close, note.tone === 'trophy' ? 7000 : note.tone === 'bad' ? 6000 : 4000);
    };

    // ---- Dialog queue --------------------------------------------------------
    // ui.dialog({ title, body, buttons:[{label, value, kind}], wide, dismissValue }) -> Promise<{ value, form }>
    // `form` is an object of every named input inside the body.
    const queue = [];
    let open = false;

    function readForm(root) {
        const out = {};
        root.querySelectorAll('input[name], select[name], textarea[name]').forEach(el => {
            if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
            else if (el.type === 'checkbox') out[el.name] = el.checked;
            else out[el.name] = el.value;
        });
        return out;
    }

    function showNext() {
        if (open || !queue.length) return;
        const { opts, resolve } = queue.shift();
        const dlg = document.getElementById('dialog');
        open = true;
        dlg.className = `dialog ${opts.wide ? 'wide' : ''} ${opts.tone ? 'tone-' + opts.tone : ''}`;
        const buttons = opts.buttons || [{ label: 'Got it', value: 'ok', kind: 'primary' }];
        dlg.innerHTML = `<form method="dialog" class="dialog-inner">
            <header class="dialog-head">${opts.dismissValue !== undefined ? '<button type="button" class="dialog-x" aria-label="Close" title="Close">✕</button>' : ''}${opts.eyebrow ? `<span class="eyebrow">${U.esc(opts.eyebrow)}</span>` : ''}<h2>${opts.title}</h2></header>
            <div class="dialog-body">${opts.body || ''}</div>
            <footer class="dialog-foot">${buttons.map((b, i) => `<button type="submit" class="btn ${b.kind || 'ghost'}" value="${U.esc(b.value)}" ${i === buttons.length - 1 ? 'autofocus' : ''} ${b.value === opts.dismissValue || ['cancel', 'no', 'keep', 'back'].includes(b.value) || b.novalidate ? 'formnovalidate' : ''}>${b.label}</button>`).join('')}</footer>
        </form>`;
        const finish = (value) => {
            const form = readForm(dlg);
            if (dlg.open) dlg.close();
            open = false;
            resolve({ value, form });
            setTimeout(showNext, 60);
        };
        const openedAt = performance.now();
        dlg.querySelector('form').addEventListener('submit', (e) => {
            e.preventDefault();
            if (performance.now() - openedAt < 250) return; // ignore the key press that opened it
            finish(e.submitter ? e.submitter.value : buttons[buttons.length - 1].value);
        });
        const x = dlg.querySelector('.dialog-x');
        if (x) x.addEventListener('click', () => finish(opts.dismissValue));
        dlg.oncancel = (e) => { e.preventDefault(); if (opts.dismissValue !== undefined) finish(opts.dismissValue); };
        if (opts.onOpen) opts.onOpen(dlg);
        dlg.showModal();
        const first = dlg.querySelector('.dialog-body input:not([type=radio]), .dialog-body select, .dialog-body textarea');
        if (first) first.focus();
    }

    ui.dialog = (opts) => new Promise(resolve => { queue.push({ opts, resolve }); showNext(); });

    ui.confirm = async (title, body, yes = 'Confirm', kind = 'primary') => {
        const r = await ui.dialog({ title, body: `<p>${body}</p>`, dismissValue: 'no', buttons: [{ label: 'Cancel', value: 'no' }, { label: yes, value: 'yes', kind }] });
        return r.value === 'yes';
    };

    ui.isDialogOpen = () => open;
})(window.BG = window.BG || {});
