# 퍼블릭 프리뷰 + 하루 3건 제한 기능

**작업 일자**: 2025-12-01
**작업자**: young
**관련 이슈**: #21
**PR**: #22
**커밋**: b0e2efc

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

비로그인 사용자도 서비스를 체험할 수 있도록 퍼블릭 접근을 허용하고, Freemium 모델을 적용하여 종목 상세 페이지는 하루 3건까지 무료로 조회할 수 있도록 했습니다.

| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| 대시보드 접근 | 로그인 필수 | 비로그인 허용 |
| 종목 목록 접근 | 로그인 필수 | 비로그인 허용 |
| 종목 상세 접근 | 로그인 필수 | 비로그인: 하루 3건, 로그인: 무제한 |
| 로그아웃 후 | 로그인 페이지 이동 | 대시보드 유지 (비회원 상태) |

---

## AS-IS (기존 상태)

### 문제점

1. **높은 진입 장벽**: 모든 페이지가 로그인 필수
   - 신규 사용자가 서비스 체험 불가
   - 회원가입 전 콘텐츠 확인 불가

2. **SEO 불리**: 검색 엔진 크롤링 불가
   - 모든 페이지가 로그인 벽 뒤에 숨겨짐

3. **로그아웃 시 UX**: 로그인 페이지로 강제 이동
   - 사용자가 보던 콘텐츠에서 이탈

### 관련 코드

```typescript
// frontend/middleware.ts - 기존
if (!token && !isPublicPath) {
  return NextResponse.redirect(new URL('/login', request.url));
}
// publicPaths: ['/login'] 만 허용
```

### 영향도

| 항목 | 내용 |
|------|------|
| **심각도** | Medium |
| **영향 범위** | 전체 사용자 경험, 신규 유입 |
| **발생 빈도** | 모든 비로그인 접근 |
| **영향받는 사용자** | 잠재 신규 사용자 |

---

## 변경 필요 사유

### 1. Freemium 모델 도입

- 무료 체험으로 서비스 가치 전달
- 유료 전환(회원가입) 유도
- 콘텐츠 미리보기로 신뢰도 구축

### 2. SEO 개선

- 대시보드, 종목 목록 페이지 크롤링 가능
- 검색 엔진 노출 증가 기대

### 3. 사용자 경험 개선

- 낮은 진입 장벽
- 로그아웃 후에도 콘텐츠 계속 이용 가능

---

## TO-BE (변경 후 상태)

### 핵심 개선사항

1. **퍼블릭 접근 허용**
   - `/` (대시보드): 누구나 접근 가능
   - `/stocks` (종목 목록): 누구나 접근 가능
   - `/stocks/[code]` (종목 상세): 조건부 접근

2. **하루 3건 제한**
   - localStorage 기반 조회 횟수 관리
   - 자정(00:00) 자동 초기화
   - 3건 초과 시 로그인 유도 모달 표시

3. **베타 안내 배너**
   - 실험적 프로젝트임을 안내
   - 세션 동안 닫기 상태 유지

4. **로그아웃 동작 변경**
   - 대시보드에 머무름 (비회원 상태로 전환)
   - 네비게이션에 로그인 버튼 표시

### Before/After 비교

| 항목 | 이전 (AS-IS) | 이후 (TO-BE) |
|------|-------------|------------|
| 대시보드 | 로그인 필수 | 누구나 접근 |
| 종목 목록 | 로그인 필수 | 누구나 접근 |
| 종목 상세 | 로그인 필수 | 비로그인 3건/일, 로그인 무제한 |
| 로그아웃 후 | 로그인 페이지 | 대시보드 유지 |
| 안내 배너 | 없음 | 베타 프로젝트 안내 |

---

## 변경 사항 상세

### 1. 주요 파일 변경

