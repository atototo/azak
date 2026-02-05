"""
오늘자 미예측 뉴스 일괄 처리 스크립트

predicted_at이 NULL인 오늘자 뉴스를 배치로 처리하여 예측을 생성합니다.
스케줄러와 충돌 방지를 위해 서버 종료 후 실행하세요.
"""
import sys
import os
from datetime import datetime
import asyncio
from dotenv import load_dotenv
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

# 프로젝트 루트의 .env 파일 로드
env_path = project_root / ".env"
load_dotenv(dotenv_path=env_path)

from backend.db.session import SessionLocal
from backend.db.models.news import NewsArticle
from backend.llm.vector_search import get_vector_search
from backend.llm.predictor import get_predictor
from backend.utils.embedding_deduplicator import get_embedding_deduplicator


async def process_unpredicted_news(batch_size: int = 50):
    """
    오늘자 미예측 뉴스를 배치 처리합니다.

    Args:
        batch_size: 한 번에 처리할 뉴스 개수
    """
    db = SessionLocal()

    try:
        # 오늘 0시 이후의 미예측 뉴스 조회
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

        print("=" * 80)
        print(f"🚀 미예측 뉴스 일괄 처리 시작: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)

        # 전체 개수 확인
        total_count = (
            db.query(NewsArticle)
            .filter(
                NewsArticle.created_at >= today_start,
                NewsArticle.stock_code.isnot(None),
                NewsArticle.predicted_at.is_(None),
            )
            .count()
        )

        print(f"📊 처리 대상: {total_count}건")
        print(f"📦 배치 크기: {batch_size}건씩 처리")
        print()

        if total_count == 0:
            print("✅ 처리할 뉴스가 없습니다.")
            return

        # 예측기 초기화
        vector_search = await get_vector_search()
        predictor = get_predictor()
        embedding_deduplicator = get_embedding_deduplicator()

        processed = 0
        success = 0
        failed = 0
        skipped = 0

        while True:
            # 배치 조회 (매번 predicted_at IS NULL 재확인)
            batch = (
                db.query(NewsArticle)
                .filter(
                    NewsArticle.created_at >= today_start,
                    NewsArticle.stock_code.isnot(None),
                    NewsArticle.predicted_at.is_(None),
                )
                .order_by(NewsArticle.created_at.desc())
                .limit(batch_size)
                .all()
            )

            if not batch:
                break

            print(f"📦 배치 처리 시작: {len(batch)}건 (진행률: {processed}/{total_count})")

            for news in batch:
                try:
                    news_text = f"{news.title}\n{news.content}"

                    # 0. 임베딩 기반 중복 검사
                    should_skip, similar_id, similarity = await embedding_deduplicator.should_skip_notification(
                        news_text=news_text,
                        stock_code=news.stock_code,
                        db=db,
                        notification_lookback_hours=4,
                    )

                    if should_skip:
                        print(f"  🔕 Skip (유사도={similarity:.3f}): {news.title[:40]}...")
                        news.predicted_at = datetime.utcnow()
                        db.commit()
                        skipped += 1
                        processed += 1
                        continue

                    # 1. 유사 뉴스 검색
                    similar_news = await vector_search.get_news_with_price_changes(
                        news_text=news_text,
                        stock_code=news.stock_code,
                        db=db,
                        top_k=5,
                        similarity_threshold=0.5,
                    )

                    # 2. 예측 수행
                    current_news_data = {
                        "title": news.title,
                        "content": news.content,
                        "stock_code": news.stock_code,
                    }

                    # 멀티모델 예측
                    all_predictions = predictor.predict_all_models(
                        current_news=current_news_data,
                        similar_news=similar_news,
                        news_id=news.id,
                    )

                    # 예측 완료 시각 기록
                    news.predicted_at = datetime.utcnow()
                    db.commit()

                    success += 1
                    processed += 1
                    print(f"  ✅ Success ({processed}/{total_count}): {news.title[:40]}... (모델 {len(all_predictions)}개)")

                except Exception as e:
                    failed += 1
                    processed += 1
                    print(f"  ❌ Failed ({processed}/{total_count}): {news.title[:40]}... - {e}")
                    continue

            print(f"📊 배치 완료: 성공 {success}, 실패 {failed}, Skip {skipped}\n")

        print("=" * 80)
        print(f"🎉 일괄 처리 완료: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"📊 최종 결과: 처리 {processed}건 / 성공 {success}건 / 실패 {failed}건 / Skip {skipped}건")
        print("=" * 80)

    except Exception as e:
        import traceback
        print(f"❌ 일괄 처리 중 오류: {e}")
        traceback.print_exc()
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(process_unpredicted_news())
