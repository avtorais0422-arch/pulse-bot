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
    // ВРЕМЕННОЕ подробное логирование — покажет точную структуру входящих данных
    console.log("[Bitrix][вебхук] сырое тело запроса:", JSON.stringify(req.body));

    const event = req.body.event;
    const data = req.body.data || {};

    if (event !== "ONIMBOTMESSAGEADD") return; // интересуют только новые сообщения

    const params = data.PARAMS || {};
    const chatEntityType = params.CHAT_ENTITY_TYPE;
    if (chatEntityType && chatEntityType !== "LINES") return; // только открытые линии

    const dialogId = params.DIALOG_ID;
    const userText = params.MESSAGE;

    if (!dialogId || !userText) {
      console.log("[Bitrix] Не удалось извлечь dialogId/текст — см. сырое тело выше.");
      return;
    }

    console.log(`[Bitrix ${dialogId}] Клиент: ${userText}`);

    pushMessage(dialogId, "user", userText);
    const history = getHistory(dialogId);
    const rawReply = await generateReply(history);
    const { replyText, escalate, escalateReason } = parseModelOutput(rawReply);

    pushMessage(dialogId, "assistant", replyText);
    await sendOpenLineMessage(dialogId, replyText);

    console.log(`[Bitrix ${dialogId}] Бот: ${replyText}`);

    if (escalate) {
      console.log(`[Bitrix ${dialogId}] Эскалация: ${escalateReason}`);
    }
  } catch (err) {
    console.error("Ошибка обработки сообщения из Bitrix24:", err);
  }
}
