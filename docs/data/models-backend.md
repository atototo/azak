# Backend Data Models & Storage Surfaces

_Source: `backend/db/models/` 디렉터리 기준 (2025-12-01 업데이트)_

## ORM Models (16개 파일, 21개 테이블)

### 핵심 엔티티

| Model File | Model Class | Table Name | Notes |
| --- | --- | --- | --- |
| `user.py` | `User`, `TelegramUser` | `users`, `telegram_users` | bcrypt 해싱 + JWT 인증, 리포트 업데이트 권한/할당량 관리 |
| `stock.py` | `Stock`, `StockPrice`, `StockPriceMinute` | `stocks`, `stock_prices`, `stock_prices_minute` | 종목 마스터 + 일봉/분봉 |
| `news.py` | `NewsArticle` | `news_articles` | `predicted_at` 필드 추가 (2025-11-24) |
| `match.py` | `NewsStockMatch` | `news_stock_matches` | 뉴스-종목 매칭 |
| `prediction.py` | `Prediction` | `predictions` | AI 예측 결과 |
| `model.py` | `Model` | `models` | LLM 모델 설정 (normal/reasoning 타입) |
| `ab_test_config.py` | `ABTestConfig` | `ab_test_configs` | A/B 테스트 설정 |
| `stock_analysis.py` | `StockAnalysis` | `stock_analyses` | AI 종합 분석 리포트 |

### 시장 데이터 (KIS API)

| Model File | Model Class | Table Name | Notes |
| --- | --- | --- | --- |
| `market_data.py` | `StockOrderbook` | `stock_orderbook` | 10단계 호가 데이터 |
| `market_data.py` | `StockCurrentPrice` | `stock_current_price` | 현재가 + PER/PBR/EPS/시가총액 |
| `market_data.py` | `InvestorTrading` | `investor_trading` | 투자자별 매매동향 (외국인/기관/개인) |
| `market_data.py` | `SectorIndex` | `sector_index` | 업종 지수 |
| `market_data.py` | `IndexDailyPrice` | `index_daily_price` | 지수 일봉 (KOSPI/KOSDAQ 등) |
| `market_data.py` | `StockOvertimePrice` | `stock_overtime_price` | 시간외 거래 가격 |

### 재무 데이터

| Model File | Model Class | Table Name | Notes |
| --- | --- | --- | --- |
| `financial.py` | `ProductInfo` | `product_info` | 상품 메타데이터 (업종, 위험등급) |
| `financial.py` | `FinancialRatio` | `financial_ratios` | 재무비율 (ROE, EPS, BPS, 부채비율) |

### 평가 & 성과

| Model File | Model Class | Table Name | Notes |
| --- | --- | --- | --- |
| `model_evaluation.py` | `ModelEvaluation` | `model_evaluations` | 모델 평가 점수 |
| `evaluation_history.py` | `EvaluationHistory` | `evaluation_history` | 평가 이력 추세 |
| `daily_performance.py` | `DailyPerformance` | `daily_performance` | 일간 KPI 집계 |

### 공개 프리뷰 & 인증

| Model File | Model Class | Table Name | Notes |
| --- | --- | --- | --- |
| `public_preview_link.py` | `PublicPreviewLink` | `public_preview_links` | UUID 기반 공개 링크 (블로그/SNS 홍보용) |
| `kis_token.py` | `KISToken` | `kis_tokens` | KIS API 토큰 저장 (Redis 대체) |

## Schema / Migration Inventory (15개 파일)

`backend/db/migrations/` contains incremental DDL scripts:

**시장 데이터 확장:**
- `add_minute_table.py` - 분봉 테이블 추가
- `add_structured_price_fields.py` - 가격 필드 구조화
- `add_overtime_price_table.py` - 시간외 가격 테이블
- `add_index_daily_price_table.py` - 지수 일봉 테이블

**분석 & 평가:**
- `add_evaluation_tables.py` - 평가 테이블
- `add_impact_analysis_fields.py` - 영향도 분석 필드
- `add_analysis_metadata.py` - 분석 메타데이터

**재무 데이터:**
- `add_financial_ratios_table.py` - 재무비율 테이블
- `add_product_info_table.py` - 상품정보 테이블

**사용자 권한:**
- `add_report_update_quota.py` - 리포트 업데이트 할당량 필드 (report_update_enabled, report_update_quota, report_update_used)

**거버넌스:**
- `add_source_column.py` - 데이터 소스 컬럼
- `add_table_comments.py` - 테이블 코멘트

**스키마 정리:**
- `remove_foreign_keys.py` - FK 제약 제거 (브라운필드 임포트용)
- `drop_pykrx_tables.py` - PyKRX 테이블 제거
- `deprecate_priority_column.py` - priority 컬럼 비활성화

## Vector & Search Assets (FAISS)

- **인덱스 관리**: `backend/llm/vector_search.py`
- **인덱스 타입**: IndexIVFFlat + Inner Product (2025-11-30 최적화)
- **검색 복잡도**: O(√N) (100개 클러스터, nprobe=10)
- **벡터 수**: 10,140개 (768차원)
- **저장 위치**: `data/faiss/news_embeddings.index`
- **임베딩 모델**: KoSimCSE (BM-K/KoSimCSE-roberta) - 한국어 특화, $0 비용
- **마이그레이션 이력**:
  - 2025-11-22: Milvus → FAISS (7,040개 벡터)
  - 2025-11-30: IndexFlatL2 → IndexIVFFlat+IP (10,140개 벡터)
- Embedding IDs stored alongside `news_articles` rows for RAG lookups.

## Recent Schema Changes (2025-11-24)

### NewsArticle Model - `predicted_at` 필드 추가
**목적**: 예측 생성 추적을 알림 전송과 분리
- **필드명**: `predicted_at` (DateTime, nullable)
- **인덱스**: `idx_news_articles_predicted_at`
- **마이그레이션**: 762건 기존 데이터 업데이트 완료
- **관련 이슈**: [Issue #13](https://github.com/atototo/azak/issues/13), [PR #14](https://github.com/atototo/azak/pull/14)

## Data Governance To-Dos

- Confirm Alembic/Flyway tracking; migrations are Python scripts but no version table observed (consider standardizing).
- Add ER diagram export before production deployment to document FK relationships between `news`, `predictions`, and `evaluations`.
