import express from 'express';
import cookieParser from 'cookie-parser';
import pg from 'pg';
import crypto from 'node:crypto';

const { Pool } = pg;
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const DATABASE_URL = process.env.DATABASE_URL;
const pool = DATABASE_URL ? new Pool({
  connectionString: DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
}) : null;
const SESSION_DAYS = 30;
const INIT_DATA_MAX_AGE_SECONDS = 24 * 60 * 60;

function safeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function verifyTelegramInitData(initData) {
  if (!BOT_TOKEN) throw new Error('TELEGRAM_BOT_TOKEN не настроен на сервере.');
  if (typeof initData !== 'string' || !initData || initData.length > 12000) throw new Error('Не переданы данные Telegram.');
  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) throw new Error('Некорректная подпись Telegram.');
  params.delete('hash');
  const dataCheckString = [...params.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([key,value]) => `${key}=${value}`).join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  if (!safeEqual(calculatedHash, receivedHash.toLowerCase())) throw new Error('Подпись Telegram не прошла проверку.');
  const authDate = Number(params.get('auth_date'));
  const now = Math.floor(Date.now()/1000);
  if (!Number.isFinite(authDate) || authDate > now + 60 || now - authDate > INIT_DATA_MAX_AGE_SECONDS) throw new Error('Данные Telegram устарели. Закрой и заново открой Mini App.');
  let telegramUser;
  try { telegramUser = JSON.parse(params.get('user') || 'null'); } catch { throw new Error('Не удалось прочитать профиль Telegram.'); }
  if (!telegramUser?.id || !Number.isSafeInteger(Number(telegramUser.id))) throw new Error('В Telegram-профиле отсутствует ID.');
  return telegramUser;
}

async function ensureSchema() {
  if (!pool) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS players (
      telegram_id BIGINT PRIMARY KEY,
      telegram_username TEXT,
      first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT NOT NULL DEFAULT '',
      photo_url TEXT,
      nickname VARCHAR(24),
      balance_rub BIGINT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS player_sessions (
      token_hash TEXT PRIMARY KEY,
      telegram_id BIGINT NOT NULL REFERENCES players(telegram_id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS player_sessions_expiry_idx ON player_sessions(expires_at);
  `);
}

function setSessionCookie(res, token) {
  res.cookie('fm_session', token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', path: '/', maxAge: SESSION_DAYS * 86400000
  });
}

function hashToken(token) { return crypto.createHash('sha256').update(token).digest('hex'); }

async function requireSession(req,res,next) {
  try {
    const token = req.cookies?.fm_session;
    if (!token) return res.status(401).json({error:'Сессия не найдена. Открой приложение через Telegram.'});
    const result = await pool.query(`
      SELECT p.telegram_id,p.telegram_username,p.first_name,p.last_name,p.photo_url,p.nickname,p.balance_rub
      FROM player_sessions s JOIN players p ON p.telegram_id=s.telegram_id
      WHERE s.token_hash=$1 AND s.expires_at>NOW()
    `,[hashToken(token)]);
    if (!result.rowCount) return res.status(401).json({error:'Сессия истекла. Перезапусти Mini App.'});
    req.player = result.rows[0]; next();
  } catch (error) { next(error); }
}

function publicPlayer(row) {
  return { telegramId: String(row.telegram_id), telegramUsername: row.telegram_username,
    firstName: row.first_name, lastName: row.last_name, photoUrl: row.photo_url,
    nickname: row.nickname, balanceRub: Number(row.balance_rub) };
}

app.post('/api/auth/telegram', async (req,res,next) => {
  try {
    if (!BOT_TOKEN) return res.status(503).json({error:'На сервере не настроен токен Telegram-бота.'});
    if (!pool) return res.status(503).json({error:'Серверная база данных ещё не подключена.'});
    const tg = verifyTelegramInitData(req.body?.initData);
    const saved = await pool.query(`
      INSERT INTO players (telegram_id,telegram_username,first_name,last_name,photo_url)
      VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT (telegram_id) DO UPDATE SET
        telegram_username=EXCLUDED.telegram_username,
        first_name=EXCLUDED.first_name,
        last_name=EXCLUDED.last_name,
        photo_url=EXCLUDED.photo_url,
        updated_at=NOW()
      RETURNING telegram_id,telegram_username,first_name,last_name,photo_url,nickname,balance_rub
    `,[String(tg.id),tg.username||null,tg.first_name||'',tg.last_name||'',tg.photo_url||null]);
    const token=crypto.randomBytes(32).toString('base64url');
    await pool.query('INSERT INTO player_sessions(token_hash,telegram_id,expires_at) VALUES($1,$2,NOW()+INTERVAL \'30 days\')',[hashToken(token),String(tg.id)]);
    setSessionCookie(res,token);
    res.json({user:publicPlayer(saved.rows[0])});
  } catch(error) { console.error('Telegram auth failed:', error.message); res.status(error.message?.includes('Telegram') || error.message?.includes('подпись') || error.message?.includes('Данные') || error.message?.includes('профиль') ? 401 : 500).json({error:error.message||'Ошибка авторизации Telegram.'}); }
});

app.get('/api/me', requireSession, (req,res)=>res.json({user:publicPlayer(req.player)}));

app.put('/api/profile/nickname', requireSession, async (req,res,next)=>{
  try {
    const nickname=String(req.body?.nickname||'').trim();
    if(nickname.length<2||nickname.length>24||/[<>\\\\]/.test(nickname)) return res.status(400).json({error:'Ник должен содержать от 2 до 24 символов.'});
    const result=await pool.query('UPDATE players SET nickname=$1,updated_at=NOW() WHERE telegram_id=$2 RETURNING telegram_id,telegram_username,first_name,last_name,photo_url,nickname,balance_rub',[nickname,req.player.telegram_id]);
    res.json({user:publicPlayer(result.rows[0])});
  } catch(error){next(error);}
});

app.get('/api/health', async (_req,res)=>{
  try { if(!pool) return res.status(503).json({ok:false,database:false}); await pool.query('SELECT 1'); res.json({ok:true,database:true}); }
  catch { res.status(503).json({ok:false,database:false}); }
});

app.use((error,_req,res,_next)=>{ console.error('API error:',error);res.status(500).json({error:'Внутренняя ошибка сервера.'}); });
const port=Number(process.env.PORT||3000);
ensureSchema().then(()=>app.listen(port,'0.0.0.0',()=>console.log(`FARTU MASTI API listening on ${port}`))).catch(error=>{console.error('Database initialization failed:',error);process.exit(1);});
