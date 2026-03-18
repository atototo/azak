# AZAK Backend

AI 기반 주식 분석 플랫폼 **AZAK**의 백엔드 서비스입니다.  
FastAPI 기반 API 서버(`main.py`)와 백그라운드 작업 서버(`scheduler_main.py`)를 분리해 운영합니다.

## 1) 프로젝트 개요

백엔드는 다음 역할을 담당합니다.

- 주식/뉴스/예측/평가 데이터 API 제공
- 뉴스 수집 및 정규화, 임베딩, 예측, 평가 파이프라인 실행
- 스케줄링 기반 정기 작업(크롤링, 평가, 리포트 생성)
- 텔레그램 알림 전송 및 내부 운영 API 제공

## 2) 기술 스택

- **Python 3.11**
- **FastAPI** + Uvicorn
- **SQLAlchemy 2.x** (PostgreSQL 연동)
- **Vector Search**
  - 현재 주 사용: **FAISS**
  - 레거시/호환 코드: **Milvus 클라이언트(`backend/db/milvus_client.py`)**
- **APScheduler** (정기 작업)
- 기타: Pydantic Settings, Transformers/Torch, Telegram Bot API

## 3) 디렉토리 구조 및 모듈 설명

```text
backend/
├── main.py                 # API 서버 진입점
├── scheduler_main.py       # 스케줄러/백그라운드 서버 진입점
├── api/                    # REST API 엔드포인트
├── services/               # 비즈니스 로직 서비스 계층
├── crawlers/               # 데이터 수집기 (KIS, 네이버, 한경, 매경, DART, Reddit)
├── db/                     # DB 세션, 모델, 리포지토리, 마이그레이션
│   ├── models/             # SQLAlchemy 모델
│   ├── repositories/       # 데이터 접근 계층
│   └── milvus_client.py    # Milvus 연결 유틸 (레거시/호환)
├── llm/                    # LLM/임베딩/벡터검색 통합
├── auth/                   # 인증/인가 (세션, 보안 의존성)
├── notifications/          # 알림 로직 (자동 알림, 텔레그램 연계)
├── telegram/               # 텔레그램 템플릿 및 관련 모듈
├── scheduler/              # APScheduler 구성 (크롤러/평가 스케줄)
├── validators/             # 외부 API/KIS 입력 검증
├── utils/                  # 공통 유틸리티
└── scripts/                # 유지보수 스크립트
```

요청된 핵심 파일/폴더 매핑:

- `main.py`: API 서버
- `scheduler_main.py`: 스케줄러 서버
- `api/`: 공개 REST 엔드포인트
- `services/`: 도메인 서비스
- `crawlers/`: 외부 데이터 수집
- `db/`: 데이터 모델/저장소
- `llm/`: LLM 통합
- `auth/`: 인증
- `notifications/`, `telegram/`: 알림
- `validators/`, `utils/`: 검증/유틸

## 4) 실행 방법

### 4-1. 사전 준비

프로젝트 루트(`repo/`) 기준:

```bash
cp .env.example .env
```

필수 값(최소):

- `POSTGRES_PASSWORD`
- `OPENAI_API_KEY` (또는 운영 환경에서 OpenRouter 키)
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` (알림 사용 시)

의존성 설치:

```bash
pip install -r requirements.txt
```

### 4-2. API 서버 실행 (포트 8000)

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

확인:

- Swagger: `http://localhost:8000/docs`
- Health: `http://localhost:8000/health`

### 4-3. 스케줄러 서버 실행 (포트 8001)

```bash
uvicorn backend.scheduler_main:app --host 0.0.0.0 --port 8001 --reload
```

스케줄러 서버는 모델 로드, 크롤링/평가 스케줄, 내부 작업 API를 담당합니다.

## 5) API 엔드포인트 목록

주요 공개 API:

- 인증 (`/api/auth`)
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `GET /api/auth/me`
  - `GET /api/auth/check`
- 사용자 (`/api/users`)
  - `GET /api/users`
  - `POST /api/users`
  - `PATCH /api/users/{user_id}`
  - `DELETE /api/users/{user_id}`
- 헬스/상태
  - `GET /health`
  - `GET /health/liveness`
  - `GET /health/readiness`
  - `GET /stats`
- 예측 (`/api`)
  - `POST /api/predict`
  - `GET /api/predict/{news_id}`
  - `GET /api/predict/cache/stats`
  - `DELETE /api/predict/cache`
- 대시보드 (`/api`)
  - `GET /api/dashboard/summary`
  - `GET /api/predictions/recent`
  - `GET /api/system/status`
  - `POST /api/reports/force-update/{stock_code}`
- 뉴스 (`/api/news`)
  - `GET /api/news`
  - `GET /api/news/{news_id}`
- 종목 (`/api/stocks`)
  - `GET /api/stocks/summary`
  - `GET /api/stocks/{stock_code}`
  - `GET /api/stocks/{stock_code}/prices`
  - `GET /api/stocks/{stock_code}/predictions`
  - `GET /api/stocks/{stock_code}/analysis-reports`
- 종목 관리 (`/api/admin/stocks`)
  - `POST /api/admin/stocks`
  - `GET /api/admin/stocks`
  - `GET /api/admin/stocks/{stock_code}`
  - `PUT /api/admin/stocks/{stock_code}`
  - `DELETE /api/admin/stocks/{stock_code}`
- 모델 (`/api/models`)
  - `GET /api/models`
  - `GET /api/models/{model_id}`
  - `POST /api/models`
  - `PUT /api/models/{model_id}`
  - `PATCH /api/models/{model_id}/toggle`
  - `DELETE /api/models/{model_id}`
- 평가 (`/api/evaluations`)
  - `GET /api/evaluations/all`
  - `GET /api/evaluations/queue`
  - `GET /api/evaluations/daily`
  - `POST /api/evaluations/{evaluation_id}/rate`
- A/B 테스트 (`/api/ab-test`)
  - `POST /api/ab-test/predict`
  - `GET /api/ab-test/status`
  - `GET /api/ab-test/config`
  - `POST /api/ab-test/config`
- 프리뷰 링크
  - `POST /api/preview-links`
  - `GET /api/preview-links/{token}`

내부 API(스케줄러 서버, 주로 `http://localhost:8001/internal/*`):

- `POST /internal/generate-report`
- `POST /internal/run-embedding`
- `POST /internal/run-evaluation`
- `POST /internal/generate-predictions`

## 6) 환경 변수 설정

환경 변수는 `backend/config.py`의 `Settings`로 로드됩니다(`.env` 기반).

주요 항목:

- 앱/로그
  - `APP_NAME`, `DEBUG`, `LOG_LEVEL`, `LOG_FILE`
- PostgreSQL
  - `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- LLM/OpenAI/OpenRouter
  - `OPENAI_API_KEY`, `OPENAI_MODEL`
  - `OPENROUTER_API_KEY`, `LLM_PROVIDER`, `OPENROUTER_MODEL`
- 인증
  - `SECRET_KEY`, `ADMIN_DEFAULT_PASSWORD`, `SESSION_COOKIE_NAME`, `SESSION_MAX_AGE`
- Telegram
  - `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- KIS
  - `KIS_APP_KEY`, `KIS_APP_SECRET`, `KIS_ACCOUNT_NUMBER`, `KIS_BASE_URL`, `KIS_MOCK_MODE`
- Reddit/DART/Preview
  - `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `DART_API_KEY`, `PREVIEW_TOKEN`

운영 시에는 `.env`를 Git에 커밋하지 않고, 환경별 시크릿 매니저 사용을 권장합니다.
