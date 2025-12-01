# Azak 프로젝트 문서

**생성일:** 2025-11-20
**프로젝트명:** Azak (아작)
**설명:** AI 기반 주식 뉴스 분석 및 예측 시스템

---

## 프로젝트 개요

### 프로젝트 타입
- **Repository Type:** Multi-part (3개 파트)
- **주요 언어:** Python 3.11 + TypeScript 5
- **아키텍처:** Microservices (FastAPI + Next.js + Docker Compose)

### 파트별 구성

#### 1. Backend (FastAPI)
- **타입:** Backend API
- **기술 스택:** Python 3.11, FastAPI 0.104, SQLAlchemy 2.0
- **루트:** `backend/`
- **엔트리포인트:** `backend/main.py`

#### 2. Frontend (Next.js)
- **타입:** 웹 대시보드
- **기술 스택:** Next.js 15.1.4, React 19, TypeScript 5
- **루트:** `frontend/`
- **엔트리포인트:** `frontend/app/page.tsx`

#### 3. Infrastructure (Docker Compose)
- **타입:** 인프라 스택
- **기술 스택:** Docker Compose 3.8, PostgreSQL 13, Redis 7, FAISS (로컬 파일)
- **루트:** `infrastructure/`
- **설정 파일:** `infrastructure/docker-compose.yml`

---

## 빠른 참조

### Backend API
- **프레임워크:** FastAPI 0.104
- **데이터베이스:** PostgreSQL 13 + FAISS (벡터 검색, 로컬 파일)
- **캐시/큐:** Redis 7 + Celery 5.3
- **스케줄러:** AsyncIOScheduler (APScheduler 3.10)
- **AI 통합:**
  - 예측: OpenAI GPT-4o, OpenRouter DeepSeek-V3 (병렬 처리)
  - 임베딩: KoSimCSE (BM-K/KoSimCSE-roberta) - 한국어 특화
- **알림:** Telegram Bot (python-telegram-bot 20.7)

### Frontend Dashboard
- **프레임워크:** Next.js 15 (App Router)
- **UI 라이브러리:** React 19, Tailwind CSS 3
- **상태 관리:** React Query 5, AuthContext
- **차트:** Recharts 2.15
- **아이콘:** Lucide React

### Infrastructure
- **컨테이너:** Docker 24+ / Docker Compose 3.8
- **서비스:**
  - PostgreSQL 13-alpine
  - Redis 7-alpine
  - Backend (FastAPI 컨테이너)
  - Frontend (Next.js 컨테이너)
- **로컬 파일:**
  - FAISS 벡터 인덱스 (`data/faiss_index/`) - 7,040개 벡터
  - KoSimCSE 임베딩 모델 캐시

---

## 생성된 문서

### 📐 아키텍처
- [전체 아키텍처 개요](./architecture/overview.md)
- [Backend 아키텍처](./architecture/backend/index.md) - 8개 주제별 문서
  - [시스템 개요](./architecture/backend/overview.md)
  - [데이터 아키텍처](./architecture/backend/data-architecture.md)
  - [API 설계](./architecture/backend/api-design.md)
  - [프로세스 흐름](./architecture/backend/processes.md)
  - [컴포넌트 구조](./architecture/backend/components.md)
  - [개발 가이드](./architecture/backend/development.md)
  - [배포 가이드](./architecture/backend/deployment.md)
  - [최적화 & 보안](./architecture/backend/optimization.md)
- [Frontend 아키텍처](./architecture/frontend/index.md) - 6개 주제별 문서
  - [시스템 개요](./architecture/frontend/overview.md)
  - [라우팅 & 페이지](./architecture/frontend/routing-pages.md)
  - [컴포넌트 구조](./architecture/frontend/components.md)
  - [상태 관리](./architecture/frontend/state-management.md)
  - [개발 가이드](./architecture/frontend/development.md)
  - [배포 가이드](./architecture/frontend/deployment.md)
- [Infrastructure 아키텍처](./architecture/infrastructure.md)
- [통합 아키텍처](./architecture/integration.md)

