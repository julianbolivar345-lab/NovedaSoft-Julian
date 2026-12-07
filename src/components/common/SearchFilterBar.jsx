import React from 'react';
import { Search, X } from 'lucide-react';

export const SearchFilterBar = ({
  value = '',
  onChange,
  onClear,
  placeholder = 'Buscar...',
  showShortcut = true,
  inputRef,
  className = '',
}) => {
  return (
    <div className={`search-box-wrapper ${className}`}>
      <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        ref={inputRef}
        type="text"
        className="nsw-search-input"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && onClear ? (
        <button type="button" className="nsw-clear-btn" onClick={onClear} aria-label="Limpiar búsqueda">
          <X size={14} />
        </button>
      ) : (
        showShortcut && (
          <div className="shortcut-kbd-group hide-mobile">
            <span>Ctrl</span>
            <span>+</span>
            <span>K</span>
          </div>
        )
      )}
    </div>
  );
};

export default SearchFilterBar;
