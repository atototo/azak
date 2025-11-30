# 프로젝트 업데이트 이력

이 디렉토리는 프로젝트의 주요 변경 사항과 업데이트 내역을 관리합니다.

## 📋 목차

- [문서 구조](#문서-구조)
- [업데이트 목록](#업데이트-목록)
- [문서 작성 가이드](#문서-작성-가이드)

---

## 문서 구조

각 업데이트 문서는 다음 형식을 따릅니다:

```
YYYY-MM-DD-{feature-name}.md
```

예시:
- `2025-11-21-reasoning-model-support.md`
- `2025-12-01-new-feature.md`

---

## 업데이트 목록

### 2025-11-30
- **[FAISS 인덱스 최적화](./2025-11-30-faiss-index-optimization.md)** (#19)
  - IndexFlatL2 → IndexIVFFlat + Inner Product
  - 검색 복잡도 O(N) → O(√N), 10,140개 벡터 마이그레이션
  - 클러스터 기반 검색 (nlist=100, nprobe=10)

### 2025-11-29
- **[스케줄러 서버 분리 아키텍처](./2025-11-29-separate-scheduler-server.md)** (#17, 계획 중)
  - API 서버와 스케줄러 서버 분리 설계
  - API 수평 확장 가능, 장애 격리
  - ML 모델 로드 스케줄러 서버로 이동

### 2025-11-26
- **[KIS API 동시 연결 과부하 해결](./2025-11-26-kis-api-connection-overload-fix.md)** (#15, #16)
  - 4개 Collector에 asyncio.Semaphore 추가
  - 동시 API 요청 10개 → 5개 제한
  - HTTP 연결 풀 경쟁 완화

### 2025-11-24
- **[OpenMP Threading 충돌 해결](./2025-11-24-openmp-threading-fix.md)**
  - OMP_NUM_THREADS=1 환경 변수 설정
  - PyTorch/FAISS 멀티프로세싱 Segmentation Fault 방지
  - PM2 환경에서 안정적 동작
- **[Issue #13: predicted_at 필드 추가](./issue-13-predicted-at-field.md)**
  - 예측 생성 시간 추적 분리, 병렬 처리 (80s → 30s, 2.6x 개선)
  - 762건 데이터 마이그레이션
- **[AsyncIOScheduler Segfault 해결](./2025-11-24-async-scheduler-segfault-fix.md)**
  - BackgroundScheduler → AsyncIOScheduler
  - CronTrigger 분리, 1분봉 비활성화 (19,500 API 호출 절감)

### 2025-11-23
- **[임베딩 모델 Segfault 수정](./2025-11-23-embedding-model-segfault-fix.md)** (#7, #8)
  - Thread-safe Singleton + Double-checked Locking
  - Eager Loading으로 로딩 시점 제어
  - PM2 ↺ 24 재시작 문제 해결
- **[Supabase 마이그레이션 계획](./2025-11-23-supabase-migration.md)** (#6, 계획 중)
  - Docker PostgreSQL/Redis → Supabase 클라우드
  - 1분봉 30일 보관 정책 도입
  - 월간 데이터 증가량 133MB → 38MB

### 2025-11-22
- **[멀티 모델 예측 비동기 처리](./2025-11-22-async-prediction-backend-fix.md)** (#3, #4)
  - asyncio.create_task() 백그라운드 예측 실행
  - 뉴스 저장 응답 시간 20-40초 → <100ms (200배+ 개선)
  - OpenRouter API 30초 타임아웃 추가
- **[FAISS Migration](./2025-11-22-faiss-migration.md)**
  - Milvus → FAISS 벡터 데이터베이스 전환
  - OpenAI API → 로컬 한국어 임베딩 모델(KoSimCSE) 전환
  - 7,040건 뉴스 재임베딩 및 마이그레이션 완료
  - 비용 절감 ($0.00002/임베딩 → $0) 및 한국어 성능 개선

### 2025-11-21
- **[공개 프리뷰 링크 시스템](./2025-11-21-public-preview-link-system.md)**
  - 블로그/SNS 홍보용 UUID 기반 공개 링크
  - StockDetailView 공통 컴포넌트 추출 (1369줄 감소)
- **[Reasoning Model Support](./2025-11-21-reasoning-model-support.md)**
  - OpenAI reasoning 모델(gpt-5-mini, o1, o3) 지원 추가
  - model_type enum 시스템 구축
  - API 분기 처리 및 토큰 제한 완화
- **[통합 리포트 생성 아키텍처](./2025-11-21-unified-report-architecture.md)**
  - DB + Prediction 데이터 통합, 단일 진입점
  - 436줄 코드 제거

---

## 문서 작성 가이드

### 필수 섹션

각 업데이트 문서는 다음 섹션을 포함해야 합니다:

1. **변경 개요**: 변경 사항 요약
2. **AS-IS**: 변경 전 상태
3. **변경 필요 사유**: 왜 변경이 필요한가
4. **TO-BE**: 변경 후 상태
5. **변경 사항 상세**: 구체적인 변경 내용
6. **테스트 결과**: 변경 사항 검증
7. **사용 방법**: 사용자 가이드
8. **참고 사항**: 주의사항 및 추가 정보

### 템플릿

```markdown
# {Feature Name}

**작업 일자**: YYYY-MM-DD
**작업자**: {Team/Name}
**관련 이슈**: {Issue Link}

---

## 📋 목차

1. [변경 개요](#변경-개요)
2. [AS-IS (기존 상태)](#as-is-기존-상태)
3. [변경 필요 사유](#변경-필요-사유)
4. [TO-BE (변경 후 상태)](#to-be-변경-후-상태)
5. [변경 사항 상세](#변경-사항-상세)
6. [테스트 결과](#테스트-결과)
7. [사용 방법](#사용-방법)
8. [참고 사항](#참고-사항)

---

## 변경 개요

{변경 사항 요약}

---

## AS-IS (기존 상태)

### 데이터베이스
### API
### 로직
### 문제점

---

## 변경 필요 사유

### 1. {이유 1}
### 2. {이유 2}

---

## TO-BE (변경 후 상태)

### 데이터베이스
### API
### 로직
### 개선 사항

---

## 변경 사항 상세

### 1. {변경 영역 1}
### 2. {변경 영역 2}

---

## 테스트 결과

### 1. {테스트 케이스 1}
### 2. {테스트 케이스 2}

---

## 사용 방법

### 1. {사용 단계 1}
### 2. {사용 단계 2}

---

## 참고 사항

### 1. {주의사항 1}
### 2. {주의사항 2}

---

## 관련 파일

- {파일 경로 1} - {설명}
- {파일 경로 2} - {설명}

---

## 변경 이력

| 날짜 | 버전 | 변경 내용 |
|------|------|----------|
| YYYY-MM-DD | 1.0.0 | 초기 작성 |

---

**작성일**: YYYY-MM-DD
**최종 수정일**: YYYY-MM-DD
**작성자**: {Team/Name}
```

---

**작성일**: 2025-11-21
**최종 수정일**: 2025-11-30
**관리자**: Development Team
