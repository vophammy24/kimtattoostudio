import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { styleIds, styleNames } from '../../i18n/content.js';
import { base, policyLink } from '../../sitePaths.js';
import ReferencePictures from './ReferencePictures.jsx';

const fields = ['fullName', 'email', 'country', 'number', 'contactChannel', 'style', 'preferredDate', 'description', 'consent'];
const required = new Set(['fullName', 'email', 'country', 'number', 'consent']);
const emptyForm = Object.fromEntries(fields.map((field) => [field, field === 'consent' ? false : '']));
const countryCodes = getCountries().map((code) => ({ code, callingCode: getCountryCallingCode(code) }));
const channels = ['phone', 'whatsapp', 'zalo'];
const fieldNames = { ...Object.fromEntries(fields.map((field) => [field, field])), 'phone.country': 'country', 'phone.number': 'number' };
const errorNames = {
  REQUIRED: 'required', INVALID_COUNTRY: 'invalidCountry', INVALID_PHONE: 'invalidPhone',
  COUNTRY_MISMATCH: 'countryMismatch', INVALID_EMAIL: 'invalidEmail',
  INVALID_NAME: 'invalidName', CONSENT_REQUIRED: 'consentRequired', INVALID_DATE: 'invalidDate', DATE_IN_PAST: 'dateInPast',
  INVALID_CHANNEL: 'invalidChoice', INVALID_STYLE: 'invalidChoice', INVALID_DESCRIPTION: 'invalidDescription',
};
const studioDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
});

