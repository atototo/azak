# 통합 아키텍처

## 개요

Azak 프로젝트는 Frontend (Next.js), Backend (FastAPI), Infrastructure (Docker Compose) 세 가지 주요 파트로 구성되며, 각 파트는 REST API, 데이터베이스 연결, 메시지 큐 등 다양한 방식으로 통합됩니다.

## 전체 통합 아키텍처 다이어그램

```mermaid
graph TB
    subgraph "클라이언트"
        Browser[웹 브라우저]
    end

    subgraph "Frontend (Next.js 15 - Port 3030)"
        NextApp[Next.js App Router]
        AuthContext[AuthContext<br/>인증 상태]
        ReactQuery[React Query<br/>데이터 캐싱]
    end

    subgraph "Backend API (FastAPI - Port 8000)"
        APIRouter[API Router<br/>13개 라우터]
        AuthModule[Auth Module<br/>JWT 검증]
        Services[Services<br/>비즈니스 로직]
        LLM[LLM Module<br/>AI 예측]
        Notifications[Notifications<br/>텔레그램 알림]
    end

    subgraph "Backend Scheduler (FastAPI - Port 8001)"
        Scheduler[AsyncIOScheduler<br/>백그라운드 작업]
        Crawlers[Crawlers<br/>데이터 수집]
        InternalAPI[Internal API<br/>리포트/임베딩/예측]
    end

    subgraph "Data Layer"
        Postgres[(PostgreSQL<br/>주 데이터베이스)]
        Redis[(Redis<br/>캐시/큐)]
        FAISS[(FAISS<br/>벡터 검색<br/>로컬 파일)]
    end

    subgraph "External APIs"
        OpenAI[OpenAI API<br/>GPT-4o]
        KIS[KIS API<br/>한국투자증권]
        NewsAPI[뉴스 사이트<br/>네이버/한경/매경]
        Telegram[Telegram Bot API]
    end

    Browser -->|HTTP/REST| NextApp
    NextApp -->|JWT 인증| APIRouter
    AuthContext -.->|상태 관리| NextApp
    ReactQuery -.->|캐싱| NextApp

    APIRouter --> AuthModule
    APIRouter --> Services
    Services --> Postgres
    Services --> Redis
    Services --> FAISS
    Services --> LLM

    Scheduler --> Crawlers
    Scheduler --> InternalAPI
    InternalAPI --> Services
    Crawlers --> NewsAPI
    Crawlers --> KIS
    Crawlers --> Postgres

    LLM --> OpenAI
    Services --> Notifications
    Notifications --> Telegram

    style NextApp fill:#4A90E2
    style APIRouter fill:#50C878
    style Postgres fill:#336791
    style Redis fill:#DC382D
    style FAISS fill:#00ADD8
```

## 서비스 간 통합 매트릭스

| From | To | 프로토콜 | 인증 방식 | 주요 데이터 |
|------|-----|----------|-----------|-------------|
| Frontend | Backend API | REST/HTTP | JWT (Authorization 헤더) | 종목, 예측, 뉴스, 사용자 |
| Backend API | Scheduler | REST/HTTP (Internal) | 없음 (내부 통신) | 리포트 생성, 임베딩, 예측 |
| Backend | PostgreSQL | TCP (SQLAlchemy ORM) | 사용자명/비밀번호 | 모든 관계형 데이터 |
| Backend | Redis | TCP (redis-py) | 비밀번호 (선택) | 캐시, 작업 큐 |
| Backend | FAISS | 로컬 파일 I/O | 없음 | 뉴스 임베딩 벡터 (IndexIVFFlat) |
| Backend | OpenAI/OpenRouter | HTTPS | API Key | 예측 요청/응답 |
| Backend | KoSimCSE | 로컬 모델 | 없음 | 뉴스 임베딩 생성 |
| Backend | KIS API | HTTPS | APP Key/Secret | 주가, 재무 데이터 |
| Backend | Telegram | HTTPS | Bot Token | 알림 메시지 |
| Crawlers | 뉴스 사이트 | HTTPS | 없음 | HTML (파싱) |

## Frontend ↔ Backend 통합

