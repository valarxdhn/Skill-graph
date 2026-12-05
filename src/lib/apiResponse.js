/**
 * Create a successful JSON API response.
 * @param {unknown} data
 * @param {number} [status]
 * @returns {Response}
 */
export function successResponse(data, status = 200) {
  return Response.json({ success: true, data, error: null }, { status });
}

/**
 * Create a safe, standardized JSON error response.
 * @param {string} code
 * @param {string} message
 * @param {number} [status]
 * @returns {Response}
 */
export function errorResponse(code, message, status = 400, headers = {}) {
  return Response.json(
    {
      success: false,
      data: null,
      error: { code, message },
    },
    { status, headers }
  );
}
