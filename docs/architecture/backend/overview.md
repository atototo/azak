# 백엔드 개요 및 시스템 아키텍처

## 개요

AI 기반 주식 인사이트를 제공하는 FastAPI 기반 API 및 스케줄러 서비스입니다. **API 서버와 스케줄러 서버가 분리**되어 독립적으로 운영됩니다. PostgreSQL로 관계형 데이터를 관리하고, FAISS로 벡터 검색을 처리하며, Redis로 캐싱, APScheduler로 비동기 작업을 스케줄링합니다.

**핵심 기술적 특징:**
- **적응형 프롬프트 시스템**: 데이터 유무에 따라 동적 LLM 프롬프트 생성
- **동적 멀티 LLM**: DB 기반 모델 관리, 코드 수정 없이 모델 추가/변경
- **스케줄러 분리**: API 서버와 스케줄러 서버 완전 분리로 안정성 확보
- **로컬 임베딩**: KoSimCSE 로컬 모델로 $0 비용 임베딩

## 기술 스택

### 핵심 프레임워크
- **Python 3.11**: 프로그래밍 언어
- **FastAPI 0.104.1**: 웹 API 프레임워크
- **Uvicorn 0.24.0**: ASGI 서버

### 데이터베이스 & 스토리지
- **PostgreSQL**: 주 데이터베이스 (SQLAlchemy 2.0.23 ORM)
- **FAISS (IndexIVFFlat+IP)**: 벡터 검색 (10,140개 벡터, O(√N) 복잡도)
- **Redis 5.0.1**: 캐싱 및 작업 큐

### 스케줄링 & 비동기
- **APScheduler 3.10.4**: AsyncIOScheduler 기반 백그라운드 작업
- **분리된 스케줄러 서버**: `backend/scheduler_main.py` (API와 독립 실행)

### AI & LLM
- **동적 멀티 LLM 시스템**: DB 기반 모델 관리 (`Model` 테이블)
  - OpenAI (GPT-4o, GPT-4-turbo 등)
  - OpenRouter (DeepSeek-V3, Claude, Gemini 등)
  - 추가 프로바이더 확장 용이
- **KoSimCSE**: 로컬 한국어 임베딩 (BM-K/KoSimCSE-roberta, 768차원)
- **A/B 테스트**: `ABTestConfig` 테이블로 동적 설정 변경

### 데이터 수집
- **BeautifulSoup4 4.12.2**: HTML 파싱
- **Requests 2.31.0**: HTTP 클라이언트
- **PRAW 7.8.1**: Reddit API 클라이언트
- **KIS OpenAPI**: 한국투자증권 실시간 시장 데이터

### 인증 & 보안
- **python-jose 3.3.0**: JWT 토큰 관리
- **passlib 1.7.4 + bcrypt 3.2.2**: 비밀번호 해싱

## 아키텍처 패턴

**서비스 지향 아키텍처 (SOA) + 스케줄러 분리**

```
┌─────────────────────────────────────────────────────────────┐
│                      PM2 Process Manager                     │
├─────────────────────────────┬───────────────────────────────┤
│      azak-api (포트 8000)    │   azak-scheduler (포트 8001)   │
│                             │                               │
│  FastAPI API Server         │  FastAPI Scheduler Server     │
│  ├── API Routers            │  ├── AsyncIOScheduler         │
│  │   └── /api/*             │  │   ├── 뉴스 크롤링          │
│  ├── 적응형 프롬프트 시스템   │  │   ├── KIS 데이터 수집      │
│  ├── 멀티 LLM 예측          │  │   ├── 임베딩 생성          │
│  └── 벡터 검색 (FAISS)      │  │   └── 평가 배치            │
│                             │  └── 독립 헬스체크 (/health)  │
└─────────────────────────────┴───────────────────────────────┘
```

**분리 이유**: API 응답성 보장 + 스케줄러 독립 재시작 가능

### 시스템 아키텍처 다이어그램

```mermaid
graph TB
    subgraph "클라이언트"
        Client[웹 클라이언트<br/>React/Next.js]
        TG[텔레그램 봇]
    end

    subgraph "PM2 프로세스"
        subgraph "azak-api (포트 8000)"
            API[API 라우터<br/>FastAPI]
            Auth[인증 모듈<br/>JWT]
            Services[비즈니스 로직<br/>Services]
            AdaptivePrompt[적응형 프롬프트<br/>build_unified_prompt]
        end

        subgraph "azak-scheduler (포트 8001)"
            Scheduler[스케줄러<br/>AsyncIOScheduler]
        end
    end

    subgraph "AI & LLM (동적 관리)"
        MultiLLM[멀티 LLM 시스템<br/>DB 기반 모델 관리]
        OpenAI[OpenAI<br/>GPT-4o 등]
        OpenRouter[OpenRouter<br/>DeepSeek-V3 등]
        Embedder[KoSimCSE<br/>로컬 임베딩 $0]
    end

    subgraph "데이터 수집"
        NewsCrawlers[뉴스 크롤러<br/>네이버/한경/매경/Reddit]
        DARTCrawler[DART 크롤러<br/>금융감독원]
        KISCrawler[KIS 크롤러<br/>한국투자증권]
    end

    subgraph "데이터 저장소"
        PG[(PostgreSQL<br/>관계형 데이터)]
        FAISS[(FAISS<br/>IVFFlat+IP<br/>10,140 벡터)]
        Redis[(Redis<br/>캐시/큐)]
    end

    Client -->|HTTP/REST| API
    TG -->|알림 수신| API

    API --> Auth
    API --> Services
    Services --> AdaptivePrompt

    AdaptivePrompt --> MultiLLM
    MultiLLM --> OpenAI
    MultiLLM --> OpenRouter
    Services --> Embedder

    Scheduler --> NewsCrawlers
    Scheduler --> DARTCrawler
    Scheduler --> KISCrawler
    Scheduler --> Services

    NewsCrawlers --> PG
    DARTCrawler --> PG
    KISCrawler --> PG

    Services --> PG
    Services --> FAISS
    Services --> Redis
    Embedder --> FAISS

    Services -->|알림 전송| TG

    style API fill:#4A90E2
    style Services fill:#50C878
    style Scheduler fill:#F39C12
    style AdaptivePrompt fill:#9B59B6
    style MultiLLM fill:#E74C3C
    style PG fill:#336791
    style FAISS fill:#00ADD8
    style Redis fill:#DC382D
```

## 관련 문서

- [데이터 아키텍처](./data-architecture.md) - 데이터베이스 스키마 및 데이터 플로우
- [API 설계](./api-design.md) - REST API 엔드포인트 설계
- [프로세스 흐름](./processes.md) - 주요 프로세스 시퀀스 다이어그램
- [컴포넌트 구조](./components.md) - 컴포넌트 및 소스 트리 분석
- [개발 가이드](./development.md) - 개발 환경 설정 및 테스트
- [배포 가이드](./deployment.md) - 프로덕션 배포 설정
- [최적화 & 보안](./optimization.md) - 성능 최적화 및 보안 고려사항
