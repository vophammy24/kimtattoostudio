import React, { useEffect, useState } from 'react';
import { styleIds, styleNames } from '../../i18n/content.js';
import { adminLink } from '../../sitePaths.js';
import { adminRequest } from './adminApi.js';

function PortfolioForm({ item, labels, onSave }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function submit(event) {
    event.preventDefault();
    const element = event.currentTarget;
    const fields = new FormData(element);
    const details = {
      style: fields.get('style') || null, sortOrder: Number(fields.get('sortOrder')),
      alt: { vi: fields.get('altVi'), en: fields.get('altEn') }, published: fields.has('published'),
    };
    setBusy(true);
    setNotice('');
    try {
      if (!item) {
        const form = new FormData();
        form.append('image', fields.get('image'));
        form.append('metadata', JSON.stringify(details));
        await onSave('/gallery', { method: 'POST', form });
        element.reset();
      } else await onSave(`/gallery/${encodeURIComponent(item.assetId)}`, { method: 'PATCH', body: details });
      setNotice('portfolioSaved');
    } catch (error) {
      if (error.status !== 401) setNotice(error.status === 413 ? 'portfolioSize' : error.status === 422 ? 'portfolioInvalid' : 'failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-portfolio-form" onSubmit={submit}>
      {item && <img src={item.imageUrl} alt={item.alt.vi} loading="lazy" />}
      <fieldset disabled={busy}>
        {!item && <label>{labels.image}<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required /></label>}
        <label>{labels.style}<select name="style" defaultValue={item?.style ?? ''}>
          <option value="">{labels.noStyle}</option>
          {styleIds.map((id) => <option key={id} value={id}>{styleNames[id]}</option>)}
        </select></label>
        <label>{labels.altVi}<input name="altVi" defaultValue={item?.alt.vi} maxLength={250} required /></label>
        <label>{labels.altEn}<input name="altEn" defaultValue={item?.alt.en} maxLength={250} required /></label>
        <label>{labels.sortOrder}<input type="number" name="sortOrder" defaultValue={item?.sortOrder ?? 0} min="0" max="999999" required /></label>
        {item && <label className="admin-publish"><input type="checkbox" name="published" defaultChecked={item.published} />{labels.published}</label>}
        <button className="admin-button" type="submit">{item ? labels.save : labels.uploadDraft}</button>
      </fieldset>
      {notice && <p role="status">{labels[notice]}</p>}
    </form>
  );
}

export default function PortfolioAdmin({ labels, onExpired }) {
  const [data, setData] = useState(null);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    adminRequest('/gallery', { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setData(result);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.status === 401) onExpired();
      else setProblem('failed');
    });
    return () => controller.abort();
  }, [onExpired]);

  async function save(path, options) {
    try {
      await adminRequest(path, options);
      setData(await adminRequest('/gallery'));
    } catch (error) {
      if (error.status === 401) onExpired();
      throw error;
    }
  }

  return (
    <>
      <div className="admin-detail-toolbar"><a href={adminLink}>{labels.backToBookings}</a></div>
      {problem && <p role="alert">{labels[problem]}</p>}
      {!data && !problem && <p role="status">{labels.loading}</p>}
      {data && (
        <div className="admin-detail-grid">
          <section className="admin-detail-panel">
            <h2>{labels.newArtwork}</h2>
            {data.uploadsEnabled ? <PortfolioForm labels={labels} onSave={save} /> : <p>{labels.uploadUnavailable}</p>}
          </section>
          {data.items.map((item) => (
            <section className="admin-detail-panel" key={item.assetId}>
              <h2>{item.published ? labels.published : labels.draft}</h2>
              <PortfolioForm item={item} labels={labels} onSave={save} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
