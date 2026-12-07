import React from 'react';
import Button from '../Button/Button';

export const ConfirmModal = ({
  isOpen = false,
  onClose,
  onConfirm,
  title = '¿Confirmar acción?',
  message = '',
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  confirmVariant = 'danger',
  className = '',
}) => {
  if (!isOpen) return null;

  return (
    <div className={`nsw-modal-backdrop ${className}`} onClick={onClose}>
      <div className="nsw-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nsw-modal-header">
          <div>
            <h3>{title}</h3>
            {message && <p>{message}</p>}
          </div>
          <button type="button" className="nsw-modal-close" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="nsw-modal-footer">
          <Button variant="secondary" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