function studioToday() {
  const parts = Object.fromEntries(studioDate.formatToParts().map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function countryOptions(language) {
  const displayNames = new Intl.DisplayNames([language], { type: 'region' });
  const order = new Intl.Collator(language);
  return countryCodes.map(({ code, callingCode }) => ({ code, name: displayNames.of(code), callingCode }))
    .sort((first, second) => order.compare(first.name, second.name));
}

function submissionKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export default function AppointmentForm({ t, language, initialStyle }) {
  const [values, setValues] = useState(() => ({ ...emptyForm, style: initialStyle }));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');
  const [receipt, setReceipt] = useState('');
  const [referenceEnabled, setReferenceEnabled] = useState(false);
  const [files, setFiles] = useState([]);
  const [referenceError, setReferenceError] = useState('');
  const form = useRef(null);
  const pendingFocus = useRef(null);
  const receiptHeading = useRef(null);
  const active = useRef(null);
  const submitted = useRef(null);
  const countries = useMemo(() => countryOptions(language), [language]);
  const sending = status === 'sending';

  useEffect(() => {
    if (pendingFocus.current) {
      form.current?.elements.namedItem(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  }, [errors]);

  useEffect(() => {
    if (receipt) receiptHeading.current?.focus();
  }, [receipt]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/v1/bookings/capabilities', { signal: controller.signal }).then(async (response) => {
      if (response.ok && (await response.json()).referenceImages === true && !controller.signal.aborted) setReferenceEnabled(true);
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    function clearForm() {
      active.current?.abort();
      active.current = null;
      submitted.current = null;
      pendingFocus.current = null;
      flushSync(() => {
        setValues({ ...emptyForm, style: initialStyle });
        setErrors({});
        setStatus('');
        setReceipt('');
        setFiles([]);
        setReferenceError('');
      });
    }
    window.addEventListener('pagehide', clearForm);
    return () => {
      window.removeEventListener('pagehide', clearForm);
      active.current?.abort();
      active.current = null;
    };
  }, [initialStyle]);

  function update(event) {
    const { name, value, checked, type } = event.target;
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    setErrors((previous) => ({ ...previous, [name]: '', ...(name === 'country' && { number: '' }) }));
    setStatus('');
  }

  async function submit(event) {
    event.preventDefault();
    if (active.current) return;

    const { fullName, email, country, number, contactChannel, style, preferredDate, description, consent } = values;
    const payload = { fullName: fullName.trim(), email: email.trim(), phone: { country, number: number.trim() }, consent };
    for (const [key, value] of Object.entries({ contactChannel, style, preferredDate, description: description.trim() })) {
      if (value) payload[key] = value;
    }
    const booking = JSON.stringify(payload);
    const identity = JSON.stringify([booking, files.map(({ name, size, lastModified }) => [name, size, lastModified])]);
    const invalid = validate(form.current.elements, payload, submitted.current?.identity === identity);
    pendingFocus.current = fields.find((field) => invalid[field]);
    setErrors(invalid);
    if (pendingFocus.current) {
      setStatus('');
      return;
    }

    if (submitted.current?.identity !== identity) submitted.current = { identity, key: submissionKey() };
    let body = booking;
    const headers = { 'Idempotency-Key': submitted.current.key };
    if (files.length) {
      body = new FormData();
      body.append('booking', booking);
      for (const file of files) body.append('referenceImages', file);
    } else headers['Content-Type'] = 'application/json';

    const controller = new AbortController();
    active.current = controller;
    setStatus('sending');
    setReferenceError('');
    const timeout = window.setTimeout(() => controller.abort(), files.length ? 330000 : 15000);
    try {
      const response = await fetch('/api/v1/bookings', {
        method: 'POST', body, signal: controller.signal,
        headers,
      });
      const data = await response.json();
      if (active.current !== controller) return;

      if ([200, 201].includes(response.status) && data.status === 'received' && typeof data.reference === 'string' && data.reference) {
        setReceipt(data.reference);
        setValues(emptyForm);
        setFiles([]);
        setStatus('');
        submitted.current = null;
      } else if (response.status === 422 && data.error?.fields) {
        const fieldErrors = {};
        for (const [key, code] of Object.entries(data.error.fields)) {
          if (Object.hasOwn(fieldNames, key) && Object.hasOwn(errorNames, code)) fieldErrors[fieldNames[key]] = errorNames[code];
        }
        pendingFocus.current = fields.find((field) => fieldErrors[field]);
        setErrors(fieldErrors);
        setStatus(pendingFocus.current ? '' : 'sendFailed');
      } else if (files.length && ['INVALID_REFERENCE_IMAGE', 'REFERENCE_SIZE', 'UPLOAD_LIMIT', 'REFERENCE_UPLOAD_FAILED', 'REFERENCE_UPLOAD_UNAVAILABLE'].includes(data.error?.code)) {
        setReferenceError(({ INVALID_REFERENCE_IMAGE: 'invalidReference', REFERENCE_SIZE: 'referenceLimit', UPLOAD_LIMIT: 'referenceLimit' })[data.error.code] ?? 'referenceFailed');
        setStatus('');
      } else {
        setStatus(response.status === 429 ? 'rateLimited' : 'sendFailed');
      }
    } catch {
      if (active.current === controller) setStatus('sendFailed');
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) active.current = null;
    }
  }

  return (
    <section className="booking-panel" aria-labelledby="form-title">
        {receipt ? (
          <>
            <h1 id="form-title" ref={receiptHeading} tabIndex={-1}>{t.form.successTitle}</h1>
            <p className="booking-intro">{t.form.success}</p>
            <div className="booking-receipt"><span>{t.form.reference}</span><strong>{receipt}</strong></div>
            <a href={base} className="button button-primary">{t.policies.back}</a>
          </>
        ) : (
          <>
            <h1 id="form-title">{t.form.title}</h1>
            <p className="booking-intro" id="form-intro">{t.form.intro}</p>
            <form ref={form} className="booking-form" onSubmit={submit} aria-describedby="form-intro" noValidate>
              {fields.map((field) => {
                const error = errors[field];
                const props = {
                  id: `booking-${field}`, name: field, required: required.has(field), disabled: sending, onChange: update,
                  'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `error-${field}` : undefined,
                };
                if (field === 'consent') {
                  return (
                    <React.Fragment key={field}>
                    {referenceEnabled && <ReferencePictures files={files} setFiles={setFiles} error={referenceError} setError={setReferenceError} labels={t.form} disabled={sending} />}
                    <div className="field field-consent" key={field}>
                      <label className="booking-consent" htmlFor={props.id}>
                        <input {...props} type="checkbox" checked={values.consent} />
                        <span>{t.form.consent}</span>
                      </label>
                      <a className="booking-privacy" href={policyLink('privacy')} target="_blank" rel="noopener noreferrer">{t.form.privacyLink}</a>
                      {error && <p id={`error-${field}`} className="field-error">{t.form[error]}</p>}
                    </div>
                    </React.Fragment>
                  );
                }
                props.value = values[field];
                return (
                  <div className={`field field-${field}`} key={field}>
                    <label htmlFor={props.id}>{t.form[field]}{!required.has(field) && <span> {t.form.optional}</span>}</label>
                    {renderInput(field, props, countries, t.form)}
                    {error && <p id={`error-${field}`} className="field-error">{t.form[error]}</p>}
                  </div>
                );
              })}
              <button className="button button-primary form-submit" type="submit" disabled={sending}>{t.form.submit}</button>
              <p className="form-status" role="status">{status ? t.form[status] : ''}</p>
            </form>
          </>
        )}
    </section>
  );
}

function renderInput(field, props, countries, labels) {
  if (field === 'country') return (
    <select {...props} autoComplete="off">
      <option value="" disabled>{labels.selectCountry}</option>
      {countries.map(({ code, name, callingCode }) => <option key={code} value={code}>{name} (+{callingCode})</option>)}
    </select>
  );
  if (field === 'style' || field === 'contactChannel') return (
    <select {...props}>
      <option value="">{labels.noPreference}</option>
      {field === 'style'
        ? styleIds.map((id) => <option key={id} value={id}>{styleNames[id]}</option>)
        : channels.map((id) => <option key={id} value={id}>{labels.channels[id]}</option>)}
    </select>
  );
  if (field === 'description') return <textarea {...props} rows={4} maxLength={2000} />;
  if (field === 'preferredDate') return <input {...props} type="date" min={studioToday()} />;
  if (field === 'number') return <input {...props} type="tel" autoComplete="tel-national" maxLength={50} />;
  if (field === 'email') return <input {...props} type="email" autoComplete="email" maxLength={254} />;
  return <input {...props} type="text" autoComplete="name" maxLength={120} />;
}

function validate(elements, payload, replay) {
  const { fullName, email, phone: { country, number }, preferredDate, description, consent } = payload;
  const errors = {};
  if (!fullName) errors.fullName = 'required';
  else if (fullName.length > 120 || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(fullName)) errors.fullName = 'invalidName';
  if (!email) errors.email = 'required';
  else if (elements.email.validity.typeMismatch || email.length > 254) errors.email = 'invalidEmail';
  if (!country) errors.country = 'required';
  if (!number) errors.number = 'required';
  else if (country) {
    const phone = number.length <= 50 ? parsePhoneNumberFromString(number, { defaultCountry: country, extract: false }) : undefined;
    if (!phone?.isValid() || phone.ext) errors.number = 'invalidPhone';
    else if (phone.countryCallingCode !== getCountryCallingCode(country) || (phone.country && phone.country !== country)) {
      errors.number = 'countryMismatch';
    }
  }
  if (elements.preferredDate.validity.badInput || (preferredDate && !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate))) {
    errors.preferredDate = 'invalidDate';
  } else if (preferredDate && !replay && preferredDate < studioToday()) errors.preferredDate = 'dateInPast';
  if (description && (description.length > 2000 || /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/.test(description))) {
    errors.description = 'invalidDescription';
  }
  if (!consent) errors.consent = 'consentRequired';
  return errors;
}