### API 엔드포인트 통합

Frontend에서 Backend로 요청하는 주요 API:

| 엔드포인트 | 메서드 | 설명 | Frontend 페이지 |
|------------|--------|------|------------------|
| `/api/auth/login` | POST | 로그인 | `/login` |
| `/api/auth/logout` | POST | 로그아웃 | 전체 |
| `/api/auth/check` | GET | 세션 확인 | 전체 (AuthContext) |
| `/api/dashboard/stats` | GET | 대시보드 통계 | `/` |
| `/api/stocks` | GET | 종목 목록 | `/stocks` |
| `/api/stocks/{code}` | GET | 종목 상세 | `/stocks/[code]` |
| `/api/predict` | POST | 예측 생성 | `/stocks/[code]` |
| `/api/predictions` | GET | 예측 목록 | `/predictions` |
| `/api/news` | GET | 뉴스 목록 | `/` |
| `/api/models` | GET | 모델 목록 | `/models` |
| `/api/ab-test/config` | GET/POST | A/B 테스트 설정 | `/ab-config` |
| `/api/evaluations` | GET | 모델 평가 | `/admin/evaluations` |
| `/api/users` | GET/POST/PUT | 사용자 관리 | `/admin/users` |
| `/api/statistics/*` | GET | 통계 조회 | `/admin/dashboard` |
| `/api/public-preview/{id}` | GET | 공개 프리뷰 | `/public/[linkId]` |
| `/api/admin/preview-links` | POST/GET/DELETE | 홍보 링크 관리 | `/admin/stocks` |

### 인증 흐름

```mermaid
sequenceDiagram
    participant Browser as 브라우저
    participant Next as Next.js Frontend
    participant Auth as AuthContext
    participant API as Backend API
    participant JWT as JWT 검증

    Browser->>Next: 로그인 페이지 접속
    Next->>Browser: 로그인 폼 표시

    Browser->>Next: 이메일/비밀번호 입력
    Next->>API: POST /api/auth/login
    API->>API: 비밀번호 검증
    API->>API: JWT 토큰 생성
    API->>API: 세션 쿠키 설정 (azak_session)
    API-->>Next: 200 OK + 사용자 정보

    Next->>Auth: setUser(userData)
    Auth->>Next: 상태 업데이트

    Note over Browser,API: 이후 모든 요청

    Browser->>Next: 데이터 요청
    Next->>API: GET /api/stocks<br/>Authorization: Bearer {token}
    API->>JWT: 토큰 검증
    JWT-->>API: 사용자 정보
    API-->>Next: 200 OK + 데이터
    Next->>Browser: 데이터 렌더링
```

### React Query 통합

Frontend는 React Query를 사용하여 서버 상태를 관리합니다:

```typescript
// 예시: 종목 목록 조회
const { data, isLoading, error } = useQuery({
  queryKey: ['stocks'],
  queryFn: async () => {
    const res = await fetch('/api/stocks', {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return res.json();
  },
  staleTime: 1000 * 60 * 5, // 5분
});
```

### API 프록시 설정

`next.config.ts`:
```typescript
async rewrites() {
  return [
    {
      source: '/api/:path*',
      destination: 'http://127.0.0.1:8000/:path*',
    },
  ];
}
```

Frontend의 `/api/*` 요청은 자동으로 Backend `http://127.0.0.1:8000/*`로 프록시됩니다.

## Backend ↔ 데이터 레이어 통합

### PostgreSQL 통합

**연결 방식**: SQLAlchemy 2.0 ORM

**연결 풀 설정** (`backend/db/session.py`):
```python
engine = create_engine(
    settings.DATABASE_URL,
    pool_size=30,
    max_overflow=50,
    pool_recycle=3600,
    pool_pre_ping=True,
)
```

**주요 모델**:
- `backend/db/models/user.py`: 사용자
- `backend/db/models/stock.py`: 종목
- `backend/db/models/news.py`: 뉴스
- `backend/db/models/prediction.py`: 예측
- `backend/db/models/model.py`: AI 모델

