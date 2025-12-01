---
title: "Azak Architecture Overview"
created: 2025-11-11
updated: 2025-12-01
author: young
version: 1.6.0
status: active
environment: local-macos
revision: "v1.6.0 - 61개 API 엔드포인트 (13개 라우터), 적응형 프롬프트, 동적 멀티 LLM, FAISS IVFFlat, 스케줄러 분리, Freemium 모델"
---

# 아키텍처 (Architecture)

## 개요 (Executive Summary)

Azak은 맥북에서 PM2로 관리되는 로컬 개발/운영 환경입니다: Docker Compose가 Postgres와 Redis를 오케스트레이션하며, PM2가 FastAPI API 서버, FastAPI 스케줄러, Next.js 애플리케이션을 데몬 프로세스로 관리합니다. FAISS 벡터 검색은 파일 기반으로 동작하며, ngrok을 통해 외부 접근이 가능합니다.

**핵심 기술적 특징:**
- **적응형 프롬프트 시스템**: 데이터 유무에 따라 동적으로 LLM 프롬프트 생성
- **멀티 LLM 병렬 처리**: GPT-4o + DeepSeek-V3 동시 예측 (ThreadPoolExecutor)
- **FAISS IVFFlat + Inner Product**: O(√N) 검색 복잡도, 10,140개 벡터
- **스케줄러 분리 아키텍처**: API 서버와 스케줄러 완전 분리로 안정성 확보
- **퍼블릭 프리뷰**: 비로그인 사용자 하루 3건 무료 조회

## 프로젝트 초기화 (Project Initialization)

맥북 환경에서 프로젝트를 시작하는 방법:

**1. 인프라 서비스 시작 (Docker Compose):**
```bash
cd infrastructure && docker-compose up -d
```

**2. 애플리케이션 서비스 시작 (PM2):**
```bash
pm2 start ecosystem.config.js
```

이는 핵심 인프라 서비스(Postgres/Redis)를 Docker Compose로 구축하고, PM2가 FastAPI API 서버, 스케줄러, Next.js 프론트엔드, ngrok 터널을 데몬 프로세스로 관리합니다. 자세한 내용은 [PM2 프로세스 관리 가이드](../../PM2.md)를 참조하세요.

## 의사결정 요약 (Decision Summary)

| 카테고리 (Category) | 결정 사항 (Decision) | 버전 (Version) | 영향 받는 에픽 (Affects Epics) | 근거 (Rationale) |
| -------- | -------- | ------- | ------------- | --------- |
| 호스팅 (Hosting) | 맥북 로컬, macOS, Docker 24 + Compose 2.20 + PM2 | 24.0.5 / 2.20 / 5.x | 전체 | 빠른 개발 반복, 쉬운 디버깅, 로컬 환경 최적화 |
| 프로세스 관리 (Process Management) | PM2 데몬 + ngrok 터널 | PM2 5.x | 전체 | 24/7 가동, 자동 재시작, 로그 관리, 외부 접근 |
| 백엔드 런타임 (Backend Runtime) | FastAPI + Uvicorn + Celery + APScheduler | Python 3.11 / FastAPI 0.104 | 데이터 수집, 예측, 알림 | 기존 코드베이스와 일치, 비동기 친화적 |
| 프론트엔드 (Frontend) | Next.js 15 App Router, React 19, React Query | 15.1.4 / 19.0.0 | 대시보드/모델 비교 | SSR/CSR 혼합 및 캐싱 가능 |
| 데이터 레이어 (Data Layer) | Postgres 13, Redis 7, FAISS IVFFlat+IP (로컬 파일) | 13.12 / 7.0 / latest | 저장소, 임베딩, 캐싱 | FAISS IVFFlat 최적화 (2025-11-30), 10,140개 벡터 |
| 알림 (Notifications) | `python-telegram-bot`을 통한 Telegram 봇 | v20.7 | 알림 에픽 | 투자자에게 이미 검증됨, 새 채널 불필요 |
| 보안 (Security) | JWT 인증 + HTTPS (ngrok), `.env` 시크릿 관리 | n/a | 전체 | 간단한 인증, 로컬 시크릿 관리 |
| 관측성 (Observability) | PM2 모니터링 + `/health` 엔드포인트 | n/a | 운영 | 실시간 프로세스 모니터링, 로그 파일 관리 |

