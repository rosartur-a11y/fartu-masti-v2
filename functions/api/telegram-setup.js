const APP_URL = "https://fartu-masti-v2.pages.dev";
const WEBHOOK_URL = "https://fartu-masti-v2.pages.dev/api/telegram-webhook";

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

async function setup(env) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_WEBHOOK_SECRET) {
    return Response.json({ ok: false, error: "Missing Telegram environment variables" }, { status: 503 });
  }
  try {
    const webhook = await telegramApi(env.TELEGRAM_BOT_TOKEN, "setWebhook", {
      url: WEBHOOK_URL,
      secret_token: env.TELEGRAM_WEBHOOK_SECRET,
      allowed_updates: ["message"],
      drop_pending_updates: false,
    });
    const menu = await telegramApi(env.TELEGRAM_BOT_TOKEN, "setChatMenuButton", {
      menu_button: {
        type: "web_app",
        text: "Играть",
        web_app: { url: APP_URL },
      },
    });
    const info = await telegramApi(env.TELEGRAM_BOT_TOKEN, "getWebhookInfo", {});
    return Response.json({
      ok: true,
      webhook_set: webhook === true,
      menu_button_set: Boolean(menu),
      webhook_url: info.url,
      pending_update_count: info.pending_update_count,
      last_error_date: info.last_error_date || null,
      last_error_message: info.last_error_message || null,
    });
  } catch (error) {
    return Response.json({ ok: false, error: error.message }, { status: 502 });
  }
}

export async function onRequestPost({ request, env }) {
  const expected = env.TELEGRAM_SETUP_KEY || "";
  const supplied = (request.headers.get("Authorization") || "").replace(/^Bearer\\s+/i, "");
  if (!expected || supplied.length !== expected.length || supplied !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }
  return setup(env);
}

export async function onRequestGet({ request, env }) {
  const expected = env.TELEGRAM_SETUP_KEY || "";
  const supplied = new URL(request.url).searchParams.get("key") || "";
  if (!expected || supplied.length !== expected.length || supplied !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }
  return setup(env);
}
