import React from 'react';

interface ReedLogoProps {
  size?: 'sm' | 'md' | 'lg';
  withDot?: boolean;
  className?: string;
}

export function ReedLogo({ size = 'md', withDot = false, className = '' }: ReedLogoProps) {
  const containerClass =
    size === 'lg'
      ? 'w-16 h-16 rounded-[12px] bg-light-primary border border-light-primary-container'
      : size === 'sm'
      ? 'w-7 h-7 rounded-[4px] bg-light-primary'
      : 'w-8 h-8 rounded-[4px] bg-light-primary';

  const svgSize = size === 'lg' ? 32 : size === 'sm' ? 16 : 18;

  return (
    <div className={`inline-flex items-center justify-center shrink-0 ${containerClass} ${className}`}>
      <svg width={svgSize} height={svgSize} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="6" y="7" width="20" height="3" rx="1" fill="#FFFFFF" />
        <rect x="6" y="14.5" width="14" height="3" rx="1" fill="#C1ECD4" />
        <rect x="6" y="22" width="18" height="3" rx="1" fill="#FFFFFF" />
        {withDot && <circle cx="24.5" cy="16" r="2.2" fill="#D97706" />}
      </svg>
    </div>
  );
}
