export async function adminRequest(path, { body, form, ...options } = {}) {
  const response = await fetch(`/api/v1/admin${path}`, {
    ...options,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: form ?? (body ? JSON.stringify(body) : undefined),
  });
  if (!response.ok) {
    const error = new Error('Admin request failed');
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? undefined : response.json();
}

export function bookingEndpoint(reference) {
  return `/bookings/${encodeURIComponent(reference)}`;
}

export function changeBookingStatus(booking, status, closingReason) {
  return adminRequest(`${bookingEndpoint(booking.reference)}/status`, {
    method: 'PATCH', body: { expectedStatus: booking.status, status, closingReason },
  });
}
