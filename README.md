# Giho Atlas

신기호의 디지털자산 리서치와 금융 인프라 설계를 연결한 포트폴리오입니다. Map에서 작업 사이의 관계를 따라가거나 Index에서 제목을 골라 원문과 관련 작업을 볼 수 있습니다.

지도는 평면에서 작업을 직선으로 잇습니다. 드래그하거나 방향키를 눌러 이동합니다. `View full map`으로 전체 지도를 보고 `Explore map`으로 보던 위치에 돌아갈 수 있습니다. `Home`은 시작 위치로 돌아갑니다.

## 실행

Node.js 22.12 이상에서 실행합니다.

```sh
npm ci
npm run dev
```

`npm test`는 콘텐츠와 연결 관계, 역할별 아바타와 상태별 오브를 검증합니다. Chrome이 설치되어 있으면 인덱스의 마우스·키보드 조작과 동작 줄이기 설정도 화면을 띄우지 않고 검사합니다. `npm run build`는 타입 검사를 거쳐 정적 사이트를 `dist/`에 만들고, `npm run preview`는 그 결과를 엽니다.

## 작업 추가

`content/works/`에 Markdown 파일을 하나 추가합니다. 파일명이 작업 ID가 됩니다. 예를 들어 `next-question.md`에 아래 내용을 넣으면 `Project Hangang`과 연결된 새 노드가 생깁니다.

```markdown
---
title: 프로젝트 한강의 다음 질문
role: Researcher
state: Thinking
connections:
  - from: hangang
    reason: 한강에서 참여 은행이 맡는 역할을 더 살펴본다.
---

이 작업에서 답하고 싶은 질문을 적습니다.
```

`from` 또는 `to`에 상대 작업 ID를 쓰고 `reason`에 두 작업을 잇는 구체적인 이유를 적습니다. 연결은 각 작업의 `connections`와 `content/connections.yml`에서 함께 읽습니다. 새 파일의 위치를 생략하면 지도가 자동으로 확장됩니다.

같은 용어가 등장하거나 이전 글을 소개했다는 사실만으로는 선을 긋지 않습니다. 원문이나 작성자가 설명한 작업 과정에서 근거를 찾고, 근거가 부족한 노드는 독립적으로 둡니다.

- `sequence`(실선, 기본값)는 같은 연재나 조사 결과를 실제로 적용한 후속 작업에 씁니다.
- `revisited`(파선)는 설계나 조사 중 앞선 문제를 다시 검토한 경우에 씁니다.
- `topic`(점선)은 두 작업에 걸쳐 검토할 구체적인 질문을 표시합니다. 질문을 실제로 제공한 서비스나 작업의 선후 관계로 단정하지 않습니다.

긴 제목은 `wide_label: true`로 데스크톱 지도에서 표시 폭을 넓힐 수 있습니다. 제목을 두 줄로 나눌 때는 `title: |-` 아래에 줄바꿈을 넣습니다.

피그마에서 배치를 정한 작업에는 `anchor: [x, y]`로 전개도 좌표를 지정합니다. `label_offset`은 기준점에서 제목 왼쪽 끝까지의 가로 거리입니다. 좌표를 생략한 새 작업과 연결선은 자동 배치됩니다. 곡면 비교 보기(`?surface=convex`)에서는 `controls: [[x1, y1], [x2, y2]]`로 연결선의 방향을 정할 수 있습니다.

평면에서 선이 제목을 지나는 작업은 `flat_label_offset: [가로 거리, 세로 간격]`으로 제목 위치를 조정합니다. 가로 거리는 `label_offset`과 같은 방향을 쓰고, 세로 간격은 기준점에서 제목 묶음의 가까운 가장자리까지의 거리입니다.

완료한 설계는 `state: Completed`로 기록하고, 포트폴리오 페이지가 생기면 `url`을 추가합니다. 발행한 글은 `state: Published`와 원문의 HTTPS `url`을 지정합니다. 발행일은 `published_at: "YYYY-MM-DD"`, 원래 제목은 `original_title`로 기록할 수 있습니다. 역할은 `Researcher` 또는 `Solutions Architect`이며 작업 단계는 Thinking, Researching, Writing, Designing, Building, Completed, Published 중에서 고릅니다.

## 프로젝트에 소재 추가

지도와 인덱스에서 작업을 선택하면 같은 형식의 요약이 열립니다. `index_order`는 인덱스에서의 표시 순서입니다. `workspace: true`를 지정하면 요약에 Explore project 링크가 생깁니다.

이전 법인 OTC 주소는 KODA 요약으로, FX 주소는 선택한 작업이 없는 지도 또는 인덱스로 연결됩니다.

`content/works/shared-parking.md`처럼 `notes`에 글을 순서대로 추가하면 지도와 인덱스에 글 수가 표시되고 요약에 Project notes 목록이 생깁니다. 각 글의 `id`는 작업 안에서 고유해야 하며 `category`와 `title`이 필요합니다. 본문은 `paragraphs`에 쓰고, 그림만 보여 줄 때는 `paragraphs`를 생략할 수 있습니다. 그림이 있으면 `public/images/`에 저장한 뒤 `figure`에 `src`, `alt`, `caption`을 함께 씁니다. 글은 별도 지도 노드를 만들지 않으며 `?work=shared-parking&note=payment-flow`처럼 직접 열 수 있습니다.

제목만 있는 페이지를 먼저 열 때는 `title_only: true`를 지정하고 `paragraphs`, `sections`, `figure`를 생략합니다. 본문이나 그림을 추가할 때는 `title_only`를 지웁니다.

제목과 탐색은 영어로 유지합니다. 한국어 본문에는 각 글에 `lang: ko`를 지정합니다. 생략하면 영어로 처리합니다. `paragraphs` 다음에 `sections` 목록을 추가하면 각 항목의 `heading`과 `text`가 소제목과 본문이 되고, 번호는 순서대로 붙습니다.

`content/works/infra.md`의 `ideas`에 제목 한 줄을 더하면 전구 옆 숫자와 상세 목록이 함께 바뀝니다. 공부할 기술이나 기관을 함께 적을 때는 `title`과 `focus`를 씁니다.

```yaml
ideas:
  - 다음에 확인할 질문
  - title: Token securities
    focus: Hyperledger Fabric
```

## 역할과 상태

역할과 상태는 Markdown의 `role`, `state`로 지정합니다. Researcher는 Bot Avatars의 `flower`에 둥근 안경을 쓰고, Solutions Architect는 `mech`로 표시됩니다. Thinking Orbs는 Thinking에 `breathing`, Researching에 `searching`, Writing에 `composing`, Designing에 `connecting`, Building에 `working`을 사용합니다. Completed와 Published는 검은 점입니다.

Map과 Index 버튼은 Hairline의 `branches`와 `riffle`을, Ideas 아이콘은 `exploded`를 사용합니다. 지도 노드와 인덱스 행은 마우스를 올리거나 키보드로 포커스하거나 선택하면 역할 아바타가 반응합니다. GSAP은 지도 연결선 강조와 Map·Index·상세 패널의 진입 전환을 맡습니다.

## 배포

GitHub Pages에서 배포 소스를 GitHub Actions로 설정하면 `main`의 변경을 검사한 뒤 `dist/`를 배포합니다. Pull request에서는 검사와 빌드만 실행합니다. 사이트 자산 경로는 상대 경로이며, 노드 상세는 `?work=hangang`, 목록의 인프라 상세는 `?view=index&work=infra`로 바로 열 수 있습니다.

Pretendard는 사이트와 함께 제공합니다. [폰트 라이선스](public/fonts/OFL.txt)
