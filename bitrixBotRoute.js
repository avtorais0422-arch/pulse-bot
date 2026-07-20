import { generateReply, parseModelOutput } from "./claude.js";
import { getHistory, pushMessage } from "./sessions.js";
import { sendOpenLineMessage } from "./bitrixOpenLines.js";

/**
 * Обрабатывает входящее событие чат-бота Bitrix24 (Открытые линии).
 * Лид/диалог уже создаётся самой открытой линией Bitrix24 (Instagram Direct и т.п.) —
 * здесь мы только формируем ответ через Claude и отправляем его обратно.
 */
export async function handleBitrixWebhook(req, res) {
  // Отвечаем Bitrix24 сразу, чтобы он не повторял запрос, пока мы ждём ответ Claude
  res.sendStatus(200);

  try {
    const event = req.body.event;
    const data = req.body.data || {};

    if (event !== "ONIMBOTMESSAGEADD") return; // интересуют только новые сообщения

    const params = data.PARAMS || {};
    if (params.CHAT_ENTITY_TYPE !== "LINES") return; // только открытые линии

    const dialogId = params.DIALOG_ID;
    const userText = params.MESSAGE;

    if (!dialogId || !userText) return;

    console.log(`[Bitrix ${dialogId}] Клиент: ${userText}`);

    // Используем тот же движок истории и тот же промпт, что и в Telegram-боте
    pushMessage(dialogId, "user", userText);
    const history = getHistory(dialogId);
    const rawReply = await generateReply(history);
    const { replyText, escalate, escalateReason } = parseModelOutput(rawReply);

    pushMessage(dialogId, "assistant", replyText);
    await sendOpenLineMessage(dialogId, replyText);

    console.log(`[Bitrix ${dialogId}] Бот: ${replyText}`);

    if (escalate) {
      console.log(`[Bitrix ${dialogId}] Эскалация: ${escalateReason}`);
      // Лид уже существует в открытой линии — при необходимости здесь можно
      // передать диалог оператору методом imopenlines.bot.session.transfer.
    }
  } catch (err) {
    console.error("Ошибка обработки сообщения из Bitrix24:", err);
  }
}