### 🔌 API
- [Backend API 계약](./api/contracts-backend.md)
- [Frontend API 통합](./api/contracts-frontend.md)

### 💾 데이터
- [Backend 데이터 모델](./data/models-backend.md)
- [Frontend 데이터 모델](./data/models-frontend.md)

### 🧩 컴포넌트
- [컴포넌트 인벤토리](./components/inventory.md)
- [Frontend UI 컴포넌트](./components/ui-components-frontend.md)

### 👨‍💻 개발
- [개발 가이드](./development/guide.md)
- [소스 트리 분석](./development/source-tree-analysis.md)
- [기여 가이드라인](./development/contribution-guidelines.md)

### 🚀 배포
- [배포 설정](./deployment/configuration.md)
- [인프라 구성](./deployment/infrastructure.md)
- [PM2 프로세스 관리](../PM2.md) - 운영 환경 프로세스 관리 가이드

### 📋 기획 & 분석
- [PRD (제품 요구사항 문서)](./planning/prd.md)
- [BMM 아키텍처 (2025-11-11)](./planning/bmm-architecture-2025-11-11.md)
- [구현 준비도 리포트](./planning/implementation-readiness-report-2025-11-11.md)
- [종합 분석 - Backend](./analysis/comprehensive-analysis-backend.md)
- [종합 분석 - Frontend](./analysis/comprehensive-analysis-frontend.md)
- [주식 분석 리포트 업데이트 시스템](./analysis/stock-analysis-report-update-system.md)

