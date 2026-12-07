import React from 'react';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';
import { base } from '../sitePaths.js';

export default function PolicyPage({ t, page, preferences }) {
  const policy = t.policies[page];
  return (
    <>
      <Navbar t={t} page={page} preferences={preferences} />
      <main id="main" tabIndex={-1} className="section container policy">
        <a className="text-link" href={base}><span aria-hidden="true">← </span>{t.policies.back}</a>
        <h1>{policy.title}</h1>
        <p className="policy-draft">{t.policies.draft}</p>
        {policy.sections.map(([title, paragraph]) => (
          <section key={title}><h2>{title}</h2><p>{paragraph}</p></section>
        ))}
      </main>
      <Footer t={t} page={page} />
    </>
  );
}