| 파일 | 변경 내용 |
|------|----------|
| `frontend/middleware.ts` | 퍼블릭 경로 확장 |
| `frontend/app/contexts/ViewLimitContext.tsx` | 조회 횟수 관리 Context (신규) |
| `frontend/app/components/ViewLimitBanner.tsx` | 조회 현황 배너 (신규) |
| `frontend/app/components/DonationModal.tsx` | 로그인 유도 모달 (신규) |
| `frontend/app/components/BetaNoticeBanner.tsx` | 베타 안내 배너 (신규) |
| `frontend/app/components/Navigation.tsx` | 로그아웃 동작, 로그인 버튼 |
| `frontend/app/components/LayoutWrapper.tsx` | 배너 통합 |
| `frontend/app/stocks/[stockCode]/page.tsx` | 조회 제한 통합 |
| `frontend/next.config.ts` | devIndicators 비활성화 |
| `backend/api/dashboard.py` | 급등/급락 DB fallback |

### 2. 코드 비교

#### 신규 파일: `frontend/app/contexts/ViewLimitContext.tsx`

```typescript
"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";

interface ViewLimitContextType {
  dailyViews: number;
  maxDailyViews: number;
  remainingViews: number;
  canView: boolean;
  viewedStocks: string[];
  recordView: (stockCode: string) => boolean;
  hasViewedStock: (stockCode: string) => boolean;
}

// localStorage 기반 조회 횟수 관리
// 날짜 키: 'stockViewCount_YYYY-MM-DD'
// 종목 키: 'stockViewCount_YYYY-MM-DD_stocks'
```

**핵심 기능**:
- `recordView(stockCode)`: 조회 기록 및 가능 여부 반환
- `hasViewedStock(stockCode)`: 이미 본 종목인지 확인
- `remainingViews`: 남은 조회 횟수
- 날짜 변경 시 자동 초기화

#### 신규 파일: `frontend/app/components/ViewLimitBanner.tsx`

```tsx
// 비로그인 사용자에게만 표시
// "오늘 N/3 종목 조회 완료" 형태로 진행 상황 표시
// 로그인하면 무제한 이용 가능 안내
```

#### 신규 파일: `frontend/app/components/DonationModal.tsx`

```tsx
// 3건 초과 시 표시되는 모달
// "무료 조회를 모두 사용했어요" 메시지
// 로그인 버튼 제공
// 내일 초기화 안내
```

#### 신규 파일: `frontend/app/components/BetaNoticeBanner.tsx`

```tsx
// 실험적 프로젝트 안내 배너
// sessionStorage로 닫기 상태 유지
// FlaskConical 아이콘 사용
```

#### 변경 파일: `frontend/middleware.ts`

**Before (AS-IS)**:
```typescript
const publicPaths = ['/login'];
```

**After (TO-BE)**:
```typescript
const publicPaths = [
  '/login',
  '/',           // 대시보드
  '/stocks',     // 종목 목록
];

// 종목 상세는 middleware에서 허용, 컴포넌트에서 제한
const publicPatterns = [
  /^\/stocks\/[^/]+$/,  // /stocks/005930 등
];
```

#### 변경 파일: `frontend/app/components/Navigation.tsx`

**Before (AS-IS)**:
```typescript
const handleLogout = async () => {
  await logout();
  router.push("/login");  // 로그인 페이지로 이동
};
```

**After (TO-BE)**:
```typescript
const handleLogout = async () => {
  await logout();
  router.push("/");  // 대시보드 유지
};

// 비로그인 시 로그인 버튼 표시
{user ? (
  <button onClick={handleLogout}>로그아웃</button>
) : (
  <Link href="/login">로그인</Link>
)}
```

#### 변경 파일: `backend/api/dashboard.py`

**신규 함수 추가**:
```python
def get_top_movers_from_db(db: Session, direction: str = "gainers", limit: int = 5):
    """
    DB에서 급등/급락 종목 조회 (KIS API fallback용)
    주말/휴장일에 KIS API가 빈 응답을 반환할 때 사용
    """
    # StockCurrentPrice 테이블의 prdy_ctrt(전일대비율) 사용
    # 최신 데이터만 추출하는 서브쿼리 사용
```

**Fallback 로직**:
```python
# get_market_momentum() 내부
if not top_gainers:
    logger.info("KIS API 급등 데이터 없음 - DB fallback 사용")
    top_gainers = get_top_movers_from_db(db, "gainers", 5)
if not top_losers:
    logger.info("KIS API 급락 데이터 없음 - DB fallback 사용")
    top_losers = get_top_movers_from_db(db, "losers", 5)
```

---

## 테스트 결과

### 1. 퍼블릭 접근 테스트

