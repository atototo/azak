# LLM-as-a-Judge 설계

> AI가 AI 분석의 품질을 자동 평가

## 1. 개요

### 1.1 목적
사람 평가 없이 LLM(GPT-4o)이 Investment Report의 **분석 품질**을 자동 평가

### 1.2 평가 대상
```
Investment Report 구성요소:
├─ overall_summary (종합 의견)
├─ recommendation (투자 추천)
├─ short_term_scenario (단기 시나리오)
├─ risk_factors (리스크 요인)
├─ opportunity_factors (기회 요인)
├─ reasoning (분석 근거)
└─ price_targets (목표가/지지선)
```

### 1.3 핵심 원칙
- **Structured Output**: JSON 형식으로 점수 + 근거 출력
- **Chain-of-Thought**: 평가 전 분석 과정 명시
- **Multi-aspect**: 여러 차원에서 독립적으로 평가
- **Calibration**: 편향 보정 메커니즘 적용

---

## 2. 평가 차원 (Evaluation Dimensions)

### 2.1 차원 정의

| 차원 | 설명 | 가중치 |
|------|------|--------|
| **논리적 일관성** | 분석 내 모순 없음, 흐름 자연스러움 | 20% |
| **근거의 적절성** | 주장을 뒷받침하는 데이터/논거 | 25% |
| **리스크 분석** | 리스크 요인 식별 및 대응 방안 | 20% |
| **시장 상황 반영** | 현재 시장 환경 고려 여부 | 15% |
| **액셔너블 인사이트** | 실제 투자 결정에 도움되는 구체성 | 20% |

### 2.2 점수 체계

```
각 차원: 1-5점 (정수)

1점: 매우 부족 - 해당 차원이 거의 없거나 심각한 결함
2점: 부족 - 기본적인 시도는 있으나 불충분
3점: 보통 - 기본은 충족하나 개선 여지 많음
4점: 양호 - 충분히 좋으나 일부 보완 필요
5점: 우수 - 전문가 수준, 보완 불필요
```

---

## 3. 프롬프트 설계

### 3.1 시스템 프롬프트

```
You are an expert financial analyst evaluating AI-generated stock analysis reports.

Your task is to assess the QUALITY of the analysis, not whether the prediction was correct.
(Prediction accuracy is measured separately with actual price data)

## Evaluation Criteria

1. **Logical Consistency** (논리적 일관성)
   - No self-contradictions in the analysis
   - Clear logical flow from data to conclusion
   - Recommendation aligns with analysis

2. **Evidence Quality** (근거의 적절성)
   - Claims supported by specific data points
   - Relevant financial metrics cited
   - Sources of information identifiable

3. **Risk Analysis** (리스크 분석)
   - Key risks identified comprehensively
   - Realistic downside scenarios considered
   - Mitigation strategies or stop-loss rationale

4. **Market Context** (시장 상황 반영)
   - Current market conditions acknowledged
   - Sector trends considered
   - Macro factors (if relevant) included

5. **Actionable Insight** (액셔너블 인사이트)
   - Specific entry/exit points provided
   - Timeframe clearly stated
   - Practical for actual trading decisions

## Output Format

Return a JSON object with the following structure:
{
  "evaluation": {
    "logical_consistency": {
      "score": <1-5>,
      "reasoning": "<brief explanation>"
    },
    "evidence_quality": {
      "score": <1-5>,
      "reasoning": "<brief explanation>"
    },
    "risk_analysis": {
      "score": <1-5>,
      "reasoning": "<brief explanation>"
    },
    "market_context": {
      "score": <1-5>,
      "reasoning": "<brief explanation>"
    },
    "actionable_insight": {
      "score": <1-5>,
      "reasoning": "<brief explanation>"
    }
  },
  "overall_comment": "<1-2 sentence summary>",
  "major_strengths": ["<strength 1>", "<strength 2>"],
  "areas_for_improvement": ["<area 1>", "<area 2>"]
}

Be fair and consistent. Avoid position bias (don't favor bullish/bearish).
Focus on analysis quality, not prediction outcome.
```

### 3.2 유저 프롬프트 템플릿

