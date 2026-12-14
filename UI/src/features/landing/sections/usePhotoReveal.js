import { useRef, useState } from 'react';

export function usePhotoReveal() {
  const [revealed, setRevealed] = useState(null);
  const pointer = useRef(null);

  function photoPress(event, id) {
    const input = event.nativeEvent.pointerType || pointer.current;
    pointer.current = null;
    if (event.detail === 0 || input !== 'touch' || revealed === id) return false;
    event.preventDefault();
    setRevealed(id);
    return true;
  }

  return {
    revealed,
    photoPress,
    recordPointer: (event) => { pointer.current = event.pointerType; },
  };
}
