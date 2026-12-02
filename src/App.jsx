import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowDown, ArrowLeft, ArrowRight, BarChart3, ChevronRight, CircleHelp, Coins, Gift, Gamepad2, History, LockKeyhole, Plus, Settings, ShieldCheck, ShoppingBag, Spade, Trophy, Users, X, LogIn, LoaderCircle, Wallet, UserRound, Headphones, Mic, MicOff, MessageCircle, LogOut, Check } from 'lucide-react';

const API_URL = 'https://irhaiqclqemogghhylrf.supabase.co/functions/v1/telegram-api';
let telegramInitData = '';
let fmCardAudioContext=null;
let fmCardNoiseBuffer=null;
function unlockCardAudio(){
  if(typeof window==='undefined')return;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextClass)return;
  try{
    if(!fmCardAudioContext)fmCardAudioContext=new AudioContextClass();
    if(fmCardAudioContext.state==='suspended')fmCardAudioContext.resume().catch(()=>{});
  }catch(error){console.warn('Card audio unavailable:',error);}
}
function playCardSound(kind='deal'){
  const context=fmCardAudioContext;
  if(!context||context.state!=='running')return;
  try{
    const now=context.currentTime;
    if(!fmCardNoiseBuffer){
      const length=Math.floor(context.sampleRate*.065);
      fmCardNoiseBuffer=context.createBuffer(1,length,context.sampleRate);
      const samples=fmCardNoiseBuffer.getChannelData(0);
      for(let i=0;i<length;i++)samples[i]=(Math.random()*2-1)*(1-i/length);
    }
    const source=context.createBufferSource();
    const filter=context.createBiquadFilter();
    const gain=context.createGain();
    source.buffer=fmCardNoiseBuffer;
    filter.type='bandpass';
    filter.frequency.setValueAtTime(kind==='deal'?1450:1900,now);
    filter.Q.setValueAtTime(.8,now);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(kind==='deal'?.026:.034,now+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.065);
    source.connect(filter);filter.connect(gain);gain.connect(context.destination);
    source.start(now);source.stop(now+.07);
  }catch(error){console.warn('Card sound:',error);}
}

const navItems = [
  { id: 'games', label: 'Игра', icon: Gamepad2 },
  { id: 'cases', label: 'Магазин', icon: ShoppingBag },
  { id: 'earnings', label: 'Статистика', icon: BarChart3 },
  { id: 'profile', label: 'Профиль', icon: UserRound },
];

const BANK_CASE_IMAGE = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3MWF034nYTxReShE3JhD0z1Ku0A/d7de464f-98ee-4d61-b9ad-c4eb7f2b3bc6.jpg';
const TABLE_CASE_IMAGE = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3MWF034nYTxReShE3JhD0z1Ku0A/e84ec635-0db3-43a4-9a36-e4f85e8a4b4b.jpg';
const CRITICAL_IMAGE_URLS = ['/assets/fartu-masti-emblem-header-embedded.svg?v=20261129l','/assets/fm-home-banner.webp?v=20261129c','/assets/fartu-masti-emblem-upload.png?v=20261129f',BANK_CASE_IMAGE,TABLE_CASE_IMAGE];
function preloadCriticalImages(extraUrls=[]) {
  const urls=[...new Set([...CRITICAL_IMAGE_URLS,...extraUrls.filter(Boolean)])];
  return Promise.all(urls.map(src => new Promise(resolve => {
    const image = new Image(); image.fetchPriority='high';
    image.onload=()=>resolve(true); image.onerror=()=>resolve(false); image.src=src;
    if(image.complete) resolve(image.naturalWidth>0);
  })));
}

function Brand() {
  return <div className="brand" aria-label="FARTU MASTI"><img src="/assets/fartu-masti-emblem-header-embedded.svg?v=20261129l" alt="FARTU MASTI"/></div>;
}

function Header({ user, balance, unlimitedBalance=false, online, section, onProfile, onTopUp, onNavigate, demo=false }) {
  const [balanceOpen, setBalanceOpen] = useState(false);
  useEffect(()=>setBalanceOpen(false),[section]);
  return <header className="topbar">
    <div className="header-main-row">
      <div className="brand-area"><Brand/><span className="online-count"><i/> {online == null ? "— онлайн" : `${online} онлайн`}</span></div>
      <div className="top-actions">
        <button className={`balance-pill ${balanceOpen ? 'is-open' : ''}`} onClick={()=>setBalanceOpen(v=>!v)} aria-expanded={balanceOpen}>
          <span className="balance-value"><small>{demo?'DEMO · БАЛАНС':'Баланс'}</small><b>{unlimitedBalance ? '∞ ₽' : balance == null ? '—' : `${Number(balance).toLocaleString('ru-RU')} ₽`}</b></span><ArrowDown size={14}/>
        </button>
        <button className="avatar-button" onClick={onProfile} aria-label="Открыть профиль">
          {user?.photoUrl ? <img src={user.photoUrl} alt=""/> : <span>{(user?.nickname || user?.firstName || 'FM').slice(0,1).toUpperCase()}</span>}
        </button>
      </div>
    </div>
    {demo&&<div className="header-auth-actions">
      <a className="header-login" href="https://t.me/Fartumastiibot"><LogIn size={15}/> Войти</a>
      <a className="header-register" href="https://t.me/Fartumastiibot"><UserRound size={15}/> Регистрация</a>
    </div>}
    {balanceOpen && <div className="balance-menu">
      <div className="currency-line"><span>{demo?'Демо-рубли':'Рубли'}</span><b>{unlimitedBalance ? '∞ ₽' : balance == null ? '—' : `${Number(balance).toLocaleString('ru-RU')} ₽`}</b></div>
      {demo ? <p className="demo-lock-note">Демо-баланс нельзя пополнить или вывести. Войди через Telegram, чтобы использовать свой аккаунт.</p> : <><div className="currency-line"><span>Доллары</span><b>— $</b></div><button className="menu-primary" onClick={()=>{setBalanceOpen(false);onTopUp();}}>Пополнить</button><button className="payment-option" onClick={()=>{setBalanceOpen(false);onTopUp('deposit')}}><Wallet size={16}/> СБП</button><button className="payment-option" onClick={()=>{setBalanceOpen(false);onTopUp('deposit')}}><Coins size={16}/> USDT</button></>}
    </div>}
  </header>;
}

function PageHeading({eyebrow, title}) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div></div>;
}

