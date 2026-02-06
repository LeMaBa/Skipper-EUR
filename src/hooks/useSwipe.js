import { useRef, useCallback, useEffect } from 'react';

const useSwipe = (ref, { onSwipeLeft, onSwipeRight, threshold = 80 } = {}) => {
  const touchStart = useRef(null);
  const touchDelta = useRef(0);
  const swiping = useRef(false);

  const handleTouchStart = useCallback((e) => {
    touchStart.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
    touchDelta.current = 0;
    swiping.current = false;
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (!touchStart.current) return;

    const deltaX = e.touches[0].clientX - touchStart.current.x;
    const deltaY = e.touches[0].clientY - touchStart.current.y;

    // Only handle horizontal swipes - if vertical movement is dominant, bail out
    if (!swiping.current && Math.abs(deltaY) > Math.abs(deltaX)) {
      touchStart.current = null;
      return;
    }

    swiping.current = true;
    touchDelta.current = deltaX;

    // Prevent vertical scrolling while swiping horizontally
    if (Math.abs(deltaX) > 10) {
      e.preventDefault();
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!touchStart.current) return;

    const delta = touchDelta.current;

    if (delta < -threshold && onSwipeLeft) {
      onSwipeLeft();
    } else if (delta > threshold && onSwipeRight) {
      onSwipeRight();
    }

    touchStart.current = null;
    touchDelta.current = 0;
    swiping.current = false;
  }, [onSwipeLeft, onSwipeRight, threshold]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
    };
  }, [ref, handleTouchStart, handleTouchMove, handleTouchEnd]);
};

export default useSwipe;