```
## Stock Analysis Report to Evaluate

**Stock:** {stock_name} ({stock_code})
**Date:** {analysis_date}
**Model:** {model_name}

---

### Overall Summary
{overall_summary}

### Recommendation
{recommendation}

### Short-term Scenario
{short_term_scenario}

### Risk Factors
{risk_factors}

### Opportunity Factors
{opportunity_factors}

### Reasoning
{reasoning}

### Price Targets
- Target Price: {target_price:,}원 ({target_pct:+.1f}%)
- Support Price: {support_price:,}원 ({support_pct:+.1f}%)
- Base Price: {base_price:,}원

---

**Additional Context (for reference):**
- Market condition at analysis time: {market_condition}
- Sector: {sector}
- Recent news summary: {news_summary}

Please evaluate this analysis report.
```

---

## 4. 편향 보정 (Bias Mitigation)

### 4.1 알려진 편향

| 편향 | 설명 | 보정 방법 |
|------|------|----------|
| **Position Bias** | 첫 번째 옵션 선호 | 무작위 순서 |
| **Verbosity Bias** | 긴 분석 선호 | 길이 정규화 |
| **Self-enhancement** | 자기 모델 선호 | 모델명 익명화 |
| **Outcome Bias** | 결과 아는 상태로 평가 | 결과 미제공 |

### 4.2 구현 방안

```python
class BiasCorrector:
    """편향 보정 유틸리티"""
    
    @staticmethod
    def anonymize_model(report: dict) -> dict:
        """모델명을 'Model A', 'Model B' 등으로 익명화"""
        report['model_name'] = f"Model {hash(report['model_name']) % 100}"
        return report
    
    @staticmethod
    def normalize_length(text: str, max_chars: int = 2000) -> str:
        """긴 분석을 요약하여 길이 편향 방지"""
        if len(text) > max_chars:
            return text[:max_chars] + "... [truncated]"
        return text
    
    @staticmethod
    def blind_outcome(report: dict) -> dict:
        """실제 결과 정보 제거"""
        outcome_keys = ['actual_price', 'target_achieved', 'support_breached']
        for key in outcome_keys:
            report.pop(key, None)
        return report
```

---

## 5. 평가 파이프라인

### 5.1 플로우

```
[Investment Report 생성]
         │
         ▼
[T+1일 (다음 거래일)]
         │
         ▼
┌─────────────────────────────────────┐
│ LLM Judge Evaluation                │
│                                     │
│ 1. 리포트 전처리 (편향 보정)         │
│ 2. GPT-4o API 호출                  │
│ 3. JSON 파싱 및 검증                │
│ 4. 점수 저장                        │
└─────────────────────────────────────┘
         │
         ▼
[정량 평가와 병합]
         │
         ▼
[최종 점수 산출]
```

### 5.2 코드 구조

```python
class LLMJudgeService:
    """LLM-as-a-Judge 평가 서비스"""
    
    def __init__(self, openai_client):
        self.client = openai_client
        self.system_prompt = SYSTEM_PROMPT
        self.bias_corrector = BiasCorrector()
        
    async def evaluate_report(
        self,
        report: StockAnalysisSummary,
        context: dict = None
    ) -> LLMEvaluation:
        """
        단일 리포트 평가
        
        Args:
            report: 평가 대상 리포트
            context: 추가 컨텍스트 (시장 상황 등)
            
        Returns:
            LLMEvaluation 객체
        """
        # 1. 전처리
        processed = self._preprocess(report, context)
        
        # 2. 프롬프트 생성
        user_prompt = self._build_prompt(processed)
        
        # 3. API 호출
        response = await self.client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0.3  # 일관성을 위해 낮은 temperature
        )
        
        # 4. 파싱 및 검증
        result = self._parse_response(response)
        
        # 5. 저장
        return self._save_evaluation(report.id, result)
    
    def _preprocess(self, report, context):
        """편향 보정 전처리"""
        processed = report.to_dict()
        processed = self.bias_corrector.anonymize_model(processed)
        processed = self.bias_corrector.blind_outcome(processed)
        return processed
    
    def _calculate_weighted_score(self, scores: dict) -> float:
        """가중 평균 점수 계산"""
        weights = {
            'logical_consistency': 0.20,
            'evidence_quality': 0.25,
            'risk_analysis': 0.20,
            'market_context': 0.15,
            'actionable_insight': 0.20
        }
        
        total = sum(
            scores[dim]['score'] * weight
            for dim, weight in weights.items()
        )
        
        # 1-5점을 0-100점으로 변환
        return (total - 1) * 25
```