function GamesPage({onCreate,onFind,onJoin,onJoinPrivate,onOpenCases,tables,loading,demo=false,notify}) {
  const [mode,setMode]=useState('Подкидной');
  const [deck,setDeck]=useState(36);
  const [showAll,setShowAll]=useState(false);
  const visibleTables=showAll?tables:tables.slice(0,3);
  return <div className="page games-page home-v2">
    <section className="home-hero">
      <div className="home-hero-shade"/>
      <div className="home-hero-copy">
        <span className="home-kicker"><i/> FARTU MASTI · ОНЛАЙН</span>
        <h1>ТВОЙ ХОД.<br/><em>ТВОЯ МАСТЬ.</em></h1>
        <p>Найди соперника и сыграй партию в Дурака</p>
        <div className="home-hero-meta"><span><Users size={14}/> {tables.length} столов в лобби</span><span className="home-meta-dot"/></div>
      </div>
      <img className="home-hero-image" src="/assets/fm-home-banner.webp?v=20261129c" alt="Бесплатный кейс — открывай каждые 24 часа"/><button type="button" className="home-hero-cta" onClick={onOpenCases}>Перейти</button>
      <div className="home-hero-label">PLAY<br/>SMART</div>
      <div className="home-hero-dots" aria-label="Слайд 1 из 1"><i className="active"/><i/><i/></div>
    </section>

    <section className="home-quick-card home-quick-card-wide" aria-label="Быстрый старт">
      <button type="button" className="home-quick-start" onClick={()=>onFind(mode,deck)} disabled={demo}>
        <span className="home-quick-icon"><Gamepad2 size={22}/></span>
        <span className="home-quick-copy"><b>Быстрый старт</b></span>
        <ArrowRight size={21}/>
      </button>
    </section>

    <div className="home-secondary-actions">
      <button type="button" className="home-create-link" onClick={()=>onCreate(mode,deck)} disabled={demo}><Plus size={15}/> Создать стол</button>
      <button type="button" className="home-private-link" onClick={onJoinPrivate}>Войти по коду <ArrowRight size={14}/></button>
    </div>

    <section className="home-lobby-section">
      <div className="home-section-head"><div><span className="home-overline">ИГРАЙ С ДРУГИМИ</span><h2>Открытые столы</h2></div><button className="home-see-all" onClick={()=>setShowAll(v=>!v)}>{showAll?'Свернуть':'Все'} <ArrowRight size={15}/></button></div>
      {loading?<div className="table-empty"><LoaderCircle className="spinner"/><b>Загружаем столы</b></div>:visibleTables.length===0?<div className="table-empty"><div className="empty-mark"><Spade size={22}/></div><b>Пока нет открытых столов</b><p>Создай свой стол или попробуй быстрый поиск соперника.</p></div>:<div className="tables-carousel">{visibleTables.map(table=><article className="lobby-table-card" key={table.id}><div className="lobby-card-top"><span>СТОЛ #{String(table.id).slice(0,6).toUpperCase()}</span><span className="table-open-dot">ОТКРЫТ</span></div><div className="lobby-stake">{Number(table.stakeRub).toLocaleString('ru-RU')} ₽</div><div className="lobby-details"><span><Users size={13}/> {table.players}/{table.maxPlayers}</span><span>{table.deck} карт</span><span>{table.mode}</span></div><button className="secondary-button" disabled={demo||table.players>=table.maxPlayers} onClick={()=>onJoin(table)}>{demo?'Только просмотр':'Войти за стол'}</button></article>)}</div>}
    </section>
  </div>;
}
function RoomPage({table,user,onBack,onLeave,onStart}) {
  if(!table) return null;
  const isHost=String(table.hostTelegramId)===String(user?.telegramId);
  return <div className="page room-page">
    <button className="text-button room-back" onClick={onBack}><ArrowRight size={14} style={{transform:'rotate(180deg)'}}/> К списку столов</button>
    <PageHeading eyebrow="КОМНАТА ОЖИДАНИЯ" title={`Стол #${String(table.id).slice(0,6).toUpperCase()}`} icon={Spade}/>
    <section className="room-summary">
      <div><span className="eyebrow">СТАВКА</span><strong>{Number(table.stakeRub).toLocaleString('ru-RU')} ₽</strong></div>
      <div><span className="eyebrow">РЕЖИМ</span><b>{table.mode}</b></div>
      <div><span className="eyebrow">КОЛОДА</span><b>{table.deck} карт</b></div>
      <div><span className="eyebrow">ИГРОКИ</span><b>{table.players?.length||0}/{table.maxPlayers}</b></div>
    </section>
    {table.isPrivate&&table.inviteCode&&<section className="private-code-card"><div><span className="eyebrow">КОД ПРИВАТНОГО СТОЛА</span><strong>{table.inviteCode}</strong></div></section>}
    <section className="section-block">
      <div className="section-title"><div><span className="eyebrow">УЧАСТНИКИ</span><h2>За столом</h2></div><span className="room-live"><i/> Обновляется</span></div>
      <div className="room-players">{(table.players||[]).map(player=><div className="room-player" key={player.telegramId}><div className="room-player-avatar">{player.photoUrl?<img src={player.photoUrl} alt=""/>:player.nickname.slice(0,1).toUpperCase()}</div><div><b>{player.nickname}</b><small>{String(table.hostTelegramId)===String(player.telegramId)?'Создатель стола':`Место ${player.seat}`}</small></div>{String(table.hostTelegramId)===String(player.telegramId)&&<span className="host-label">ХОСТ</span>}</div>)}
        {Array.from({length:Math.max(0,table.maxPlayers-(table.players?.length||0))},(_,i)=><div className="room-player room-empty" key={`empty-${i}`}><div className="room-player-avatar"><Users size={16}/></div><div><b>Ожидание игрока</b><small>Свободное место</small></div></div>)}
      </div>
    </section>
    <div className="room-waiting"><LoaderCircle size={17} className="spinner"/><div>{(table.players?.length||0)>=table.maxPlayers?<b>Все места заняты</b>:<b>Ожидаем игроков</b>}<p>Комната обновляется автоматически. После запуска партии карты будут розданы автоматически.</p></div></div>
    {isHost&&(table.players?.length||0)>=2&&<button className="primary-button full room-start-button" onClick={onStart}>Начать партию</button>}
    <button className="secondary-button room-leave-button" onClick={onLeave}>{isHost?'Отменить стол':'Покинуть стол'}</button>
  </div>;
}


function GameCard({card,selected=false,onClick,compact=false,onSwipe,onHoldStart,onHoldEnd,disabled=false}) {
  const pointerStart=useRef(null);
  const swiped=useRef(false);
  if(!card)return null;
  const suit={hearts:'♥',diamonds:'♦',clubs:'♣',spades:'♠'}[card.suit]||'♠';
  const red=card.suit==='hearts'||card.suit==='diamonds';
  return <button type="button" disabled={disabled} data-card-id={card.id} className={`game-card ${red?'red':''} ${selected?'selected':''} ${compact?'compact':''}`}
    onPointerDown={e=>{if(compact||disabled)return;unlockCardAudio();pointerStart.current={x:e.clientX,y:e.clientY};swiped.current=false;onHoldStart?.(card.id);e.currentTarget.setPointerCapture?.(e.pointerId);}}
    onPointerMove={e=>{if(!pointerStart.current)return;const dx=e.clientX-pointerStart.current.x;const dy=e.clientY-pointerStart.current.y;e.currentTarget.style.setProperty('--drag-x',`${dx}px`);e.currentTarget.style.setProperty('--drag-y',`${dy}px`);}}
    onPointerUp={e=>{if(!pointerStart.current)return;const dx=e.clientX-pointerStart.current.x;const dy=e.clientY-pointerStart.current.y;const distance=Math.hypot(dx,dy);e.currentTarget.style.removeProperty('--drag-x');e.currentTarget.style.removeProperty('--drag-y');if(distance>24&&onSwipe){swiped.current=true;onSwipe(card,{x:dx,y:dy});}pointerStart.current=null;onHoldEnd?.(card.id);}}
    onPointerCancel={e=>{pointerStart.current=null;e.currentTarget.style.removeProperty('--drag-x');e.currentTarget.style.removeProperty('--drag-y');onHoldEnd?.(card.id);}}
    onClick={()=>{if(swiped.current){swiped.current=false;return;}onClick?.();}}>
    <b>{card.label||card.rank}</b><span>{suit}</span><small>{suit}</small>
  </button>;
}
function GamePage({table,game,user,onAction,onExit,notify,animateInitialDeal=false,onInitialDealConsumed}) {
  const [selected,setSelected]=useState(null);
  const [dealInProgress,setDealInProgress]=useState(animateInitialDeal);
  const [handWidth,setHandWidth]=useState(0);
  const [confirmExit,setConfirmExit]=useState(false);
  const [chatMessages,setChatMessages]=useState([]);
  const [actionLog,setActionLog]=useState([]);
  const [actionLogOpen,setActionLogOpen]=useState(false);
  const [secondsLeft,setSecondsLeft]=useState(30);
  const [chatText,setChatText]=useState('');
  const [chatSending,setChatSending]=useState(false);
  const [chatOpen,setChatOpen]=useState(false);
  const [voiceOn,setVoiceOn]=useState(false);
  const [voiceBusy,setVoiceBusy]=useState(false);
  const [voiceStatus,setVoiceStatus]=useState('Микрофон выключен');
  const localStreamRef=useRef(null);
  const peersRef=useRef(new Map());
  const remoteAudioRef=useRef(new Map());
  const voiceSessionsRef=useRef(new Map());
  const lastVoiceSignalRef=useRef(0);
  const deckElementRef=useRef(null);
  const playAreaElementRef=useRef(null);
  const handElementRef=useRef(null);
  const mySeatElementRef=useRef(null);
  const opponentsElementRef=useRef(null);
  const previousGameRef=useRef(null);
  const cardPositionsRef=useRef(new Map());
  const opponentCardPositionsRef=useRef(new Map());
  const flightIdRef=useRef(0);
  const [flyingCards,setFlyingCards]=useState([]);
  const me=String(user?.telegramId);
  const sendVoiceSignal=async(toTelegramId,signalType,payload)=>{try{await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'voice_send',initData:telegramInitData,tableId:table.id,toTelegramId,signalType,payload})});}catch(e){console.error('Voice signaling:',e);}};
  const toggleVoice=async()=>{if(voiceOn){setVoiceOn(false);setVoiceStatus('Микрофон выключен');return;}if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){setVoiceStatus('Голосовая связь не поддерживается этим браузером');return;}setVoiceBusy(true);try{const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});localStreamRef.current=stream;lastVoiceSignalRef.current=0;setVoiceOn(true);setVoiceStatus('Подключаем голосовую связь…');}catch(e){setVoiceStatus(e?.name==='NotAllowedError'?'Разреши доступ к микрофону в настройках браузера':'Не удалось включить микрофон');}finally{setVoiceBusy(false);}};
  useEffect(()=>{
    if(!voiceOn)return;
    let active=true;
    const makePeer=(peerId,sessionId)=>{
      const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
      localStreamRef.current?.getTracks().forEach(track=>pc.addTrack(track,localStreamRef.current));
      voiceSessionsRef.current.set(peerId,sessionId);
      pc.onicecandidate=e=>{if(e.candidate)sendVoiceSignal(peerId,'candidate',{candidate:e.candidate,sessionId});};
      pc.ontrack=e=>{let audio=remoteAudioRef.current.get(peerId);if(!audio){audio=new Audio();audio.autoplay=true;audio.playsInline=true;remoteAudioRef.current.set(peerId,audio);}audio.srcObject=e.streams[0];audio.play().catch(()=>setVoiceStatus('Нажми ещё раз на микрофон, чтобы разрешить звук'));};
      pc.onconnectionstatechange=()=>{if(pc.connectionState==='connected')setVoiceStatus('Голосовая связь подключена');else if(pc.connectionState==='failed')setVoiceStatus('Не удалось соединиться с одним из игроков');};
      peersRef.current.set(peerId,pc);return pc;
    };
    const startOffers=async()=>{
      for(const player of game.players){
        const peerId=String(player.telegramId);
        if(peerId===me||peersRef.current.has(peerId))continue;
        if(BigInt(me)<BigInt(peerId)){
          const sessionId=`${me}-${peerId}-${Date.now()}`;
          const pc=makePeer(peerId,sessionId);
          try{const offer=await pc.createOffer();await pc.setLocalDescription(offer);await sendVoiceSignal(peerId,'offer',{description:pc.localDescription,sessionId});}catch(e){console.error('Voice offer:',e);}
        }
      }
    };
    const pollSignals=async()=>{
      try{
        const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'voice_poll',initData:telegramInitData,tableId:table.id,since:lastVoiceSignalRef.current})});
        const d=await r.json();if(!r.ok)throw new Error(d.error||'Voice signaling unavailable');
        for(const signal of d.signals||[]){
          if(!active)break;
          if(signal.created_at&&Date.now()-new Date(signal.created_at).getTime()>30000)continue;
          lastVoiceSignalRef.current=Math.max(lastVoiceSignalRef.current,Number(signal.id)||0);
          const peerId=String(signal.fromTelegramId),payload=signal.payload||{},sessionId=String(payload.sessionId||'');
          let pc=peersRef.current.get(peerId);
          if(signal.type==='offer'){
            if(pc&&voiceSessionsRef.current.get(peerId)!==sessionId){pc.close();peersRef.current.delete(peerId);pc=null;}
            if(!pc)pc=makePeer(peerId,sessionId);
            await pc.setRemoteDescription(new RTCSessionDescription(payload.description));
            const answer=await pc.createAnswer();await pc.setLocalDescription(answer);
            await sendVoiceSignal(peerId,'answer',{description:pc.localDescription,sessionId});
          }else if(signal.type==='answer'){
            if(pc&&voiceSessionsRef.current.get(peerId)===sessionId&&pc.signalingState==='have-local-offer')await pc.setRemoteDescription(new RTCSessionDescription(payload.description));
          }else if(signal.type==='candidate'){
            if(pc&&voiceSessionsRef.current.get(peerId)===sessionId&&payload.candidate)try{await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));}catch(e){console.warn('ICE candidate:',e);}
          }
        }
      }catch(e){console.warn('Voice poll:',e);}
    };
    startOffers();
    const timer=window.setInterval(pollSignals,900);
    pollSignals();
    return()=>{active=false;window.clearInterval(timer);for(const pc of peersRef.current.values())pc.close();peersRef.current.clear();voiceSessionsRef.current.clear();for(const audio of remoteAudioRef.current.values()){audio.pause();audio.srcObject=null;}remoteAudioRef.current.clear();localStreamRef.current?.getTracks().forEach(track=>track.stop());localStreamRef.current=null;};
  },[voiceOn,table.id,me]);

  const loadChat=async()=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'chat_history',initData:telegramInitData,tableId:table.id})});const d=await r.json();if(r.ok)setChatMessages(d.messages||[]);}catch(e){console.error('Chat refresh:',e);}};
  useEffect(()=>{loadChat();const timer=window.setInterval(loadChat,2500);return()=>window.clearInterval(timer);},[table.id]);
  const loadActionLog=async()=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'game_log',initData:telegramInitData,tableId:table.id})});const d=await r.json();if(r.ok)setActionLog(d.events||[]);}catch(e){console.warn('Game log refresh:',e);}};
  useEffect(()=>{if(!actionLogOpen)return;loadActionLog();const timer=window.setInterval(loadActionLog,2500);return()=>window.clearInterval(timer);},[table.id,actionLogOpen]);
  useEffect(()=>{const update=()=>{const deadline=game.turnDeadlineAt?new Date(game.turnDeadlineAt).getTime():0;setSecondsLeft(deadline?Math.max(0,Math.ceil((deadline-Date.now())/1000)):30);};update();const timer=window.setInterval(update,250);return()=>window.clearInterval(timer);},[game.turnDeadlineAt,game.version]);

  useEffect(()=>{
    const current=game, previous=previousGameRef.current;
    const centerPoint=(r,width=48,height=68)=>r?({left:r.left+r.width/2-width/2,top:r.top+r.height/2-height/2,width,height}):null;
    const elementPoint=(el)=>{const r=el?.getBoundingClientRect?.();return r?({left:r.left,top:r.top,width:r.width,height:r.height}):null;};
    const cardPoint=(id)=>{const nodes=Array.from(document.querySelectorAll('.fm-match .game-card[data-card-id]'));return elementPoint(nodes.find(node=>node.dataset.cardId===String(id)))||cardPositionsRef.current.get(String(id))||null;};
    const cardOriginPoint=(id)=>cardPositionsRef.current.get(String(id))||cardPoint(id);
    const opponentCardPoint=(id,index=0)=>{const nodes=Array.from(document.querySelectorAll('.fm-op-hand-card'));return elementPoint(nodes.find(node=>node.dataset.playerId===String(id)&&Number(node.dataset.cardIndex)===index))||opponentCardPositionsRef.current.get(`${String(id)}:${index}`)||centerPoint(opponentsElementRef.current?.getBoundingClientRect?.(),38,56);};
    const deckPoint=centerPoint(deckElementRef.current?.querySelector?.('.fm-deck-card.three')?.getBoundingClientRect?.());
    const tablePoint=centerPoint(playAreaElementRef.current?.getBoundingClientRect?.());
    const handPoint=centerPoint(handElementRef.current?.getBoundingClientRect?.());
    const mySeatPoint=centerPoint(mySeatElementRef.current?.getBoundingClientRect?.());
    const opponentsPoint=centerPoint(opponentsElementRef.current?.getBoundingClientRect?.());
    const playerTarget=(id,index=0,cardId=null)=>String(id)===me?(cardId?(cardPoint(cardId)||handPoint):(handPoint||mySeatPoint)):opponentCardPoint(id,index);
    const flights=[],backCard={id:'back',label:'',rank:'',suit:'spades'};
    const add=(card,from,to,delay=0,back=false,sound='deal')=>{if(from&&to)flights.push({id:++flightIdRef.current,card:card||backCard,from,to,delay,back,sound});};
    let initialDeal=false;
    if(!previous){
      initialDeal=animateInitialDeal&&current.round===1&&current.attack?.length===0&&current.players?.length&&current.players.every(p=>Number(p.handCount)===6);
      onInitialDealConsumed?.();
      if(initialDeal&&deckPoint){
        setDealInProgress(true);
        for(let n=0;n<6;n++)current.players.forEach((player,pi)=>{
          const own=String(player.telegramId)===me;
          const card=own?(current.yourHand||[])[n]:backCard;
          const target=own?playerTarget(player.telegramId,n,card?.id):playerTarget(player.telegramId,n);
          add(card,deckPoint,target,(n*current.players.length+pi)*105,!own,'deal');
        });
      }
      previousGameRef.current=current;
    }else if(Number(current.version??0)>Number(previous.version??0)){
      const action=current.lastAction?.type,actor=String(current.lastAction?.by||'');
      const actorPreviousCount=Number(previous.players?.find(player=>String(player.telegramId)===actor)?.handCount)||0;
      if(['attack','throw_in','transfer'].includes(action)){
        const oldCount=previous.attack?.length||0;
        (current.attack||[]).slice(oldCount).forEach((pair,index)=>{
          const from=actor===me?cardOriginPoint(pair.attack.id):opponentCardPoint(actor,Math.max(0,actorPreviousCount-1-index));
          add(pair.attack,from,cardPoint(pair.attack.id)||tablePoint,index*90,false,'play');
        });
      }else if(action==='cover'||action==='defend'){
        (current.attack||[]).forEach((pair,index)=>{
          if(pair.cover&&!previous.attack?.[index]?.cover){
            const from=actor===me?cardOriginPoint(pair.cover.id):opponentCardPoint(actor,Math.max(0,actorPreviousCount-1));
            add(pair.cover,from,cardPoint(pair.cover.id)||tablePoint,index*70,false,'play');
          }
        });
      }else if((action==='take'&&!current.takeRequested)||current.lastAction?.takeResolvedBy){
        const defenderIsMe=String(current.defenderId)===me;
        let takenIndex=0;
        (previous.attack||[]).forEach(pair=>{
          add(pair.attack,cardOriginPoint(pair.attack.id),playerTarget(current.defenderId,takenIndex,defenderIsMe?pair.attack.id:null),takenIndex*85,!defenderIsMe,'play');takenIndex++;
          if(pair.cover){add(pair.cover,cardOriginPoint(pair.cover.id),playerTarget(current.defenderId,takenIndex,defenderIsMe?pair.cover.id:null),takenIndex*85,!defenderIsMe,'play');takenIndex++;}
        });
      }
      if(Number(current.drawCount)<Number(previous.drawCount)){
        const before=new Map((previous.players||[]).map(p=>[String(p.telegramId),Number(p.handCount)||0]));
        (current.players||[]).forEach(player=>{
          if((action==='take'||current.lastAction?.takeResolvedBy)&&String(player.telegramId)===String(current.defenderId))return;
          const previousCount=before.get(String(player.telegramId))||0;
          const delta=Math.max(0,(Number(player.handCount)||0)-previousCount);
          if(!delta)return;
          let added=[];
          if(String(player.telegramId)===me){const oldIds=new Set((previous.yourHand||[]).map(c=>c.id));added=(current.yourHand||[]).filter(c=>!oldIds.has(c.id));}
          for(let n=0;n<delta;n++)add(added[n]||backCard,deckPoint,playerTarget(player.telegramId,previousCount+n,added[n]?.id),n*95,String(player.telegramId)!==me,'deal');
        });
      }
      previousGameRef.current=current;
    }else previousGameRef.current=current;
    if(flights.length){
      setFlyingCards(old=>[...old,...flights]);
      flights.forEach(f=>window.setTimeout(()=>playCardSound(f.sound),f.delay));
      const ids=new Set(flights.map(f=>f.id)),delay=Math.max(...flights.map(f=>f.delay),0);
      window.setTimeout(()=>setFlyingCards(old=>old.filter(f=>!ids.has(f.id))),delay+850);
      if(initialDeal)window.setTimeout(()=>setDealInProgress(false),delay+850);
    }else if(animateInitialDeal)setDealInProgress(false);
  },[game,me]);
  useEffect(()=>{
    const nodes=Array.from(document.querySelectorAll('.fm-match .game-card[data-card-id]'));
    nodes.forEach(node=>{
      const rect=node.getBoundingClientRect();
      if(rect.width&&rect.height)cardPositionsRef.current.set(String(node.dataset.cardId),{left:rect.left,top:rect.top,width:rect.width,height:rect.height});
    });
  },[game]);
  useEffect(()=>{
    const nodes=Array.from(document.querySelectorAll('.fm-op-hand-card'));
    nodes.forEach(node=>{
      const rect=node.getBoundingClientRect();
      if(rect.width&&rect.height)opponentCardPositionsRef.current.set(`${String(node.dataset.playerId)}:${Number(node.dataset.cardIndex)}`,{left:rect.left,top:rect.top,width:rect.width,height:rect.height});
    });
  },[game]);

  const sendChat=async e=>{e.preventDefault();const message=chatText.trim();if(!message||chatSending)return;setChatSending(true);try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'chat_send',initData:telegramInitData,tableId:table.id,message})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось отправить сообщение');setChatMessages(prev=>[...prev,d.message].slice(-50));setChatText('');}catch(e){notify(e.message||'Ошибка отправки сообщения');}finally{setChatSending(false);}};
  const isAttacker=String(game.attackerId)===me;
  const isDefender=String(game.defenderId)===me;
  const isMyTurn=String(game.turnId)===me;
  const myHand=game.yourHand||[];
  useEffect(()=>{const node=handElementRef.current;const update=()=>setHandWidth(node?.clientWidth||window.innerWidth);update();window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update);},[myHand.length]);
  const selectedCard=myHand.find(card=>card.id===selected);
  const firstOpen=(game.attack||[]).find(pair=>!pair.defense);
  const ranks=new Set((game.attack||[]).flatMap(pair=>[pair.attack.rank,...(pair.defense?[pair.defense.rank]:[])]));
  const defender=game.players.find(p=>String(p.telegramId)===String(game.defenderId));
  const canAttack=!!selectedCard&&isMyTurn&&!game.attackClosed&&!isDefender&&((game.attack.length===0&&isAttacker)||(game.attack.length>0&&ranks.has(selectedCard.rank)))&&game.attack.length<Number(game.maxAttackCards??Math.min(6,defender?.handCount??0));
  const canDefend=!!selectedCard&&isMyTurn&&isDefender&&!!firstOpen&&(selectedCard.suit===firstOpen.attack.suit&&selectedCard.power>firstOpen.attack.power||selectedCard.suit===game.trumpSuit&&firstOpen.attack.suit!==game.trumpSuit||selectedCard.suit===game.trumpSuit&&firstOpen.attack.suit===game.trumpSuit&&selectedCard.power>firstOpen.attack.power);
  const activePlayers=game.players.filter(player=>!player.out);
  const defenderIndex=activePlayers.findIndex(player=>String(player.telegramId)===String(game.defenderId));
  const nextDefender=defenderIndex>=0?activePlayers[(defenderIndex+1)%activePlayers.length]:null;
  const canTransfer=isMyTurn&&isDefender&&!game.takeRequested&&game.mode==='Переводной'&&!game.attack.some(pair=>pair.defense)&&!!nextDefender&&Number(nextDefender.handCount)>=game.attack.length+1&&myHand.some(card=>ranks.has(card.rank));
  const canTransferForPair=pair=>canTransfer&&myHand.some(card=>card.rank===pair.attack.rank);
  const transferCardForPair=pair=>myHand.find(card=>card.rank===pair.attack.rank);
  const handleCard=()=>{};
  const performAction=(...args)=>{if(!dealInProgress)onAction(...args);};
  const handleSwipeCard=card=>{
    if(dealInProgress)return;
    const validTransfer=isMyTurn&&isDefender&&game.mode==='Переводной'&&!game.attack.some(pair=>pair.defense)&&ranks.has(card.rank)&&!!nextDefender&&Number(nextDefender.handCount)>=game.attack.length+1;
    const validDefend=isMyTurn&&isDefender&&firstOpen&&((card.suit===firstOpen.attack.suit&&card.power>firstOpen.attack.power)||(card.suit===game.trumpSuit&&firstOpen.attack.suit!==game.trumpSuit)||(card.suit===game.trumpSuit&&firstOpen.attack.suit===game.trumpSuit&&card.power>firstOpen.attack.power));
    const validAttack=isMyTurn&&!game.attackClosed&&!isDefender&&((game.attack.length===0&&isAttacker)||(game.attack.length>0&&ranks.has(card.rank)))&&game.attack.length<Number(game.maxAttackCards??Math.min(6,defender?.handCount??0));
    if(validDefend){performAction('defend',card.id);setSelected(null);return;}
    if(validTransfer){performAction('transfer',card.id);setSelected(null);return;}
    if(validAttack){performAction(game.attack.length?'throw_in':'attack',card.id);setSelected(null);return;}
    setSelected(null);
    notify(isDefender?'Эту карту нельзя положить или перевести':'Эту карту сейчас нельзя подкинуть');
  };
  const suitName={hearts:'черви',diamonds:'бубны',clubs:'трефы',spades:'пики'}[game.trumpSuit]||'козыри';
  const statusText=game.status==='completed'?(String(game.loserId)===me?(game.lastAction?.type==='timeout_forfeit'?'Поражение: время хода истекло':'Ты остался с картами — дурак.'):'Партия завершена'):Number(game.timeoutStrikes?.[me]||0)>0?`Предупреждение: пропущено время ${Number(game.timeoutStrikes?.[me])}/3`:game.takeRequested&&isDefender?'Соперники могут подкинуть карты':!isMyTurn?'Ход соперника':game.attack.length===0?'Твой ход — начни атаку':isDefender?'Твой ход — отбивайся или бери карты':'Твой ход — подкинь или заверши атаку';
  const opponents=game.players.filter(p=>String(p.telegramId)!==me);
  const measuredHandWidth=handWidth||(typeof window!=='undefined'?window.innerWidth:360);
  const handCardWidth=Math.min(52,Math.max(28,(measuredHandWidth-16)/(1+Math.max(0,myHand.length-1)*.46)));
  const handCardStep=myHand.length>1?handCardWidth*.46:handCardWidth;
  const handCardFont=myHand.length>16?9:myHand.length>10?10:myHand.length>7?12:15;
  return <div className={`page match-page fm-match ${dealInProgress?'is-dealing':''}`}>
    <header className="fm-match-top">
      <button className="fm-icon-btn" onClick={()=>setConfirmExit(true)} aria-label="Выйти из партии"><LogOut size={18}/></button>
      <div className="fm-match-title"><b>FARTU MASTI</b><span>СТОЛ #{String(table.id).slice(0,6).toUpperCase()} · {game.mode}</span></div>
      <div className="fm-top-actions">
        <span className="fm-stake">{Number(table.stakeRub).toLocaleString('ru-RU')} ₽</span>
        <button className={voiceOn?'fm-icon-btn active':'fm-icon-btn'} onClick={toggleVoice} disabled={voiceBusy} aria-label={voiceOn?'Выключить микрофон':'Включить микрофон'}>{voiceOn?<Mic size={18}/>:<MicOff size={18}/>}</button>
        <button className={actionLogOpen?'fm-icon-btn active':'fm-icon-btn'} onClick={()=>setActionLogOpen(v=>!v)} aria-label="История действий" title="История действий"><History size={18}/></button>
        <button className={chatOpen?'fm-icon-btn active':'fm-icon-btn'} onClick={()=>setChatOpen(v=>!v)} aria-label="Открыть чат"><MessageCircle size={18}/><i>{chatMessages.length>9?'9+':chatMessages.length}</i></button>
      </div>
    </header>
    <div className="fm-opponents" ref={opponentsElementRef}>
      {opponents.map(p=><div className={`fm-opponent ${String(p.telegramId)===String(game.attackerId)?'attacking':''} ${String(p.telegramId)===String(game.defenderId)?'defending':''}`} key={p.telegramId}>
        <div className="fm-op-avatar">{p.photoUrl?<img src={p.photoUrl} alt=""/>:(p.nickname||'И').slice(0,1).toUpperCase()}</div>
        <div className="fm-op-meta"><b>{p.nickname||'Игрок'}</b><span>{p.handCount} карт</span></div>
        <div className="fm-op-hand" data-player-id={p.telegramId} aria-hidden="true" style={{'--fm-op-card-width':`${Math.max(9,Math.min(17,140/(Math.min(24,Number(p.handCount)||0)*.48+.52)))}px`,'--fm-op-card-count':Math.min(24,Number(p.handCount)||0)}}>{Array.from({length:Math.min(24,Number(p.handCount)||0)},(_,cardIndex)=><i className="fm-op-hand-card" key={cardIndex} data-player-id={p.telegramId} data-card-index={cardIndex}/>)}</div>
        <span className="fm-role">{String(p.telegramId)===String(game.attackerId)?'Атака':String(p.telegramId)===String(game.defenderId)?'Защита':'Играет'}</span>{String(p.telegramId)===String(game.turnId)&&game.status==='playing'&&<b className={`fm-player-clock ${secondsLeft<=5?'urgent':''}`}>{secondsLeft}s</b>}
      </div>)}
    </div>
    <section className="fm-table">
      <div className="fm-table-brand" aria-hidden="true">FARTU MASTI</div>
      <div className="fm-deck" ref={deckElementRef} aria-label={`Колода: ${game.drawCount} карт`}>
        <div className="fm-deck-count">{game.drawCount} <small>В КОЛОДЕ</small></div>
        <div className="fm-deck-card one"/><div className="fm-deck-card two"/><div className="fm-deck-card three"/>
        <div className="fm-trump"><small>КОЗЫРЬ</small><GameCard card={game.trumpCard} compact/></div>
      </div>
      <div className="fm-play-area" ref={playAreaElementRef}>
        {game.attack.length===0?<div className="fm-empty-table"><Spade size={27}/><b>СТОЛ СВОБОДЕН</b></div>:game.attack.map((pair,index)=><div className={`fm-card-pair ${canTransferForPair(pair)?'can-transfer':''}`} key={pair.attack.id}><GameCard card={pair.attack} compact/><div className="fm-cover-slot">{pair.defense?<GameCard card={pair.defense} compact/>:<span className="fm-card-slot-mark"><ShieldCheck size={14}/></span>}</div>{canTransferForPair(pair)&&<button type="button" className="fm-table-transfer-slot" aria-label={`Перевести карту ${pair.attack.label||pair.attack.rank}`} title="Перевести" disabled={dealInProgress} onClick={()=>{const card=transferCardForPair(pair);if(card)performAction('transfer',card.id);}}><span>↪</span><small>ПЕРЕВОД</small></button>}</div>)}
      </div>
      <div className="fm-table-status"><span>{statusText}</span></div>
    </section>
    <div className="fm-my-seat" ref={mySeatElementRef}><div className="fm-my-avatar">{user?.photoUrl?<img src={user.photoUrl} alt=""/>:(user?.nickname||user?.firstName||'Я').slice(0,1).toUpperCase()}</div><div><b>{user?.nickname||user?.firstName||'Ты'}</b><span>ТВОИ КАРТЫ · {myHand.length}</span></div><span className="fm-my-role">{isMyTurn?'ТВОЙ ХОД':isAttacker?'АТАКА':isDefender?'ЗАЩИТА':'ОЖИДАНИЕ'}</span>{isMyTurn&&game.status==='playing'&&<b className={`fm-player-clock ${secondsLeft<=5?'urgent':''}`}>{secondsLeft}s</b>}</div>
    <div className="fm-hand-wrap" ref={handElementRef}><div className="fm-hand" style={{'--fm-hand-count':myHand.length,'--fm-card-width':`${handCardWidth}px`,'--fm-card-step':`${handCardStep}px`,'--fm-card-font':`${handCardFont}px`}} aria-label="Твои карты">{myHand.map(card=><GameCard key={card.id} card={card} disabled={dealInProgress||!isMyTurn} selected={selected===card.id} onHoldStart={()=>setSelected(card.id)} onHoldEnd={()=>setSelected(null)} onSwipe={handleSwipeCard}/>)}</div></div>
    {dealInProgress?<div className="fm-actions fm-deal-status"><span>КАРТЫ РАЗДАЮТСЯ…</span></div>:game.status==='completed'?<div className="fm-actions result"><b>{String(game.loserId)===me?'Ты проиграл эту партию':'Партия завершена'}</b><button onClick={onExit}>В лобби</button></div>:<div className="fm-actions">
      {isMyTurn&&isDefender&&!game.takeRequested&&game.attack.length>0&&game.attack.some(pair=>!pair.defense)&&<button className="take" disabled={dealInProgress} onClick={()=>performAction('take')}><ArrowDown size={16}/> Взять карты</button>}
      
      {isMyTurn&&isAttacker&&game.attack.length>0&&game.attack.every(pair=>pair.defense)&&(game.attackClosed||game.players.filter(p=>!p.out&&String(p.telegramId)!==String(game.defenderId)).length===1)&&<button className="beat" disabled={dealInProgress} onClick={()=>performAction('finish_attack')}><Check size={17}/> Бито</button>}
      {isMyTurn&&!isDefender&&game.attack.length>0&&!game.attackClosed&&!(game.passed||[]).includes(me)&&!(game.attack.every(pair=>pair.defense)&&game.players.filter(p=>!p.out&&String(p.telegramId)!==String(game.defenderId)).length===1)&&<button className="pass" disabled={dealInProgress} onClick={()=>performAction('pass')}>Пас</button>}
    </div>}
    {confirmExit&&<div className="fm-confirm-overlay"><section className="fm-confirm-card"><div className="fm-confirm-icon">⚠</div><h2>Сдаться и выйти?</h2><p>Если выйдешь сейчас, тебе будет засчитано поражение, а виртуальная ставка стола — <b>{Number(table.stakeRub||0).toLocaleString('ru-RU')} ₽</b> — будет отмечена как проигрыш.</p><div><button className="fm-stay" onClick={()=>setConfirmExit(false)}>Продолжить игру</button><button className="fm-surrender" onClick={()=>{setConfirmExit(false);onExit();}}>Сдаться и выйти</button></div><small>Виртуальный результат · баланс аккаунта не изменяется</small></section></div>}{game.status==='completed'&&<div className="fm-result-overlay"><section className={`fm-result-card ${String(game.loserId)===me?'is-loss':'is-win'}`}><div className="fm-result-icon">{String(game.loserId)===me?'✕':'🏆'}</div><small>ПАРТИЯ ЗАВЕРШЕНА</small><h2>{String(game.loserId)===me?(game.lastAction?.type==='timeout_forfeit'?'Ты пропустил время':'Ты проиграл'):'Ты выиграл!'}</h2><strong>{String(game.loserId)===me?'−':'+'}{Number(table.stakeRub||0).toLocaleString('ru-RU')} ₽</strong><p>{String(game.loserId)===me?'Размер проигранной виртуальной ставки':'Твоя виртуальная награда'}</p><button onClick={onExit}>Вернуться в лобби</button><em>Виртуальный игровой результат · баланс аккаунта не изменяется</em></section></div>}
    <div className="fm-mic-status">{voiceStatus}</div>
    {flyingCards.length>0&&<div className="fm-flight-layer" aria-hidden="true">{flyingCards.map(f=><div key={f.id} className={`fm-flying-card ${f.back?'is-back':''}`} style={{left:f.from.left,top:f.from.top,width:f.from.width,height:f.from.height,'--fm-fly-x':`${f.to.left-f.from.left}px`,'--fm-fly-y':`${f.to.top-f.from.top}px`,'--fm-fly-scale':Math.min(f.to.width/f.from.width,f.to.height/f.from.height),animationDelay:`${f.delay}ms`}}>{f.back?<span className="fm-flight-back-pattern"/>:<><b>{f.card?.label||f.card?.rank||''}</b><span>{({hearts:'♥',diamonds:'♦',clubs:'♣',spades:'♠'})[f.card?.suit]||'♠'}</span><small>{({hearts:'♥',diamonds:'♦',clubs:'♣',spades:'♠'})[f.card?.suit]||'♠'}</small></>}</div>)}</div>}
    {actionLogOpen&&<div className="fm-chat-backdrop fm-log-backdrop" onClick={()=>setActionLogOpen(false)}><section className="fm-chat-panel fm-log-panel" onClick={e=>e.stopPropagation()}><div className="fm-chat-head"><b>История партии</b><button onClick={()=>setActionLogOpen(false)} aria-label="Закрыть историю"><X size={18}/></button></div><div className="fm-chat-list fm-log-list">{actionLog.length===0?<p className="chat-empty">Действий пока нет</p>:actionLog.map(event=><div className="fm-log-event" key={event.id}><b>{event.nickname||'Игрок'}</b><span>{event.label||event.action}</span><small>{new Date(event.created_at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</small></div>)}</div></section></div>}
     {chatOpen&&<div className="fm-chat-backdrop" onClick={()=>setChatOpen(false)}><section className="fm-chat-panel" onClick={e=>e.stopPropagation()}><div className="fm-chat-head"><b>Чат стола</b><button onClick={()=>setChatOpen(false)} aria-label="Закрыть чат"><X size={18}/></button></div><div className="fm-chat-list">{chatMessages.length===0?<p className="chat-empty">Сообщений пока нет</p>:chatMessages.map(message=><div className={String(message.telegram_id)===me?'chat-message own':'chat-message'} key={message.id}><b>{String(message.telegram_id)===me?'Ты':message.nickname||'Игрок'}</b><span>{message.message}</span><small>{new Date(message.created_at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</small></div>)}</div><form className="fm-chat-form" onSubmit={sendChat}><input value={chatText} onChange={e=>setChatText(e.target.value.slice(0,500))} maxLength={500} placeholder="Сообщение…"/><button disabled={!chatText.trim()||chatSending}>{chatSending?'…':'➤'}</button></form></section></div>}
  </div>;
}

function StorePage() {
  const [caseOpen,setCaseOpen]=useState(false);
  const [opening,setOpening]=useState(false);
  const [reward,setReward]=useState(null);
  const rewards=[
    {name:'Стальная рубашка',rarity:'ОБЫЧНЫЙ',tone:'steel',symbol:'♠'},
    {name:'Синий вихрь',rarity:'РЕДКИЙ',tone:'blue',symbol:'♦'},
    {name:'Графитовая колода',rarity:'ОБЫЧНЫЙ',tone:'graphite',symbol:'♣'},
    {name:'Изумрудный знак',rarity:'ЭПИЧЕСКИЙ',tone:'emerald',symbol:'♥'},
    {name:'Северное сияние',rarity:'ЛЕГЕНДАРНЫЙ',tone:'aurora',symbol:'✦'}
  ];
  useEffect(()=>{
    if(!opening)return;
    const timer=window.setTimeout(()=>{
      setOpening(false);
    },3200);
    return()=>window.clearTimeout(timer);
  },[opening]);
  const items=[
    {title:'Бесплатный кейс',price:'Бесплатно',desc:'Тестовое открытие · без списания баланса',kind:'gift',action:true},
    {title:'Банковские карты',price:'399 ₽',desc:'Коллекция оформления карт',kind:'cards',image:BANK_CASE_IMAGE},
    {title:'Оформление стола',price:'270 ₽',desc:'Новые игровые поверхности',kind:'table',image:TABLE_CASE_IMAGE}
  ];
  const startOpening=()=>{setReward(rewards[Math.floor(Math.random()*rewards.length)]);setOpening(true);};
  return <div className="page">
    <PageHeading eyebrow="КОЛЛЕКЦИЯ FARTU MASTI" title="Магазин"/>
    <div className="store-grid store-list">{items.map(item=><article className={"store-card store-list-card "+item.kind+"-case-card"} key={item.kind}>
      <div className={"store-art "+item.kind}>{item.image?<img src={item.image} alt={item.title}/>:<div className="free-case-art"><Gift size={34}/><span>FARTU MASTI</span></div>}</div>
      <div className="store-copy"><h3>{item.title}</h3><p>{item.desc}</p><div className="store-foot"><b>{item.price}</b>{item.action?<button className="case-open-button" onClick={()=>{setCaseOpen(true);setReward(null);}}>Открыть</button>:<span>СКОРО</span>}</div></div>
    </article>)}</div>
    <p className="muted-note">Открытие бесплатного кейса работает в демонстрационном режиме. Покупки и списание баланса отключены.</p>
    {caseOpen&&<div className="case-modal-backdrop" onClick={()=>{if(!opening)setCaseOpen(false);}}>
      <section className="case-modal" onClick={e=>e.stopPropagation()}>
        <button className="case-modal-close" onClick={()=>{if(!opening)setCaseOpen(false);}} aria-label="Закрыть">×</button>
        <span className="case-modal-kicker">FARTU MASTI · БЕСПЛАТНЫЙ КЕЙС</span>
        <h2>{opening?'Открываем кейс…':reward?'ТВОЯ НАГРАДА':'Что выпадет сегодня?'}</h2>
        <div className={"case-reveal-stage "+(opening?'is-opening ':'')+(reward?'has-reward':'')}>
          {opening?<div className="case-reel-window"><div className="case-reel-track">{(reward?[...rewards.slice(0,7),reward,...rewards.slice(0,7)]:[...rewards,...rewards,...rewards]).map((item,i)=><div className={"case-reel-item "+item.tone} key={i}><b>{item.symbol}</b><span>{item.name}</span></div>)}</div><i className="case-reel-pointer"/></div>:
            reward?<div className={"case-reward-card "+reward.tone}><span>{reward.rarity}</span><b>{reward.symbol}</b><strong>{reward.name}</strong><small>ДЕМОНСТРАЦИОННАЯ НАГРАДА</small></div>:
            <div className="case-preview-art"><div className="case-preview-glow"/><div className="case-preview-box"><Gift size={54}/><b>FM</b></div><span>ОТКРОЙ СВОЙ КЕЙС</span></div>}
        </div>
        {reward&&!opening&&<p className="case-demo-note">Это предварительный просмотр анимации. Предмет не добавлен в инвентарь, баланс не менялся.</p>}
        <button className="case-modal-action" disabled={opening} onClick={startOpening}>{opening?'УДАЧИ…':reward?'Открыть ещё раз':'Открыть бесплатно'}</button>
        <small className="case-modal-foot">ТЕСТОВОЕ ОТКРЫТИЕ · БЕЗ ПОКУПОК И СПИСАНИЙ</small>
      </section>
    </div>}
  </div>;
}

function StatsPage({demo=false}) {
  const [data,setData]=useState(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
  useEffect(()=>{if(demo){setLoading(false);return;}let active=true;(async()=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'stats',initData:telegramInitData})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось загрузить статистику');if(active)setData(d);}catch(e){if(active)setError(e.message||'Ошибка загрузки статистики');}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[]);
  const stats=demo?{wins:12,losses:5,draws:1,matches:18,winRate:67}:(data?.stats||{wins:0,losses:0,draws:0,matches:0,winRate:0});const history=demo?[]:(data?.history||[]);
  const resultLabel=result=>result==='win'?'Победа':result==='loss'?'Поражение':'Ничья';
  return <div className="page"><PageHeading eyebrow="ТВОИ РЕЗУЛЬТАТЫ" title="Статистика"/>
    <section className="stats-overview"><div className="win-ring" style={{'--win-percent':loading?'0%':`${stats.winRate}%`}}><span>{loading?'—':`${stats.winRate}%`}</span><small>Победы</small></div><div className="stats-numbers"><div><b>{loading?'—':stats.wins}</b><span>Побед</span></div><div><b>{loading?'—':stats.losses}</b><span>Поражений</span></div><div><b>{loading?'—':stats.matches}</b><span>Матчей</span></div>{stats.draws>0&&<div><b>{stats.draws}</b><span>Ничьих</span></div>}</div></section>
    <section className="section-block"><div className="section-title"><div><span className="eyebrow">ПОСЛЕДНИЕ ПАРТИИ</span><h2>История матчей</h2></div><History size={18}/></div>
      {loading?<div className="table-empty"><LoaderCircle className="spinner"/><b>Загружаем результаты</b></div>:error?<div className="table-empty"><b>Не удалось загрузить статистику</b><p>{error}</p></div>:history.length===0?<div className="table-empty"><div className="empty-mark"><Trophy size={21}/></div><b>Матчей пока нет</b><p>Здесь появятся результаты завершённых игр.</p></div>:<div className="stats-history">{history.map((item,i)=><article className="history-card" key={item.table_id||i}><div className={`history-result ${item.result}`}>{resultLabel(item.result)}</div><b>{Number(item.stake_rub).toLocaleString('ru-RU')} ₽</b><span>{item.game_mode} · {item.deck_size} карт</span><small>{new Date(item.created_at).toLocaleDateString('ru-RU')} · {item.players_count} игроков</small></article>)}</div>}
    </section>
  </div>;
}

function ProfilePage({user,balance,unlimitedBalance=false,onSaveNickname,saving,onTopUp,demo=false}) {
  const [nickname,setNickname]=useState(user?.nickname||'');
  const [editing,setEditing]=useState(!user?.nickname);
  const [infoOpen,setInfoOpen]=useState(false);const sheetTouch=useRef(null);
  useEffect(()=>setNickname(user?.nickname||''),[user?.nickname]);
  return <div className="page"><PageHeading eyebrow="ТВОЙ АККАУНТ" title="Профиль"/>
    <section className="profile-identity"><div className="profile-avatar">{user?.photoUrl?<img src={user.photoUrl} alt=""/>:(user?.firstName||'FM').slice(0,1).toUpperCase()}</div><div><span className="eyebrow">{demo?'ГОСТЕВОЙ РЕЖИМ':'TELEGRAM'}</span><h2>{user?.nickname||user?.firstName||'Игрок'}</h2><p>{demo?'Демо-профиль · прогресс не сохраняется':'Профиль привязан к Telegram'}</p></div></section>
    <section className="profile-balance"><div><span className="eyebrow">{demo?'ДЕМО-БАЛАНС':'БАЛАНС'}</span><strong>{unlimitedBalance?'∞ ₽':balance==null?'—':`${Number(balance).toLocaleString('ru-RU')} ₽`}</strong></div><div><button className="primary-button" disabled={demo} onClick={()=>onTopUp()}>Пополнить</button><button className="secondary-button" disabled={demo} onClick={()=>onTopUp('withdraw')}>Вывести</button></div></section>{demo&&<div className="demo-banner">Ты смотришь демоверсию. Финансовые операции и игровые действия доступны после входа через Telegram.</div>}
    <section className="profile-panel"><span className="eyebrow">ИГРОВОЕ ИМЯ</span>{demo?<div className="nickname-line"><b>Гость</b><span className="muted-note">Доступно после входа</span></div>:editing?<form onSubmit={async e=>{e.preventDefault();if(await onSaveNickname(nickname))setEditing(false);}}><input value={nickname} onChange={e=>setNickname(e.target.value.replace(/[^a-zA-Z0-9]/g,'').slice(0,8))} minLength={4} maxLength={8} placeholder="4–8 латинских символов" required/><button className="primary-button" disabled={saving}>{saving?'Сохраняю…':'Сохранить'}</button></form>:<div className="nickname-line"><b>{user?.nickname}</b><button className="text-button" onClick={()=>setEditing(true)}>Изменить</button></div>}</section>
    <section className="profile-panel"><span className="eyebrow">ПРОМОКОД</span><form onSubmit={e=>{e.preventDefault();}}><input placeholder="Введи промокод" disabled={demo}/><button className="secondary-button" type="submit" disabled={demo}>Активировать</button></form></section>
    <section className="profile-panel inventory-panel"><div className="section-title"><div><span className="eyebrow">ТВОИ ПРЕДМЕТЫ</span><h2>Инвентарь</h2></div><span className="inventory-count">0 предметов</span></div><div className="inventory-empty"><Gift size={20}/><b>Пока пусто</b><p>Предметы появятся здесь после включения кейсов.</p></div></section>
    <div className="profile-links"><button onClick={()=>{}}><Users/> Приглашать друзей <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><CircleHelp/> Правила игры <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><Headphones/> Поддержка <ChevronRight/></button><button onClick={()=>setInfoOpen(true)}><Settings/> Документы и информация <ChevronRight/></button></div>
    {infoOpen&&<div className="sheet-backdrop" onClick={()=>setInfoOpen(false)}><div className="info-sheet" onClick={e=>e.stopPropagation()} onTouchStart={e=>{sheetTouch.current=e.touches[0].clientY;}} onTouchEnd={e=>{if(sheetTouch.current!==null&&e.changedTouches[0].clientY-sheetTouch.current>60)setInfoOpen(false);sheetTouch.current=null;}}><div className="sheet-handle"/><button className="sheet-close" onClick={()=>setInfoOpen(false)}><X/></button><h2>Информация</h2><p>Пользовательское соглашение</p><p>Политика конфиденциальности</p><p>Контакты и поддержка</p></div></div>}
  </div>;
}


function PaymentPage({type,balance,unlimitedBalance=false,onBack}) {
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

function PrivateJoinModal({onClose,onJoin}) {
  const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);
  return <div className="modal-backdrop" onClick={onClose}><div className="modal-card" onClick={e=>e.stopPropagation()}>
    <div className="modal-head"><div><span className="eyebrow">ПРИВАТНАЯ ИГРА</span><h2>Войти по коду</h2></div><button className="close-button" onClick={onClose}><X/></button></div>
    <p className="muted-note">Попроси у создателя стола четырёхзначный код.</p>
    <input className="modal-input private-code-input" inputMode="numeric" maxLength={4} placeholder="0000" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,4))}/>
    <button className="primary-button full" disabled={code.length!==4||busy} onClick={async()=>{setBusy(true);await onJoin(code);setBusy(false);}}>{busy?'Подключаем…':'Войти за стол'}</button>
  </div></div>;
}

function CreateTableModal({onClose,onCreate,balance,unlimitedBalance=false}) {
  const [stake,setStake]=useState('50');const [mode,setMode]=useState('Подкидной');const [deck,setDeck]=useState(36);const [players,setPlayers]=useState(2);const [privateRoom,setPrivateRoom]=useState(false);const [code,setCode]=useState('');
  const maxPlayers=deck===24?3:deck===36?5:6;
  return <div className="modal-backdrop" onClick={onClose}><div className="modal-card" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">НОВАЯ ПАРТИЯ</span><h2>Создать стол</h2></div><button className="close-button" onClick={onClose}><X/></button></div>
    <label className="field-label">Ставка, ₽</label><input className="modal-input" type="number" min="50" step="1" max={unlimitedBalance?undefined:(balance??0)} value={stake} onChange={e=>setStake(e.target.value)}/>
    <label className="field-label">Режим игры</label><div className="choice-group full-choice">{['Подкидной','Переводной'].map(v=><button key={v} className={mode===v?'active':''} onClick={()=>setMode(v)}>{v}</button>)}</div>
    <label className="field-label">Колода</label><div className="choice-group">{[24,36,52].map(v=><button key={v} className={deck===v?'active':''} onClick={()=>{setDeck(v);setPlayers(p=>Math.min(p,v===24?3:v===36?5:6));}}>{v}</button>)}</div>
    <label className="field-label">Игроков</label><div className="choice-group">{Array.from({length:maxPlayers-1},(_,i)=>i+2).map(v=><button key={v} className={players===v?'active':''} onClick={()=>setPlayers(v)}>{v}</button>)}</div>
    <button className={`private-toggle ${privateRoom?'on':''}`} onClick={()=>setPrivateRoom(v=>!v)}><span><LockKeyhole size={16}/> Приватный стол</span><i/></button>
    {privateRoom&&<input className="modal-input" inputMode="numeric" maxLength={4} placeholder="Код из 4 цифр" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,4))}/>}
    <button className="primary-button full create-table-submit" disabled={Number(stake)<50||(!unlimitedBalance&&Number(stake)>Number(balance??0))||(privateRoom&&code.length!==4)} onClick={()=>onCreate({stake:Number(stake),mode,deck,players,privateRoom,code})}>Создать стол</button>
  </div></div>;
}

