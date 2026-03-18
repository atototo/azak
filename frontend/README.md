# AZAK Frontend

AZAK 프론트엔드는 AI 기반 주식 분석 대시보드를 제공하는 Next.js App Router 애플리케이션입니다. 대시보드, 종목 분석, 예측 히스토리, 모델 평가, 관리자 화면, 프리뷰 링크를 하나의 웹 앱으로 구성하며 백엔드 API와 연동해 실시간 데이터와 운영 기능을 표시합니다.

## 기술 스택

- Next.js 16
- React 19
- TypeScript 5
- Tailwind CSS 3

## 주요 의존성

- Radix UI (`@radix-ui/react-slot`, `@radix-ui/react-tabs`)
- TanStack Query
- Recharts
- Framer Motion
- Lucide React
- React Markdown + Remark GFM
- `tailwind-merge`, `clsx`, `class-variance-authority`

## 디렉토리 구조

```text
frontend/
├── app/
│   ├── admin/                 # 관리자 대시보드, 평가, 성능, 종목, 사용자 페이지
│   ├── api/                   # 일부 Next.js Route Handler 프록시
│   ├── components/            # App Router 내부 전용 UI/기능 컴포넌트
│   ├── contexts/              # 인증, 뷰 제한 상태 관리
│   ├── evaluations/           # 모델 평가 리더보드 및 종목별 평가
│   ├── login/                 # 로그인 페이지
│   ├── models/                # 모델 비교 페이지
│   ├── predictions/           # 뉴스 기반 예측 히스토리
│   ├── preview/               # 토큰 기반 미리보기 화면
│   ├── public/                # 공개 링크 기반 프리뷰 화면
│   ├── stocks/                # 종목 목록 및 상세 페이지
│   ├── globals.css            # 전역 스타일
│   ├── layout.tsx             # 전역 레이아웃, provider 구성
│   └── page.tsx               # 메인 마켓 모멘텀 대시보드
├── components/
│   └── ui/                    # 공통 UI primitives
├── lib/
│   └── utils.ts               # 유틸리티 함수
├── middleware.ts              # 인증, 공개 경로, 프리뷰 토큰 제어
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## 주요 모듈 설명

### `app/`

Next.js App Router 기반 페이지와 라우트 핸들러가 위치합니다.

- `/` : 마켓 실시간 모멘텀 대시보드
- `/stocks` : 추적 종목 목록
- `/stocks/[stockCode]` : 개별 종목 상세 분석
- `/predictions` : 뉴스 기반 예측 히스토리
- `/evaluations` : 모델 평가 리더보드
- `/evaluations/stocks/[code]` : 종목별 평가 상세
- `/models` : 모델 비교 화면
- `/admin/dashboard` : 시스템 커맨드 센터
- `/admin/evaluations` : 관리자 평가 관리
- `/admin/performance` : 성능 지표 페이지
- `/admin/stocks` : 관리자 종목 관리
- `/admin/users` : 사용자 관리
- `/ab-test` : A/B 테스트 화면
- `/ab-config` : A/B 테스트 설정
- `/preview/*` : `PREVIEW_TOKEN` 기반 내부 프리뷰
- `/public/[linkId]` : 인증 없이 접근 가능한 공개 프리뷰 링크

### `components/`

공통으로 재사용되는 UI 컴포넌트가 위치합니다. `button`, `card`, `tabs`, `input`, `badge`, `skeleton` 등 기본 UI 조합을 제공합니다.

### `lib/`

공용 유틸리티가 위치합니다. 현재는 클래스 병합을 위한 `cn()` 유틸리티가 포함되어 있으며, 향후 API 클라이언트 확장 지점으로도 활용할 수 있습니다.

### `contexts/`

- `AuthContext.tsx` : 로그인 상태, 사용자 정보, 인증 확인 로직 관리
- `ViewLimitContext.tsx` : 공개/미리보기 환경의 조회 제한 상태 관리

## 실행 방법

### 요구 사항

- Node.js 20 이상
- npm 10 이상
- 로컬 또는 원격 백엔드 API

### 개발 서버

```bash
cd frontend
npm install
npm run dev
```

기본 개발 서버는 `http://localhost:3030` 에서 실행됩니다.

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

## 환경 변수

다음 환경 변수를 설정하는 것을 권장합니다.

| 변수명 | 기본값 | 설명 |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` 또는 `http://localhost:8000` | 브라우저와 Route Handler가 참조하는 백엔드 API 기본 URL |
| `BACKEND_URL` | `http://127.0.0.1:8000` | 강제 리포트 갱신 Route Handler에서 사용하는 백엔드 URL |
| `PREVIEW_TOKEN` | 없음 | `/preview/*` 접근 제어용 토큰 |

예시:

```bash
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
BACKEND_URL=http://127.0.0.1:8000
PREVIEW_TOKEN=your-preview-token
```

## 인증 및 접근 제어

- `middleware.ts`는 공개 경로(`/`, `/stocks`, `/evaluations` 및 일부 하위 경로)를 제외한 요청에 대해 세션 쿠키 `azak_session` 존재 여부를 확인합니다.
- `/preview/*` 경로는 `PREVIEW_TOKEN` 쿼리 파라미터 검증으로 인증을 우회합니다.
- `/public/*` 경로는 공개 링크 용도로 인증 없이 접근합니다.
- `AuthContext`는 `/api/auth/login`, `/api/auth/logout`, `/api/auth/check` 엔드포인트를 사용하도록 작성되어 있습니다. 현재 이 작업 트리의 `frontend/app/api` 하위에는 해당 Route Handler가 포함되어 있지 않으므로, 실제 실행 환경에서는 별도 프록시 또는 백엔드 제공 경로 구성이 필요합니다.

## 데이터 흐름

- 페이지 컴포넌트는 주로 `fetch("/api/...")` 방식으로 Next.js API 또는 프록시 엔드포인트를 호출합니다.
- `app/api/evaluations/*` 및 `app/api/reports/force-update/*` 는 백엔드 API를 호출하는 Route Handler 역할을 합니다.
- 관리자 화면과 예측 히스토리, 종목 화면은 백엔드에서 계산된 지표를 받아 시각화합니다.

## 주요 페이지 요약

### 메인 대시보드

`app/page.tsx` 는 급등/급락 종목, 외국인·기관 매수, 섹터 트렌드를 포함한 실시간 모멘텀 화면을 렌더링합니다.

### 종목 분석

`app/stocks/page.tsx` 와 `app/stocks/[stockCode]/page.tsx` 는 추적 종목 목록, 뉴스 수, 알림 수, 개별 종목 차트와 AI 분석 텍스트를 제공합니다.

### 예측 히스토리

`app/predictions/page.tsx` 는 뉴스 기반 예측 기록을 검색, 필터링, 페이지네이션과 함께 제공합니다.

### 모델 평가

`app/evaluations/page.tsx` 와 `app/evaluations/stocks/[code]/page.tsx` 는 모델별 평균 점수와 종목별 평가 상세를 보여줍니다.

### 관리자 기능

`app/admin/*` 페이지는 운영 통계, 평가 관리, 종목 관리, 사용자 관리, 강제 업데이트 같은 운영 기능을 제공합니다.

## 참고 사항

- `package.json` 기준 린트 명령은 `next lint` 로 정의되어 있습니다. Next.js 16 환경에서는 프로젝트 설정에 따라 ESLint 실행 방식 보완이 필요할 수 있습니다.
- `next.config.js` 와 `next.config.ts` 가 함께 존재하므로, 설정 변경 시 실제 사용 중인 파일을 확인하고 중복 관리를 피하는 것이 좋습니다.
