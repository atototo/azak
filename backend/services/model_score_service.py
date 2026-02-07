"""
Model Score Service - 100점 만점 통합 평가 시스템

배점:
- 목표가 정확도: 30점 (객관적)
- 방향성 적중: 30점 (객관적)
- 논리력: 20점 (LLM 평가)
- 가독성: 20점 (LLM 평가)

사용법:
    from backend.services.model_score_service import ModelScoreService
    
    service = ModelScoreService()
    result = await service.evaluate_report(report_id=123)
"""

import json
import logging
from typing import Dict, Any, Optional, List, Tuple
from datetime import datetime, timedelta
from decimal import Decimal

import requests
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.config import settings


logger = logging.getLogger(__name__)


class ModelScoreService:
    """
    모델 성능 평가 서비스 (100점 만점)
    
    객관적 메트릭(60점)과 LLM 품질 평가(40점)를 통합하여
    모델별 종합 점수를 산출합니다.
    """
    
    # 목표가 정확도 점수 기준 (Rubric)
    TARGET_ACCURACY_RUBRIC = [
        (3, 30),   # ±3% 이내 → 30점
        (5, 24),   # ±5% 이내 → 24점
        (10, 18),  # ±10% 이내 → 18점
        (15, 12),  # ±15% 이내 → 12점
        (20, 6),   # ±20% 이내 → 6점
    ]
    
    def __init__(
        self,
        db: Session = None,
        judge_model: str = "openai/gpt-4o-mini",
        eval_days: int = 5
    ):
        """
        Args:
            db: SQLAlchemy Session
            judge_model: 평가에 사용할 LLM 모델 (OpenRouter)
            eval_days: 평가 기준일 (D+N)
        """
        self.db = db
        self.judge_model = judge_model
        self.eval_days = eval_days
        self.openrouter_api_key = settings.OPENROUTER_API_KEY
    
    async def evaluate_report(
        self,
        report_id: int = None,
        report_data: Dict[str, Any] = None,
        actual_price: float = None
    ) -> Dict[str, Any]:
        """
        리포트 평가 (100점 만점)
        
        Args:
            report_id: stock_analysis_summaries.id (DB에서 조회)
            report_data: 직접 전달하는 리포트 데이터
            actual_price: 실제 주가 (D+N)
        
        Returns:
            {
                "report_id": int,
                "stock_code": str,
                "stock_name": str,
                "model_name": str,
                "scores": {
                    "target_accuracy": {"score": int, "max": 30, "detail": str},
                    "direction_accuracy": {"score": int, "max": 30, "detail": str},
                    "reasoning": {"score": int, "max": 20, "detail": str},
                    "clarity": {"score": int, "max": 20, "detail": str}
                },
                "total_score": int,
                "llm_evaluation": {...},
                "evaluated_at": str
            }
        """
        # 1. 리포트 데이터 로드
        if report_id and self.db:
            report_data, actual_price = await self._load_report_with_actual_price(report_id)
        elif not report_data:
            raise ValueError("report_id or report_data required")
        
        if actual_price is None:
            raise ValueError("actual_price required for evaluation")
        
        # 2. 객관적 메트릭 계산 (60점)
        target_score = self._calculate_target_accuracy(
            target_price=report_data.get("target_price"),
            actual_price=actual_price
        )
        
        direction_score = self._calculate_direction_accuracy(
            base_price=report_data.get("base_price"),
            target_price=report_data.get("target_price"),
            actual_price=actual_price
        )
        
        # 3. LLM 품질 평가 (40점)
        llm_result = await self._evaluate_quality_with_llm(report_data, actual_price)
        
        reasoning_score = llm_result.get("reasoning_score", 5) * 2  # 1-10 → 2-20
        clarity_score = llm_result.get("clarity_score", 5) * 2
        
        # 4. 총점 계산
        total_score = (
            target_score["score"] +
            direction_score["score"] +
            reasoning_score +
            clarity_score
        )
        
        return {
            "report_id": report_data.get("id"),
            "stock_code": report_data.get("stock_code"),
            "stock_name": report_data.get("stock_name"),
            "model_name": report_data.get("model_name"),
            "scores": {
                "target_accuracy": target_score,
                "direction_accuracy": direction_score,
                "reasoning": {
                    "score": reasoning_score,
                    "max": 20,
                    "detail": llm_result.get("reasoning_justification", "")
                },
                "clarity": {
                    "score": clarity_score,
                    "max": 20,
                    "detail": llm_result.get("clarity_justification", "")
                }
            },
            "total_score": total_score,
            "llm_evaluation": llm_result,
            "evaluated_at": datetime.now().isoformat(),
            "judge_model": self.judge_model
        }
    
    def _calculate_target_accuracy(
        self,
        target_price: float,
        actual_price: float
    ) -> Dict[str, Any]:
        """
        목표가 정확도 점수 계산 (30점 만점)
        """
        if not target_price or not actual_price:
            return {"score": 0, "max": 30, "detail": "가격 데이터 없음"}
        
        error_pct = abs(target_price - actual_price) / target_price * 100
        
        score = 0
        for threshold, points in self.TARGET_ACCURACY_RUBRIC:
            if error_pct <= threshold:
                score = points
                break
        
        return {
            "score": score,
            "max": 30,
            "detail": f"오차 {error_pct:.1f}% (목표가 {target_price:,.0f}원 vs 실제 {actual_price:,.0f}원)"
        }
    
    def _calculate_direction_accuracy(
        self,
        base_price: float,
        target_price: float,
        actual_price: float
    ) -> Dict[str, Any]:
        """
        방향성 적중 점수 계산 (30점 만점)
        """
        if not all([base_price, target_price, actual_price]):
            return {"score": 0, "max": 30, "detail": "가격 데이터 없음"}
        
        predicted_direction = "상승" if target_price > base_price else "하락"
        actual_direction = "상승" if actual_price > base_price else "하락"
        
        is_correct = predicted_direction == actual_direction
        score = 30 if is_correct else 0
        
        return {
            "score": score,
            "max": 30,
            "detail": f"예측: {predicted_direction}, 실제: {actual_direction} → {'✅ 적중' if is_correct else '❌ 미적중'}"
        }
    
    async def _evaluate_quality_with_llm(
        self,
        report_data: Dict[str, Any],
        actual_price: float
    ) -> Dict[str, Any]:
        """
        LLM으로 논리력/가독성 평가
        """
        base_price = report_data.get("base_price", 0)
        target_price = report_data.get("target_price", 0)
        
        predicted_dir = "상승" if target_price > base_price else "하락"
        actual_dir = "상승" if actual_price > base_price else "하락"
        
        prompt = f"""당신은 주식 분석 리포트 평가 전문가입니다.
아래 리포트를 평가하고 JSON으로만 응답하세요.

## 평가 기준
- reasoning_score (1-10): 분석 근거가 명확하고 인과관계가 타당한가
- clarity_score (1-10): 구조가 명확하고 이해하기 쉬운가

## 리포트 정보
- 종목: {report_data.get('stock_name', 'N/A')} ({report_data.get('stock_code', 'N/A')})
- 기준가: {base_price:,.0f}원
- 목표가: {target_price:,.0f}원
- 실제가 (D+{self.eval_days}): {actual_price:,.0f}원
- 예측 방향: {predicted_dir}
- 실제 방향: {actual_dir}

## 추천 의견
{report_data.get('recommendation', 'N/A')}

## 분석 요약
{report_data.get('overall_summary', 'N/A')}

## 응답 형식 (JSON만)
{{
  "reasoning_score": <1-10>,
  "reasoning_justification": "<평가 근거 1-2문장>",
  "clarity_score": <1-10>,
  "clarity_justification": "<평가 근거 1-2문장>"
}}"""

        try:
            response = requests.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.openrouter_api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": self.judge_model,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.3
                },
                timeout=30
            )
            
            result = response.json()
            
            if "choices" not in result:
                logger.error(f"OpenRouter API 오류: {result}")
                return self._default_llm_result()
            
            content = result["choices"][0]["message"]["content"]
            
            # JSON 파싱
            if "```json" in content:
                json_str = content.split("```json")[1].split("```")[0]
            elif "```" in content:
                json_str = content.split("```")[1].split("```")[0]
            else:
                json_str = content
            
            return json.loads(json_str.strip())
            
        except Exception as e:
            logger.error(f"LLM 평가 실패: {e}")
            return self._default_llm_result()
    
    def _default_llm_result(self) -> Dict[str, Any]:
        """기본 LLM 결과 (평가 실패 시)"""
        return {
            "reasoning_score": 5,
            "reasoning_justification": "평가 실패",
            "clarity_score": 5,
            "clarity_justification": "평가 실패"
        }
    
    async def _load_report_with_actual_price(
        self,
        report_id: int
    ) -> tuple[Dict[str, Any], float]:
        """
        DB에서 리포트와 D+N 실제 주가 조회
        """
        # 리포트 조회
        result = self.db.execute(text("""
            SELECT 
                s.id,
                s.stock_code,
                st.name as stock_name,
                m.name as model_name,
                s.base_price,
                s.short_term_target_price as target_price,
                s.recommendation,
                s.overall_summary,
                s.last_updated
            FROM stock_analysis_summaries s
            JOIN stocks st ON s.stock_code = st.code
            JOIN models m ON s.model_id = m.id
            WHERE s.id = :report_id
        """), {"report_id": report_id})
        
        row = result.fetchone()
        if not row:
            raise ValueError(f"Report not found: {report_id}")
        
        report_data = {
            "id": row[0],
            "stock_code": row[1],
            "stock_name": row[2],
            "model_name": row[3],
            "base_price": float(row[4]) if row[4] else None,
            "target_price": float(row[5]) if row[5] else None,
            "recommendation": row[6],
            "overall_summary": row[7],
            "created_at": row[8]
        }
        
        # D+N 실제 주가 조회
        eval_date = row[8] + timedelta(days=self.eval_days)
        
        price_result = self.db.execute(text("""
            SELECT close
            FROM stock_prices
            WHERE stock_code = :code
            AND date >= :eval_date
            ORDER BY date ASC
            LIMIT 1
        """), {"code": row[1], "eval_date": eval_date.date()})
        
        price_row = price_result.fetchone()
        actual_price = float(price_row[0]) if price_row else None
        
        return report_data, actual_price
    
    async def evaluate_batch(
        self,
        model_id: int = None,
        limit: int = 100
    ) -> Tuple[int, int]:
        """
        배치 평가 (여러 리포트)
        
        Args:
            model_id: 특정 모델만 평가 (None이면 전체)
            limit: 최대 평가 건수
        
        Returns:
            (성공 건수, 실패 건수) 튜플
        """
        # 평가 대상 리포트 조회
        query = """
            SELECT s.id
            FROM stock_analysis_summaries s
            WHERE s.last_updated < NOW() - INTERVAL ':days days'
            AND s.short_term_target_price IS NOT NULL
            AND s.base_price IS NOT NULL
        """
        
        params = {"days": self.eval_days}
        
        if model_id:
            query += " AND s.model_id = :model_id"
            params["model_id"] = model_id
        
        query += " ORDER BY s.last_updated DESC LIMIT :limit"
        params["limit"] = limit
        
        result = self.db.execute(text(query), params)
        report_ids = [row[0] for row in result.fetchall()]
        
        logger.info(f"평가 대상: {len(report_ids)}개 리포트")
        
        success_count = 0
        error_count = 0
        
        for i, report_id in enumerate(report_ids):
            try:
                eval_result = await self.evaluate_report(report_id=report_id)
                await self.save_evaluation(eval_result)
                success_count += 1
                logger.info(f"[{i+1}/{len(report_ids)}] {eval_result['stock_name']}: {eval_result['total_score']}점 ✅")
            except Exception as e:
                error_count += 1
                logger.error(f"평가 실패 (report_id={report_id}): {e}")
        
        return (success_count, error_count)
    
    async def save_evaluation(self, eval_result: Dict[str, Any]) -> int:
        """
        평가 결과를 DB에 저장
        
        Args:
            eval_result: evaluate_report() 결과
        
        Returns:
            저장된 report_scores.id
        """
        if not self.db:
            raise ValueError("Database session required")
        
        # 리포트 정보 조회 (model_id, eval dates 등)
        report_result = self.db.execute(text("""
            SELECT model_id, last_updated
            FROM stock_analysis_summaries
            WHERE id = :report_id
        """), {"report_id": eval_result["report_id"]})
        
        report_row = report_result.fetchone()
        if not report_row:
            raise ValueError(f"Report not found: {eval_result['report_id']}")
        
        model_id = report_row[0]
        eval_base_date = report_row[1]
        eval_target_date = (eval_base_date + timedelta(days=self.eval_days)).date()
        
        # Upsert (중복 시 업데이트)
        result = self.db.execute(text("""
            INSERT INTO report_scores (
                report_id, model_id, stock_code,
                eval_base_date, eval_target_date,
                base_price, target_price, actual_price,
                target_accuracy_score, direction_score,
                reasoning_score, clarity_score, total_score,
                llm_evaluation, judge_model, evaluated_at
            ) VALUES (
                :report_id, :model_id, :stock_code,
                :eval_base_date, :eval_target_date,
                :base_price, :target_price, :actual_price,
                :target_accuracy_score, :direction_score,
                :reasoning_score, :clarity_score, :total_score,
                :llm_evaluation, :judge_model, NOW()
            )
            ON CONFLICT (report_id) DO UPDATE SET
                target_accuracy_score = EXCLUDED.target_accuracy_score,
                direction_score = EXCLUDED.direction_score,
                reasoning_score = EXCLUDED.reasoning_score,
                clarity_score = EXCLUDED.clarity_score,
                total_score = EXCLUDED.total_score,
                llm_evaluation = EXCLUDED.llm_evaluation,
                evaluated_at = NOW()
            RETURNING id
        """), {
            "report_id": eval_result["report_id"],
            "model_id": model_id,
            "stock_code": eval_result["stock_code"],
            "eval_base_date": eval_base_date,
            "eval_target_date": eval_target_date,
            "base_price": eval_result["scores"]["target_accuracy"].get("base_price"),
            "target_price": eval_result["scores"]["target_accuracy"].get("target_price"),
            "actual_price": eval_result.get("actual_price"),
            "target_accuracy_score": eval_result["scores"]["target_accuracy"]["score"],
            "direction_score": eval_result["scores"]["direction_accuracy"]["score"],
            "reasoning_score": eval_result["scores"]["reasoning"]["score"],
            "clarity_score": eval_result["scores"]["clarity"]["score"],
            "total_score": eval_result["total_score"],
            "llm_evaluation": json.dumps(eval_result.get("llm_evaluation", {})),
            "judge_model": self.judge_model
        })
        
        self.db.commit()
        
        row = result.fetchone()
        return row[0] if row else None
    
    async def get_model_scores(self) -> Dict[str, Dict[str, Any]]:
        """
        모델별 평균 점수 집계
        """
        if not self.db:
            raise ValueError("Database session required")
        
        result = self.db.execute(text("""
            SELECT 
                m.name as model_name,
                COUNT(*) as count,
                ROUND(AVG(rs.total_score), 1) as avg_total,
                ROUND(AVG(rs.target_accuracy_score), 1) as avg_target,
                ROUND(AVG(rs.direction_score), 1) as avg_direction,
                ROUND(AVG(rs.reasoning_score), 1) as avg_reasoning,
                ROUND(AVG(rs.clarity_score), 1) as avg_clarity
            FROM report_scores rs
            JOIN models m ON rs.model_id = m.id
            GROUP BY m.id, m.name
            ORDER BY avg_total DESC
        """))
        
        scores = {}
        for row in result.fetchall():
            scores[row[0]] = {
                "count": row[1],
                "avg_total": float(row[2]),
                "avg_target_accuracy": float(row[3]),
                "avg_direction": float(row[4]),
                "avg_reasoning": float(row[5]),
                "avg_clarity": float(row[6])
            }
        
        return scores


