import { randomUUID } from "node:crypto";

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "content-type": "application/json", ...corsHeaders },
    body: JSON.stringify(body),
  };
}

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: corsHeaders, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return json(405, { ok: false, error: "Method not allowed" });
  }

  const requestId =
    event.headers["x-nf-request-id"] || randomUUID();
  const parameterName = process.env.TELEGRAM_PARAM_NAME || "param";

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    console.log(
      JSON.stringify({
        level: "warn",
        event: "api_request",
        requestId,
        outcome: "invalid_json",
      }),
    );
    return json(400, { ok: false, error: "The body must be valid JSON" });
  }

  const parameter =
    payload[parameterName] ??
    (parameterName === "param" ? payload.parameter : undefined);

  if (
    parameter === undefined ||
    parameter === null ||
    (typeof parameter === "string" && parameter.trim() === "")
  ) {
    console.log(
      JSON.stringify({
        level: "warn",
        event: "api_request",
        requestId,
        outcome: "missing_parameter",
        parameterName,
      }),
    );
    return json(400, {
      ok: false,
      error: `Missing non-empty "${parameterName}" in the JSON body`,
    });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.log(
      JSON.stringify({
        level: "error",
        event: "api_request",
        requestId,
        outcome: "missing_configuration",
      }),
    );
    return json(500, {
      ok: false,
      error: "Telegram environment variables are not configured",
    });
  }

  const parameterText =
    typeof parameter === "object" ? JSON.stringify(parameter) : String(parameter);
  const template =
    process.env.TELEGRAM_MESSAGE_TEMPLATE ||
    "Nuevo llamado recibido. Parametro: {{param}}";
  const text = template.includes("{{param}}")
    ? template.replaceAll("{{param}}", parameterText)
    : `${template} ${parameterText}`;

  console.log(
    JSON.stringify({
      level: "info",
      event: "api_request",
      requestId,
      outcome: "telegram_request",
      parameterName,
      parameter: parameterText,
    }),
  );

  try {
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
      },
    );
    const telegramResult = await telegramResponse.json();

    if (!telegramResponse.ok || !telegramResult.ok) {
      console.log(
        JSON.stringify({
          level: "error",
          event: "telegram_response",
          requestId,
          outcome: "telegram_error",
          status: telegramResponse.status,
          description: telegramResult.description,
        }),
      );
      return json(telegramResponse.status >= 400 ? 502 : telegramResponse.status, {
        ok: false,
        error: telegramResult.description || "Telegram API error",
      });
    }

    console.log(
      JSON.stringify({
        level: "info",
        event: "telegram_response",
        requestId,
        outcome: "sent",
        telegramMessageId: telegramResult.result.message_id,
      }),
    );
    return json(200, {
      ok: true,
      messageId: telegramResult.result.message_id,
      requestId,
    });
  } catch (error) {
    console.log(
      JSON.stringify({
        level: "error",
        event: "telegram_response",
        requestId,
        outcome: "request_failed",
        error: error instanceof Error ? error.message : String(error),
      }),
    );
    return json(502, { ok: false, error: "Could not reach Telegram" });
  }
}
