/* development branch: role switcher, typed headline, counters, live GitHub, command palette, polish */
(function () {
    'use strict';
    var d = document, body = d.body;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var $ = function (s, r) { return (r || d).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };

    function toast(msg) {
        var t = $('#dv-toast'); if (!t) return;
        t.textContent = msg; t.classList.add('on');
        clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 1800);
    }

    /* ---------- role switcher + typed headline ---------- */
    var ROLES = {
        devrel: { label: 'Developer Advocate', resume: 'devresume.pdf',
            lines: ['I turn open-source repos into communities.', '10K+ GitHub stars in under a year. No paid marketing.', 'Docs, sample apps, launches, contributors.'] },
        fde: { label: 'Forward Deployed Engineer', resume: 'fderesume.pdf',
            lines: ['I get products working inside customer stacks.', 'Scope it, integrate it, ship it, support it.', 'Flowbird and Zurich, onboarded end to end.'] },
        eng: { label: 'AI / Software Engineer', resume: 'engresume.pdf',
            lines: ['I build LLM agents and measure whether they work.', 'Tree-search agents, GPU pipelines, guardrails.', 'Research to production, with tests.'] }
    };
    var role = 'devrel', typeTimer = null;

    function type(lines) {
        var el = $('#dv-type'); if (!el) return;
        clearTimeout(typeTimer);
        if (reduce) { el.textContent = lines[0]; return; }
        var li = 0, ci = 0, del = false;
        (function tick() {
            var cur = lines[li];
            el.textContent = cur.slice(0, ci);
            var wait = del ? 22 : 48;
            if (!del && ci === cur.length) { del = true; wait = 1700; }
            else if (del && ci === 0) { del = false; li = (li + 1) % lines.length; wait = 350; }
            else ci += del ? -1 : 1;
            typeTimer = setTimeout(tick, wait);
        })();
    }

    function setRole(r, quiet) {
        if (!ROLES[r]) return;
        role = r; body.setAttribute('data-role', r);
        $$('.dv-roles button').forEach(function (b) { b.classList.toggle('on', b.dataset.role === r); });
        var a = $('#dv-resume'); if (a) a.setAttribute('href', ROLES[r].resume);
        type(ROLES[r].lines);
        try { localStorage.setItem('dv-role', r); } catch (e) {}
        if (!quiet) { toast('Viewing as ' + ROLES[r].label); if (impactDone) typeLede(0); }
    }
    $$('.dv-roles button').forEach(function (b) { b.addEventListener('click', function () { setRole(b.dataset.role); }); });
    var q = (location.search.match(/[?&]role=(devrel|fde|eng)/) || [])[1];
    var saved = null; try { saved = localStorage.getItem('dv-role'); } catch (e) {}
    setRole(q || saved || 'devrel', true);

    /* ---------- typewriter for the impact heading and intro line ---------- */
    function typeInto(el, full, speed, done) {
        if (!el) return;
        clearTimeout(el._tw);
        if (reduce) { el.textContent = full; if (done) done(); return; }
        el.classList.add('dv-typing'); el.textContent = '';
        var i = 0;
        (function step() {
            el.textContent = full.slice(0, ++i);
            if (i < full.length) el._tw = setTimeout(step, speed);
            else { el.classList.toggle('dv-typing', false); if (done) done(); }
        })();
    }
    var impactH = $('#impact .dv-h2'), impactFull = impactH ? impactH.textContent : '', impactDone = false;
    function typeLede(delay) {
        var el = $('.dv-role-copy[data-r="' + role + '"]');
        if (!el) return;
        if (!el._full) el._full = el.textContent.trim();
        setTimeout(function () { typeInto(el, el._full, 14); }, delay || 0);
    }
    function typeImpact() {
        if (impactDone || !impactH) return;
        impactDone = true;
        typeInto(impactH, impactFull, 55, function () { typeLede(120); });
    }
    if (impactH && 'IntersectionObserver' in window && !reduce) {
        $$('.dv-role-copy').forEach(function (e) { e._full = e.textContent.trim(); e.textContent = '\u00a0'; });
        impactH.textContent = '\u00a0';
        var ti = new IntersectionObserver(function (es) {
            if (es[0].isIntersecting) { typeImpact(); ti.disconnect(); }
        }, { threshold: 0.4 });
        ti.observe(impactH);
    }

    /* ---------- scroll progress + active nav + reveal ---------- */
    var bar = $('#dv-progress'), links = $$('#dv-nav a'), secs = links.map(function (a) { return $('#' + a.dataset.s); });
    function onScroll() {
        var h = d.documentElement, max = h.scrollHeight - h.clientHeight;
        bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ')';
        var y = h.scrollTop + innerHeight * 0.35, on = 0;
        secs.forEach(function (s, i) { if (s && s.offsetTop <= y) on = i; });
        links.forEach(function (a, i) { a.classList.toggle('on', i === on); });
    }
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    /* ---------- counters + reveal ---------- */
    function count(el) {
        var to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, suf = el.dataset.suffix || '';
        if (reduce) { el.textContent = to.toFixed(dec) + suf; return; }
        var t0 = null, dur = 1400;
        function f(ts) {
            if (!t0) t0 = ts;
            var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
            el.textContent = (to * e).toFixed(dec) + suf;
            if (p < 1) requestAnimationFrame(f);
        }
        requestAnimationFrame(f);
        setTimeout(function () { el.textContent = to.toFixed(dec) + suf; }, dur + 400);
    }
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (!e.isIntersecting) return;
                e.target.classList.add('in');
                $$('[data-count]', e.target).forEach(count);
                io.unobserve(e.target);
            });
        }, { threshold: 0.18 });
        $$('.dv-rv').forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
    } else { $$('.dv-rv').forEach(function (el) { el.classList.add('in'); }); }

    /* ---------- pointer effects: hero spotlight, tile glow, magnetic buttons ---------- */
    var home = $('#home');
    if (home && !reduce) {
        home.addEventListener('mousemove', function (e) {
            var r = home.getBoundingClientRect(), s = $('.dv-spot', home);
            s.style.setProperty('--mx', (e.clientX - r.left) + 'px'); s.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
    }
    $$('.dv-tile').forEach(function (t) {
        t.addEventListener('mousemove', function (e) {
            var r = t.getBoundingClientRect();
            t.style.setProperty('--tx', (e.clientX - r.left) + 'px'); t.style.setProperty('--ty', (e.clientY - r.top) + 'px');
        });
    });
    if (!reduce) {
        $$('.dv-btn').forEach(function (b) {
            b.addEventListener('mousemove', function (e) {
                var r = b.getBoundingClientRect();
                b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28) + 'px)';
            });
            b.addEventListener('mouseleave', function () { b.style.transform = ''; });
        });
    }

    /* ---------- live GitHub numbers (falls back quietly) ---------- */
    function fmt(n) { return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 1 : 2).replace(/\.0+$/, '') + 'K' : String(n); }
    var starsEl = $('#dv-stars'), chips = $('#dv-live-chips');
    function chip(t) { var s = d.createElement('span'); s.textContent = t; chips.appendChild(s); }
    if (starsEl && window.fetch) {
        fetch('https://api.github.com/repos/juspay/hyperswitch').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
            starsEl.textContent = j.stargazers_count.toLocaleString('en-US') + ' \u2605';
            chip(fmt(j.forks_count) + ' forks'); chip(j.language || 'Rust'); chip('open source');
        }).catch(function () { starsEl.textContent = '45K+ \u2605'; chip('Rust'); chip('open source'); });
        fetch('https://api.github.com/users/VedantKhairnar').then(function (r) { return r.ok ? r.json() : null; }).then(function (u) {
            if (u && u.public_repos) chip(u.public_repos + ' public repos by me');
        }).catch(function () {});
    }

    /* ---------- background mode: classic (original particles) vs aurora ---------- */
    var modeBtn = $('#dv-mode');
    function setMode(m, quiet) {
        body.classList.toggle('mode-aurora', m === 'aurora');
        if (modeBtn) { modeBtn.textContent = 'Background: ' + (m === 'aurora' ? 'Aurora' : 'Classic'); modeBtn.setAttribute('aria-pressed', m === 'aurora'); }
        try { localStorage.setItem('dv-mode', m); } catch (e) {}
        window.dispatchEvent(new Event('resize'));
        if (!quiet) toast(m === 'aurora' ? 'Aurora background' : 'Classic particle background');
    }
    var qm = (location.search.match(/[?&]mode=(aurora|classic)/) || [])[1], sm = null; try { sm = localStorage.getItem('dv-mode'); } catch (e) {}
    setMode(qm || sm || 'classic', true);
    if (modeBtn) modeBtn.addEventListener('click', function () { setMode(body.classList.contains('mode-aurora') ? 'classic' : 'aurora'); });

    /* ---------- command palette ---------- */
    var pal = $('#dv-pal'), pin = $('#dv-pin'), plist = $('#dv-plist'), items = [], sel = 0;
    function go(id) { var e = $(id); if (e) e.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
    var CMDS = [
        ['Navigate', 'Home', '', function () { go('#home'); }],
        ['Navigate', 'Impact', 'numbers', function () { go('#impact'); }],
        ['Navigate', 'About', '', function () { go('#about'); }],
        ['Navigate', 'Experience', 'work history', function () { go('#services'); }],
        ['Navigate', 'Projects', 'portfolio', function () { go('#works'); }],
        ['Navigate', 'Contact', '', function () { go('#contact'); }],
        ['Resume', 'Open Developer Advocate resume', 'PDF', function () { open('devresume.pdf', '_blank'); }],
        ['Resume', 'Open Forward Deployed Engineer resume', 'PDF', function () { open('fderesume.pdf', '_blank'); }],
        ['Resume', 'Open AI / Software Engineer resume', 'PDF', function () { open('engresume.pdf', '_blank'); }],
        ['Resume', 'Open general resume', 'PDF', function () { open('resume.pdf', '_blank'); }],
        ['Resume', 'Open product resume', 'PDF', function () { open('tpmresume.pdf', '_blank'); }],
        ['View as', 'Developer Advocate', '', function () { setRole('devrel'); go('#home'); }],
        ['View as', 'Forward Deployed Engineer', '', function () { setRole('fde'); go('#home'); }],
        ['View as', 'AI / Software Engineer', '', function () { setRole('eng'); go('#home'); }],
        ['Links', 'GitHub', 'VedantKhairnar', function () { open('https://github.com/VedantKhairnar', '_blank'); }],
        ['Links', 'LinkedIn', '', function () { open('https://www.linkedin.com/in/vedantkhairnar/', '_blank'); }],
        ['Links', 'Copy email address', 'vk6145@rit.edu', function () {
            var m = 'vk6145@rit.edu';
            (navigator.clipboard ? navigator.clipboard.writeText(m) : Promise.reject()).then(function () { toast('Email copied'); }, function () { location.href = 'mailto:' + m; });
        }],
        ['Fun', 'Switch background (classic / aurora)', '', function () { if (modeBtn) modeBtn.click(); }],
        ['Fun', 'Open the terminal', 'ctrl + `', function () { if (window.Terminal) window.Terminal.open(); }],
        ['Fun', 'Toggle background music', '', function () { var b = $('#music-toggle'); if (b) b.click(); }]
    ];
    function render() {
        var v = pin.value.trim().toLowerCase(), last = '', html = '';
        items = CMDS.filter(function (c) { return !v || (c[0] + ' ' + c[1] + ' ' + c[2]).toLowerCase().indexOf(v) > -1; });
        if (sel >= items.length) sel = 0;
        items.forEach(function (c, i) {
            if (c[0] !== last) { html += '<div class="grp">' + c[0] + '</div>'; last = c[0]; }
            html += '<button type="button" data-i="' + i + '" class="' + (i === sel ? 'sel' : '') + '"><span>' + c[1] + '</span><small>' + c[2] + '</small></button>';
        });
        plist.innerHTML = html || '<div class="grp">No matches</div>';
    }
    function openPal() { pal.classList.add('open'); pin.value = ''; sel = 0; render(); setTimeout(function () { pin.focus(); }, 10); }
    function closePal() { pal.classList.remove('open'); }
    function run(i) { var c = items[i]; if (!c) return; closePal(); setTimeout(c[3], 30); }
    pal.addEventListener('mousedown', function (e) { if (e.target === pal) closePal(); });
    plist.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) run(+b.dataset.i); });
    pin.addEventListener('input', function () { sel = 0; render(); });
    pin.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { sel = (sel + 1) % items.length; render(); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { sel = (sel - 1 + items.length) % items.length; render(); e.preventDefault(); }
        else if (e.key === 'Enter') { run(sel); }
        var s = $('.sel', plist); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
    });
    d.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.classList.contains('open') ? closePal() : openPal(); }
        else if (e.key === 'Escape' && pal.classList.contains('open')) closePal();
        else if (e.key === '/' && !/INPUT|TEXTAREA/.test((d.activeElement || {}).tagName || '')) { e.preventDefault(); openPal(); }
    });
})();
