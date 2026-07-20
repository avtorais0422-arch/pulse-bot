// Одноразовый скрипт регистрации чат-бота в Bitrix24 через новый API (Чат-боты 2.0).
// Запускается один раз командой: node registerBitrixBot.js

import "dotenv/config";
import fetch from "node-fetch";
import crypto from "crypto";

const BITRIX_BOT_WEBHOOK_URL = process.env.BITRIX_BOT_WEBHOOK_URL; // https://pulsgroup.bitrix24.eu/rest/1/98x92vmfi9yarfqx/

// Придумываем секретный токен бота — им бот будет подтверждать свою личность
// при каждом запросе (аналог пароля). Сохрани его потом в Railway Variables.
const BOT_TOKEN = crypto.randomBytes(24).toString("hex");

async function registerBot() {
  if (!BITRIX_BOT_WEBHOOK_URL) {
    console.error("Не задана переменная BITRIX_BOT_WEBHOOK_URL.");
    process.exit(1);
  }

  const res = await fetch(`${BITRIX_BOT_WEBHOOK_URL}imbot.v2.Bot.register.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      botToken: BOT_TOKEN,
      fields: {
        code: "pulse_group_ai_bot",
        properties: {
          name: "Pulse Group AI",
          workPosition: "AI-менеджер",
          color: "AZURE",
        },
        eventMode: "fetch", // сервер сам будет опрашивать очередь событий
      },
    }),
  });

  const data = await res.json();
  console.log("Полный ответ Bitrix24:", JSON.stringify(data, null, 2));

  if (data.result) {
    console.log("\nБот зарегистрирован успешно.");
    console.log("BOT_ID =", data.result.botId ?? data.result);
    console.log("BOT_TOKEN =", BOT_TOKEN);
    console.log("\nВажно: сохрани оба значения в Railway Variables:");
    console.log("BITRIX_BOT_ID = " + (data.result.botId ?? data.result));
    console.log("BITRIX_BOT_TOKEN = " + BOT_TOKEN);
  } else {
    console.log("\nОшибка регистрации:", data.error_description || data.error || data);
  }
}

registerBot();
