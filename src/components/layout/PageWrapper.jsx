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
    <div className={cn('min-h-screen bg-[#f2ebfa] p-6', wrapperClassName)}>
      <div
        {...contentProps}
        className={cn('w-full max-w-[1200px] mr-auto ml-0', contentClassName, contentProps?.className)}
      >
        {children}
      </div>
    </div>
  );
}

