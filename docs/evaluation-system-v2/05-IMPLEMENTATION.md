# 구현 계획

> 평가 시스템 v2 구현 로드맵

## 1. 개요

### 1.1 현재 상태
- ✅ 기본 평가 시스템 (v1) 운영 중
- ✅ ModelEvaluation 테이블 존재
- ✅ 16:00 자동 평가, 17:00 집계 배치
- ❌ LLM Judge 없음
- ❌ 벤치마크 없음
- ❌ Elo 리더보드 없음

### 1.2 목표 상태
- 정량 평가 고도화 (6개 메트릭)
- LLM-as-a-Judge 자동 평가
- 벤치마크 데이터셋 (500+ 케이스)
- Elo 기반 모델 리더보드
- 대시보드 UI

---

## 2. 구현 단계

### Phase 1: 정량 평가 고도화 (Week 1)

```
[목표]
- 기존 3개 메트릭 → 6개 메트릭 확장
- 시장/섹터 데이터 연동
- DB 스키마 마이그레이션

[작업]
□ 1.1 DB 스키마 변경
    - model_evaluations 컬럼 추가
    - 마이그레이션 스크립트

□ 1.2 시장 데이터 수집
    - KOSPI 일간 수익률 저장
    - 섹터별 수익률 저장
    
□ 1.3 메트릭 계산 함수 구현
    - direction_accuracy()
    - alpha_vs_market()
    - alpha_vs_sector()
    - risk_adjusted_score()
    - calibration_score()
    
□ 1.4 EvaluationService 수정
    - calculate_auto_score() 확장
    - 가중치 적용
    
□ 1.5 테스트
    - 과거 데이터로 검증
    - 기존 점수와 비교
```

### Phase 2: LLM Judge 구현 (Week 2)

```
[목표]
- GPT-4o 기반 분석 품질 평가
- 5개 차원 자동 평가
- 비용 추적

[작업]
□ 2.1 DB 스키마
    - llm_evaluations 테이블 생성
    - model_evaluations FK 추가

□ 2.2 LLMJudgeService 구현
    - 프롬프트 템플릿
    - API 호출 래퍼
    - JSON 파싱/검증
    - 편향 보정 (anonymize, blind)

□ 2.3 스케줄러 연동
    - 17:00 배치에 LLM 평가 추가
    - 비용 한도 설정

□ 2.4 파일럿 테스트
    - 최근 50개 리포트 평가
    - 결과 검토 및 프롬프트 튜닝

□ 2.5 점수 통합
    - final_score_v2 = 정량 50% + LLM 50%
```

### Phase 3: 벤치마크 구축 (Week 3)

```
[목표]
- Prediction Benchmark 500 케이스
- Edge Case Benchmark 50 케이스
- 자동 실행 CLI

[작업]
□ 3.1 데이터 추출
    - 2024년 리포트 + 주가 데이터
    - 급등락 케이스 필터링

□ 3.2 케이스 레이블링
    - 시장 상황 분류
    - 난이도 분류
    - Edge case 원인 분석 (일부 수동)

□ 3.3 Gold Standard 작성
    - 샘플 20개 전문가 리뷰
    - 품질 점수 기준 확립

□ 3.4 벤치마크 러너 구현
    - BenchmarkRunner 클래스
    - CLI 인터페이스
    - 결과 리포트 생성

□ 3.5 초기 벤치마크 실행
    - 현재 모델들 벤치마크
    - 베이스라인 확립
```

### Phase 4: 리더보드 시스템 (Week 4)

```
[목표]
- Elo rating 시스템
- Head-to-Head 비교
- 카테고리별 리더보드

[작업]
□ 4.1 DB 스키마
    - models 테이블 Elo 컬럼
    - head_to_head_matches 테이블
    - elo_history 테이블
    - category_elo 테이블

□ 4.2 LeaderboardService 구현
    - Elo 계산 함수
    - 일일 매치 배치
    - 카테고리별 업데이트

□ 4.3 API 엔드포인트
    - /api/leaderboard
    - /api/leaderboard/model/{id}
    - /api/leaderboard/matches

□ 4.4 초기 Elo 계산
    - 과거 데이터로 Elo 시뮬레이션
    - 초기 순위 확립
```

