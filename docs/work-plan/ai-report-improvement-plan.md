# AI 투자 리포트 가독성 개선 및 임팩트 강화 계획서

## 1. 개요
현재 종목 상세 페이지에서 제공되는 AI 모델 리포트가 긴 줄글 형태로 나열되어 있어, 특히 모바일 환경에서 가독성이 현저히 떨어지고 핵심 투자 시그널을 파악하기 어렵습니다. 본 계획은 프롬프트 엔지니어링의 고도화와 UI/UX 리뉴얼을 통해 사용자에게 임팩트 있는 투자 인사이트를 제공하는 것을 목적으로 합니다.

## 2. 주요 목적
- **가독성 혁신**: 벽처럼 느껴지는 텍스트를 배제하고, 스캔 가능한 구조로 개편.
- **임팩트 강화**: 단순 현상 나열이 아닌, 데이터 기반의 결정적 투자 시그널 강조.
- **모바일 최적화**: 좁은 화면에서도 10초 이내에 핵심 결론을 파악할 수 있는 레이아웃 구축.

## 3. 핵심 전략 및 구현 방안

### 3.1. 백엔드: 데이터 기반 프롬프트 엔지니어링
- **신호 중심의 요약**:
    - AI에게 KIS 실시간 데이터(수급, 호가)와 기술적 지표(RSI, 이평선)를 결합하여 분석하도록 지시.
    - 예: "외국인 매수세 유입 + RSI 과매도 구간" 등 복합적인 근거 제시.
- **출력 형식의 구조화**:
    - 모든 문장은 20자 내외의 **단문**으로 제한.
    - **글머리 기호(-)**와 핵심 수치에 대한 **굵은 글씨(Bold)** 사용 강제.
    - 이모지를 활용하여 섹션별 가독성 증대.
- **액션 플랜 제시**:
    - "상승 예상" 대신 "A 저항선 돌파 시 추가 매수 유효" 등 구체적인 조건부 시나리오 요청.

### 3.2. 프론트엔드: 시각적 위계 중심의 UI 리뉴얼
- **임팩트 섹션 (Hero 섹션)**:
    - 리포트 최상단에 가장 중요한 '종합 의견'과 '최종 추천'을 시각적으로 강조하여 배치.
- **마크다운 기반의 정밀 렌더링**:
    - `react-markdown`을 도입하여 구조화된 텍스트를 세련된 타이포그래피로 표현.
    - 텍스트 내 주요 수치와 목표가를 배지(Badge) 또는 별도 스타일로 시각화.
- **모바일 UX 최적화**:
    - 충분한 행간과 문단 간격을 확보하여 시각적 피로도 감소.
    - 카드 레이아웃의 여백과 그림자를 활용하여 정보의 덩어리(Chunk)를 명확히 구분.

## 4. 실행 로드맵
1.  **데이터 재정의**: AI가 활용할 핵심 시장 데이터 속성 선별.
2.  **프롬프트 개발**: 단문 위주의 임팩트 있는 응답을 생성하는 신규 지시문 작성 및 테스트.
3.  **UI 구현**: 마크다운 렌더러 기반의 모바일 최적화 리포트 레이아웃 개발.
4.  **최종 검증**: 기존 리포트 대비 정보 전달력 및 가독성 비교 테스트.

## 5. 기대 효과
- 사용자의 리포트 체류 시간 및 정보 습득 효율성 증대.
- 단순 정보 제공을 넘어선 서비스의 투자 보조 도구로서의 신뢰도 향상.

---

## 6. 검토 결과 및 보완 사항 (2024-12-21 추가)

### 6.1. 현재 코드 분석 결과

현재 시스템 구조 분석 결과, 다음과 같은 구현 현황이 확인됨:

**백엔드 (`backend/llm/investment_report.py`)**:
- 프롬프트가 이미 JSON 구조화된 응답을 요청하고 있음
- 기술적 지표, KIS 실시간 데이터, 패턴 분석 등 다양한 데이터 소스 활용 중
- 하지만 **출력 텍스트 자체가 구조화되어 있지 않음** (각 필드가 긴 문장 형태)

**프론트엔드 (`frontend/app/components/StockDetailView.tsx`)**:
- 이미 카드 기반 레이아웃과 색상 코딩 적용됨
- 그러나 **마크다운 렌더링 미적용** - 텍스트가 단순 문자열로 표시됨
- 핵심 수치가 텍스트에 묻혀 있어 시각적 강조 부재

