import fetch from "node-fetch";

const BITRIX_BOT_WEBHOOK_URL = process.env.BITRIX_BOT_WEBHOOK_URL;
const CLIENT_ID = process.env.BITRIX_CLIENT_ID || "pulse_group_ai_bot_client";

async function callBitrix(method, params) {
  const res = await fetch(`${BITRIX_BOT_WEBHOOK_URL}${method}.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (data.error) {
    console.error(`Bitrix24 ${method} error:`, data.error_description || data.error);
  }
  return data;
}

/**
 * Отправляет ответ бота обратно в диалог открытой линии.
 * Bitrix24 сам доставляет сообщение клиенту в исходный канал
 * (Instagram Direct, WhatsApp и т.д.).
 */
export async function sendOpenLineMessage(dialogId, text) {
  return callBitrix("imbot.message.add", {
    CLIENT_ID,
    DIALOG_ID: dialogId,
    MESSAGE: text,
  });
}
