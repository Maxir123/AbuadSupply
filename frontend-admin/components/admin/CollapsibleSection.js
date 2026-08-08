import React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

/**
 * Generic collapsible card used to house each level of the category
 * hierarchy (Category / Subcategory / Sub-subcategory). Sections open
 * independently of one another.
 *
 * filterLabel/onClearFilter render a small dismissible chip in the header
 * when this section is currently being filtered by a selection made in
 * the level above it (e.g. "In: Electronics ×").
 */
const CollapsibleSection = ({
  icon: Icon,
  iconBg = 'bg-blue-100',
  iconColor = 'text-blue-600',
  title,
  count,
  isOpen,
  onToggle,
  filterLabel,
  onClearFilter,
  children,
}) => {
  return (
    <div className="bg-white rounded border border-gray-100 shadow-sm overflow-hidden">
      <div
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
        className="flex flex-wrap items-center gap-2 p-2 cursor-pointer select-none"
      >
        {isOpen ? (
          <ChevronDown size={16} className="text-gray-400 shrink-0" />
        ) : (
          <ChevronRight size={16} className="text-gray-400 shrink-0" />
        )}
        <div className={`w-6 h-6 rounded ${iconBg} flex items-center justify-center ${iconColor} shrink-0`}>
          <Icon size={14} />
        </div>
        <h2 className="text-sm font-bold text-gray-800">{title}</h2>
        <Badge variant="secondary" className="text-xs shrink-0">
          {count}
        </Badge>
        {filterLabel && (
          <span
            onClick={(e) => {
              e.stopPropagation();
              onClearFilter?.();
            }}
            className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full hover:bg-blue-100 transition shrink-0"
            title="Clear filter"
          >
            {filterLabel} <span className="font-bold">×</span>
          </span>
        )}
      </div>
      {isOpen && <div className="border-t border-gray-100">{children}</div>}
    </div>
  );
};

export default CollapsibleSection;