---

### 6.2. 프롬프트 엔지니어링 보완 사항

#### 6.2.1. 현재 프롬프트의 문제점
```
현재: "overall_summary": "현재 시점에서 이 종목에 대한 전체적인 판단 (2-3문장, 핵심만)"
결과: "삼성전자는 현재 외국인 매수세가 유입되고 있으며 기술적으로 MA20을 상향 돌파한 상태입니다. RSI가 45수준으로 중립 구간에 위치하고 있어..."
```
→ **문제**: 여전히 긴 문장, 핵심 수치 강조 없음, 스캔 불가능한 구조

#### 6.2.2. 개선된 프롬프트 명세 (구체화)

**A. 출력 형식 강제 규칙 추가**
```json
{
  "overall_summary": {
    "headline": "한 줄 핵심 결론 (15자 이내)",
    "signal": "🟢매수 | 🟡관망 | 🔴매도",
    "key_points": [
      "- **외국인 3일 연속 매수** (+523억)",
      "- RSI 45 → 중립, 추가 상승 여력",
      "- 저항선 72,000원 돌파 시 목표가 상향"
    ]
  }
}
```

**B. 시나리오별 출력 형식 표준화**
```json
{
  "short_term_scenario": {
    "outlook": "상승 | 하락 | 횡보",
    "confidence": "높음 | 중간 | 낮음",
    "entry_point": "68,500원 이하 분할 매수",
    "target": "72,000원 (+5.1%)",
    "stop_loss": "66,000원 (-3.6%)",
    "key_trigger": "외국인 매수세 지속 + MA5 지지 확인"
  }
}
```

**C. 리스크/기회 요인 구조화**
```json
{
  "risk_factors": [
    {
      "factor": "반도체 업황 불확실성",
      "impact": "높음",
      "probability": "40%",
      "hedge": "분할 매수로 리스크 분산"
    }
  ]
}
```

#### 6.2.3. 추가해야 할 프롬프트 지시문

```
**출력 스타일 강제 규칙**:
1. 모든 수치는 **굵게** 표시: **72,000원**, **+5.2%**, **523억**
2. 각 포인트는 반드시 글머리 기호(-)로 시작
3. 한 문장은 최대 25자, 초과 시 줄바꿈
4. 감정적 표현 금지: "기대됩니다", "우려됩니다" → "예상", "가능성"
5. 조건부 시나리오 필수: "~할 경우 ~예상" 형식
6. 시그널 이모지 필수 사용:
   - 🟢 긍정/매수 신호
   - 🟡 중립/관망 신호
   - 🔴 부정/매도 신호
   - 📈 상승 추세
   - 📉 하락 추세
   - ⚠️ 리스크 경고
```

---

### 6.3. 프론트엔드 구현 보완 사항

#### 6.3.1. 마크다운 렌더러 도입 상세 명세

**필요 라이브러리**:
```bash
npm install react-markdown remark-gfm
```

**커스텀 컴포넌트 매핑**:
```tsx
const markdownComponents = {
  strong: ({ children }) => (
    <span className="font-bold text-accent-primary">{children}</span>
  ),
  li: ({ children }) => (
    <li className="flex items-start gap-2 mb-1">
      <span className="text-accent-secondary">•</span>
      {children}
    </li>
  ),
  // 수치 자동 감지 및 배지화
}
```

#### 6.3.2. 임팩트 Hero 섹션 신규 디자인

```
┌─────────────────────────────────────────┐
│  🟢 매수 추천                    신뢰도: 높음  │
│  ─────────────────────────────────────  │
│  "외국인 매수세 유입, 기술적 반등 시작"      │
│                                         │
│  목표가: **72,000원** (+5.1%)            │
│  손절가: **66,000원** (-3.6%)            │
│                                         │
│  [📈 상세 분석 보기]                      │
└─────────────────────────────────────────┘
```

#### 6.3.3. 수치 자동 강조 로직

프론트엔드에서 텍스트 내 수치를 자동 감지하여 배지로 변환:
```tsx
const highlightNumbers = (text: string) => {
  return text.replace(
    /(\d{1,3}(,\d{3})*원|\+?\d+(\.\d+)?%)/g,
    '<Badge>$1</Badge>'
  );
};
```

---

### 6.4. 데이터 구조 변경 필요 사항

#### 6.4.1. StockAnalysisSummary 모델 확장

