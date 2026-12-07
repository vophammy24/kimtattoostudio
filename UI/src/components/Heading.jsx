import React from 'react';

export default function Heading({ as: Tag = 'h2', first, second }) {
  return <Tag>{first}{' '}<em>{second}</em></Tag>;
}
