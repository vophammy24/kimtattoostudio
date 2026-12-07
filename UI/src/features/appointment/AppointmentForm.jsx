import React, { useEffect, useRef, useState } from 'react';
import { styleIds, styleNames } from '../../i18n/content.js';

const formFields = ['name', 'email', 'style', 'idea', 'date'];
const emptyForm = { name: '', email: '', style: '', idea: '', date: '' };

function fieldError(field, input) {
  if (input.validity.badInput) return 'invalidDate';
  if (!input.value.trim()) return field === 'style' ? 'invalidStyle' : 'required';
  if (input.validity.typeMismatch) return 'invalidEmail';
  if (field === 'style' && !styleIds.includes(input.value)) return 'invalidStyle';
  return '';
}

export default function AppointmentForm({ t, dialog }) {
  const [values, setValues] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);
  const form = useRef(null);
  const pendingFocus = useRef(null);

  useEffect(() => {
    if (pendingFocus.current) {
      form.current.elements.namedItem(pendingFocus.current).focus();
      pendingFocus.current = null;
    }
  }, [errors]);

  useEffect(() => {
    // Clear personal data before the browser snapshots a page for back/forward navigation.
    function clearForm() {
      form.current.reset();
      setValues(emptyForm);
      setErrors({});
      setSuccess(false);
    }
    window.addEventListener('pagehide', clearForm);
    return () => window.removeEventListener('pagehide', clearForm);
  }, []);

  function submit(event) {
    event.preventDefault();
    const invalid = {};
    formFields.forEach((field) => {
      const problem = fieldError(field, form.current.elements.namedItem(field));
      if (problem) invalid[field] = problem;
    });
    pendingFocus.current = Object.keys(invalid)[0];
    setErrors(invalid);
    setSuccess(!pendingFocus.current);
  }

  function update(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    if (errors[name]) {
      const error = fieldError(name, event.target);
      setErrors((previous) => ({ ...previous, [name]: error }));
    }
    setSuccess(false);
  }

  return (
    <dialog ref={dialog} aria-labelledby="form-title" aria-describedby="form-intro">
      <div className="dialog-content">
        <button className="dialog-close" type="button" aria-label={t.labels.closeDialog}
          onClick={() => dialog.current.close()}>×</button>
        <h2 id="form-title">{t.form.title}</h2>
        <p id="form-intro">{t.form.intro}</p>
        <form ref={form} className="booking-form" onSubmit={submit} autoComplete="off" noValidate>
          {formFields.map((field) => {
            const error = errors[field];
            const props = {
              id: `booking-${field}`, name: field, value: values[field], required: true, onChange: update,
              'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `error-${field}` : undefined,
            };
            let input = <input type={field === 'name' ? 'text' : field} {...props} />;
            if (field === 'idea') input = <textarea rows="3" {...props} />;
            if (field === 'style') input = (
              <select {...props}>
                <option value="" disabled>{t.form.select}</option>
                {styleIds.map((id) => <option key={id} value={id}>{styleNames[id]}</option>)}
              </select>
            );
            return (
              <div className={`field field-${field}`} key={field}>
                <label htmlFor={props.id}>{t.form[field]}</label>
                {input}
                {error && <p id={`error-${field}`} className="field-error">{t.form[error]}</p>}
              </div>
            );
          })}
          <button className="button button-primary form-submit" type="submit">{t.form.submit}</button>
          <p className="form-status" role="status">{success ? t.form.success : ''}</p>
        </form>
      </div>
    </dialog>
  );
}