## 프로젝트 구조 (Project Structure)

```
azak/
├── backend/                      # FastAPI 애플리케이션, 서비스, 스케줄러, 크롤러
│   ├── api/                      # 13개 도메인 라우터 (auth, stocks, prediction, news, evaluations, ab_test, models, dashboard, users, health, statistics, preview_links, stock_management)
│   ├── services/                 # 비즈니스 로직 (price, kis_data, evaluation, stock_analysis, aggregation 등)
│   ├── db/                       # SQLAlchemy 모델 (17개), 마이그레이션
│   ├── llm/                      # AI 예측 엔진 (predictor, multi_model, embedder, vector_search)
│   ├── notifications/            # Telegram 알림 시스템
│   ├── scheduler/                # APScheduler 자동화 (crawler, evaluation)
│   ├── crawlers/                 # 14개 크롤러 (뉴스, KIS API, DART)
│   ├── auth/                     # JWT 인증 및 의존성
│   ├── utils/                    # 헬퍼 함수 (시장 시간, 기술적 지표, 중복 제거 등)
│   └── main.py                   # FastAPI 앱 진입점
├── frontend/                     # Next.js 15 App Router 대시보드
│   ├── app/                      # 18개 페이지 라우트
│   │   ├── page.tsx             # 메인 사용자 대시보드
│   │   ├── login/, stocks/, predictions/, models/, ab-test/, ab-config/
│   │   ├── admin/               # 관리자 페이지 (dashboard, stocks, users, evaluations, performance)
│   │   ├── preview/             # 비로그인 공개 페이지 (dashboard, stocks)
│   │   └── public/              # 공개 프리뷰 링크 페이지 (/public/[linkId])
│   ├── components/              # 공통 UI 컴포넌트 (Navigation, StockChart, ViewLimitBanner, DonationModal 등)
│   └── contexts/                # React Context (AuthContext, ViewLimitContext)
├── infrastructure/               # docker-compose.yml, Dockerfiles
├── docs/                         # PRD, 아키텍처, 배포 가이드, 상태 추적
├── scripts/                      # 123개 유틸리티 스크립트
│   ├── 초기화: init_db.py, init_milvus.py, init_auth_db.py
│   ├── 백필: backfill_kis_daily_prices.py, backfill_market_data.py, backfill_predictions.py
│   ├── 마이그레이션: migrate_*.py, apply_migration.py
│   ├── 데이터 정제: fix_naver_news.py, cleanup_broken_news.py
│   ├── 검증: check_predictions.py, verify_prediction_data.py, daily_validation_report.py
│   └── 테스트/비교: test_*.py, compare_fdr_kis_data.py
├── data/                         # 로컬 데이터/임베딩 캐시
└── tests/                        # pytest 테스트 스위트
```

## 에픽과 아키텍처 매핑 (Epic to Architecture Mapping)

| 에픽 / 기능 (Epic / Capability) | 아키텍처 요소 (Architectural Elements) |
| --- | --- |
| 투자자 대시보드 / 모델 비교 (Investor Dashboard / Model Comparison) | frontend `app/predictions`, `app/stocks` + backend `/api/stocks`; React Query 캐시 + Postgres + FAISS 벡터 검색 |
| Telegram 알림 (Telegram Alerts) | backend `notifications/` 워커, APScheduler 작업, Redis 브로커, Telegram 봇 토큰 |
| 데이터 수집 및 스케줄링 (Data Ingestion & Scheduling) | backend `crawlers/`, `scheduler/` (분리된 서버), Compose 관리 Postgres 볼륨 |
| 관리자 제어 (AB 테스트, 모델) | frontend `app/ab-test`, `app/models`; backend `/api/ab-test`, `/api/models`; DB 테이블 `ab_test_config`, `model` |

## 기술 스택 상세 (Technology Stack Details)

### 핵심 기술 (Core Technologies)