**트랜잭션 관리**:
```python
from backend.db.session import get_db

def create_prediction(db: Session, data: dict):
    prediction = Prediction(**data)
    db.add(prediction)
    db.commit()
    db.refresh(prediction)
    return prediction
```

### Redis 통합

**연결 방식**: `redis-py` 라이브러리

**사용 목적**:
1. **캐싱**: 예측 결과, 메트릭
2. **작업 큐**: APScheduler 락
3. **세션 저장**: (선택사항)

**예시** (`backend/llm/prediction_cache.py`):
```python
import redis

redis_client = redis.Redis(
    host=settings.REDIS_HOST,
    port=settings.REDIS_PORT,
    decode_responses=True,
)

# 캐시 저장
redis_client.setex(
    f"prediction:{stock_code}",
    900,  # 15분 TTL
    json.dumps(prediction_data),
)

# 캐시 조회
cached = redis_client.get(f"prediction:{stock_code}")
```

### FAISS 통합 (벡터 검색)

**연결 방식**: 로컬 파일 기반 (`data/faiss/`)

**사용 목적**: 뉴스 기사 임베딩 저장 및 유사도 검색

**인덱스 구조** (`backend/llm/vector_search.py`):
- **인덱스 타입**: IndexIVFFlat + Inner Product
- **검색 복잡도**: O(√N) (100개 클러스터, nprobe=10)
- **벡터 수**: 10,140개 (768차원)
- **마이그레이션**: Milvus → FAISS (2025-11-22), IndexFlatL2 → IndexIVFFlat+IP (2025-11-30)

**임베딩 생성** (`backend/llm/embedder.py`):
```python
# KoSimCSE 로컬 모델 (한국어 특화, $0 비용)
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("BM-K/KoSimCSE-roberta")
embedding = model.encode(news_text)  # 768차원 벡터
```

**유사도 검색**:
```python
import faiss

# 인덱스 로드
index = faiss.read_index("data/faiss/news_index.faiss")

# 검색 (Inner Product, nprobe=10)
index.nprobe = 10
distances, indices = index.search(query_embedding, k=10)
```

## 외부 API 통합

### OpenAI / OpenRouter API

**사용 목적**:
1. **GPT-4o** (OpenAI): 주식 예측 생성
2. **DeepSeek** (OpenRouter): A/B 테스트 모델
3. ~~text-embedding-3-small~~: → **KoSimCSE 로컬 모델로 대체** (2025-11-22)

**통합** (`backend/llm/multi_model_predictor.py`):
```python
import openai

openai.api_key = settings.OPENAI_API_KEY

response = openai.ChatCompletion.create(
    model="gpt-4o",
    messages=[
        {"role": "system", "content": "당신은 주식 분석 전문가입니다."},
        {"role": "user", "content": prompt},
    ],
    temperature=0.7,
)
```

### KIS API (한국투자증권)

**사용 목적**: 실시간 시장 데이터 (주가, 호가, 재무, 수급)

**아키텍처** (`backend/crawlers/kis_client.py`):

```
KISClient (싱글톤)
├── RateLimiter (Sliding Window 알고리즘)
│   ├── 실전투자: 초당 20건
│   └── 모의투자: 초당 5건
├── TokenManager (OAuth 2.0 + Circuit Breaker)
│   ├── PostgreSQL 기반 토큰 저장 (kis_tokens 테이블)
│   ├── 자동 갱신 (만료 5분 전)
│   └── Circuit Breaker (Rate Limit 3회 연속 실패 → 5분 차단)
└── HTTP Client (httpx.AsyncClient, 연결 풀)
```

**Rate Limiter (Sliding Window)**:
```python
class RateLimiter:
    """싱글톤 패턴, Sliding Window 알고리즘"""
    def __init__(self, max_requests: int = 20, window_seconds: float = 1.0):
        # 시간 창 내 최대 요청 수 제한

    async def acquire(self, priority: str = "normal"):
        # priority: "high" (사용자 요청), "normal", "low" (배치 작업)
        # 제한 초과 시 자동 대기
```

