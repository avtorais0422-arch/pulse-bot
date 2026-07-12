import fetch from "node-fetch";

const TELEGRAM_API = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

export async function sendMessage(chatId, text) {
  const res = await fetch(`${TELEGRAM_API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  if (!res.ok) {
    const errText = await res.text();
    console.error("Telegram sendMessage error:", errText);
  }
}

/**
 * Регистрирует вебхук в Telegram — вызывается один раз при старте сервера,
 * если задан PUBLIC_URL. Можно также сделать это вручную через curl (см. README).
 */
export async function setWebhook(publicUrl) {
  const webhookUrl = `${publicUrl}/webhook/telegram`;
  const res = await fetch(`${TELEGRAM_API}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: webhookUrl }),
  });
  const data = await res.json();
  console.log("setWebhook:", data);
}
