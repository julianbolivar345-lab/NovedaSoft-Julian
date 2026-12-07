import React from 'react';

export const PageHeader = ({
  modulo = '',
  title = '',
  subtitle = '',
  actions,
  className = '',
}) => {
  return (
    <div className={`page-header ${className}`}>
      <div>
        {modulo && (
          <div className="nsw-eyebrow-pill">
            <span className="nsw-dot green" />
            <span>{modulo}</span>
          </div>
        )}
        {title && <h1 className="page-title">{title}</h1>}
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>

      {actions && (
        <div className="action-buttons-group">{actions}</div>
      )}
    </div>
  );
};

export default PageHeader;
