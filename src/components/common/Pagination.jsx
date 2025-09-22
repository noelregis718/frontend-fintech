import React from 'react';
import { Button } from '../ui/button';

export default function Pagination({ page = 1, onPrev, onNext, disabledPrev, disabledNext }) {
  return (
    <div className="flex items-center justify-center gap-2 pt-4">
      <Button 
        onClick={onPrev} 
        disabled={disabledPrev} 
        className="bg-gray-200 hover:bg-gray-300 text-gray-900 border border-gray-300 rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Prev
      </Button>
      <span className="text-sm text-gray-600 px-3 py-2">Page {page}</span>
      <Button 
        onClick={onNext} 
        disabled={disabledNext} 
        className="bg-gray-200 hover:bg-gray-300 text-gray-900 border border-gray-300 rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Next
      </Button>
    </div>
  );
}