- **프론트엔드 (Frontend):** Next.js 15.1.4, React 19.0.0, TypeScript 5.x, Tailwind CSS 3.4.1, React Query 5.61.5, Recharts 2.15.0, lucide-react 0.468.0, react-hot-toast 2.6.0, date-fns 4.1.0, clsx 2.1.1, class-variance-authority 0.7.1, tailwind-merge 2.5.0
- **백엔드 (Backend):** Python 3.11, FastAPI 0.104+, SQLAlchemy 2, Pydantic v2, Uvicorn, Celery 5.3, APScheduler 3.10
- **데이터 및 인프라 (Data & Infra):** Postgres 13-alpine (포트 5432), Redis 7-alpine (포트 6380→6379), FAISS (로컬 파일 기반), Docker Compose v3.8
- **AI 프로바이더 (AI Providers):** OpenAI GPT-4o + DeepSeek-V3 (멀티 LLM 병렬 예측), KoSimCSE (BM-K/KoSimCSE-roberta, 로컬 임베딩, $0 비용)

### 통합 지점 (Integration Points)

1. **프론트엔드 ↔ 백엔드 (Frontend ↔ Backend):** JWT 인증 헤더와 함께 `/api/*`로 HTTPS REST 요청; React Query가 캐싱/무효화 처리.
2. **백엔드 ↔ Postgres:** `backend/db/session.py`의 SQLAlchemy 세션 팩토리를 리포지토리 전체에서 사용.
3. **백엔드 ↔ Redis:** Celery 브로커 + 단기 캐시(시장 스냅샷, 쓰로틀링)를 `redis://` 환경 변수를 통해 사용.
4. **백엔드 ↔ FAISS:** `backend/llm/vector_search.py`가 뉴스 임베딩을 로컬 파일(`data/faiss/`)에 저장하고 조회.
5. **백엔드 ↔ Telegram:** `python-telegram-bot` 클라이언트가 시크릿의 봇 토큰을 사용하여 알림 게시.
6. **스케줄러 ↔ 서비스 (Schedulers ↔ Services):** APScheduler + Celery 태스크가 설정된 간격으로 크롤러와 평가 작업 실행.

## 새로운 패턴 디자인 (Novel Pattern Designs)

### 1. 적응형 프롬프트 시스템 (Adaptive Prompt System)

데이터 유무에 따라 동적으로 LLM 프롬프트를 생성하는 시스템입니다. 가용한 데이터만으로 최선의 분석을 제공합니다.

**구현 위치:** `backend/llm/investment_report.py`

**두 가지 프롬프트 빌더:**
- `build_adaptive_analysis_prompt()` (line 854): DB 데이터 기반 분석
- `build_unified_prompt()` (line 1038): DB + AI 예측 통합 분석

```python
def build_unified_prompt(context: Dict[str, Any]) -> str:
    """통합 컨텍스트 기반 적응형 프롬프트 생성 (DB + Prediction)"""
    data_sources = context.get("data_sources", {})
    available_sources = [k for k, v in data_sources.items() if v]
    missing_sources = [k for k, v in data_sources.items() if not v]

    # 각 데이터 소스 유무에 따라 조건부 섹션 추가
    if data_sources.get("market_data"):  # 현재가, PER, PBR, 시가총액 등
    if data_sources.get("investor_trading"):  # 외국인/기관/개인 수급
    if data_sources.get("financial_ratios"):  # ROE, EPS, BPS, 부채비율
    if data_sources.get("product_info"):  # 업종, 위험등급
    if data_sources.get("technical_indicators"):  # MA, RSI, MACD, 거래량
    if data_sources.get("news"):  # 시장 동향
    if data_sources.get("predictions"):  # AI 예측 분석 (감성, 영향도)
```

**7가지 데이터 소스 (확장 가능):**
- **Tier 1 (필수)**: market_data, financial_ratios, product_info
- **Tier 2 (중요)**: investor_trading, technical_indicators, predictions
- **Tier 3 (선택)**: news

**AI 예측 분석 섹션 (`predictions`):**
- 총 예측 건수, 긍정/부정/중립 분포
- 고영향 예측 건수
- 평균 감성 점수 (-1.0 ~ +1.0)
- 최근 5건 예측 샘플

**이점:**
- 데이터 누락 시에도 정상적인 리포트 생성
- 가용 데이터 최대 활용 + 누락 데이터 명시
- 프롬프트 토큰 최적화
- `confidence_level`과 `limitations` 자동 생성

