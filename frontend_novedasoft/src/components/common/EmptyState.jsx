import React from 'react';
import Button from '../Button/Button';

export const EmptyState = ({
  message = 'No se encontraron registros.',
  onReset,
  resetLabel = 'Restablecer filtros',
  className = '',
}) => {
  return (
    <div className={`empty-state ${className}`}>
      <p>{message}</p>
      {onReset && (
        <Button variant="secondary" onClick={onReset}>
          {resetLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
