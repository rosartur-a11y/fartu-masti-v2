import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Copy, FileText, Gift, Headphones, History, LoaderCircle, Send, Trophy, Users, X, Star } from 'lucide-react';

const BOT_URL = 'https://t.me/Fartumastiibot';

function PageHeading({eyebrow,title}) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div></div>;
}

export function StatsPage({demo=false,apiUrl,initData}) {
  const [data,setData]=useState(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
  useEffect(()=>{if(demo){setLoading(false);return;}let active=true;(async()=>{try{const r=await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'stats',initData})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось загрузить статистику');if(active)setData(d);}catch(e){if(active)setError(e.message||'Ошибка загрузки статистики');}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[]);
  const stats=demo?{wins:12,losses:5,matches:17,winRate:71}:(data?.stats||{wins:0,losses:0,matches:0,winRate:0});
  const wins=Number(stats.wins||0),losses=Number(stats.losses||0),matches=wins+losses;
  const winRate=matches?Math.round(wins/matches*100):0;
  const history=(demo?[]:(data?.history||[])).filter(item=>item.result==='win'||item.result==='loss');
  const resultLabel=result=>result==='win'?'Победа':'Поражение';
  return <div className="page"><PageHeading eyebrow="ТВОИ РЕЗУЛЬТАТЫ" title="Статистика"/>
    <section className="stats-overview">
      <div className="win-ring" style={{'--win-percent':loading?'0%':`${winRate}%`}}>
        <span>{loading?'—':`${winRate}%`}</span><small>Победы</small>
      </div>
      <div className="stats-numbers">
        <div><b>{loading?'—':wins}</b><span>Побед</span></div>
        <div><b>{loading?'—':losses}</b><span>Поражений</span></div>
        <div><b>{loading?'—':matches}</b><span>Матчей</span></div>
      </div>
    </section>
    <section className="section-block"><div className="section-title"><div><span className="eyebrow">ПОСЛЕДНИЕ ПАРТИИ</span><h2>История матчей</h2></div><History size={18}/></div>
      {loading?<div className="table-empty"><LoaderCircle className="spinner"/><b>Загружаем результаты</b></div>:error?<div className="table-empty"><b>Не удалось загрузить статистику</b><p>{error}</p></div>:history.length===0?<div className="table-empty"><div className="empty-mark"><Trophy size={21}/></div><b>Матчей пока нет</b><p>Здесь появятся результаты завершённых игр.</p></div>:<div className="stats-history">{history.map((item,i)=><article className="history-card" key={item.table_id||i}><div className={`history-result ${item.result}`}>{resultLabel(item.result)}</div><b>{Number(item.stake_rub).toLocaleString('ru-RU')} ₽</b><span>{item.game_mode} · {item.deck_size} карт</span><small>{new Date(item.created_at).toLocaleDateString('ru-RU')} · {item.players_count} игроков</small></article>)}</div>}
    </section>
  </div>;
}

export function ProfilePage({user,balance,unlimitedBalance=false,onSaveNickname,saving,onTopUp,apiUrl,initData,demo=false}) {
  const [nickname,setNickname]=useState(user?.nickname||'');
  const [editing,setEditing]=useState(!user?.nickname);
  const [panel,setPanel]=useState('');
  const [copied,setCopied]=useState(false);
  const [levelData,setLevelData]=useState(null);
  const [levelLoading,setLevelLoading]=useState(!demo);
  const sheetTouch=useRef(null);
  useEffect(()=>setNickname(user?.nickname||''),[user?.nickname]);
  useEffect(()=>{
    if(demo){setLevelData({level:1,xp:0,shards:0,freeNameChanges:0,currentThreshold:0,nextThreshold:100,progress:0,unlocks:[]});setLevelLoading(false);return;}
    let active=true;
    (async()=>{try{
      const response=await fetch(apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'level',initData})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||'Не удалось загрузить уровень');
      if(active)setLevelData(data);
    }catch(error){console.error('Level data:',error);}finally{if(active)setLevelLoading(false);}})();
    return()=>{active=false;};
  },[demo,apiUrl,initData]);


  const copyInvite=async()=>{
    try{
      if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(BOT_URL);
      else {
        const field=document.createElement('textarea');field.value=BOT_URL;field.setAttribute('readonly','');
        field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();
        const copiedText=document.execCommand('copy');field.remove();if(!copiedText)throw new Error('copy failed');
      }
      setCopied(true);window.setTimeout(()=>setCopied(false),2200);
    }catch{setCopied(false);}
  };
  const shareInvite=()=>{
    const shareUrl=`https://t.me/share/url?url=${encodeURIComponent(BOT_URL)}&text=${encodeURIComponent('Заходи в FARTU MASTI — сыграем в Дурака!')}`;
    if(window.Telegram?.WebApp?.openTelegramLink)window.Telegram.WebApp.openTelegramLink(shareUrl);
    else window.location.href=shareUrl;
  };
  const closePanel=()=>setPanel('');

  return <div className="page"><PageHeading eyebrow="ТВОЙ АККАУНТ" title="Профиль"/>
    <section className="profile-identity"><div className="profile-avatar">{user?.photoUrl?<img src={user.photoUrl} alt=""/>:(user?.firstName||'FM').slice(0,1).toUpperCase()}</div><div><span className="eyebrow">{demo?'ГОСТЕВОЙ РЕЖИМ':'TELEGRAM'}</span><h2>{user?.nickname||user?.firstName||'Игрок'}</h2><p>{demo?'Демо-профиль · прогресс не сохраняется':'Профиль привязан к Telegram'}</p></div></section>

    <section className="level-card">
      <div className="level-card-top">
        <div className="level-emblem"><Star size={19}/><b>{levelLoading?'—':levelData?.level||1}</b></div>
        <div className="level-heading"><span className="eyebrow">ПРОГРЕСС ИГРОКА</span><h2>{levelLoading?'Загружаем уровень':'Уровень '+(levelData?.level||1)}</h2><p>{levelData?.level===30?'Максимальный уровень достигнут':Number(levelData?.xp||0).toLocaleString('ru-RU')+' XP'}</p></div>
      </div>
      <div className="level-progress-track"><div className="level-progress-fill" style={{width:Math.round((levelData?.progress||0)*100)+'%'}}/></div>
      <div className="level-progress-meta"><span>{levelData?.level===30?'Легенда FARTU MASTI':Number(levelData?.xp||0).toLocaleString('ru-RU')+' / '+Number(levelData?.nextThreshold||100).toLocaleString('ru-RU')+' XP'}</span><b>{levelData?.level===30?'MAX':Math.max(0,Number(levelData?.nextThreshold||100)-Number(levelData?.xp||0))+' XP до следующего'}</b></div>
      <div className="level-wallet"><span>Осколки: <b>{Number(levelData?.shards||0).toLocaleString('ru-RU')}</b></span><span>Бесплатные смены имени: <b>{Number(levelData?.freeNameChanges||0)}</b></span></div>
      <details className="level-rewards"><summary>Все награды · 30 уровней</summary><div className="level-reward-list">
        {[[2,'10 осколков'],[3,'50 ₽'],[4,'15 осколков'],[5,'Рамка «Новичок»'],[6,'20 осколков'],[7,'100 ₽'],[8,'25 осколков'],[9,'Бонусный кейс'],[10,'Бесплатная смена имени'],[11,'30 осколков'],[12,'150 ₽'],[13,'Рамка «Опытный»'],[14,'35 осколков'],[15,'Рубашка карт «Royal»'],[16,'40 осколков'],[17,'200 ₽'],[18,'Бонусный кейс'],[19,'50 осколков'],[20,'Эксклюзивный скин карт'],[21,'250 ₽'],[22,'60 осколков'],[23,'Рамка «Мастер»'],[24,'300 ₽'],[25,'Эксклюзивный скин стола'],[26,'75 осколков'],[27,'Бонусный кейс'],[28,'400 ₽'],[29,'Легендарная рамка'],[30,'Титул «Легенда» + легендарный скин']].map(([lvl,reward])=><div className={'level-reward-row '+(Number(levelData?.level||1)>=lvl?'earned':'')} key={lvl}><b>{lvl}</b><span>{reward}</span><small>{Number(levelData?.level||1)>=lvl?'Получено':'Закрыто'}</small></div>)}
      </div></details>
    </section>
    <section className="profile-balance"><div><span className="eyebrow">{demo?'ДЕМО-БАЛАНС':'БАЛАНС'}</span><strong>{unlimitedBalance?'∞ ₽':balance==null?'—':`${Number(balance).toLocaleString('ru-RU')} ₽`}</strong></div><div><button className="primary-button" disabled={demo} onClick={()=>onTopUp()}>Пополнить</button><button className="secondary-button" disabled={demo} onClick={()=>onTopUp('withdraw')}>Вывести</button></div></section>{demo&&<div className="demo-banner">Ты смотришь демоверсию. Финансовые операции и игровые действия доступны после входа через Telegram.</div>}
    <section className="profile-panel"><span className="eyebrow">ИГРОВОЕ ИМЯ</span>{demo?<div className="nickname-line"><b>Гость</b><span className="muted-note">Доступно после входа</span></div>:editing?<><form onSubmit={async e=>{e.preventDefault();if(await onSaveNickname(nickname)){setEditing(false);if(user?.nickname&&Number(levelData?.freeNameChanges||0)>0)setLevelData(current=>current?{...current,freeNameChanges:Math.max(0,Number(current.freeNameChanges||0)-1)}:current);}}}><input value={nickname} onChange={e=>setNickname(e.target.value.replace(/[^a-zA-Z0-9]/g,'').slice(0,8))} minLength={4} maxLength={8} placeholder="4–8 латинских символов" required/><button className="primary-button" disabled={saving}>{saving?'Сохраняю…':user?.nickname?(Number(levelData?.freeNameChanges||0)>0?'Сменить бесплатно':'Сменить за 50 ₽'):'Сохранить'}</button></form><p className="nickname-price-note">{user?.nickname?(Number(levelData?.freeNameChanges||0)>0?'У тебя есть бесплатная смена имени за 10-й уровень.':'Изменение игрового имени стоит 50 ₽.'):'Первое игровое имя можно задать бесплатно.'}</p>{user?.nickname&&<button className="text-button nickname-cancel" type="button" onClick={()=>{setNickname(user?.nickname||'');setEditing(false);}}>Отмена</button>}</>:<div className="nickname-line"><b>{user?.nickname}</b><button className="text-button" onClick={()=>setEditing(true)}>Изменить · 50 ₽</button></div>}</section>
    <section className="profile-panel"><span className="eyebrow">ПРОМОКОД</span><form onSubmit={e=>{e.preventDefault();}}><input placeholder="Введи промокод" disabled={demo}/><button className="secondary-button" type="submit" disabled={demo}>Активировать</button></form></section>
    <section className="profile-panel inventory-panel"><div className="section-title"><div><span className="eyebrow">ТВОИ ПРЕДМЕТЫ</span><h2>Инвентарь</h2></div><span className="inventory-count">0 предметов</span></div><div className="inventory-empty"><Gift size={20}/><b>Пока пусто</b><p>Предметы появятся здесь после включения кейсов.</p></div></section>
    <div className="profile-links">
      <button onClick={()=>setPanel('invite')}><Users/> Приглашать друзей <ChevronRight/></button>
      <button onClick={()=>setPanel('rules')}><FileText/> Правила игры <ChevronRight/></button>
      <button onClick={()=>setPanel('support')}><Headphones/> Поддержка <ChevronRight/></button>
      <button onClick={()=>setPanel('docs')}><FileText/> Документы и информация <ChevronRight/></button>
    </div>
    {panel&&<div className="sheet-backdrop" onClick={closePanel}>
      <section className="info-sheet profile-sheet" onClick={e=>e.stopPropagation()} onTouchStart={e=>{sheetTouch.current=e.touches[0].clientY;}} onTouchEnd={e=>{if(sheetTouch.current!==null&&e.changedTouches[0].clientY-sheetTouch.current>60)closePanel();sheetTouch.current=null;}}>
        <div className="sheet-handle"/><button className="sheet-close" onClick={closePanel} aria-label="Закрыть"><X/></button>
        {panel==='invite'&&<><h2>Пригласить друзей</h2><p className="sheet-description">Поделись ссылкой на FARTU MASTI — друзьям будет проще присоединиться.</p><div className="invite-actions"><button className="invite-option" onClick={copyInvite}><Copy/><span><b>{copied?'Ссылка скопирована':'Скопировать ссылку'}</b><small>{BOT_URL}</small></span><ChevronRight/></button><button className="invite-option" onClick={shareInvite}><Send/><span><b>Поделиться в Telegram</b><small>Выбрать друзей и отправить приглашение</small></span><ChevronRight/></button></div></>}
        {panel==='rules'&&<><h2>Правила игры</h2><div className="rules-content">
          <section className="rules-section"><h3>Цель игры</h3><p>Избавиться от всех карт раньше остальных. Игрок, у которого в конце партии остаются карты, проигрывает и становится «дураком».</p></section>
          <section className="rules-section"><h3>Колода и количество игроков</h3><p>Каждому игроку раздаётся по 6 карт. В игре доступны три колоды:</p><ul><li><b>24 карты</b> — от 2 до 3 игроков.</li><li><b>36 карт</b> — от 2 до 5 игроков.</li><li><b>52 карты</b> — от 2 до 6 игроков.</li></ul><p>Старшинство карт идёт от младшей к старшей. Масти равны между собой, кроме козырной.</p></section>
          <section className="rules-section"><h3>Козырь и первый ход</h3><p>После раздачи открывается козырная карта. Её масть бьёт любую некозырную карту. Козырь можно побить только более старшим козырем. Обычно первым атакует игрок с самым младшим козырем.</p></section>
          <section className="rules-section"><h3>Подкидной дурак</h3><ol><li>Атакующий кладёт карту на стол.</li><li>Защищающийся бьёт её старшей картой той же масти или козырем.</li><li>Остальные игроки могут подкидывать карты того же достоинства, что уже есть на столе.</li><li>Нельзя подкинуть больше 6 карт за один заход и больше, чем было карт у защищающегося в начале атаки.</li><li>Если всё побито — карты уходят в отбой. Если игрок не может или не хочет отбиваться — забирает карты себе.</li></ol></section>
          <section className="rules-section"><h3>Переводной дурак</h3><p>Правила те же, но защищающийся может перевести атаку: положить карту того же достоинства, пока ещё не побил ни одной карты. Следующий игрок становится защищающимся. Перевод возможен, только если у него достаточно карт для продолжения отбоя.</p></section>
          <section className="rules-section"><h3>Добор и завершение</h3><p>После завершения захода игроки добирают карты из колоды до 6. Когда колода закончилась, игроки, избавившиеся от карт, выходят из партии. Последний игрок с картами проигрывает.</p></section>
          <section className="rules-section"><h3>Ставки в FARTU MASTI</h3><p>При создании стола указывается ставка за участие. Минимальная ставка — <b>50 ₽</b>. Перед входом за стол проверяется, хватает ли у игрока баланса на указанную сумму.</p><p className="rules-note">Сейчас ставки работают в тестовом режиме: сумма показывается в игровых рублях, но не списывается с баланса и не выплачивается победителю. Пополнение и вывод пока недоступны.</p></section>
        </div></>}
        {(panel==='support'||panel==='docs')&&<h2>{panel==='support'?'Поддержка':'Документы и информация'}</h2>}
      </section>
    </div>}
  </div>;
}
