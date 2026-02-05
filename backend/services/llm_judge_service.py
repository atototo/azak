"""
LLM Judge Service for Investment Report Quality Evaluation
G-Eval 기반 주식 분석 리포트 품질 평가 서비스

사용법:
    from backend.services.llm_judge_service import LLMJudgeService
    
    service = LLMJudgeService()
    result = await service.evaluate_report(report_id=123)
    comparison = await service.compare_reports(report_a_id=123, report_b_id=456)
"""

import json
import logging
from typing import Dict, Any, Optional, List, Tuple
from datetime import datetime

from sqlalchemy.orm import Session

from backend.llm.evaluation_prompts import (
    EVALUATION_CRITERIA,
    build_evaluation_prompt,
    build_pairwise_comparison_prompt,
    calculate_weighted_score
)
from backend.config import settings


logger = logging.getLogger(__name__)


class LLMJudgeService:
    """
    LLM Judge 서비스
    
    Investment Report의 품질을 LLM을 사용하여 평가합니다.
    G-Eval 방식으로 각 차원별 점수를 산출하고 종합 점수를 계산합니다.
    """
    
    def __init__(self, db: Session = None, llm_provider: str = None):
        """
        Args:
            db: SQLAlchemy Session (optional)
            llm_provider: LLM 제공자 ("openai" or "openrouter")
        """
        self.db = db
        self.llm_provider = llm_provider or settings.LLM_PROVIDER
        
        # OpenAI/OpenRouter 클라이언트 설정
        if self.llm_provider == "openai":
            import openai
            self.client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
            self.model = "gpt-4o"  # 평가용 모델
        else:
            import openai
            self.client = openai.OpenAI(
                api_key=settings.OPENROUTER_API_KEY,
                base_url="https://openrouter.ai/api/v1"
            )
            self.model = "openai/gpt-4o"  # OpenRouter를 통한 GPT-4o
    
    async def evaluate_report(
        self,
        report: Dict[str, Any],
        criteria: List[str] = None
    ) -> Dict[str, Any]:
        """
        단일 리포트 평가 (모든 차원)
        
        Args:
            report: Investment Report 데이터
            criteria: 평가할 기준 목록 (None이면 전체)
        
        Returns:
            {
                "scores": {criterion: {score, reasoning, strengths, weaknesses}},
                "total_score": 0-100 점수,
                "evaluated_at": ISO timestamp
            }
        """
        if criteria is None:
            criteria = list(EVALUATION_CRITERIA.keys())
        
        scores = {}
        
        for criterion in criteria:
            try:
                result = await self._evaluate_single_criterion(report, criterion)
                scores[criterion] = result
                logger.info(f"✅ {criterion}: {result['score']}/10")
            except Exception as e:
                logger.error(f"❌ {criterion} 평가 실패: {e}")
                scores[criterion] = {
                    "score": 0,
                    "reasoning": f"평가 실패: {str(e)}",
                    "strengths": [],
                    "weaknesses": []
                }
        
        # 가중 평균 계산
        score_values = {k: v["score"] for k, v in scores.items()}
        total_score = calculate_weighted_score(score_values)
        
        return {
            "scores": scores,
            "total_score": round(total_score, 1),
            "evaluated_at": datetime.now().isoformat(),
            "model_used": self.model
        }
    
    async def _evaluate_single_criterion(
        self,
        report: Dict[str, Any],
        criterion: str
    ) -> Dict[str, Any]:
        """
        단일 기준으로 리포트 평가
        """
        prompt = build_evaluation_prompt(report, criterion)
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": "당신은 주식 분석 리포트의 품질을 평가하는 전문가입니다. 반드시 JSON 형식으로만 응답하세요."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,  # 일관성을 위해 낮은 temperature
            max_tokens=500
        )
        
        response_text = response.choices[0].message.content.strip()
        
        # JSON 파싱
        try:
            # JSON 블록 추출
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0]
            
            result = json.loads(response_text)
            
            # 점수 검증 (1-10 범위)
            score = result.get("score", 5)
            if not isinstance(score, (int, float)) or score < 1 or score > 10:
                score = 5
            
            return {
                "score": score,
                "reasoning": result.get("reasoning", ""),
                "strengths": result.get("strengths", []),
                "weaknesses": result.get("weaknesses", [])
            }
        except json.JSONDecodeError as e:
            logger.warning(f"JSON 파싱 실패: {e}, 응답: {response_text[:200]}")
            return {
                "score": 5,
                "reasoning": "평가 결과 파싱 실패",
                "strengths": [],
                "weaknesses": []
            }
    
    async def compare_reports(
        self,
        report_a: Dict[str, Any],
        report_b: Dict[str, Any],
        model_a_name: str = "Model A",
        model_b_name: str = "Model B"
    ) -> Dict[str, Any]:
        """
        두 리포트 Pairwise 비교
        
        Args:
            report_a: 첫 번째 리포트
            report_b: 두 번째 리포트
            model_a_name: A 모델 이름
            model_b_name: B 모델 이름
        
        Returns:
            {
                "winner": "A" or "B" or "TIE",
                "reasoning": str,
                "comparison": {criterion: {winner, note}},
                "evaluated_at": ISO timestamp
            }
        """
        prompt = build_pairwise_comparison_prompt(
            report_a, report_b, model_a_name, model_b_name
        )
        
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": "당신은 주식 분석 리포트를 비교 평가하는 전문가입니다. 반드시 JSON 형식으로만 응답하세요."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=800
        )
        
        response_text = response.choices[0].message.content.strip()
        
        try:
            if "```json" in response_text:
                response_text = response_text.split("```json")[1].split("```")[0]
            elif "```" in response_text:
                response_text = response_text.split("```")[1].split("```")[0]
            
            result = json.loads(response_text)
            result["evaluated_at"] = datetime.now().isoformat()
            result["model_used"] = self.model
            
            return result
        except json.JSONDecodeError as e:
            logger.warning(f"JSON 파싱 실패: {e}")
            return {
                "winner": "TIE",
                "reasoning": "평가 결과 파싱 실패",
                "comparison": {},
                "evaluated_at": datetime.now().isoformat()
            }
    
    async def evaluate_report_by_id(
        self,
        report_id: int
    ) -> Dict[str, Any]:
        """
        DB에서 리포트를 가져와 평가
        
        Args:
            report_id: stock_analysis_summaries.id
        
        Returns:
            평가 결과
        """
        if not self.db:
            raise ValueError("Database session required")
        
        from sqlalchemy import text
        
        result = self.db.execute(text("""
            SELECT 
                s.id, s.stock_code, st.name as stock_name,
                s.overall_summary, s.short_term_scenario,
                s.risk_factors, s.opportunity_factors,
                s.recommendation, s.base_price,
                s.short_term_target_price, s.short_term_support_price,
                m.name as model_name
            FROM stock_analysis_summaries s
            LEFT JOIN stocks st ON s.stock_code = st.code
            LEFT JOIN models m ON s.model_id = m.id
            WHERE s.id = :report_id
        """), {"report_id": report_id})
        
        row = result.fetchone()
        if not row:
            raise ValueError(f"Report not found: {report_id}")
        
        report = {
            "id": row[0],
            "stock_code": row[1],
            "stock_name": row[2],
            "overall_summary": row[3],
            "short_term_scenario": row[4],
            "risk_factors": row[5],
            "opportunity_factors": row[6],
            "recommendation": row[7],
            "base_price": row[8],
            "short_term_target_price": row[9],
            "short_term_support_price": row[10],
            "model_name": row[11]
        }
        
        return await self.evaluate_report(report)


