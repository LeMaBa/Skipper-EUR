import { useRef, useState } from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import useSwipe from '../../hooks/useSwipe';

const SwipeableCard = ({ children, onEdit, onDelete, disabled = false }) => {
  const cardRef = useRef(null);
  const [swipeAction, setSwipeAction] = useState(null); // 'edit' | 'delete' | null

  useSwipe(cardRef, {
    onSwipeLeft: () => {
      if (!disabled) setSwipeAction(swipeAction === 'delete' ? null : 'delete');
    },
    onSwipeRight: () => {
      if (!disabled) setSwipeAction(swipeAction === 'edit' ? null : 'edit');
    },
    threshold: 80
  });

  const handleAction = () => {
    if (swipeAction === 'edit' && onEdit) {
      onEdit();
    } else if (swipeAction === 'delete' && onDelete) {
      onDelete();
    }
    setSwipeAction(null);
  };

  return (
    <div ref={cardRef} className="relative overflow-hidden rounded-lg">
      {/* Swipe action background */}
      {swipeAction && (
        <div
          className={`absolute inset-0 flex items-center ${
            swipeAction === 'delete'
              ? 'justify-end bg-red-500'
              : 'justify-start bg-blue-500'
          } rounded-lg`}
        >
          <button
            onClick={handleAction}
            className="flex items-center gap-2 px-6 text-white font-medium"
          >
            {swipeAction === 'delete' ? (
              <>
                <Trash2 size={20} />
                <span className="text-sm">Löschen</span>
              </>
            ) : (
              <>
                <Edit2 size={20} />
                <span className="text-sm">Bearbeiten</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Card content */}
      <div
        className={`relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 transition-transform ${
          swipeAction === 'delete'
            ? '-translate-x-28'
            : swipeAction === 'edit'
            ? 'translate-x-28'
            : ''
        }`}
        onClick={() => swipeAction && setSwipeAction(null)}
      >
        {children}
      </div>
    </div>
  );
};

export default SwipeableCard;
