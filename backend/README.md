# Azak Backend

Azak Backend는 FastAPI 기반의 주식/암호화폐 분석 API 서버입니다.

- API 서버(`backend/main.py`): 대시보드/조회/관리 API 제공
- 스케줄러 서버(`backend/scheduler_main.py`): 크롤링/임베딩/평가/리포트 생성 같은 백그라운드 작업 전담

## 1. 프로젝트 개요

백엔드는 다음 역할을 담당합니다.

- 시장/뉴스/종목 데이터 수집 및 저장
- LLM 기반 예측/리포트 생성
- 대시보드 및 관리 API 제공
- 정기 스케줄 작업(크롤링, 임베딩, 모델 평가, 알림)

핵심 스택:

- Python 3.11+
- FastAPI + Uvicorn
- PostgreSQL + Redis + FAISS
- APScheduler
- OpenAI/OpenRouter + 로컬 임베딩 모델

## 2. 디렉토리 구조 및 주요 모듈

```text
backend/
├── api/            # FastAPI 라우터 (예측/대시보드/관리/인증 등)
├── auth/           # 인증/인가, 세션 쿠키, 권한 의존성
├── crawlers/       # 뉴스/공시/시세/재무 데이터 수집기
├── db/             # SQLAlchemy 모델/세션/마이그레이션
├── llm/            # 임베딩, 벡터검색, 예측/리포트 생성
├── notifications/  # 알림 전송 로직 (텔레그램 등)
├── scheduler/      # 스케줄러 구성 및 잡 등록
├── services/       # 도메인 서비스 계층 (분석/평가/집계)
├── telegram/       # 텔레그램 메시지 템플릿/유틸
├── validators/     # 외부 API/입력 검증
├── utils/          # 공통 유틸리티
├── main.py         # API 서버 진입점
├── scheduler_main.py # 스케줄러 서버 진입점
└── config.py       # 환경변수 기반 설정
```

모듈별 요약:

- `api`: `/health`, `/api/predict`, `/api/stocks`, `/api/dashboard` 등 엔드포인트 제공
- `auth`: 로그인/로그아웃/현재 사용자 조회, 관리자 권한 체크
- `crawlers`: KIS/네이버/한경/매경/DART/Reddit 등 다중 소스 수집
- `db`: 데이터 모델(뉴스/종목/예측/평가 등), 세션, 마이그레이션 스크립트
- `llm`: 유사 뉴스 검색(FAISS), 예측기, 임베더, 투자 리포트 생성
- `notifications`/`telegram`: 텔레그램 알림 전송 및 템플릿 처리
- `scheduler`: 주기 작업 등록/실행 상태 관리
- `services`: 주가/평가/모델점수/종목분석 서비스
- `validators`: KIS 입력값/요청값 검증

## 3. 설치 및 실행

### 3.1 사전 요구사항

- Python 3.11+
- PostgreSQL, Redis 실행 환경
- (선택) Docker/Docker Compose

### 3.2 의존성 설치

프로젝트 루트 기준:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 3.3 환경변수 설정

`.env.example`을 참고해 루트에 `.env` 파일을 생성합니다.

필수/주요 값:

- DB: `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- Redis: `REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`
- LLM: `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENROUTER_API_KEY`, `LLM_PROVIDER`
- Telegram: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`
- Auth: `SECRET_KEY`, `ADMIN_DEFAULT_PASSWORD`, `SESSION_COOKIE_NAME`
- Market API: `KIS_APP_KEY`, `KIS_APP_SECRET`, `KIS_MOCK_MODE`

### 3.4 인프라 실행 (로컬)

```bash
cd infrastructure
docker-compose up -d
```

### 3.5 서버 실행

API 서버:

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

스케줄러 서버:

```bash
uvicorn backend.scheduler_main:app --host 0.0.0.0 --port 8001 --reload
```

## 4. API 엔드포인트 요약

주요 라우트 그룹:

- 헬스/통계: `GET /health`, `GET /health/liveness`, `GET /health/readiness`, `GET /stats`
- 인증: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/auth/check`
- 예측: `POST /api/predict`, `GET /api/predict/{news_id}`
- 대시보드: `GET /api/dashboard/summary`, `GET /api/system/status`, `GET /api/predictions/recent`
- 종목: `GET /api/stocks/summary`, `GET /api/stocks/{stock_code}`, `GET /api/stocks/{stock_code}/prices`
- 모델/평가: `/api/models/*`, `/api/evaluations/*`
- 관리자: `/api/admin/stocks/*`, `/api/users/*`, `/api/admin/preview-links/*`

전체 인터랙티브 문서:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## 5. 스케줄러 서버 분리 구조

Azak은 API 서버와 스케줄러 서버를 분리해 운영합니다.

- API 서버(`main.py`)
- 역할: 사용자/프론트 요청 처리 중심
- 특성: 상대적으로 가벼운 프로세스 유지

- 스케줄러 서버(`scheduler_main.py`)
- 역할: 무거운 백그라운드 작업 전담
- 시작 시 처리:
  - 임베딩/예측 모델 선로드
  - 크롤러 스케줄러 시작(뉴스/주가)
  - 평가 스케줄러 시작
- 내부 관리 API 제공:
  - `POST /internal/generate-report`
  - `POST /internal/run-embedding`

분리 효과:

- API 응답성과 배치 안정성 분리
- 모델 로딩/스케줄 작업이 사용자 요청 지연에 미치는 영향 최소화
- 장애 범위 축소 및 운영 유연성 향상

## 6. 테스트

프로젝트 루트에서 실행:

```bash
pytest
```

커버리지 리포트:

```bash
pytest --cov=backend --cov-report=html
```
