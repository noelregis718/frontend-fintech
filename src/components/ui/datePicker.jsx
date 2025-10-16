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
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="p-1 rounded hover:bg-gray-100">‹</button>
            <div className="text-sm font-medium text-gray-900">
              {view.toLocaleString('default', { month: 'long' })} {view.getFullYear()}
            </div>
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
        </div>
      </div>
    </div>
  );
}


