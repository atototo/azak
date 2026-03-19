# Frontend

AZAK의 프론트엔드는 Next.js App Router 기반 대시보드 애플리케이션입니다. 시장 모멘텀, 종목별 분석, 예측 히스토리, 모델 평가, 관리자 화면을 웹에서 제공하며 백엔드 FastAPI 서버와 `/api/*` 프록시로 통신합니다.

## 개요

- 프레임워크: Next.js 16, React 19, TypeScript
- UI: Tailwind CSS, Radix UI, Lucide React, Framer Motion
- 데이터 시각화: Recharts
- 상태 관리: TanStack React Query, React Context
- 개발 포트: `3030`
- 백엔드 프록시 기본값: `http://127.0.0.1:8000`

루트 레이아웃에서는 `AuthProvider`, `ViewLimitProvider`, `LayoutWrapper`, `DonationModal`을 공통으로 적용합니다. 공개 페이지와 인증이 필요한 페이지를 `middleware.ts`에서 구분하며, 프리뷰 URL은 `PREVIEW_TOKEN`으로 보호합니다.

## 디렉토리 구조

```text
frontend/
├── app/
│   ├── admin/                  # 관리자 대시보드, 평가/성능/종목/사용자 관리
│   ├── api/                    # Next.js Route Handler, 백엔드 API 프록시/보조 엔드포인트
│   ├── components/             # 앱 전용 레이아웃 및 도메인 컴포넌트
│   ├── contexts/               # 인증, 조회 제한 등 전역 컨텍스트
│   ├── evaluations/            # 모델 평가 리더보드 및 종목별 평가 화면
│   ├── login/                  # 로그인 페이지
│   ├── models/                 # 모델 소개/비교 페이지
│   ├── predictions/            # AI 예측 히스토리 화면
│   ├── preview/                # 토큰 기반 미리보기 페이지
│   ├── public/                 # 공개 링크 기반 프리뷰 페이지
│   ├── stocks/                 # 종목 목록 및 종목 상세 페이지
│   ├── globals.css             # 전역 스타일
│   ├── layout.tsx              # 루트 레이아웃
│   └── page.tsx                # 메인 대시보드
├── components/ui/              # 재사용 UI 프리미티브(button, card, tabs 등)
├── lib/
│   └── utils.ts                # 공통 유틸리티
├── middleware.ts               # 공개/보호 경로 및 프리뷰 접근 제어
├── next.config.js              # 환경변수 기반 API rewrite, 공통 헤더 설정
├── next.config.ts              # 로컬 개발용 rewrite 설정
├── tailwind.config.ts          # Tailwind 설정
├── postcss.config.mjs          # PostCSS 설정
├── Dockerfile                  # 컨테이너 빌드 설정
└── package.json
```

## 주요 페이지와 컴포넌트

### 페이지 그룹

- `/`
  시장 모멘텀 대시보드. 급등/급락 종목, 섹터 트렌드, 투자 주체 흐름을 요약합니다.
- `/stocks`, `/stocks/[stockCode]`
  종목 목록과 상세 화면. 검색, 뉴스 수, 알림 수, 차트, 상세 AI 분석을 제공합니다.
- `/predictions`
  뉴스 기반 예측 히스토리. 검색, 종목 필터, 알림 여부 필터를 지원합니다.
- `/evaluations`, `/evaluations/stocks/[code]`
  모델 평가 리더보드와 종목별 세부 평가 결과를 보여줍니다.
- `/models`
  사용 중인 AI 모델 관련 화면입니다.
- `/admin/*`
  관리자 전용 대시보드, 평가, 성능, 종목, 사용자 관리 화면입니다.
- `/preview/*`, `/public/*`
  인증 우회 미리보기 및 공유용 화면입니다.

### 공통 컴포넌트

- `app/components/LayoutWrapper.tsx`
  사이드바, 상단 배너, 푸터 노출 조건을 경로와 인증 상태에 따라 제어합니다.
