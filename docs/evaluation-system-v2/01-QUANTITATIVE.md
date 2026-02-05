# 정량적 평가 메트릭 상세

> Rule-based 자동 평가 시스템 고도화

## 1. 현재 메트릭 vs 개선안

### 1.1 현재 (v1)

| 메트릭 | 산출 방식 | 문제점 |
|--------|----------|--------|
| target_accuracy_score | 목표가 달성 여부 (0/100) | Binary라 세분화 안 됨 |
| timing_score | 달성 일수 기반 (60-100) | 미달성 시 0점 |
| risk_management_score | 손절가 이탈 여부 | 이탈 정도 미반영 |

### 1.2 개선안 (v2)

```
[정량 평가]
├─ 1. 가격 예측 정확도
│   ├─ 목표가 정확도 (연속값)
│   ├─ 지지선 정확도 (연속값)
│   └─ 종가 예측 오차 (MAPE)
│
├─ 2. 방향 예측 정확도
│   ├─ 1일 방향 (상승/하락/보합)
│   └─ 5일 방향
│
├─ 3. 리스크 조정 수익률
│   ├─ 목표가 기준 기대수익
│   ├─ 실현 수익률
│   └─ Max Drawdown 대비
│
├─ 4. 시장 대비 성과 (Alpha)
│   ├─ KOSPI 대비
│   └─ 섹터 대비
│
└─ 5. Confidence Calibration
    └─ 신뢰도 vs 실제 정확도 상관관계
```

---

## 2. 메트릭 상세 정의

### 2.1 가격 예측 정확도 (Price Accuracy)

#### 2.1.1 목표가 정확도
```python
def target_accuracy(target_price, base_price, actual_high_5d):
    """
    목표가 대비 실제 도달 비율 (0-100점)
    
    100점: 목표가 달성 또는 초과
    부분점수: 목표가까지 얼마나 갔는지 비율
    """
    if actual_high_5d >= target_price:
        return 100.0
    
    # 목표 상승폭
    target_gain = target_price - base_price
    # 실제 상승폭
    actual_gain = actual_high_5d - base_price
    
    if target_gain <= 0:
        return 0.0
    
    ratio = actual_gain / target_gain
    return max(0, min(100, ratio * 100))
```

#### 2.1.2 지지선 정확도
```python
def support_accuracy(support_price, base_price, actual_low_5d):
    """
    지지선 유지 점수 (0-100점)
    
    100점: 지지선 위에서 유지
    감점: 이탈 정도에 비례
    """
    if actual_low_5d >= support_price:
        return 100.0
    
    # 이탈폭 계산
    breach = (support_price - actual_low_5d) / support_price * 100
    
    # 1% 이탈당 10점 감점, 최소 0점
    return max(0, 100 - breach * 10)
```

#### 2.1.3 종가 예측 오차 (MAPE)
```python
def mape_score(predicted_close, actual_close):
    """
    Mean Absolute Percentage Error → 점수 변환
    
    0% 오차 → 100점
    10% 오차 → 50점
    20%+ 오차 → 0점
    """
    error_pct = abs(predicted_close - actual_close) / actual_close * 100
    return max(0, 100 - error_pct * 5)
```

---

### 2.2 방향 예측 정확도 (Direction Accuracy)

```python
def direction_score(predicted_direction, actual_close, base_price):
    """
    방향 예측 정확도
    
    예측 방향: 'bullish', 'bearish', 'neutral'
    실제 방향: 종가 vs 기준가
    """
    actual_change_pct = (actual_close - base_price) / base_price * 100
    
    # 실제 방향 판단 (±1% 이내는 neutral)
    if actual_change_pct > 1:
        actual_direction = 'bullish'
    elif actual_change_pct < -1:
        actual_direction = 'bearish'
    else:
        actual_direction = 'neutral'
    
    # 정확도 판단
    if predicted_direction == actual_direction:
        return 100.0
    elif actual_direction == 'neutral':
        return 50.0  # 보합장에서는 부분 점수
    else:
        return 0.0  # 완전히 틀림
```

---

### 2.3 리스크 조정 수익률 (Risk-Adjusted Return)

```python
def risk_adjusted_score(
    target_price, support_price, base_price,
    actual_high, actual_low, actual_close
):
    """
    Risk/Reward 대비 실현 수익률
    
    예상 수익률: (target - base) / base
    예상 손실률: (base - support) / base
    Risk/Reward Ratio: 예상 수익률 / 예상 손실률
    
    실현 수익률: (actual_close - base) / base
    Max Drawdown: (base - actual_low) / base
    """
    expected_gain = (target_price - base_price) / base_price
    expected_loss = (base_price - support_price) / base_price
    
    actual_return = (actual_close - base_price) / base_price
    max_drawdown = (base_price - actual_low) / base_price
    
    # Sharpe-like ratio (단순화)
    if max_drawdown > 0:
        realized_ratio = actual_return / max_drawdown
    else:
        realized_ratio = actual_return * 10  # Drawdown 없으면 보너스
    
    # 점수 변환 (ratio 1.0 = 50점, 2.0 = 100점, 0 = 0점)
    return max(0, min(100, realized_ratio * 50))
```

