// Calls the signed-in user's call endpoints.
export async function callApi(apiUrl, sessionToken, path, { method = 'GET', body } = {}) {
  const response = await fetch(`${apiUrl}/calls${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${sessionToken}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 401) throw new Error('Your session has expired. Please log out and sign in again.');
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`The server returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok) throw new Error(data?.message || `Call request failed (HTTP ${response.status})`);
  return data;
}
