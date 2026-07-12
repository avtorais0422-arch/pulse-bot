// Простое хранилище истории диалогов в памяти процесса.
// ВАЖНО: при перезапуске сервера история очищается. Для продакшена с большим
// объёмом клиентов можно заменить Map на Redis или файл — структура та же.

const sessions = new Map();
const MAX_HISTORY_MESSAGES = 20; // сколько последних сообщений держим в контексте

export function getHistory(chatId) {
  return sessions.get(chatId) || [];
}

export function pushMessage(chatId, role, content) {
  const history = sessions.get(chatId) || [];
  history.push({ role, content });
  // обрезаем старые сообщения, чтобы не раздувать контекст
  if (history.length > MAX_HISTORY_MESSAGES) {
    history.splice(0, history.length - MAX_HISTORY_MESSAGES);
  }
  sessions.set(chatId, history);
}

export function clearHistory(chatId) {
  sessions.delete(chatId);
}
