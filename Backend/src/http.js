export function sendError(response, status, code, fields) {
  return response.status(status).json({ error: fields ? { code, fields } : { code } });
}