### 🔄 업데이트 이력
- [업데이트 목록](./updates/README.md)
- **[FAISS 인덱스 최적화 (2025-11-30)](./updates/2025-11-30-faiss-index-optimization.md)** - IndexFlatL2 → IndexIVFFlat+IP, 검색 복잡도 O(N) → O(√N), 10,140개 벡터 마이그레이션
- **[스케줄러 서버 분리 아키텍처 (2025-11-29)](./updates/2025-11-29-separate-scheduler-server.md)** - API/스케줄러 분리 설계, 수평 확장 가능, 장애 격리 (계획 중)
- **[KIS API 동시 연결 과부하 해결 (2025-11-26)](./updates/2025-11-26-kis-api-connection-overload-fix.md)** - 4개 Collector에 Semaphore 추가, 동시 요청 10 → 5개 제한 (#15, #16)
- **[OpenMP Threading 충돌 해결 (2025-11-24)](./updates/2025-11-24-openmp-threading-fix.md)** - OMP_NUM_THREADS=1 설정, PyTorch/FAISS 멀티프로세싱 Segfault 방지
- **[Issue #13: predicted_at 필드 추가 (2025-11-24)](./updates/issue-13-predicted-at-field.md)** - 예측 생성 추적 분리, 병렬 처리 (80s → 30s, 2.6x 개선), 762건 데이터 마이그레이션
- **[AsyncIOScheduler Segfault 해결 (2025-11-24)](./updates/2025-11-24-async-scheduler-segfault-fix.md)** - BackgroundScheduler → AsyncIOScheduler, CronTrigger 분리, 1분봉 비활성화 (19,500 API 호출 절감)
- **[임베딩 모델 Segfault 수정 (2025-11-23)](./updates/2025-11-23-embedding-model-segfault-fix.md)** - Thread-safe Singleton, Double-checked Locking, Eager Loading 적용 (#7, #8)
- [Supabase 마이그레이션 계획 (2025-11-23)](./updates/2025-11-23-supabase-migration.md) - Docker PostgreSQL/Redis → Supabase 클라우드, 1분봉 30일 보관 정책 (#6, 계획 중)
- **[멀티 모델 예측 비동기 처리 (2025-11-22)](./updates/2025-11-22-async-prediction-backend-fix.md)** - asyncio.create_task 백그라운드 처리, 뉴스 저장 200배+ 빨라짐, 30초 타임아웃 (#3, #4)
- **[FAISS 마이그레이션 (2025-11-22)](./updates/2025-11-22-faiss-migration.md)** - Milvus → FAISS, OpenAI → KoSimCSE, 7,040개 벡터 마이그레이션, 비용 $0.00002/embedding → $0
- [공개 프리뷰 링크 시스템 (2025-11-21)](./updates/2025-11-21-public-preview-link-system.md) - 블로그/SNS 홍보용 UUID 기반 공개 링크, StockDetailView 공통 컴포넌트 추출 (1369줄 감소)
- [Reasoning Model Support (2025-11-21)](./updates/2025-11-21-reasoning-model-support.md) - OpenAI reasoning 모델(gpt-5-mini, o1, o3) 지원 추가, model_type enum
- [통합 리포트 생성 아키텍처 (2025-11-21)](./updates/2025-11-21-unified-report-architecture.md) - DB + Prediction 데이터 통합, 단일 진입점으로 일관성 보장 (436줄 제거)

### 📚 레거시 문서 (참고용)
- [레거시 문서 목록](./legacy/README.md)

---

## 시작하기

### 1. 개발 환경 설정
```bash
# Python 가상환경 생성
python3.11 -m venv .venv
source .venv/bin/activate

# Backend 의존성 설치
pip install -r requirements.txt
pip install -r requirements-dev.txt

# Frontend 의존성 설치
cd frontend
npm install
```

### 2. 인프라 스택 시작
```bash
cd infrastructure
docker-compose up -d
```

### 3. Backend 실행
```bash
# 프로젝트 루트에서
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### 4. Frontend 실행
```bash
cd frontend
npm run dev
# http://localhost:3030 접속
```

### 5. 주요 엔드포인트
- **Frontend Dashboard:** http://localhost:3030
- **Backend API:** http://localhost:8000
- **API Docs (Swagger):** http://localhost:8000/docs
- **PostgreSQL:** localhost:5432
- **Redis:** localhost:6380
- **FAISS 인덱스:** `data/faiss_index/` (로컬 파일)

---

## 프로젝트 구조

```
azak/
├── backend/                 # FastAPI 백엔드
│   ├── api/                 # API 라우터 (13개 모듈)
│   ├── auth/                # JWT 인증
│   ├── crawlers/            # 뉴스 크롤러
│   ├── db/                  # 데이터베이스 (모델, 마이그레이션)
│   ├── llm/                 # OpenAI GPT 통합
│   ├── scheduler/           # APScheduler 작업
│   ├── telegram/            # Telegram Bot
│   ├── utils/               # 유틸리티
│   └── main.py              # 애플리케이션 진입점
│
├── frontend/                # Next.js 프론트엔드
│   ├── app/                 # App Router (18개 페이지)
│   │   ├── admin/           # 관리자 대시보드
│   │   ├── components/      # 공용 컴포넌트
│   │   ├── contexts/        # React Context (Auth)
│   │   ├── login/           # 로그인
│   │   ├── models/          # 모델 관리
│   │   ├── predictions/     # 예측 조회
│   │   ├── stocks/          # 종목 상세
│   │   └── ...
│   ├── next.config.ts       # Next.js 설정
│   └── package.json
│
├── infrastructure/          # Docker Compose 스택
│   ├── docker-compose.yml   # 서비스 정의
│   ├── db-init/             # PostgreSQL 초기화
│   └── redis-init/          # Redis 초기화
│
├── docs/                    # 프로젝트 문서 (이 폴더)
├── scripts/                 # 유틸리티 스크립트
├── tests/                   # 테스트 코드
├── data/                    # 데이터 캐시
├── .env                     # 환경 변수
├── requirements.txt         # Python 의존성
└── pyproject.toml           # Python 프로젝트 설정
```

---

## 주요 기능

### Backend API (13개 라우터)
1. **health** - 헬스체크 및 모니터링
2. **auth** - JWT 로그인 및 인증
3. **users** - 사용자 관리 (관리자)
4. **stocks** - 종목 메타데이터
5. **stock_management** - 종목 관리 (관리자)
6. **prediction** - AI 예측 조회
7. **evaluations** - 모델 평가 지표
8. **statistics** - 통계 및 KPI
9. **dashboard** - 대시보드 데이터
10. **news** - 뉴스 크롤링 데이터
11. **ab_test** - A/B 테스트 설정
12. **models** - AI 모델 레지스트리

### 데이터 모델 (14개 테이블)
- `user` - 사용자 계정
- `stock` - 종목 마스터
- `market_data` - 시장 데이터 (OHLCV)
- `news` - 크롤링된 뉴스
- `prediction` - AI 예측 결과
- `model` - AI 모델 설정
- `model_evaluation` - 모델 평가
- `evaluation_history` - 평가 히스토리
- `daily_performance` - 일별 성과
- `stock_analysis` - 종목 분석
- `ab_test_config` - A/B 테스트 설정
- `match` - 뉴스-종목 매칭
- `financial` - 재무 데이터

### Frontend 라우트 (18개 페이지)
- `/` - 메인 대시보드
- `/login` - 로그인
- `/predictions` - 예측 목록
- `/stocks` - 종목 목록
- `/stocks/[code]` - 종목 상세
- `/models` - 모델 관리
- `/ab-test` - A/B 테스트
- `/ab-config` - A/B 설정
- `/admin/*` - 관리자 페이지 (evaluations, stocks, users, dashboard, performance)
- `/preview/*` - 미리보기 페이지

---

## 통합 아키텍처

### 데이터 흐름
1. **뉴스 크롤링** (AsyncIOScheduler, CronTrigger) → PostgreSQL (`news`)
2. **임베딩 생성** (KoSimCSE 로컬 모델) → FAISS 인덱스 파일
3. **예측 생성** (GPT-4o/DeepSeek-V3, 병렬 처리) → PostgreSQL (`prediction`)
4. **Telegram 알림** (python-telegram-bot, predicted_at 기준 필터링)
5. **대시보드 조회** (Next.js) → FastAPI → PostgreSQL/FAISS

### 인증 흐름
1. Frontend → `/api/auth` (로그인)
2. Backend → JWT 토큰 발급
3. Frontend → AuthContext 저장
4. 이후 요청 → Authorization 헤더

---

## 다음 단계

### 새로운 기능 개발 시
1. [PRD 문서](./planning/prd.md) 검토
2. [아키텍처 문서](./architecture/overview.md) 확인
3. 해당 파트별 아키텍처 참조:
   - Backend: [Backend 아키텍처](./architecture/backend.md)
   - Frontend: [Frontend 아키텍처](./architecture/frontend.md)
   - 전체 스택: [통합 아키텍처](./architecture/integration.md)

### 배포 시
1. [배포 설정](./deployment/configuration.md) 확인
2. [인프라 구성](./deployment/infrastructure.md) 검토
3. Docker Compose로 전체 스택 배포

---

**📝 문서 버전:** 1.6.0
**마지막 업데이트:** 2025-12-01
**주요 변경사항:**
- **퍼블릭 프리뷰 + 일일 조회 제한** (2025-12-01): 비로그인 사용자 하루 3건 무료 조회, ViewLimitContext
- **적응형 프롬프트 시스템** (문서화): `build_adaptive_analysis_prompt()` - 데이터 유무에 따른 동적 LLM 프롬프트 생성
- FAISS 인덱스 최적화 (IndexIVFFlat + Inner Product, 검색 O(N) → O(√N))
- 스케줄러 서버 분리 아키텍처 설계 (API/스케줄러 분리, 수평 확장)
- KIS API 동시 연결 과부하 해결 (Semaphore 추가)
- OpenMP Threading 충돌 해결 (OMP_NUM_THREADS=1)
- 멀티 모델 예측 비동기 처리 (asyncio.create_task, 200배+ 성능 개선)
- 임베딩 모델 Segfault 수정 (Thread-safe Singleton)

**생성 도구:** BMad document-project workflow (Deep Scan)