- `app/components/Sidebar.tsx`, `Navigation.tsx`
  앱 내 주요 화면 이동을 담당합니다.
- `app/components/PredictionStatusBanner.tsx`, `ViewLimitBanner.tsx`, `BetaNoticeBanner.tsx`
  서비스 상태, 조회 제한, 공지성 메시지를 노출합니다.
- `app/components/StockDetailView.tsx`, `StockChart.tsx`, `NewsImpact.tsx`
  종목 상세 분석과 차트, 뉴스 영향도 시각화를 담당합니다.
- `components/ui/*`
  버튼, 카드, 탭, 배지, 스켈레톤 등 공통 UI 프리미티브입니다.

### 상태 및 인증

- `app/contexts/AuthContext.tsx`
  로그인, 로그아웃, 세션 확인, 관리자 여부 계산을 담당합니다.
- `app/contexts/ViewLimitContext.tsx`
  비회원/체험 사용자 조회 제한 로직을 관리합니다.
- `middleware.ts`
  공개 경로(`/`, `/stocks`, `/evaluations`)와 보호 경로를 분리하고, `/preview/*`는 `PREVIEW_TOKEN`으로 검증합니다.

## 개발 환경 설정

### 요구 사항

- Node.js `20+`
- npm `10+`
- 실행 중인 백엔드 서버
  기본 주소는 `http://127.0.0.1:8000`입니다.

### 설치

```bash
cd frontend
npm install
```

### 환경 변수

필수 환경 변수는 많지 않지만 아래 값들을 상황에 따라 설정할 수 있습니다.

```bash
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
BACKEND_URL=http://127.0.0.1:8000
PREVIEW_TOKEN=your-preview-token
```

- `NEXT_PUBLIC_API_URL`
  `next.config.js`와 평가 관련 Route Handler에서 사용하는 백엔드 기본 주소입니다.
- `BACKEND_URL`
  `app/api/reports/force-update/[stockCode]/route.ts`에서 사용하는 서버 사이드 백엔드 주소입니다.
- `PREVIEW_TOKEN`
  `/preview/*` 경로 접근 제어에 사용합니다.

`next.config.ts`에는 로컬 개발용 rewrite가 고정되어 있고, `next.config.js`에는 환경변수 기반 rewrite가 들어 있습니다. 실제 실행 시 어떤 설정 파일이 사용되는지 팀 표준에 맞춰 정리하는 것이 안전합니다.

## 실행 방법

### 개발 서버

```bash
cd frontend
npm run dev
```

브라우저에서 `http://localhost:3030`으로 접속합니다.

프론트엔드에서 `/api/*`로 요청하면 Next.js가 백엔드 `http://127.0.0.1:8000/api/*`로 전달합니다.

### 프로덕션 빌드

```bash
cd frontend
npm run build
npm run start
```

### 린트

```bash
cd frontend
npm run lint
```

## API 연동 방식

- 브라우저 컴포넌트는 주로 `/api/...` 경로로 요청합니다.
- Next.js rewrite가 해당 요청을 백엔드 FastAPI 서버로 프록시합니다.
- 일부 `app/api/*` Route Handler는 서버 사이드에서 백엔드 API를 호출해 데이터를 가공하거나 우회합니다.

이 구조 덕분에 클라이언트 코드에서 백엔드 호스트를 직접 다루는 경우를 줄이고, 로컬 개발과 배포 환경에서 API 주소를 상대적으로 일관되게 유지할 수 있습니다.

## 참고 사항

- 공개 페이지는 로그인 없이 접근할 수 있지만, 관리자 화면과 일부 내부 기능은 세션 쿠키가 필요합니다.
- 프리뷰 링크는 `PREVIEW_TOKEN`이 없으면 `401 Unauthorized`를 반환합니다.
- 현재 프론트엔드 구조는 `src/` 하위가 아니라 `app/`, `components/`, `lib/`를 루트에 직접 두는 형태입니다.