# =============================================================================
# CLI 테스트
# =============================================================================

async def test_evaluation():
    """테스트 실행"""
    import os
    from dotenv import load_dotenv
    load_dotenv()
    
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    
    # DB 연결
    host = os.getenv("POSTGRES_HOST")
    user = os.getenv("POSTGRES_USER")
    password = os.getenv("POSTGRES_PASSWORD")
    db = os.getenv("POSTGRES_DB")
    port = os.getenv("POSTGRES_PORT", "6543")
    
    url = f"postgresql://{user}:{password}@{host}:{port}/{db}"
    engine = create_engine(url)
    SessionLocal = sessionmaker(bind=engine)
    
    with SessionLocal() as session:
        service = ModelScoreService(db=session)
        
        # 테스트: 최근 평가 가능한 리포트 1개
        result = session.execute(text("""
            SELECT s.id
            FROM stock_analysis_summaries s
            WHERE s.last_updated < NOW() - INTERVAL '5 days'
            AND s.short_term_target_price IS NOT NULL
            ORDER BY s.last_updated DESC
            LIMIT 1
        """))
        
        row = result.fetchone()
        if row:
            eval_result = await service.evaluate_report(report_id=row[0])
            
            print("=" * 50)
            print(f"📊 {eval_result['stock_name']} ({eval_result['stock_code']})")
            print(f"모델: {eval_result['model_name']}")
            print("=" * 50)
            
            for key, score_data in eval_result["scores"].items():
                print(f"{key}: {score_data['score']}/{score_data['max']}")
                print(f"  → {score_data['detail']}")
            
            print("-" * 50)
            print(f"총점: {eval_result['total_score']}/100")
        else:
            print("평가 가능한 리포트 없음")


if __name__ == "__main__":
    import asyncio
    asyncio.run(test_evaluation())
