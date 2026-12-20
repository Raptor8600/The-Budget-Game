/* Save compression: LZW over UTF-8 bytes, one UTF-16 character per code.
   A save is mostly repeated JSON keys, so it shrinks to roughly a quarter of its size, letting the
   browser's ~5 MB of storage hold far more lives. Compressed strings start with a marker, so older
   uncompressed saves still load. */
(function (BG) {
    const C = BG.compress = {};
    const MARK = '\u0001LZ1';
    const MAX = 0xD7FF; // stay below the surrogate range so every code is a plain UTF-16 unit
    const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null, dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
    C.pack = (str) => {
        if (!enc) return str; // no encoder (very old browser): store as plain text
        const bytes = enc.encode(str);
        let dict = new Map(), next = 256, out = [], w = '';
        const reset = () => { dict = new Map(); next = 256; };
        let wCode = -1;
        for (let i = 0; i < bytes.length; i++) {
            const b = bytes[i];
            if (wCode < 0) { wCode = b; w = String.fromCharCode(b); continue; }
            const wc = w + String.fromCharCode(b), hit = dict.get(wc);
            if (hit !== undefined) { w = wc; wCode = hit; continue; }
            out.push(wCode);
            if (next <= MAX) dict.set(wc, next++);
            else { reset(); }
            w = String.fromCharCode(b); wCode = b;
        }
        if (wCode >= 0) out.push(wCode);
        let s = MARK;
        for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode.apply(null, out.slice(i, i + 8192));
        return s;
    };
    C.unpack = (s) => {
        if (!C.isPacked(s)) return s;
        const codes = s.slice(MARK.length);
        let dict = [], next = 256;
        const reset = () => { dict = []; next = 256; };
        const entry = (c) => c < 256 ? [c] : dict[c];
        const bytes = [];
        let prev = null;
        for (let i = 0; i < codes.length; i++) {
            const c = codes.charCodeAt(i);
            let cur = entry(c);
            if (!cur) { if (!prev || c !== next) throw new Error('Corrupt save'); cur = prev.concat(prev[0]); }
            for (const b of cur) bytes.push(b);
            if (prev) {
                if (next <= MAX) dict[next++] = prev.concat(cur[0]);
                else { reset(); prev = cur; continue; } // the encoder restarted with an empty dictionary at this code
            }
            prev = cur;
        }
        return dec.decode(new Uint8Array(bytes));
    };
    C.isPacked = (s) => typeof s === 'string' && s.startsWith(MARK);
})(window.BG = window.BG || {});
