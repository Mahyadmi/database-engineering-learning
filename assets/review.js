// Mixed quiz: ten random questions from the whole course.
(() => {
  const body = document.body, course = body.dataset.course, store = body.dataset.store, missKey = course + '-review-missed';
  const $ = id => document.getElementById(id);
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pages = {};
  let lessons = [], run = 0;

  async function questions(slug) {
    if (!pages[slug]) {
      const res = await fetch('lessons/' + slug + '.html');
      if (!res.ok) throw new Error(slug);
      pages[slug] = [...new DOMParser().parseFromString(await res.text(), 'text/html').querySelectorAll('.q')];
    }
    return pages[slug];
  }

  function show(item) {
    const q = document.importNode(item.node, true), first = q.querySelector('p');
    first.textContent = first.textContent.replace(/^\s*\d+\.\s*(Review · (Week|Day) \d+\.\s*)?/, '');
    const opts = shuffle([...q.querySelectorAll('.opt')]), why = q.querySelector('.why');
    opts.forEach(o => q.insertBefore(o, why));
    why.setAttribute('aria-live', 'polite');
    const link = document.createElement('p');
    link.className = 'small review-link';
    const a = document.createElement('a');
    a.href = 'lessons/' + item.slug + '.html';
    a.textContent = 'Open the lesson: ' + item.title;
    link.append(a);
    q.append(link);
    opts.forEach(o => o.onclick = () => {
      if (q.classList.contains('answered')) return;
      q.classList.add('answered');
      const ok = o.hasAttribute('data-right'), missed = read(missKey);
      q.querySelector('[data-right]').classList.add('right');
      if (ok) delete missed[item.id]; else { o.classList.add('wrong'); missed[item.id] = 1; }
      write(missKey, missed);
      score();
    });
    $('questions').append(q);
  }

  function score() {
    const all = document.querySelectorAll('#questions .q').length, done = document.querySelectorAll('#questions .answered').length;
    const wrong = document.querySelectorAll('#questions .opt.wrong').length;
    $('score').textContent = `${done} of ${all} answered · ${done - wrong} correct` + (done === all && wrong ? '. Missed questions come back first next time.' : '');
  }

  async function start() {
    const mine = ++run;
    $('questions').textContent = '';
    $('score').textContent = 'Choosing questions…';
    const finished = read(store);
    let pool = lessons;
    if ($('only-done').checked) pool = lessons.filter(l => l.days ? l.days.some(d => finished['done' + d]) : finished[l.slug]);
    if (!pool.length) { $('score').textContent = 'You have not finished a lesson yet. Untick the box to use the whole course.'; return; }
    try {
      const picked = [], seen = new Set();
      const add = async (l, n) => {
        const qs = await questions(l.slug), id = l.slug + '|' + n;
        if (!qs[n] || seen.has(id)) return;
        seen.add(id);
        picked.push({ id, slug: l.slug, title: l.title, node: qs[n] });
      };
      for (const id of shuffle(Object.keys(read(missKey))).slice(0, 5)) {
        const [slug, n] = id.split('|'), l = pool.find(x => x.slug === slug);
        if (l) await add(l, +n);
      }
      const order = shuffle([...pool]);
      for (let i = 0; picked.length < 10 && i < 80; i++) {
        const l = order[i % order.length];
        await add(l, Math.floor(Math.random() * (await questions(l.slug)).length));
      }
      if (mine !== run) return;
      picked.forEach(show);
      score();
    } catch {
      if (mine === run) $('score').textContent = 'The questions could not load. Check your connection and try again.';
    }
  }

  fetch('curriculum.json').then(r => r.json()).then(cur => {
    lessons = cur.lessons ? cur.lessons.filter(l => l.published)
      : cur.weeks.map(w => ({ slug: w.slug, title: w.title, days: [1, 2, 3, 4, 5].map(d => (w.week - 1) * 5 + d) }));
    $('only-done').onchange = start;
    $('again').onclick = () => { start(); scrollTo(0, 0); };
    return start();
  }).catch(() => { $('score').textContent = 'The course list could not load. Refresh the page.'; });
})();
