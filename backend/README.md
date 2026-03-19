# Azak Backend

Azak 백엔드는 FastAPI 기반의 API 서버(`backend/main.py`)와 백그라운드 작업 서버(`backend/scheduler_main.py`)로 구성됩니다.

- API 서버: 사용자/관리자 요청 처리, 조회 중심 엔드포인트 제공
- Scheduler 서버: 크롤링/임베딩/평가/리포트 생성 같은 무거운 비동기 작업 처리

## 기술 스택

- Python 3.11+
- FastAPI
- APScheduler (AsyncIOScheduler)
- PostgreSQL (SQLAlchemy)
- LLM: OpenAI, OpenRouter(DeepSeek)
- 데이터 수집: KIS, 네이버, 한경, 매경, DART, Reddit

## 디렉토리 구조

```text
backend/
├── api/              # FastAPI 라우터 (인증, 대시보드, 예측, 평가, 종목 관리 등)
├── auth/             # 인증/권한 의존성
├── crawlers/         # 뉴스/주가/공시 크롤러 및 수집 로직
├── db/               # DB 세션, 모델, 리포지토리, 마이그레이션
├── llm/              # 예측/임베딩/프롬프트 및 LLM 통합
├── notifications/    # 자동 알림 처리
├── scheduler/        # 크롤러/평가 스케줄러
├── services/         # 도메인 서비스 계층
├── telegram/         # 텔레그램 메시지/템플릿
├── utils/            # 공통 유틸리티
├── validators/       # 데이터 검증 로직
├── main.py           # API 서버 진입점 (포트 8000)
├── scheduler_main.py # Scheduler 서버 진입점 (포트 8001)
└── config.py         # 환경 변수 기반 설정
```

## 환경 설정

프로젝트 루트에서 `.env`를 구성한 뒤 실행합니다.

```bash
cp .env.example .env
```

### 필수 환경 변수 (핵심)

`backend/config.py` 기준으로 실제 실행에 중요한 값들입니다.

- `POSTGRES_PASSWORD`
- `OPENAI_API_KEY`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `SECRET_KEY`

### 주요 선택/확장 변수

- `OPENROUTER_API_KEY`, `LLM_PROVIDER`, `OPENROUTER_MODEL`
- `KIS_APP_KEY`, `KIS_APP_SECRET`, `KIS_ACCOUNT_NUMBER`
- `DART_API_KEY`
- `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`
- `PREVIEW_TOKEN`
- `CORS_ORIGINS`, `LOG_LEVEL`

## 실행 방법

### 1) 인프라 실행 (프로젝트 루트)

```bash
cd infrastructure
docker-compose up -d
```

### 2) API 서버 실행

프로젝트 루트에서 실행:

```bash
uv run uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

확인:

- `http://localhost:8000/docs`
- `http://localhost:8000/health`

### 3) Scheduler 서버 실행

프로젝트 루트에서 실행:

```bash
uv run uvicorn backend.scheduler_main:app --host 0.0.0.0 --port 8001 --reload
```

## API 엔드포인트 요약

상세 스키마는 Swagger(`http://localhost:8000/docs`)를 기준으로 확인하세요.

### 공통/헬스

- `GET /`
- `GET /health`
- `GET /health/liveness`
- `GET /health/readiness`
- `GET /stats`

### 인증/사용자

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/auth/check`
- `GET /api/users`
- `POST /api/users`
- `PATCH /api/users/{user_id}`
- `DELETE /api/users/{user_id}`

### 뉴스/예측/리포트

- `GET /api/news`
- `GET /api/news/{news_id}`
- `POST /api/predict`
- `GET /api/predict/{news_id}`
- `GET /api/predict/cache/stats`
- `DELETE /api/predict/cache`
- `GET /api/evaluations/*` (큐/일간/대시보드/최근/종목별/모델별)
- `POST /api/evaluations/{evaluation_id}/rate`

### 대시보드/운영

- `GET /api/dashboard/summary`
- `GET /api/predictions/recent`
- `GET /api/system/status`
- `GET /api/dashboard/data-check`
- `GET /api/dashboard/market-momentum`
- `POST /api/reports/force-update`
- `POST /api/reports/force-update/{stock_code}`

### 종목/모델/관리자

- `GET /api/stocks/summary`
- `GET /api/stocks/{stock_code}`
- `GET /api/stocks/{stock_code}/prices`
- `GET /api/stocks/{stock_code}/predictions`
- `GET /api/stocks/{stock_code}/analysis-reports`
- `GET/POST/PUT/DELETE /api/admin/stocks...`
- `GET/POST/PUT/PATCH/DELETE /api/models...`
- `GET/POST /api/ab-test/*`
- `POST /api/admin/preview-links`
- `GET /api/public-preview/{link_id}`

## 크롤러/스케줄러 동작

`backend/scheduler_main.py` 시작 시 아래가 초기화됩니다.

1. 모델 사전 로드: 임베더/예측기 로드
2. 크롤러 스케줄러 시작 (`get_crawler_scheduler`)
3. 평가 스케줄러 시작 (`EvaluationScheduler`)

### 주요 수집 소스

- 뉴스: 네이버, 한국경제, 매일경제, Reddit
- 종목 검색 뉴스: 네이버 검색 기반
- 공시: DART
- 시세/수급/지표: KIS Open API

### 주요 주기 (코드 기준)

- 뉴스/시장 데이터 수집: 기본 10분 간격
- 주가 수집: 기본 1분 간격(장 시간 조건 적용)
- 모델 평가 배치: 화~토 06:00 (`Asia/Seoul`)

## 내부 관리 API (Scheduler 서버, 포트 8001)

API 서버가 백그라운드 작업을 트리거할 때 사용합니다.

- `GET /health`
- `POST /internal/generate-report`
- `POST /internal/run-embedding`
- `POST /internal/run-evaluation`
- `POST /internal/generate-predictions`

## 테스트

프로젝트 루트에서 실행:

```bash
pytest
pytest --cov=backend --cov-report=html
```

## 개발 참고

- 포맷팅: `black backend tests`
- import 정리: `isort backend tests`
- 정적 점검: `flake8`, `mypy`
- 프로세스 운영: 루트의 `PM2.md` 참고
