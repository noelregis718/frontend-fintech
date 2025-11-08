import React from 'react';
import { cn } from '../../lib/utils';

/**
 * Consistent page wrapper that aligns content relative to the sidebar.
 * Ensures uniform horizontal spacing and background styling across pages.
 */
export default function PageWrapper({
  children,
  wrapperClassName = '',
  contentClassName = '',
  contentProps = {}
}) {
  return (
    <div
      className={cn(
        'min-h-screen bg-[#f2ebfa] px-4 py-6 sm:px-6 lg:px-8 xl:px-10',
        'transition-[padding] duration-200 ease-in-out',
        wrapperClassName
      )}
    >
      <div
        {...contentProps}
        className={cn(
          'w-full max-w-screen-2xl mx-auto lg:mx-0',
          'transition-[max-width] duration-200 ease-in-out',
          contentClassName,
          contentProps?.className
        )}
      >
        {children}
      </div>
    </div>
  );
}

