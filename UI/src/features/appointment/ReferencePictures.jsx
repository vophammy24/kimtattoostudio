import React, { useEffect, useState } from 'react';

const maxFile = 10 * 1024 * 1024;
const maxTotal = 30 * 1024 * 1024;
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

function Preview({ file, labels, disabled, remove }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const preview = URL.createObjectURL(file);
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [file]);
  return (
    <li>
      {url && <img src={url} alt="" width={96} height={96} />}
      <span>{file.name}</span>
      <button type="button" disabled={disabled} aria-label={`${labels.removeReference} · ${file.name}`} onClick={remove}>{labels.removeReference}</button>
    </li>
  );
}

export default function ReferencePictures({ files, setFiles, error, setError, labels, disabled }) {
  function select(event) {
    const selected = [...event.target.files];
    event.target.value = '';
    const next = [...files, ...selected];
    if (next.length > 5 || next.some((file) => file.size > maxFile) || next.reduce((total, file) => total + file.size, 0) > maxTotal) {
      return setError('referenceLimit');
    }
    if (selected.some((file) => !file.size || !allowedTypes.has(file.type))) return setError('invalidReference');
    setFiles(next);
    setError('');
  }
  return (
    <div className="field field-references">
      <label htmlFor="booking-references">{labels.referenceImages}<span> {labels.optional}</span></label>
      <input id="booking-references" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={disabled}
        onChange={select} aria-invalid={error ? true : undefined} aria-describedby={`reference-rules${error ? ' reference-error' : ''}`} />
      <p id="reference-rules" className="booking-privacy">{labels.referenceRules}</p>
      {error && <p id="reference-error" role="status" className="field-error">{labels[error]}</p>}
      {files.length > 0 && <ul className="booking-previews">{files.map((file, index) => (
        <Preview key={`${file.name}:${file.lastModified}:${index}`} file={file} labels={labels} disabled={disabled}
          remove={() => { setFiles(files.filter((_, position) => position !== index)); setError(''); }} />
      ))}</ul>}
    </div>
  );
}
