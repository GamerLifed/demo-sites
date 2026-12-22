// Бот на странице. Ничего не отправляет: переписка и запись живут, пока открыта вкладка. Свободные окна считаются по-настоящему, чужие записи придуманы
(() => {
  'use strict';
  const D = window.DANNYE, G = D.grafik, S = window.Stranica, { rub, dlit } = S;
  const $ = s => document.querySelector(s);
  const DNI = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  const VDEN = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
  const KOR = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const MES = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const OKNA = ['', 'в одно окно', 'в два окна', 'в три окна', 'в четыре окна', 'в пять окон', 'в шесть окон'];
  const bezDvizheniya = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- календарь ---------- */
  const dva = n => String(n).padStart(2, '0');
  const chasy = m => `${dva(Math.floor(m / 60))}:${dva(m % 60)}`;
  const klyuch = d => `${d.getFullYear()}-${dva(d.getMonth() + 1)}-${dva(d.getDate())}`;
  const cherez = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
  const chislo = d => `${d.getDate()} ${MES[d.getMonth()]}`;
  const bolshaya = s => s[0].toUpperCase() + s.slice(1);

  function sluchay(stroka) {                  // для одной даты всегда одинаково
    let h = 2166136261;
    for (const c of stroka) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const KTO = ['Ольга', 'Марина', 'Юлия', 'Светлана', 'Дарья', 'Ирина', 'Елена', 'Ксения'];
  const CHTO = [[90, 'гель-лак'], [110, 'гель-лак, укрепление'], [150, 'наращивание'], [90, 'педикюр'], [45, 'без покрытия']];
  const vyhodnoy = d => G.vyhodnye.includes(klyuch(d).slice(5));
  function zanyato(d) {                       // придуманные записи других клиенток; 256 — чтобы в каждой неделе были и занятые дни, и свободные
    const r = sluchay('lak 256 ' + klyuch(d)), plotno = .2 + r() * .65, zapisi = [];
    let pervaya;                              // с какого имени начать: в один день имена не повторяются
    if (vyhodnoy(d)) return zapisi;
    for (let t = G.s; t < G.do;) {
      const [min, chto] = CHTO[Math.floor(r() * CHTO.length)], n = Math.floor(r() * KTO.length);
      pervaya ??= n;
      if (r() < plotno && t + min <= G.do) { zapisi.push({ s: t, do: t + min, kto: KTO[(pervaya + zapisi.length * 3) % KTO.length], chto }); t += Math.ceil((min + G.uborka) / G.shag) * G.shag; }
      else t += G.shag * (2 + Math.floor(r() * 4));
    }
    return zapisi;
  }
  function okna(d, min) {                     // куда визит помещается целиком, с уборкой до и после
    const teper = new Date(), rano = klyuch(teper) === klyuch(d) ? teper.getHours() * 60 + teper.getMinutes() + G.zapas : 0;
    const z = zanyato(d), out = [];
    if (vyhodnoy(d)) return out;
    for (let t = G.s; t + min <= G.do; t += G.shag) if (t >= rano && z.every(v => t >= v.do + G.uborka || t + min + G.uborka <= v.s)) out.push(t);
    return out;
  }

  /* ---------- переписка ---------- */
  const lenta = $('#lenta'), forma = $('#imya-forma'), pole = $('#imya'), soglasen = $('#soglasen');
  let shag = 'start';                         // start → den → vremya → imya → gotovo
  let zapis = null;                           // { den, s, imya, vizit, schet, opis, foto }
  let vybor = {}, imya = '', foto = false, izvestno = '';
  let hod = 0;                                // новый ход отменяет всё, что бот не успел сказать
  let fokus = false, samBot = false;

  const el = (tag, klass, tekst) => { const e = document.createElement(tag); if (klass) e.className = klass; if (tekst) e.textContent = tekst; return e; };
  const vniz = () => lenta.scrollTo({ top: lenta.scrollHeight, behavior: bezDvizheniya.matches ? 'auto' : 'smooth' });
  const ya = tekst => { lenta.append(el('p', 'ya', tekst)); vniz(); };
  const cenaVremya = (s = S.schet()) => `${rub(s.cena)} и ${dlit(s.min)}`;

  function bot(tekst, potom, srazu) {
    const moy = hod, e = el('p', 'bot pechataet');
    const skazat = () => { if (moy !== hod) return e.remove(); e.className = 'bot'; e.textContent = tekst; if (potom) potom(); vniz(); };
    lenta.append(e); vniz();
    if (srazu || bezDvizheniya.matches) skazat(); else setTimeout(skazat, 450);
  }
  // кнопка: { t: текст, f: что сделать, vid: класс, net: нельзя, imya: полное название, ostavit: не убирать после нажатия, molcha: не писать от себя }
  function knopki(spisok, v = 2) {
    const g = el('div', 'knopki'); g.style.setProperty('--v', v);
    for (const k of spisok) {
      const b = el('button', [k.vid, k.net && 'net'].filter(Boolean).join(' '), k.t);
      b.type = 'button'; b.disabled = !!k.net; if (k.imya) b.setAttribute('aria-label', k.imya + (k.net ? ', мест нет' : ''));
      b.addEventListener('click', () => {
        hod++; fokus = true;
        if (k.ostavit) {                      // дни и часы остаются в переписке, выбранный выделен
          g.querySelectorAll('button').forEach((x, i) => { if (spisok[i].ostavit) x.disabled = true; else x.remove(); });
          b.classList.add('vybrano');
        } else g.remove();
        if (!k.molcha) ya(k.skazat || k.t);
        k.f();
      });
      g.append(b);
    }
    lenta.append(g); vniz();
    if (fokus) { const b = g.querySelector('button:not(:disabled)'); if (b) b.focus({ preventScroll: true }); fokus = false; }
  }
  const ubratKnopki = () => lenta.querySelectorAll('.knopki').forEach(g => { if (!g.querySelector('.vybrano')) g.remove(); });
  const spryatatImya = () => { forma.hidden = true; };

  /* ---------- шаги ---------- */
  function nachalo(srazu) {
    const umeet = el('div', 'umeet');
    umeet.append(el('i', 'kap'), el('b', '', 'Что умеет этот бот'), el('p', '', 'Показывает свободные окна под ваш визит, записывает, напоминает, переносит и отменяет.'));
    hod++; lenta.replaceChildren(umeet); spryatatImya();
    bot(`Здравствуйте! ${S.tronuto() ? 'Вижу ваш выбор' : 'Запишу вас на маникюр'}: ${S.opis()}. Выходит ${cenaVremya()}. Когда удобно?`, () => { dni(); shag = 'start'; }, srazu);
    shag = 'start'; izvestno = S.opis();
  }
  function dni(ot = 0) {
    shag = 'den'; izvestno = S.opis();
    const { min } = S.schet(), spisok = [];
    for (let i = ot; i < ot + G.dney / 2; i++) {
      const d = cherez(i), polno = `${bolshaya(DNI[d.getDay()])}, ${chislo(d)}`;
      spisok.push({ t: `${KOR[d.getDay()]} ${d.getDate()}`, imya: polno, skazat: polno, net: !okna(d, min).length, ostavit: true, f: () => { vybor = { den: d }; vremya(); } });
    }
    spisok.push({ t: ot ? 'Раньше' : 'Позже', molcha: true, f: () => dni(ot ? 0 : G.dney / 2) });
    if (!zapis) spisok.push({ t: 'Изменить визит', vid: 'dve', f: izmenit }, { t: 'Есть вопрос', vid: 'dve', f: voprosy });
    knopki(spisok, 4);
  }
  function vremya() {
    shag = 'vremya';
    const vse = okna(vybor.den, S.schet().min), v = VDEN[vybor.den.getDay()];
    const o = vse.length <= 6 ? vse : [0, 1, 2, 3, 4, 5].map(i => vse[Math.round(i * (vse.length - 1) / 5)]);
    bot(vse.length > 6 ? `${bolshaya(v)} места много. Вот шесть вариантов:` : `${bolshaya(v)} такой визит помещается ${OKNA[o.length]}:`, () => knopki([
      ...o.map(t => ({ t: chasy(t), ostavit: true, f: () => { vybor.s = t; if (imya) zapisat(); else sprositImya(); } })),
      { t: 'Другой день', vid: 'shire', f: () => bot('Когда удобно?', () => dni()) },
    ], 3));
  }
  function sprositImya() {
    shag = 'imya';
    bot('Как к вам обращаться?', () => { forma.hidden = false; pole.value = ''; if (matchMedia('(hover: hover)').matches) pole.focus({ preventScroll: true }); });
  }
  forma.addEventListener('submit', e => {
    e.preventDefault();
    const t = pole.value.replace(/\s+/g, ' ').trim().slice(0, 40);
    hod++;
    if (!t) { if (!lenta.lastElementChild.textContent.startsWith('Напишите имя')) bot('Напишите имя, чтобы мастер знал, кого ждать.'); return pole.focus({ preventScroll: true }); }
    if (!soglasen.checked) { if (!lenta.lastElementChild.textContent.startsWith('Отметьте')) bot('Отметьте согласие под именем, без него записать не могу.'); return soglasen.focus({ preventScroll: true }); }
    imya = t; spryatatImya(); fokus = true; ya(t); zapisat();
  });

  const kogda = z => `${DNI[z.den.getDay()]}, ${chislo(z.den)}, ${chasy(z.s)}`;
  function napominanie(z) {                   // накануне; если визит уже сегодня или завтра — за час
    const d = new Date(z.den); d.setDate(d.getDate() - 1);
    if (d <= cherez(0)) return { obeshchanie: 'Напомню за час до визита.', cherta: 'остался час до визита', tekst: `${z.imya}, через час, в ${chasy(z.s)}, вас ждёт мастер. Всё в силе?`, da: 'До встречи!' };
    const n = d.getDay();
    return { obeshchanie: `Напомню ${VDEN[n]}.`, cherta: `${[3, 5, 6].includes(n) ? 'наступила' : n ? 'наступил' : 'наступило'} ${DNI[n]}`, tekst: `${z.imya}, завтра в ${chasy(z.s)} вас ждёт мастер. Всё в силе?`, da: 'До завтра!' };
  }
  function zapisat() {
    const perenos = !!zapis;
    zapis = { ...vybor, imya, vizit: S.vizit(), schet: S.schet(), opis: S.opis(), foto };
    shag = 'gotovo'; izvestno = zapis.opis;
    const n = napominanie(zapis);
    bot(perenos ? `Готово, перенёс: ${kogda(zapis)}. ${n.obeshchanie}` : `${imya}, вы записаны: ${kogda(zapis)}. ${n.obeshchanie} Если планы изменятся, нажмите кнопку, звонить не нужно.`, () => {
      knopkiZapisi();
      const moy = hod;
      setTimeout(() => {
        if (moy !== hod) return;
        ubratKnopki(); lenta.append(el('p', 'cherta', n.cherta));
        bot(n.tekst, () => knopki([{ t: 'Приду', vid: 'glavnaya', f: () => bot(`${n.da} ${D.doroga}`, () => knopkiZapisi()) }, perenesti, otmenit], 3));
      }, 6000);
    });
    master();
  }
  const perenesti = { t: 'Перенести', f: () => bot('Когда удобно?', () => dni()) };
  const otmenit = { t: 'Отменить', f: () => { zapis = null; foto = false; shag = 'start'; master(); bot('Запись отменена, окно снова свободно.', () => knopki([{ t: 'Записаться снова', vid: 'shire glavnaya', molcha: true, f: () => nachalo() }])); } };
  const naKarte = { t: 'Схема на странице', vid: 'shire', molcha: true, f: () => { knopkiZapisi(); kBloku('#doroga'); } };
  function knopkiZapisi() {
    knopki([
      { t: 'Как пройти', f: () => bot(`${D.adres}. ${D.doroga}`, () => knopki([naKarte, perenesti, otmenit])) }, perenesti, otmenit,
      { t: 'Что увидит мастер', vid: 'shire', molcha: true, f: () => { knopkiZapisi(); pokazatMastera(true); } },
    ], 3);
  }
  function izmenit() {
    const gotovo = { t: 'Готово, выбрать день', vid: 'shire glavnaya', f: () => bot(`Выходит ${cenaVremya()}. Когда удобно?`, () => dni()) };
    bot('Что делаем?', () => knopki([
      ...Object.entries(D.uslugi).map(([id, u]) => ({ t: u.imya, f: () => { samBot = true; S.postavit({ usluga: id }); samBot = false; bot(`Это ${cenaVremya()}. Когда удобно?`, () => dni()); } })),
      { t: 'Выбрать ногти для дизайна', vid: 'shire', f: () => { bot('Нажмите на ногти на фото, я сразу всё увижу.', () => knopki([gotovo])); kBloku('#ceny'); } },
    ]));
  }
  function voprosy() {
    const eshche = () => knopki([
      { t: 'Сколько стоит?', f: () => bot(Object.values(D.uslugi).map(u => `${u.imya}: ${rub(u.cena)}`).join('. ') + `. Дизайн ${rub(D.dizayn.zaNogot)} за ноготь.`, eshche) },
      { t: 'Как пройти?', f: () => bot(`${D.adres}. ${D.doroga}`, eshche) },
      { t: 'Чем обрабатываете инструменты?', vid: 'shire', f: () => bot('Дезраствор, мытьё, сушка и час в сухожаре при 180 °C. Пакет мастер вскрывает при вас.', eshche) },
      { t: 'К записи', vid: 'shire glavnaya', f: () => nachalo() },
    ]);
    bot('Спрашивайте.', eshche);
  }

  /* ---------- связь со страницей ---------- */
  const kBloku = s => document.querySelector(s).scrollIntoView({ behavior: bezDvizheniya.matches ? 'auto' : 'smooth', block: 'start' });
  function otkryt(kartinka) {                 // «Выбрать время», «Хочу такой», своя картинка
    pokazatMastera(false);
    kBloku(matchMedia('(max-width: 760px)').matches ? '#chat' : '#zapis');
    if (kartinka) {
      hod++; foto = true; ubratKnopki(); spryatatImya();
      const p = el('p', 'ya'), i = el('img'); i.src = kartinka; i.alt = 'Ваша картинка'; i.onload = vniz; p.append(i); lenta.append(p);
      if (zapis) { zapis.foto = true; master(); return bot('Передам мастеру вместе с записью.', knopkiZapisi); }
      return bot('Мастер увидит её до визита. Если понадобится больше времени, напишет заранее. Когда удобно?', () => dni());
    }
    if (shag === 'gotovo') { if (S.opis() === zapis.opis) { hod++; ubratKnopki(); bot(`Вы уже записаны: ${kogda(zapis)}.`, knopkiZapisi); } } // если визит другой, ответит pomenyalos()
    else nachalo();
  }
  let zhdu;
  function pomenyalos() {                     // визит поправили на странице посреди разговора
    if (samBot) return;
    master(); clearTimeout(zhdu);
    zhdu = setTimeout(() => {
      if (S.opis() === izvestno) return;
      if (shag === 'start') return nachalo(true);
      hod++; ubratKnopki(); spryatatImya(); izvestno = S.opis();
      if (!zapis) return bot(`Визит поменялся: ${S.opis()}. Выходит ${cenaVremya()}. Когда удобно?`, () => dni());
      bot(`Теперь ${cenaVremya()}: ${S.opis()}. Подобрать время заново?`, () => knopki([
        { t: 'Подобрать время', vid: 'glavnaya', f: () => bot('Когда удобно?', () => dni()) },
        { t: 'Оставить как было', f: () => { samBot = true; S.postavit(zapis.vizit); S.cvet(zapis.vizit.lak); samBot = false; izvestno = S.opis(); master(); bot(`Хорошо, запись прежняя: ${kogda(zapis)}.`, knopkiZapisi); } },
      ]));
    }, 600);
  }

  /* ---------- глазами мастера ---------- */
  const okno = $('#master'), masterKn = $('.master-kn');
  function pokazatMastera(da) {
    okno.hidden = !da; masterKn.setAttribute('aria-expanded', da);
    masterKn.textContent = da ? 'Закрыть вид мастера' : 'Посмотреть глазами мастера';
    $('.zapis').classList.toggle('s-masterom', da);
    if (da) { master(); if (matchMedia('(max-width: 760px)').matches) kBloku('.master-kn'); }
  }
  masterKn.addEventListener('click', () => pokazatMastera(okno.hidden));
  function master() {
    if (okno.hidden) return;
    let z = zapis;
    if (!z) {                                 // записи ещё нет — показываем пример на ближайшее окно
      const min = S.schet().min;
      for (let i = 1; i < G.dney && !z; i++) { const o = okna(cherez(i), min); if (o.length) z = { den: cherez(i), s: o[Math.floor(o.length / 2)], imya: 'Анна', schet: S.schet(), opis: S.opis() }; }
    }
    const konec = z.s + z.schet.min, soobshchenie = el('p', 'uvedomlenie');
    soobshchenie.append(el('b', '', `${zapis ? 'Новая запись' : 'Пример записи'}: ${z.imya}`), `${KOR[z.den.getDay()]}, ${chislo(z.den)}, ${chasy(z.s)}–${chasy(konec)}. ${bolshaya(z.opis)}. ${rub(z.schet.cena)}${z.foto ? '. Прислала свою картинку' : ''}`);
    const den = el('div', 'den'); den.style.setProperty('--chasov', (G.do - G.s) / 60);
    const y = m => (m - G.s) / 60 * 30 + 'px';
    for (let m = G.s; m <= G.do; m += 60) { const i = el('i'); i.dataset.chas = chasy(m); i.style.top = y(m); den.append(i); }
    [...zanyato(z.den), { s: z.s, do: konec, kto: z.imya, chto: z.schet.u.korotko, novaya: true }].forEach(v => {
      const b = el('div', v.novaya ? 'novaya' : '', `${v.kto}, ${v.chto}`); b.style.top = y(v.s); b.style.height = (v.do - v.s) / 60 * 30 - 2 + 'px'; den.append(b);
    });
    okno.replaceChildren(soobshchenie, el('h3', '', `${bolshaya(DNI[z.den.getDay()])}, ${chislo(z.den)}`), den);
  }

  S.priIzmenenii(pomenyalos);
  nachalo(true);
  window.Bot = { otkryt, okna, zanyato, zapis: () => zapis };
})();
