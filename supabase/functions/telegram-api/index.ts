import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
function hex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function hmac(key: CryptoKey, value: string) {
  return await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
}
async function verifyInitData(initData: string, botToken: string) {
  if (!initData || initData.length > 12000) throw new Error("Не переданы данные Telegram.");
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash") || "";
  if (!/^[a-f0-9]{64}$/i.test(receivedHash)) throw new Error("Некорректная подпись Telegram.");
  params.delete("hash");
  const checkString = [...params.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([key,value]) => `${key}=${value}`).join("\n");
  const baseKey = await crypto.subtle.importKey("raw", new TextEncoder().encode("WebAppData"), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  const secretKeyBytes = await hmac(baseKey, botToken);
  const secretKey = await crypto.subtle.importKey("raw", secretKeyBytes, {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  const calculatedHash = hex(await hmac(secretKey, checkString));
  const a = new TextEncoder().encode(calculatedHash), b = new TextEncoder().encode(receivedHash.toLowerCase());
  let diff = a.length ^ b.length;
  for(let i=0;i<Math.max(a.length,b.length);i++) diff |= (a[i]||0) ^ (b[i]||0);
  if(diff!==0) throw new Error("Подпись Telegram не прошла проверку.");
  const authDate=Number(params.get("auth_date")), now=Math.floor(Date.now()/1000);
  if(!Number.isFinite(authDate)||authDate>now+60||now-authDate>86400) throw new Error("Данные Telegram устарели. Закрой и заново открой Mini App.");
  let user;
  try { user=JSON.parse(params.get("user")||"null"); } catch { throw new Error("Не удалось прочитать профиль Telegram."); }
  if(!user?.id||!Number.isSafeInteger(Number(user.id))) throw new Error("В Telegram-профиле отсутствует ID.");
  return user;
}
async function hasUnlimitedBalance(db:any, telegramId: number) {
  const {data,error}=await db.from("player_entitlements").select("unlimited_balance").eq("telegram_id",telegramId).maybeSingle();
  if(error) throw error;
  return data?.unlimited_balance===true;
}
function publicPlayer(row: Record<string,unknown>, unlimitedBalance=false) {
  return {telegramId:String(row.telegram_id),telegramUsername:row.telegram_username,firstName:row.first_name,lastName:row.last_name,photoUrl:row.photo_url,nickname:row.nickname,balanceRub:Number(row.balance_rub??0),unlimitedBalance};
}
async function markOnline(db:any, telegramId: number) {
  const {error}=await db.from("player_presence").upsert({telegram_id:telegramId,last_seen_at:new Date().toISOString()});
  if(error) throw error;
  const cutoff=new Date(Date.now()-60_000).toISOString();
  const {count,error:countError}=await db.from("player_presence").select("telegram_id",{count:"exact",head:true}).gt("last_seen_at",cutoff);
  if(countError) throw countError;
  return count??0;
}


function levelFromXp(xp:number) {
  let level=1;
  while(level<30 && xp >= (100*level+10*(level-1)*level)) level++;
  return level;
}
async function awardCompletedGame(db:any, tableId:string, state:any) {
  if(state?.status!=="completed") return;
  const {error}=await db.rpc("fm_award_completed_game",{p_table:tableId,p_state:state});
  if(error) throw error;
}

type DurakCard = {id:string; rank:number; label:string; suit:string; symbol:string};
function createDurakDeck(size:number):DurakCard[] {
  const ranks = size===24 ? [9,10,11,12,13,14] : size===36 ? [6,7,8,9,10,11,12,13,14] : [2,3,4,5,6,7,8,9,10,11,12,13,14];
  const suits=[{id:"spades",symbol:"♠"},{id:"hearts",symbol:"♥"},{id:"diamonds",symbol:"♦"},{id:"clubs",symbol:"♣"}];
  const labels:Record<number,string>={11:"J",12:"Q",13:"K",14:"A"};
  return suits.flatMap(s=>ranks.map(rank=>({id:s.id+"-"+rank,rank,power:rank,label:labels[rank]||String(rank),suit:s.id,symbol:s.symbol})));
}
function shuffleDurakDeck(cards:DurakCard[]):DurakCard[] {
  const out=[...cards];
  for(let i=out.length-1;i>0;i--){const n=new Uint32Array(1);crypto.getRandomValues(n);const j=n[0]%(i+1);[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
function activePlayers(state:any){return state.players.filter((p:any)=>!p.out);}
function nextActivePlayer(state:any,id:string):string {
  const players=state.players; const start=players.findIndex((p:any)=>String(p.telegramId)===String(id));
  for(let step=1;step<=players.length;step++){const p=players[(start+step+players.length)%players.length];if(!p.out)return String(p.telegramId);}
  return String(id);
}
function firstActiveFrom(state:any,id:string):string {
  const p=state.players.find((x:any)=>String(x.telegramId)===String(id));
  return p&&!p.out?String(id):nextActivePlayer(state,id);
}
function removeDurakCard(hand:DurakCard[],cardId:string):DurakCard {
  const i=hand.findIndex(c=>c.id===cardId);if(i<0)throw new Error("Этой карты нет в твоей руке.");
  return hand.splice(i,1)[0];
}
function allDurakCovered(state:any){return state.attack.length>0&&state.attack.every((x:any)=>!!x.cover);}
function canBeatDurak(attack:DurakCard,defense:DurakCard,trumpSuit:string){
  return (defense.suit===attack.suit&&defense.rank>attack.rank)||(defense.suit===trumpSuit&&attack.suit!==trumpSuit);
}
function refillDurakHands(state:any,attackerId:string,defenderId:string){
  const players=state.players;const attackerIndex=players.findIndex((p:any)=>String(p.telegramId)===String(attackerId));
  const defenderIndex=players.findIndex((p:any)=>String(p.telegramId)===String(defenderId));
  const afterAttacker=players.slice(attackerIndex+1).concat(players.slice(0,attackerIndex));
  const order=[players[attackerIndex],...afterAttacker.filter((p:any)=>String(p.telegramId)!==String(defenderId))];
  if(defenderIndex>=0)order.push(players[defenderIndex]);
  for(const p of order){if(!p||p.out)continue;const id=String(p.telegramId);while(state.hands[id].length<6&&state.drawPile.length>0)state.hands[id].push(state.drawPile.pop());}
}
function checkDurakFinish(state:any){
  if(state.drawPile.length>0)return;
  for(const p of state.players){if(state.hands[String(p.telegramId)].length===0)p.out=true;}
  const alive=activePlayers(state);
  if(alive.length<=1){
    state.status="completed";
    state.loserId=alive[0]?String(alive[0].telegramId):String(state.defenderId||state.players[state.players.length-1]?.telegramId);
    state.winnerIds=state.players.filter((p:any)=>String(p.telegramId)!==state.loserId).map((p:any)=>String(p.telegramId));
  }
}
function settleDurakSuccess(state:any){
  const oldDefender=String(state.defenderId),oldAttacker=String(state.attackerId);
  for(const entry of state.attack){state.discard.push(entry.attack);if(entry.cover)state.discard.push(entry.cover);}
  state.attack=[];state.passed=[];state.attackClosed=false;state.takeRequested=false;
  refillDurakHands(state,oldAttacker,oldDefender);checkDurakFinish(state);
  if(state.status==="completed")return;
  state.attackerId=firstActiveFrom(state,oldDefender);
  state.defenderId=nextActivePlayer(state,state.attackerId);
  state.defenderHandLimit=state.hands[state.defenderId].length;
  state.turnId=state.attackerId;state.phase="attack";state.round+=1;
}
function settleDurakTake(state:any){
  const oldDefender=String(state.defenderId);
  for(const entry of state.attack){state.hands[oldDefender].push(entry.attack);if(entry.cover)state.hands[oldDefender].push(entry.cover);}
  state.attack=[];state.passed=[];state.attackClosed=false;state.takeRequested=false;
  refillDurakHands(state,String(state.attackerId),oldDefender);checkDurakFinish(state);
  if(state.status==="completed")return;
  state.attackerId=nextActivePlayer(state,oldDefender);
  state.defenderId=nextActivePlayer(state,state.attackerId);
  state.defenderHandLimit=state.hands[state.defenderId].length;
  state.turnId=state.attackerId;state.phase="attack";state.round+=1;
}

// Server-owned turn clock; the client countdown is display-only.
const DURAK_TURN_MS=30_000;
function setDurakTurnClock(state:any){
  if(state.status!=="playing"){state.turnStartedAt=null;state.turnDeadlineAt=null;return;}
  const now=Date.now();state.turnStartedAt=new Date(now).toISOString();state.turnDeadlineAt=new Date(now+DURAK_TURN_MS).toISOString();
}
function firstPendingAttacker(state:any,fromId:string,includeCurrent=false):string|null{
  const eligible=activePlayers(state).filter((p:any)=>String(p.telegramId)!==String(state.defenderId));
  if(!eligible.length)return null;
  let start=eligible.findIndex((p:any)=>String(p.telegramId)===String(fromId));
  if(start<0)start=eligible.findIndex((p:any)=>String(p.telegramId)===String(state.attackerId));
  if(start<0)start=0;
  for(let step=includeCurrent?0:1;step<=eligible.length;step++){
    const p=eligible[(start+step)%eligible.length];
    if(p&&!((state.passed||[]).includes(String(p.telegramId))))return String(p.telegramId);
  }
  return null;
}
function applyDurakAction(state:any,actor:string,action:string,payload:any={},automatic=false) {
  if(state.status!=="playing")throw new Error("Партия уже завершена.");
  const player=state.players.find((p:any)=>String(p.telegramId)===actor);
  if(!player||player.out)throw new Error("Ты не можешь сделать ход в этой партии.");
  if(String(state.turnId)!==actor)throw new Error("Сейчас ход другого игрока.");
  const hand:DurakCard[]=state.hands[actor];const defender=String(state.defenderId);let takeResolvedBy:string|null=null;
  if(action==="attack") {
    if(actor!==String(state.attackerId)||state.attack.length!==0)throw new Error("Сейчас нельзя начинать атаку.");
    const card=removeDurakCard(hand,String(payload.cardId||""));
    state.attack.push({attack:card,cover:null,by:actor});state.phase="defend";state.turnId=defender;
  } else if(action==="cover") {
    if(actor!==defender)throw new Error("Сейчас отбивается другой игрок.");
    const index=state.attack.findIndex((x:any)=>!x.cover);const entry=state.attack[index];
    if(state.takeRequested)throw new Error("Ты уже решил взять карты.");
    if(!entry)throw new Error("Все карты уже отбиты.");
    const card=hand.find(c=>c.id===String(payload.cardId||""));if(!card)throw new Error("Этой карты нет в твоей руке.");
    if(!canBeatDurak(entry.attack,card,state.trumpSuit))throw new Error("Этой картой нельзя отбиться.");
    removeDurakCard(hand,card.id);entry.cover=card;
    const pending=firstPendingAttacker(state,String(state.lastAction?.by||state.attackerId),true);
    if(pending){state.turnId=pending;state.attackClosed=false;}
    else if(allDurakCovered(state)){settleDurakSuccess(state);}
    else{state.attackClosed=true;state.turnId=defender;}
    state.phase=state.attack.length===0?"attack":"defend";
  } else if(action==="throw_in") {
    if(actor===defender||state.attack.length===0)throw new Error("Сейчас нельзя подкинуть карту.");
    if(state.attackClosed||state.passed?.includes(actor))throw new Error("Ты уже завершил подкидывание в этом ходе.");
    if(state.attack.length>=Math.min(6,Number(state.defenderHandLimit??state.hands[defender].length)))throw new Error("Больше карт подкинуть нельзя.");
    const card=hand.find(c=>c.id===String(payload.cardId||""));if(!card)throw new Error("Этой карты нет в твоей руке.");
    const ranks=new Set(state.attack.flatMap((x:any)=>[x.attack.rank,x.cover?.rank].filter(Boolean)));
    if(!ranks.has(card.rank))throw new Error("Подкинуть можно только карту совпадающего достоинства.");
    removeDurakCard(hand,card.id);state.attack.push({attack:card,cover:null,by:actor});state.phase=state.takeRequested?"take":"defend";
    if(state.takeRequested){state.turnId=actor;}else state.turnId=defender;
  } else if(action==="pass") {
    if(actor===defender||state.attack.length===0)throw new Error("Сейчас нельзя пасовать.");
    if(!Array.isArray(state.passed))state.passed=[];
    if(state.passed.includes(actor))throw new Error("Ты уже завершил подкидывание.");
    state.passed.push(actor);
    const next=firstPendingAttacker(state,actor,false);
    if(next){state.turnId=next;}
    else if(state.takeRequested){takeResolvedBy=defender;settleDurakTake(state);}
    else if(allDurakCovered(state)){settleDurakSuccess(state);}
    else{state.attackClosed=true;state.turnId=defender;}
  } else if(action==="finish_attack") {
    if(actor!==String(state.attackerId)||state.attack.length===0)throw new Error("Ты не можешь завершить эту атаку.");
    if(!allDurakCovered(state))throw new Error("Сначала нужно отбить все карты или забрать их.");
    const eligible=activePlayers(state).filter((p:any)=>String(p.telegramId)!==defender);
    if(eligible.length>1&&!state.attackClosed)throw new Error("Сначала дождись возможности подкинуть остальных игроков.");
    settleDurakSuccess(state);
  } else if(action==="take") {
    if(actor!==defender||state.attack.length===0||state.takeRequested)throw new Error("Сейчас нельзя забрать карты.");
    if(allDurakCovered(state))throw new Error("Все карты уже отбиты — забрать их нельзя.");
    state.takeRequested=true;state.attackClosed=false;state.phase="take";
    const next=firstPendingAttacker(state,String(state.lastAction?.by||state.attackerId),true);
    if(next)state.turnId=next;else{takeResolvedBy=defender;settleDurakTake(state);}
  } else if(action==="transfer") {
    if(state.mode!=="Переводной"||actor!==defender||state.attack.length===0)throw new Error("Перевод сейчас невозможен.");
    if(state.attack.some((x:any)=>x.cover))throw new Error("Перевод возможен до первого отбивания.");
    const card=hand.find(c=>c.id===String(payload.cardId||""));if(!card)throw new Error("Этой карты нет в твоей руке.");
    const ranks=new Set(state.attack.map((x:any)=>x.attack.rank));
    if(!ranks.has(card.rank))throw new Error("Для перевода нужна карта того же достоинства.");
    const nextDefender=nextActivePlayer(state,defender);
    if(state.hands[nextDefender].length<state.attack.length+1)throw new Error("У следующего игрока недостаточно карт для перевода.");
    removeDurakCard(hand,card.id);state.attack.push({attack:card,cover:null,by:actor});state.attackerId=actor;state.defenderId=nextDefender;state.defenderHandLimit=state.hands[nextDefender].length;state.turnId=nextDefender;state.phase="defend";state.passed=[];state.attackClosed=false;
  } else {throw new Error("Неизвестное игровое действие.");}
  if(!automatic)state.timeoutStrikes={...(state.timeoutStrikes||{}),[actor]:0};
  state.lastAction={type:action,by:actor,at:new Date().toISOString(),automatic:Boolean(automatic),...(takeResolvedBy?{takeResolvedBy}: {})};
  setDurakTurnClock(state);
  return state;
}
function applyDurakTimeout(state:any){
  const actor=String(state.turnId||"");
  if(!actor||state.status!=="playing")return state;
  state.timeoutStrikes={...(state.timeoutStrikes||{}),[actor]:(Number(state.timeoutStrikes?.[actor])||0)+1};
  const strikes=Number(state.timeoutStrikes[actor]);
  if(strikes>=3){
    state.status="completed";state.loserId=actor;state.winnerIds=state.players.filter((p:any)=>String(p.telegramId)!==actor).map((p:any)=>String(p.telegramId));
    state.lastAction={type:"timeout_forfeit",by:actor,at:new Date().toISOString(),automatic:true,strikes};
    setDurakTurnClock(state);return state;
  }
  if(actor===String(state.defenderId)&&state.attack.length>0&&!allDurakCovered(state)&&!state.takeRequested){
    const next=applyDurakAction(state,actor,"take",{},true);next.lastAction.strikes=strikes;return next;
  }
  if(actor!==String(state.defenderId)&&state.attack.length>0){
    const next=applyDurakAction(state,actor,"pass",{},true);next.lastAction.strikes=strikes;return next;
  }
  state.lastAction={type:"timeout_warning",by:actor,at:new Date().toISOString(),automatic:true,strikes};
  setDurakTurnClock(state);
  return state;
}
async function advanceExpiredDurakTurn(db:any,tableId:string,session:any){
  let current=session;
  if(current.state?.status==="playing"){
    const state=current.state;let normalized=false;
    if(!state.timeoutStrikes){state.timeoutStrikes={};normalized=true;}
    if(state.takeRequested===undefined){state.takeRequested=false;normalized=true;}
    if(!Array.isArray(state.passed)){state.passed=[];normalized=true;}
    if(!Array.isArray(state.attack)){state.attack=[];normalized=true;}
    if(state.attack.length===0){
      if(String(state.turnId)!==String(state.attackerId)){state.turnId=String(state.attackerId);normalized=true;}
      if(state.phase!=="attack"){state.phase="attack";normalized=true;}
    }else if(state.takeRequested){
      if(state.phase!=="take"){state.phase="take";normalized=true;}
      if(String(state.turnId)===String(state.defenderId)){
        const pending=firstPendingAttacker(state,String(state.lastAction?.by||state.attackerId),true);
        if(pending){state.turnId=pending;normalized=true;}else{settleDurakTake(state);normalized=true;}
      }
    }else if(allDurakCovered(state)){
      if(state.phase!=="defend"){state.phase="defend";normalized=true;}
      const pending=firstPendingAttacker(state,String(state.lastAction?.by||state.attackerId),true);
      if(pending){if(String(state.turnId)!==pending){state.turnId=pending;normalized=true;}}
      else{settleDurakSuccess(state);normalized=true;}
    }else{
      if(state.phase!=="defend"){state.phase="defend";normalized=true;}
      if(String(state.turnId)!==String(state.defenderId)){state.turnId=String(state.defenderId);normalized=true;}
    }
    if(!state.turnDeadlineAt){setDurakTurnClock(state);normalized=true;}
    if(normalized){
      const actor=Number(state.turnId||current.state.turnId);
      const {data:version,error}=await db.rpc("fm_save_game_state",{
        p_table:tableId,p_player:actor,p_expected_version:Number(current.version),p_state:state,p_action:"state_normalized",p_payload:{system:true}
      });
      if(error){
        if(String(error.message||"").includes("STALE_GAME_STATE")){
          const {data:fresh,error:freshError}=await db.from("game_sessions").select("version,state").eq("table_id",tableId).single();
          if(freshError)throw freshError;current=fresh;
        }else throw error;
      }else current={version:Number(version??Number(current.version)+1),state};
    }
  }
  const deadline=current.state?.turnDeadlineAt?new Date(current.state.turnDeadlineAt).getTime():0;
  if(!deadline||Date.now()<deadline||current.state?.status!=="playing")return current;
  const nextState=applyDurakTimeout(current.state);
  const eventAction=String(nextState.lastAction?.type||"timeout");
  const {data:version,error}=await db.rpc("fm_save_game_state",{
    p_table:tableId,p_player:Number(current.state.turnId),p_expected_version:Number(current.version),p_state:nextState,p_action:eventAction,p_payload:{automatic:true,strikes:nextState.lastAction?.strikes||0,...(nextState.lastAction?.takeResolvedBy?{takeResolvedBy:nextState.lastAction.takeResolvedBy}:{})}
  });
  if(error){
    if(String(error.message||"").includes("STALE_GAME_STATE")){
      const {data:fresh,error:freshError}=await db.from("game_sessions").select("version,state").eq("table_id",tableId).single();
      if(freshError)throw freshError;return fresh;
    }
    throw error;
  }
  return {version:Number(version??Number(current.version)+1),state:nextState};
}
function publicDurakState(state:any,viewer:string,version:number) {
  return {tableId:state.tableId,version,status:state.status,mode:state.mode,deckSize:state.deckSize,
    players:state.players.map((p:any)=>({...p,cardCount:state.hands[String(p.telegramId)]?.length||0,handCount:state.hands[String(p.telegramId)]?.length||0})),
    myHand:state.hands[viewer]||[],yourHand:state.hands[viewer]||[],drawCount:state.drawPile.length,trumpCard:state.trumpCard,trumpSuit:state.trumpSuit,
    attackerId:state.attackerId,defenderId:state.defenderId,turnId:state.turnId,phase:state.phase,attackClosed:Boolean(state.attackClosed),passed:state.passed||[],attackLimit:Math.min(6,Number(state.defenderHandLimit??0)),maxAttackCards:Math.min(6,Number(state.defenderHandLimit??0)),
    attack:state.attack.map((x:any)=>({attack:x.attack,cover:x.cover,defense:x.cover,by:x.by})),
    takeRequested:Boolean(state.takeRequested),discardCount:state.discard.length,round:state.round,loserId:state.loserId||null,winnerIds:state.winnerIds||[],lastAction:state.lastAction||null,
    turnStartedAt:state.turnStartedAt||null,turnDeadlineAt:state.turnDeadlineAt||null,timeoutStrikes:state.timeoutStrikes||{}};
}
Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:corsHeaders});
  if(req.method!=="POST") return response({error:"Метод не поддерживается."},405);
  try {
    const botToken=Deno.env.get("TELEGRAM_BOT_TOKEN");
    const supabaseUrl=Deno.env.get("SUPABASE_URL");
    const secretKeys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}");
    const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||secretKeys.default;
    if(!botToken) return response({error:"Не настроен секрет TELEGRAM_BOT_TOKEN."},503);
    if(!supabaseUrl||!serviceKey) return response({error:"Не настроены серверные ключи базы."},503);
    const body=await req.json();
    const telegramUser=await verifyInitData(String(body.initData||""),botToken);
    const db=createClient(supabaseUrl,serviceKey,{auth:{persistSession:false}});
    const telegramId=Number(telegramUser.id);
    const action=String(body.action||"auth");

    if(action==="nickname") {
      const nickname=String(body.nickname||"").trim();
      if(!/^[a-zA-Z0-9]{4,8}$/.test(nickname)) return response({error:"Ник должен содержать 4–8 латинских букв или цифр."},400);
      const {data:existing,error:existingError}=await db.from("players").select("nickname").eq("telegram_id",telegramId).single();
      if(existingError) throw existingError;
      const {error:changeError}=await db.rpc("fm_change_nickname",{p_telegram_id:telegramId,p_nickname:nickname});
      if(changeError) {
        if(changeError.code==="23505") return response({error:"Этот ник уже занят. Выбери другой."},409);
        if(String(changeError.message||"").includes("50 ₽")) return response({error:"Для смены игрового имени нужно 50 ₽. Недостаточно средств."},400);
        throw changeError;
      }
      const {data,error}=await db.from("players").select("telegram_id,telegram_username,first_name,last_name,photo_url,nickname,balance_rub").eq("telegram_id",telegramId).single();
      if(error) throw error;
      const unlimitedBalance=await hasUnlimitedBalance(db,telegramId);
      return response({user:publicPlayer(data,unlimitedBalance),charged:Boolean(existing.nickname&&existing.nickname!==nickname)});
    }

    if(action==="presence") {
      const online=await markOnline(db,telegramId);
      return response({online});
    }

    if(action==="lobby") {
      const online=await markOnline(db,telegramId);
      const {data,error}=await db.from("game_tables")
        .select("id,host_telegram_id,stake_rub,game_mode,deck_size,max_players,is_private,created_at,game_table_players(count)")
        .eq("status","open").eq("is_private",false).order("created_at",{ascending:false}).limit(100);
      if(error) throw error;
      const tables=(data||[]).map((table:any)=>({
        id:table.id,hostTelegramId:String(table.host_telegram_id),stakeRub:Number(table.stake_rub),
        mode:table.game_mode,deck:table.deck_size,maxPlayers:table.max_players,
        players:Number(table.game_table_players?.[0]?.count??1),createdAt:table.created_at
      }));
      return response({online,tables});
    }

    if(action==="start_game"||action==="game_start") {
      const tableId=String(body.tableId||"");
      const {data:table,error:tableError}=await db.from("game_tables").select("id,host_telegram_id,game_mode,deck_size,status").eq("id",tableId).single();
      if(tableError) throw tableError;
      const {data:members,error:membersError}=await db.from("game_table_players")
        .select("seat,telegram_id,players(telegram_id,nickname,first_name,photo_url)")
        .eq("table_id",tableId).order("seat");
      if(membersError) throw membersError;
      if((members||[]).length<2) throw new Error("Для начала партии нужны минимум два игрока.");
      const players=(members||[]).map((m:any)=>({telegramId:String(m.telegram_id),nickname:m.players?.nickname||m.players?.first_name||"Игрок",photoUrl:m.players?.photo_url||null,seat:m.seat,out:false}));
      const deck=shuffleDurakDeck(createDurakDeck(Number(table.deck_size)));
      const trumpCard=deck[0];
      const hands:Record<string,DurakCard[]>={};for(const p of players)hands[p.telegramId]=[];
      for(let round=0;round<6;round++)for(const p of players)hands[p.telegramId].push(deck.pop()!);
      let attacker=players[0].telegramId;let lowest=Infinity;
      for(const p of players){const trumps=hands[p.telegramId].filter(c=>c.suit===trumpCard.suit).sort((a,b)=>a.rank-b.rank);if(trumps.length&&trumps[0].rank<lowest){lowest=trumps[0].rank;attacker=p.telegramId;}}
      const defender=players[(players.findIndex(p=>p.telegramId===attacker)+1)%players.length].telegramId;
      const state={tableId,mode:table.game_mode,deckSize:Number(table.deck_size),players,hands,drawPile:deck,trumpCard,trumpSuit:trumpCard.suit,defenderHandLimit:hands[defender].length,
        attack:[],discard:[],attackerId:attacker,defenderId:defender,turnId:attacker,phase:"attack",passed:[],takeRequested:false,round:1,status:"playing",loserId:null,winnerIds:[],timeoutStrikes:{}};
      setDurakTurnClock(state);
      const {data:version,error}=await db.rpc("fm_start_game",{p_table:tableId,p_host:telegramId,p_state:state});
      if(error) throw error;
      return response({game:publicDurakState(state,String(telegramId),Number(version??0)),version:Number(version??0)});
    }

    if(action==="get_game"||action==="game_state") {
      const tableId=String(body.tableId||"");
      const {data:membership,error:membershipError}=await db.from("game_table_players").select("table_id")
        .eq("table_id",tableId).eq("telegram_id",telegramId).maybeSingle();
      if(membershipError) throw membershipError;
      if(!membership) return response({error:"Ты не состоишь за этим столом."},403);
      const {data:session,error}=await db.from("game_sessions").select("version,state").eq("table_id",tableId).single();
      if(error) throw error;
      const current=await advanceExpiredDurakTurn(db,tableId,session);
      if(current.state?.status==="completed") await awardCompletedGame(db,tableId,current.state);
      return response({game:publicDurakState(current.state,String(telegramId),Number(current.version)),version:Number(current.version)});
    }

    if(action==="game_action") {
      const tableId=String(body.tableId||"");let gameAction=String(body.gameAction||"");if(gameAction==="defend")gameAction="cover";const payload=body.payload||{cardId:body.cardId};
      const {data:membership,error:membershipError}=await db.from("game_table_players").select("table_id")
        .eq("table_id",tableId).eq("telegram_id",telegramId).maybeSingle();
      if(membershipError) throw membershipError;
      if(!membership) return response({error:"Ты не состоишь за этим столом."},403);
      const {data:session,error:sessionError}=await db.from("game_sessions").select("version,state").eq("table_id",tableId).single();
      if(sessionError) throw sessionError;
      const current=await advanceExpiredDurakTurn(db,tableId,session);
      if(Number(current.version)!==Number(session.version))return response({error:"Время хода истекло. Обновляем состояние партии.",stale:true},409);
      const nextState=applyDurakAction(current.state,String(telegramId),gameAction,payload);
      const nextVersion=Number(current.version)+1;
      const {data:version,error:saveError}=await db.rpc("fm_save_game_state",{
        p_table:tableId,p_player:telegramId,p_expected_version:Number(current.version),p_state:nextState,p_action:gameAction,p_payload:{...payload,...(nextState.lastAction?.takeResolvedBy?{takeResolvedBy:nextState.lastAction.takeResolvedBy}:{})}
      });
      if(saveError){if(String(saveError.message||"").includes("STALE_GAME_STATE"))return response({error:"Партия обновилась. Синхронизируем карты — повтори ход.",stale:true},409);throw saveError;}
      if(nextState.status==="completed") await awardCompletedGame(db,tableId,nextState);
      return response({game:publicDurakState(nextState,String(telegramId),Number(version??nextVersion)),version:Number(version??nextVersion)});
    }


    if(action==="game_log") {
      const tableId=String(body.tableId||"");
      const {data:membership,error:membershipError}=await db.from("game_table_players").select("table_id")
        .eq("table_id",tableId).eq("telegram_id",telegramId).maybeSingle();
      if(membershipError) throw membershipError;
      if(!membership) return response({error:"Ты не состоишь за этим столом."},403);
      const {data:events,error}=await db.from("game_events")
        .select("id,version,actor_telegram_id,action,payload,created_at")
        .eq("table_id",tableId).order("version",{ascending:false}).limit(100);
      if(error) throw error;
      const ids=[...new Set((events||[]).map((row:any)=>String(row.actor_telegram_id)).filter(Boolean))];
      const {data:players,error:playersError}=ids.length?await db.from("players").select("telegram_id,nickname,first_name").in("telegram_id",ids):{data:[],error:null};
      if(playersError) throw playersError;
      const names=new Map((players||[]).map((p:any)=>[String(p.telegram_id),p.nickname||p.first_name||"Игрок"]));
      const labels:Record<string,string>={start:"Началась партия",attack:"Начал атаку",cover:"Покрыл карту",throw_in:"Подкинул карту",transfer:"Перевёл атаку",take:"Взял карты",finish_attack:"Завершил атаку — бито",pass:"Завершил подкидывание",timeout_warning:"Пропустил ход — предупреждение",timeout_forfeit:"Поражение: время хода истекло",state_normalized:"Состояние партии синхронизировано"};
      const suitSymbols:Record<string,string>={hearts:"♥",diamonds:"♦",clubs:"♣",spades:"♠"};const rankLabels:Record<string,string>={"11":"J","12":"Q","13":"K","14":"A"};
      return response({events:[...(events||[])].reverse().filter((row:any)=>row.action!=="state_normalized").map((row:any)=>{const [suit,rank]=String(row.payload?.cardId||"").split("-");const cardName=rank?(rankLabels[rank]||rank)+(suitSymbols[suit]||""):"";const base=row.payload?.automatic&&row.action==="take"?"Время вышло — карты взяты":row.payload?.automatic&&row.action==="pass"?"Время вышло — пас":labels[row.action]||row.action;return {...row,id:String(row.id),actor_telegram_id:String(row.actor_telegram_id),nickname:names.get(String(row.actor_telegram_id))||"Игрок",label:cardName&&["attack","cover","throw_in","transfer"].includes(row.action)?`${base}: ${cardName}`:base};})});
    }

    if(action==="voice_send"||action==="voice_poll") {
      const tableId=String(body.tableId||"");
      const {data:membership,error:membershipError}=await db.from("game_table_players")
        .select("table_id").eq("table_id",tableId).eq("telegram_id",telegramId).maybeSingle();
      if(membershipError) throw membershipError;
      if(!membership) return response({error:"Ты не состоишь за этим столом."},403);
      if(action==="voice_send") {
        const toTelegramId=String(body.toTelegramId||"");
        const signalType=String(body.signalType||"");
        const payload=body.payload||{};
        if(!/^[0-9]{1,20}$/.test(toTelegramId)||toTelegramId===String(telegramId)) return response({error:"Некорректный получатель голосового сигнала."},400);
        if(!["offer","answer","candidate"].includes(signalType)) return response({error:"Неизвестный тип голосового сигнала."},400);
        if(JSON.stringify(payload).length>12000) return response({error:"Голосовой сигнал слишком большой."},413);
        const {data:recipient,error:recipientError}=await db.from("game_table_players")
          .select("table_id").eq("table_id",tableId).eq("telegram_id",toTelegramId).maybeSingle();
        if(recipientError) throw recipientError;
        if(!recipient) return response({error:"Получатель не находится за этим столом."},404);
        const {data,error}=await db.from("game_voice_signals")
          .insert({table_id:tableId,from_telegram_id:telegramId,to_telegram_id:toTelegramId,signal_type:signalType,payload})
          .select("id").single();
        if(error) throw error;
        return response({signalId:String(data.id)});
      }
      const since=Math.max(0,Number(body.since||0));
      const cutoff=new Date(Date.now()-120000).toISOString();
      const {data,error}=await db.from("game_voice_signals")
        .select("id,from_telegram_id,signal_type,payload,created_at")
        .eq("table_id",tableId).eq("to_telegram_id",telegramId)
        .gt("id",since).gt("created_at",cutoff).order("id",{ascending:true}).limit(100);
      if(error) throw error;
      return response({signals:(data||[]).map((signal:any)=>({...signal,id:String(signal.id),fromTelegramId:String(signal.from_telegram_id),type:signal.signal_type}))});
    }


    if(action==="level") {
      const {data:player,error:playerError}=await db.from("players").select("experience_points,shards,free_name_changes,balance_rub").eq("telegram_id",telegramId).single();
      if(playerError) throw playerError;
      const {data:unlocks,error:unlockError}=await db.from("player_unlocks").select("unlock_key,unlocked_at").eq("telegram_id",telegramId);
      if(unlockError) throw unlockError;
      const xp=Number(player.experience_points||0), level=levelFromXp(xp);
      const currentThreshold=level===30?11020:(100*(level-1)+10*(level-2)*(level-1));
      const nextThreshold=level===30?11020:(100*level+10*(level-1)*level);
      return response({level,xp,shards:Number(player.shards||0),freeNameChanges:Number(player.free_name_changes||0),balanceRub:Number(player.balance_rub||0),currentThreshold,nextThreshold,
        progress:level===30?1:Math.max(0,Math.min(1,(xp-currentThreshold)/(nextThreshold-currentThreshold))),
        unlocks:(unlocks||[]).map((item:any)=>item.unlock_key)});
    }

    if(action==="stats") {
      const [winsQuery,lossesQuery,historyQuery]=await Promise.all([
        db.from("game_results").select("id",{count:"exact",head:true}).eq("telegram_id",telegramId).eq("result","win"),
        db.from("game_results").select("id",{count:"exact",head:true}).eq("telegram_id",telegramId).eq("result","loss"),
        db.from("game_results").select("table_id,result,stake_rub,game_mode,deck_size,players_count,rounds,created_at")
          .eq("telegram_id",telegramId).in("result",["win","loss"]).order("created_at",{ascending:false}).limit(50)
      ]);
      if(winsQuery.error)throw winsQuery.error;if(lossesQuery.error)throw lossesQuery.error;if(historyQuery.error)throw historyQuery.error;
      const wins=Number(winsQuery.count||0),losses=Number(lossesQuery.count||0);
      const matches=wins+losses;
      return response({stats:{wins,losses,matches,winRate:matches?Math.round(wins/matches*100):0},history:historyQuery.data||[]});
    }

    if(action==="chat_history"||action==="chat_send") {
      const tableId=String(body.tableId||"");
      const {data:membership,error:membershipError}=await db.from("game_table_players")
        .select("table_id").eq("table_id",tableId).eq("telegram_id",telegramId).maybeSingle();
      if(membershipError) throw membershipError;
      if(!membership) return response({error:"Ты не состоишь за этим столом."},403);
      if(action==="chat_send") {
        const message=String(body.message||"").trim();
        if(!message||message.length>500) return response({error:"Сообщение должно содержать от 1 до 500 символов."},400);
        const {data,error}=await db.from("game_chat_messages")
          .insert({table_id:tableId,telegram_id:telegramId,message})
          .select("id,telegram_id,message,created_at").single();
        if(error) throw error;
        const {data:player}=await db.from("players").select("nickname,first_name").eq("telegram_id",telegramId).single();
        return response({message:{...data,nickname:player?.nickname||player?.first_name||"Игрок"}});
      }
      const {data,error}=await db.from("game_chat_messages")
        .select("id,telegram_id,message,created_at")
        .eq("table_id",tableId).order("id",{ascending:false}).limit(50);
      if(error) throw error;
      const ids=[...new Set((data||[]).map((row:any)=>String(row.telegram_id)))];
      if(ids.length===0) return response({messages:[]});
      const {data:players,error:playersError}=await db.from("players").select("telegram_id,nickname,first_name").in("telegram_id",ids);
      if(playersError) throw playersError;
      const names=new Map((players||[]).map((player:any)=>[String(player.telegram_id),player.nickname||player.first_name||"Игрок"]));
      const messages=(data||[]).reverse().map((row:any)=>({...row,telegram_id:String(row.telegram_id),nickname:names.get(String(row.telegram_id))||"Игрок"}));
      return response({messages});
    }

    if(action==="leave_table") {
      const {data:result,error}=await db.rpc("fm_leave_table",{p_table:String(body.tableId||""),p_player:telegramId});
      if(error) throw error;
      return response({left:Boolean(result)});
    }

    if(action==="join_private") {
      const inviteCode=String(body.code||"");
      if(!/^[0-9]{4}$/.test(inviteCode)) return response({error:"Введи код из четырёх цифр."},400);
      const {data:table,error:tableError}=await db.from("game_tables").select("id")
        .eq("invite_code",inviteCode).eq("is_private",true).eq("status","open").maybeSingle();
      if(tableError) throw tableError;
      if(!table) return response({error:"Приватный стол с таким кодом не найден."},404);
      const {data:joined,error:joinError}=await db.rpc("fm_join_table",{p_table:table.id,p_player:telegramId,p_code:inviteCode});
      if(joinError) throw joinError;
      return response({tableId:table.id,join:joined});
    }

    if(action==="table_details") {
      const tableId=String(body.tableId||"");
      const {data:membership,error:membershipError}=await db.from("game_table_players")
        .select("table_id").eq("table_id",tableId).eq("telegram_id",telegramId).maybeSingle();
      if(membershipError) throw membershipError;
      if(!membership) return response({error:"Ты не состоишь за этим столом."},403);
      const {data:table,error:tableError}=await db.from("game_tables")
        .select("id,host_telegram_id,stake_rub,game_mode,deck_size,max_players,is_private,invite_code,status,created_at")
        .eq("id",tableId).single();
      if(tableError) throw tableError;
      const {data:members,error:membersError}=await db.from("game_table_players")
        .select("seat,telegram_id,players(telegram_id,nickname,first_name,photo_url)")
        .eq("table_id",tableId).order("seat");
      if(membersError) throw membersError;
      return response({table:{id:table.id,hostTelegramId:String(table.host_telegram_id),stakeRub:Number(table.stake_rub),
        mode:table.game_mode,deck:table.deck_size,maxPlayers:table.max_players,isPrivate:table.is_private,inviteCode:String(table.host_telegram_id)===String(telegramId)?table.invite_code:null,status:table.status,
        players:(members||[]).map((m:any)=>({seat:m.seat,telegramId:String(m.telegram_id),nickname:m.players?.nickname||m.players?.first_name||"Игрок",photoUrl:m.players?.photo_url||null}))}});
    }

    if(action==="create_table") {
      const settings=body.settings||{};
      const stake=Number(settings.stake), deck=Number(settings.deck), players=Number(settings.players);
      const {data,error}=await db.rpc("fm_create_table",{
        p_host:telegramId,p_stake:stake,p_mode:String(settings.mode||""),
        p_deck:deck,p_max_players:players,p_private:Boolean(settings.privateRoom),
        p_code:settings.privateRoom?String(settings.code||""):null
      });
      if(error) throw error;
      return response({tableId:data});
    }

    if(action==="join_table") {
      const {data,error}=await db.rpc("fm_join_table",{
        p_table:String(body.tableId||""),p_player:telegramId,p_code:body.code?String(body.code):null
      });
      if(error) throw error;
      return response({join:data});
    }

    const {data,error}=await db.from("players").upsert({
      telegram_id:telegramId,telegram_username:telegramUser.username||null,
      first_name:telegramUser.first_name||"",last_name:telegramUser.last_name||null,
      photo_url:telegramUser.photo_url||null,updated_at:new Date().toISOString()
    },{onConflict:"telegram_id"})
      .select("telegram_id,telegram_username,first_name,last_name,photo_url,nickname,balance_rub").single();
    if(error) throw error;
    const unlimitedBalance=await hasUnlimitedBalance(db,telegramId);
    const online=await markOnline(db,telegramId);
    return response({user:publicPlayer(data,unlimitedBalance),online});
  } catch(error) {
    const message=error instanceof Error?error.message:(typeof error==="object"&&error!==null&&"message" in error?String((error as {message:unknown}).message):"Внутренняя ошибка сервера.");
    const authError=/Telegram|подпись|Данные/.test(message);
    console.error("telegram-api:",message);
    return response({error:message},authError?401:500);
  }
});
