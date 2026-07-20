import "dotenv/config";
import express from "express";
import { generateReply, parseModelOutput } from "./claude.js";
import { sendMessage, setWebhook } from "./telegram.js";
import { syncMessageToBitrix, flagForEscalation } from "./bitrix.js";
import { getHistory, pushMessage } from "./sessions.js";
import { handleBitrixWebhook } from "./bitrixBotRoute.js";

const app = express();
app.use(express.json());

// Простая проверка, что сервер живой (открой этот адрес в браузере после деплоя)
app.get("/", (req, res) => {
  res.send("Pulse Group AI-бот работает ✅");
});

app.post("/webhook/telegram", async (req, res) => {
  // Отвечаем Telegram сразу 200, чтобы он не повторял запрос, пока мы обрабатываем
  res.sendStatus(200);
  try {
    const message = req.body?.message;
    if (!message || !message.text) return; // игнорируем не-текстовые апдейты (стикеры и т.п.)
    const chatId = message.chat.id;
    const userText = message.text;
    const userInfo = message.from;
    console.log(`[${chatId}] Клиент: ${userText}`);

    // 1. Добавляем сообщение клиента в историю и просим Claude ответить
    pushMessage(chatId, "user", userText);
    const history = getHistory(chatId);
    const rawReply = await generateReply(history);
    const { replyText, escalate, escalateReason } = parseModelOutput(rawReply);

    // 2. Сохраняем ответ бота в историю и отправляем клиенту
    pushMessage(chatId, "assistant", replyText);
    await sendMessage(chatId, replyText);
    console.log(`[${chatId}] Бот: ${replyText}`);

    // 3. Синхронизируем с Bitrix24 (создаём/обновляем лид)
    const leadId = await syncMessageToBitrix(chatId, userInfo, userText, replyText);

    // 4. Если модель попросила эскалацию — помечаем лид
    if (escalate && leadId) {
      console.log(`[${chatId}] Эскалация: ${escalateReason}`);
      await flagForEscalation(leadId, escalateReason);
    }
  } catch (err) {
    console.error("Ошибка обработки сообщения:", err);
  }
});

// Новый роут: сообщения из открытых линий Bitrix24 (Instagram Direct, WhatsApp и т.д.)
// Лид в этом случае уже создаётся самой открытой линией Bitrix24 — мы только отвечаем.
app.post("/webhook/bitrix", handleBitrixWebhook);

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Сервер запущен на порту ${PORT}`);
  // Если задан публичный адрес — автоматически регистрируем вебхук в Telegram
  if (process.env.PUBLIC_URL) {
    await setWebhook(process.env.PUBLIC_URL);
  } else {
    console.log("PUBLIC_URL не задан — зарегистрируй вебхук вручную (см. README.md)");
  }
});
