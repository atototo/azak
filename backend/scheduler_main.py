"""
Azak 스케줄러 서버 진입점

역할:
1. 정기 스케줄 작업 (크롤링, 임베딩, 평가 등)
2. 무거운 작업 처리 (리포트 생성, 대량 예측 등)
3. 내부 관리 API (API 서버의 요청 처리)
"""
import os

# 0. 환경 변수 설정 (가장 먼저 실행)
# PM2/Multiprocessing 환경에서 PyTorch/FAISS 충돌 방지
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
os.environ["NUMEXPR_NUM_THREADS"] = "1"

import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.scheduler.crawler_scheduler import get_crawler_scheduler
from backend.scheduler.evaluation_scheduler import EvaluationScheduler


# 로깅 설정
logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)

# 불필요한 INFO 로그 제거
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
logging.getLogger("watchfiles").setLevel(logging.WARNING)
logging.getLogger("apscheduler").setLevel(logging.WARNING)

logger = logging.getLogger(__name__)

# 전역 스케줄러 인스턴스
evaluation_scheduler = None

# FastAPI 앱 생성 (스케줄러 서버)
app = FastAPI(
    title="Azak Scheduler Server",
    version="1.0.0",
    description="백그라운드 작업 전용 서버 (크롤링, 임베딩, 평가, 리포트 생성)",
    debug=settings.DEBUG,
)

# CORS 설정 (API 서버에서의 요청 허용)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8000", "http://127.0.0.1:8000"] + settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """스케줄러 서버 시작 이벤트"""
    logger.info(f"🤖 Azak 스케줄러 서버 시작")

    # 1️⃣ ML 모델 사전 로드 (Eager Loading) - Segmentation Fault 방지
    # 메인 스레드에서 안전하게 모델을 로드한 후 스케줄러 시작
    try:
        logger.info("📦 ML 모델 로드 시작...")

        from backend.llm.embedder import get_news_embedder
        from backend.llm.predictor import get_predictor

        embedder = get_news_embedder()
        # Lazy loading 트리거 - 실제로 모델을 메모리에 로드
        _ = embedder.tokenizer
        _ = embedder.model
        logger.info("✅ 임베딩 모델 로드 완료 (메인 스레드)")

        predictor = get_predictor()
        logger.info("✅ 예측 모델 로드 완료 (메인 스레드)")

    except Exception as e:
        logger.error(f"❌ ML 모델 로드 실패: {e}", exc_info=True)
        # 모델 로드 실패 시에도 앱은 계속 실행 (예측 기능만 비활성화)

    # 2️⃣ APScheduler 시작 (뉴스: 10분, 주가: 1분)
    scheduler = get_crawler_scheduler(news_interval_minutes=10, stock_interval_minutes=1)
    scheduler.start()
    logger.info("✅ 크롤러 스케줄러 시작 (뉴스 + 주가)")

    # 3️⃣ 평가 스케줄러 시작 (화~토 06:00)
    global evaluation_scheduler
    evaluation_scheduler = EvaluationScheduler()
    evaluation_scheduler.start()
    logger.info("✅ 평가 스케줄러 시작 (화~토 06:00, 100점 만점)")


@app.on_event("shutdown")
async def shutdown_event():
    """스케줄러 서버 종료 이벤트"""
    logger.info(f"🛑 Azak 스케줄러 서버 종료")

    # APScheduler 종료
    scheduler = get_crawler_scheduler()
    scheduler.shutdown()
    logger.info("✅ 크롤러 스케줄러 종료 (뉴스 + 주가)")

    # 평가 스케줄러 종료
    global evaluation_scheduler
    if evaluation_scheduler:
        evaluation_scheduler.stop()
        logger.info("✅ 평가 스케줄러 종료")


# ==================== 내부 관리 API ====================

@app.get("/")
async def root():
    """루트 엔드포인트"""
    return {
        "message": "Azak Scheduler Server",
        "version": "1.0.0",
        "description": "백그라운드 작업 전용 서버",
        "health": "/health",
    }


@app.get("/health")
async def health_check():
    """헬스체크 엔드포인트"""
    scheduler = get_crawler_scheduler()

    return {
        "status": "healthy",
        "scheduler_running": scheduler.is_running if scheduler else False,
        "active_jobs": len(scheduler.scheduler.get_jobs()) if scheduler and scheduler.scheduler else 0,
    }


# ==================== 내부 관리 API (API 서버 요청용) ====================

from fastapi import BackgroundTasks
from pydantic import BaseModel
from typing import List, Optional
from datetime import date


class GenerateReportRequest(BaseModel):
    """리포트 생성 요청"""
    stock_code: str
    stock_name: str
    force_update: bool = True
    report_date: Optional[date] = None  # 수동 백필용 (None이면 현재 시간)


class GeneratePredictionsRequest(BaseModel):
    """예측 생성 요청"""
    model_ids: List[int]
    limit: int = 20
    days: int = 7


