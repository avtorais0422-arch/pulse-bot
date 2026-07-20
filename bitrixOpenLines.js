import fetch from "node-fetch";

// URL вебхука с правами imbot/imopenlines/im/crm, например:
// https://pulsgroup.bitrix24.eu/rest/1/98x92vmfi9yarfqx/
const BITRIX_BOT_WEBHOOK_URL = process.env.BITRIX_BOT_WEBHOOK_URL;

// BOT_ID выдаётся один раз при регистрации бота (см. registerBitrixBot.js)
const BOT_ID = process.env.BITRIX_BOT_ID;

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
 * (Instagram Direct, WhatsApp и т.д.) — нам не нужно знать, откуда пришло сообщение.
 */
export async function sendOpenLineMessage(dialogId, text) {
  return callBitrix("imbot.message.add", {
    BOT_ID,
    DIALOG_ID: dialogId,
    MESSAGE: text,
  });
}
