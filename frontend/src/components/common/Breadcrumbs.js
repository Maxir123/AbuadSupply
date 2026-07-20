import React from "react";
import Link from "next/link";
import { capitalizeWords } from "@/lib/utils";

const Breadcrumbs = ({ items = [] }) => {
  if (!items || items.length === 0) return null;

  return (
    <nav 
      className="bg-white shadow-sm rounded-lg p-2 sm:p-3 mb-3 sm:mb-4" 
      aria-label="Breadcrumb"
    >
      <ol className="flex items-center gap-1 sm:gap-1.5 flex-wrap text-xs sm:text-sm md:text-base text-gray-600">
        <li>
          <Link href="/" className="text-blue-600 hover:underline font-medium">
            Home
          </Link>
        </li>
        {items.map((item, index) => (
          <React.Fragment key={index}>
            <li className="text-gray-400 select-none font-light">/</li>
            <li>
              {item.href ? (
                <Link href={item.href} className="text-blue-600 hover:underline font-medium">
                  {capitalizeWords(item.label)}
                </Link>
              ) : (
                <span className="text-gray-800 font-semibold">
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