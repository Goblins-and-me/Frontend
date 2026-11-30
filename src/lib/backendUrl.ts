/**
 * Адрес backend-сервера без завершающего слэша.
 * В .env URL часто указывают как `http://host:port/`, из-за чего при склейке
 * получались бы двойные слэши (`//api/...`).
 */
export function getBackendUrl(): string {
  const backendUrl = process.env.BACKEND_URL;

  if (!backendUrl) {
    throw new Error("Не задан адрес backend-сервера (BACKEND_URL).");
  }

  return backendUrl.replace(/\/+$/, "");
}
