"""
Investment Report LLM Judge Evaluation Prompts
G-Eval 기반 주식 분석 리포트 품질 평가 프롬프트

사용법:
    from backend.llm.evaluation_prompts import EVALUATION_CRITERIA, build_evaluation_prompt
    
    prompt = build_evaluation_prompt(
        report=report_data,
        criterion="reasoning_quality"
    )
"""

from typing import Dict, Any, List


# =============================================================================
# 평가 기준 정의
# =============================================================================

EVALUATION_CRITERIA = {
    "reasoning_quality": {
        "name": "분석 논리성 (Reasoning Quality)",
        "name_ko": "분석 논리성",
        "description": "분석의 논리적 연결성과 일관성을 평가합니다.",
        "weight": 0.25,
        "evaluation_steps": [
            "1. 결론(매수/매도/보유)이 제시된 근거들로부터 논리적으로 도출되는지 확인",
            "2. 각 주장 간의 인과관계가 명확한지 평가",
            "3. 서로 모순되는 주장이 있는지 검토",
            "4. 분석의 전체적인 흐름이 일관성 있는지 확인"
        ],
        "rubric": [
            {"score": (1, 2), "description": "논리적 비약이 심하고, 결론과 근거가 연결되지 않음"},
            {"score": (3, 4), "description": "일부 논리적 연결이 있으나 비약이 존재함"},
            {"score": (5, 6), "description": "대체로 논리적이나 일부 약한 연결 존재"},
            {"score": (7, 8), "description": "논리적이고 일관성 있으며 근거가 결론을 잘 뒷받침"},
            {"score": (9, 10), "description": "완벽하게 논리적이고 설득력 있는 분석"}
        ]
    },
    
    "evidence_sufficiency": {
        "name": "근거 충분성 (Evidence Sufficiency)",
        "name_ko": "근거 충분성",
        "description": "주장을 뒷받침하는 데이터와 사실의 충분성을 평가합니다.",
        "weight": 0.20,
        "evaluation_steps": [
            "1. 구체적인 수치/데이터가 제시되어 있는지 확인 (재무지표, 주가, 거래량 등)",
            "2. 제시된 데이터가 최신이고 관련성이 있는지 평가",
            "3. 주장을 뒷받침하는 근거의 다양성 검토 (기술적/펀더멘털/수급 등)",
            "4. 출처나 기준이 명확한지 확인"
        ],
        "rubric": [
            {"score": (1, 2), "description": "근거가 거의 없거나 추상적인 주장만 있음"},
            {"score": (3, 4), "description": "일부 데이터가 있으나 불충분하거나 관련성 낮음"},
            {"score": (5, 6), "description": "적절한 데이터가 있으나 더 많은 근거가 필요함"},
            {"score": (7, 8), "description": "충분한 데이터와 다양한 근거가 제시됨"},
            {"score": (9, 10), "description": "포괄적이고 다층적인 근거가 완벽하게 제시됨"}
        ]
    },
    
    "risk_assessment": {
        "name": "리스크 평가 적절성 (Risk Assessment)",
        "name_ko": "리스크 평가 적절성",
        "description": "리스크 요인의 식별과 설명의 적절성을 평가합니다.",
        "weight": 0.20,
        "evaluation_steps": [
            "1. 리스크 요인이 구체적으로 식별되어 있는지 확인",
            "2. 상승 관점만 있는 편향된 분석이 아닌지 검토",
            "3. 손절가 설정 근거가 명확한지 평가",
            "4. 시장/섹터/개별 리스크가 균형있게 다뤄졌는지 확인"
        ],
        "rubric": [
            {"score": (1, 2), "description": "리스크 언급이 없거나 극히 피상적임"},
            {"score": (3, 4), "description": "리스크 언급은 있으나 구체성 부족"},
            {"score": (5, 6), "description": "주요 리스크가 언급되었으나 일부 누락"},
            {"score": (7, 8), "description": "리스크가 잘 식별되고 구체적으로 설명됨"},
            {"score": (9, 10), "description": "포괄적이고 균형잡힌 리스크 분석"}
        ]
    },
    
    "target_reasonableness": {
        "name": "목표가 합리성 (Target Reasonableness)",
        "name_ko": "목표가 합리성",
        "description": "목표가와 손절가 설정의 합리성을 평가합니다.",
        "weight": 0.20,
        "evaluation_steps": [
            "1. 목표가 설정에 대한 근거가 제시되어 있는지 확인",
            "2. 목표 수익률이 현실적인 범위인지 평가 (너무 공격적이거나 보수적이지 않은지)",
            "3. 손절가가 리스크 관리 관점에서 적절한지 검토",
            "4. 손익비(Risk/Reward Ratio)가 합리적인지 확인"
        ],
        "rubric": [
            {"score": (1, 2), "description": "목표가 근거가 전혀 없거나 비현실적임"},
            {"score": (3, 4), "description": "근거가 약하거나 목표가가 과도하게 공격적/보수적"},
            {"score": (5, 6), "description": "어느 정도 합리적이나 근거가 더 필요함"},
            {"score": (7, 8), "description": "근거 있고 합리적인 목표가 설정"},
            {"score": (9, 10), "description": "명확한 근거와 함께 매우 합리적인 목표가"}
        ]
    },
    
    "actionability": {
        "name": "실행 가능성 (Actionability)",
        "name_ko": "실행 가능성",
        "description": "투자자가 실제로 행동할 수 있는 구체적 가이드인지 평가합니다.",
        "weight": 0.15,
        "evaluation_steps": [
            "1. 매수/매도/보유 중 명확한 의견이 제시되어 있는지 확인",
            "2. 진입 시점이나 조건이 구체적인지 평가",
            "3. 목표가와 손절가가 명확한 수치로 제시되어 있는지 확인",
            "4. 투자 기간(단기/중기/장기)이 명시되어 있는지 검토"
        ],
        "rubric": [
            {"score": (1, 2), "description": "실행 가능한 정보가 거의 없음"},
            {"score": (3, 4), "description": "의견은 있으나 구체적 가이드 부족"},
            {"score": (5, 6), "description": "기본적인 가이드는 있으나 세부사항 부족"},
            {"score": (7, 8), "description": "구체적이고 실행 가능한 가이드 제공"},
            {"score": (9, 10), "description": "완벽하게 실행 가능한 상세한 가이드"}
        ]
    }
}


