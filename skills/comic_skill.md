# 4컷 만화 제작·연결 스킬 (`comic_skill`)

## 1. 언제 쓰는지
- 교육용 웹앱의 핵심 가치마다 학생이 공감할 짧은 이야기를 **2×2 4컷 만화 그림 + 말풍선 대사 + 등장인물별 목소리(.wav)**로 만들어 넣을 때 씁니다.
- 원칙: **글(프롬프트·대사)을 먼저 확정**한 뒤 그림과 음성을 한 번에 생성하며, 이미 만든 그림·음성은 요청이 있을 때만 수정합니다.

---

## 2. 등장인물과 고정 외모 설정

- **인원 제한**: 한 편당 등장인물은 **2명 이하**로 제한합니다. (예: `[주인공]` 1명 + `[또래 친구]` 또는 `선생님`)
- **나이·학교급 맞춤**: 주인공은 목표 학년(`[초등학생 / 중학생 / 고등학생]`)에 맞는 키·체형·얼굴 비율과 복장(초등학생은 일상복, 중·고등학생은 교복 또는 학년 맞춤 복장)을 유지합니다.
- **고정 외모 한 줄 규칙**: 1컷부터 4컷까지 인물이 달라지지 않도록, **머리 모양·옷차림·눈에 띄는 특징**을 영어로 한 줄 고정 묘사로 작성해 모든 컷 설명에 그대로 반복합니다.
  - 주인공 템플릿: `[Age/Grade Korean student], [hairstyle], [top & bottom outfit], [distinctive accessory such as round glasses or hair clip]`
  - 조연 템플릿: `[Friendly teacher or same-age classmate], [hairstyle], [neat classroom outfit]`

---

## 3. 그림체와 배경

- **기본 그림체(점토 스톱모션풍)**:
  `claymation stop-motion look, handmade clay characters with subtle fingerprints, miniature handmade set, soft studio light`
- **참고 이미지가 있을 때**:
  - 참고 그림의 **선·색·빛 분위기만 영어로 풀어** 그림체 뒤에 덧붙입니다.
  - 참고 그림 속 인물 얼굴, 옷, 글자는 절대 따라 그리지 않습니다.
- **배경(한국 학교 교실 환경)**:
  - `[학교급]`에 맞는 한국 교실 풍경(나무 책걸상, 교실 앞 칠판, 사물함/게시판, 보호 케이스를 씌운 학습용 태블릿 또는 주제 관련 교구)을 일관되게 배치합니다.

---

## 4. 이야기 조건

- **약속 연동**: 해당 핵심 가치의 실천 약속(예: 3개) 중 **장면으로 보여 주기 가장 좋은 약속 1개**를 골라 이야기로 만듭니다.
- **필수 4컷 흐름**:
  1. **1컷 (평소 상황)**: 교실에서 태블릿이나 교구를 쓰며 평범하게 활동하는 모습
  2. **2컷 (약속을 어길 뻔함)**: 편하거나 재미있는 유혹 때문에 잘못된 선택을 하려는 순간
  3. **3컷 (깨달음 또는 도움)**: 스스로 멈칫하며 깨닫거나, 친구·선생님이 따뜻한 표정으로 힌트/도움을 주는 순간
  4. **4컷 (약속을 지킨 모습)**: 올바른 행동을 실천하고 밝게 웃는 마무리

---

## 5. 결과 형식 (① 그림 프롬프트 + ② 컷별 대사)

### ① 그림 프롬프트 (영어 완성본)
아래 조건을 모두 지켜 한 덩어리로 작성합니다.
- **구도**: 한 장의 이미지, **2×2 격자**, 네 칸 크기가 똑같고 **칸 사이 틈이나 테두리 없음** (`single square image divided into a seamless 2x2 grid of four equal-sized panels, completely edge-to-edge with no borders, no frames, and no gutters`)
- **텍스트 금지 & 말풍선 여백**: 그림 안에 글자·숫자·말풍선 절대 금지 (`strictly no text, no letters, no numbers, no speech bubbles anywhere in the image`), 각 칸 위쪽에 코드로 말풍선을 얹을 빈 여백 확보 (`leave clean uncluttered space at the top of each panel`)
- **네 칸 동일 인물**: Panel 1~4 각각에 고정 외모 문장을 빠짐없이 삽입

