"use client";

import React from "react";
import MarkdownRenderer from "./MarkdownRenderer";
import { cn } from "@/lib/utils";

/**
 * AI 분석 텍스트 전용 렌더링 컴포넌트
 * 
 * AI가 생성한 텍스트에 포함된 마크다운(**볼드**, *이탤릭* 등)을 
 * 자동으로 렌더링합니다.
 * 
 * @example
 * // 기본 사용
 * <AIAnalysisText content={summary.overall_summary} />
 * 
 * // 인라인 모드 (목표가 등 짧은 텍스트)
 * <AIAnalysisText content={target} inline />
 * 
 * // 배열 렌더링
 * {risks.map((risk, i) => (
 *   <AIAnalysisText key={i} content={risk} />
 * ))}
 */
interface AIAnalysisTextProps {
  /** AI가 생성한 텍스트 (마크다운 포함 가능) */
  content: string | null | undefined;
  /** 인라인 모드 - 블록 요소 대신 span으로 렌더링 */
  inline?: boolean;
  /** 추가 CSS 클래스 */
  className?: string;
  /** 내용이 없을 때 표시할 대체 텍스트 */
  fallback?: string;
}

export default function AIAnalysisText({
  content,
  inline = false,
  className = "",
  fallback = "-",
}: AIAnalysisTextProps) {
  // 내용이 없으면 fallback 표시
  if (!content || content.trim() === "") {
    return <span className={cn("text-muted-foreground", className)}>{fallback}</span>;
  }

  // 인라인 모드: 짧은 텍스트용 (목표가, 수치 등)
  if (inline) {
    return (
      <span className={cn("inline", className)}>
        <MarkdownRenderer content={content} className="inline [&>p]:inline [&>p]:m-0" />
      </span>
    );
  }

  // 기본 모드: 블록 텍스트용
  return (
    <MarkdownRenderer content={content} className={className} />
  );
}
