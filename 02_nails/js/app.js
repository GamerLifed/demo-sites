// Страница: цвет, визит (цена и время), рука на первом экране, меню. Переписка с ботом — в bot.js, цены — в data.js
(() => {
  'use strict';
  const D = window.DANNYE, R = window.RUKI;
  const $ = (s, gde = document) => gde.querySelector(s), $$ = (s, gde = document) => [...gde.querySelectorAll(s)];
  const html = document.documentElement;
  const bezDvizheniya = matchMedia('(prefers-reduced-motion: reduce)'), telefon = matchMedia('(max-width: 760px)');
  const PALCY = ['Большой палец', 'Указательный палец', 'Средний палец', 'Безымянный палец', 'Мизинец'];
  const VSE = [true, true, true, true, true], NIKAKIH = [false, false, false, false, false];

  /* ---------- деньги и время словами ---------- */
  const nb = '\u00a0';
  const rub = n => String(n).replace(/\B(?=(\d{3})+$)/g, nb) + nb + '₽';
  const dlit = m => {
    const ch = Math.floor(m / 60), min = m % 60;
    return ch ? ch + nb + 'ч' + (min ? ' ' + min + nb + 'мин' : '') : min + nb + 'минут';
  };

  /* ---------- визит: что выбрано и сколько это стоит ---------- */
  let V = { lak: 'vishnya', usluga: 'gel', ukreplenie: false, nogti: NIKAKIH, rabota: null };
  let tronuto = false;               // выбирал ли человек что-нибудь сам
  const slushateli = [];

  function schet(v = V) {
    const u = D.uslugi[v.usluga];
    const ukreplenie = v.ukreplenie && u.ukreplenie === true;
    const nogtey = u.dizayn === true ? v.nogti.filter(Boolean).length * 2 : 0; // на обеих руках
    return {
      u, ukreplenie, nogtey,
      cena: u.cena + (ukreplenie ? D.ukreplenie.cena : 0) + nogtey * D.dizayn.zaNogot,
      min: u.min + (ukreplenie ? D.ukreplenie.min : 0) + (nogtey ? D.dizayn.min : 0),
    };
  }
  function opis(v = V) {             // «гель-лак, укрепление, дизайн на 2 ногтях, цвет «Вишня»»
    const s = schet(v), chasti = [s.u.korotko];
    if (s.ukreplenie) chasti.push('укрепление');
    if (s.nogtey) chasti.push(`дизайн на ${s.nogtey} ногтях`);
    if (s.u.cvet) chasti.push(v.rabota ? `как на фото «${D.raboty[v.rabota].imya}»` : `цвет «${D.laki[v.lak]}»`);
    return chasti.join(', ');
  }
  function postavit(izmenenie) {
    V = { ...V, ...izmenenie };
    tronuto = true;
    narisovat();
    slushateli.forEach(f => f());
  }
  const vizitRaboty = id => ({ usluga: 'gel', ukreplenie: false, nogti: D.raboty[id].vse ? VSE : NIKAKIH, rabota: id });

  /* ---------- показать визит на странице ---------- */
  function narisovat() {
    const s = schet(), { u } = s;
    $(`[name=lak][value=${V.lak}]`).checked = true;
    $('#imya-laka').textContent = D.laki[V.lak];
    $(`[name=usluga][value=${V.usluga}]`).checked = true;

    const ukr = $('#ukreplenie'), diz = $('#dizayn');
    ukr.disabled = u.ukreplenie !== true;
    ukr.checked = s.ukreplenie;
    $('small', ukr.parentNode).textContent = ukr.disabled ? u.ukreplenie : `плюс ${dlit(D.ukreplenie.min)}`;
    diz.disabled = u.dizayn !== true;
    diz.checked = s.nogtey > 0;
    $('#dizayn-cena').textContent = s.nogtey ? rub(s.nogtey * D.dizayn.zaNogot) : `от${nb}${rub(2 * D.dizayn.zaNogot)}`;
    $('#dizayn-tekst').textContent = diz.disabled ? u.dizayn
      : s.nogtey ? `${s.nogtey} ${s.nogtey < 5 ? 'ногтя' : 'ногтей'} по ${rub(D.dizayn.zaNogot)}, плюс ${dlit(D.dizayn.min)}`
      : `${rub(D.dizayn.zaNogot)} за ноготь, выбирайте ногти на фото`;
    $$('.nogot').forEach((k, i) => { k.disabled = diz.disabled; k.setAttribute('aria-pressed', !diz.disabled && V.nogti[i]); });

    $$('[data-summa]').forEach(e => { e.textContent = rub(s.cena); });
    $$('[data-dlitelnost]').forEach(e => { e.textContent = dlit(s.min); });
    $('#itog-cvet').textContent = !u.cvet ? '' : V.rabota ? `, как «${D.raboty[V.rabota].imya}»` : `, цвет «${D.laki[V.lak]}»`;
  }

  // цены и минуты на странице берутся из data.js, чтобы не править их в двух местах
  $$('[data-cena]').forEach(e => { e.textContent = rub((D.uslugi[e.dataset.cena] || D[e.dataset.cena]).cena); });
  $$('[name=usluga]').forEach(e => { const u = D.uslugi[e.value]; $('small', e.parentNode).textContent = dlit(u.min) + (u.primechanie ? ', ' + u.primechanie : ''); });
  $$('[data-rabota-cena]').forEach(e => { const s = schet({ ...V, ...vizitRaboty(e.dataset.rabotaCena) }); e.textContent = `${rub(s.cena)}, ${dlit(s.min)}`; });

  /* ---------- руки: слои фото и кнопки на ногтях ---------- */
  const sloi = papka => ['ten', 'kist', ...Object.keys(D.laki)].map((k, i) =>
    `<img class="${i < 2 ? k : 'sl sl-' + k}" src="img/${papka}/${k === 'kist' ? 'ruka' : k}.webp" alt="" decoding="async"${papka === 'vizit' ? ' loading="lazy"' : ''}>`).join('');
  $('#ruka').innerHTML = `<div class="sloi">${sloi('ruka')}</div>`;
  $('#ruka2').innerHTML = `<div class="sloi">${sloi('vizit')}</div>` + R.vizit.nogti.map(([x, y], i) =>   // фото отражено, поэтому 1 − x
    `<button class="nogot" type="button" aria-pressed="false" aria-label="${PALCY[i]}: дизайн" style="left:${((1 - x) * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%"></button>`).join('');

  /* ---------- цвет: капля растекается от выбранного оттенка ---------- */
  function cvet(k, otkuda) {
    const smena = () => {
      html.dataset.lak = k;
      $('meta[name=theme-color]').content = getComputedStyle(html).getPropertyValue('--pole').trim();
      try { sessionStorage.setItem('lak', k); } catch { /* приватное окно */ }
    };
    if (!otkuda || !document.startViewTransition || bezDvizheniya.matches) return smena();
    const q = otkuda.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(smena).ready.then(() => html.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 600, easing: 'cubic-bezier(.3, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { /* цвет сменили ещё раз, не дождавшись */ });
  }
  $$('[name=lak]').forEach(e => e.addEventListener('change', () => { postavit({ lak: e.value, rabota: null }); cvet(e.value, e.parentNode); }));

  /* ---------- первый экран: палец ставит точку ---------- */
  function mesto() {
    const hero = $('.hero'), ruka = $('#ruka'), tochka = $('#tochka'), tel = telefon.matches;
    const [tx, ty] = R.ruka.konchik, { a, kray, srez } = R.ruka[tel ? 'tel' : 'pc'];
    hero.style.minHeight = '';
    const t = tochka.getBoundingClientRect(), h = hero.getBoundingClientRect();
    const x = t.left + t.width / 2 - h.left, y = t.top + t.height / 2 - h.top + tochka.offsetHeight * .36; // кончик пальца чуть ниже середины точки
    const w = Math.min(h.width * (tel ? 1.6 : .76), (h.width - x - (tel ? 6 : 18)) / kray);               // мизинец не уходит за край
    if (!tel) hero.style.minHeight = Math.min(parseFloat(getComputedStyle(hero).minHeight), y + w * (srez - .015)) + 'px'; // срез запястья не виден
    Object.assign(ruka.style, {
      width: w + 'px', height: w * R.ruka.otn + 'px', left: x - tx * w + 'px', top: y - ty * w * R.ruka.otn + 'px',
      transformOrigin: `${tx * 100}% ${ty * 100}%`, transform: `rotate(${a}deg)`,
    });
  }
  const zagruzheny = $$('#ruka .ten, #ruka .kist, #ruka .sl-' + html.dataset.lak).map(i => i.decode().catch(() => {}));
  const nedolgo = new Promise(r => setTimeout(r, 3000));
  document.fonts.ready.then(() => { mesto(); return Promise.race([Promise.all(zagruzheny), nedolgo]); }).then(() => { mesto(); $('.hero').classList.add('gotovo'); });
  addEventListener('resize', mesto);

  /* ---------- нажатия ---------- */
  $$('[name=usluga]').forEach(e => e.addEventListener('change', () => postavit({ usluga: e.value })));
  $('#ukreplenie').addEventListener('change', e => postavit({ ukreplenie: e.target.checked }));
  $('#dizayn').addEventListener('change', e => postavit({ nogti: e.target.checked ? [false, false, false, true, false] : NIKAKIH, rabota: null })); // чаще всего украшают безымянный
  $$('.nogot').forEach((k, i) => k.addEventListener('click', () => postavit({ nogti: V.nogti.map((n, j) => j === i ? !n : n), rabota: null })));
  $$('[data-rabota]').forEach(k => k.addEventListener('click', () => {
    const { lak } = D.raboty[k.dataset.rabota];
    postavit({ ...vizitRaboty(k.dataset.rabota), ...(lak && { lak }) });
    if (lak) cvet(lak);
    window.Bot.otkryt();
  }));
  $$('[data-zapis]').forEach(k => k.addEventListener('click', () => { tronuto = true; window.Bot.otkryt(); }));
  $('#kartinka').addEventListener('change', e => {
    const f = e.target.files[0];
    if (f && f.type.startsWith('image/')) { tronuto = true; window.Bot.otkryt(URL.createObjectURL(f)); } // картинка остаётся в браузере
    e.target.value = '';
  });

  /* ---------- меню и нижняя строка на телефоне ---------- */
  const menu = $('#menu'), menuKn = $('.menu-kn');
  const otkrytMenu = da => { menu.classList.toggle('otkryto', da); menuKn.setAttribute('aria-expanded', da); };
  menuKn.addEventListener('click', () => otkrytMenu(!menu.classList.contains('otkryto')));
  document.addEventListener('click', e => { if (!e.target.closest('.menu-kn')) otkrytMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('otkryto')) { otkrytMenu(false); menuKn.focus(); } });
  const vidno = new Set(), glaz = new IntersectionObserver(z => {
    z.forEach(e => vidno[e.isIntersecting ? 'add' : 'delete'](e.target.id));
    $('#niz').hidden = vidno.size > 0;           // на первом экране и у чата строка не нужна
  });
  glaz.observe($('#verh')); glaz.observe($('#zapis'));

  /* ---------- старт ---------- */
  let nachalnyy = new URLSearchParams(location.search).get('lak');
  try { nachalnyy = nachalnyy || sessionStorage.getItem('lak'); } catch { /* приватное окно */ }
  if (D.laki[nachalnyy]) { V.lak = nachalnyy; cvet(nachalnyy); }
  narisovat();
  window.Stranica = { vizit: () => ({ ...V }), postavit, cvet, schet, opis, rub, dlit, tronuto: () => tronuto, priIzmenenii: f => slushateli.push(f) };
})();
