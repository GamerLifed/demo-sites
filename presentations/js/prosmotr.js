/* Просмотр презентаций. Заголовки слева переключают слайд; «На весь экран» и остальные деки открываются в одном окне.
   Без скрипта заголовки остаются обычными ссылками на картинки слайдов. */
(() => {
  const $ = (s, o = document) => o.querySelector(s);
  const $$ = (s, o = document) => [...o.querySelectorAll(s)];
  const dva = n => String(n).padStart(2, '0');
  const spokoyno = matchMedia('(prefers-reduced-motion: reduce)');
  const telefon = matchMedia('(max-width: 760px)');
  /* Не disabled: отключённая кнопка теряет фокус, и стрелки на клавиатуре перестают работать */
  const kray = (kn, da) => kn.setAttribute('aria-disabled', da);

  /* Свайп вбок одним пальцем. Щипок и вертикальная прокрутка не мешают */
  const svayp = (pole, listat, mozhno = () => true) => {
    let x, y, vbok;
    pole.addEventListener('touchstart', e => { [x, y] = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : []; vbok = undefined; }, { passive: true });
    /* Ведут вбок — забираем жест себе: иначе Chrome после быстрого смахивания ещё секунду «докручивает» и съедает следующее нажатие */
    pole.addEventListener('touchmove', e => {
      if (x === undefined || e.touches.length > 1 || !mozhno()) return;
      vbok ??= Math.abs(e.touches[0].clientX - x) > Math.abs(e.touches[0].clientY - y);
      if (vbok && e.cancelable) e.preventDefault();
    }, { passive: false });
    pole.addEventListener('touchend', e => {
      if (x === undefined || !mozhno()) return;
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      x = undefined;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) listat(dx < 0 ? 1 : -1);
    });
  };

  /* ---------- «Вертикаль» на первом экране ---------- */
  const deka = $('.deka'), spisok = $('.spisok'), panel = $('.panel'), slot = $('.slayd');
  const ssylki = $$('a', spisok), schet = $('.pult b', panel), nazad = $('.nazad', panel), dalshe = $('.dalshe', panel);
  const obrazec = $('picture', slot).cloneNode(true), VSEGO = ssylki.length;
  let nomer = 1;

  /* Картинка слайда n: те же адреса, что у первого, только с другим номером */
  const kartinka = n => {
    const p = obrazec.cloneNode(true), img = $('img', p);
    [...$$('source', p), img].forEach(e => ['src', 'srcset'].forEach(a => {
      if (e.hasAttribute(a)) e.setAttribute(a, e.getAttribute(a).replace(/(slide|tel)-\d\d/g, '$1-' + dva(n)));
    }));
    img.alt = ssylki[n - 1].dataset.alt;
    img.removeAttribute('fetchpriority');
    return p;
  };
  const zapas = new Map();                                   // слайды, загруженные заранее
  const vzyat = n => {
    if (!zapas.has(n)) {
      const p = kartinka(n), slayd = { p };
      slayd.gotovo = $('img', p).decode().then(() => true, () => false).then(celaya => {
        if (!celaya && zapas.get(n) === slayd) zapas.delete(n);       // сбой сети: битую не храним, в следующий раз загрузим заново
        return celaya;
      });
      zapas.set(n, slayd);
    }
    return zapas.get(n);
  };
  const sosedi = () => [nomer + 1, nomer - 1].forEach(n => { if (n >= 1 && n <= VSEGO) vzyat(n); });

  const otmetit = n => {
    ssylki.forEach((a, i) => i === n - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    spisok.style.setProperty('--n', n - 1);
    spisok.classList.toggle('pervyy', n === 1);
    spisok.classList.toggle('posledniy', n === VSEGO);
    schet.textContent = n;
    kray(nazad, n === 1);
    kray(dalshe, n === VSEGO);
  };

  const pokazat = async n => {
    if (n < 1 || n > VSEGO || n === nomer) return;
    nomer = n;
    otmetit(n);
    let { p, gotovo } = vzyat(n);
    if (!await gotovo && n === nomer) { ({ p, gotovo } = vzyat(n)); await gotovo; }      // не загрузился — ещё одна попытка
    if (n !== nomer) return;                                 // пока грузился, выбрали другой
    zapas.delete(n);
    const starye = [...slot.children].filter(e => e !== p);
    slot.append(p);
    if (!spokoyno.matches) await p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }).finished.catch(() => {});
    starye.forEach(e => e.remove());
    sosedi();
  };

  spisok.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    pokazat(ssylki.indexOf(a) + 1);
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start' });   // на телефоне слайд выше списка
  });
  nazad.addEventListener('click', () => pokazat(nomer - 1));
  dalshe.addEventListener('click', () => pokazat(nomer + 1));
  svayp(slot, shag => pokazat(nomer + shag));
  deka.addEventListener('keydown', e => {
    const vSpiske = spisok.contains(document.activeElement);
    const n = { ArrowRight: nomer + 1, ArrowLeft: nomer - 1, ...(vSpiske && { ArrowDown: nomer + 1, ArrowUp: nomer - 1, Home: 1, End: VSEGO }) }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    pokazat(n);
    if (vSpiske && ssylki[n - 1]) ssylki[n - 1].focus({ preventScroll: true });
  });
  otmetit(1);

  /* По сети слайд едет до секунды. Поэтому, когда страница загрузилась, остальные подтягиваются по три сразу
     (по одному — 5 секунд на все, по три — 2), а тот, на чей заголовок навели, — без очереди */
  const ekonomiya = navigator.connection?.saveData;          // включена экономия трафика: заранее не грузим
  const zaranee = async () => {
    sosedi();
    if (ekonomiya) return;
    for (let n = 2; n <= VSEGO; n += 3) await Promise.all([n, n + 1, n + 2].filter(x => x <= VSEGO).map(x => vzyat(x).gotovo));
  };
  addEventListener('load', () => (window.requestIdleCallback || setTimeout)(zaranee));
  spisok.addEventListener('pointerover', e => {
    const n = ssylki.indexOf(e.target.closest('a')) + 1;
    if (n && n !== nomer) vzyat(n);
  });

  /* ---------- Окно просмотра ---------- */
  const DEKI = {
    vertikal: { papka: '02_vertikal_investor', imya: '«Вертикаль»', vid: '-1920.webp', slaydy: ssylki.map(a => a.dataset.alt) },
    polden: { papka: '01_polden_kp', imya: '«Полдень»', slaydy: ['Горячие обеды для вашего офиса', 'Почему компании кормят сотрудников', 'Что входит в обслуживание', 'Три формата под ваш бюджет', 'Пример меню на неделю', 'Как начать: четыре шага', 'Нам уже доверяют', 'Условия и скидки', 'Попробуйте бесплатно'] },
    kursovaya: { papka: '03_kursovaya_zashchita', imya: 'Защита курсовой', slaydy: ['Пищевые отходы в студенческой столовой: оценка объёмов и способы сокращения', 'Почему это важно', 'Цель и задачи исследования', 'Объект, предмет и гипотеза', 'Как проводилось исследование', 'Больше всего выбрасывают гарниры', 'Главная причина: слишком большие порции', 'Пилот: отходов стало меньше на 30%', 'Выводы', 'Спасибо за внимание'] },
    vulkany: { papka: '04_vulkany_doklad', imya: '«Вулканы»', slaydy: ['Вулканы: как дышит Земля', 'Что такое вулкан', 'Как устроен вулкан', 'Какие бывают вулканы', 'Знаменитые вулканы мира', 'Извержения, которые вошли в историю', 'Вулканы: опасность и польза', 'Вулканы есть и в России', 'Спасибо за внимание', 'Источники иллюстраций с авторами фотографий'] },
    kvadrat: { papka: '05_kvadrat_kompaniya', imya: '«Квадрат»', slaydy: ['Ремонт квартир под ключ за 60 дней', 'Ремонт, за который не стыдно', 'Всё под ключ: от замера до уборки', 'Три пакета: цена за м² в договоре', 'Пример сметы: евротрёшка 54 м², «Комфорт»', 'График работ: 60 дней от старта до ключей', 'Что мы гарантируем', 'Бесплатный выезд замерщика'] },
  };
  const okno = $('.ekran'), pole = $('.pole', okno), kadr = $('img', okno), imya = $('.imya', okno), kotoryy = $('.nomer', okno), oknoNazad = $('.nazad', okno), oknoDalshe = $('.dalshe', okno);
  let otkryta, k;

  const chetkaya = (d, n) => `${d.papka}/slide-${dva(n)}${d.vid || '.jpg'}`;
  const legkaya = (d, n) => `${d.papka}/slide-${dva(n)}-960.webp`;                       // 15–80 КБ
  const podgotovit = d => {
    if (d.gotova || ekonomiya) return;
    d.gotova = true;
    d.slaydy.forEach((_, i) => { new Image().src = legkaya(d, i + 1); });
  };
  const perelistnut = n => {
    if (n < 1 || n > otkryta.slaydy.length) return;
    k = n;
    imya.textContent = otkryta.imya;
    kotoryy.textContent = `${n} из ${otkryta.slaydy.length}`;
    kray(oknoNazad, n === 1);
    kray(oknoDalshe, n === otkryta.slaydy.length);
    pole.classList.remove('krupno');
    /* Сразу показываем лёгкую картинку, чёткая встаёт на её место, как только загрузится */
    const d = otkryta;
    let stoit = 0;                                           // 0 — ещё ничего, 1 — лёгкая, 2 — чёткая
    [legkaya(d, n), chetkaya(d, n)].forEach(async (src, i) => {
      const uroven = i + 1, novaya = new Image();
      novaya.src = src;
      const celaya = await novaya.decode().then(() => true, () => false);
      if (d !== otkryta || n !== k || stoit >= uroven) return;        // листнули дальше или чёткая успела раньше
      if (!celaya && (uroven === 1 || stoit)) return;                 // не загрузилась — остаётся другая
      stoit = uroven;
      kadr.src = src;
      kadr.alt = d.slaydy[n - 1];
    });
    if (n < d.slaydy.length) new Image().src = chetkaya(d, n + 1);
  };
  const otkryt = (deka, n = 1, vesEkran = false) => {
    otkryta = DEKI[deka];
    podgotovit(otkryta);
    kadr.removeAttribute('src');
    if (vesEkran && document.fullscreenEnabled) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    okno.showModal();
    perelistnut(n);
  };

  $('.ves', panel).addEventListener('click', () => otkryt('vertikal', nomer, true));
  slot.addEventListener('click', () => { if (!telefon.matches) otkryt('vertikal', nomer, true); });
  $$('.otkryt').forEach(a => {
    ['pointerover', 'focus'].forEach(s => a.addEventListener(s, () => podgotovit(DEKI[a.dataset.deka])));   // навели — уже грузим
    a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      otkryt(a.dataset.deka);
    });
  });
  oknoNazad.addEventListener('click', () => perelistnut(k - 1));
  oknoDalshe.addEventListener('click', () => perelistnut(k + 1));
  $('.zakryt', okno).addEventListener('click', () => okno.close());
  document.addEventListener('keydown', e => {
    if (!okno.open) return;
    const n = { ArrowRight: k + 1, ArrowDown: k + 1, PageDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, PageUp: k - 1, Home: 1, End: otkryta.slaydy.length }[e.key];
    if (n !== undefined) { e.preventDefault(); perelistnut(n); }
  });
  svayp(pole, shag => perelistnut(k + shag), () => !pole.classList.contains('krupno'));
  /* Щелчок по слайду: на компьютере — дальше, как в PowerPoint; на телефоне — крупнее, в то место, куда нажали */
  pole.addEventListener('click', e => {
    if (innerWidth > 1000) return perelistnut(k + 1);
    const r = kadr.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width, dy = (e.clientY - r.top) / r.height;
    if (!pole.classList.toggle('krupno')) return;
    pole.scrollTo({ left: kadr.offsetWidth * dx - innerWidth / 2, top: kadr.offsetHeight * dy - pole.clientHeight / 2, behavior: 'instant' });
  });
  okno.addEventListener('close', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (otkryta === DEKI.vertikal) pokazat(k);               // остаёмся на том слайде, до которого долистали
  });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && okno.open) okno.close(); });
})();