현재 `overall_summary`, `short_term_scenario` 등이 단순 문자열인데,
JSON 구조로 변경하여 세분화된 데이터 저장 필요:

```python
# 기존
overall_summary: str

# 변경 제안
overall_summary: JSON  # {"headline": "...", "signal": "...", "key_points": [...]}
```

또는 **하위 호환성 유지**를 위해 별도 필드 추가:
```python
overall_summary: str  # 기존 유지 (레거시 호환)
overall_summary_structured: JSON  # 신규 구조화 데이터
```

#### 6.4.2. 가격 목표 확장

```python
# 기존
short_term_target: float

# 변경 제안
price_targets: JSON = {
  "short_term": {
    "target": 72000,
    "support": 66000,
    "resistance": 74000,
    "expected_return": 5.1,
    "risk_return_ratio": 1.4
  }
}
```

---

### 6.5. 실행 우선순위 재정의

| 순위 | 작업 | 영향도 | 난이도 | 예상 파일 변경 |
|------|------|--------|--------|----------------|
| 1 | 프롬프트 출력 형식 강제 규칙 추가 | 높음 | 낮음 | `investment_report.py` |
| 2 | 프론트엔드 마크다운 렌더러 적용 | 높음 | 중간 | `StockDetailView.tsx` |
| 3 | Hero 섹션 UI 리디자인 | 중간 | 중간 | `StockDetailView.tsx` |
| 4 | 수치 자동 강조 로직 구현 | 중간 | 낮음 | 공통 유틸리티 |
| 5 | 데이터 모델 구조화 | 낮음 | 높음 | `stock_analysis.py`, 마이그레이션 |

---

### 6.6. 추가 고려사항

#### 6.6.1. A/B 테스트 활용
현재 `dual_generate_report()` 함수가 존재하므로, 새 프롬프트 형식을 Model B로 배포하여 기존 대비 효과 측정 가능.

#### 6.6.2. 토큰 사용량 분석 (수정됨)
**결론: 구조화 시 토큰 30~50% 절감 예상**

| 필드 | 현재 (긴 문장) | 개선 후 (구조화) |
|------|---------------|-----------------|
| overall_summary | ~200 토큰 | ~100 토큰 |
| short_term_scenario | ~180 | ~90 |
| medium_term_scenario | ~180 | ~90 |
| long_term_scenario | ~150 | ~80 |
| risk/opportunity | ~240 | ~120 |
| recommendation | ~80 | ~50 |
| **총합** | **~1,030** | **~530** |

절감 이유:
- 중복 어미 제거 ("~입니다", "현재", "삼성전자는")
- JSON key가 문맥 제공 → 설명 불필요
- 키워드 중심: "외국인 매수세 유입 중" → "외국인 +523억"

#### 6.6.3. 모바일 반응형 테스트
현재 그리드가 `md:grid-cols-3`으로 설정됨. 태블릿(sm~md) 구간에서의 레이아웃 검토 필요.

#### 6.6.4. 접근성 (a11y)
이모지 사용 시 스크린 리더 호환성 고려. `aria-label` 추가 권장.

---

### 6.7. 키 이름 변경 시 영향 범위 분석 (중요)

키 이름을 변경할 경우, 다음 파일들이 **모두 동시에 수정**되어야 함.

#### 6.7.1. 영향받는 파일 목록

**백엔드 (5개 파일)**:
| 파일 | 역할 | 수정 필요 라인 |
|------|------|---------------|
| `backend/db/models/stock_analysis.py` | DB 컬럼 정의 | 45-51, 64-69 |
| `backend/llm/investment_report.py` | 프롬프트 & JSON 파싱 | 106-114, 492-499, 994-1008 |
| `backend/services/stock_analysis_service.py` | DB 저장 & API 변환 | 276-298, 971-998, 1040-1046 |
| `backend/api/evaluations.py` | 평가 API 응답 | 53-57 |
| `backend/api/stocks.py` | 종목 API 응답 | 54-60 |

**프론트엔드 (4개 파일)**:
| 파일 | 역할 | 수정 필요 라인 |
|------|------|---------------|
| `frontend/app/stocks/[stockCode]/page.tsx` | 타입 정의 | 80-93, 95-104 |
| `frontend/app/components/StockDetailView.tsx` | 렌더링 | 71-82, 135-150 |
| `frontend/app/components/StockChart.tsx` | 차트 타입 | 31-50 |
| `frontend/app/admin/evaluations/page.tsx` | 평가 페이지 | 19-23 |

