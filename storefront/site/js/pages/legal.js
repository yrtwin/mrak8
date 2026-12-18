import {draftOffer,draftPrivacy,demoPrivacy,sellerDetails} from './storeTerms.js';


const PAGES={
 legal:{title:'Документы',body:`<p class="legal-status">Витрина. Можно запросить сведения о моделях. Заказы, резерв и оплата закрыты.</p><div class="law-links"><button data-law>Юр. отдел</button><button data-law="0">Публичная оферта</button></div><ul><li><a href="/shipping/">Доставка и возврат</a></li><li><a href="/contact/">Контакты</a></li><li><a href="/privacy/">Обработка персональных данных</a></li></ul>${draftOffer}`},
 'test-terms':{title:'Оплата отключена',body:'<p>На публичной витрине нет платёжной формы. Не переводите деньги по запросу из корзины.</p><a href="/shop/">Каталог</a>'},
 privacy:{title:"Обработка персональных данных",body:`<p class="legal-status">Витрина · 19.12.2026</p>${demoPrivacy}<button class="btn btn--ghost" data-clear-local>Удалить корзину и замер</button><p data-clear-status role="status"></p>${draftPrivacy}`},
};
export function makeLegalPage(key) {
 return async function(view) {
  const page=PAGES[key];
  view.innerHTML=`<section class="simple page-top legal-page" data-theme="paper"><p class="mono">MRAK8 / Информация</p><h1>${page.title}</h1><div class="simple-body">${page.body}</div><a class="link" href="/shop/">В каталог</a></section>`;
  const btn=view.querySelector('[data-clear-local]');
  if(btn) btn.addEventListener('click',async()=>{const {clearCart}=await import('../state/cart.js');clearCart();const ok=window.M8Store?.clear();view.querySelector('[data-clear-status]').textContent=ok?'Подборка и замер удалены с этого устройства.':'Проверьте хранилище в настройках браузера.';});
  return {title:`${page.title} — MRAK8`,description:'Условия работы витрины MRAK8.'};
 };
}