**Token Manager (Circuit Breaker 패턴)**:
```python
class TokenManager:
    MAX_RATE_LIMIT_RETRIES = 3      # Rate Limit 에러 최대 재시도
    CIRCUIT_BREAKER_DURATION = 300   # Circuit Breaker 지속 시간 (5분)

    # Rate Limit 에러 (EGW00133) 발생 시:
    # 1. 에러 카운터 증가
    # 2. 3회 연속 실패 → Circuit Breaker 활성화
    # 3. 텔레그램 알림 발송
    # 4. 5분 후 자동 복구
```

**지원 API 목록**:

| 메서드 | TR_ID | 설명 | 비고 |
|--------|-------|------|------|
| `get_daily_prices()` | FHKST03010100 | 일봉 데이터 | 모의/실전 공통 |
| `get_current_price()` | FHKST01010100 | 현재가 (기본) | 모의/실전 공통 |
| `get_current_price_detailed()` | FHKST01010100 | 현재가 (PER/PBR/EPS/시가총액) | 모의/실전 공통 |
| `get_minute_prices()` | FHKST03010200 | 1분봉 (당일) | 모의/실전 공통 |
| `get_daily_minute_prices()` | FHKST03010230 | 1분봉 (과거 일자) | **실전 전용** |
| `get_orderbook()` | FHKST01010200 | 호가 (10단계) | 모의/실전 공통 |
| `get_investor_trading()` | FHKST01010900 | 투자자별 매매동향 | 모의/실전 공통 |
| `get_stock_info()` | FHKST01010300 | 종목 기본정보 | 모의/실전 공통 |
| `get_sector_index()` | FHPUP02100000 | 업종 현재지수 | **실전 전용** |
| `get_index_daily_price()` | FHPUP02120000 | 업종 일자별 지수 | **실전 전용** |
| `get_overtime_price()` | FHPST02300000 | 시간외 현재가 | **실전 전용** |
| `get_overtime_daily_prices()` | FHPST02320000 | 시간외 일자별 | 모의/실전 공통 |
| `get_top_movers()` | FHPST01700000 | 등락률 순위 | **실전 전용** |
| `get_financial_ratios()` | FHKST66430300 | 재무비율 (ROE/EPS/BPS) | 모의/실전 공통 |
| `get_product_info()` | CTPF1604R | 상품정보 (업종/위험등급) | 모의/실전 공통 |

**API 호출 예시**:
```python
from backend.crawlers.kis_client import get_kis_client

async def get_stock_data(stock_code: str):
    client = await get_kis_client()  # 싱글톤

    # 현재가 조회 (priority로 우선순위 제어)
    price = await client.get_current_price_detailed(
        stock_code,
        priority="high"  # 사용자 요청은 높은 우선순위
    )

    # 재무비율 조회
    ratios = await client.get_financial_ratios(
        stock_code,
        div_cls_code="0"  # 0: 연간, 1: 분기
    )
```

**데이터 저장** (`backend/services/kis_data_service.py`):
```python
# 상품정보 저장 (UPSERT)
save_product_info(db, stock_code, api_data)

# 재무비율 저장 (중복 방지)
save_financial_ratios(db, stock_code, api_data)
```

**에러 처리 전략**:
1. **Exponential Backoff**: 실패 시 2^n초 대기 후 재시도 (최대 3회)
2. **Rate Limit 429**: 자동 대기 후 재시도
3. **Circuit Breaker**: Rate Limit 3회 연속 → 5분 차단 + 텔레그램 알림
4. **Token 갱신**: 만료 5분 전 자동 갱신, 실패 시 재발급

### 뉴스 크롤링

**사용 사이트**:
- 네이버 뉴스
- 한국경제
- 매일경제
- Reddit (r/stocks 등)

**통합** (`backend/crawlers/naver_crawler.py`):
```python
from bs4 import BeautifulSoup
import requests

response = requests.get(news_url)
soup = BeautifulSoup(response.text, 'html.parser')

title = soup.select_one('.news_title').text
content = soup.select_one('.news_body').text
```

### Telegram Bot API

**사용 목적**: 예측 결과 및 뉴스 알림