### Phase 5: 대시보드 UI (Week 5)

```
[목표]
- 평가 대시보드 리뉴얼
- 리더보드 UI
- 벤치마크 결과 뷰

[작업]
□ 5.1 평가 대시보드
    - v2 메트릭 표시
    - LLM Judge 결과 표시
    - 차원별 breakdown

□ 5.2 리더보드 페이지
    - 전체 순위
    - 카테고리 탭
    - 모델 프로필
    - Elo 트렌드 차트

□ 5.3 벤치마크 페이지
    - 벤치마크 목록
    - 결과 비교 뷰
    - 카테고리별 성능 차트

□ 5.4 통합 테스트
    - E2E 테스트
    - 성능 최적화
```

---

## 3. 기술 스택

### 3.1 백엔드
```
기존 유지:
- Python 3.11+
- FastAPI
- SQLAlchemy
- PostgreSQL
- APScheduler

추가:
- OpenAI API (GPT-4o for LLM Judge)
- Pydantic v2 (structured output)
```

### 3.2 프론트엔드
```
기존 유지:
- Next.js 14
- TypeScript
- Tailwind CSS
- shadcn/ui

추가:
- Recharts (차트)
```

---

## 4. 파일 구조

### 4.1 백엔드

```
backend/
├── services/
│   ├── evaluation_service.py      # 수정: v2 메트릭
│   ├── llm_judge_service.py       # 신규: LLM Judge
│   ├── benchmark_service.py       # 신규: 벤치마크
│   ├── leaderboard_service.py     # 신규: 리더보드
│   └── aggregation_service.py     # 수정: v2 집계
│
├── scheduler/
│   ├── evaluation_scheduler.py    # 수정: LLM 평가 추가
│   └── leaderboard_scheduler.py   # 신규: Elo 업데이트
│
├── db/
│   ├── models/
│   │   ├── model_evaluation.py    # 수정: 컬럼 추가
│   │   ├── llm_evaluation.py      # 신규
│   │   ├── head_to_head_match.py  # 신규
│   │   ├── elo_history.py         # 신규
│   │   └── category_elo.py        # 신규
│   │
│   └── migrations/
│       ├── add_evaluation_v2.py   # 신규
│       ├── add_llm_evaluation.py  # 신규
│       └── add_leaderboard.py     # 신규
│
├── api/
│   ├── evaluations.py             # 수정: v2 엔드포인트
│   ├── leaderboard.py             # 신규
│   └── benchmark.py               # 신규
│
├── benchmark/
│   ├── __init__.py
│   ├── runner.py                  # 벤치마크 러너
│   ├── datasets/                  # 벤치마크 데이터
│   └── cli.py                     # CLI
│
└── prompts/
    └── llm_judge.py               # LLM Judge 프롬프트
```

### 4.2 프론트엔드

```
frontend/
├── app/
│   ├── evaluation/
│   │   └── page.tsx               # 수정: v2 대시보드
│   │
│   ├── leaderboard/
│   │   ├── page.tsx               # 신규: 리더보드
│   │   └── [modelId]/
│   │       └── page.tsx           # 신규: 모델 프로필
│   │
│   └── benchmark/
│       └── page.tsx               # 신규: 벤치마크 결과
│
├── components/
│   ├── evaluation/
│   │   ├── MetricsBreakdown.tsx   # 신규
│   │   └── LLMJudgeResult.tsx     # 신규
│   │
│   ├── leaderboard/
│   │   ├── LeaderboardTable.tsx   # 신규
│   │   ├── ModelProfile.tsx       # 신규
│   │   └── EloTrendChart.tsx      # 신규
│   │
│   └── benchmark/
│       └── BenchmarkResults.tsx   # 신규
│
└── lib/
    └── api/
        ├── evaluations.ts         # 수정
        ├── leaderboard.ts         # 신규
        └── benchmark.ts           # 신규
```

---

## 5. 마이그레이션 계획

### 5.1 DB 마이그레이션

