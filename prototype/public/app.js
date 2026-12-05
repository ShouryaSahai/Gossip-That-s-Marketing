const app = document.querySelector('#app');
const status = document.querySelector('#status');
const mascot = '/jammie.png';
const waitlist = 'https://jammie.ai/?utm_source=viralhack&utm_campaign=jammie-duel';
const chips = ['clearer', 'funnier', 'bolder', 'more trustworthy', 'fresher', 'simpler'];
const categories = ['food & drink', 'style', 'home', 'tech', 'other'];
const [, page, key] = location.pathname.split('/');
const viaShare = new URLSearchParams(location.search).get('ref') === 'share';
const requiredReason = document.querySelector('meta[name="reason-required"]').content === 'true';
const duelLink = slug => location.origin + '/d/' + slug + '?ref=share';
const safe = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
let statusTimer;
function say(message) {
  clearTimeout(statusTimer);
  status.textContent = message;
  statusTimer = setTimeout(() => { status.textContent = ''; }, 2800);
}
async function api(path, body) {
  const response = await fetch('/api/' + path, body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}
function track(name) {
  fetch('/api/events', {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, shared: viaShare }),
  }).catch(() => {});
}
function show(markup, focus = false) {
  app.innerHTML = markup;
  app.setAttribute('aria-busy', 'false');
  if (focus) {
    const heading = app.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus();
  }
}
function hero(headline, sub) {
  return `<section class="hero"><h1>${headline}</h1><p>${sub}</p><img src="${mascot}" alt="" width="71" height="71"></section>`;
}
function badge() {
  return `<aside class="badge"><img src="${mascot}" width="36" height="36" alt=""><div><small>made with jammie</small><a href="${waitlist}" target="_blank" rel="noopener" data-event="waitlist_clicked">join jammie’s waitlist</a></div></aside>`;
}
app.addEventListener('click', event => {
  const action = event.target.closest('[data-event]');
  if (action) track(action.dataset.event);
});
function onForm(handler, state = () => {}) {
  const form = app.querySelector('form');
  const button = form.querySelector('[type=submit]');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'one sec…';
    const error = form.querySelector('.error');
    error.textContent = '';
    try {
      await handler(new FormData(form));
    } catch (err) {
      error.textContent = err.message || 'something got stuck. try again?';
    } finally {
      button.disabled = false;
      button.textContent = label;
      state();
    }
  });
  return form;
}
async function copy(value, field) {
  try { await navigator.clipboard.writeText(value); say('link copied'); }
  catch { field.focus(); field.select(); say('link selected. copy it from here'); }
}
function maker() {
  show(hero('two lines,<br>one winner.', 'put your ad lines head to head. let your people pick.') + `
    <form>
      <label>category<select name="category">${categories.map(item => `<option>${safe(item)}</option>`).join('')}</select></label>
      <label>line a<textarea name="a" maxlength="140" rows="1" required placeholder="small batch chai. big afternoon energy."></textarea></label>
      <label>line b<textarea name="b" maxlength="140" rows="1" required placeholder="your 3 pm chai break, bottled."></textarea></label>
      <label id="third" hidden>line c <small>optional</small><textarea name="c" maxlength="140" rows="1" disabled></textarea></label>
      <div><button type="button" class="link" id="add">add a third line</button></div>
      <p class="error" role="alert"></p>
      <button type="submit" class="primary">make my duel</button>
      <a href="/d/sample" class="button link">try a sample duel</a>
    </form>`);
  const add = app.querySelector('#add');
  add.addEventListener('click', () => {
    const third = app.querySelector('#third');
    const field = third.querySelector('textarea');
    third.hidden = !third.hidden;
    field.disabled = third.hidden;
    add.textContent = third.hidden ? 'add a third line' : 'remove third line';
    if (!third.hidden) field.focus();
  });
  onForm(async data => {
    const options = [data.get('a'), data.get('b')];
    if (data.get('c')?.trim()) options.push(data.get('c'));
    const duel = await api('duels', { category: data.get('category'), options });
    links(duel);
  });
}
function links({ slug, token }) {
  const publicLink = duelLink(slug);
  const privateLink = location.origin + '/r/' + token;
  show(hero('duel’s live.', 'send the duel link. keep the results link for yourself.') + `
    <div class="stack">
      <section class="panel stack">
        <label>public duel link<input id="public-link" readonly value="${safe(publicLink)}"></label>
        <button class="primary" id="copy-public" data-event="share_clicked">copy duel link</button>
      </section>
      <section class="panel stack">
        <label>private results link<input id="private-link" readonly value="${safe(privateLink)}"></label>
        <div class="actions"><button id="copy-private">copy</button><a class="button" href="${safe(privateLink)}">open results</a></div>
      </section>
      <a class="button link" href="${safe(publicLink)}">open the duel</a>
    </div>`, true);
  app.querySelector('#copy-public').onclick = () => copy(publicLink, app.querySelector('#public-link'));
  app.querySelector('#copy-private').onclick = () => copy(privateLink, app.querySelector('#private-link'));
}
function vote(duel) {
  if (duel.result) return result(duel.result, false);
  show(hero('which line<br>would you run?', 'pick your favourite and tell us what tipped it.') + `
    <form>
      <fieldset><legend>pick a line</legend><div class="options">
        ${duel.options.map((line, index) => `<label class="option pick"><input type="radio" name="choice" value="${index}" required><b aria-hidden="true">${'abc'[index]}</b><span>${safe(line)}</span></label>`).join('')}
      </div></fieldset>
      <fieldset><legend>why this one?</legend><div class="chips">
        ${chips.map(chip => `<label class="chip pick"><input type="radio" name="chip" value="${chip}" required>${chip}</label>`).join('')}
      </div></fieldset>
      ${requiredReason ? '' : '<button id="extra" type="button" class="link" aria-expanded="false">add a written reason</button>'}
      <label id="reason-wording" ${requiredReason ? '' : 'hidden'}>your reason <small id="counter">0 / 20–30 words</small>
        <textarea name="reason" maxlength="400" rows="2" aria-describedby="counter" placeholder="what did this line do better?"></textarea>
      </label>
      <p class="error" role="alert"></p>
      <button type="submit" class="primary">show my taste</button>
    </form>`);
  const state = () => {
    const data = new FormData(form);
    const words = data.get('reason').trim().split(/\s+/).filter(Boolean).length;
    const valid = (!words && !requiredReason) || (words >= 20 && words <= 30);
    form.querySelector('#counter').textContent = words + ' / 20–30 words';
    form.querySelector('[type=submit]').disabled = !data.has('choice') || !data.has('chip') || !valid;
  };
  const form = onForm(async data => {
    const detail = await api('votes', {
      slug: key, choice: Number(data.get('choice')), chip: data.get('chip'), reason: data.get('reason'), shared: viaShare,
    });
    result(detail, true);
  }, state);
  form.addEventListener('input', state);
  const extra = form.querySelector('#extra');
  if (extra) extra.onclick = () => {
    form.querySelector('#reason-wording').hidden = false;
    form.elements.reason.focus();
    extra.hidden = true;
  };
  state();
}
function result(detail, focus) {
  const link = duelLink(key);
  const card = '/api/card/' + detail.id;
  const shareText = 'i picked a side. which line would you run?';
  show(`<div class="stack">
    <section class="taste"><img src="${mascot}" alt="" width="76" height="76"><h1 class="taste-name">${safe(detail.type)}</h1>
      <p>${safe(detail.rarity)} · +${detail.points} points</p>
      ${detail.crowd ? `<p>${safe(detail.crowd)}</p>` : ''}
    </section>
    <button class="primary" id="share" data-event="share_clicked" disabled>share my result</button>
    <div class="actions">
      <a class="button" href="https://wa.me/?text=${encodeURIComponent(shareText + ' ' + link)}" rel="noopener" target="_blank" data-event="share_clicked">WhatsApp link</a>
      <a class="button" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}" rel="noopener" target="_blank" data-event="share_clicked">LinkedIn link</a>
      <a class="button" href="${card}" download="jammie-duel.png">save card</a>
    </div>
    <a class="button link" href="/make">make your own duel</a>
    ${badge()}
    </div>`, focus);
  const button = app.querySelector('#share');
  if (!navigator.share) {
    button.disabled = false;
    button.textContent = 'copy duel link';
    button.onclick = () => copyShare(link);
    return;
  }
  let file;
  const shareData = { title: 'jammie duel', text: shareText, url: link };
  fetch(card).then(response => {
    if (response.ok) return response.blob();
  }).then(blob => {
    if (blob?.type === 'image/png') file = new File([blob], 'jammie-duel.png', { type: 'image/png' });
  }).catch(() => {}).finally(() => { button.disabled = false; });
  button.onclick = async () => {
    const withImage = { ...shareData, ...(file ? { files: [file] } : {}) };
    try { await navigator.share(file && navigator.canShare?.(withImage) ? withImage : shareData); }
    catch (error) { if (error.name !== 'AbortError') await copyShare(link); }
  };
}
async function copyShare(link) {
  try { await navigator.clipboard.writeText(link); say('duel link copied'); }
  catch { say('use a share link below'); }
}
function scoreboard(data) {
  const max = Math.max(0, ...data.counts.map(item => item.count));
  const leaders = data.counts.filter(item => item.count === max);
  const winner = !data.total ? 'waiting for the first vote' : leaders.length > 1
    ? 'it’s a tie so far' : 'line ' + 'abc'[data.counts.indexOf(leaders[0])] + ' is ahead';
  const themes = data.themes.slice(0, 4).map(item => `<li>${safe(item.chip)} · ${item.count}</li>`).join('');
  return `<section class="panel">
    <h2>${winner}</h2><p>${data.total} ${data.total === 1 ? 'vote' : 'votes'}</p>
    <ol class="results">${data.counts.map((item, index) => `<li>
      <div class="result-row"><span><b>${'abc'[index]}.</b> ${safe(item.line)}</span><strong>${item.count}</strong></div>
      <meter min="0" max="${Math.max(data.total, 1)}" value="${item.count}" aria-label="line ${'abc'[index]} vote count"></meter>
    </li>`).join('')}</ol>
    </section><section class="panel"><h2>why they picked it</h2>
    ${data.summary ? `<p>${safe(data.summary)}</p><small>summary of written reasons</small>` : themes
      ? `<ul>${themes}</ul><small>from reason chips · ${data.reasonCount} written ${data.reasonCount === 1 ? 'reason' : 'reasons'}${data.reasonCount < 5 ? ' · summary starts at 5' : ''}</small>`
      : '<p>the reasons will land here as people vote.</p>'}</section>`;
}
async function makerResults() {
  const data = await api('results/' + key);
  show(hero('the verdict.', 'new votes show up here as they land.') + `
    <div class="stack"><div class="stack" id="score">${scoreboard(data)}</div>
    <a class="button" href="${safe(duelLink(data.slug))}">open the duel</a>${badge()}</div>`);
  let current = JSON.stringify(data);
  async function refresh() {
    try {
      if (document.visibilityState === 'visible') {
        const next = await api('results/' + key);
        const nextState = JSON.stringify(next);
        if (nextState !== current) {
          app.querySelector('#score').innerHTML = scoreboard(next);
          current = nextState;
        }
      }
    } catch { say('couldn’t refresh votes. trying again soon'); }
    setTimeout(refresh, 4000);
  }
  setTimeout(refresh, 4000);
}
try {
  if (page === 'd') vote(await api('duels/' + key));
  else if (page === 'r') await makerResults();
  else maker();
} catch (error) {
  show(hero('that link slipped away.', safe(error.message)) + '<a class="button primary" href="/make">make a duel</a>');
}