### 2. 동적 멀티 LLM 시스템 (Dynamic Multi-LLM System)

**DB 기반 모델 관리** - 코드 수정 없이 모델 추가/변경 가능:

**구현 위치:** `backend/llm/multi_model_predictor.py`

```python
class MultiModelPredictor:
    def _load_active_models(self) -> Dict[int, Dict[str, Any]]:
        """DB에서 활성 모델 목록을 조회하고 클라이언트를 생성"""
        models = db.query(Model).filter(Model.is_active == True).all()
        for model in models:
            client = self._create_client_for_model(model.provider)
            # provider: "openai" | "openrouter" 등
            # model_identifier: "gpt-4o", "deepseek/deepseek-chat" 등
```

**A/B 테스트 설정 동적 변경:**
- `ABTestConfig` 테이블에서 model_a_id, model_b_id 관리
- 웹 UI에서 실시간 설정 변경 가능
- 예측 결과 자동 저장 및 비교 분석

**지원 프로바이더:**
- OpenAI (GPT-4o, GPT-4-turbo 등)
- OpenRouter (DeepSeek-V3, Claude, Gemini 등)
- 추가 프로바이더 확장 용이

### 3. Thread-safe Singleton + ModelLoadLock

PyTorch/FAISS 동시 로드 시 segfault 방지:

**구현 위치:** `backend/llm/vector_search.py`

```python
class ModelLoadLock:
    """PyTorch/FAISS 모델 로드 시 segfault 방지용 글로벌 락"""
    _lock = threading.Lock()
```

### 4. KIS API Rate Limit 관리

asyncio.Semaphore로 동시 요청 제한:

**구현 위치:** `backend/services/kis_data_service.py`

```python
semaphore = asyncio.Semaphore(5)  # 최대 5개 동시 요청
async with semaphore:
    await fetch_kis_data()
```

### 5. 퍼블릭 프리뷰 + 일일 조회 제한 (Freemium Model)

비로그인 사용자도 서비스를 체험할 수 있는 Freemium 모델입니다.

**구현 위치:** `frontend/app/contexts/ViewLimitContext.tsx`

**핵심 기능:**
- **일일 3건 무료 조회**: localStorage 기반 조회 카운터
- **자정 자동 리셋**: 날짜 변경 시 카운터 초기화
- **중복 조회 허용**: 이미 본 종목은 카운터 증가 안 함
- **후원 모달**: 제한 도달 시 Buy Me a Coffee 안내

**관련 컴포넌트:**
- `ViewLimitBanner.tsx`: 남은 조회 횟수 표시 (비로그인 사용자만)
- `DonationModal.tsx`: 제한 도달 시 후원 안내 모달
- `BetaNoticeBanner.tsx`: 실험적 프로젝트 안내 배너

**공개 페이지 라우트:**
- `/preview/dashboard`: 공개 대시보드
- `/preview/stocks`: 공개 종목 목록
- `/preview/stocks/[stockCode]`: 공개 종목 상세 (조회 제한 적용)
- `/public/[linkId]`: 관리자 생성 공개 프리뷰 링크

### 6. 스케줄러 서버 분리 + 내부 API

API 서버와 스케줄러 서버를 완전 분리하여 안정성 확보:

**구현 위치:** `backend/scheduler_main.py`

**분리 이유:**
- API 응답성 보장 (무거운 스케줄러 작업과 격리)
- 스케줄러만 독립적으로 재시작 가능
- 리소스 격리 (메모리, CPU)

**내부 API (포트 8001, API 서버 → 스케줄러 통신용):**
- POST `/internal/generate-report` - 리포트 강제 생성
- POST `/internal/run-embedding` - 뉴스 임베딩 수동 실행
- POST `/internal/generate-predictions` - 예측 생성

## 구현 패턴 (Implementation Patterns)

- **라우터-서비스-리포지토리 (Router-Service-Repository):** API 모듈을 얇게 유지하고, 리포지토리/LLM 호출을 오케스트레이션하는 서비스 클래스에 위임.
- **작업 멱등성 (Job Idempotency):** 스케줄러 작업은 Redis 락 또는 타임스탬프 가드를 통해 중복 방지 보장.
- **React Query 훅 (React Query Hooks):** 각 기능은 훅(예: `usePredictions`, `useStockDetail`)을 정의하여 fetch/transform 로직을 중앙화.
- **환경 분리 (Environment Separation):** `.env`가 로컬 Compose를 구동; 프로덕션은 코드 변경 없이 AWS SSM 또는 EC2 user-data에서 동일한 키 로드.