**통합** (`backend/notifications/telegram.py`):
```python
import telegram

bot = telegram.Bot(token=settings.TELEGRAM_BOT_TOKEN)

bot.send_message(
    chat_id=settings.TELEGRAM_CHAT_ID,
    text=f"📊 {stock_name} 예측 완료\n방향: {direction}\n신뢰도: {confidence}%",
)
```

## 데이터 플로우

### 뉴스 수집 → 임베딩 → 저장

```mermaid
sequenceDiagram
    participant Scheduler as 스케줄러 서버<br/>(포트 8001)
    participant Crawler as 뉴스 크롤러
    participant DB as PostgreSQL
    participant Embedder as KoSimCSE<br/>(로컬 모델)
    participant FAISS as FAISS<br/>(로컬 파일)

    Note over Scheduler: 10분마다 실행

    Scheduler->>Crawler: 뉴스 크롤링 시작
    Crawler->>Crawler: 네이버/한경/매경 크롤링
    Crawler->>DB: 뉴스 저장 (news 테이블)

    Note over Scheduler: 16:05 임베딩 생성

    Scheduler->>Embedder: 신규 뉴스 임베딩
    Embedder->>DB: has_embedding=False 뉴스 조회
    DB-->>Embedder: 뉴스 리스트

    loop 각 뉴스
        Embedder->>Embedder: KoSimCSE 임베딩 생성<br/>($0 비용, 768차원)
        Embedder->>FAISS: 벡터 저장 (IVFFlat)
        Embedder->>DB: has_embedding=True 업데이트
    end
```

### 예측 생성 플로우

```mermaid
sequenceDiagram
    participant User as 사용자
    participant Frontend as Frontend
    participant API as Backend API<br/>(포트 8000)
    participant Cache as Redis
    participant DB as PostgreSQL
    participant FAISS as FAISS<br/>(IVFFlat)
    participant LLM as 멀티 LLM<br/>(GPT-4o/DeepSeek)
    participant TG as Telegram

    User->>Frontend: 예측 생성 요청
    Frontend->>API: POST /api/predict {stock_code}

    API->>Cache: 캐시 확인
    alt 캐시 있음
        Cache-->>API: 캐시된 예측
    else 캐시 없음
        API->>DB: 종목 정보 조회
        API->>DB: 최근 뉴스 조회
        API->>FAISS: 유사 뉴스 검색 (O(√N))
        API->>DB: 과거 주가 조회

        API->>LLM: A/B 모델로 분석 요청
        LLM-->>API: 두 모델 예측 결과

        API->>DB: 예측 저장
        API->>Cache: 캐시 저장 (15분)
    end

    API-->>Frontend: 예측 결과
    Frontend-->>User: 결과 표시

    opt 자동 알림
        API->>TG: 텔레그램 알림
    end
```

### 스케줄러 작업 플로우 (분리된 서버)

```mermaid
flowchart LR
    A[스케줄러 서버<br/>포트 8001] --> B{장 시간 체크}
    B -->|장 시간| D[시장 데이터<br/>5분마다]
    B -->|항상| E[뉴스 크롤링<br/>10분마다]

    D --> F[PostgreSQL 저장]
    E --> F

    F --> G{15:40 장 마감?}
    G -->|예| H[일봉 수집]
    G -->|예| I[뉴스-종목 매칭]

    H --> F
    I --> F

    F --> J{16:05?}
    J -->|예| K[KoSimCSE 임베딩]

    K --> L[FAISS 저장<br/>IVFFlat+IP]

    L --> M{16:30?}
    M -->|예| N[모델 평가]

    N --> F

    style A fill:#F39C12
    style F fill:#336791
    style L fill:#00ADD8
```

**참고**: 1분봉 수집은 API 호출량 절감을 위해 비활성화됨 (2025-11-24)

## 에러 핸들링

### Frontend 에러 처리

```typescript
// React Query 에러 핸들링
const { data, error } = useQuery({
  queryKey: ['stocks'],
  queryFn: fetchStocks,
  retry: 3,
  onError: (error) => {
    toast.error(`데이터 조회 실패: ${error.message}`);
  },
});

// API 호출 에러
try {
  const response = await fetch('/api/predict', {
    method: 'POST',
    body: JSON.stringify({ stock_code }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
} catch (error) {
  console.error('예측 생성 실패:', error);
  toast.error('예측 생성에 실패했습니다.');
}
```

