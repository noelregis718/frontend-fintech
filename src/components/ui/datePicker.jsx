import React from "react";

function formatISO(date) {
  if (!date) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function DatePicker({ value, onChange, placeholder = "Select date", triggerClassName = "" }) {
  const [open, setOpen] = React.useState(false);
  const [showYearPicker, setShowYearPicker] = React.useState(false);
  const parsed = value ? new Date(value) : null;
  const [view, setView] = React.useState(() => parsed || new Date());

  const startOfMonth = new Date(view.getFullYear(), view.getMonth(), 1);
  const endOfMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0);
  const startWeekday = startOfMonth.getDay();
  const daysInMonth = endOfMonth.getDate();

  const days = [];
  for (let i = 0; i < startWeekday; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(new Date(view.getFullYear(), view.getMonth(), d));

  const handleSelect = (d) => {
    if (!d) return;
    const iso = formatISO(d);
    onChange && onChange(iso);
    setOpen(false);
  };

  const handleMonthYearClick = () => {
    setShowYearPicker(!showYearPicker);
  };

  const handleYearSelect = (year) => {
    setView(new Date(year, view.getMonth(), 1));
    setShowYearPicker(false);
  };

  const handleMonthSelect = (month) => {
    setView(new Date(view.getFullYear(), month, 1));
    setShowYearPicker(false);
  };

  // Generate years for year picker (current year ± 50 years)
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let year = currentYear - 50; year <= currentYear + 50; year++) {
    years.push(year);
  }

  // Generate months
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`relative flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 pr-8 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${triggerClassName}`}
      >
        <span className="text-gray-900">{value ? value : placeholder}</span>
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500">
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"/></svg>
        </span>
      </button>

      <div className={`absolute top-full left-0 right-0 mt-1 z-50 rounded-lg border border-gray-200 bg-white/95 backdrop-blur-sm shadow-lg ring-1 ring-black/5 ${open ? 'block' : 'hidden'}`}>
        <div className="p-3">
          {!showYearPicker ? (
            <>
              <div className="flex items-center justify-between mb-2">
                <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="p-1 rounded hover:bg-gray-100">‹</button>
                <button 
                  type="button" 
                  onClick={handleMonthYearClick}
                  className="text-sm font-medium text-gray-900 hover:text-indigo-600 hover:bg-gray-50 px-2 py-1 rounded transition-colors"
                >
                  {view.toLocaleString('default', { month: 'long' })} {view.getFullYear()}
                </button>
                <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="p-1 rounded hover:bg-gray-100">›</button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-gray-500 mb-1">
                {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (<div key={d}>{d}</div>))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {days.map((d, idx) => {
                  const isSelected = value && d && formatISO(d) === value;
                  return (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => handleSelect(d)}
                      className={`h-8 rounded-md text-sm ${d ? 'hover:bg-gray-100' : ''} ${isSelected ? 'bg-indigo-600 text-white hover:bg-indigo-600' : ''}`}
                      disabled={!d}
                    >
                      {d ? d.getDate() : ''}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <button 
                  type="button" 
                  onClick={handleMonthYearClick}
                  className="text-sm font-medium text-gray-900 hover:text-indigo-600 hover:bg-gray-50 px-2 py-1 rounded transition-colors"
                >
                  ← Back to Calendar
                </button>
                <div className="text-sm font-medium text-gray-900">
                  Select Year & Month
                </div>
              </div>
              
              {/* Year Selection */}
              <div className="mb-4">
                <div className="text-xs font-medium text-gray-700 mb-2">Year</div>
                <div className="max-h-32 overflow-y-auto border border-gray-200 rounded-lg">
                  <div className="grid grid-cols-4 gap-1 p-2">
                    {years.map(year => (
                      <button
                        key={year}
                        type="button"
                        onClick={() => handleYearSelect(year)}
                        className={`h-8 rounded text-sm hover:bg-gray-100 ${
                          year === view.getFullYear() 
                            ? 'bg-indigo-600 text-white hover:bg-indigo-600' 
                            : 'text-gray-700'
                        }`}
                      >
                        {year}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Month Selection */}
              <div>
                <div className="text-xs font-medium text-gray-700 mb-2">Month</div>
                <div className="grid grid-cols-3 gap-1">
                  {months.map((month, index) => (
                    <button
                      key={month}
                      type="button"
                      onClick={() => handleMonthSelect(index)}
                      className={`h-8 rounded text-sm hover:bg-gray-100 ${
                        index === view.getMonth() 
                          ? 'bg-indigo-600 text-white hover:bg-indigo-600' 
                          : 'text-gray-700'
                      }`}
                    >
                      {month.substring(0, 3)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}