# =============================================================================
# CLI 테스트용
# =============================================================================

async def test_evaluation():
    """테스트 실행"""
    sample_report = {
        "stock_code": "005930",
        "stock_name": "삼성전자",
        "overall_summary": {
            "headline": "반도체 업황 개선 기대",
            "signal": "매수",
            "key_points": [
                "HBM 수요 급증으로 메모리 가격 반등 예상",
                "AI 서버 투자 확대로 수혜 전망",
                "2분기 실적 턴어라운드 기대"
            ]
        },
        "short_term_scenario": {
            "outlook": "상승",
            "confidence": "높음",
            "action": "현재가 대비 10% 상승 시 목표가 달성. 75,000원 이하에서 분할 매수 전략 권장."
        },
        "risk_factors": [
            "글로벌 경기 침체로 인한 수요 감소 우려",
            "중국 메모리 업체들의 공급 확대",
            "환율 변동에 따른 수익성 악화 가능성"
        ],
        "opportunity_factors": [
            "AI 투자 사이클 수혜",
            "HBM3E 기술 리더십"
        ],
        "recommendation": "단기 매수 추천. 목표가 85,000원 (12.5% 상승), 손절가 70,000원 (-6.7%).",
        "base_price": 75500,
        "short_term_target_price": 85000,
        "short_term_support_price": 70000
    }
    
    service = LLMJudgeService(llm_provider="openai")
    
    print("=" * 50)
    print("Investment Report LLM Judge 테스트")
    print("=" * 50)
    print()
    
    result = await service.evaluate_report(sample_report)
    
    print(f"📊 종합 점수: {result['total_score']}/100")
    print()
    
    for criterion, score_data in result["scores"].items():
        criteria_info = EVALUATION_CRITERIA[criterion]
        print(f"【{criteria_info['name_ko']}】 {score_data['score']}/10")
        print(f"  📝 {score_data['reasoning']}")
        if score_data['strengths']:
            print(f"  ✅ 강점: {', '.join(score_data['strengths'])}")
        if score_data['weaknesses']:
            print(f"  ⚠️ 약점: {', '.join(score_data['weaknesses'])}")
        print()


if __name__ == "__main__":
    import asyncio
    asyncio.run(test_evaluation())
