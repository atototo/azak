# 주요 프로세스 흐름

## 리포트 생성 프로세스 (적응형 프롬프트)

사용자가 종목 분석 리포트를 요청할 때의 전체 흐름:

```mermaid
sequenceDiagram
    participant Client as 클라이언트
    participant API as API 라우터 (포트 8000)
    participant Auth as 인증 모듈
    participant Service as 분석 서비스
    participant Adaptive as 적응형 프롬프트<br/>build_unified_prompt
    participant Cache as Redis 캐시
    participant DB as PostgreSQL
    participant Vector as FAISS (IVFFlat)
    participant MultiLLM as 멀티 LLM<br/>(DB 기반 모델)
    participant TG as 텔레그램

    Client->>API: GET /api/stocks/{code}/analysis-reports
    API->>Auth: JWT 토큰 검증 (또는 퍼블릭 프리뷰)
    Auth-->>API: 인증 완료

    API->>Service: generate_report(stock_code)

    Service->>Cache: 캐시 확인
    alt 캐시 있음 (15분 이내)
        Cache-->>Service: 캐시된 리포트 반환
    else 캐시 없음
        Note over Service,DB: 7가지 데이터 소스 수집
        Service->>DB: 1. market_data (현재가, PER, PBR)
        Service->>DB: 2. investor_trading (수급 동향)
        Service->>DB: 3. financial_ratios (ROE, EPS)
        Service->>DB: 4. product_info (업종, 위험등급)
        Service->>DB: 5. technical_indicators (MA, RSI)
        Service->>DB: 6. news (시장 동향)
        Service->>DB: 7. predictions (AI 예측 분석)
        DB-->>Service: 가용 데이터 반환

        Service->>Adaptive: build_unified_prompt(context)
        Note over Adaptive: 데이터 유무에 따라<br/>동적 프롬프트 생성<br/>Tier 1/2/3 우선순위

        Adaptive-->>Service: 적응형 프롬프트

        Service->>Vector: 유사 뉴스 검색 (O(√N))
        Vector-->>Service: 임베딩 결과

        Service->>MultiLLM: A/B 모델로 분석 요청
        Note over MultiLLM: ABTestConfig에서<br/>model_a, model_b 조회
        MultiLLM-->>Service: 두 모델 분석 결과

        Service->>DB: 리포트 저장
        Service->>Cache: 결과 캐싱

        Service-->>API: 리포트 결과
    end

    API-->>Client: 200 OK {report}
```

## 스케줄러 작업 흐름 (분리된 서버)

**azak-scheduler (포트 8001)** - API 서버와 독립적으로 운영:

```mermaid
sequenceDiagram
    participant PM2 as PM2 Manager
    participant Scheduler as azak-scheduler<br/>(포트 8001)
    participant Crawler as 뉴스 크롤러
    participant KIS as KIS API<br/>(Semaphore 5)
    participant Embedder as KoSimCSE<br/>(로컬 임베딩)
    participant Reporter as 리포트 생성기<br/>(적응형 프롬프트)
    participant Evaluator as 평가 서비스
    participant DB as PostgreSQL
    participant Vector as FAISS<br/>(IVFFlat+IP)
    participant TG as 텔레그램

    Note over PM2,Scheduler: 독립 프로세스로 실행<br/>API 서버 재시작과 무관

    Note over Scheduler: 09:00 - 장 시작

    loop 10분마다 (CronTrigger)
        Scheduler->>Crawler: 뉴스 크롤링 실행
        Crawler->>Crawler: 네이버/한경/매경/Reddit
        Crawler->>DB: 뉴스 저장 (중복 제거)
        Scheduler->>TG: 신규 뉴스 알림
    end

    loop 5분마다 (장중)
        Scheduler->>KIS: 시장 데이터 수집
        Note over KIS: asyncio.Semaphore(5)<br/>동시 요청 제한
        KIS->>DB: 현재가/호가 저장
    end

    Note over Scheduler: 10:05, 13:05, 15:45 - 리포트 생성
    Scheduler->>Reporter: 리포트 생성 (전체 종목)
    Reporter->>DB: 7가지 데이터 소스 조회
    Reporter->>Reporter: 적응형 프롬프트 생성
    Reporter->>DB: 리포트 저장

    Note over Scheduler: 15:40 - 장 마감 후
    Scheduler->>KIS: 일봉 데이터 수집
    KIS->>DB: 일봉 저장

    Note over Scheduler: 16:05 - 임베딩
    Scheduler->>Embedder: 신규 뉴스 임베딩
    Note over Embedder: KoSimCSE 로컬 모델<br/>$0 비용
    Embedder->>Vector: 임베딩 저장 (IVFFlat)

    Note over Scheduler: 16:30 - 평가
    Scheduler->>Evaluator: 모델 평가 실행
    Evaluator->>DB: 오늘 리포트 조회
    Evaluator->>DB: 실제 주가 조회
    Evaluator->>Evaluator: 정확도 계산
    Evaluator->>DB: 평가 결과 저장

    Note over Scheduler: 18:00 - 시간외 거래 종료
    Scheduler->>KIS: 시간외 가격 수집
    KIS->>DB: 시간외 가격 저장
```