async def _generate_report_background_task(stock_code: str, stock_name: str, force_update: bool = True, report_date: date = None):
    """백그라운드 리포트 생성 태스크"""
    from backend.db.session import SessionLocal
    from backend.services.stock_analysis_service import generate_unified_stock_report

    db = SessionLocal()
    try:
        date_str = f" (날짜: {report_date})" if report_date else ""
        logger.info(f"🔄 [{stock_code}] {stock_name} 통합 리포트 백그라운드 생성 시작{date_str}")

        # 통합 리포트 생성 (DB + Prediction 자동 통합)
        reports = await generate_unified_stock_report(
            stock_code,
            db,
            force_update=force_update,
            report_date=report_date
        )

        if reports:
            logger.info(f"✅ [{stock_code}] {stock_name} 통합 리포트 생성 완료 ({len(reports)}개 모델)")
        else:
            logger.warning(f"❌ [{stock_code}] {stock_name} 통합 리포트 생성 실패")

    except Exception as e:
        logger.error(f"❌ [{stock_code}] {stock_name} 리포트 생성 오류: {e}", exc_info=True)
    finally:
        db.close()


@app.post("/internal/generate-report")
async def internal_generate_report(
    request: GenerateReportRequest,
    background_tasks: BackgroundTasks
):
    """
    리포트 강제 생성 (내부 API - API 서버 전용)

    Args:
        request: 리포트 생성 요청 (stock_code, stock_name, force_update)
        background_tasks: FastAPI 백그라운드 태스크

    Returns:
        작업 시작 확인
    """
    date_str = f" (날짜: {request.report_date})" if request.report_date else ""
    logger.info(f"📝 내부 API: 리포트 생성 요청 - {request.stock_name} ({request.stock_code}){date_str}")

    # 백그라운드 작업 추가
    background_tasks.add_task(
        _generate_report_background_task,
        request.stock_code,
        request.stock_name,
        request.force_update,
        request.report_date
    )

    return {
        "success": True,
        "message": f"{request.stock_name} 리포트 생성 작업 시작",
        "stock_code": request.stock_code,
        "report_date": str(request.report_date) if request.report_date else None,
    }


class RunEmbeddingRequest(BaseModel):
    """임베딩 실행 요청"""
    batch_size: int = 500  # 기본값을 크게 설정 (일괄 처리용)


@app.post("/internal/run-embedding")
async def internal_run_embedding(
    request: RunEmbeddingRequest,
    background_tasks: BackgroundTasks
):
    """
    뉴스 임베딩 수동 실행 (내부 API)

    미임베딩 뉴스를 일괄 처리합니다.
    기본 batch_size=500으로 한 번에 많이 처리합니다.

    Args:
        request: 임베딩 실행 요청 (batch_size)
        background_tasks: FastAPI 백그라운드 태스크

    Returns:
        작업 시작 확인
    """
    from backend.llm.embedder import run_daily_embedding

    logger.info(f"🔤 내부 API: 임베딩 수동 실행 요청 - batch_size={request.batch_size}")

    def _run_embedding_task():
        success, fail = run_daily_embedding(batch_size=request.batch_size)
        logger.info(f"✅ 임베딩 수동 실행 완료: 성공 {success}건, 실패 {fail}건")

    background_tasks.add_task(_run_embedding_task)

    return {
        "success": True,
        "message": f"임베딩 작업 시작 (batch_size={request.batch_size})",
    }


class RunEvaluationRequest(BaseModel):
    """평가 실행 요청"""
    limit: int = 50  # 최대 평가 건수


@app.post("/internal/run-evaluation")
async def internal_run_evaluation(
    request: RunEvaluationRequest,
    background_tasks: BackgroundTasks
):
    """
    모델 점수 평가 수동 실행 (내부 API)

    D+5 조건을 만족하는 리포트를 평가합니다.
    100점 만점 시스템 (목표가 30 + 방향성 30 + 논리 20 + 명확성 20)

    Args:
        request: 평가 실행 요청 (limit)
        background_tasks: FastAPI 백그라운드 태스크

    Returns:
        작업 시작 확인
    """
    logger.info(f"📊 내부 API: 평가 수동 실행 요청 - limit={request.limit}")

    def _run_evaluation_task():
        global evaluation_scheduler
        if evaluation_scheduler:
            success_count, error_count = evaluation_scheduler.run_manual_sync(limit=request.limit)
            logger.info(f"✅ 평가 수동 실행 완료: 성공 {success_count}건, 실패 {error_count}건")
        else:
            logger.error("❌ 평가 스케줄러가 초기화되지 않음")

    background_tasks.add_task(_run_evaluation_task)

    return {
        "success": True,
        "message": f"평가 작업 시작 (limit={request.limit})",
    }


@app.post("/internal/generate-predictions")
async def internal_generate_predictions(request: GeneratePredictionsRequest):
    """
    예측 생성 (내부 API - API 서버 전용)

    Args:
        request: 예측 생성 요청 (model_ids, limit, days)

    Returns:
        예측 생성 통계 (task_id 포함)
    """
    from backend.utils.background_prediction import generate_predictions_for_recent_news

    logger.info(f"🔄 내부 API: 예측 생성 요청 - 모델 {request.model_ids}, limit={request.limit}, days={request.days}")

    stats = generate_predictions_for_recent_news(
        model_ids=request.model_ids,
        limit=request.limit,
        days=request.days,
        in_background=True
    )

    logger.info(
        f"✅ 내부 API: 예측 생성 시작 - "
        f"total={stats['total']}, scheduled={stats['scheduled']}, task_id={stats.get('task_id')}"
    )

    return stats


def main():
    """메인 진입점 - uvicorn으로 서버 실행"""
    import uvicorn

    uvicorn.run(
        "backend.scheduler_main:app",
        host="0.0.0.0",
        port=8001,  # 스케줄러 서버는 8001 포트 사용
        reload=settings.DEBUG,
        log_level=settings.LOG_LEVEL.lower(),
    )


if __name__ == "__main__":
    main()
