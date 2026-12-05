export class RequestBodyError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = "RequestBodyError";
    this.code = code;
    this.status = status;
  }
}

export async function readJsonBody(request, maxBytes = 64000) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new RequestBodyError("REQUEST_TOO_LARGE", "The request body exceeds the allowed size.", 413);
  }

  let text = "";
  if (request.body?.getReader) {
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new RequestBodyError("REQUEST_TOO_LARGE", "The request body exceeds the allowed size.", 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } else {
    text = await request.text();
    if (new TextEncoder().encode(text).byteLength > maxBytes) {
      throw new RequestBodyError("REQUEST_TOO_LARGE", "The request body exceeds the allowed size.", 413);
    }
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new RequestBodyError("INVALID_REQUEST", "Request body must be valid JSON.");
  }
}
