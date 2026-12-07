import React from 'react';

const VARIANT_MAP = {
  bloqueante: 'nsw-badge--bloqueante',
  parcial: 'nsw-badge--parcial',
  menor: 'nsw-badge--menor',
  operativo: 'nsw-badge--operativo',
  mantenimiento: 'nsw-badge--mantenimiento',
  revision: 'nsw-badge--revision',
  success: 'nsw-badge--operativo',
  warning: 'nsw-badge--parcial',
  danger: 'nsw-badge--mantenimiento',
  info: 'nsw-badge--revision',
  default: 'nsw-badge--operativo',
};

export const StatusBadge = ({
  estado = '',
  variant = 'default',
  className = '',
  showDot = true,
}) => {
  const badgeClass = VARIANT_MAP[variant] || VARIANT_MAP.default;
  const colorMap = {
    bloqueante: '#ba1a1a',
    parcial: '#3c627f',
    menor: '#d97706',
    operativo: '#39a900',
    mantenimiento: '#ba1a1a',
    revision: '#3c627f',
    success: '#39a900',
    warning: '#d97706',
    danger: '#ba1a1a',
    info: '#3c627f',
    default: '#39a900',
  };
  const dotColor = colorMap[variant] || colorMap.default;

  return (
    <span className={`nsw-badge ${badgeClass} ${className}`}>
      {showDot && <span className="dot" style={{ backgroundColor: dotColor }} />}
      {estado}
    </span>
  );
};

export default StatusBadge;
