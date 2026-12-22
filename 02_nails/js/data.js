// Всё, что хозяйка меняет сама: цены, минуты, часы работы. Цены пишем числом, время — в минутах.
window.DANNYE = {
  uslugi: {
    bez:  { imya: 'Без покрытия',    korotko: 'маникюр без покрытия', cena: 1200, min: 45,  ukreplenie: 'только с покрытием', dizayn: 'только с покрытием', cvet: false },
    gel:  { imya: 'С гель-лаком',    korotko: 'гель-лак',             cena: 2200, min: 90,  ukreplenie: true,                 dizayn: true,                 cvet: true, primechanie: 'снятие старого покрытия входит' },
    nar:  { imya: 'Наращивание',     korotko: 'наращивание',          cena: 3500, min: 150, ukreplenie: 'уже входит',         dizayn: true,                 cvet: true },
    ped:  { imya: 'Педикюр с лаком', korotko: 'педикюр с лаком',      cena: 2600, min: 90,  ukreplenie: 'на ногах не нужно',  dizayn: 'обсудим при записи', cvet: true },
  },
  ukreplenie: { cena: 500, min: 20 },
  dizayn: { zaNogot: 100, min: 20 }, // нажали на ноготь — такой же будет на второй руке, поэтому считаем по два

  // Работы в галерее. Подпись — то, что видно на ногтях. lak: какой цвет страницы включить, vse: дизайн на всех ногтях
  raboty: {
    tochka:  { imya: 'Точка',         vse: true },
    nyud:    { imya: 'Нюд' },
    shalfey: { imya: 'Шалфей',        lak: 'shalfey' },
    chernyy: { imya: 'Чёрный глянец' },
    french:  { imya: 'Френч',         vse: true },
    vishnya: { imya: 'Вишня',         lak: 'vishnya' },
  },

  // Оттенки. Сами цвета — в css/style.css: под каждый оттенок сделан свой слой ногтей на фото
  laki: { vishnya: 'Вишня', roza: 'Роза', moloko: 'Молоко', shalfey: 'Шалфей', djinsa: 'Джинса', chernosliv: 'Чернослив' },

  grafik: {
    s: 10 * 60, do: 21 * 60,             // с 10:00 до 21:00
    shag: 30,                            // окна каждые полчаса
    uborka: 10,                          // минут между клиентками
    zapas: 120,                          // сегодня записываем не раньше чем через два часа
    dney: 14,                            // на сколько дней вперёд
    vyhodnye: ['12-31', '01-01', '01-02'],
  },
  adres: 'Москва, ул. Примерная, 12',
  doroga: '5 минут от метро Саларьево. Вход со двора, домофон 12.',
};
