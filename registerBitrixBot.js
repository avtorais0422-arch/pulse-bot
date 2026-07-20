// Одноразовый скрипт регистрации чат-бота в Bitrix24 для Открытых линий.
// Запускается один раз командой: node registerBitrixBot.js
// После успешной регистрации запускать повторно не нужно.

import "dotenv/config";
import fetch from "node-fetch";

const BITRIX_BOT_WEBHOOK_URL = process.env.BITRIX_BOT_WEBHOOK_URL; // https://pulsgroup.bitrix24.eu/rest/1/98x92vmfi9yarfqx/
const PUBLIC_URL = process.env.PUBLIC_URL; // https://pulse-bot-production-d645.up.railway.app

async function registerBot() {
  if (!BITRIX_BOT_WEBHOOK_URL || !PUBLIC_URL) {
    console.error("Не заданы BITRIX_BOT_WEBHOOK_URL или PUBLIC_URL в переменных окружения.");
    process.exit(1);
  }

  const params = new URLSearchParams({
    CODE: "pulse_group_ai_bot",
    TYPE: "O", // O = бот для Открытых линий
    EVENT_MESSAGE_ADD: `${PUBLIC_URL}/webhook/bitrix`,
    EVENT_WELCOME_MESSAGE: `${PUBLIC_URL}/webhook/bitrix`,
    EVENT_BOT_DELETE: `${PUBLIC_URL}/webhook/bitrix`,
    "PROPERTIES[NAME]": "Pulse Group AI",
    "PROPERTIES[LAST_NAME]": "Bot",
    "PROPERTIES[COLOR]": "AZURE",
    "PROPERTIES[EMAIL]": "bot@pulsegroup.ae",
    "PROPERTIES[WORK_POSITION]": "AI-менеджер",
    "PROPERTIES[PERSONAL_WWW]": PUBLIC_URL,
  });

  const res = await fetch(`${BITRIX_BOT_WEBHOOK_URL}imbot.register.json?${params.toString()}`);
  const data = await res.json();

  console.log("Полный ответ Bitrix24:", JSON.stringify(data, null, 2));

  if (data.result) {
    console.log("\nБот зарегистрирован успешно.");
    console.log("BOT_ID =", data.result);
    console.log("\nВажно: сохрани это число в Railway Variables как BITRIX_BOT_ID —");
    console.log("без него сервер не сможет отправлять ответы от имени бота.");
  } else {
    console.log("\nОшибка регистрации:", data.error_description || data.error || data);
  }
}

registerBot();
