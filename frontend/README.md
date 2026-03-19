# AZAK Frontend

AZAK 프론트엔드는 Next.js App Router 기반의 주식 분석 대시보드입니다. 공개 대시보드, 종목/평가 화면, 관리자 전용 운영 화면, A/B 테스트 및 프리뷰 화면을 하나의 애플리케이션에서 제공합니다.

## 기술 스택

- Next.js 16
- React 19
- TypeScript 5
- Tailwind CSS 3
- Radix UI
- TanStack React Query
- Recharts
- Framer Motion

## 디렉토리 구조

```text
frontend/
├── app/
│   ├── page.tsx                    # 메인 대시보드
│   ├── stocks/                     # 종목 목록/상세
│   ├── evaluations/                # 모델 평가 리더보드 및 종목별 상세
│   ├── predictions/                # 예측 이력
│   ├── models/                     # 모델 관리
│   ├── ab-config/                  # A/B 테스트 설정
│   ├── ab-test/                    # A/B 테스트 실행 화면
│   ├── admin/                      # 관리자 대시보드, 종목/평가/사용자 관리
│   ├── preview/                    # 토큰 기반 프리뷰 페이지
│   ├── public/[linkId]/            # 공개 링크 기반 프리뷰
│   ├── api/                        # 일부 서버 프록시/집계용 Route Handler
│   ├── components/                 # 앱 전용 레이아웃 및 도메인 컴포넌트
│   ├── contexts/                   # 인증, 무료 조회 제한 컨텍스트
│   ├── layout.tsx                  # 전역 레이아웃 및 Provider 구성
│   └── globals.css                 # 전역 스타일
├── components/ui/                  # 재사용 UI 프리미티브
├── lib/utils.ts                    # 공통 유틸리티
├── middleware.ts                   # 인증/프리뷰 접근 제어
├── next.config.ts                  # /api 리라이트 설정
├── tailwind.config.ts              # 디자인 토큰 및 Tailwind 확장
└── package.json
```

## 주요 화면 구성

- `/`: 실시간 마켓 모멘텀 대시보드
- `/stocks`, `/stocks/[stockCode]`: 종목 목록 및 상세 분석
- `/evaluations`, `/evaluations/stocks/[code]`: 모델 평가 리더보드와 종목별 성과
- `/predictions`: 예측 이력
- `/models`, `/ab-config`, `/ab-test`: 모델 및 실험 운영 화면
- `/admin/*`: 관리자 전용 대시보드, 종목/평가/사용자 관리
- `/preview/*`, `/public/[linkId]`: 인증 우회 프리뷰/공개 링크 페이지

## 컴포넌트 구조

### 전역 레이아웃

- `app/layout.tsx`
  - `AuthProvider`
  - `ViewLimitProvider`
  - `LayoutWrapper`
  - `DonationModal`

### 앱 전용 컴포넌트

- `app/components/Sidebar.tsx`: 공개/인증/관리자 상태에 따라 내비게이션 노출
- `app/components/LayoutWrapper.tsx`: 사이드바, 상단 배너, 푸터 조합
- `app/components/StockDetailView.tsx`, `StockChart.tsx`: 종목 상세 시각화
- `app/components/evaluations/*`: 평가 차트와 테이블
- `app/components/ui/*`: 마크다운 렌더러, AI 분석 텍스트 등 앱 특화 UI

### 공통 UI 프리미티브

- `components/ui/*`: button, card, input, tabs, badge, skeleton
- Radix UI와 `tailwind-merge`, `class-variance-authority` 조합으로 스타일링

## 인증 및 접근 제어

- `middleware.ts`가 대부분의 경로에서 인증 여부를 검사합니다.
- 공개 경로:
  - `/`
  - `/stocks`, `/stocks/[stockCode]`
  - `/evaluations`, `/evaluations/*`
  - `/public/*`
- 프리뷰 경로 `/preview/*` 는 `PREVIEW_TOKEN` 검증으로 접근합니다.
- 인증 세션 쿠키 이름은 `azak_session` 입니다.
- `AuthContext`는 `/api/auth/login`, `/api/auth/logout`, `/api/auth/check` 를 사용해 쿠키 기반 인증 상태를 관리합니다.

## 데이터 흐름

- 대부분의 클라이언트 요청은 `/api/*` 로 호출됩니다.
- `next.config.ts` 에서 `/api/:path*` 를 `http://127.0.0.1:8000/api/:path*` 로 리라이트합니다.
- 일부 경로는 `app/api/*` Route Handler 가 직접 백엔드 호출을 감싸거나 응답 형태를 조정합니다.
  - 예: 평가 데이터 프록시, 강제 리포트 갱신
- 클라이언트와 서버 경로가 혼재하므로 새 API를 추가할 때는 다음 중 하나를 선택해야 합니다.
  - 단순 프록시: 리라이트 사용
  - 서버 측 제어 필요: `app/api/*` Route Handler 추가

## 상태 관리

- 인증 상태: `app/contexts/AuthContext.tsx`
- 비로그인 사용자의 일일 종목 조회 제한: `app/contexts/ViewLimitContext.tsx`
  - 로컬 스토리지 키: `azak_view_limit`
  - 하루 무료 조회 제한: 3건
- 서버 상태 캐싱 라이브러리로 TanStack React Query가 설치되어 있습니다.

## 환경 설정

### 요구 사항

- Node.js 20 이상
- npm 10 이상
- 백엔드 API 서버 실행 중 (`http://127.0.0.1:8000` 기준)

### 주요 환경 변수

- `PREVIEW_TOKEN`: `/preview/*` 경로 접근 토큰
- `NEXT_PUBLIC_API_URL`: 일부 Route Handler 가 사용할 백엔드 기본 주소
- `BACKEND_URL`: 서버 사이드 프록시에서 사용할 백엔드 주소

프로젝트 루트의 `.env.example` 또는 실제 배포 환경 설정과 함께 값을 맞춰야 합니다.

## 실행 방법

### 의존성 설치

```bash
cd frontend
npm install
```

### 개발 서버 실행

```bash
npm run dev
```

- 기본 포트: `3030`
- 주소: `http://localhost:3030`

### 프로덕션 빌드

```bash
npm run build
npm run start
```

### 린트

```bash
npm run lint
```

## 스타일링 메모

- Tailwind 설정은 `tailwind.config.ts` 에 있습니다.
- 전역 색상, 반경, 모델/시그널 색상은 CSS 변수 기반으로 확장되어 있습니다.
- 폰트는 `Outfit`, `Inter` 를 `next/font` 로 로드합니다.

## 개발 시 참고 사항

- 공개 페이지와 인증 페이지가 함께 존재하므로, 새 라우트 추가 시 `middleware.ts` 의 공개 경로 여부를 먼저 판단해야 합니다.
- `/api/*` 경로는 리라이트와 Route Handler 가 동시에 사용되므로 충돌 여부를 확인해야 합니다.
- 프리뷰/공개 링크 기능은 일반 인증 흐름과 별도로 동작하므로 접근 정책 변경 시 함께 검토해야 합니다.