---

## 6. DB 스키마

### 6.1 새 테이블

```sql
CREATE TABLE llm_evaluations (
    id SERIAL PRIMARY KEY,
    evaluation_id INT REFERENCES model_evaluations(id),
    report_id INT NOT NULL,
    model_id INT NOT NULL,
    stock_code VARCHAR(10) NOT NULL,
    
    -- 차원별 점수 (1-5)
    logical_consistency_score INT,
    logical_consistency_reason TEXT,
    
    evidence_quality_score INT,
    evidence_quality_reason TEXT,
    
    risk_analysis_score INT,
    risk_analysis_reason TEXT,
    
    market_context_score INT,
    market_context_reason TEXT,
    
    actionable_insight_score INT,
    actionable_insight_reason TEXT,
    
    -- 종합
    weighted_score FLOAT,  -- 0-100
    overall_comment TEXT,
    major_strengths JSONB,
    areas_for_improvement JSONB,
    
    -- 메타
    judge_model VARCHAR(50),  -- 'gpt-4o'
    judge_model_version VARCHAR(50),
    evaluated_at TIMESTAMP DEFAULT NOW(),
    
    -- 비용 추적
    prompt_tokens INT,
    completion_tokens INT,
    
    UNIQUE(report_id, model_id)
);

CREATE INDEX idx_llm_eval_model_date ON llm_evaluations(model_id, evaluated_at);
CREATE INDEX idx_llm_eval_stock ON llm_evaluations(stock_code);
```

### 6.2 model_evaluations 확장

```sql
ALTER TABLE model_evaluations ADD COLUMN (
    llm_judge_score FLOAT,  -- LLM 평가 점수 (0-100)
    llm_evaluation_id INT REFERENCES llm_evaluations(id)
);
```

---

## 7. 최종 점수 통합

### 7.1 점수 구성

```
최종 점수 (final_score_v2) = 
    정량 평가 (quantitative_score_v2) * 0.5
  + LLM 평가 (llm_judge_score) * 0.5
```

### 7.2 가중치 논의

| 시나리오 | 정량 | LLM | 근거 |
|----------|------|-----|------|
| **균형 (추천)** | 50% | 50% | 예측력과 분석력 균형 |
| 예측 중심 | 70% | 30% | 실제 수익이 중요한 경우 |
| 분석 중심 | 30% | 70% | 리포트 품질이 중요한 경우 |

---

## 8. 비용 추정

### 8.1 GPT-4o 비용 (2024 기준)
- Input: $2.50 / 1M tokens
- Output: $10.00 / 1M tokens

### 8.2 예상 사용량
```
1 리포트 평가:
- Input: ~2,000 tokens (리포트 + 프롬프트)
- Output: ~500 tokens (JSON 응답)
- 비용: ~$0.01 / 평가

일간 5종목 × 2모델 = 10 평가
- 일간 비용: ~$0.10
- 월간 비용: ~$3.00
```

### 8.3 비용 최적화
- 배치 처리로 API 호출 최소화
- 캐싱 (동일 리포트 재평가 방지)
- 샘플링 (전체가 아닌 일부만 평가)

---

## 9. 검증 계획

### 9.1 파일럿 테스트
1. 과거 100개 리포트 평가
2. 사람 평가와 LLM 평가 상관관계 분석
3. 편향 존재 여부 확인

### 9.2 지표
- **Inter-rater Agreement**: 사람 vs LLM 일치율
- **Consistency**: 같은 리포트 재평가 시 일관성
- **Calibration**: 점수 분포의 합리성

---

*다음: 03-BENCHMARK.md*
