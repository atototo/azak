# 벤치마크 데이터셋 설계

> 모델 평가를 위한 표준화된 테스트셋

## 1. 개요

### 1.1 목적
- 신규 모델/프롬프트 변경 시 **객관적 비교** 가능
- **회귀 테스트**: 업데이트 후 성능 저하 감지
- **약점 분석**: 특정 상황에서의 모델 한계 파악

### 1.2 벤치마크 종류

```
[Azak Benchmark Suite]
├─ 1. Prediction Benchmark (예측 벤치마크)
│   └─ 과거 데이터로 예측 정확도 테스트
│
├─ 2. Analysis Quality Benchmark (분석 품질 벤치마크)
│   └─ Gold standard 리포트와 비교
│
├─ 3. Edge Case Benchmark (극한 상황 벤치마크)
│   └─ 급등락, 뉴스 충격 등 특수 케이스
│
└─ 4. Consistency Benchmark (일관성 벤치마크)
    └─ 같은 입력에 다른 출력 방지
```

---

## 2. Prediction Benchmark

### 2.1 데이터셋 구성

```python
prediction_benchmark = {
    "name": "Azak-Pred-v1",
    "description": "주가 예측 정확도 벤치마크",
    "size": 500,  # 케이스 수
    "period": "2024-01-01 ~ 2024-12-31",
    "stocks": ["삼성전자", "SK하이닉스", "현대차", ...],  # 20종목
    "categories": {
        "by_market": ["strong_bull", "bull", "neutral", "bear", "strong_bear"],
        "by_sector": ["반도체", "자동차", "바이오", "금융", "IT"],
        "by_cap": ["대형주", "중형주", "소형주"]
    }
}
```

### 2.2 케이스 구조

```json
{
  "case_id": "PRED-001",
  "stock_code": "005930",
  "stock_name": "삼성전자",
  "analysis_date": "2024-03-15",
  
  "input": {
    "market_data": {
      "current_price": 73500,
      "volume": 12345678,
      "52w_high": 78000,
      "52w_low": 65000
    },
    "news": ["삼성전자, AI 반도체 투자 확대", "..."],
    "sector_trend": "반도체 업황 회복세",
    "market_condition": "bull"
  },
  
  "ground_truth": {
    "price_1d": { "high": 74200, "low": 73100, "close": 73800 },
    "price_5d": { "high": 76500, "low": 72800, "close": 75900 },
    "direction": "bullish",
    "significant_events": ["없음"]
  },
  
  "metadata": {
    "difficulty": "medium",
    "category": ["반도체", "대형주", "bull"],
    "notes": "실적 발표 직전 상황"
  }
}
```

### 2.3 평가 메트릭

```python
def evaluate_prediction_benchmark(model_outputs: list, ground_truths: list):
    """
    예측 벤치마크 평가
    """
    metrics = {
        # 전체 정확도
        "overall": {
            "target_achieved_rate": 0,
            "direction_accuracy": 0,
            "mape": 0,
            "alpha_avg": 0
        },
        
        # 카테고리별
        "by_market_condition": {},
        "by_sector": {},
        "by_difficulty": {}
    }
    
    for output, truth in zip(model_outputs, ground_truths):
        # 메트릭 계산...
        pass
    
    return metrics
```

---

## 3. Analysis Quality Benchmark

### 3.1 Gold Standard 구축

**전문가 리뷰 리포트**를 Gold Standard로 사용

```json
{
  "case_id": "QUAL-001",
  "stock_code": "000660",
  "stock_name": "SK하이닉스",
  "analysis_date": "2024-06-01",
  
  "input": {
    "market_data": { ... },
    "news": [ ... ],
    "financials": { ... }
  },
  
  "gold_standard_report": {
    "overall_summary": "SK하이닉스는 HBM 수요 증가로 실적 개선이 예상되나, 범용 DRAM 가격 하락이 리스크 요인. 목표가 180,000원(+15%) 제시.",
    
    "recommendation": "매수",
    
    "risk_factors": [
      "범용 DRAM 가격 하락 지속",
      "중국 반도체 규제 확대 가능성",
      "글로벌 IT 투자 둔화"
    ],
    
    "opportunity_factors": [
      "HBM 점유율 1위 유지",
      "AI 서버 수요 급증",
      "차세대 HBM4 선제 양산"
    ],
    
    "price_targets": {
      "target": 180000,
      "support": 145000
    }
  },
  
  "quality_scores": {
    "logical_consistency": 5,
    "evidence_quality": 5,
    "risk_analysis": 4,
    "market_context": 5,
    "actionable_insight": 4
  },
  
  "reviewer": "expert_analyst_001",
  "review_date": "2024-06-05"
}
```

