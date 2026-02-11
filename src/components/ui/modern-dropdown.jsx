import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function ModernDropdown({
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
  triggerClassName = "",
  disabled = false,
  direction = "down"
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (option) => {
    onChange && onChange(option.value);
    setOpen(false);
  };

  const selectedOption = options.find(option => option.value === value);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <style>{`
        .modern-dropdown-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .modern-dropdown-scroll::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .modern-dropdown-scroll::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        .modern-dropdown-scroll::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
      <button
        type="button"
        onClick={() => !disabled && setOpen(!open)}
        disabled={disabled}
        className={`relative flex h-12 w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-4 pr-4 text-sm shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed ${triggerClassName}`}
      >
        <span className={`${selectedOption ? 'text-gray-900' : 'text-gray-500'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <div className={`absolute ${direction === 'up' ? 'bottom-full mb-1' : 'top-full mt-1'} left-0 right-0 z-[9999] rounded-xl border border-gray-200 bg-white shadow-xl ring-1 ring-black/5 transition-all duration-200 ${open ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-2'
        }`}>
        <div className={`p-2 ${options.length > 5 ? 'max-h-60 overflow-y-auto modern-dropdown-scroll' : ''}`}>
          {options.map((option, index) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSelect(option)}
              className={`w-full flex items-center justify-between px-3 py-3 rounded-lg text-left text-sm transition-all duration-150 hover:bg-purple-50 hover:text-purple-700 ${value === option.value
                ? 'bg-purple-100 text-purple-700'
                : 'text-gray-700 hover:bg-gray-50'
                }`}
            >
              <div className="flex items-center gap-3">
                {option.icon && (
                  <span className="text-lg">{option.icon}</span>
                )}
                <span className="font-medium">{option.label}</span>
              </div>
              {value === option.value && (
                <Check className="w-4 h-4 text-purple-600" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