### Backend 에러 처리

```python
from fastapi import HTTPException

@app.get("/api/stocks/{stock_code}")
async def get_stock(stock_code: str, db: Session = Depends(get_db)):
    try:
        stock = db.query(Stock).filter(Stock.code == stock_code).first()
        if not stock:
            raise HTTPException(status_code=404, detail="종목을 찾을 수 없습니다")
        return stock
    except Exception as e:
        logger.error(f"종목 조회 실패: {e}")
        raise HTTPException(status_code=500, detail="서버 오류가 발생했습니다")
```

### 외부 API 에러 처리

```python
import requests
from requests.adapters import HTTPAdapter
from requests.packages.urllib3.util.retry import Retry

# 재시도 전략
retry_strategy = Retry(
    total=3,
    backoff_factor=1,
    status_forcelist=[429, 500, 502, 503, 504],
)

adapter = HTTPAdapter(max_retries=retry_strategy)
session = requests.Session()
session.mount("https://", adapter)

try:
    response = session.get("https://api.example.com/data", timeout=10)
    response.raise_for_status()
except requests.exceptions.RequestException as e:
    logger.error(f"API 호출 실패: {e}")
    # 대체 로직 또는 에러 반환
```

## 모니터링 및 로깅

### 로깅 설정

**Backend** (`backend/main.py`):
```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('data/logs/app.log'),
        logging.StreamHandler(),
    ],
)

logger = logging.getLogger(__name__)
```

### 헬스체크 엔드포인트

**Backend** (`backend/api/health.py`):
```python
@router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "services": {
            "postgres": check_postgres(),
            "redis": check_redis(),
            "faiss": check_faiss_index(),  # 로컬 파일 존재 확인
        },
    }
```

### 모니터링 포인트

| 항목 | 엔드포인트/명령어 | 설명 |
|------|-------------------|------|
| Backend API | `GET /health` (포트 8000) | API 서비스 상태 |
| Scheduler | `GET /health` (포트 8001) | 스케줄러 상태 |
| PostgreSQL | `docker exec azak-postgres pg_isready` | DB 연결 |
| Redis | `docker exec azak-redis redis-cli ping` | Redis 연결 |
| FAISS | 파일 존재 확인 (`data/faiss/`) | 벡터 인덱스 상태 |
| Docker | `docker stats` | 컨테이너 리소스 |

## 보안 고려사항

### API 인증

- **JWT 토큰**: Authorization 헤더
- **세션 쿠키**: HttpOnly, Secure 설정
- **CORS**: 허용된 도메인만 접근

### 민감 데이터 보호

- **환경 변수**: `.env` 파일 (gitignore)
- **API 키**: 서버 사이드에만 저장
- **비밀번호**: bcrypt 해싱

### Rate Limiting

```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@app.get("/api/predict")
@limiter.limit("10/minute")
async def predict(request: Request):
    # ...
```

## 관련 문서

- [Backend 아키텍처](./backend/index.md) - FastAPI 서비스 상세
- [Frontend 아키텍처](./frontend/index.md) - Next.js 대시보드 상세
- [Infrastructure 아키텍처](./infrastructure.md) - Docker Compose 스택
- [Backend API 계약](../api/contracts-backend.md) - API 명세
- [Frontend API 통합](../api/contracts-frontend.md) - API 사용법

---

**📝 문서 버전:** 3.1.0
**마지막 업데이트:** 2025-12-01
**변경사항**:
- v3.1.0: KIS API 통합 문서 대폭 강화 (RateLimiter, TokenManager, Circuit Breaker, 15개 API 메서드)
- v3.0.0: Milvus → FAISS (IndexIVFFlat+IP) 마이그레이션 반영
- API/스케줄러 서버 분리 (포트 8000/8001)
- KoSimCSE 로컬 임베딩 모델 반영
- OpenRouter/DeepSeek A/B 테스트 모델 추가
- 통계 API, 공개 프리뷰 링크 API 추가
