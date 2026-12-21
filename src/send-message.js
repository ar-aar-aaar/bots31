import { readFile } from "node:fs/promises";

async function loadEnvFile(filePath = ".env") {
  try {
    const contents = await readFile(filePath, "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*?)?\s*$/);
      if (!match) continue;

      const [, key, rawValue = ""] = match;
      if (process.env[key] !== undefined) continue;

      let value = rawValue;
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

await loadEnvFile();

const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
const message = process.argv.slice(2).join(" ") || process.env.TELEGRAM_MESSAGE;

if (!token) {
  console.error("Missing TELEGRAM_BOT_TOKEN.");
  process.exitCode = 1;
} else if (!chatId) {
  console.error("Missing TELEGRAM_CHAT_ID.");
  process.exitCode = 1;
} else if (!message) {
  console.error("Provide a message as arguments or set TELEGRAM_MESSAGE.");
  process.exitCode = 1;
} else {
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: message }),
      },
    );

    let result;
    try {
      result = await response.json();
    } catch {
      console.error(`Telegram API returned an invalid response (${response.status}).`);
      process.exitCode = 1;
    }

    if (result && (!response.ok || !result.ok)) {
      console.error(
        `Telegram API error (${response.status}): ${result.description ?? "Unknown error"}`,
      );
      process.exitCode = 1;
    } else if (result?.ok) {
      console.log(
        `Message sent successfully (message_id: ${result.result.message_id}).`,
      );
    }
  } catch (error) {
    console.error(`Could not reach the Telegram API: ${error.message}`);
    process.exitCode = 1;
  }
}
