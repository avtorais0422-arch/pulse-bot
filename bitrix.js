import fetch from "node-fetch";

// URL входящего вебхука Bitrix24, например:
// https://твой-портал.bitrix24.ru/rest/1/xxxxxxxxxxxxxxxx/
const BITRIX_WEBHOOK_URL = process.env.BITRIX_WEBHOOK_URL;

// Название кастомного поля лида, где хранится Telegram chat_id.
// Поле нужно один раз создать в Bitrix24: CRM → Настройки → Пользовательские поля
// (Лид → добавить поле → тип "Строка", код будет вида UF_CRM_XXXXXXXXXX)
// Впиши сюда точный код своего поля.
const TELEGRAM_ID_FIELD = process.env.BITRIX_TELEGRAM_FIELD || "UF_CRM_TELEGRAM_ID";

async function callBitrix(method, params) {
  const res = await fetch(`${BITRIX_WEBHOOK_URL}${method}.json`, {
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

/** Ищет лид по Telegram chat_id, возвращает ID лида или null */
async function findLeadByTelegramId(chatId) {
  const data = await callBitrix("crm.lead.list", {
    filter: { [TELEGRAM_ID_FIELD]: String(chatId) },
    select: ["ID"],
  });
  const leads = data.result || [];
  return leads.length > 0 ? leads[0].ID : null;
}

/** Создаёт новый лид с первым сообщением клиента */
async function createLead(chatId, firstMessage, userInfo) {
  const name = [userInfo?.first_name, userInfo?.last_name].filter(Boolean).join(" ") || "Telegram клиент";
  const data = await callBitrix("crm.lead.add", {
    fields: {
      TITLE: `Telegram AI-бот: ${name}`,
      NAME: userInfo?.first_name || "",
      LAST_NAME: userInfo?.last_name || "",
      SOURCE_ID: "OTHER",
      SOURCE_DESCRIPTION: "Telegram AI-бот Pulse Group",
      COMMENTS: firstMessage,
      [TELEGRAM_ID_FIELD]: String(chatId),
      ...(userInfo?.username ? { WEB: [{ VALUE: `https://t.me/${userInfo.username}`, VALUE_TYPE: "OTHER" }] } : {}),
    },
  });
  return data.result;
}

/** Добавляет сообщение в таймлайн существующего лида */
async function addTimelineComment(leadId, text) {
  await callBitrix("crm.timeline.comment.add", {
    fields: {
      ENTITY_ID: leadId,
      ENTITY_TYPE: "lead",
      COMMENT: text,
    },
  });
}

/**
 * Главная функция: находит или создаёт лид, логирует сообщение клиента и ответ бота.
 * Вызывать после каждого обмена сообщениями.
 */
export async function syncMessageToBitrix(chatId, userInfo, userMessage, botReply) {
  let leadId = await findLeadByTelegramId(chatId);
  if (!leadId) {
    leadId = await createLead(chatId, userMessage, userInfo);
  } else {
    await addTimelineComment(leadId, `Клиент: ${userMessage}\n\nБот: ${botReply}`);
  }
  return leadId;
}

/** Помечает лид как требующий внимания менеджера */
export async function flagForEscalation(leadId, reason) {
  await addTimelineComment(leadId, `⚠️ ТРЕБУЕТСЯ МЕНЕДЖЕР: ${reason}`);
  // при желании можно дополнительно сменить статус лида, например:
  // await callBitrix("crm.lead.update", { id: leadId, fields: { STATUS_ID: "IN_PROCESS" } });
}