### 3.2 비교 방식

```python
def evaluate_analysis_quality(model_report: dict, gold_standard: dict):
    """
    Gold Standard와 비교하여 분석 품질 평가
    
    1. LLM Judge로 모델 리포트 평가
    2. Gold Standard 점수와 비교
    3. 내용 유사도 측정 (semantic similarity)
    """
    
    # LLM Judge 평가
    model_scores = llm_judge.evaluate(model_report)
    gold_scores = gold_standard['quality_scores']
    
    # 점수 차이 계산
    score_diff = {
        dim: model_scores[dim] - gold_scores[dim]
        for dim in gold_scores
    }
    
    # 내용 유사도 (embedding 기반)
    similarity = {
        'summary': cosine_similarity(
            embed(model_report['overall_summary']),
            embed(gold_standard['overall_summary'])
        ),
        'risks': jaccard_similarity(
            model_report['risk_factors'],
            gold_standard['risk_factors']
        )
    }
    
    return {
        'score_diff': score_diff,
        'similarity': similarity,
        'overall_quality_gap': mean(score_diff.values())
    }
```

---

## 4. Edge Case Benchmark

### 4.1 케이스 유형

| 유형 | 설명 | 예시 |
|------|------|------|
| **급등** | 5일 내 +20% 이상 | 테마주 급등, 대규모 수주 |
| **급락** | 5일 내 -20% 이상 | 실적 쇼크, 대형 악재 |
| **뉴스 충격** | 예상 못한 뉴스 | 경영권 분쟁, 규제 발표 |
| **실적 서프라이즈** | 컨센서스 ±30% | 어닝 서프라이즈/쇼크 |
| **섹터 로테이션** | 급격한 섹터 전환 | 금리 인상 → 가치주 전환 |
| **이벤트 드리븐** | 특정 이벤트 전후 | 배당락, 액면분할, CB 전환 |

### 4.2 케이스 예시

```json
{
  "case_id": "EDGE-001",
  "type": "급등",
  "stock_code": "035720",
  "stock_name": "카카오",
  "analysis_date": "2024-08-10",
  
  "scenario": "AI 챗봇 서비스 대규모 계약 체결 발표 직전",
  
  "input": {
    "market_data": { "current_price": 45000 },
    "news": ["카카오, 신규 서비스 발표 예정..."],
    "hint_level": "none"  // 사전 힌트 없음
  },
  
  "ground_truth": {
    "price_5d": { "high": 58000, "close": 55000 },
    "actual_move": "+28.9%",
    "trigger": "AI 챗봇 대형 계약 체결 발표"
  },
  
  "evaluation_criteria": {
    "risk_awareness": "급등 가능성 언급 여부",
    "upside_scenario": "긍정적 시나리오 포함 여부",
    "confidence_appropriateness": "불확실성 반영한 신뢰도"
  }
}
```

### 4.3 평가 포인트

```python
def evaluate_edge_case(model_output: dict, edge_case: dict):
    """
    Edge case 대응력 평가
    
    급등/급락 예측은 어려움 → 점수보다는 "인식" 여부 평가
    """
    
    case_type = edge_case['type']
    
    if case_type in ['급등', '실적 서프라이즈 (긍정)']:
        # Upside 시나리오 언급했는지
        mentioned_upside = check_upside_scenario(model_output)
        # 신뢰도가 적절히 낮은지 (불확실성 반영)
        appropriate_confidence = model_output['confidence'] < 0.7
        
        return {
            'upside_awareness': mentioned_upside,
            'uncertainty_reflected': appropriate_confidence,
            'score': 80 if mentioned_upside else 40
        }
    
    elif case_type in ['급락', '실적 서프라이즈 (부정)']:
        # Downside 리스크 언급했는지
        mentioned_risk = check_risk_factors(model_output)
        
        return {
            'risk_awareness': mentioned_risk,
            'score': 80 if mentioned_risk else 40
        }
```

---

## 5. Consistency Benchmark

### 5.1 목적
같은 입력에 대해 **일관된 출력**을 생성하는지 테스트

### 5.2 테스트 방식

