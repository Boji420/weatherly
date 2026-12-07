// One place that defines how errors travel from our API to the screen.
//
// The server sends { code, message }. The code is a stable label the
// frontend can rely on; the English message is only for developers reading
// the Network tab. Users always see the Bulgarian text from
// 01-plan/BULGARIAN-COPY.md, chosen here by code.

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "MISCONFIGURED"
  | "CITY_NOT_FOUND"
  | "UPSTREAM_UNAVAILABLE"

export type ApiErrorBody = { code: ApiErrorCode; message: string }

// Strings copied verbatim from BULGARIAN-COPY.md ("Състояния и грешки").
export const GENERIC_ERROR_MESSAGE = "Нещо се обърка"

const MESSAGES: Record<ApiErrorCode, string> = {
  CITY_NOT_FOUND: "Градът не е намерен",
  UPSTREAM_UNAVAILABLE: "Услугата за времето е недостъпна в момента",
  // Visitors cannot fix these, and must not learn how the server is set up.
  MISCONFIGURED: GENERIC_ERROR_MESSAGE,
  BAD_REQUEST: GENERIC_ERROR_MESSAGE,
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== "object" || value === null) return false
  const code = (value as Record<string, unknown>).code
  return typeof code === "string" && code in MESSAGES
}

// Takes whatever an error response contained and returns the Bulgarian text
// to show. Anything unrecognised falls back to the generic message, so the
// user never sees raw technical text.
export function errorMessageFor(body: unknown): string {
  return isApiErrorBody(body) ? MESSAGES[body.code] : GENERIC_ERROR_MESSAGE
}
