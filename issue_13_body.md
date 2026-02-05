# predicted_at 필드 추가 및 뉴스 예측 안정화

## 📋 문제 상황

### 1. 현재 예측 생성 추적 문제
- `notified_at` 필드가 **알림 전송 여부**와 **예측 생성 여부**를 동시에 추적
- `auto_predict=False` 설정 시 예측이 생성되지 않아 `notified_at`이 업데이트되지 않음
- AI 시장 분석(`process_new_news_notifications`)에서 `notified_at IS NULL` 조건으로 조회 → 처리 대상 없음
- 결과: **수집된 뉴스가 있어도 예측이 생성되지 않음**

### 2. 비동기 환경에서 안정성 문제
- AsyncIOScheduler 환경에서 PyTorch/FAISS 모델 동시 로드 시 Segmentation Fault 발생
- 현재는 스케줄 시간 분리로 임시 해결 (뉴스 크롤링: 0,10,20,30,40,50분 / AI 분석: 5,15,25,35,45,55분)
- 근본적인 동시성 제어 메커니즘 필요

## 🎯 개선 목표

### 1. 예측 생성 추적 분리
- **알림 기능**과 **예측 생성**을 완전히 분리
- 모든 뉴스/DART/Reddit 게시물에 대해 예측 생성 보장
- 예측 누락 방지 및 재처리 가능

### 2. 비동기 안정성 보장
- PyTorch/FAISS 모델 로드 시 동시성 제어
- Segmentation Fault 방지
- 스케줄 충돌 없이 안정적 운영

## 🔧 해결 방안

### A. `predicted_at` 필드 추가

#### 1. 데이터베이스 마이그레이션
```sql
ALTER TABLE news_articles ADD COLUMN predicted_at TIMESTAMP DEFAULT NULL;
CREATE INDEX idx_news_predicted_at ON news_articles(predicted_at);
```

#### 2. 조회 조건 변경
```python
# 기존 (문제)
recent_news = db.query(NewsArticle).filter(
    NewsArticle.created_at >= cutoff_time,
    NewsArticle.stock_code.isnot(None),
    NewsArticle.notified_at.is_(None),  # ← 알림 여부로 조회
).limit(10).all()

# 개선 (해결)
recent_news = db.query(NewsArticle).filter(
    NewsArticle.created_at >= cutoff_time,
    NewsArticle.stock_code.isnot(None),
    NewsArticle.predicted_at.is_(None),  # ← 예측 여부로 조회
).order_by(NewsArticle.created_at.desc()).limit(10).all()
```

#### 3. 예측 완료 시 업데이트
```python
# auto_notify.py - process_new_news_notifications
for news in recent_news:
    try:
        # ... 예측 생성 로직 ...
        
        # 예측 완료 시각 기록 (알림 성공 여부와 무관)
        news.predicted_at = datetime.utcnow()
        
        # 알림 전송 성공 시에만 notified_at 업데이트
        if notifier.send_prediction(...):
            news.notified_at = datetime.utcnow()
        
        db.commit()
```

#### 4. 데이터 마이그레이션
```python
# 기존 데이터에 대해 predicted_at 설정
# notified_at이 있는 뉴스는 이미 예측 생성됨
UPDATE news_articles 
SET predicted_at = notified_at 
WHERE notified_at IS NOT NULL AND predicted_at IS NULL;
```

### B. 비동기 동시성 제어

#### 옵션 1: 전역 Lock (추천 ⭐)
```python
# backend/llm/model_lock.py (신규 파일)
import asyncio
from typing import Optional

class ModelLoadLock:
    """PyTorch/FAISS 모델 로드 시 동시 접근 방지"""
    _lock: Optional[asyncio.Lock] = None
    
    @classmethod
    def get_lock(cls) -> asyncio.Lock:
        if cls._lock is None:
            cls._lock = asyncio.Lock()
        return cls._lock

# vector_search.py
async def _load_index(self):
    """FAISS 인덱스 로드 (Lock 적용)"""
    from backend.llm.model_lock import ModelLoadLock
    
    async with ModelLoadLock.get_lock():
        if self._index is not None:
            return
        # ... FAISS 로드 로직 ...

# embedder.py
async def embed_text(self, text: str) -> List[float]:
    """텍스트 임베딩 (Lock 적용)"""
    from backend.llm.model_lock import ModelLoadLock
    
    async with ModelLoadLock.get_lock():
        # ... 임베딩 생성 로직 ...
```

#### 옵션 2: 스케줄러 설정 조정
```python
# crawler_scheduler.py
self.scheduler = AsyncIOScheduler(
    timezone="Asia/Seoul",
    job_defaults={
        'max_instances': 1,  # 각 작업당 최대 1개 인스턴스만 실행
        'coalesce': True,    # 밀린 작업 합치기
        'misfire_grace_time': 300  # 5분 이내 실행 누락 허용
    }
)
```

#### 옵션 3: 별도 워커 프로세스 (장기 계획)
- AI 예측을 Celery/RQ 같은 별도 워커로 분리
- AsyncIOScheduler와 완전 격리
- 가장 안정적이지만 구현 복잡도 높음

## 📝 구현 단계

### Phase 1: 필드 추가 (우선순위 높음)
1. [ ] `predicted_at` 필드 추가 마이그레이션 작성
2. [ ] 기존 데이터 마이그레이션 (notified_at → predicted_at)
3. [ ] `auto_notify.py` 조회 조건 변경
4. [ ] 예측 완료 시 `predicted_at` 업데이트 로직 추가
5. [ ] 테스트 및 검증

### Phase 2: 동시성 제어 (우선순위 중간)
1. [ ] `ModelLoadLock` 클래스 구현
2. [ ] `vector_search.py`에 Lock 적용
3. [ ] `embedder.py`에 Lock 적용 (필요 시)
4. [ ] 스케줄러 설정 조정 (`max_instances=1`)
5. [ ] 부하 테스트 및 안정성 검증

### Phase 3: 모니터링 개선 (우선순위 낮음)
1. [ ] 예측 생성 지연 모니터링
2. [ ] 예측 실패율 추적
3. [ ] Lock 대기 시간 로깅
4. [ ] 알림 발송 성공률 분리 추적

## ⚠️ 주의사항

### 1. AsyncIO Lock 사용 시
- `asyncio.Lock()`는 **이벤트 루프당 하나**만 유효
- 여러 이벤트 루프 실행 시 (예: uvicorn workers > 1) 효과 없음
- 현재는 단일 워커(`--workers 1`)로 운영 중이므로 문제없음

### 2. 스케줄 충돌 방지
- CronTrigger로 뉴스 크롤링과 AI 분석 시간 분리 유지
- Lock 추가는 **만약의 경우** 대비용
- 두 메커니즘 모두 적용 권장 (방어적 프로그래밍)

### 3. 성능 영향
- Lock으로 인한 대기 시간 발생 가능
- 하지만 예측 생성은 분 단위 작업이므로 초 단위 대기는 무시 가능
- 모니터링으로 병목 확인 필요

## 🔗 관련 이슈
- Issue #10: BackgroundScheduler → AsyncIOScheduler 전환
- Issue #11: AsyncIOScheduler 전환 후 side effect 해결

## 📊 성공 기준
1. ✅ 모든 뉴스/DART/Reddit에 대해 예측 생성 (누락 0%)
2. ✅ Segmentation Fault 발생 0건 (24시간 안정 운영)
3. ✅ 알림 기능과 예측 생성 독립적 운영
4. ✅ 예측 생성 지연 < 10분 (수집 후 다음 스케줄까지)

