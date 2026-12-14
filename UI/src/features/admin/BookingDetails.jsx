import React, { useEffect, useState } from 'react';
import { styleNames } from '../../i18n/content.js';
import { adminLink } from '../../sitePaths.js';
import { adminRequest, bookingEndpoint, changeBookingStatus } from './adminApi.js';
import BookingStatusForm from './BookingStatusForm.jsx';

export default function BookingDetails({ reference, t, language, onExpired }) {
  const labels = t.admin;
  const [booking, setBooking] = useState(null);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState('');
  const [refreshes, setRefreshes] = useState(0);
  const endpoint = bookingEndpoint(reference);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    adminRequest(endpoint, { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setBooking(result);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) onExpired();
      else if (error.status === 404) { setBooking(null); setNotice('notFound'); }
      else setNotice('failed');
    }).finally(() => {
      if (!controller.signal.aborted) setBusy(false);
    });
    return () => controller.abort();
  }, [endpoint, refreshes, onExpired]);

  function reload() {
    setBusy(true);
    setRefreshes((count) => count + 1);
  }

  async function save(current, status, closingReason) {
    setBusy(true);
    setNotice('');
    try {
      const summary = await changeBookingStatus(current, status, closingReason);
      setBooking((previous) => ({ ...previous, ...summary }));
      setNotice('saved');
      setBusy(false);
    } catch (error) {
      handleActionError(error);
    }
  }

  async function retry() {
    setBusy(true);
    setNotice('');
    try {
      const notification = await adminRequest(`${endpoint}/notification/retry`, { method: 'POST' });
      setBooking((previous) => ({ ...previous, notification }));
      setNotice('queued');
      setBusy(false);
    } catch (error) {
      handleActionError(error);
    }
  }

  function handleActionError(error) {
    if (error.status === 401) onExpired();
    else if (error.status === 409 || error.status === 404) { setNotice('conflict'); reload(); }
    else { setNotice('failed'); setBusy(false); }
  }

  const dateTime = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
  const calendar = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' });

  return (
    <>
      <div className="admin-detail-toolbar">
        <a href={adminLink}>{labels.backToBookings}</a>
        <button className="admin-button" type="button" disabled={busy} onClick={() => { setNotice(''); reload(); }}>{labels.refresh}</button>
      </div>
      {notice && <p className="admin-feedback" role="status">{labels[notice]}</p>}
      {busy && <p className="admin-feedback" role="status">{labels.loading}</p>}
      {booking && (
        <div className="admin-detail-grid">
          <section className="admin-detail-panel">
            <h2>{labels.contact}</h2>
            <dl className="admin-detail-fields">
              <div><dt>{labels.reference}</dt><dd>{booking.reference}</dd></div>
              {booking.submittedAt && <div><dt>{labels.submittedAt}</dt><dd>{dateTime.format(new Date(booking.submittedAt))}</dd></div>}
              <div><dt>{t.form.fullName}</dt><dd>{booking.fullName ?? labels.noValue}</dd></div>
              <div><dt>{t.form.email}</dt><dd>{booking.email ? <a href={`mailto:${encodeURIComponent(booking.email)}`}>{booking.email}</a> : labels.noValue}</dd></div>
              <div><dt>{t.form.number}</dt><dd>{booking.phone?.number ? (
                <a href={`tel:${booking.phone.number}`}>{booking.phone.number}</a>
              ) : labels.noValue}</dd></div>
              {booking.phone?.country && <div><dt>{t.form.country}</dt><dd>{new Intl.DisplayNames([language], { type: 'region' }).of(booking.phone.country)}</dd></div>}
              <div><dt>{t.form.contactChannel}</dt><dd>{t.form.channels[booking.contactChannel] ?? labels.noValue}</dd></div>
            </dl>
          </section>
          <section className="admin-detail-panel">
            <h2>{labels.progress}</h2>
            <dl className="admin-detail-fields">
              <div><dt>{labels.status}</dt><dd>{labels.statuses[booking.status] ?? booking.status}</dd></div>
              {booking.closingReason && <div><dt>{labels.closingReason}</dt><dd>{labels.closeReasons[booking.closingReason]}</dd></div>}
            </dl>
            <BookingStatusForm key={booking.status} booking={booking} labels={labels} busy={busy} onSave={save} />
          </section>
          <section className="admin-detail-panel">
            <h2>{labels.request}</h2>
            <dl className="admin-detail-fields">
              <div><dt>{t.form.style}</dt><dd>{styleNames[booking.style] ?? labels.noValue}</dd></div>
              <div><dt>{t.form.preferredDate}</dt><dd>{booking.preferredDate ? calendar.format(new Date(`${booking.preferredDate}T00:00:00Z`)) : labels.noValue}</dd></div>
              <div><dt>{t.form.description}</dt><dd className="admin-description">{booking.description ?? labels.noValue}</dd></div>
            </dl>
          </section>
          <section className="admin-detail-panel">
            <h2>{labels.notification}</h2>
            <dl className="admin-detail-fields">
              <div><dt>{labels.status}</dt><dd>{labels.notificationStatuses[booking.notification?.status] ?? labels.noValue}</dd></div>
              {booking.notification?.sentAt && <div><dt>{labels.sentAt}</dt><dd>{dateTime.format(new Date(booking.notification.sentAt))}</dd></div>}
              {booking.notification?.lastError && <div><dt>{labels.lastSendError}</dt><dd>{booking.notification.lastError}</dd></div>}
            </dl>
            {booking.notification?.status === 'failed' && <button className="admin-button" type="button" onClick={retry} disabled={busy}>{labels.retryEmail}</button>}
          </section>
          {booking.referenceImages?.length > 0 && <section className="admin-detail-panel">
            <h2>{t.form.referenceImages}</h2>
            <ul className="admin-reference-grid">{booking.referenceImages.map(({ id }) => {
              const url = `/api/v1/admin${endpoint}/reference-images/${encodeURIComponent(id)}`;
              return <li key={id}><a href={url} target="_blank" rel="noopener noreferrer">
                <img src={url} alt={`${t.form.referenceImages} ${id}`} loading="lazy" />
              </a></li>;
            })}</ul>
          </section>}
        </div>
      )}
    </>
  );
}