## 일관성 규칙 (Consistency Rules)

### 명명 규칙 (Naming Conventions)

- Python 모듈/함수는 snake_case; 클래스는 PascalCase.
- React 컴포넌트는 PascalCase; 훅은 `use`로 시작. DB 테이블은 단수형 소문자.
- API 라우트는 `/api/{domain}`으로 시작; Telegram 명령어는 kebab-case.

### 코드 구성 (Code Organization)

- 새로운 백엔드 도메인은 `api/`, `services/`, `db/models/`에 병렬 폴더 생성.
- 공유 유틸리티는 중복을 피하기 위해 `backend/utils/`에 위치.
- 프론트엔드 기능 폴더는 `app/` 내부에서 라우트 로직과 컴포넌트를 함께 배치.

### 오류 처리 (Error Handling)

- FastAPI 라우터는 의미 있는 상태 코드와 함께 `HTTPException` 발생.
- 스케줄러 작업은 중요 섹션을 try/except로 감싸고 구조화된 오류 로그 기록.

### 로깅 전략 (Logging Strategy)

- Python `logging` 모듈은 상관 ID(요청 ID, 작업 이름)와 함께 JSON 유사 라인 출력.
- Compose 로그는 journald/CloudWatch 에이전트로 집계; `/health` 실패 시 알림 트리거.

## 데이터 아키텍처 (Data Architecture)

### PostgreSQL 테이블 (17개 모델)

**핵심 엔티티:**
- `User`, `TelegramUser` - 사용자 및 텔레그램 연동
- `Stock`, `StockPrice`, `StockPriceMinute` - 종목 기본 정보, 일봉, 분봉
- `NewsArticle` - 뉴스 데이터
- `NewsStockMatch` - 뉴스-주식 매칭
- `Prediction` - AI 예측 결과
- `Model` - LLM 모델 정보
- `ABTestConfig` - A/B 테스트 설정
- `StockAnalysis` - 주식 분석 리포트

**시장 데이터 (KIS API):**
- `StockOrderbook` - 호가 데이터
- `StockCurrentPrice` - 현재가
- `StockOvertimePrice` - 시간외 주가
- `InvestorTrading` - 투자자별 매매 동향 (외국인/기관/개인)
- `SectorIndex` - 섹터 지수
- `IndexDailyPrice` - 시장 지수 일봉

**재무 데이터:**
- `ProductInfo` - 상품 정보 (업종, 시가총액)
- `FinancialRatio` - 재무비율 (ROE, PER, PBR 등)

**평가 및 성과:**
- `ModelEvaluation` - 모델 평가
- `EvaluationHistory` - 평가 이력
- `DailyPerformance` - 일일 성과

**관계 (Relationships):**
- `Prediction` FK → `Stock`, `Model`
- `NewsStockMatch`는 `NewsArticle` ↔ `Stock` 연결
- `EvaluationHistory` → `Model` 추세 추적
- `StockAnalysis` → `Stock`, `Model`

### FAISS 벡터 인덱스

**IndexIVFFlat + Inner Product 최적화 (2025-11-30)**

- `news_embeddings` - KoSimCSE (BM-K/KoSimCSE-roberta, 768차원)
- **인덱스 타입**: IndexIVFFlat + Inner Product (이전: IndexFlatL2)
- **검색 복잡도**: O(√N) (이전: O(N))
- **클러스터 수**: 100개, nprobe=10
- 현재 벡터 수: **10,140개**
- Postgres ID로 키잉, 메타데이터는 SQL 테이블에 미러링
- 로컬 파일 저장: `data/faiss/news_embeddings.index`
- 마이그레이션 이력:
  - 2025-11-22: Milvus → FAISS 마이그레이션
  - 2025-11-30: IndexFlatL2 → IndexIVFFlat+IP 최적화

## API 계약 (API Contracts - 61개 엔드포인트, 13개 라우터)

