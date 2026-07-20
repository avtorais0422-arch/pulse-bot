// Опрос очереди событий чат-бота Bitrix24 (новый API, режим eventMode: "fetch").
// В отличие от Telegram, тут Bitrix24 не стучится к нам сам — мы сами каждые
// несколько секунд спрашиваем: "есть новые сообщения?"

import fetch from "node-fetch";
import { generateReply, parseModelOutput } from "./claude.js";
import { getHistory, pushMessage } from "./sessions.js";

const BITRIX_BOT_WEBHOOK_URL = process.env.BITRIX_BOT_WEBHOOK_URL;
const BOT_ID = process.env.BITRIX_BOT_ID;
const BOT_TOKEN = process.env.BITRIX_BOT_TOKEN;

const POLL_INTERVAL_MS = 3000; // как часто проверять новые сообщения

async function callBitrix(method, params) {
  const res = await fetch(`${BITRIX_BOT_WEBHOOK_URL}${method}.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return res.json();
}

async function sendReply(dialogId, text) {
  const data = await callBitrix("imbot.v2.Chat.Message.send", {
    botId: BOT_ID,
    botToken: BOT_TOKEN,
    dialogId,
    fields: { message: text },
  });
  if (data.error) {
    console.error("Ошибка отправки ответа в Bitrix24:", data.error_description || data.error);
  }
  return data;
}

async function processEvent(event) {
  // ВАЖНО: пока мы не до конца знаем точный формат события от imbot.v2 —
  // логируем сырое событие целиком, чтобы свериться и при необходимости
  // поправить пути ниже.
  console.log("[Bitrix][событие]", JSON.stringify(event));

  const eventName = event.eventName || event.event;
  const data = event.data || {};

  if (eventName !== "ONIMBOTMESSAGEADD" && eventName !== "onImBotMessageAdd") return;

  // Пробуем несколько возможных вариантов названий полей (camelCase/UPPER_CASE)
  const chatEntityType = data.chatEntityType || data.CHAT_ENTITY_TYPE || data.params?.CHAT_ENTITY_TYPE;
  if (chatEntityType && chatEntityType !== "LINES") return; // работаем только с открытыми линиями

  const dialogId = data.dialogId || data.DIALOG_ID || data.params?.DIALOG_ID;
  const text = data.message || data.MESSAGE || data.params?.MESSAGE;

  if (!dialogId || !text) {
    console.log("[Bitrix] Не удалось извлечь dialogId/текст из события — см. сырое событие выше.");
    return;
  }

  console.log(`[Bitrix ${dialogId}] Клиент: ${text}`);

  pushMessage(dialogId, "user", text);
  const history = getHistory(dialogId);
  const rawReply = await generateReply(history);
  const { replyText, escalate, escalateReason } = parseModelOutput(rawReply);

  pushMessage(dialogId, "assistant", replyText);
  await sendReply(dialogId, replyText);

  console.log(`[Bitrix ${dialogId}] Бот: ${replyText}`);

  if (escalate) {
    console.log(`[Bitrix ${dialogId}] Эскалация: ${escalateReason}`);
  }
}

async function pollOnce() {
  try {
    const data = await callBitrix("imbot.v2.Event.get", {
      botId: BOT_ID,
      botToken: BOT_TOKEN,
      limit: 50,
    });

    if (data.error) {
      console.error("Ошибка получения событий Bitrix24:", data.error_description || data.error);
      return;
    }

    const events = data.result?.events || data.result || [];

    // ВРЕМЕННОЕ подробное логирование — покажет, доходит ли что-то от Bitrix24
    // вообще, даже если событий пока нет. Уберём после диагностики.
    console.log(`[Bitrix][polling] проверка... событий получено: ${events.length}`);
    if (events.length === 0 && Math.random() < 0.1) {
      // Раз в ~10 циклов печатаем сырой ответ целиком, чтобы свериться со структурой
      console.log("[Bitrix][polling] сырой ответ:", JSON.stringify(data));
    }

    for (const event of events) {
      await processEvent(event);
    }
  } catch (err) {
    console.error("Ошибка polling Bitrix24:", err);
  }
}

export function startBitrixPolling() {
  if (!BITRIX_BOT_WEBHOOK_URL || !BOT_ID || !BOT_TOKEN) {
    console.log("Bitrix polling не запущен — не заданы BITRIX_BOT_WEBHOOK_URL / BITRIX_BOT_ID / BITRIX_BOT_TOKEN.");
    return;
  }
  console.log("Bitrix polling запущен, интервал:", POLL_INTERVAL_MS, "мс");
  setInterval(pollOnce, POLL_INTERVAL_MS);
}
