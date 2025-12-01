# Stock Blog with SNS - Workflow Instructions

<critical>The workflow execution engine is governed by: {project-root}/.bmad/core/tasks/workflow.xml</critical>
<critical>You MUST have already loaded and processed: {project-root}/.bmad/custom/workflows/stock-blog-with-sns/workflow.yaml</critical>
<critical>Communicate in {communication_language} throughout the workflow</critical>
<critical>⚠️ 시간 기반 예측(며칠 후 오른다 등)은 절대 하지 않는다</critical>

<workflow>

<!-- STEP 1: 사용자 입력 -->

<step n="1" goal="종목 정보 입력 받기">
  <ask>종목 코드를 입력해주세요 (예: 005930):</ask>
  <action>입력값을 {{stock_code}} 에 저장</action>

  <ask>종목 이름을 입력해주세요 (예: 삼성전자):</ask>
  <action>입력값을 {{stock_name}} 에 저장</action>

  <action>종목 코드와 종목 이름이 모두 비어있지 않은지 확인</action>
</step>

<!-- STEP 2: young의 blog-post-generator 호출 -->

<step n="2" goal="기본 블로그 초안 생성 (Azak 리포트 기반)">
  <critical>
  이 단계에서는 기존 커스텀 워크플로우 blog-post-generator 를 그대로 재사용한다.
  blog-post-generator는:
  - Azak 프리뷰 페이지 접속
  - 주가/AI 리포트 데이터 추출
  - 스크린샷 캡처
  - 블로그 초안(제목/본문/CTA 등) 생성
  을 담당한다.
  </critical>

  <action>다음 입력으로 blog-post-generator 워크플로우({blog_post_generator_workflow})를 호출한다:
  - stock_code: {{stock_code}}
  - stock_name: {{stock_name}}
  </action>

  <action>
  blog-post-generator 실행 결과에서:
  - 초안 전체 마크다운을 {{blog_draft}} 에 저장
  - 제목이 있다면 {{blog_title_raw}} 에 저장 (없으면 나중에 생성)
  - 스크린샷 경로 목록을 {{screenshot_paths}} 에 저장
  </action>
</step>

<!-- STEP 2.5: 바이럴 제목 리서치 -->

<step n="2.5" goal="바이럴 될 만한 제목 트렌드 리서치">
  <critical>
    블로그 제목이 바이럴의 핵심이다.
    고정된 패턴이 아니라 실제 트렌드와 당일 이슈를 반영한 제목을 만들기 위해 리서치를 먼저 수행한다.
  </critical>

  <action>WebSearch로 다음 검색 수행:
    1. "{{stock_name}} site:blog.naver.com" - 최근 인기 블로그 제목 패턴 분석
    2. "{{stock_name}} 주가" - 당일 주요 이슈/키워드 파악
    3. "주식 블로그 제목" OR "주식 썸네일 제목" - 바이럴 제목 트렌드
  </action>

  <action>검색 결과에서 다음 정보 추출:
    - 클릭 유도하는 제목 패턴 (질문형, 숫자 강조, 대비형, 이슈 기반)
    - 당일 해당 종목의 핵심 이슈 키워드
    - 사람들이 많이 쓰는 표현/밈
  </action>

  <action>바이럴 제목 후보 3~5개 생성:
    예시 패턴:
    - 이슈 기반: "튀르키예 MOU 터졌는데 {{stock_name}} 지금 사도 될까"
    - 숫자 강조: "PER 446배인데 5% 뛴 {{stock_name}}, 뭔 일이야"
    - 질문형: "{{stock_name}} 외국인은 팔고 개인은 사는 이유?"
    - 대비형: "거래처 거래중단 공시 떴는데 주가는 급등? 이게 뭐지"
    - AI 관점: "AI 2개 돌렸는데 결론이 정반대라서 당황"
  </action>

  <action>
    리서치 결과를 {{viral_title_research}} 에 저장:
    - 발견한 트렌드 패턴
    - 당일 핵심 이슈 키워드
    - 제목 후보 3~5개
  </action>
</step>

<!-- STEP 3: Custom blog-storyteller로 블로그용으로 다듬기 -->