### 1. 인증 (`/api/auth`) - 4개
- POST `/api/auth/login` - 이메일/비밀번호 로그인
- POST `/api/auth/logout` - 로그아웃
- GET `/api/auth/me` - 현재 사용자 정보
- GET `/api/auth/check` - 인증 상태 확인

### 2. 종목 (`/api/stocks`) - 5개
- GET `/api/stocks/summary` - 모든 활성 종목 요약
- GET `/api/stocks/{stock_code}` - 종목 상세 정보
- GET `/api/stocks/{stock_code}/prices` - 주가 히스토리
- GET `/api/stocks/{stock_code}/predictions` - 예측 목록
- GET `/api/stocks/{stock_code}/analysis-reports` - 모델별 AI 리포트

### 3. 예측 (`/api/predict`) - 4개
- POST `/api/predict` - 뉴스 기반 예측
- GET `/api/predict/cache/stats` - 캐시 통계
- GET `/api/predict/{news_id}` - 예측 결과 조회
- DELETE `/api/predict/cache` - 캐시 삭제

### 4. 뉴스 (`/api/news`) - 2개
- GET `/api/news` - 뉴스 목록 (검색/필터/페이지네이션)
- GET `/api/news/{news_id}` - 뉴스 상세

### 5. 평가 (`/api/evaluations`) - 7개
- GET `/api/evaluations/all` - 평가 목록
- GET `/api/evaluations/queue` - 평가 대기 목록
- GET `/api/evaluations/daily` - 특정 날짜 평가
- POST `/api/evaluations/{evaluation_id}/rate` - 사람 평가 저장
- GET `/api/evaluations/dashboard` - 평가 대시보드
- GET `/api/evaluations/model/{model_id}` - 모델 상세 분석
- GET `/api/evaluations/model/{model_id}/stocks` - 종목별 성능

### 6. A/B 테스트 (`/api/ab-test`) - 6개
- POST `/api/ab-test/predict` - 모델 비교 예측
- GET `/api/ab-test/status` - 설정 상태 (레거시)
- GET `/api/ab-test/config` - 현재 A/B 설정
- POST `/api/ab-test/config` - 설정 변경
- GET `/api/ab-test/prediction-status` - 예측 진행 상태
- GET `/api/ab-test/history` - 설정 변경 이력

### 7. 모델 (`/api/models`) - 6개
- GET `/api/models` - 모델 목록
- GET `/api/models/{model_id}` - 모델 조회
- POST `/api/models` - 모델 추가 (백그라운드 예측 자동 생성)
- PUT `/api/models/{model_id}` - 모델 수정
- PATCH `/api/models/{model_id}/toggle` - 활성화/비활성화
- DELETE `/api/models/{model_id}` - 모델 삭제

### 8. 대시보드 (`/api/dashboard`) - 7개
- GET `/api/dashboard/summary` - 대시보드 요약
- GET `/api/predictions/recent` - 최근 예측
- GET `/api/system/status` - 시스템 상태
- POST `/api/reports/force-update/{stock_code}` - 종목 리포트 강제 업데이트 (비동기)
- POST `/api/reports/force-update` - 오래된 리포트 일괄 업데이트
- GET `/api/dashboard/data-check` - 데이터 존재 확인
- GET `/api/dashboard/market-momentum` - 실시간 시장 모멘텀

### 9. 사용자 (`/api/users`) - 4개 (관리자 전용)
- GET `/api/users` - 사용자 목록
- POST `/api/users` - 사용자 생성
- PATCH `/api/users/{user_id}` - 사용자 수정
- DELETE `/api/users/{user_id}` - 사용자 삭제

### 10. 헬스체크 - 4개
- GET `/health` - 전체 시스템 헬스 (PostgreSQL, Redis, FAISS)
- GET `/health/liveness` - Liveness Probe
- GET `/health/readiness` - Readiness Probe
- GET `/stats` - 시스템 통계

### 11. 통계 (`/api/statistics`) - 3개
- GET `/api/statistics/daily` - 일별 뉴스/알림 통계
- GET `/api/statistics/confidence-distribution` - 신뢰도 분포
- GET `/api/statistics/crawler` - 크롤러 운영 통계