---

### 2.4 시장 대비 성과 (Alpha)

```python
def alpha_score(
    actual_return: float,
    market_return: float,  # KOSPI 수익률
    sector_return: float   # 섹터 수익률
):
    """
    시장/섹터 대비 초과 수익률 (Alpha)
    
    Alpha > 0: 시장 대비 우수
    Alpha < 0: 시장 대비 부진
    """
    # 시장 대비 alpha
    market_alpha = actual_return - market_return
    # 섹터 대비 alpha
    sector_alpha = actual_return - sector_return
    
    # 가중 평균 (시장 40%, 섹터 60%)
    weighted_alpha = market_alpha * 0.4 + sector_alpha * 0.6
    
    # 점수 변환 (alpha 5% = 100점, 0% = 50점, -5% = 0점)
    return max(0, min(100, 50 + weighted_alpha * 10))
```

---

### 2.5 Confidence Calibration

```python
def calibration_score(confidence: float, was_correct: bool, historical_data: list):
    """
    신뢰도 calibration 점수
    
    모델이 "80% 확신"이라고 하면, 실제로 80% 맞아야 함
    Over-confident나 Under-confident 모두 감점
    """
    # 해당 confidence 구간의 역사적 정확도
    similar_preds = [d for d in historical_data 
                    if abs(d['confidence'] - confidence) < 0.1]
    
    if len(similar_preds) < 10:
        return 50.0  # 데이터 부족 시 중립
    
    historical_accuracy = sum(d['correct'] for d in similar_preds) / len(similar_preds)
    
    # Calibration error
    calibration_error = abs(confidence - historical_accuracy)
    
    # 점수 변환 (0% error = 100점, 20% error = 0점)
    return max(0, 100 - calibration_error * 500)
```

---

## 3. 가중치 및 최종 점수

### 3.1 메트릭 가중치 (제안)

| 메트릭 | 가중치 | 근거 |
|--------|--------|------|
| 목표가 정확도 | 25% | 핵심 예측 지표 |
| 지지선 정확도 | 15% | 리스크 관리 |
| 방향 정확도 | 20% | 기본적인 예측력 |
| 리스크 조정 수익 | 20% | 실용적 가치 |
| 시장 대비 Alpha | 15% | 상대적 성과 |
| Calibration | 5% | 모델 신뢰성 |

### 3.2 최종 점수 계산

```python
def calculate_quantitative_score(metrics: dict, weights: dict) -> float:
    """
    정량 평가 최종 점수 (0-100)
    """
    total = 0
    for metric, weight in weights.items():
        total += metrics.get(metric, 50) * weight
    return total
```

---

## 4. DB 스키마 변경

```sql
ALTER TABLE model_evaluations ADD COLUMN (
    -- 새로운 메트릭
    direction_accuracy_1d FLOAT,
    direction_accuracy_5d FLOAT,
    alpha_vs_market FLOAT,
    alpha_vs_sector FLOAT,
    risk_adjusted_score FLOAT,
    calibration_score FLOAT,
    
    -- 메타데이터
    market_return_5d FLOAT,  -- 평가 기간 시장 수익률
    sector_return_5d FLOAT,  -- 평가 기간 섹터 수익률
    sector_code VARCHAR(10), -- 섹터 코드
    
    -- v2 점수
    quantitative_score_v2 FLOAT  -- 새로운 정량 점수
);
```

---

## 5. 시장 상황별 분석

### 5.1 시장 구간 정의

```python
MARKET_CONDITIONS = {
    'strong_bull': lambda r: r > 3,    # +3% 이상
    'bull': lambda r: 1 < r <= 3,       # +1~3%
    'neutral': lambda r: -1 <= r <= 1,  # ±1%
    'bear': lambda r: -3 <= r < -1,     # -1~-3%
    'strong_bear': lambda r: r < -3     # -3% 이하
}
```

### 5.2 구간별 성과 집계

```python
def analyze_by_market_condition(evaluations: list):
    """
    시장 상황별 모델 성과 분석
    
    "강세장에서 잘하지만 약세장에서 못하는 모델" 파악
    """
    results = {}
    
    for condition, check_fn in MARKET_CONDITIONS.items():
        filtered = [e for e in evaluations if check_fn(e.market_return_5d)]
        
        if filtered:
            results[condition] = {
                'count': len(filtered),
                'avg_score': mean([e.final_score for e in filtered]),
                'target_achieved_rate': mean([e.target_achieved for e in filtered])
            }
    
    return results
```

---

*다음: 02-LLM-JUDGE.md*
