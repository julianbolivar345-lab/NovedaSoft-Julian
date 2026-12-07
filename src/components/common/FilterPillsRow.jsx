import React from 'react';

export const FilterPillsRow = ({
  items = [],
  activeKey = 'todos',
  onChange,
  className = '',
}) => {
  return (
    <div className={`filter-pills-row ${className}`}>
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            className={`filter-pill ${isActive ? 'nsw-filter-pill--active' : ''}`}
            onClick={() => onChange(item.key)}
          >
            {item.dot && (
              <span
                className={`dot ${item.dotColor || ''}`}
                style={{ backgroundColor: item.dotColor }}
              />
            )}
            <span>{item.label}</span>
            <span className="pill-count">{item.count ?? 0}</span>
          </button>
        );
      })}
    </div>
  );
};

export default FilterPillsRow;
