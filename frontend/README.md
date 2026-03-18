# AZAK Frontend

AZAK 프론트엔드는 주식/암호화폐 예측 결과와 시장 데이터를 보여주는 Next.js App Router 기반 대시보드다. 공개 대시보드, 종목 상세, 평가 리더보드, 관리자 화면, 미리보기 링크를 하나의 애플리케이션에서 제공한다.

## 핵심 특징

- Next.js App Router 기반 페이지 구성
- TypeScript + React 19 조합으로 UI 구현
- Tailwind CSS 기반의 Bloomberg Terminal 스타일 다크 테마
- Radix UI, Framer Motion, Recharts를 활용한 인터랙션 및 차트 구성
- TanStack React Query 도입 준비가 된 데이터 계층
- 미들웨어를 통한 인증, 공개 경로, 프리뷰 링크 제어

## 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| Framework | Next.js 16 |
| Language | TypeScript, React 19 |
| Styling | Tailwind CSS, `tailwind-merge`, `class-variance-authority` |
| UI Primitive | Radix UI |
| Motion | Framer Motion |
| Chart | Recharts |
| Data / Fetching | Fetch API, TanStack React Query |
| Content | `react-markdown`, `remark-gfm` |
| Utility | `date-fns`, `lucide-react`, `react-hot-toast` |

## 디렉토리 구조

```text
frontend/
├── app/
│   ├── admin/                  # 관리자 화면
│   ├── api/                    # Next Route Handler
│   ├── components/             # App Router 전용 UI 컴포넌트
│   ├── contexts/               # 인증, 조회 제한 컨텍스트
│   ├── evaluations/            # 모델 평가 화면
│   ├── login/                  # 로그인 페이지
│   ├── models/                 # 모델 관련 페이지
│   ├── predictions/            # 예측 결과 페이지
│   ├── preview/                # 토큰 기반 프리뷰 페이지
│   ├── public/                 # 공개 링크 기반 프리뷰 페이지
│   ├── stocks/                 # 종목 목록 / 상세 페이지
│   ├── globals.css             # 전역 스타일
│   ├── layout.tsx              # 전역 레이아웃
│   └── page.tsx                # 메인 대시보드
├── components/ui/              # 공용 shadcn 스타일 UI 컴포넌트
├── lib/                        # 유틸리티
├── middleware.ts               # 인증 및 접근 제어
├── next.config.js              # API rewrite, 공통 헤더 설정
├── next.config.ts              # 보조 Next 설정 파일
├── tailwind.config.ts          # Tailwind 설정
└── package.json
```

## 주요 화면 구성

### 공개 화면

- `/` : 시장 모멘텀 대시보드
- `/stocks` : 종목 목록
- `/stocks/[stockCode]` : 종목 상세
- `/evaluations` : 모델 평가 리더보드
- `/evaluations/stocks/[code]` : 종목별 평가 상세

### 인증 필요 화면

- `/predictions`
- `/models`
- `/ab-test`
- `/ab-config`
- `/admin/*`

### 특수 접근 화면

- `/preview/*` : `PREVIEW_TOKEN` 검증 후 접근
- `/public/[linkId]` : 공개 링크 기반 접근
- `?isPublicPreview=true` : 일부 페이지에서 인증 우회용 공개 프리뷰 모드

## 컴포넌트 구조

### 전역 레이아웃 계층

- `app/layout.tsx`
  - `AuthProvider`
  - `ViewLimitProvider`
  - `LayoutWrapper`
  - `DonationModal`

### 주요 공용 컴포넌트

- `app/components/LayoutWrapper.tsx`
  - 사이드바 노출 여부, 배너, 푸터, 로그인/프리뷰 레이아웃 분기 담당
- `app/components/Sidebar.tsx`
  - 주요 화면 네비게이션
- `app/components/StockDetailView.tsx`
  - 종목 상세 데이터 렌더링
- `app/components/StockChart.tsx`
  - 종목 차트 시각화
- `app/components/evaluations/*`
  - 평가 차트, 성과 테이블 등 평가 화면 구성요소
- `components/ui/*`
  - 버튼, 카드, 탭, 인풋, 배지, 스켈레톤 등 재사용 UI

## 데이터 흐름

기본 데이터 호출은 `fetch`로 처리하며, 프론트엔드의 `/api/*` 요청은 Next 설정의 rewrite를 통해 백엔드 API로 프록시된다.

- 브라우저 요청: `/api/...`
- Next.js rewrite 대상: `${NEXT_PUBLIC_API_URL}/api/...`
- 기본 백엔드 주소: `http://127.0.0.1:8000`

일부 Route Handler는 서버 측에서 직접 백엔드로 요청한다.

- `app/api/evaluations/recent/route.ts`
- `app/api/evaluations/model-scores/route.ts`
- `app/api/evaluations/stocks/[code]/route.ts`
- `app/api/reports/force-update/[stockCode]/route.ts`

## 환경 변수

| 변수명 | 기본값 | 설명 |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` | 브라우저의 `/api/*` rewrite 대상 백엔드 주소 |
| `BACKEND_URL` | `http://127.0.0.1:8000` | 일부 Route Handler가 직접 호출하는 백엔드 주소 |
| `PREVIEW_TOKEN` | 없음 | `/preview/*` 페이지 접근 토큰 |

예시:

```bash
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
BACKEND_URL=http://127.0.0.1:8000
PREVIEW_TOKEN=your-preview-token
```

## 설치 및 실행

### 요구 사항

- Node.js 20 이상
- npm 10 이상
- 실행 중인 AZAK 백엔드 서버

### 의존성 설치

```bash
cd frontend
npm install
```

### 개발 서버 실행

```bash
npm run dev
```

- 기본 주소: `http://localhost:3030`
- 개발 서버는 `package.json`에서 포트 `3030`으로 고정되어 있다.

### 프로덕션 빌드

```bash
npm run build
npm run start
```

### 린트

```bash
npm run lint
```

## 인증 및 접근 제어

`middleware.ts`가 모든 페이지 요청을 가로채며 다음 규칙을 적용한다.

- 공개 경로는 로그인 없이 접근 가능
- `/preview/*` 는 `PREVIEW_TOKEN` 일치 시에만 접근 가능
- `/public/*` 는 인증 없이 접근 가능
- 그 외 페이지는 `azak_session` 쿠키가 없으면 `/login` 으로 리다이렉트

실제 사용자 인증 확인은 `AuthContext`에서 `/api/auth/check` 호출로 한 번 더 수행한다.

## 스타일링 규칙

전역 스타일은 `app/globals.css`에 정의되어 있다.

- 색상 토큰은 CSS 변수로 관리
- `terminal-card`, `terminal-header` 등 도메인 UI 클래스 제공
- 한국 시장 관례에 맞춰 가격 상승은 빨강, 하락은 파랑 계열 사용
- 다크 테마가 기본이며 `layout.tsx`에서 `html.dark`를 강제한다

## 참고 사항

- 저장소에는 `next.config.js`와 `next.config.ts`가 함께 존재한다. 실제 동작 확인 시 두 파일의 설정 차이를 함께 점검하는 것이 안전하다.
- 현재 프론트엔드는 TanStack React Query를 의존성에 포함하지만, 코드베이스 전반은 아직 `fetch` 중심으로 구현되어 있다.