## 스케줄러 작업 목록

**실행 위치**: `backend/scheduler_main.py` (분리된 스케줄러 서버)

### 서버 분리 아키텍처 (2025-11-29)

```
PM2 프로세스 구성:
├── azak-api (포트 8000)      # API 전용 서버
├── azak-scheduler (포트 8001) # 스케줄러 전용 서버
├── azak-frontend (포트 3030)  # Next.js 프론트엔드
└── azak-ngrok                 # 외부 터널
```

**분리 이유**:
- API 응답성 보장 (스케줄러 작업과 독립)
- 스케줄러만 독립 재시작 가능
- 리소스 격리 (메모리, CPU)

### 데이터 수집 (CronTrigger - 0,10,20,30,40,50분)
- **뉴스 크롤링**: 네이버, 한국경제, 매일경제, Reddit (10분 간격)
- **종목별 뉴스 검색**: 네이버 검색 API (10분 간격)
- **DART 공시**: 5분 간격
- **자동 알림**: 10분 간격 (predicted_at 기준 필터링)

### AI 분석 (CronTrigger - 5,15,25,35,45,55분)
- **투자 리포트 생성**: 10:05, 13:05, 15:45 (적응형 프롬프트 + 멀티 LLM)
- **뉴스 임베딩**: 매일 16:05 (KoSimCSE 로컬 모델, $0 비용)

### 시장 데이터 (장 시간 기반)
- **KIS 일봉 수집**: 매일 15:40
- **KIS 1분봉 수집**: ~~1분 간격~~ → **비활성화** (19,500 API 호출 절감)
- **KIS 시장 데이터**: 5분 간격 (호가, 현재가) - `asyncio.Semaphore(5)` 동시 요청 제한
- **시간외 거래 가격**: 매일 18:00

### 평가 및 매칭 (종가 후)
- **뉴스-주가 매칭**: 매일 15:40
- **모델 평가 생성**: 매일 16:30

### 주간 배치 작업
- **투자자별 매매동향**: 매일 16:00
- **업종/지수 일자별**: 매일 18:00
- **상품정보**: 매주 일요일 01:00
- **재무비율**: 매주 일요일 02:00

**주요 변경사항 이력**:
- 2025-11-29: API/스케줄러 서버 분리 (scheduler_main.py)
- 2025-11-26: KIS API Semaphore 도입 (과부하 방지)
- 2025-11-24: BackgroundScheduler → AsyncIOScheduler
- 2025-11-24: IntervalTrigger → CronTrigger
- 2025-11-24: 1분봉 수집 비활성화

## 관련 문서

- [데이터 플로우](./data-architecture.md#데이터-플로우-다이어그램) - 데이터 처리 흐름
- [컴포넌트](./components.md) - 스케줄러 및 크롤러 구조
- [개발 가이드](./development.md) - 스케줄러 테스트 방법
