/* POTSystem — Projects Approach B: grouped credentials list with client logos */
(function () {
  const GROUPS = [
    { key: 'awarded',   label: 'Recently Awarded' },
    { key: 'ongoing',   label: 'Currently Ongoing' },
    { key: 'completed', label: 'Completed & Handed Over' },
  ];
  const root = document.getElementById('projects-grouped');
  if (!root) return;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function initials(p) {
    const base = (p.client || p.title || '?').replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean);
    return (base.slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();
  }

  function rowHTML(p) {
    const meta = [];
    if (p.client)   meta.push(`<span>${esc(p.client)}</span>`);
    if (p.location) meta.push(`<span>${esc(p.location)}</span>`);
    if (p.year)     meta.push(`<span>${esc(p.year)}</span>`);
    if (p.role)     meta.push(`<span>${esc(p.role)}</span>`);
    const cat = p.category ? `<span class="row-cat">${esc(p.category)}</span>` : '';
    const ini = esc(initials(p));
    const logo = p.logo
      ? `<div class="row-logo"><img src="${esc(p.logo)}" alt="${esc(p.client || p.title)} logo" loading="lazy" data-initials="${ini}"></div>`
      : `<div class="row-logo row-logo-text">${ini}</div>`;
    return `
      <div class="project-row">
        ${logo}
        <div class="row-content">
          <div class="row-head">
            <div class="row-main">
              <h4>${esc(p.title)}</h4>
              <div class="row-meta">${meta.join('')}</div>
            </div>
            ${cat}
          </div>
          ${p.summary ? `<p class="row-summary">${esc(p.summary)}</p>` : ''}
        </div>
      </div>`;
  }

  function groupHTML(g, items) {
    const rows = items.map(rowHTML).join('');
    return `
      <div class="project-group group-${g.key}">
        <div class="group-head">
          <span class="group-dot"></span>
          <h3>${esc(g.label)}</h3>
          <span class="group-count">${items.length} project${items.length === 1 ? '' : 's'}</span>
        </div>
        ${rows}
      </div>`;
  }

  fetch('projects.json', { cache: 'no-store' })
    .then((r) => r.json())
    .then((projects) => {
      root.innerHTML = GROUPS
        .map((g) => ({ g, items: projects.filter((p) => (p.status || '').toLowerCase() === g.key) }))
        .filter((x) => x.items.length)
        .map((x) => groupHTML(x.g, x.items))
        .join('');

      // CSP-safe logo fallback: swap a broken logo for the client's initials
      root.querySelectorAll('.row-logo img').forEach(function (img) {
        img.addEventListener('error', function () {
          const box = img.parentNode;
          box.classList.add('row-logo-text');
          box.textContent = img.getAttribute('data-initials') || '';
        });
      });

      // Staggered scroll-reveal — live geometry so it's immune to load reflow
      const rows = root.querySelectorAll('.project-row');
      root.querySelectorAll('.project-group').forEach(function (group) {
        group.querySelectorAll('.project-row').forEach(function (row, i) {
          row.style.setProperty('--reveal-delay', (i * 70) + 'ms');
        });
      });

      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        rows.forEach(function (r) { r.classList.add('in'); });
        return;
      }

      const revealVisible = function () {
        let remaining = 0;
        rows.forEach(function (r) {
          if (r.classList.contains('in')) return;
          if (r.getBoundingClientRect().top < window.innerHeight * 0.92) r.classList.add('in');
          else remaining++;
        });
        return remaining;
      };
      const onScroll = function () {
        if (revealVisible() === 0) {
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onScroll);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      // initial pass once fonts/layout settle (below-fold rows stay hidden)
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { requestAnimationFrame(revealVisible); });
      } else {
        requestAnimationFrame(revealVisible);
      }
      setTimeout(revealVisible, 6000); // safety: never leave rows hidden
    })
    .catch(() => {
      root.innerHTML = `<p class="project-empty">Projects are being updated. Please check back soon.</p>`;
    });
})();