function SplashScreen() {
  return <div className="splash-screen" aria-label="FARTU MASTI">
    <img className="splash-emblem" src="/assets/fartu-masti-emblem-upload.png?v=20261129f" alt="FARTU MASTI"/>
  </div>;
}

function AuthGate({status,error,onRetry}) {
  if(status==='loading') return <SplashScreen/>;
  return <div className="auth-gate"><div className="auth-brand"><Brand/></div><h1>Открой FARTU MASTI в Telegram</h1><p>{error||'Открой Mini App кнопкой в боте @Fartumastiibot.'}</p><a className="primary-button auth-link" href="https://t.me/Fartumastiibot">Открыть Telegram <LogIn size={17}/></a><button className="retry-button" onClick={onRetry}>Проверить ещё раз</button></div>;
}

export default function App() {
  const [authStatus,setAuthStatus]=useState('loading');const [authError,setAuthError]=useState('');const [user,setUser]=useState(null);const [balance,setBalance]=useState(null);
  const [active,setActive]=useState('games');const [paymentPanel,setPaymentPanel]=useState(null);const [modal,setModal]=useState(false);const [toast,setToast]=useState('');const [saving,setSaving]=useState(false);const [online,setOnline]=useState(null);const [tables,setTables]=useState([]);const [lobbyLoading,setLobbyLoading]=useState(true);const [currentRoom,setCurrentRoom]=useState(null);const [privateJoinOpen,setPrivateJoinOpen]=useState(false);const [gameState,setGameState]=useState(null);const [gameVersion,setGameVersion]=useState(0);const [gameStarting,setGameStarting]=useState(false);const [shouldAnimateInitialDeal,setShouldAnimateInitialDeal]=useState(false);
  const notify=message=>{setToast(message);window.clearTimeout(window.__fmToast);window.__fmToast=window.setTimeout(()=>setToast(''),3000);};
  const loadLobby=async()=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'lobby',initData:telegramInitData})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось загрузить столы');setOnline(Number(d.online??0));setTables(Array.isArray(d.tables)?d.tables:[]);}catch(e){console.error('Lobby refresh:',e); }finally{setLobbyLoading(false);}};
  const loadGameState=async(tableId)=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'get_game',initData:telegramInitData,tableId})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось обновить партию');setGameVersion(current=>Math.max(current,Number(d.version)||0));setGameState(current=>!current||Number(d.version)>=Number(current.version??-1)?d.game:current);return d.game;}catch(e){console.error('Game state refresh:',e);return null;}};
  const loadRoom=async(tableId)=>{try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'table_details',initData:telegramInitData,tableId})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось загрузить комнату');if(d.table.status==='in_progress'&&!gameState&&currentRoom?.id===tableId&&currentRoom.status!=='in_progress')setShouldAnimateInitialDeal(true);setCurrentRoom(d.table);if(d.table.status==='in_progress'||d.table.status==='completed')await loadGameState(tableId);return d.table;}catch(e){notify(e.message||'Ошибка загрузки комнаты');return null;}};
  const authenticate=async()=>{const loadingStarted=Date.now();const keepSplashVisible=()=>new Promise(resolve=>window.setTimeout(resolve,Math.max(0,5000-(Date.now()-loadingStarted))));setAuthStatus('loading');setAuthError('');const imageWarmup=preloadCriticalImages();try{const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();const initData=tg?.initData;telegramInitData=initData||'';if(!initData){await Promise.all([keepSplashVisible(),imageWarmup]);setUser({telegramId:'demo-guest',firstName:'Гость',nickname:'Гость'});setBalance(25000);setOnline(128);setTables([{id:'demo-01',stakeRub:500,players:1,maxPlayers:2,deck:36,mode:'Подкидной'},{id:'demo-02',stakeRub:1000,players:2,maxPlayers:4,deck:52,mode:'Переводной'},{id:'demo-03',stakeRub:200,players:1,maxPlayers:2,deck:24,mode:'Подкидной'}]);setLobbyLoading(false);setAuthStatus('demo');return;}const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'auth',initData})});const data=await response.json();if(!response.ok)throw new Error(data.error||'Не удалось подтвердить Telegram-аккаунт.');setUser(data.user);setBalance(data.user.balanceRub??null);setOnline(Number(data.online??0));await Promise.all([keepSplashVisible(),imageWarmup,preloadCriticalImages([data.user?.photoUrl])]);setAuthStatus('ready');}catch(error){await Promise.all([keepSplashVisible(),imageWarmup]);setAuthStatus('guest');setAuthError(error.message||'Ошибка подключения. Попробуй ещё раз.');}};
  useEffect(()=>{authenticate();},[]);
  useEffect(()=>{
    const isEditable=target=>target instanceof Element&&Boolean(target.closest('input,textarea,[contenteditable="true"]'));
    const stopGesture=event=>{if(event.touches?.length>1)event.preventDefault();};
    const stopNativeGesture=event=>event.preventDefault();
    const stopCopy=event=>{if(!isEditable(event.target))event.preventDefault();};
    const stopContextMenu=event=>{if(!isEditable(event.target))event.preventDefault();};
    document.addEventListener('touchmove',stopGesture,{passive:false});
    document.addEventListener('gesturestart',stopNativeGesture,{passive:false});
    document.addEventListener('gesturechange',stopNativeGesture,{passive:false});
    document.addEventListener('copy',stopCopy,true);document.addEventListener('cut',stopCopy,true);
    document.addEventListener('contextmenu',stopContextMenu,true);
    return ()=>{
      document.removeEventListener('touchmove',stopGesture);
      document.removeEventListener('gesturestart',stopNativeGesture);
      document.removeEventListener('gesturechange',stopNativeGesture);
      document.removeEventListener('copy',stopCopy,true);document.removeEventListener('cut',stopCopy,true);
      document.removeEventListener('contextmenu',stopContextMenu,true);
    };
  },[]);
  useEffect(()=>{if(authStatus!=='ready')return;loadLobby();const timer=window.setInterval(loadLobby,12000);return()=>window.clearInterval(timer);},[authStatus]);
  useEffect(()=>{if(authStatus!=='ready'||!gameState||!currentRoom||active!=='games')return;const timer=window.setInterval(()=>loadGameState(currentRoom.id),1800);return()=>window.clearInterval(timer);},[authStatus,Boolean(gameState),currentRoom?.id,active]);
  useEffect(()=>{if(authStatus!=='ready'||!currentRoom||active!=='games')return;const timer=window.setInterval(()=>loadRoom(currentRoom.id),4000);return()=>window.clearInterval(timer);},[authStatus,currentRoom?.id,active]);
  const saveNickname=async nickname=>{if(isDemo){notify('Сохранение профиля доступно после входа через Telegram.');return false;}if(!/^[a-zA-Z0-9]{4,8}$/.test(nickname)){notify('Ник должен содержать 4–8 латинских букв или цифр.');return false;}setSaving(true);try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'nickname',initData:telegramInitData,nickname})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось сохранить ник');setUser(d.user);notify('Игровой ник сохранён');return true;}catch(e){notify(e.message);return false;}finally{setSaving(false);}};
  const changeTab=id=>{setActive(id);window.scrollTo({top:0,behavior:'smooth'});};
  const createTable=async settings=>{if(isDemo){notify('Игровые действия доступны после входа через Telegram.');return;}try{setGameState(null);setGameVersion(0);const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create_table',initData:telegramInitData,settings})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось создать стол');setModal(false);await loadLobby();await loadRoom(d.tableId);notify('Стол создан. Комната открыта.');}catch(e){notify(e.message||'Ошибка создания стола');}};
  const joinTable=async table=>{if(isDemo){notify('В демоверсии можно только просматривать столы.');return;}unlockCardAudio();try{setGameState(null);setGameVersion(0);const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'join_table',initData:telegramInitData,tableId:table.id})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось войти за стол');await loadRoom(table.id);notify('Ты присоединился к столу.');await loadLobby();}catch(e){notify(e.message||'Ошибка входа за стол');}};
  const startGame=async()=>{if(!currentRoom)return;unlockCardAudio();setGameStarting(true);setShouldAnimateInitialDeal(true);try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'start_game',initData:telegramInitData,tableId:currentRoom.id})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось начать партию');setGameVersion(current=>Math.max(current,Number(d.version)||0));setGameState(current=>!current||Number(d.version)>=Number(current.version??-1)?d.game:current);notify('Начинается раздача карт…');}catch(e){setShouldAnimateInitialDeal(false);notify(e.message||'Ошибка запуска партии');}finally{setGameStarting(false);}};
  const gameAction=async(gameAction,cardId)=>{if(!currentRoom)return;try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'game_action',initData:telegramInitData,tableId:currentRoom.id,gameAction,cardId})});const d=await r.json();if(!r.ok){if(d.stale){await loadGameState(currentRoom.id);return;}throw new Error(d.error||'Недопустимый ход');}setGameVersion(current=>Math.max(current,Number(d.version)||0));setGameState(current=>!current||Number(d.version)>=Number(current.version??-1)?d.game:current);}catch(e){notify(e.message||'Не удалось выполнить ход');}};
  const leaveTable=async()=>{if(!currentRoom)return;try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'leave_table',initData:telegramInitData,tableId:currentRoom.id})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось покинуть стол');setCurrentRoom(null);setGameState(null);setGameVersion(0);await loadLobby();notify('Ты покинул стол.');}catch(e){notify(e.message||'Ошибка выхода со стола');}};
  const joinPrivate=async code=>{if(isDemo){notify('Вход за стол доступен после авторизации в Telegram.');return;}unlockCardAudio();try{const r=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'join_private',initData:telegramInitData,code})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Не удалось найти приватный стол');setPrivateJoinOpen(false);setGameState(null);setGameVersion(0);await loadRoom(d.tableId);await loadLobby();notify('Ты вошёл в приватный стол.');}catch(e){notify(e.message||'Ошибка входа по коду');}};
  const findOpponent=async(mode,deck)=>{if(isDemo){notify('Быстрый поиск доступен после входа через Telegram.');return;}const table=tables.find(t=>t.players<t.maxPlayers&&t.mode===mode&&Number(t.deck)===Number(deck));if(!table){notify('Подходящего свободного стола нет. Создай новый стол.');return;}await joinTable(table);};
  const isDemo=authStatus==='demo';
  const topUp=(type='deposit')=>{if(isDemo){notify('Пополнение и вывод доступны после входа через Telegram.');return;}setPaymentPanel(type==='withdraw'?'withdraw':'deposit');window.scrollTo({top:0,behavior:'smooth'});};
  if(authStatus==='loading'||authStatus==='guest')return <AuthGate status={authStatus==='guest'?'guest':authStatus} error={authError} onRetry={authenticate}/>;
  return <div className={`app-shell ${isDemo?'demo-mode':''} ${gameState?'playing-mode':''}`}><div className="app-content"><Header user={user} balance={balance} online={online} section={active} onProfile={()=>changeTab('profile')} onTopUp={topUp} onNavigate={changeTab} unlimitedBalance={Boolean(user?.unlimitedBalance)} demo={isDemo}/><main>
     {paymentPanel?<PaymentPage type={paymentPanel} balance={balance} unlimitedBalance={Boolean(user?.unlimitedBalance)} onBack={()=>setPaymentPanel(null)}/>:<>
       {active==='games'&&(currentRoom?(gameState?<GamePage table={currentRoom} game={gameState} user={user} onAction={gameAction} notify={notify} animateInitialDeal={shouldAnimateInitialDeal} onInitialDealConsumed={()=>setShouldAnimateInitialDeal(false)} onExit={()=>{setShouldAnimateInitialDeal(false);setCurrentRoom(null);setGameState(null);setGameVersion(0);loadLobby();}}/>:<RoomPage table={currentRoom} user={user} onStart={startGame} onLeave={leaveTable} onBack={()=>setCurrentRoom(null)}/>):<GamesPage onCreate={()=>setModal(true)} onFind={findOpponent} onJoin={joinTable} onJoinPrivate={()=>setPrivateJoinOpen(true)} onOpenCases={()=>setActive("cases")} tables={tables} loading={lobbyLoading} demo={isDemo}/>)}
       {active==='cases'&&<StorePage/>}{active==='earnings'&&<StatsPage demo={isDemo}/>}{active==='profile'&&<ProfilePage user={user} balance={balance} unlimitedBalance={Boolean(user?.unlimitedBalance)} onSaveNickname={saveNickname} saving={saving} onTopUp={topUp} demo={isDemo}/>}
     </>}
   
  </main><footer className="bottom-nav">{navItems.map(({id,label})=><button type="button" key={id} onClick={()=>changeTab(id)} className={active===id?'active':''} aria-current={active===id?'page':undefined}><span>{label}</span></button>)}</footer></div>
    {modal&&<CreateTableModal onClose={()=>setModal(false)} onCreate={createTable} balance={balance} unlimitedBalance={Boolean(user?.unlimitedBalance)}/>} 
    {privateJoinOpen&&<PrivateJoinModal onClose={()=>setPrivateJoinOpen(false)} onJoin={joinPrivate}/>}
    {toast&&<div className="toast"><ShieldCheck size={16}/>{toast}</div>}
  </div>;
}
