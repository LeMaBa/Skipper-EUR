import { useApp } from '../../context/AppContext';

const CategoryBadge = ({ category, size = 'md' }) => {
  const { categories } = useApp();
  const categoryData = categories.find(c => c.name === category);
  const color = categoryData?.color || '#6B7280';

  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1'
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${sizeClasses[size]}`}
      style={{
        backgroundColor: `${color}15`,
        color: color,
        borderWidth: '1px',
        borderColor: `${color}40`
      }}
    >
      {category}
    </span>
  );
};

export default CategoryBadge;