```text
A single square illustration divided into a seamless 2x2 grid of four equal-sized panels, completely edge-to-edge with no borders, no frames, and no gutters.
Style: claymation stop-motion look, handmade clay characters with subtle fingerprints, miniature handmade set, soft warm studio lighting, [참고 이미지의 색·빛·질감 묘사].
Setting: A cozy [elementary/middle/high] Korean classroom with wooden desks and chairs, chalkboard in the background, and a tablet in a sturdy protective case.
Main character consistency across all four panels: [고정 주인공 외모 한 줄].
Secondary character (in Panel [3/4]): [고정 조연 외모 한 줄].
Strict rules: NO text, NO letters, NO numbers, NO speech bubbles, NO captions anywhere. Leave clean uncluttered headroom at the top of every panel for code-rendered dialogue overlays.

Panel 1 (top-left): [고정 주인공 외모], [1컷 평소 상황 장면].
Panel 2 (top-right): [고정 주인공 외모], [2컷 약속을 어길 뻔한 장면].
Panel 3 (bottom-left): [고정 주인공 외모] and [고정 조연 외모], [3컷 깨달음/도움 장면].
Panel 4 (bottom-right): [고정 주인공 외모], [4컷 약속을 지킨 밝은 장면].
```

### ② 컷별 대사 (한국어)
- 1~4컷 각각 한 줄씩, **말하는 사람 역할(또는 캐릭터)과 함께**, 한 줄은 **20자 안팎**의 자연스러운 구어체로 작성합니다.
- 형식 예시:
  - 1컷 (`[주인공]`): `[평소 상황을 보여 주는 20자 안팎 대사]`
  - 2컷 (`[주인공]`): `[망설이거나 어길 뻔한 20자 안팎 대사]`
  - 3컷 (`[조연 또는 주인공]`): `[깨달음이나 도움을 주는 20자 안팎 대사]`
  - 4컷 (`[주인공]`): `[약속을 지킨 뿌듯한 20자 안팎 대사]`

---

## 6. 목소리(TTS) 제작 규칙

- **인물별 목소리 분리**: 등장인물마다 어울리는 고정 음색과 연기 지시를 다르게 지정합니다.
  - 예: 주인공 학생 → 밝고 또렷한 또래 목소리 / 친구 → 활기찬 또래 목소리 / 선생님 → 따뜻하고 차분한 어른 목소리
- **사전 생성 & 로컬 저장**: 앱이 열릴 때마다 API를 호출하지 않고, 제작 단계에서 1회 생성해 `audio/comics/[가치id]_[1~4].wav`로 저장합니다.
- **오디오 검증**: 저장 후 `RIFF` WAV 형식, 재생 길이(1초 이상), 무음 여부, 대사 내용 일치 여부를 확인합니다.

---

## 7. 앱에 넣는 방식

1. **이미지 분할**: 생성된 2×2 이미지를 정확히 4등분하여 `images/comics/[가치id]_1.jpg` ~ `_4.jpg`로 저장합니다.
2. **한 화면 한 컷**: 한 번에 한 컷씩 크게, 스크롤 없이 4:3 화면 안에 배치합니다.
3. **코드 말풍선**: 대사는 이미지에 굽지 않고 HTML/CSS 말풍선(`pos`, `tail`)으로 얹어 인물 얼굴을 가리지 않는 위쪽 여백에 놓습니다.
4. **최소 UI**: 상단 진행 바만 표시하고, 컷 번호·컷 설명·컷 고르기 버튼은 넣지 않습니다. 만화 맨 위 공통 바에 전체 `[소리 켜짐/꺼짐]` 버튼 하나만 둡니다.
5. **재생과 자동 넘김**:
   - 수업 흐름에서는 학생이 건너뛸 수 없도록 잠급니다.
   - 소리가 켜져 있으면 음성 재생이 끝난 직후(`ended`) 다음 컷으로 넘어가고, 소리가 꺼져 있으면 **4초 뒤** 자동으로 넘어갑니다.
   - 4번째 컷이 끝나면 해당 가치의 **핵심 가치 설명 화면**으로 자동 이동합니다. (단, 홈 화면 '만화 모아보기'로 볼 때는 모아보기 목록으로 돌아가며 배지 진행에 영향을 주지 않습니다.)
6. **AI 제작 표시**: 만화 바로 아래 작은 회색 글씨로 `'그림·목소리: 생성형 AI로 제작'`을 표시합니다.
7. **예외 처리**: 만화 이미지 배열이 비어 있는 가치는 만화 단계를 건너뛰고 설명 화면부터 시작합니다.
