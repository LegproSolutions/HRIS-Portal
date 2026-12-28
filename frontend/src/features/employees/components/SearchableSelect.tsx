import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search } from 'lucide-react';

interface Option {
  id: string | number;
  name: string;
}

interface SearchableSelectProps {
  value: string;
  onChange: (val: string) => void;
  options: Option[];
  placeholder: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className = '',
  error = false
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Clear search query when dropdown closes/opens
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
    }
  }, [isOpen]);

  const filteredOptions = options.filter(opt =>
    opt.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedOption = options.find(opt => opt.name === value);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-3.5 py-2 text-sm rounded-xl border bg-white text-slate-900 transition-all text-left outline-none cursor-pointer min-h-[42px]
          ${error ? 'border-red-400 focus:border-red-400 focus:ring-1 focus:ring-red-400' : 'border-[#E2E8F0] focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]'}
          ${disabled ? 'bg-slate-50 border-[#E2E8F0] text-slate-400 cursor-not-allowed opacity-75' : 'hover:border-slate-300'}
          ${className}
        `}
      >
        <span className={value ? 'text-slate-900 font-medium' : 'text-slate-400'}>
          {selectedOption ? selectedOption.name : placeholder}
        </span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1.5 bg-white border border-[#E2E8F0] rounded-xl shadow-lg max-h-60 overflow-hidden flex flex-col animate-in fade-in-50 slide-in-from-top-1 duration-200">
          <div className="relative p-2 border-b border-[#F1F5F9] shrink-0">
            <Search className="absolute left-4.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-800 rounded-lg border border-[#E2E8F0] focus:border-[#4F46E5] focus:outline-none bg-slate-50/50"
              autoFocus
            />
          </div>
          <div className="overflow-y-auto flex-1 py-1 max-h-[180px]">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange(opt.name);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2 text-xs hover:bg-slate-50 transition-colors cursor-pointer
                    ${value === opt.name ? 'bg-indigo-50/60 font-semibold text-[#4F46E5]' : 'text-slate-700'}
                  `}
                >
                  {opt.name}
                </button>
              ))
            ) : (
              <div className="px-3.5 py-3 text-xs text-slate-400 text-center">
                No results found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
