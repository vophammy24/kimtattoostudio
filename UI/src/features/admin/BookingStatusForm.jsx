import React, { useState } from 'react';

export default function BookingStatusForm({ booking, labels, busy, onSave }) {
  const [nextStatus, setNextStatus] = useState('');
  const [closingReason, setClosingReason] = useState('');
  const closing = nextStatus === 'closed';
  if (!booking.nextStatuses.length) return null;

  async function save(event) {
    event.preventDefault();
    await onSave(booking, nextStatus, closing ? closingReason : undefined);
  }

  return (
    <form className="admin-update" onSubmit={save}>
      <select value={nextStatus} onChange={(event) => { setNextStatus(event.target.value); setClosingReason(''); }}
        aria-label={`${labels.change} · ${booking.reference}`} disabled={busy} required>
        <option value="" disabled>{labels.change}</option>
        {booking.nextStatuses.map((status) => <option key={status} value={status}>{labels.statuses[status]}</option>)}
      </select>
      {closing && (
        <select value={closingReason} onChange={(event) => setClosingReason(event.target.value)}
          aria-label={labels.closingReason} disabled={busy} required>
          <option value="" disabled>{labels.closingReason}</option>
          {booking.closeReasons.map((reason) => <option key={reason} value={reason}>{labels.closeReasons[reason]}</option>)}
        </select>
      )}
      <button className="admin-button" type="submit" disabled={busy || !nextStatus || (closing && !closingReason)}>{labels.save}</button>
    </form>
  );
}
