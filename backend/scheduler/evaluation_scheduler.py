"""
Automated evaluation scheduler.

화~토 06:00에 D+5 평가 가능한 리포트를 자동 평가합니다.
(월~금 장 마감 후 5영업일 기준)
"""
import logging
import asyncio
from datetime import datetime, timedelta
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from backend.db.session import SessionLocal
from backend.services.model_score_service import ModelScoreService


logger = logging.getLogger(__name__)


def safe_close_db(db) -> None:
    """데이터베이스 세션을 안전하게 종료합니다."""
    try:
        db.close()
    except Exception as e:
        logger.warning(f"DB 세션 종료 중 경고 (무시): {e}")


class EvaluationScheduler:
    """
    평가 스케줄러 (비동기).

    화~토 06:00에 D+5 평가 가능한 리포트를 자동 평가합니다.
    - 100점 만점 시스템 (목표가 30 + 방향성 30 + 논리 20 + 명확성 20)
    - GPT-4o-mini를 LLM Judge로 사용
    """

    def __init__(self):
        self.scheduler = AsyncIOScheduler(timezone="Asia/Seoul")

    def start(self):
        """스케줄러 시작."""
        # 화~토 06:00 - D+5 평가 실행
        # 월(0), 화(1), 수(2), 목(3), 금(4), 토(5), 일(6)
        # tue-sat = 1-5
        self.scheduler.add_job(
            self._run_daily_evaluation_async,
            trigger="cron",
            hour=6,
            minute=0,
            day_of_week="tue-sat",  # 화수목금토
            id="daily_model_score_evaluation",
            name="일일 모델 점수 평가 (100점)"
        )

        self.scheduler.start()
        logger.info("✅ 평가 스케줄러 시작: 화~토 06:00 (100점 만점 시스템)")

    def stop(self):
        """스케줄러 중지."""
        if self.scheduler.running:
            self.scheduler.shutdown()
            logger.info("⏹️  평가 스케줄러 중지")

    def _run_daily_evaluation_async(self):
        """비동기 평가 실행을 위한 래퍼."""
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            loop.run_until_complete(self._run_daily_evaluation())
        finally:
            loop.close()

    async def _run_daily_evaluation(self):
        """
        일일 평가 배치 작업.

        D+5 평가 가능한 리포트를 찾아서 평가합니다.
        """
        logger.info("=" * 50)
        logger.info("🔄 일일 모델 점수 평가 배치 작업 시작")
        logger.info("=" * 50)

        db = SessionLocal()
        try:
            service = ModelScoreService(db)

            # 배치 평가 실행 (내부에서 D+5 조건 체크)
            results = await service.evaluate_batch(limit=100)

            success_count = len([r for r in results if r.get("success")])
            error_count = len([r for r in results if not r.get("success")])

            logger.info("=" * 50)
            logger.info(f"✅ 일일 평가 완료: 성공 {success_count}건, 실패 {error_count}건")
            logger.info("=" * 50)

            return results

        except Exception as e:
            logger.error(f"❌ 일일 평가 배치 작업 실패: {e}", exc_info=True)
            return []
        finally:
            safe_close_db(db)

    async def run_manual(self, limit: int = 50):
        """
        수동 실행 (테스트용).

        Args:
            limit: 최대 평가 건수
        """
        logger.info(f"🔧 수동 평가 실행: limit={limit}")

        db = SessionLocal()
        try:
            service = ModelScoreService(db)
            results = await service.evaluate_batch(limit=limit)

            success_count = len([r for r in results if r.get("success")])
            error_count = len([r for r in results if not r.get("success")])

            logger.info(f"✅ 수동 평가 완료: 성공 {success_count}건, 실패 {error_count}건")
            return results

        except Exception as e:
            logger.error(f"❌ 수동 평가 실패: {e}", exc_info=True)
            return []
        finally:
            safe_close_db(db)

    def run_manual_sync(self, limit: int = 50):
        """동기 방식 수동 실행 (CLI용)."""
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            return loop.run_until_complete(self.run_manual(limit))
        finally:
            loop.close()