<step n="3" goal="스토리텔링이 살아있는 블로그 글로 다듬기">
  <critical>
    블로그 초안을 다듬기 전에 반드시 벤치마크 블로그를 확인한다.
    custom agent(blog-storyteller)를 자동 호출하여 블로그 초안을 자연스럽게 다듬는다.
    Step 2.5에서 리서치한 바이럴 제목 정보를 활용하여 제목을 생성한다.
  </critical>

  <action name="벤치마크 블로그 스타일 및 내용 구성 확인 (MANDATORY)">
    <critical>
    Playwright MCP로 벤치마크 블로그를 반드시 확인한 후 스타일과 내용 구성을 적용한다.
    이 단계를 건너뛰면 안 된다!
    문체뿐만 아니라 내용의 깊이와 구조도 반드시 분석해야 한다.
    </critical>

    1. Playwright MCP로 https://m.blog.naver.com/blueshw 접속 (보노의 투자 생존기)
    2. 인기글 섹션에서 종목 분석 글 1개 클릭
    3. 해당 글에서 **[A] 문체/스타일** 파악:
       - 문체: ~다 체 vs ~요 체 (보노는 ~다 체 사용)
       - 도입부 패턴 (숫자/팩트로 시작하는지, 질문으로 시작하는지)
       - 문장 길이와 리듬
       - 섹션 전환 표현

    4. 해당 글에서 **[B] 내용 구성/구조** 파악 (핵심!):
       - 이슈 분석 깊이: 단순 사실 나열 vs 배경/원인/결과 분석
         (예: 해킹 사건 → 과징금 규모, 범인 배경, 비교 사례까지 분석)
       - 반박/균형 논리: 한쪽 의견만 vs 반대 시각도 제시
         (예: "네이버 반사이익? 단순하지 않다" + 4가지 이유)
       - 관련주/연결 종목 언급 여부
         (예: 해킹 이슈 → 사이버보안주 샌즈랩, 한싹, 모니터랩 언급)
       - 차트 분석 깊이: 가격만 vs 추세/거래량/외국인 동향까지
       - 섹션 순서:
         ① 이슈 도입 (숫자/팩트)
         ② 상세 분석 (배경/원인/규모)
         ③ 관련주/파생 영향
         ④ 반박 논리 (균형 잡힌 시각)
         ⑤ 차트/현재 상황 분석
         ⑥ 결론
         ⑦ 면책조항
         ⑧ 관련 내부 링크

    5. 파악한 스타일과 내용 구성을 {{benchmark_style}}에 저장:
       - 문체: (예: ~다 체)
       - 분석 깊이: (예: 높음 - 과징금 규모, 범인 배경, 비교 사례 포함)
       - 반박 논리: (예: 있음 - 반사이익 회의적 시각 4가지)
       - 관련주: (예: 있음 - 사이버보안주 3개 종목)
       - 섹션 구조: (예: 8단계 구성)

    <critical>
    벤치마크 블로그는 단순한 AI 분석 결과 나열이 아니라,
    이슈의 배경/원인/영향을 깊이 있게 분석하고,
    반대 의견도 제시하며, 관련 종목까지 언급하는 구조다.
    이 구조를 반드시 따라야 한다!
    </critical>
  </action>

  <action>
    <agent-call src="{project-root}/.bmad/custom/agents/blog-storyteller.md">
      <param name="blog_draft">{{blog_draft}}</param>
      <param name="writing_style">{{writing_style}}</param>
      <param name="viral_title_research">{{viral_title_research}}</param>
      <param name="stock_name">{{stock_name}}</param>
      <param name="real_time_issues">{{real_time_issues}}</param>
      <param name="benchmark_style">{{benchmark_style}}</param>
    </agent-call>
  </action>

  <action>
    Generate outputs:
    - {{blog_title}}
    - {{blog_body}}
  </action>

  <template-output>blog_title</template-output>
  <template-output>blog_body</template-output>
</step>

<!-- STEP 3.5: 내부 링크 검색 및 삽입 -->

