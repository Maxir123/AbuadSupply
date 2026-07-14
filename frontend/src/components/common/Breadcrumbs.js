import React from "react";
import Link from "next/link";
import { capitalizeWords } from "@/lib/utils";

const Breadcrumbs = ({ items = [] }) => {
  if (!items || items.length === 0) return null;

  return (
    <nav className="text-[10px] sm:text-xs text-gray-500 mb-2 sm:mb-3" aria-label="Breadcrumb">
      <ol className="flex items-center gap-0.5 sm:gap-1 flex-wrap">
        <li>
          <Link href="/" className="text-blue-600 hover:underline">
            Home
          </Link>
        </li>
        {items.map((item, index) => (
          <React.Fragment key={index}>
            <li className="text-gray-400 select-none">›</li>
            <li>
              {item.href ? (
                <Link href={item.href} className="text-blue-600 hover:underline">
                  {capitalizeWords(item.label)}
                </Link>
              ) : (
                <span className="text-gray-700 font-medium">
                  {capitalizeWords(item.label)}
                </span>
              )}
            </li>
          </React.Fragment>
        ))}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;