# =============================================================================
# 프롬프트 빌더
# =============================================================================

def build_evaluation_prompt(
    report: Dict[str, Any],
    criterion: str,
    include_price_data: bool = True
) -> str:
    """
    G-Eval 평가 프롬프트 생성
    
    Args:
        report: Investment Report 데이터
        criterion: 평가 기준 키 (reasoning_quality, evidence_sufficiency, etc.)
        include_price_data: 가격 정보 포함 여부
    
    Returns:
        평가용 프롬프트 문자열
    """
    if criterion not in EVALUATION_CRITERIA:
        raise ValueError(f"Unknown criterion: {criterion}")
    
    criteria = EVALUATION_CRITERIA[criterion]
    
    # 리포트 포맷팅
    report_text = format_report_for_evaluation(report)
    
    # 평가 단계 포맷팅
    steps_text = "\n".join(criteria["evaluation_steps"])
    
    # 루브릭 포맷팅
    rubric_text = "\n".join([
        f"- {r['score'][0]}-{r['score'][1]}점: {r['description']}"
        for r in criteria["rubric"]
    ])
    
    prompt = f"""당신은 주식 분석 리포트의 품질을 평가하는 전문가입니다.

## 평가 기준: {criteria["name"]}
{criteria["description"]}

## 평가 대상 리포트
{report_text}

## 평가 단계
다음 단계를 따라 리포트를 평가하세요:
{steps_text}

## 점수 기준 (1-10점)
{rubric_text}

## 응답 형식
반드시 다음 JSON 형식으로 응답하세요:
{{
    "score": <1-10 사이의 정수>,
    "reasoning": "<평가 근거를 2-3문장으로 설명>",
    "strengths": ["<강점 1>", "<강점 2>"],
    "weaknesses": ["<약점 1>", "<약점 2>"]
}}

응답:"""
    
    return prompt


def format_report_for_evaluation(report: Dict[str, Any]) -> str:
    """
    리포트 데이터를 평가용 텍스트로 포맷팅
    """
    sections = []
    
    # 기본 정보
    stock_info = f"종목: {report.get('stock_name', 'N/A')} ({report.get('stock_code', 'N/A')})"
    sections.append(stock_info)
    
    # 종합 분석
    if report.get("overall_summary"):
        summary = report["overall_summary"]
        if isinstance(summary, dict):
            sections.append(f"【종합 분석】\n시그널: {summary.get('signal', 'N/A')}\n핵심 포인트: {summary.get('key_points', [])}")
        else:
            sections.append(f"【종합 분석】\n{summary}")
    
    # 단기 전망
    if report.get("short_term_scenario"):
        scenario = report["short_term_scenario"]
        if isinstance(scenario, dict):
            sections.append(f"【단기 전망】\n전망: {scenario.get('outlook', 'N/A')}\n신뢰도: {scenario.get('confidence', 'N/A')}\n행동 가이드: {scenario.get('action', 'N/A')}")
        else:
            sections.append(f"【단기 전망】\n{scenario}")
    
    # 리스크 요인
    if report.get("risk_factors"):
        risks = report["risk_factors"]
        if isinstance(risks, list):
            sections.append(f"【리스크 요인】\n" + "\n".join([f"• {r}" for r in risks]))
        else:
            sections.append(f"【리스크 요인】\n{risks}")
    
    # 기회 요인
    if report.get("opportunity_factors"):
        opps = report["opportunity_factors"]
        if isinstance(opps, list):
            sections.append(f"【기회 요인】\n" + "\n".join([f"• {o}" for o in opps]))
        else:
            sections.append(f"【기회 요인】\n{opps}")
    
    # 투자 의견
    if report.get("recommendation"):
        sections.append(f"【투자 의견】\n{report['recommendation']}")
    
    # 가격 정보
    if report.get("base_price") and report.get("short_term_target_price"):
        price_info = f"【가격 정보】\n기준가: {report['base_price']:,.0f}원 | 목표가: {report['short_term_target_price']:,.0f}원"
        if report.get("short_term_support_price"):
            price_info += f" | 손절가: {report['short_term_support_price']:,.0f}원"
        sections.append(price_info)
    
    return "\n\n".join(sections)


