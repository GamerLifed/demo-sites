/* Видео. Без скрипта ссылки открывают сами файлы, а на месте «Тёпло» стоит картинка. */
(() => {
  const $ = (s, o = document) => o.querySelector(s);
  const $$ = (s, o = document) => [...o.querySelectorAll(s)];
  /* Просили меньше движения или включена экономия трафика: само ничего не запускается */
  const tiho = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const okno = $('.ekran');

  /* ---------- «Тёпло»: черновик и готовый ролик ----------
     В файле 1280×1440 сверху готовый ролик, снизу черновик. Обе половины берём из одного кадра, поэтому они не разъезжаются. */
  const para = $('.para'), v = $('video', para), holst = $('canvas', para), c = holst.getContext('2d', { alpha: false });
  const liniya = $('.liniya', para), pauza = $('.pauza', para);
  const POKOY = .5, STOP = .645;                             // где линия стоит в движении и на картинке-заставке
  let dolya = 1, rukoy = false, stoit = false, vidno = false, zhdyom = false;

  const narisovat = () => {
    if (v.readyState < 2) return;
    const x = Math.round(1280 * dolya);
    if (x > 0) c.drawImage(v, 0, 721, x, 719, 0, 0, x, 720);
    if (x < 1280) c.drawImage(v, x, 0, 1280 - x, 719, x, 0, 1280 - x, 720);
    para.classList.add('zhivoy');
  };
  const postavit = d => {
    dolya = Math.min(1, Math.max(0, d));
    para.style.setProperty('--x', dolya * 100 + '%');
    const p = Math.round(dolya * 100);
    liniya.setAttribute('aria-valuenow', p);
    liniya.setAttribute('aria-valuetext', p === 100 ? 'весь кадр — черновик' : p === 0 ? 'весь кадр — готовый ролик' : `черновик занимает ${p}% кадра`);
    narisovat();
  };

  /* Рисуем, когда у ролика готов новый кадр. Если браузер об этом не сообщает, рисуем на каждом обновлении экрана */
  let poKadram = 'requestVideoFrameCallback' in v, zhiv = 0;
  const kadr = () => { zhdyom = false; zhiv = performance.now(); narisovat(); sleduyushchiy(); };
  const sleduyushchiy = () => {
    if (zhdyom || v.paused) return;
    zhdyom = true;
    poKadram ? v.requestVideoFrameCallback(kadr) : requestAnimationFrame(kadr);
  };
  v.addEventListener('play', sleduyushchiy);
  v.addEventListener('timeupdate', () => {
    if (poKadram && !v.paused && performance.now() - zhiv > 900) { poKadram = zhdyom = false; sleduyushchiy(); }
  });
  v.addEventListener('seeked', narisovat);

  const ostanovit = da => {
    stoit = da;
    para.classList.toggle('stoit', da);
    pauza.setAttribute('aria-label', da ? 'Включить ролик' : 'Остановить ролик');
    reshit();
  };
  /* Идёт, только пока его видно, не нажата пауза и не открыто окно со звуком */
  const reshit = () => {
    if (!vidno || stoit || okno.open || document.hidden) return v.pause();
    v.play().catch(e => { if (e.name === 'NotAllowedError') { ostanovit(true); if (!rukoy) postavit(STOP); } });
  };
  /* Сначала секунду идёт черновик, потом линия проезжает до середины и открывает готовую картинку */
  const vyezd = () => {
    const t0 = performance.now() + 800;
    const shag = t => {
      if (rukoy || stoit) return;
      const q = Math.min(1, Math.max(0, (t - t0) / 1600)), e = q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2;
      postavit(1 - (1 - POKOY) * e);
      if (q < 1) requestAnimationFrame(shag);
    };
    requestAnimationFrame(shag);
  };

  if (tiho) { ostanovit(true); postavit(STOP); }
  else { postavit(1); v.addEventListener('playing', vyezd, { once: true }); }
  new IntersectionObserver(([e]) => { vidno = e.isIntersecting; reshit(); }, { threshold: .2 }).observe(para);
  document.addEventListener('visibilitychange', () => reshit());
  pauza.addEventListener('click', () => ostanovit(!stoit));

  /* Линию двигают мышью, пальцем или стрелками. Пальцем по вертикали страница прокручивается как обычно */
  const vzyat = () => {
    rukoy = true;
    if (v.readyState < 2 && v.preload === 'none') { v.preload = 'auto'; v.currentTime = 2.6; }       // ролик ещё не загружен: берём кадр с заставки
  };
  const vesti = e => { const r = para.getBoundingClientRect(); vzyat(); postavit((e.clientX - r.left) / r.width); };
  let x0;
  para.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button')) return;
    x0 = e.clientX;
    if (e.pointerType === 'mouse') { para.setPointerCapture(e.pointerId); vesti(e); }
  });
  para.addEventListener('pointermove', e => {
    if (x0 === undefined) return;
    if (!para.hasPointerCapture(e.pointerId)) { if (Math.abs(e.clientX - x0) < 6) return; para.setPointerCapture(e.pointerId); }
    vesti(e);
  });
  para.addEventListener('pointerup', e => { if (x0 !== undefined) vesti(e); x0 = undefined; });
  para.addEventListener('pointercancel', () => { x0 = undefined; });
  liniya.addEventListener('keydown', e => {
    const shag = e.shiftKey ? .1 : .02;
    const d = { ArrowLeft: dolya - shag, ArrowDown: dolya - shag, ArrowRight: dolya + shag, ArrowUp: dolya + shag, PageDown: dolya - .1, PageUp: dolya + .1, Home: 0, End: 1 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    vzyat();
    postavit(d);
  });

  /* ---------- Окно со звуком ---------- */
  const rolik = $('video', okno), pole = $('.pole', okno);
  $$('[data-rolik]').forEach(a => a.addEventListener('click', e => {
    if (!okno.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;      // старый браузер просто откроет файл
    e.preventDefault();
    $('.imya', okno).textContent = a.dataset.rolik;
    $('.podpis', okno).textContent = a.dataset.podpis;
    okno.style.setProperty('--ar', 'vert' in a.dataset ? '9/16' : '16/9');
    rolik.src = a.href;
    okno.showModal();
    reshit();
    rolik.play().catch(() => {});                            // не разрешили — останется кнопка на самом видео
  }));
  $('.zakryt', okno).addEventListener('click', () => okno.close());
  pole.addEventListener('click', e => { if (e.target === pole) okno.close(); });
  okno.addEventListener('close', () => {
    rolik.pause();
    rolik.removeAttribute('src');
    rolik.load();
    reshit();
  });

  /* ---------- Навели на Reels — он идёт без звука, как в ленте ---------- */
  if (!tiho && matchMedia('(hover: hover)').matches) $$('.reels a').forEach(a => {
    let p;
    a.addEventListener('pointerenter', () => {
      if (!p) {
        p = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: a.href });
        p.setAttribute('aria-hidden', 'true');
        $('img', a).after(p);
        p.addEventListener('playing', () => p.classList.add('idet'));
      }
      p.play().catch(() => {});
    });
    a.addEventListener('pointerleave', () => { if (p) { p.pause(); p.classList.remove('idet'); } });      // мышь могла стоять здесь ещё до загрузки скрипта
  });
})();