```sql
-- Step 1: 컬럼 추가 (하위 호환)
ALTER TABLE model_evaluations ADD COLUMN IF NOT EXISTS direction_accuracy_1d FLOAT;
ALTER TABLE model_evaluations ADD COLUMN IF NOT EXISTS direction_accuracy_5d FLOAT;
-- ... (나머지 컬럼)

-- Step 2: 신규 테이블 생성
CREATE TABLE IF NOT EXISTS llm_evaluations (...);
CREATE TABLE IF NOT EXISTS head_to_head_matches (...);
-- ...

-- Step 3: 인덱스 추가
CREATE INDEX IF NOT EXISTS ...;

-- Step 4: 기존 데이터 마이그레이션 (선택적)
-- 기존 평가에 대해 v2 점수 재계산
```

### 5.2 점진적 롤아웃

```
Week 1-2: 내부 테스트
- v2 점수 병렬 계산 (v1 유지)
- 결과 비교 및 검증

Week 3: 소프트 런칭
- UI에 v2 점수 표시 (v1과 함께)
- 피드백 수집

Week 4: 전환
- v2를 기본으로 전환
- v1 deprecated (단, 데이터 유지)

Week 5+: 정리
- v1 관련 코드 제거 (선택적)
```

---

## 6. 테스트 계획

### 6.1 단위 테스트

```python
# tests/test_evaluation_v2.py
class TestQuantitativeMetrics:
    def test_direction_accuracy(self):
        ...
    def test_alpha_calculation(self):
        ...

# tests/test_llm_judge.py
class TestLLMJudge:
    def test_prompt_generation(self):
        ...
    def test_response_parsing(self):
        ...

# tests/test_leaderboard.py
class TestEloSystem:
    def test_elo_calculation(self):
        ...
    def test_match_determination(self):
        ...
```

### 6.2 통합 테스트

```python
# tests/integration/test_evaluation_pipeline.py
class TestEvaluationPipeline:
    def test_full_evaluation_flow(self):
        """
        리포트 생성 → 정량 평가 → LLM 평가 → 점수 통합
        """
        ...
    
    def test_leaderboard_update(self):
        """
        평가 완료 → Head-to-Head 매치 → Elo 업데이트
        """
        ...
```

### 6.3 벤치마크 회귀 테스트

```python
# 새 버전 배포 전 벤치마크 실행
def test_benchmark_regression():
    baseline = load_baseline_results()
    current = run_benchmark()
    
    # 성능 저하 체크
    assert current['overall_score'] >= baseline['overall_score'] * 0.95
```

---

## 7. 모니터링

### 7.1 메트릭

```
[비용 모니터링]
- LLM Judge API 비용 (일간/월간)
- 토큰 사용량 추이

[성능 모니터링]
- 평가 배치 소요 시간
- API 응답 시간

[품질 모니터링]
- LLM Judge 점수 분포
- Elo 변동 폭
```

### 7.2 알림

```python
ALERTS = {
    "llm_cost_high": {
        "condition": "daily_cost > $1.00",
        "action": "telegram_notify"
    },
    "evaluation_failed": {
        "condition": "batch_error_rate > 10%",
        "action": "telegram_notify"
    }
}
```

---

## 8. 리스크 및 대응

| 리스크 | 가능성 | 영향 | 대응 |
|--------|--------|------|------|
| LLM Judge 비용 초과 | 중 | 중 | 일간 한도 설정, 샘플링 |
| GPT-4o API 장애 | 저 | 고 | fallback (Claude), 재시도 |
| 벤치마크 데이터 부족 | 중 | 중 | 합성 데이터 생성 |
| Elo 편향 | 저 | 중 | 정기 리셋, 분석 |

---

## 9. 예상 일정

```
Week 1 (Feb 10-16): Phase 1 - 정량 평가 고도화
Week 2 (Feb 17-23): Phase 2 - LLM Judge 구현
Week 3 (Feb 24-Mar 2): Phase 3 - 벤치마크 구축
Week 4 (Mar 3-9): Phase 4 - 리더보드 시스템
Week 5 (Mar 10-16): Phase 5 - 대시보드 UI

버퍼: 1주 (예상치 못한 이슈 대응)
```

---

## 10. 다음 단계

1. **이 문서 리뷰**: 중재자님 피드백
2. **우선순위 조정**: 필요 시 범위 축소
3. **Phase 1 착수**: DB 마이그레이션부터

---

*작성: 도비 🧦 | 2026-02-05*
