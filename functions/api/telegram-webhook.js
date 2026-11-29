const APP_URL = "https://fartu-masti-v2.pages.dev";

async function telegramApi(token, method, payload) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.description || `Telegram API error: ${response.status}`);
  }
  return data.result;
}

export async function onRequestPost({ request, env }) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_WEBHOOK_SECRET) {
    return new Response("Webhook is not configured", { status: 503 });
  }

  const suppliedSecret = request.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
  if (suppliedSecret !== env.TELEGRAM_WEBHOOK_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }

  let update;
  try {
    update = await request.json();
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  const message = update.message;
  if (!message?.chat?.id || typeof message.text !== "string") {
    return new Response("OK");
  }

  const command = message.text.trim().split(/\s+/, 1)[0].split("@", 1)[0];
  if (command === "/start" || command === "/play" || command === "/game") {
    await telegramApi(env.TELEGRAM_BOT_TOKEN, "sendMessage", {
      chat_id: message.chat.id,
      text: "Добро пожаловать в FARTU MASTI! ♠️\nГотов сыграть в Дурака? Нажми кнопку ниже — откроется новая игра.",
      reply_markup: {
        inline_keyboard: [[
          { text: "🎮 Играть в FARTU MASTI", web_app: { url: APP_URL } },
        ]],
      },
    });
  } else if (command === "/help") {
    await telegramApi(env.TELEGRAM_BOT_TOKEN, "sendMessage", {
      chat_id: message.chat.id,
      text: "Чтобы начать игру, нажми /start.",
    });
  }

  return new Response("OK");
}

export async function onRequestGet() {
  return new Response("FARTU MASTI Telegram webhook is active");
}