| 페이지 | 비로그인 접근 | 결과 |
|--------|-------------|------|
| `/` (대시보드) | 허용 | ✅ 정상 |
| `/stocks` | 허용 | ✅ 정상 |
| `/stocks/005930` | 조건부 허용 | ✅ 3건까지 허용 |
| `/predictions` | 차단 | ✅ 로그인 리다이렉트 |

### 2. 조회 제한 테스트

- [x] 첫 번째 종목 조회: 성공, 카운트 1/3
- [x] 두 번째 종목 조회: 성공, 카운트 2/3
- [x] 세 번째 종목 조회: 성공, 카운트 3/3
- [x] 네 번째 종목 조회: 모달 표시, 차단
- [x] 이미 본 종목 재조회: 카운트 증가 없이 허용

### 3. 배너/모달 테스트

- [x] 베타 안내 배너 표시
- [x] 베타 배너 닫기 → 세션 동안 유지
- [x] 조회 현황 배너 표시 (비로그인만)
- [x] 로그인 유도 모달 표시 (3건 초과 시)

### 4. 로그아웃 테스트

- [x] 로그아웃 후 대시보드 유지
- [x] 네비게이션에 로그인 버튼 표시
- [x] 비회원 상태로 3건 제한 적용

### 5. 급등/급락 DB fallback 테스트

- [x] KIS API 정상 시: API 데이터 사용
- [x] KIS API 빈 응답 시: DB fallback 사용
- [x] 주말에도 데이터 표시 확인

---

## 사용 방법

### 1. 조회 제한 흐름

```
비로그인 사용자 → 대시보드 접근 (OK)
                → 종목 목록 접근 (OK)
                → 종목 상세 1 접근 (OK, 1/3)
                → 종목 상세 2 접근 (OK, 2/3)
                → 종목 상세 3 접근 (OK, 3/3)
                → 종목 상세 4 접근 (차단, 모달)
                → 로그인 클릭 → 로그인 페이지
                → 로그인 완료 → 무제한 이용
```

### 2. 조회 초기화

- **자동**: 매일 자정(00:00) 브라우저 로컬 시간 기준
- **수동**: localStorage에서 `stockViewCount_*` 키 삭제

### 3. 설정 변경

```typescript
// frontend/app/contexts/ViewLimitContext.tsx
const MAX_DAILY_VIEWS = 3;  // 하루 최대 조회 수 변경
```

---

## 참고 사항

### 1. 변경 요약

| 항목 | 변경 내용 |
|------|----------|
| 퍼블릭 접근 | 대시보드, 종목 목록 허용 |
| 조회 제한 | 비로그인 3건/일 |
| 저장소 | localStorage (브라우저 기반) |
| 초기화 | 자정 자동 초기화 |
| Fallback | KIS API → DB (주말/휴장) |

### 2. 주의 사항

1. **localStorage 한계**: 브라우저/디바이스별 별도 카운트
2. **우회 가능**: 시크릿 모드, localStorage 삭제로 우회 가능
3. **서버 검증 없음**: 현재는 클라이언트 측 제한만 적용

### 3. 향후 계획

- 서버 측 조회 제한 (IP 기반) 검토
- 조회 횟수 증가 (5건, 10건) 검토
- 유료 플랜 도입 시 제한 해제 기능

### 4. 관련 파일

| 파일 | 역할 |
|------|------|
| `frontend/middleware.ts` | 퍼블릭 경로 설정 |
| `frontend/app/contexts/ViewLimitContext.tsx` | 조회 제한 상태 관리 |
| `frontend/app/components/ViewLimitBanner.tsx` | 조회 현황 배너 |
| `frontend/app/components/DonationModal.tsx` | 로그인 유도 모달 |
| `frontend/app/components/BetaNoticeBanner.tsx` | 베타 안내 배너 |
| `backend/api/dashboard.py` | 급등/급락 DB fallback |

---

## 변경 이력

| 날짜 | 버전 | 변경 내용 |
|------|------|----------|
| 2025-12-01 | 1.0.0 | 퍼블릭 프리뷰 + 하루 3건 제한 구현 |

---

**작성일**: 2025-12-01
**최종 수정일**: 2025-12-01
**작성자**: young
