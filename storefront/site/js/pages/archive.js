import {draftOffer,draftPrivacy,demoPrivacy,delivery,returns,sellerDetails,claims,passport,rights} from './storeTerms.js'

export const files = [
 ['Оферта · проект',draftOffer],
 ['Конфиденциальность',demoPrivacy],
 ['Данные магазина · проект',draftPrivacy],
 ['Доставка и оплата',delivery],
 ['Возврат и обмен',returns],
 ['Реквизиты продавца',sellerDetails],
 ['Обращения и претензии',claims],
 ['Паспорт изделия',passport],
 ['Права на материалы',rights]
]
const version='19.12.2026 · ред. 5'
const notice='Заказы на сайте пока не принимаются. Условия продаж приведены в проекте.'
const id=i=>String(i+1).padStart(2,'0')
const modal=document.createElement('dialog')
modal.id='law08'
modal.setAttribute('aria-labelledby','law-title')
const style=document.createElement('link')
style.rel='stylesheet'
style.href=new URL('./archive.css',import.meta.url)
document.head.append(style)
document.body.append(modal)
const related=[[3,4,6],[2,5],[1,6],[4,6],[6,5],[6,2],[4,5],[5,6],[6,1]]
function save(indices){
 const text=indices.map(i=>{
  const doc=document.createElement('article')
  doc.innerHTML=files[i][1]
  doc.querySelectorAll('a[href^="https:"]').forEach(a=>a.append(' ('+a.href+')'))
  doc.querySelectorAll('br,h2,h3,p').forEach(p=>p.after('\n'))
  return id(i)+' / '+files[i][0]+'\n\n'+doc.textContent.trim()
 }).join('\n\n────────────────────────\n\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFFMRAK8 / '+version+'\n'+notice+'\n\n'+text],{type:'text/plain;charset=utf-8'}))
 a.download='MRAK8-'+(indices.length===1?id(indices[0]):'archive')+'.txt'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function render(i){
 const file=files[i]
 modal.innerHTML=`<div class="case"><div class="casebar"><span>MRAK8 &nbsp; / &nbsp; STORAGE 08</span><button data-close aria-label="Закрыть документы">×</button></div>
 <section><div class="filecode">${file?'ДЕЛО № '+id(i):'АРХИВ &nbsp; / &nbsp; 09 ДЕЛ'}<b>АРХИВ</b></div>
 <h2 tabindex="-1" id="law-title">${file?file[0]:'Юридический отдел'}</h2>
 ${file?`<nav><button data-back>← Все документы</button><button data-save>Скачать .txt ↓</button></nav>
 <article><p>${version} · ${notice}</p>${file[1]}</article>
 <div class="related">${related[i].map(n=>`<button data-index="${n}">${id(n)} / ${files[n][0]} ↗</button>`).join('')}</div>`:
 `<div class="ledger">${files.map(([title],n)=>`<button data-index="${n}"><span>${id(n)}</span>${title}<span>↗</span></button>`).join('')}</div>
 <small>${version} · Связь с продавцом через корзину <button data-all>Скачать всё .txt ↓</button></small>`}</section></div>`
 modal.querySelectorAll('article a[href^="/"]').forEach(a=>{
  const b=document.createElement('button')
  b.dataset.index=a.getAttribute('href')==='/shipping/'?'4':'6'
  b.textContent=b.dataset.index==='4'?'«Возврат и обмен»':'«Обращения и претензии»'
  a.replaceWith(b)
 })
 modal.querySelector('[data-close]').onclick=()=>modal.close()
 modal.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>render(Number(b.dataset.index)))
 if(file){
  modal.querySelector('[data-back]').onclick=()=>{render();modal.querySelectorAll('[data-index]')[i].focus()}
  modal.querySelector('[data-save]').onclick=()=>save([i])
 }else modal.querySelector('[data-all]').onclick=()=>save(files.map((_,n)=>n))
 if(i===1){
  const btn=document.createElement('button')
  btn.textContent='Мои данные ↗'
  btn.onclick=()=>location.assign('/mrak8/privacy/')
  modal.querySelector('nav').append(btn)
 }
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 modal.querySelector('h2').focus({preventScroll:true})
}
modal.onclick=e=>{if(e.target===modal)modal.close()}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-law]')
 if(button)render(button.dataset.law===''?undefined:Number(button.dataset.law))
})
export function openArchive(i){render(i);return modal}
