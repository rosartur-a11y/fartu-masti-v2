import { createGameState, applyGameAction, publicGameState } from "./game-engine.ts";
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
function publicPlayer(row: Record<string,unknown>) {
  return {telegramId:String(row.telegram_id),telegramUsername:row.telegram_username,firstName:row.first_name,lastName:row.last_name,photoUrl:row.photo_url,nickname:row.nickname,balanceRub:Number(row.balance_rub??0)};
}
async function markOnline(db: ReturnType<typeof createClient>, telegramId: number) {
  const {error}=await db.from("player_presence").upsert({telegram_id:telegramId,last_seen_at:new Date().toISOString()});
  if(error) throw error;
  const cutoff=new Date(Date.now()-60_000).toISOString();
  const {count,error:countError}=await db.from("player_presence").select("telegram_id",{count:"exact",head:true}).gt("last_seen_at",cutoff);
  if(countError) throw countError;
  return count??0;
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
      const {data,error}=await db.from("players").update({nickname,updated_at:new Date().toISOString()})
        .eq("telegram_id",telegramId)
        .select("telegram_id,telegram_username,first_name,last_name,photo_url,nickname,balance_rub").single();
      if(error) {
        if(error.code==="23505") return response({error:"Этот ник уже занят. Выбери другой."},409);
        throw error;
      }
      return response({user:publicPlayer(data)});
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

    if(action==="game_start") {
      const tableId=String(body.tableId||"");
      const {data:table,error:tableError}=await db.from("game_tables")
        .select("id,host_telegram_id,game_mode,deck_size,status").eq("id",tableId).single();
      if(tableError) throw tableError;
      if(String(table.host_telegram_id)!==String(telegramId)) return response({error:"Начать партию может только создатель стола."},403);
      const {data:members,error:membersError}=await db.from("game_table_players")
        .select("seat,telegram_id").eq("table_id",tableId).order("seat");
      if(membersError) throw membersError;
      const state=createGameState(table.game_mode,Number(table.deck_size),(members||[]).map((m:any)=>({seat:Number(m.seat),telegramId:String(m.telegram_id)})));
      const {data:version,error}=await db.rpc("fm_start_game",{p_table:tableId,p_host:telegramId,p_state:state});
      if(error) throw error;
      return response({version,game:publicGameState(state,String(telegramId))});
    }

    if(action==="game_state") {
      const tableId=String(body.tableId||"");
      const {data:membership,error:membershipError}=await db.from("game_table_players")
        .select("table_id").eq("table_id",tableId).eq("telegram_id",telegramId).maybeSingle();
      if(membershipError) throw membershipError;
      if(!membership) return response({error:"Ты не состоишь за этим столом."},403);
      const {data:session,error}=await db.from("game_sessions").select("version,state").eq("table_id",tableId).single();
      if(error) throw error;
      return response({version:session.version,game:publicGameState(session.state,String(telegramId))});
    }

    if(action==="game_action") {
      const tableId=String(body.tableId||"");
      const {data:session,error}=await db.from("game_sessions").select("version,state").eq("table_id",tableId).single();
      if(error) throw error;
      const nextState=applyGameAction(session.state,String(telegramId),String(body.gameAction||""),body.cardId?String(body.cardId):undefined);
      const {data:version,error:saveError}=await db.rpc("fm_save_game_state",{
        p_table:tableId,p_player:telegramId,p_expected_version:Number(session.version),
        p_state:nextState,p_action:String(body.gameAction||""),p_payload:{cardId:body.cardId||null}
      });
      if(saveError) {
        if(String(saveError.message||"").includes("STALE_GAME_STATE")) return response({error:"Состояние партии обновилось. Обновляю стол.",stale:true},409);
        throw saveError;
      }
      return response({version,game:publicGameState(nextState,String(telegramId))});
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
    const online=await markOnline(db,telegramId);
    return response({user:publicPlayer(data),online});
  } catch(error) {
    const message=error instanceof Error?error.message:(typeof error==="object"&&error!==null&&"message" in error?String((error as {message:unknown}).message):"Внутренняя ошибка сервера.");
    const authError=/Telegram|подпись|Данные|профиль|Ник/.test(message);
    console.error("telegram-api:",message);
    return response({error:message},authError?401:500);
  }
});