### 12. 공개 프리뷰 링크 (`/api/admin/preview-links`) - 4개 (관리자 전용)
- POST `/api/admin/preview-links` - 프리뷰 링크 생성
- GET `/api/admin/preview-links/{stock_code}` - 종목별 링크 조회
- DELETE `/api/admin/preview-links/{link_id}` - 링크 삭제
- GET `/api/public-preview/{link_id}` - 공개 링크로 종목 조회 (인증 불필요)

### 13. 종목 관리 (`/api/admin/stocks`) - 5개 (관리자 전용)
- GET `/api/admin/stocks` - 관리 대상 종목 목록
- POST `/api/admin/stocks` - 종목 추가
- PUT `/api/admin/stocks/{stock_code}` - 종목 수정
- DELETE `/api/admin/stocks/{stock_code}` - 종목 삭제
- PATCH `/api/admin/stocks/{stock_code}/toggle` - 활성화/비활성화

## 보안 아키텍처 (Security Architecture)

- JWT 토큰은 `AuthContext`를 통해 클라이언트 측에 저장; 백엔드는 라우트별로 역할 검증.
- HTTPS는 ngrok 터널을 통해 제공; 백엔드는 localhost에서 수신, Compose 네트워크는 비공개.
- 시크릿 (`OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `TELEGRAM_BOT_TOKEN`, DB 자격 증명)은 `.env` 파일을 통해 로컬 관리.
- DB/Redis 포트는 localhost로 제한; ngrok만 공개적으로 노출.

## 성능 고려사항 (Performance Considerations)

- React Query 캐싱은 중복 페치를 줄임; 대시보드에 stale-while-revalidate 접근 방식.
- Redis는 자주 요청되는 메트릭을 캐시; TTL은 오래된 데이터를 피하도록 조정.
- APScheduler는 무거운 작업(크롤, 임베딩)을 분산하여 로컬 시스템 부하 관리.
- PM2 메모리 제한 (백엔드 2GB, 프론트엔드 1GB)으로 안정성 보장.
- 헬스체크는 저하된 서비스 감지; Compose 재시작 정책과 PM2 자동 재시작으로 안정성 유지.

## 배포 아키텍처 (Deployment Architecture)

### 인프라 서비스 (Infrastructure Services) - Docker Compose

- `infrastructure/docker-compose.yml`이 Postgres/Redis 관리
- FAISS 벡터 검색은 로컬 파일 기반 (`data/faiss/`)
- 영구 볼륨으로 컨테이너 재시작 시 데이터 보존

### 애플리케이션 서비스 (Application Services) - PM2

**프로덕션 배포는 24/7 데몬 프로세스 관리를 위해 PM2 사용:**

- **azak-api**: FastAPI API 서버 (`uv run python -m backend.main`, 포트 8000, 2GB 메모리)
- **azak-scheduler**: FastAPI 스케줄러 서버 (`uv run python -m backend.scheduler_main`, 포트 8001, 2GB 메모리)
- **azak-frontend**: Next.js 개발 서버 (`npm run dev`, 포트 3030, 1GB 메모리)
- **azak-ngrok**: 외부 접근을 위한 공개 터널 (`ngrok http 3030 --domain=azak.ngrok.app`)

**장점 (Benefits):**
- 크래시 또는 시스템 재부팅 시 자동 재시작
- 중앙화된 로그 관리 (`logs/` 디렉토리)
- `pm2 reload`로 무중단 재로드
- `pm2 monit`를 통한 실시간 모니터링

자세한 운영 지침은 [PM2 프로세스 관리 가이드](../../PM2.md)를 참조하세요.

### PM2 vs Docker Compose 전략

| 컴포넌트 (Component) | 오케스트레이터 (Orchestrator) | 이유 (Reason) |
|-----------|--------------|--------|
| Postgres, Redis | Docker Compose | 상태 저장 서비스는 컨테이너 격리의 이점 |
| Backend (API + Scheduler), Frontend | PM2 | 빠른 반복, 쉬운 디버깅, 네이티브 프로세스 관리 |
| ngrok | PM2 | 호스트 네트워크 접근 필요 |

### 외부 접근 및 모니터링 (External Access & Monitoring)

- **ngrok 터널**: 외부 접근을 위한 HTTPS 터널 (https://azak.ngrok.app, 예약 도메인)
- **백엔드**: PM2로 관리되는 FastAPI 서비스 (localhost:8000, uv 런타임)
- **프론트엔드**: PM2로 관리되는 Next.js 개발 서버 (localhost:3030)
- **모니터링**:
  - `pm2 monit` - 실시간 프로세스 모니터링 (CPU, 메모리)
  - `pm2 logs` - 통합 로그 관리
  - `/health` 엔드포인트 - 서비스 상태 확인
  - Telegram 봇 - 중요 작업 알림

## 개발 환경 (Development Environment)

### 사전 요구사항 (Prerequisites)

- **Python 3.11** (uv 패키지 관리자 권장)
- **Node.js >= 20.0.0** (npm >= 10.0.0)
- **Docker 24.0.5**, **Compose 2.20**
- **PM2 5.x** (프로세스 관리)
- **ngrok** (외부 접근용 터널)
- OpenAI/OpenRouter API 키, Telegram 봇 토큰, Postgres 자격 증명

### 설정 명령어 (Setup Commands)

```bash
# 1. Python 가상환경 설정 (uv 사용 권장)
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && pip install -r requirements-dev.txt

# 또는 uv 사용:
# uv sync

# 2. Frontend 의존성 설치
cd frontend && npm install && cd ..

# 3. 인프라 서비스 시작 (Docker Compose)
cd infrastructure && docker-compose up -d && cd ..

# 4. 애플리케이션 서비스 시작 (PM2)
pm2 start ecosystem.config.js

# 5. 서비스 확인
pm2 status
pm2 logs
```

자세한 PM2 운영 가이드는 [PM2.md](../../PM2.md)를 참조하세요.

## 아키텍처 의사결정 기록 (Architecture Decision Records - ADRs)

1. **맥북 로컬 환경 (Local macOS deployment):** 빠른 개발 반복과 쉬운 디버깅을 위해 선택; 필요 시 클라우드로 확장 가능.
2. **PM2 프로세스 관리 (PM2 process management):** Docker 컨테이너보다 빠른 반복, 쉬운 로그 접근, 네이티브 프로세스 관리.
3. **uv 패키지 관리자 (uv package manager):** 빠른 Python 패키지 설치 및 의존성 관리; pip 대비 속도 향상.
4. **ngrok 예약 도메인 (ngrok reserved domain):** 외부 접근을 위한 고정 HTTPS 도메인 (azak.ngrok.app); 별도 인증서 불필요.
5. **Compose 오케스트레이터 (Compose orchestrator):** 인프라 서비스(DB, 캐시)는 Docker Compose로 격리하여 안정성 확보.
6. **FAISS 로컬 임베딩 (FAISS local embeddings):** Milvus 서버 의존성 제거, 파일 기반 단순화 (2025-11-22 마이그레이션).
7. **Telegram 알림 유지 (Telegram alerts retained):** 간단하고 효과적인 알림 채널로 검증됨.
8. **React 19 + Next.js 15 (Latest stable):** 최신 안정화 버전으로 성능 및 개발 경험 향상.

## 개발 워크플로우 (Development Workflow)

```bash
# 인프라 시작
cd infrastructure && docker-compose up -d

# 백엔드 (로컬 개발)
uv run python -m backend.main
# 또는
python -m backend.main

# 프론트엔드 (로컬 개발)
cd frontend && npm run dev

# PM2로 전체 스택 관리 (권장)
pm2 start ecosystem.config.js
pm2 save                    # 현재 프로세스 목록 저장
pm2 startup                 # 부팅 시 자동 시작 설정

# 모니터링
pm2 monit                   # 실시간 모니터링
pm2 logs                    # 통합 로그
pm2 status                  # 프로세스 상태

# 인프라 중지
cd infrastructure && docker-compose down
```

---
_Last Updated: 2025-12-01 by young_
_Initial Version: 2025-11-11_
_v1.4.0: FAISS Migration, AsyncIOScheduler, predicted_at field_
_v1.5.0: API/Scheduler 분리, FAISS IVFFlat 최적화_
_v1.6.0: 적응형 프롬프트, 멀티 LLM 동적 관리, 퍼블릭 프리뷰_
