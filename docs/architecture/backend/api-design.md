# API 설계

## 엔드포인트 구조

모든 엔드포인트는 `/api/*` 패턴 사용 (일부 예외 있음):

### 인증 & 사용자 (`auth.py`, `users.py`)
- `POST /api/auth/login` - 로그인
- `POST /api/auth/logout` - 로그아웃
- `GET /api/auth/check` - 인증 상태 확인
- `GET /api/users/me` - 현재 사용자 정보

### 헬스체크 (`health.py`)
- `GET /health` - 서비스 상태 확인 (JWT 불필요)

### 예측 & 분석 (`prediction.py`)
- `POST /api/predict` - 주식 예측 생성
- `GET /api/predict/{news_id}` - 뉴스 ID로 예측 결과 조회
- `GET /api/predict/cache/stats` - 예측 캐시 통계 조회
- `DELETE /api/predict/cache` - 예측 캐시 전체 삭제

### 뉴스 (`news.py`)
- `GET /api/news` - 뉴스 목록 조회
- `GET /api/news/{id}` - 뉴스 상세 조회

### 종목 (`stocks.py`, `stock_management.py`)
- `GET /api/stocks/summary` - 종목별 요약 통계
- `GET /api/stocks/{stock_code}` - 종목 상세 정보
- `GET /api/stocks/{stock_code}/prices` - 종목 주가 히스토리
- `GET /api/stocks/{stock_code}/predictions` - 종목별 예측 목록
- `GET /api/stocks/{stock_code}/analysis-reports` - 차트용 AI 리포트 데이터
- `POST /api/stocks` - 종목 추가 (관리자)
- `PUT /api/stocks/{code}` - 종목 수정 (관리자)

### 대시보드 (`dashboard.py`)
- `GET /api/dashboard/summary` - 대시보드 요약 통계
- `GET /api/dashboard/data-check` - 데이터 존재 여부 확인
- `GET /api/dashboard/market-momentum` - 실시간 시장 모멘텀 (급등/급락, 투자자 동향)
- `GET /api/predictions/recent` - 최근 예측 목록
- `GET /api/system/status` - 시스템 상태 (크롤러, 주가 수집, 알림)

### 리포트 강제 업데이트 (`dashboard.py`)
- `POST /api/reports/force-update/{stock_code}` - 특정 종목 리포트 강제 업데이트 (비동기)
- `POST /api/reports/force-update` - 오래된 리포트 전체 강제 업데이트

### 평가 & 모델 (`evaluations.py`, `models.py`)
- `GET /api/evaluations` - 모델 평가 결과
- `GET /api/models` - 사용 가능한 모델 목록
- `GET /api/models/{model_id}` - 특정 모델 조회
- `POST /api/models` - 모델 추가 (관리자, 자동 예측 생성)
- `PUT /api/models/{id}` - 모델 수정 (관리자)
- `PATCH /api/models/{model_id}/toggle` - 모델 활성화/비활성화 토글
- `DELETE /api/models/{model_id}` - 모델 삭제 (연쇄 삭제 포함)

### A/B 테스트 (`ab_test.py`)
- `GET /api/ab-test/config` - A/B 테스트 설정
- `POST /api/ab-test/config` - A/B 테스트 활성화/비활성화

### 통계 (`statistics.py`)
- `GET /api/statistics/daily` - 일별 뉴스/알림 통계
- `GET /api/statistics/confidence-distribution` - 신뢰도 분포
- `GET /api/statistics/crawler` - 크롤러 운영 통계

### 공개 프리뷰 링크 (`preview_links.py`)
- `POST /api/admin/preview-links` - 홍보 링크 생성 (관리자 전용, UUID 기반)
- `GET /api/public-preview/{link_id}` - 링크로 종목 코드 조회 (인증 불필요)
- `GET /api/admin/preview-links/{stock_code}` - 종목별 링크 목록 조회 (관리자)
- `DELETE /api/admin/preview-links/{link_id}` - 링크 삭제 (관리자)

> 상세한 API 명세는 `docs/api/contracts-backend.md` 참조

## 인증

- **JWT 토큰 기반 인증**: `backend/auth/security.py`
- **세션 쿠키**: `azak_session` (24시간 유효)
- **비밀번호 해싱**: bcrypt
- **보호 제외 경로**: `/health`, `/docs`, `/openapi.json`

## API 라우터 구조

도메인별 FastAPI 라우터 (`backend/api/`):
- `auth.py` - 인증 (로그인/로그아웃)
- `users.py` - 사용자 관리
- `health.py` - 헬스체크
- `prediction.py` - 예측 생성
- `dashboard.py` - 대시보드 통계
- `news.py` - 뉴스 CRUD
- `stocks.py` - 종목 조회
- `stock_management.py` - 종목 관리 (추가/수정)
- `ab_test.py` - A/B 테스트 설정
- `models.py` - 모델 관리 (normal/reasoning 모델 지원)
- `evaluations.py` - 모델 평가 조회
- `statistics.py` - 통계 API
- `preview_links.py` - 공개 프리뷰 링크 관리 (블로그/SNS 홍보용)

## 관련 문서

- [API 계약서](../../api/contracts-backend.md) - 상세한 API 명세
- [프로세스 흐름](./processes.md) - API 호출 시퀀스
- [보안](./optimization.md#보안-고려사항) - API 보안 정책