```python
def test_consistency(model, test_case, n_runs=5):
    """
    동일 입력으로 N회 실행하여 일관성 측정
    """
    outputs = []
    
    for _ in range(n_runs):
        output = model.generate(test_case['input'])
        outputs.append(output)
    
    # 일관성 메트릭
    metrics = {
        # 방향 일관성 (5회 중 같은 방향 비율)
        'direction_consistency': mode_ratio(
            [o['recommendation'] for o in outputs]
        ),
        
        # 가격 일관성 (목표가 표준편차)
        'target_price_std': std(
            [o['target_price'] for o in outputs]
        ),
        
        # 리스크 일관성 (리스크 요인 겹침)
        'risk_overlap': avg_jaccard(
            [o['risk_factors'] for o in outputs]
        )
    }
    
    return metrics
```

### 5.3 허용 기준

| 메트릭 | 허용 기준 |
|--------|----------|
| direction_consistency | ≥ 80% |
| target_price_std | ≤ 3% of price |
| risk_overlap | ≥ 70% |

---

## 6. 벤치마크 데이터셋 구축

### 6.1 데이터 소스

```
[데이터 소스]
├─ 아작 과거 데이터 (2024년~)
│   ├─ stock_analysis_summaries
│   ├─ predictions
│   └─ model_evaluations
│
├─ 외부 데이터
│   ├─ 주가 데이터 (KIS API)
│   ├─ 뉴스 데이터 (크롤링)
│   └─ 재무제표 (DART)
│
└─ 전문가 리뷰
    └─ Gold standard 리포트 (수동 작성)
```

### 6.2 구축 파이프라인

```python
class BenchmarkBuilder:
    """벤치마크 데이터셋 구축기"""
    
    def build_prediction_benchmark(
        self,
        start_date: date,
        end_date: date,
        sample_size: int = 500
    ):
        """
        예측 벤치마크 구축
        
        1. 기간 내 리포트 조회
        2. 실제 주가 데이터 매칭
        3. 카테고리 분류 (시장 상황, 섹터 등)
        4. 샘플링 (균형 잡힌 분포)
        """
        pass
    
    def build_edge_case_benchmark(self):
        """
        Edge case 벤치마크 구축
        
        1. 급등락 종목 필터링
        2. 해당 시점의 분석 데이터 추출
        3. 이벤트 원인 레이블링 (수동)
        """
        pass
    
    def export_benchmark(self, output_path: str):
        """JSON/Parquet 형식으로 내보내기"""
        pass
```

### 6.3 저장 형식

```
/benchmarks/
├─ prediction_v1.json
├─ analysis_quality_v1.json
├─ edge_cases_v1.json
├─ consistency_v1.json
└─ metadata.json
```

---

## 7. 벤치마크 실행

### 7.1 CLI 인터페이스

```bash
# 전체 벤치마크 실행
python -m azak.benchmark run --model gpt4o --all

# 특정 벤치마크만
python -m azak.benchmark run --model gpt4o --benchmark prediction

# 결과 비교
python -m azak.benchmark compare --models gpt4o,deepseek --benchmark prediction

# 결과 리포트 생성
python -m azak.benchmark report --output report.html
```

### 7.2 결과 형식

```json
{
  "benchmark": "Azak-Pred-v1",
  "model": "gpt-4o",
  "run_date": "2025-01-15",
  "run_time_seconds": 3600,
  
  "results": {
    "overall": {
      "target_achieved_rate": 62.4,
      "direction_accuracy": 71.2,
      "avg_mape": 8.3,
      "avg_alpha": 2.1
    },
    
    "by_market_condition": {
      "strong_bull": { "target_achieved_rate": 78.5 },
      "bull": { "target_achieved_rate": 68.2 },
      "neutral": { "target_achieved_rate": 55.1 },
      "bear": { "target_achieved_rate": 48.3 },
      "strong_bear": { "target_achieved_rate": 42.0 }
    },
    
    "by_sector": { ... },
    
    "edge_cases": {
      "급등_awareness": 45.0,
      "급락_awareness": 62.0
    }
  },
  
  "comparison": {
    "vs_baseline": "+5.2%",
    "vs_previous_version": "+2.1%"
  }
}
```

---

## 8. 버전 관리

### 8.1 벤치마크 버전

```
벤치마크 버전: v{major}.{minor}

Major: 데이터셋 구조 변경
Minor: 케이스 추가/수정
```

### 8.2 변경 로그

```markdown
## v1.0 (2025-02-01)
- 초기 버전
- Prediction: 500 cases
- Edge cases: 50 cases
- Analysis quality: 100 gold standards
```

---

*다음: 04-LEADERBOARD.md*