#### 6.7.2. 현재 키 구조 (변경 불가 권장)

```
DB 컬럼명 (snake_case)     →  API 응답 (snake_case)  →  프론트 타입 (snake_case)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
overall_summary            →  overall_summary        →  overall_summary
short_term_scenario        →  short_term_scenario    →  short_term_scenario
medium_term_scenario       →  medium_term_scenario   →  medium_term_scenario
long_term_scenario         →  long_term_scenario     →  long_term_scenario
risk_factors               →  risk_factors           →  risk_factors
opportunity_factors        →  opportunity_factors    →  opportunity_factors
recommendation             →  recommendation         →  recommendation
short_term_target_price    →  price_targets.short_term_target  →  short_term_target_price
```

#### 6.7.3. 권장 전략: 같은 테이블 + 신규 필드 추가 (최종 결정)

**차트 과거 데이터 사용 현황 분석**:

차트 (`StockChart.tsx`)에서 과거 리포트를 다음 용도로 사용:
1. **마커/라인 표시**: `target_price` 필드들 (숫자) → 구조 변경 영향 없음
2. **팝업 텍스트**: `overall_summary`, `recommendation` 등 → 파싱 분기로 해결

**결론: 테이블 분리 불필요**

| 비교 | 테이블 분리 | 신규 필드 추가 (권장) |
|------|------------|---------------------|
| 기존 데이터 보존 | ✅ | ✅ |
| 조회 복잡도 | 높음 (UNION, 라우팅) | 낮음 (단일 쿼리) |
| 마이그레이션 | 대규모 | 최소 (ALTER TABLE) |
| 히스토리 조회 | 복잡 | 단순 |

**구현 방법**:

```python
# backend/db/models/stock_analysis.py

class StockAnalysisSummary(Base):
    # 기존 필드 (100% 보존)
    overall_summary = Column(Text)           # "삼성전자는 현재..."
    short_term_scenario = Column(Text)
    medium_term_scenario = Column(Text)
    long_term_scenario = Column(Text)

    # 신규 필드 추가 (nullable)
    overall_summary_structured = Column(JSON)     # {"headline": "...", "signal": "🟢", ...}
    short_term_structured = Column(JSON)
    medium_term_structured = Column(JSON)
    long_term_structured = Column(JSON)
```

**백엔드 API 응답 로직**:
```python
# backend/api/stocks.py - get_analysis_reports()

result.append({
    # structured 있으면 우선, 없으면 기존 필드 반환
    "overall_summary": report.overall_summary_structured or report.overall_summary,
    "short_term_scenario": report.short_term_structured or report.short_term_scenario,
    # ...
})
```

**프론트엔드 파싱 로직**:
```typescript
// 타입 정의
type SummaryContent = string | {
  headline: string;
  signal: string;
  key_points: string[];
};

// 렌더링 분기
const renderSummary = (content: SummaryContent) => {
  if (typeof content === 'string') {
    // 기존 포맷 (레거시)
    return <p>{content}</p>;
  }
  // 신규 포맷 (구조화)
  return (
    <div>
      <h3>{content.signal} {content.headline}</h3>
      <ul>
        {content.key_points.map((point, i) => (
          <li key={i}><Markdown>{point}</Markdown></li>
        ))}
      </ul>
    </div>
  );
};
```

**데이터 저장 전략**:
| 시점 | overall_summary (기존) | overall_summary_structured (신규) |
|------|----------------------|----------------------------------|
| 기존 데이터 | "삼성전자는..." | null |
| 신규 데이터 | "삼성전자는..." (호환용) | {"headline": "...", ...} |

→ 신규 데이터도 기존 필드에 평문 요약을 함께 저장하면 **완전한 하위 호환** 보장

#### 6.7.4. 데이터 흐름 검증 체크리스트

- [ ] DB 마이그레이션: `*_structured` 컬럼 4개 추가 (ALTER TABLE)
- [ ] 기존 데이터 확인: structured = null인 경우 기존 필드로 폴백
- [ ] 백엔드 API: 우선순위 로직 적용 (structured > legacy)
- [ ] 프론트엔드 타입: union type 적용 (`string | StructuredSummary`)
- [ ] 차트 호환성: target_price 필드 변경 없음 확인
- [ ] 에러 핸들링: JSON 파싱 실패 시 문자열로 폴백
