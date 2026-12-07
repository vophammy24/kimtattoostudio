import React from 'react';
import Heading from '../../../components/Heading.jsx';

export default function ReviewsSection({ t }) {
  return (
    <section id="reviews" tabIndex={-1} className="section reviews">
      <div className="container">
        <div className="section-heading"><Heading {...t.reviews} /></div>
        <p className="review-empty">{t.reviews.empty}</p>
      </div>
    </section>
  );
}
