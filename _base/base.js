// Общие компоненты демо-лендингов: форма-демо, переключатели, онлайн-запись, слайдер до/после.
document.addEventListener('DOMContentLoaded', () => {
  // Форма: без отправки, показываем подтверждение
  document.querySelectorAll('form.form').forEach(f => {
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      f.classList.add('sent');
      const ok = f.querySelector('.form-ok');
      if (ok) ok.focus?.();
    });
  });

  // Группы кнопок-переключателей: data-group, одна активная
  document.querySelectorAll('[data-chips]').forEach(group => {
    group.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      group.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      group.dispatchEvent(new CustomEvent('pick', { detail: b, bubbles: true }));
    });
  });

  // Слайдер до/после
  document.querySelectorAll('.ba').forEach(ba => {
    const r = ba.querySelector('input[type=range]');
    const set = () => ba.style.setProperty('--pos', r.value + '%');
    r.addEventListener('input', set); set();
  });

  // Онлайн-запись: [data-booking] с группами data-chips="service|day|time" и .booking-sum
  document.querySelectorAll('[data-booking]').forEach(bk => {
    const state = {};
    const sum = bk.querySelector('.booking-sum');
    const btn = bk.querySelector('.booking-go');
    const render = () => {
      const ready = state.service && state.day && state.time;
      sum.textContent = ready
        ? `${state.service}, ${state.day}, ${state.time}`
        : 'Выберите услугу, день и время';
      btn.disabled = !ready;
    };
    bk.addEventListener('pick', e => {
      const g = e.target.closest('[data-chips]').dataset.chips;
      state[g] = e.detail.dataset.label || e.detail.textContent.trim();
      render();
    });
    btn.addEventListener('click', () => {
      bk.classList.add('sent');
      sum.textContent = `Запись принята (демо): ${state.service}, ${state.day}, ${state.time}`;
      btn.disabled = true;
    });
    render();
  });
});
