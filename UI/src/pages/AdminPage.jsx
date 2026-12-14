import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import BrandHomeLink from '../components/brand/BrandHomeLink.jsx';
import BookingDetails from '../features/admin/BookingDetails.jsx';
import BookingStatusForm from '../features/admin/BookingStatusForm.jsx';
import PortfolioAdmin from '../features/admin/PortfolioAdmin.jsx';
import { adminRequest, changeBookingStatus } from '../features/admin/adminApi.js';
import { adminLink } from '../sitePaths.js';
import './admin.css';

function loadBookings(status, cursor, signal) {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (cursor) query.set('cursor', cursor);
  return adminRequest(`/bookings?${query}`, { signal });
}

function LoginForm({ labels, onLogin }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function login(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError('');
    try {
      await adminRequest('/auth/login', {
        method: 'POST', body: { email: data.get('email'), password: data.get('password') },
      });
      form.reset();
      onLogin();
    } catch (problem) {
      setError(problem.status === 401 ? 'invalid' : problem.status === 429 ? 'rateLimited' : 'failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-login" onSubmit={login}>
      <label>{labels.email}<input type="email" name="email" autoComplete="username" required /></label>
      <label>{labels.password}<input type="password" name="password" autoComplete="current-password" required /></label>
      {error && <p className="admin-feedback" role="alert">{labels[error]}</p>}
      <button className="button button-primary" type="submit" disabled={busy}>{busy ? labels.loading : labels.login}</button>
    </form>
  );
}

function BookingRow({ booking, labels, busy, onSave }) {
  return (
    <tr>
      <th scope="row"><a href={`${adminLink}?${new URLSearchParams({ booking: booking.reference })}`}>{booking.reference}</a></th>
      <td>{labels.statuses[booking.status] ?? booking.status}</td>
      <td><BookingStatusForm booking={booking} labels={labels} busy={busy} onSave={onSave} /></td>
    </tr>
  );
}

function BookingDashboard({ labels, language, onExpired }) {
  const [filter, setFilter] = useState('');
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(null);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState('');
  const number = new Intl.NumberFormat(language);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    loadBookings(filter, null, controller.signal).then((data) => {
      if (!controller.signal.aborted) setPage(data);
    }).catch((problem) => {
      if (controller.signal.aborted) return;
      if (problem.status === 401) onExpired();
      else setNotice('failed');
    }).finally(() => {
      if (!controller.signal.aborted) setBusy(false);
    });
    return () => controller.abort();
  }, [filter, revision, onExpired]);

  function refresh() {
    setNotice('');
    setRevision((previous) => previous + 1);
  }

  function selectFilter(event) {
    setPage(null);
    setNotice('');
    setFilter(event.target.value);
  }

  async function more() {
    setBusy(true);
    setNotice('');
    try {
      const result = await loadBookings(filter, page.nextCursor);
      setPage((previous) => ({ ...result, items: [...previous.items, ...result.items] }));
    } catch (problem) {
      if (problem.status === 401) onExpired();
      else setNotice('failed');
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(booking, status, closingReason) {
    setBusy(true);
    setNotice('');
    try {
      await changeBookingStatus(booking, status, closingReason);
      setNotice('saved');
      setRevision((previous) => previous + 1);
    } catch (problem) {
      if (problem.status === 401) onExpired();
      else if (problem.status === 409 || problem.status === 404) {
        setNotice('conflict');
        setRevision((previous) => previous + 1);
      } else {
        setNotice('failed');
        setBusy(false);
      }
    }
  }

  return (
    <>
      {page && (
        <dl className="admin-counts">
          <div className="admin-total"><dt>{labels.total}</dt><dd>{number.format(page.total)}</dd></div>
          {Object.entries(labels.statuses).map(([status, label]) => (
            <div key={status}><dt>{label}</dt><dd>{number.format(page.counts[status])}</dd></div>
          ))}
        </dl>
      )}
      <div className="admin-toolbar">
        <label>{labels.status}
          <select value={filter} onChange={selectFilter} disabled={busy}>
            <option value="">{labels.all}</option>
            {Object.entries(labels.statuses).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
          </select>
        </label>
        <button className="admin-button" type="button" onClick={refresh} disabled={busy}>{labels.refresh}</button>
      </div>
      {notice && <p className="admin-feedback" role="status">{labels[notice]}</p>}
      {busy && <p className="admin-feedback" role="status">{labels.loading}</p>}
      {page?.items.length > 0 && (
        <div className="admin-table-wrap" tabIndex={0}>
          <table className="admin-table">
            <thead><tr><th scope="col">{labels.reference}</th><th scope="col">{labels.status}</th><th scope="col">{labels.change}</th></tr></thead>
            <tbody>{page.items.map((booking) => (
              <BookingRow key={`${booking.reference}-${booking.status}`} booking={booking} labels={labels} busy={busy} onSave={changeStatus} />
            ))}</tbody>
          </table>
        </div>
      )}
      {page?.items.length === 0 && !busy && <p>{labels.empty}</p>}
      {page?.nextCursor && <button className="admin-button admin-more" type="button" onClick={more} disabled={busy}>{labels.more}</button>}
    </>
  );
}

export default function AdminPage({ t, preferences }) {
  const labels = t.admin;
  const query = new URLSearchParams(window.location.search);
  const reference = query.get('booking');
  const portfolio = query.get('view') === 'portfolio';
  const { language, theme, select } = preferences;
  const [session, setSession] = useState('loading');
  const [problem, setProblem] = useState('');
  const [checking, setChecking] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const onExpired = React.useCallback(() => { setSession('signedOut'); setProblem('expired'); }, []);
  const nextTheme = theme === 'light' ? 'dark' : 'light';

  useEffect(() => {
    const controller = new AbortController();
    adminRequest('/auth/me', { signal: controller.signal }).then(() => {
      if (!controller.signal.aborted) setSession('signedIn');
    }).catch((error) => {
      if (controller.signal.aborted) return;
      setSession(error.status === 401 ? 'signedOut' : 'unavailable');
    });
    return () => controller.abort();
  }, [checking]);

  useEffect(() => {
    function clearPage() { flushSync(() => setSession('loading')); }
    function restorePage(event) {
      if (event.persisted) setChecking((previous) => previous + 1);
    }
    window.addEventListener('pagehide', clearPage);
    window.addEventListener('pageshow', restorePage);
    return () => {
      window.removeEventListener('pagehide', clearPage);
      window.removeEventListener('pageshow', restorePage);
    };
  }, []);

  async function logout() {
    setSigningOut(true);
    setProblem('');
    try {
      await adminRequest('/auth/logout', { method: 'POST' });
      setSession('signedOut');
    } catch (error) {
      if (error.status === 401) setSession('signedOut');
      else setProblem('failed');
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <header className="admin-header">
        <div className="container admin-header-inner">
          <BrandHomeLink page="admin" t={t} placement="navbar" />
          <div className="admin-controls">
            <button className="admin-button" type="button" aria-label={t.labels.switchLanguage}
              onClick={() => select('language', language === 'vi' ? 'en' : 'vi')}>{language.toUpperCase()}</button>
            <button className="admin-button" type="button" aria-label={t.labels.switchTheme[nextTheme]}
              onClick={() => select('theme', nextTheme)}>{theme === 'light' ? '☼' : '☾'}</button>
            {session === 'signedIn' && <button className="admin-button" type="button" onClick={logout} disabled={signingOut}>{labels.logout}</button>}
          </div>
        </div>
      </header>
      <main className="container admin-main">
        <h1>{session === 'signedIn' && portfolio ? labels.portfolio : reference && session === 'signedIn' ? labels.detailTitle : labels.title}</h1>
        {problem && <p className="admin-feedback" role="alert">{labels[problem]}</p>}
        {session === 'loading' && <p className="admin-feedback" role="status">{labels.loading}</p>}
        {session === 'unavailable' && (
          <div className="admin-retry"><p role="alert">{labels.failed}</p>
            <button className="admin-button" type="button" onClick={() => {
              setSession('loading');
              setChecking((previous) => previous + 1);
            }}>{labels.refresh}</button>
          </div>
        )}
        {session === 'signedOut' && <LoginForm labels={labels} onLogin={() => { setProblem(''); setSession('signedIn'); }} />}
        {session === 'signedIn' && portfolio && <PortfolioAdmin labels={labels} onExpired={onExpired} />}
        {session === 'signedIn' && !portfolio && (reference
          ? <BookingDetails reference={reference} t={t} language={language} onExpired={onExpired} />
          : <><p className="admin-detail-toolbar"><a href={`${adminLink}?view=portfolio`}>{labels.portfolio}</a></p>
            <BookingDashboard labels={labels} language={language} onExpired={onExpired} /></>)}
      </main>
    </>
  );
}
