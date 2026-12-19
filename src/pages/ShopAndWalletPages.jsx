import { useState } from 'react';
import { ArrowLeft, Coins, Gift, Wallet, X } from 'lucide-react';

function PageHeading({eyebrow,title}) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div></div>;
}

export function ShopPage({bankCaseImage,tableCaseImage}) {
  const [selectedCase,setSelectedCase]=useState(null);
  const [isOpened,setIsOpened]=useState(false);
  const items=[
    {title:'Бесплатный кейс',price:'Бесплатно',desc:'Каждые 24 часа',kind:'gift'},
    {title:'Банковские карты',price:'399 ₽',desc:'Коллекция оформления карт',kind:'cards',image:bankCaseImage},
    {title:'Оформление стола',price:'270 ₽',desc:'Новые игровые поверхности',kind:'table',image:tableCaseImage}
  ];
  const openCase=item=>{setSelectedCase(item);setIsOpened(false);};
  const closeCase=()=>{setSelectedCase(null);setIsOpened(false);};
  return <div className="page">
    <PageHeading eyebrow="КОЛЛЕКЦИЯ FARTU MASTI" title="Магазин"/>
    <div className="store-grid store-list">{items.map(item=><article className={`store-card store-list-card ${item.kind}-case-card`} key={item.kind}>
      <div className={`store-art ${item.kind}`}>{item.image?<img src={item.image} alt={item.title}/>:<div className="free-case-art"><Gift size={34}/><span>FARTU MASTI</span></div>}</div>
      <div className="store-copy"><h3>{item.title}</h3><p>{item.desc}</p><div className="store-foot"><b>{item.price}</b><button type="button" className="case-open-trigger" onClick={()=>openCase(item)}>Открыть</button></div></div>
    </article>)}</div>
    <p className="muted-note">Анимация открытия уже доступна. Выдача призов пока не подключена.</p>
    {selectedCase&&<div className="case-dialog-backdrop" onClick={closeCase}>
      <section className="case-dialog" role="dialog" aria-modal="true" aria-label={selectedCase.title} onClick={event=>event.stopPropagation()}>
        <button type="button" className="case-dialog-close" onClick={closeCase} aria-label="Закрыть"><X size={20}/></button>
        <span className="eyebrow">FARTU MASTI · ОТКРЫТИЕ КЕЙСА</span>
        <h2>{selectedCase.title}</h2>
        <div className="case-scene">
          <div className={`case-card-inner ${isOpened?'is-flipped':''}`}>
            <div className="case-card-face case-card-back">
              {selectedCase.image?<img src={selectedCase.image} alt=""/>:<div className="case-card-mark"><Gift size={42}/><b>FARTU<br/>MASTI</b></div>}
              <span>FARTU MASTI</span>
            </div>
            <div className="case-card-face case-card-front">
              <div className="case-opened-mark"><span>FARTU MASTI</span><b>КЕЙС ОТКРЫТ</b><small>Содержимое появится здесь</small></div>
            </div>
          </div>
        </div>
        {isOpened?<><p className="case-dialog-note">Анимация завершена. Призы пока не подключены.</p><button type="button" className="case-open-action" onClick={closeCase}>Готово</button></>:<><p className="case-dialog-note">Нажми, чтобы запустить вращение кейса.</p><button type="button" className="case-open-action" onClick={()=>setIsOpened(true)}>Открыть кейс</button></>}
      </section>
    </div>}
  </div>;
}


export function WalletPage({type,balance,unlimitedBalance=false,onBack}) {
  const isWithdraw=type==='withdraw';
  return <div className="page payment-page">
    <button className="text-button payment-back" onClick={onBack}><ArrowLeft size={17}/> Назад</button>
    <div className="payment-hero">
      <span className="eyebrow">FARTU MASTI · КОШЕЛЁК</span>
      <h1>{isWithdraw?'Вывод средств':'Пополнение баланса'}</h1>
      <p>{isWithdraw?'Здесь будет оформление заявки на вывод.':'Выбери удобный способ пополнения баланса.'}</p>
      <div className="payment-balance"><span>ТЕКУЩИЙ БАЛАНС</span><strong>{unlimitedBalance?'∞ ₽':balance==null?'—':`${Number(balance).toLocaleString('ru-RU')} ₽`}</strong></div>
    </div>
    <section className="payment-methods">
      <span className="eyebrow">{isWithdraw?'СПОСОБ ВЫВОДА':'СПОСОБ ПОПОЛНЕНИЯ'}</span>
      <div className="payment-method-card"><span className="payment-method-icon"><Wallet size={21}/></span><div><b>СБП</b><small>{isWithdraw?'На банковскую карту':'Быстрый перевод'}</small></div><span className="payment-soon">СКОРО</span></div>
      <div className="payment-method-card"><span className="payment-method-icon"><Coins size={21}/></span><div><b>USDT</b><small>Криптовалютный перевод</small></div><span className="payment-soon">СКОРО</span></div>
    </section>
    <div className="payment-notice"><b>Операции пока недоступны</b><p>{isWithdraw?'Вывод средств появится здесь после запуска платёжной системы.':'Пополнение появится здесь после запуска платёжной системы.'}</p></div>
  </div>;
}


