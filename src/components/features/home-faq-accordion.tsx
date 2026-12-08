"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export interface HomeFaqItem {
    question: string;
    answer: string;
}

export function HomeFaqAccordion({ items }: { items: HomeFaqItem[] }) {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    return (
        <div className="divide-y divide-slate-200 border-y border-slate-200">
            {items.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                    <div key={idx} className="py-1">
                        <button
                            type="button"
                            onClick={() => setOpenIndex(isOpen ? null : idx)}
                            aria-expanded={isOpen}
                            className="w-full flex items-center justify-between gap-4 py-5 text-left group cursor-pointer"
                        >
                            <span className="text-base md:text-[17px] font-semibold text-[#1F2D3D] group-hover:text-[#D59B2B] transition-colors">
                                {item.question}
                            </span>
                            <ChevronDown
                                className={`w-5 h-5 shrink-0 text-slate-400 group-hover:text-[#D59B2B] transition-transform duration-200 ${
                                    isOpen ? "rotate-180 text-[#D59B2B]" : ""
                                }`}
                                aria-hidden="true"
                            />
                        </button>
                        <div
                            className={`grid transition-all duration-200 ease-out ${
                                isOpen ? "grid-rows-[1fr] opacity-100 pb-5" : "grid-rows-[0fr] opacity-0"
                            }`}
                        >
                            <div className="overflow-hidden">
                                <p className="text-slate-600 leading-relaxed text-sm md:text-[15px] pr-8">
                                    {item.answer}
                                </p>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
