import fetch from "node-fetch";
import { SYSTEM_PROMPT } from "./systemPrompt.js";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-6"; // при необходимости смени на другую модель

/**
 * Отправляет историю диалога в Claude и возвращает текст ответа.
 * История в формате [{ role: 'user'|'assistant', content: '...' }, ...]
 */
export async function generateReply(history) {
  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 800,
      system: SYSTEM_PROMPT,
      messages: history,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Anthropic API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const textBlock = data.content?.find((block) => block.type === "text");
  return textBlock?.text || "";
}

/**
 * Разбирает ответ модели: убирает служебную метку эскалации и возвращает
 * { replyText, escalate: boolean, escalateReason: string|null }
 */
export function parseModelOutput(rawText) {
  const escalateMatch = rawText.match(/\[\[ESCALATE:\s*(.+?)\]\]/i);
  if (!escalateMatch) {
    return { replyText: rawText.trim(), escalate: false, escalateReason: null };
  }
  const replyText = rawText.replace(escalateMatch[0], "").trim();
  return { replyText, escalate: true, escalateReason: escalateMatch[1].trim() };
}
