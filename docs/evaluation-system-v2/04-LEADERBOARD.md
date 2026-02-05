# 모델 리더보드 및 Elo 시스템

> 공정한 모델 비교 및 순위 시스템

## 1. 개요

### 1.1 목표
- **실시간 순위**: 모델 성능 순위 실시간 업데이트
- **공정한 비교**: Head-to-head 비교로 편향 최소화
- **다차원 분석**: 전체 점수 + 카테고리별 강약점

### 1.2 영감 (Chatbot Arena)
- Chatbot Arena의 Elo 시스템 차용
- 동일 종목에 대해 모델 간 비교
- 누적 대결 결과로 순위 산정

---

## 2. Elo Rating 시스템

### 2.1 Elo 기본 공식

```python
def calculate_expected_score(rating_a: float, rating_b: float) -> float:
    """
    A가 B를 이길 기대 확률
    
    E_A = 1 / (1 + 10^((R_B - R_A) / 400))
    """
    return 1 / (1 + 10 ** ((rating_b - rating_a) / 400))


def update_elo(
    rating_a: float,
    rating_b: float,
    result: float,  # 1=A승, 0=B승, 0.5=무승부
    k: float = 32
) -> tuple[float, float]:
    """
    대결 결과에 따른 Elo 업데이트
    
    R'_A = R_A + K * (S_A - E_A)
    """
    expected_a = calculate_expected_score(rating_a, rating_b)
    expected_b = 1 - expected_a
    
    new_rating_a = rating_a + k * (result - expected_a)
    new_rating_b = rating_b + k * ((1 - result) - expected_b)
    
    return new_rating_a, new_rating_b
```

### 2.2 K-factor 조정

| 상황 | K-factor | 이유 |
|------|----------|------|
| 신규 모델 (대결 < 30) | 64 | 빠른 calibration |
| 일반 | 32 | 표준 |
| 베테랑 (대결 > 100) | 16 | 안정적 순위 유지 |

---

## 3. Head-to-Head 비교

### 3.1 비교 방식

```
동일 종목 + 동일 날짜 분석 비교

[종목: 삼성전자 | 날짜: 2025-01-15]
    ├─ Model A 분석 → 점수 A
    └─ Model B 분석 → 점수 B
           │
           ▼
    [비교 결과] A > B → A 승리
```

### 3.2 승패 판정

```python
def determine_winner(
    score_a: float,
    score_b: float,
    margin: float = 5.0  # 5점 이상 차이 시 승패 결정
) -> float:
    """
    승패 판정
    
    Returns:
        1.0: A 승리
        0.5: 무승부
        0.0: B 승리
    """
    diff = score_a - score_b
    
    if diff > margin:
        return 1.0
    elif diff < -margin:
        return 0.0
    else:
        return 0.5
```

### 3.3 어떤 점수로 비교?

```python
# 옵션 1: 최종 점수 (final_score_v2)
comparison_score = final_score_v2

# 옵션 2: 정량 + LLM 별도 비교 후 통합
quant_winner = determine_winner(quant_a, quant_b)
llm_winner = determine_winner(llm_a, llm_b)
# 둘 다 같은 쪽 이기면 그 쪽 승리, 아니면 무승부

# 옵션 3: 카테고리별 승패 (다차원)
# → 리더보드에 여러 Elo 표시
```

**추천**: 옵션 1 (단순 최종 점수) + 카테고리별 세부 리더보드

---

## 4. 리더보드 구조

### 4.1 전체 리더보드

```
┌─────────────────────────────────────────────────────────────┐
│                    🏆 Azak Model Leaderboard                │
├─────────────────────────────────────────────────────────────┤
│ Rank │ Model        │ Elo   │ Win/Loss │ Avg Score │ Trend │
├──────┼──────────────┼───────┼──────────┼───────────┼───────┤
│  1   │ GPT-4o       │ 1542  │ 234/156  │ 72.3      │ ↑     │
│  2   │ DeepSeek-V3  │ 1498  │ 198/142  │ 68.7      │ ↓     │
│  3   │ Claude-3     │ 1456  │ 145/165  │ 65.2      │ →     │
└──────┴──────────────┴───────┴──────────┴───────────┴───────┘
```

### 4.2 카테고리별 리더보드

```
[시장 상황별]
- 강세장 리더: GPT-4o (1580)
- 약세장 리더: DeepSeek-V3 (1510)
- 변동성장 리더: Claude-3 (1495)

[섹터별]
- 반도체: GPT-4o
- 바이오: DeepSeek-V3
- 금융: GPT-4o

[평가 차원별]
- 정량 평가: GPT-4o
- LLM Judge: DeepSeek-V3
```

