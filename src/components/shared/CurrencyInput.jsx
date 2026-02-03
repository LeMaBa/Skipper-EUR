import { useState, useEffect } from 'react';
import { formatCurrency } from '../../utils/formatCurrency';

const CurrencyInput = ({ value, onChange, placeholder = '0,00 €', className = '', ...props }) => {
  const [displayValue, setDisplayValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused && value) {
      setDisplayValue(formatCurrency(value));
    } else if (!isFocused) {
      setDisplayValue('');
    }
  }, [value, isFocused]);

  const handleFocus = () => {
    setIsFocused(true);
    setDisplayValue(value ? value.toString() : '');
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (value) {
      setDisplayValue(formatCurrency(value));
    }
  };

  const handleChange = (e) => {
    const inputValue = e.target.value;
    // Erlaube nur Zahlen, Komma und Punkt
    const cleaned = inputValue.replace(/[^\d,.-]/g, '').replace(',', '.');
    const numValue = parseFloat(cleaned) || 0;
    onChange(numValue);
    setDisplayValue(inputValue);
  };

  return (
    <input
      type="text"
      value={isFocused ? displayValue : (displayValue || '')}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500 ${className}`}
      {...props}
    />
  );
};

export default CurrencyInput;
