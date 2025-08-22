import React from 'react';

export default function SkeletonList({ rows = 5 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="animate-pulse h-10 bg-slate-200 rounded" />
      ))}
    </div>
  );
}


