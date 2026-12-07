import React from 'react';
import { X } from 'lucide-react';
import Button from '../Button/Button';

export const DetailDrawer = ({
  isOpen = false,
  onClose,
  title = 'Detalle',
  subtitle = '',
  radicado = '',
  children,
  footerActions,
  className = '',
}) => {
  if (!isOpen) return null;

  return (
    <div className={`nsw-drawer-overlay ${className}`} onClick={onClose}>
      <aside className="nsw-drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="nsw-drawer-header">
          <div>
            {radicado && (
              <span className="drawer-radicado">{radicado}</span>
            )}
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="nsw-drawer-close-btn" onClick={onClose} aria-label="Cerrar detalle">
            <X size={18} />
          </button>
        </div>

        <div className="nsw-drawer-body">
          {children}
        </div>

        {footerActions && (
          <div className="nsw-drawer-footer">
            {footerActions}
          </div>
        )}
      </aside>
    </div>
  );
};

export default DetailDrawer;
