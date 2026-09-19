/* Additive helpers; original data/API and desktop handlers are retained. */
(() => {
  'use strict';
  const mobile = () => matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const narrow = matchMedia('(max-width: 820px)');
  const menu = document.getElementById('mobileMenu');
  menu.setAttribute('aria-controls', 'sidebar');
  function syncMenu() {
    const opened = narrow.matches && sidebar.classList.contains('sidebar-open');
    menu.setAttribute('aria-expanded', String(opened));
    sidebar.inert = narrow.matches && !opened;
    document.documentElement.style.overflow = opened ? 'hidden' : '';
  }
  new MutationObserver(syncMenu).observe(sidebar, { attributes: true, attributeFilter: ['class'] });
  const onResize = () => { closeSidebar(); syncMenu(); };
  if (narrow.addEventListener) narrow.addEventListener('change', onResize);
  else narrow.addListener(onResize);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sidebar.classList.contains('sidebar-open')) { closeSidebar(); menu.focus(); }
  });
  menu.addEventListener('click', () => { syncMenu(); document.getElementById('sidebarClose').focus(); });
  document.getElementById('sidebarClose').addEventListener('click', () => menu.focus());
  syncMenu();
  document.querySelectorAll('.table-scroll').forEach((region, index) => {
    region.tabIndex = 0;
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', ['Data bank', 'Data LiveChat', 'Data sistem dan media'][index] + ', geser untuk melihat semua kolom');
    const hint = document.createElement('p');
    hint.className = 'mobile-table-hint';
    hint.textContent = 'Geser tabel ke kiri / kanan untuk melihat semua kolom.';
    region.before(hint);
  });
  // Clipboard fallback for browsers where the modern clipboard API is unavailable.
  const originalCopy = copyValue;
  copyValue = async function(value, label) {
    if (!value) return;
    try { await originalCopy(value, label); return; } catch (_) {}
    const previous = document.activeElement;
    const field = document.createElement('textarea');
    field.value = value;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px;';
    document.body.append(field);
    field.focus(); field.select(); field.setSelectionRange(0, field.value.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (_) {}
    field.remove();
    if (previous && previous.focus) previous.focus({ preventScroll: true });
    showToast(copied ? label + ' berhasil disalin' : 'Salin belum diizinkan browser. Tekan lama teks untuk menyalin.');
  };
  const originalOpen = openUrl;
  openUrl = function(url, mode) { return originalOpen(url, mobile() ? 'tab' : mode); };
  function chooseLinks(items) {
    const previous = document.activeElement;
    const layer = document.createElement('div');
    layer.className = 'mobile-links';
    layer.innerHTML = '<section class="mobile-links-panel" role="dialog" aria-modal="true" aria-labelledby="mobileLinksTitle"><h2 id="mobileLinksTitle">Buka link kerja</h2><p>Ketuk link satu per satu. Kembali ke dashboard untuk membuka link berikutnya.</p><div class="mobile-links-list"></div><button type="button">Selesai / Tutup</button></section>';
    const list = layer.querySelector('.mobile-links-list');
    items.forEach(item => (item.urls || [item.href]).filter(Boolean).forEach((url, index) => {
      const a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = item.title + (item.urls ? ' ' + (index + 1) : '');
      const small = document.createElement('small'); small.textContent = new URL(url).hostname; a.append(small); list.append(a);
    }));
    const shell = document.querySelector('.app-shell');
    const oldOverflow = document.documentElement.style.overflow;
    const close = () => { layer.remove(); shell.inert = false; document.documentElement.style.overflow = oldOverflow; if (previous) previous.focus({preventScroll:true}); };
    layer.querySelector('button').addEventListener('click', close);
    layer.addEventListener('click', event => { if (event.target === layer) close(); });
    layer.addEventListener('keydown', event => {
      if (event.key === 'Escape') close();
      if (event.key === 'Tab') {
        const controls = [...layer.querySelectorAll('a,button')];
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0].focus(); }
      }
    });
    document.body.append(layer); shell.inert = true; document.documentElement.style.overflow = 'hidden'; layer.querySelector('a,button').focus();
  }
  const originalShortcut = openShortcut;
  openShortcut = function(item) { if (mobile() && item.urls) chooseLinks([item]); else originalShortcut(item); };
  document.getElementById('openVisible').addEventListener('click', event => {
    if (mobile() && activeCategory === 'dashboard') {
      event.stopImmediatePropagation(); chooseLinks(visibleShortcuts);
    }
  }, true);
})();
