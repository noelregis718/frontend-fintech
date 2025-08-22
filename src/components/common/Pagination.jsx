import React from 'react';
import { Button } from '../ui/button';

export default function Pagination({ page = 1, onPrev, onNext, disabledPrev, disabledNext }) {
  return (
    <div className="flex items-center gap-2">
      <Button onClick={onPrev} disabled={disabledPrev} className="bg-gray-200 hover:bg-gray-300 text-gray-900 border border-gray-300">Prev</Button>
      <span className="text-sm text-gray-600">Page {page}</span>
      <Button onClick={onNext} disabled={disabledNext} className="bg-gray-200 hover:bg-gray-300 text-gray-900 border border-gray-300">Next</Button>
    </div>
  );
}


