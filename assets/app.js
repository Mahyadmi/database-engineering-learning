(() => {
  const base = document.body.dataset.course;
  const key = base + '-progress-v1';
  const state = () => {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  };
  let saved = state();
  function persist() {
    try { localStorage.setItem(key, JSON.stringify(saved)); }
    catch { document.querySelector('#save-status').textContent = 'Storage unavailable. Download your notes before leaving.'; }
  }
  const all = sel => [...document.querySelectorAll(sel)];
  const byId = id => document.getElementById(id);
  const activities = all('[data-day]');
  function paint() {
    let completed = 0;
    const next = activities.find(el => !saved['done'+el.dataset.day]);
    activities.forEach(el => {
      const done = !!saved['done'+el.dataset.day];
      completed += +done;
      const btn = el.querySelector('.done');
      if (btn) {
        btn.textContent = done ? '✓ Done – tap to undo' : 'Mark activity as done';
        btn.className = done ? 'btn secondary done' : 'btn done';
        btn.setAttribute('aria-pressed',String(done));
      } else {
        const dot = el.querySelector('.dot');
        dot.textContent = done ? '✓' : '';
        dot.className = 'dot '+(done ? 'done':'ready');
      }
    });
    byId('progress-bar').style.width = (100 * completed/activities.length)+'%';
    byId('progress-text').textContent = completed+' of '+activities.length+' activities complete'+(activities.length===5?' this week':'');
    if (!byId('weeks')) return;
    all('.week').forEach(w => {
      w.querySelector('.badge').textContent = w.querySelectorAll('.dot.done').length+'/5';
      w.open = w.contains(next || activities[59]);
    });
    const row = next || activities[59];
    byId('today-title').textContent = next ? row.querySelector('a').textContent : 'All twelve weeks complete';
    byId('today-week').textContent = row.closest('details').querySelector('summary span').textContent;
    byId('today-link').href = row.querySelector('a').href;
    byId('today-link').textContent = next ? 'Start activity →' : 'Review final project →';
  }
  activities.forEach(el => {
    const day = el.dataset.day, btn = el.querySelector('.done');
    if (!btn) return;
    btn.onclick = () => {saved = state(); saved['done'+day]=!saved['done'+day];persist();paint();};
    const box = el.querySelector('textarea');
    box.value = saved['note'+day] || '';
    box.oninput = () => {
      saved = state(); saved['note'+day] = box.value; saved['title'+day] = el.querySelector('h2').textContent; persist();
    };
  });
  function refresh(){saved=state();paint();}
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',refresh);
  byId('download').onclick = () => {
    const data = [base+' · Study notes'];
    for (let n=1;n<=60;n++){
      if (saved['note'+n]) data.push('Day '+n+' · '+saved['title'+n]+'\n'+saved['note'+n]);
    }
    if(data.length===1){byId('save-status').textContent='Write an answer in a lesson first, then download your notes.'; return;}
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([data.join('\n\n')],{type:'text/plain;charset=utf-8'}));
    a.download=base+'-notes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  const qs=all('.q');
  qs.forEach(q=>q.querySelectorAll('.opt').forEach(btn=>btn.onclick=()=>{
    if(q.classList.contains('answered')) return;
    q.classList.add('answered');
    q.querySelector('[data-right]').classList.add('right');
    if(!btn.hasAttribute('data-right'))btn.classList.add('wrong');
    const count=all('.answered').length;
    byId('score').textContent=count+' of '+qs.length+' answered · '+(count-all('.wrong').length)+' correct';
  }));
  if (byId('retry')) byId('retry').onclick=()=>{
    qs.forEach(q=>q.classList.remove('answered'));
    all('.opt').forEach(btn=>btn.classList.remove('right','wrong'));
    byId('score').textContent='Quiz reset. Try again.';
    qs[0].querySelector('.opt').focus();
  };
  paint();
})();
