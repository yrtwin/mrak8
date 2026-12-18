import { STATIC_URL } from '../config.js';

export function mountFooter(root) {
  const year = new Date().getFullYear();
  root.innerHTML = `
    <footer class="site-footer" data-theme="dark">
      <div class="footer-grid">
        <p class="footer-statement">MRAK8<br />НЕ ДИЗАЙНЕР.</p>

        <nav class="footer-col" aria-label="Разделы">
          <span class="mono">Разделы</span>
          <a href="/shop/">Каталог</a>
          <a href="/journal/">Журнал</a>
          <a href="/about/">Бренд</a>
        </nav>

        <nav class="footer-col" aria-label="Покупателю">
          <span class="mono">Покупателю</span>
          <a href="/account/">Мой заказ</a>
          <a href="/shipping/">Доставка и возврат</a>
          <a href="/contact/">Контакты</a>
          <button data-law>Юр. отдел</button><a href="/legal/">Документы</a>
          <a href="/privacy/">Данные и хранение</a>
          <a href="https://t.me/Mrak8_order" target="_blank" rel="noopener">@Mrak8_order ↗</a>
        </nav>
      </div>

      <img class="footer-word" src="${STATIC_URL}assets/mrak8-logo-white-1600.webp" width="1600" height="804"
        alt="" loading="lazy" decoding="async" />

      <div class="footer-base mono">
        <span>© ${year} MRAK8. All subjects are monitored.</span>
        <span>Витрина · Заказы и оплата пока закрыты</span>
      </div>
    </footer>
  `;
}