<step n="3.5" goal="이전 포스트 링크 검색 및 삽입">
  <critical>
    Playwright MCP를 사용하여 사용자 블로그에서 관련 포스트를 검색하고,
    blog_body에 자연스럽게 내부 링크를 삽입한다.
    체류시간 증가 → SEO 점수 상승 효과.
  </critical>

  <action>Playwright MCP로 블로그 검색 페이지 접속:
    https://m.blog.naver.com/PostSearchList.naver?blogId=o3o_leo&searchWord={{stock_name}}
  </action>

  <action>검색 결과에서 관련 포스트 추출:
    - 포스트 제목
    - 포스트 URL (https://blog.naver.com/o3o_leo/[logNo] 형식으로 변환)
    - 최대 2개까지만 추출
  </action>

  <action>관련 포스트가 있으면 {{related_posts}}에 저장:
    형식: [{"title": "제목", "url": "URL"}, ...]
  </action>

  <action>{{related_posts}}가 있으면 blog_body에 내부 링크 삽입:

    삽입 위치 및 패턴:
    1. **같은 종목 이전 글** (본문 초반):
       "이전에 [{{stock_name}} 분석글](URL)에서도 다뤘는데..."
       또는 "저번에 쓴 [글](URL) 참고하시면 좋을 것 같아요."

    2. **아작 시스템 소개** (아작 첫 언급 시):
       검색어 "아작" 또는 "Azak"으로 추가 검색
       "아작이 뭔지 궁금하면 [이 글](URL) 참고!"

    삽입 스타일:
    - 자연스러운 문장 흐름 유지
    - 강제로 끼워넣지 않음 (관련 없으면 생략)
    - 링크 텍스트는 짧게 (제목 전체 X)
  </action>

  <action>내부 링크가 삽입된 {{blog_body}}를 업데이트</action>
</step>

<!-- STEP 4: 4컷 웹툰 + SNS 캡션 + LinkedIn 포스트 생성 -->

<step n="4" goal="4컷 웹툰 프롬프트 및 SNS/LinkedIn 캡션 생성">

  <critical>
    custom agent(comic-prompt-generator)를 사용하여:
    - 4컷 웹툰 스토리 구성
    - Ideogram용 프롬프트 (1:1, 4:5, 9:16 비율)
    - 4컷과 함께 올릴 SNS 캡션 (Instagram, Twitter)
    - LinkedIn 포스트 (개발자/테크 타겟)
    을 생성한다.

    플랫폼별 전략:
    - Instagram: 4컷 웹툰 + 캡션 → 프로필 링크로 블로그 유도
    - Twitter/X: 4컷 웹툰 + 캡션 → 링크 직접 (블로그 + Buy Me a Coffee)
    - LinkedIn: 시스템 스크린샷 + 사이드 프로젝트 스토리 → 코드 공유 언급
  </critical>

  <action>
    <agent-call src="{project-root}/.bmad/custom/agents/comic-prompt-generator.md">
      <param name="blog_body">{{blog_body}}</param>
      <param name="blog_title">{{blog_title}}</param>
      <param name="stock_name">{{stock_name}}</param>
      <param name="real_time_issues">{{real_time_issues}}</param>
    </agent-call>
  </action>

  <action>
    comic-prompt-generator 에이전트가 blog_body에서 다음을 추출하여 4컷 구성:
    - 1컷 (희망): 호재/매수 결심 장면
    - 2컷 (충격): 악재/예상 못한 변수
    - 3컷 (절망): 손실/멘붕
    - 4컷 (해결): 아작 발견/다짐
  </action>

  <action>
    생성 결과를 다음 변수에 저장:
    - {{comic_story}}: 4컷 스토리 구성표
    - {{comic_prompt_square}}: 정사각형(1:1) 프롬프트
    - {{comic_prompt_feed}}: 피드용(4:5) 프롬프트
    - {{comic_prompt_story}}: 스토리용(9:16) 프롬프트
    - {{sns_caption_instagram}}: 인스타그램 캡션 (아작 직접 홍보 X, 블로그 유도)
    - {{sns_caption_twitter}}: 트위터/X 캡션 (링크 직접 + "커피 한 잔 사주시면 코드 공유")
  </action>

  <action name="LinkedIn 포스트 생성">
    LinkedIn은 개발자/테크 커뮤니티 타겟이므로 별도 톤으로 생성:

    톤 & 스타일:
    - "사이드 프로젝트 근황" 느낌
    - "거창한 스타트업 아니고 실험용 프로젝트" 솔직함
    - AI 모델 비교 결과 공유 (데이터 중심)
    - "후원해주시면 코드 스니펫 공유" CTA

    이미지:
    - 4컷 웹툰 대신 {{stock_code}}-models-comparison.png 사용
    - 실제 시스템 스크린샷이 개발자들에게 더 신뢰감

    결과를 {{linkedin_post}}에 저장
  </action>

  <template-output>comic_story</template-output>
  <template-output>comic_prompt_square</template-output>
  <template-output>comic_prompt_feed</template-output>
  <template-output>comic_prompt_story</template-output>
  <template-output>sns_caption_instagram</template-output>
  <template-output>sns_caption_twitter</template-output>
  <template-output>linkedin_post</template-output>
</step>

<!-- STEP 5: 바이럴 태그 30개 생성 -->

<step n="5" goal="블로그 바이럴 태그 30개 생성">
  <critical>
    custom agent(tag-generator)를 사용하여 검색 노출과 바이럴에 최적화된 태그 30개를 생성한다.
    네이버 블로그, 티스토리 등 국내 블로그 플랫폼에 적합한 태그를 만든다.
  </critical>

  <action>
    <agent-call src="{project-root}/.bmad/custom/agents/tag-generator.md">
      <param name="blog_body">{{blog_body}}</param>
      <param name="stock_name">{{stock_name}}</param>
      <param name="stock_code">{{stock_code}}</param>
    </agent-call>
  </action>

  <action>
    tag-generator 에이전트가 다음 카테고리별로 태그를 생성:
    - 종목 관련 태그 (7개): 종목명 변형, 종목코드
    - 섹터/테마 태그 (6개): 해당 종목의 섹터
    - 투자 일반 태그 (5개): 주식투자, 주린이 등
    - AI/기술 태그 (4개): AI분석, AI투자 등
    - 시의성 태그 (3개): 현재 이슈 관련
    - 브랜드 태그 (3개): 아작, Azak, 아작리포트
    - 바이럴 태그 (2개): 검색량 높은 일반 키워드
  </action>

  <action>
    생성된 태그를 {{blog_tags}} 에 저장
    형식: 쉼표로 구분된 문자열 (정확히 30개)
  </action>

  <template-output>blog_tags</template-output>
</step>

<!-- STEP 6: 이미지 생성 프롬프트 생성 -->

<step n="6" goal="블로그 보조 이미지용 프롬프트 생성">
  <critical>
    custom agent(image-prompt-generator)를 사용하여 블로그 가독성을 높여줄 이미지 생성용 프롬프트를 만든다.
    Midjourney, DALL-E, Ideogram 등에서 사용할 수 있는 프롬프트를 생성한다.
    한글 텍스트가 포함되어야 하는 경우 명시적으로 지정한다.
  </critical>

  <action>
    <agent-call src="{project-root}/.bmad/custom/agents/image-prompt-generator.md">
      <param name="blog_body">{{blog_body}}</param>
      <param name="stock_name">{{stock_name}}</param>
      <param name="stock_code">{{stock_code}}</param>
    </agent-call>
  </action>

  <action>
    image-prompt-generator 에이전트가 다음 기준으로 3~6개 이미지 프롬프트 생성:
    - 회사/기술 설명 → 인포그래픽/다이어그램
    - 뉴스/발표 → 일러스트/뉴스 스타일
    - 리스크/경고 → 캐릭터 일러스트
    - AI 모델 비교 → VS 인포그래픽
    - 숫자 강조 (급등률, 배수) → 숫자 강조 인포그래픽
  </action>

  <action>
    각 프롬프트에 포함되어야 하는 정보:
    - 이미지 제목
    - 삽입 위치 (블로그 섹션명)
    - 스타일 유형
    - 영문 프롬프트 (한글 텍스트 포함)
    - 한글 텍스트 목록 (별도 정리)
  </action>

  <action>
    생성된 프롬프트를 {{image_prompts}} 에 저장
    형식: 마크다운 섹션 (## 🎨 이미지 생성 프롬프트)
  </action>

  <template-output>image_prompts</template-output>
</step>

<!-- STEP 7: 템플릿에 합치고 저장 -->

<step n="7" goal="최종 문서 생성 및 저장">
  <action>
  template.md에 정의된 자리표시자에
  {{blog_title}}, {{blog_body}}, {{blog_tags}},
  {{comic_story}}, {{comic_prompt_square}}, {{comic_prompt_feed}}, {{comic_prompt_story}},
  {{sns_caption_instagram}}, {{sns_caption_twitter}}, {{linkedin_post}},
  {{image_prompts}} 값을 채워 넣어
  최종 마크다운 문서를 생성한다.
  </action>

  <action>
  생성된 문서를 {default_output_file} 경로에 저장한다.
  </action>

  <action>
  {communication_language}로 완료 요약을 표시한다:

  - 생성된 파일 위치: {default_output_file}
  - 포함된 내용:
    - 블로그 본문
    - 4컷 웹툰 스토리 구성
    - 4컷 웹툰 Ideogram 프롬프트 (1:1, 4:5, 9:16)
    - SNS 캡션 (Instagram, Twitter/X)
    - LinkedIn 포스트 (개발자 타겟)
    - 블로그 태그 30개
    - 블로그 보조 이미지 프롬프트
  - 플랫폼별 게시 가이드:
    | 플랫폼 | 이미지 | CTA |
    |--------|--------|-----|
    | Instagram | 4컷 웹툰 | 프로필 링크 → 블로그 |
    | Twitter/X | 4컷 웹툰 | 링크 직접 (블로그 + BMC) |
    | LinkedIn | 시스템 스크린샷 | 코드 공유 언급 |
  - 다음 단계:
    1) 마크다운 열어서 이미지 경로와 링크 확인
    2) **4컷 웹툰 프롬프트로 Ideogram에서 이미지 생성**
    3) 블로그에 게시
    4) Instagram/X: 4컷 이미지 + 캡션 업로드
    5) LinkedIn: 시스템 스크린샷 + 포스트 업로드
  </action>
</step>

</workflow>
