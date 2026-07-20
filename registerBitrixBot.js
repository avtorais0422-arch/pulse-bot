// Регистрация чат-бота в Bitrix24 для Открытых линий через вебхук.
// Запускается один раз командой: node registerBitrixBot.js
//
// Важно: для регистрации бота через вебхук (без OAuth-приложения) Bitrix24
// требует параметр CLIENT_ID — это просто уникальная строка-идентификатор,
// которую мы придумываем сами, а не полноценный OAuth client id.

import "dotenv/config";
import fetch from "node-fetch";

const BITRIX_BOT_WEBHOOK_URL = process.env.BITRIX_BOT_WEBHOOK_URL; // https://pulsgroup.bitrix24.eu/rest/1/98x92vmfi9yarfqx/
const PUBLIC_URL = process.env.PUBLIC_URL; // https://pulse-bot-production-d645.up.railway.app

async function registerBot() {
  if (!BITRIX_BOT_WEBHOOK_URL || !PUBLIC_URL) {
    console.error("Не заданы BITRIX_BOT_WEBHOOK_URL или PUBLIC_URL в переменных окружения.");
    process.exit(1);
  }

  const res = await fetch(`${BITRIX_BOT_WEBHOOK_URL}imbot.register.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      CODE: "pulse_group_ai_bot",
      TYPE: "O", // O = бот для Открытых линий
      CLIENT_ID: "pulse_group_ai_bot_client", // произвольный уникальный идентификатор
      EVENT_HANDLER: `${PUBLIC_URL}/webhook/bitrix`,
      OPENLINE: "Y",
      PROPERTIES: {
        NAME: "Pulse Group AI",
        LAST_NAME: "Bot",
        COLOR: "AZURE",
        EMAIL: "bot@pulsegroup.ae",
        WORK_POSITION: "AI-менеджер",
        PERSONAL_WWW: PUBLIC_URL,
      },
    }),
  });

  const data = await res.json();
  console.log("Полный ответ Bitrix24:", JSON.stringify(data, null, 2));

  if (data.result) {
    console.log("\nБот зарегистрирован успешно.");
    console.log("BOT_ID =", data.result);
    console.log("\nВажно: сохрани это в Railway Variables:");
    console.log("BITRIX_BOT_ID = " + data.result);
    console.log("BITRIX_CLIENT_ID = pulse_group_ai_bot_client");
  } else {
    console.log("\nОшибка регистрации:", data.error_description || data.error || data);
  }
}

registerBot();
