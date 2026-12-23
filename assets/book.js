(() => {
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  const savedValues = new Map();
  // Keep the controls usable even in a browser that blocks local storage.
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem('tarka.' + key)) ?? fallback; }
    catch { return savedValues.get(key) ?? fallback; }
  }
  function save(key, value) {
    savedValues.set(key, value);
    try { localStorage.setItem('tarka.' + key, JSON.stringify(value)); }
    catch { /* remembered for this page only */ }
  }

  const scripts = $('#script');
  const termFilter = $('#term-filter');
  const glossary = all('.gloss a').map(link => [link, link.querySelector('.sa').textContent]);
  const originals = all('.sa').flatMap(el => [...el.childNodes]).filter(node => node.nodeType === 3)
    .map(node => [node, node.data]);
  function changeScript() {
    const key = scripts.value;
    $('#script-label').textContent = scripts.selectedOptions[0].textContent.split(' · ')[0];
    all('.sa').forEach(el => el.lang = 'sa-' + (key === 'Assam' ? 'Beng' : key));
    for (const [node, text] of originals) node.data = sanskrit(text, key);
  }
  const offline = window.location?.protocol === 'file:';
  const fromLink = offline && new URLSearchParams(window.location.search).get('script');
  scripts.value = fromLink || read('script', 'Deva');
  if (!scripts.value) scripts.value = 'Deva';
  changeScript();
  scripts.onchange = () => {
    const section = all('section[id^=s]').find(s => s.getBoundingClientRect().bottom > 100);
    const top = section?.getBoundingClientRect().top;
    save('script', scripts.value);
    changeScript();
    if (termFilter) filterGlossary();
    if (section) document.fonts.ready.then(() => window.scrollBy(0, section.getBoundingClientRect().top - top));
  };
  document.documentElement.classList.add('enabled');
  // Local files may have separate storage per page. Keep the selected script
  // when following chapter links from an unzipped copy of the book.
  if (offline) document.addEventListener('click', event => {
    const a = event.target.closest('a[href]');
    if (!a || a.getAttribute('href').startsWith('#')) return;
    const url = new URL(a.href);
    if (url.protocol !== 'file:' || !url.pathname.endsWith('.html')) return;
    url.searchParams.set('script', scripts.value);
    a.href = url.href;
  }, true);

  if ($('#chapters')) {
    const last = passages[read('last', 0) - 1];
    if (last) {
      $('#begin').href = last.url;
      $('#begin span').textContent = 'Resume §' + last.n;
      $('#begin').title = last.title;
    }
    $('#random').href = passages[Math.floor(Math.random() * passages.length)].url;
    const switches = all('[data-show]');
    switches.forEach(btn => btn.onclick = () => {
      switches.forEach(other => {
        other.setAttribute('aria-pressed', other === btn);
        $('#' + other.dataset.show).hidden = other !== btn;
      });
    });
  }

  const sections = all('.reader section[id]');
  if (sections.length) {
    let previous = '';
    function remember() {
      const current = sections.filter(s => s.getBoundingClientRect().top < innerHeight * .4).pop() || sections[0];
      if (current.id !== previous) {
        previous = current.id;
        save('last', Number(previous.slice(1)));
      }
    }
    window.addEventListener('scroll', remember, { passive: true });
    window.addEventListener('pageshow', remember);
  }
  const marks = () => new Set(read('saved', []));
  const updateMarks = () => {
    const saved = marks();
    all('.mark').forEach(btn => {
      const active = saved.has(+btn.dataset.n);
      btn.setAttribute('aria-pressed', active);
      btn.title = (active ? 'Remove bookmark for passage ' : 'Bookmark passage ') + btn.dataset.n;
    });
    $('#saved').classList.toggle('filled', saved.size > 0);
  };
  all('.mark').forEach(btn => btn.onclick = () => {
    const n = +btn.dataset.n, saved = marks();
    if (saved.has(n)) saved.delete(n);
    else saved.add(n);
    save('saved', [...saved]);
    updateMarks();
  });
  window.addEventListener('pageshow', updateMarks);
  updateMarks();

  const dialog = $('#finder'), input = $('#query'), results = $('#results');
  // Respect IAST distinctions such as karaṇa and kāraṇa when marks are typed.
  const normalize = (text, marked) => {
    const base = malayalamSpelling(text).toLowerCase().replace(/\s+/g, ' ').trim();
    return marked ? base.normalize('NFC') : base.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  };
  const hasMarks = text => /[\u0300-\u036f]/.test(text.normalize('NFD'));
  function filterGlossary() {
    const marked = hasMarks(termFilter.value);
    const query = normalize(termFilter.value, marked);
    let count = 0;
    for (const [link, deva] of glossary) {
      const words = [...link.children].map(el => el.textContent);
      link.hidden = !normalize([deva, ...words].join(' '), marked).includes(query);
      if (!link.hidden) count++;
    }
    $('#term-count').textContent = count ? count + (count === 1 ? ' entry' : ' entries') : 'No matching entries';
  }
  if (termFilter) {
    termFilter.oninput = filterGlossary;
    filterGlossary();
  }
  // Search the independent forms too, e.g. अनुमानम् in करणमनुमानम्.
  function searchable(p) {
    const sa = [p.sa, p.forms].join(' ');
    const text = [p.title, p.en, p.terms, sa, sanskrit(sa, 'Latn'), sanskrit(sa, scripts.value)].join(' ');
    return {plain: normalize(text, false), marked: normalize(text, true)};
  }
  let index;
  function showResults() {
    const marked = hasMarks(input.value);
    const query = normalize(input.value, marked).replace(/^§\s*/, '');
    const saved = marks();
    const hits = passages.filter((p, i) => {
      if (input.hidden) return saved.has(p.n);
      if (!query) return true;
      if (/^\d+$/.test(query)) return p.n === +query;
      return index[i][marked ? 'marked' : 'plain'].includes(query);
    });
    results.replaceChildren();
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.textContent = hits.length ? hits.length + (hits.length === 1 ? ' passage' : ' passages') :
      input.hidden ? 'No bookmarks yet. Use the bookmark beside a passage to save it here.' : 'No matches. Try a shorter word or a passage number from 1 to 81.';
    results.append(status);
    hits.forEach(p => {
      const link = document.createElement('a');
      link.href = p.url;
      const label = document.createElement('small');
      label.textContent = '§' + p.n;
      const text = document.createElement('span');
      text.textContent = p.title;
      const snippet = document.createElement('small');
      const from = Math.max(0, normalize(p.en, marked).indexOf(query) - 35);
      snippet.textContent = (from ? '…' : '') + p.en.slice(from, from+120) + (p.en.length > from+120 ? '…' : '');
      text.append(snippet);
      link.append(label, text);
      link.onclick = () => dialog.close();
      results.append(link);
    });
    results.scrollTop = 0;
  }
  function openFinder(bookmarks) {
    input.hidden = bookmarks;
    input.value = '';
    $('#dialog-title').textContent = bookmarks ? 'Bookmarks' : 'Search book';
    if (!bookmarks) index = passages.map(searchable);
    showResults();
    dialog.showModal();
    if (!bookmarks) input.focus();
  }
  input.oninput = showResults;
  input.onkeydown = event => {
    if (event.key === 'Enter') results.querySelector('a')?.click();
  };
  $('#search').onclick = () => openFinder(false);
  $('#saved').onclick = () => openFinder(true);
  $('#close-dialog').onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    }
  };
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !dialog.open && e.target !== scripts && e.target !== termFilter && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      openFinder(false);
    }
  });

  const quiz = $('.quiz');
  all('.quiz button').forEach((button, i, buttons) => button.onclick = () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    const correct = i === +quiz.dataset.answer;
    quiz.classList.toggle('correct', correct);
    const response = $('.quiz [role=status]');
    response.textContent = (correct ? 'Correct. ' : 'Try again. ') + response.dataset.why;
  });
})();
