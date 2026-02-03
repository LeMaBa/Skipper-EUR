import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ size = 'md', text = 'Lädt...' }) => {
  const sizeClasses = {
    sm: 24,
    md: 32,
    lg: 48
  };

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <Loader2 size={sizeClasses[size]} className="animate-spin text-primary mb-3" />
      {text && <p className="text-sm text-gray-600">{text}</p>}
    </div>
  );
};

export default LoadingSpinner;
