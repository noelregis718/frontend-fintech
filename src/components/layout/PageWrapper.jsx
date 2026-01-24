import React from 'react';
import { cn } from '../../lib/utils';

export default function PageWrapper({ children, wrapperClassName, contentClassName }) {
  return (
    <div className={cn("w-full min-h-full p-6", wrapperClassName)}>
      <div className={cn("w-full min-h-full", contentClassName)}>
        {children}
      </div>
    </div>
  );
}