### 4.3 모델 프로필

```
┌─────────────────────────────────────────────────────────────┐
│                     Model: GPT-4o                          │
├─────────────────────────────────────────────────────────────┤
│ Overall Elo: 1542 (#1)                                     │
│ Total Matches: 390 (Win 234, Loss 156)                     │
│ Win Rate: 60.0%                                            │
├─────────────────────────────────────────────────────────────┤
│ Strengths                  │ Weaknesses                    │
│ ✓ 논리적 일관성 (4.2/5)    │ ✗ 약세장 대응 (Elo -42)       │
│ ✓ 근거 제시 (4.0/5)        │ ✗ 소형주 분석 (Elo -38)       │
│ ✓ 대형주 분석 (Elo +65)    │                               │
├─────────────────────────────────────────────────────────────┤
│ Recent Performance (Last 30 days)                          │
│ [██████████░░░░░░░░░░] 65% Win Rate                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. DB 스키마

### 5.1 모델 테이블 확장

```sql
ALTER TABLE models ADD COLUMN (
    elo_rating FLOAT DEFAULT 1500,
    elo_matches INT DEFAULT 0,
    elo_wins INT DEFAULT 0,
    elo_losses INT DEFAULT 0,
    elo_draws INT DEFAULT 0,
    elo_updated_at TIMESTAMP
);
```

### 5.2 Elo 히스토리

```sql
CREATE TABLE elo_history (
    id SERIAL PRIMARY KEY,
    model_id INT NOT NULL REFERENCES models(id),
    
    elo_before FLOAT NOT NULL,
    elo_after FLOAT NOT NULL,
    elo_change FLOAT NOT NULL,
    
    match_id INT NOT NULL,  -- head_to_head_matches.id
    
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_elo_history_model ON elo_history(model_id, created_at);
```

### 5.3 Head-to-Head 매치

```sql
CREATE TABLE head_to_head_matches (
    id SERIAL PRIMARY KEY,
    
    -- 참가 모델
    model_a_id INT NOT NULL REFERENCES models(id),
    model_b_id INT NOT NULL REFERENCES models(id),
    
    -- 비교 대상
    stock_code VARCHAR(10) NOT NULL,
    analysis_date DATE NOT NULL,
    
    -- 점수
    score_a FLOAT NOT NULL,
    score_b FLOAT NOT NULL,
    
    -- 결과
    result FLOAT NOT NULL,  -- 1=A승, 0.5=무승부, 0=B승
    margin FLOAT NOT NULL,  -- 점수 차이
    
    -- Elo 변화
    elo_change_a FLOAT NOT NULL,
    elo_change_b FLOAT NOT NULL,
    
    -- 메타
    evaluation_id_a INT REFERENCES model_evaluations(id),
    evaluation_id_b INT REFERENCES model_evaluations(id),
    
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(model_a_id, model_b_id, stock_code, analysis_date)
);
```

### 5.4 카테고리별 Elo

```sql
CREATE TABLE category_elo (
    id SERIAL PRIMARY KEY,
    model_id INT NOT NULL REFERENCES models(id),
    
    category_type VARCHAR(50) NOT NULL,  -- 'market', 'sector', 'cap'
    category_value VARCHAR(50) NOT NULL,  -- 'bull', '반도체', '대형주'
    
    elo_rating FLOAT DEFAULT 1500,
    matches INT DEFAULT 0,
    
    updated_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(model_id, category_type, category_value)
);
```

---

## 6. 업데이트 로직

### 6.1 일일 배치

```python
class LeaderboardService:
    """리더보드 관리 서비스"""
    
    def run_daily_matches(self, target_date: date):
        """
        일일 Head-to-Head 매치 실행
        
        1. 해당 날짜에 2개 이상 모델이 분석한 종목 조회
        2. 각 종목에 대해 모든 모델 쌍 비교
        3. Elo 업데이트
        """
        # 2개 이상 모델이 분석한 종목
        stocks = self.get_multi_model_stocks(target_date)
        
        for stock_code in stocks:
            evaluations = self.get_evaluations(stock_code, target_date)
            
            # 모든 모델 쌍 비교 (N*(N-1)/2 매치)
            for eval_a, eval_b in combinations(evaluations, 2):
                self.run_match(eval_a, eval_b)
    
    def run_match(self, eval_a: ModelEvaluation, eval_b: ModelEvaluation):
        """단일 매치 실행"""
        
        # 승패 판정
        result = determine_winner(
            eval_a.final_score_v2,
            eval_b.final_score_v2
        )
        
        # 현재 Elo 조회
        model_a = self.get_model(eval_a.model_id)
        model_b = self.get_model(eval_b.model_id)
        
        # Elo 업데이트
        k = self.get_k_factor(model_a.elo_matches)
        new_elo_a, new_elo_b = update_elo(
            model_a.elo_rating,
            model_b.elo_rating,
            result,
            k
        )
        
        # 저장
        self.save_match(eval_a, eval_b, result, new_elo_a, new_elo_b)
        self.update_model_elo(model_a, new_elo_a, result)
        self.update_model_elo(model_b, new_elo_b, 1 - result)
```

### 6.2 카테고리별 Elo 업데이트

```python
def update_category_elo(self, match: HeadToHeadMatch):
    """
    카테고리별 Elo도 함께 업데이트
    """
    # 매치의 카테고리 정보
    stock = self.get_stock(match.stock_code)
    market_condition = self.get_market_condition(match.analysis_date)
    
    categories = [
        ('market', market_condition),
        ('sector', stock.sector),
        ('cap', stock.market_cap_category)
    ]
    
    for cat_type, cat_value in categories:
        # Model A 카테고리 Elo 업데이트
        self.update_single_category_elo(
            match.model_a_id, cat_type, cat_value, match.result
        )
        # Model B
        self.update_single_category_elo(
            match.model_b_id, cat_type, cat_value, 1 - match.result
        )
```

---

## 7. API 엔드포인트

### 7.1 리더보드 조회

```python
@router.get("/api/leaderboard")
async def get_leaderboard(
    category_type: Optional[str] = None,
    category_value: Optional[str] = None,
    limit: int = 10
):
    """
    리더보드 조회
    
    - 전체: /api/leaderboard
    - 카테고리별: /api/leaderboard?category_type=market&category_value=bull
    """
    pass


@router.get("/api/leaderboard/model/{model_id}")
async def get_model_profile(model_id: int):
    """모델 상세 프로필"""
    pass


@router.get("/api/leaderboard/history/{model_id}")
async def get_elo_history(
    model_id: int,
    days: int = 30
):
    """Elo 변화 히스토리"""
    pass


@router.get("/api/leaderboard/matches")
async def get_recent_matches(
    model_id: Optional[int] = None,
    limit: int = 20
):
    """최근 Head-to-Head 매치 기록"""
    pass
```

---

## 8. 대시보드 UI 구성

### 8.1 메인 리더보드

```
┌─────────────────────────────────────────────────────────────┐
│ 🏆 Model Leaderboard                        [Filter ▼]     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   #1  GPT-4o          ████████████████░░░░  1542 (+12)     │
│   #2  DeepSeek-V3     █████████████░░░░░░░  1498 (-8)      │
│   #3  Claude-3        ████████████░░░░░░░░  1456 (+3)      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 8.2 카테고리 탭

```
┌─────────────────────────────────────────────────────────────┐
│ [전체] [시장상황] [섹터] [시가총액]                          │
├─────────────────────────────────────────────────────────────┤
│ 시장상황별 Elo                                              │
│                                                             │
│ 강세장  │ GPT-4o (1580) > DeepSeek (1520) > Claude (1450)  │
│ 약세장  │ DeepSeek (1510) > GPT-4o (1480) > Claude (1445)  │
│ 보합장  │ Claude (1490) > GPT-4o (1485) > DeepSeek (1470)  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 8.3 Elo 트렌드 차트

```
Elo Rating Trend (30 days)

1600 ┤
     │        ╭──────GPT-4o
1500 ┤ ──────╯
     │    ╭────DeepSeek
1400 ┤───╯
     │ ──────────Claude
1300 ┼────────────────────────────────────────
     Day 1                               Day 30
```

---

## 9. 공정성 보장

### 9.1 편향 방지

| 편향 | 방지책 |
|------|--------|
| 샘플 편향 | 모든 종목에 대해 비교 (특정 종목 제외 X) |
| 시간 편향 | 일정 기간마다 Elo 리셋 옵션 |
| 난이도 편향 | 난이도 가중치 적용 (급등락 케이스 등) |

### 9.2 Elo 리셋 정책

```python
ELO_RESET_POLICY = {
    "enabled": True,
    "frequency": "quarterly",  # 분기별
    "reset_to": 1500,
    "soft_reset": True,  # 완전 리셋 대신 평균 수렴
    "soft_reset_factor": 0.5  # (current + 1500) / 2
}
```

---

*다음: 05-IMPLEMENTATION.md*
