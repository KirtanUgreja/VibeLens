import React, { useState } from 'react';
export function Button() {
  const [clicked] = useState(false);
  return <button>Click</button>;
}
