# Frontend View Models & State Surfaces

_Source: `frontend/app/` 디렉터리 기준 (2025-12-01 업데이트)_

## Context API (전역 상태)

### AuthContext (`contexts/AuthContext.tsx`)
인증 상태 관리 컨텍스트:

```typescript
interface User {
  id: number;
  email: string;
  nickname: string;
  role: "user" | "admin";
  is_active: boolean;
  expired_date?: string;              // 구독 만료일
  report_update_enabled: boolean;     // 리포트 업데이트 권한
  report_update_quota: number;        // 리포트 업데이트 총 할당 횟수
  report_update_used: number;         // 리포트 업데이트 사용 횟수
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
}
```

### ViewLimitContext (`contexts/ViewLimitContext.tsx`)
비로그인 사용자 일일 조회 제한 (Freemium 모델):

```typescript
interface ViewLimitContextType {
  remainingViews: number;       // 남은 무료 조회 횟수
  viewedCount: number;          // 오늘 조회한 종목 수
  dailyLimit: number;           // 일일 제한 (기본 3)
  isLimitReached: boolean;      // 제한 도달 여부
  canViewStock: (stockCode: string) => boolean;
  recordView: (stockCode: string) => boolean;
  showDonationModal: boolean;
  closeDonationModal: () => void;
  openDonationModal: () => void;
}
```

**동작 방식**:
- `localStorage` 키: `azak_view_limit`
- 날짜가 바뀌면 자동 리셋 (YYYY-MM-DD 기준)
- 이미 본 종목은 다시 봐도 카운터 증가 안 함
- 로그인 사용자는 제한 없음

## API 호출 패턴

직접 `fetch` 사용 (React Query 미사용):

| 기능 | 엔드포인트 | 호출 위치 |
| --- | --- | --- |
| 로그인 | `POST /api/auth/login` | `AuthContext` |
| 로그아웃 | `POST /api/auth/logout` | `AuthContext` |
| 인증 확인 | `GET /api/auth/check` | `AuthContext` |
| 종목 목록 | `GET /api/stocks` | `stocks/page.tsx` |
| 종목 상세 | `GET /api/stocks/{stockCode}` | `stocks/[stockCode]/page.tsx` |
| 예측 목록 | `GET /api/predictions` | `predictions/page.tsx` |
| 모델 목록 | `GET /api/models` | `models/page.tsx` |
| A/B 테스트 결과 | `GET /api/ab-test` | `ab-test/page.tsx` |
| A/B 설정 | `GET/PUT /api/ab-config` | `ab-config/page.tsx` |
| 통계 | `GET /api/statistics` | `page.tsx` (대시보드) |
| 공개 프리뷰 | `GET /api/public/{linkId}` | `public/[linkId]/page.tsx` |

## State Management

- **Context API**: 전역 상태 (AuthContext, ViewLimitContext)
- **Component State**: 로컬 상태 (useState, useEffect)
- **localStorage**: 조회 제한 데이터 (`azak_view_limit`)
- **Cookies**: 세션 인증 (HttpOnly, 서버 관리)

## 주요 컴포넌트 인터페이스

### PredictionStatusBanner
```typescript
interface Props {
  statistics: {
    total_predictions: number;
    correct_predictions: number;
    accuracy: number;
  };
}
```

### StockPerformanceTable
```typescript
interface Props {
  evaluations: Array<{
    stock_code: string;
    stock_name: string;
    accuracy_score: number;
    direction_score: number;
    final_score: number;
  }>;
}
```

### StockChart (Recharts)
```typescript
interface PriceData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}
```

## 페이지별 데이터 흐름

### 인증 필요 페이지
```
LayoutWrapper → AuthProvider → ProtectedRoute → Page
```

### 공개 프리뷰 페이지 (`/preview/*`)
```
LayoutWrapper → AuthProvider → ViewLimitProvider → Page
  → canViewStock() 체크 → recordView() 기록 → 제한 도달 시 DonationModal
```

### 공개 링크 페이지 (`/public/[linkId]`)
```
Page → fetch(/api/public/{linkId}) → UUID 검증 → 종목 데이터 표시
```

## 관련 문서

- [백엔드 데이터 모델](./models-backend.md) - API 응답 스키마
- [라우팅 & 페이지 구조](../architecture/frontend/routing-pages.md) - 전체 라우팅
- [프론트엔드 개요](../architecture/frontend/overview.md) - 아키텍처
