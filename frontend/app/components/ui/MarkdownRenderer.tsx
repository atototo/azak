"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
    content: string;
    className?: string;
}

export default function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
    // 수치 자동 강조 로직 (6.3.3) - AI가 누락한 경우에도 대비
    const enhanceContent = (text: string) => {
        if (!text) return text;
        // 이미 굵게 표시된 수치는 중복 처리하지 않음
        // (금액: 10,000원, 수익률: +15.5%, -5%)
        return text.replace(
            /(?<!\*\*)(\d{1,3}(,\d{3})*원|\+?-?\d+(\.\d+)?%)(?!\*\*)/g,
            "**$1**"
        );
    };

    const enhancedContent = enhanceContent(content);

    return (
        <div className={`prose prose-sm dark:prose-invert max-w-none ${className}`}>
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    h1: ({ ...props }) => <h1 className="text-xl font-bold mb-3 text-white border-b border-white/10 pb-2" {...props} />,
                    h2: ({ ...props }) => <h2 className="text-lg font-bold mb-3 text-white mt-5 flex items-center gap-2" {...props} />,
                    h3: ({ ...props }) => <h3 className="text-base font-bold mb-2 text-white mt-4" {...props} />,
                    p: ({ ...props }) => <p className="text-white leading-relaxed mb-4 last:mb-0" {...props} />,
                    ul: ({ ...props }) => <ul className="list-disc pl-5 space-y-2 mb-4" {...props} />,
                    ol: ({ ...props }) => <ol className="list-decimal pl-5 space-y-2 mb-4" {...props} />,
                    li: ({ ...props }) => <li className="text-white font-medium" {...props} />,
                    strong: ({ ...props }) => (
                        <strong className="font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-md inline-block align-baseline" {...props} />
                    ),
                    blockquote: ({ ...props }) => (
                        <blockquote className="border-l-4 border-primary/40 pl-4 py-2 my-3 text-slate-300 italic bg-white/5 rounded-r" {...props} />
                    ),
                }}
            >
                {enhancedContent}
            </ReactMarkdown>
        </div>
    );
}