def build_pairwise_comparison_prompt(
    report_a: Dict[str, Any],
    report_b: Dict[str, Any],
    model_a_name: str = "Model A",
    model_b_name: str = "Model B"
) -> str:
    """
    Pairwise 비교 프롬프트 생성 (A/B 테스트용)
    
    Args:
        report_a: 첫 번째 리포트
        report_b: 두 번째 리포트
        model_a_name: 첫 번째 모델 이름
        model_b_name: 두 번째 모델 이름
    
    Returns:
        비교 평가용 프롬프트
    """
    report_a_text = format_report_for_evaluation(report_a)
    report_b_text = format_report_for_evaluation(report_b)
    
    prompt = f"""당신은 주식 분석 리포트의 품질을 비교 평가하는 전문가입니다.
동일한 종목에 대한 두 개의 분석 리포트를 비교하고, 더 나은 리포트를 선택하세요.

## 리포트 A ({model_a_name})
{report_a_text}

## 리포트 B ({model_b_name})
{report_b_text}

## 평가 기준
1. 분석 논리성: 결론이 근거로부터 논리적으로 도출되는가?
2. 근거 충분성: 구체적인 데이터와 사실이 제시되어 있는가?
3. 리스크 평가: 리스크가 균형있게 식별되고 설명되었는가?
4. 목표가 합리성: 목표가 설정이 근거있고 현실적인가?
5. 실행 가능성: 투자자가 실제로 행동할 수 있는 가이드인가?

## 응답 형식
반드시 다음 JSON 형식으로 응답하세요:
{{
    "winner": "A" 또는 "B" 또는 "TIE",
    "reasoning": "<선택 이유를 2-3문장으로 설명>",
    "comparison": {{
        "reasoning_quality": {{"winner": "A/B/TIE", "note": "간단한 이유"}},
        "evidence_sufficiency": {{"winner": "A/B/TIE", "note": "간단한 이유"}},
        "risk_assessment": {{"winner": "A/B/TIE", "note": "간단한 이유"}},
        "target_reasonableness": {{"winner": "A/B/TIE", "note": "간단한 이유"}},
        "actionability": {{"winner": "A/B/TIE", "note": "간단한 이유"}}
    }}
}}

응답:"""
    
    return prompt


# =============================================================================
# 종합 점수 계산
# =============================================================================

def calculate_weighted_score(scores: Dict[str, float]) -> float:
    """
    가중 평균 점수 계산
    
    Args:
        scores: {criterion_key: score} 딕셔너리
    
    Returns:
        0-100 범위의 가중 평균 점수
    """
    total_weight = 0
    weighted_sum = 0
    
    for criterion, score in scores.items():
        if criterion in EVALUATION_CRITERIA:
            weight = EVALUATION_CRITERIA[criterion]["weight"]
            weighted_sum += score * weight
            total_weight += weight
    
    if total_weight == 0:
        return 0
    
    # 1-10 점수를 0-100으로 변환
    return (weighted_sum / total_weight) * 10


if __name__ == "__main__":
    # 테스트
    sample_report = {
        "stock_code": "005930",
        "stock_name": "삼성전자",
        "overall_summary": {
            "headline": "반도체 업황 개선 기대",
            "signal": "매수",
            "key_points": ["HBM 수요 증가", "메모리 가격 반등"]
        },
        "short_term_scenario": {
            "outlook": "상승",
            "confidence": "높음",
            "action": "단기 매수 전략"
        },
        "risk_factors": ["글로벌 경기 침체", "중국 리스크"],
        "recommendation": "매수 추천",
        "base_price": 75000,
        "short_term_target_price": 85000,
        "short_term_support_price": 70000
    }
    
    prompt = build_evaluation_prompt(sample_report, "reasoning_quality")
    print(prompt)
