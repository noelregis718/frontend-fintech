import React from 'react';
import { Button } from '../ui/button';

export default function Pagination({ page = 1, onPrev, onNext, disabledPrev, disabledNext }) {
  return (
    <div className="flex items-center justify-center gap-3 pt-4">
      <Button 
        onClick={onPrev} 
        disabled={disabledPrev} 
        variant="outline"
        size="sm"
        className="bg-white hover:bg-gray-50 text-gray-700 border-gray-300 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white transition-all duration-200 shadow-sm hover:shadow-md"
      >
        ← Prev
      </Button>
      <div className="flex items-center justify-center bg-gray-50 rounded-lg px-4 py-2 min-w-[80px]">
        <span className="text-sm font-medium text-gray-600">Page {page}</span>
      </div>
      <Button 
        onClick={onNext} 
        disabled={disabledNext} 
        variant="outline"
        size="sm"
        className="bg-white hover:bg-gray-50 text-gray-700 border-gray-300 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white transition-all duration-200 shadow-sm hover:shadow-md"
      >
        Next →
      </Button>
    </div>
  );
}


