# Backend README

Azak 백엔드는 **FastAPI API 서버**와 **스케줄러 서버**를 분리해 운영하는 구조입니다.

- API 서버(`backend/main.py`): 인증/대시보드/예측/관리 API 제공
- 스케줄러 서버(`backend/scheduler_main.py`): 크롤링, 임베딩, 평가, 리포트 생성 등 백그라운드 작업 전담

이 분리는 무거운 모델 로딩/배치 작업이 API 응답성에 영향을 주지 않도록 하기 위한 설계입니다.

## 1. 프로젝트 개요

### 핵심 역할
- 시장/공시/뉴스 데이터 수집 및 정규화
- 종목 단위 분석 리포트 생성
- 멀티 LLM 기반 예측 생성 및 평가
- 관리자 기능(종목/모델/사용자 관리, A/B 테스트)
- 텔레그램 알림 자동 발송

### 기술 스택
- Python 3.11
- FastAPI + Uvicorn
- APScheduler (AsyncIOScheduler)
- PostgreSQL (SQLAlchemy)
- FAISS (벡터 검색)
- OpenAI / OpenRouter

## 2. 디렉토리 구조

```text
backend/
├── api/              # FastAPI 라우터 (auth, prediction, dashboard, admin 등)
├── auth/             # 인증/권한 의존성, 보안 유틸
├── crawlers/         # 뉴스/KIS/DART 수집기
├── db/               # 세션, ORM 모델, 마이그레이션 스크립트
├── llm/              # 임베딩, 예측, 벡터 검색, 프롬프트
├── notifications/    # 자동 알림(텔레그램)
├── scheduler/        # 스케줄러 구성 및 잡 등록
├── services/         # 도메인 서비스 계층
├── telegram/         # 텔레그램 포맷/템플릿
├── utils/            # 공통 유틸리티
├── validators/       # 입력/설정 검증
├── main.py           # API 서버 진입점
└── scheduler_main.py # 스케줄러 서버 진입점
```

## 3. 환경 설정 (.env)

프로젝트 루트의 `.env.example`를 복사해 `.env`를 생성합니다.

```bash
cp .env.example .env
```

최소 필수값:
- `POSTGRES_PASSWORD`
- `OPENAI_API_KEY`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `SECRET_KEY`

선택값(기능 확장 시):
- `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `LLM_PROVIDER`
- `DART_API_KEY`
- `KIS_APP_KEY`, `KIS_APP_SECRET`, `KIS_ACCOUNT_NUMBER`
- `PREVIEW_TOKEN`

참고:
- 설정 클래스는 `backend/config.py`의 `Settings`에서 관리합니다.
- `.env`는 프로젝트 루트 기준으로 로드됩니다.

## 4. 실행 방법

사전 준비:
- 인프라(예: PostgreSQL/Redis) 실행
- Python 가상환경 및 의존성 설치

```bash
# 인프라
cd infrastructure
docker-compose up -d

# 프로젝트 루트로 복귀
cd ..
```

### API 서버 실행

```bash
uv run uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

확인:
- Swagger: <http://localhost:8000/docs>
- Health: <http://localhost:8000/health>

### 스케줄러 서버 실행

```bash
uv run uvicorn backend.scheduler_main:app --host 0.0.0.0 --port 8001 --reload
```

확인:
- Health: <http://localhost:8001/health>

### 단일 진입 실행(간편)

```bash
uv run azak
```

`azak` 엔트리포인트는 `backend.main:main`을 실행합니다.

## 5. API 엔드포인트 요약

### 인증/사용자
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/users`
- `POST /api/users`
- `PATCH /api/users/{user_id}`
- `DELETE /api/users/{user_id}`

### 헬스/시스템
- `GET /health`
- `GET /health/liveness`
- `GET /health/readiness`
- `GET /stats`

### 대시보드/리포트
- `GET /api/dashboard/summary`
- `GET /api/predictions/recent`
- `GET /api/system/status`
- `POST /api/reports/force-update/{stock_code}`
- `POST /api/reports/force-update`

### 예측/모델/A-B 테스트
- `POST /api/predict`
- `GET /api/predict/{news_id}`
- `GET /api/models`
- `POST /api/models`
- `PUT /api/models/{model_id}`
- `PATCH /api/models/{model_id}/toggle`
- `POST /api/ab-test/predict`
- `GET /api/ab-test/status`

### 뉴스/종목/평가
- `GET /api/news`
- `GET /api/news/{news_id}`
- `GET /api/stocks/summary`
- `GET /api/stocks/{stock_code}`
- `GET /api/stocks/{stock_code}/prices`
- `GET /api/evaluations/dashboard`
- `GET /api/evaluations/recent`

### 관리자/프리뷰
- `GET|POST /api/admin/stocks`
- `PUT|DELETE /api/admin/stocks/{stock_code}`
- `POST /api/admin/preview-links`
- `GET /api/public-preview/{link_id}`

## 6. 주요 모듈 상세

### crawlers
- 네이버/한경/매경/Reddit/DART/KIS 수집기를 통해 데이터 원천을 통합합니다.
- `news_saver`로 중복 제어 및 저장 파이프라인을 처리합니다.

### llm
- `predictor.py`: 활성 모델 로드, 멀티 모델 예측, 예측 결과 저장
- `embedder.py`: 뉴스 임베딩 생성
- `vector_search.py`: 유사 시장 정보 조회

### scheduler
- `crawler_scheduler.py`: 뉴스/주가/매칭/임베딩/알림 잡 실행
- `evaluation_scheduler.py`: 평가 배치 실행
- `scheduler_main.py`는 모델 eager loading 이후 스케줄러를 기동합니다.

### telegram / notifications
- `notifications/auto_notify.py`에서 신규 분석 결과를 감지해 알림을 트리거합니다.
- `telegram/` 템플릿/포맷 모듈을 통해 메시지 형태를 관리합니다.

### services
- API 라우터가 직접 처리하지 않는 도메인 로직(집계/평가/리포트)을 담당합니다.

## 참고 문서
- 루트 README: `../README.md`
- 실행 가이드: `../RUN_GUIDE.md`
- PM2 운영 가이드: `../PM2.md`
