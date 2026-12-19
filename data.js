/**
 * ============================================================
 *  서울신천초등학교 · AI·에듀테크 활용 약속 — 콘텐츠 데이터
 *  학교명, 안내 문구, 교표, 배지, 4컷 만화, 설명, 상황 미션,
 *  가치별 약속 15개는 모두 이 파일 한곳에서만 고치면 됩니다.
 *
 *  [경로 규칙]
 *  - 그림 경로는 맨 앞에 '/' 없이 상대 경로로 적어 주세요.
 *    예) "images/emblem.png", "images/badges/agency.png"
 *  - 생성형 AI로 만든 그림이라면 isAiGenerated를 true로 바꾸세요.
 *    화면과 다짐서에서 그림 바로 아래에 '생성형 AI로 제작'이 표시됩니다.
 * ============================================================
 */

window.APP_DATA = {
  // 기본 정보
  schoolName: "서울신천초등학교",
  appTitle: "AI·에듀테크 활용 약속",
  conceptTitle: "클레이 보드게임 공방",
  guidelineNotice:
    "서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」을 바탕으로 만들었습니다.",
  aiCreditText: "생성형 AI로 제작",
  backgroundImage: "images/clay_board_bg.jpg",
  backgroundCredit: "배경 그림: 생성형 AI로 제작",

  // 다짐서 정보
  certificateTitle: "AI·에듀테크 활용 약속 다짐서",
  certificateSubtitle: "클레이 보드게임 규칙판",
  pledgeStatement:
    "나는 5가지 핵심 가치와 15개의 약속을 소중히 지키며, 스스로 생각하고 서로를 배려하는 멋진 서울신천초등학교 어린이가 될 것을 다짐합니다.",
  downloadFileNamePrefix: "서울신천초등학교_AI에듀테크_활용약속_다짐서",

  // 교표 자리 (image가 비어 있으면 회색 자리에 label만 보입니다)
  emblem: {
    label: "교표",
    image: "images/emblem.png",
    isAiGenerated: false
  },

  // 5대 핵심 가치 (만화·미션이 비어 있으면 자동으로 건너뛰고 설명부터 시작합니다)
  values: [
    {
      id: "agency",
      order: 1,
      name: "주도성",
      // 버터 파스텔
      color: "#FFE184",
      colorTop: "#FFF0B3",
      colorDeep: "#DFAA2F",
      colorSoft: "#FFF9E5",
      ink: "#5C4100",
      badge: {
        name: "주도성 배지",
        image: "images/badges/agency.png",
        isAiGenerated: true
      },
      comic: {
        title: "주도성 4컷 만화",
        images: [
          "images/comics/agency_1.jpg",
          "images/comics/agency_2.jpg",
          "images/comics/agency_3.jpg",
          "images/comics/agency_4.jpg"
        ],
        dialogues: [
          {
            speaker: "민지",
            text: "태블릿으로 찾으니까 답이 금방 나오네!",
            pos: "top-right",
            tail: "bottom-left"
          },
          {
            speaker: "민지",
            text: "맞는지 안 봐도 그냥 얼른 베껴 써야지.",
            pos: "top-left",
            tail: "bottom-right"
          },
          {
            speaker: "선생님",
            text: "책과 같이 비교해서 맞는지 확인해 볼까?",
            pos: "top-left-narrow",
            tail: "right"
          },
          {
            speaker: "민지",
            text: "책으로 다시 확인하니까 훨씬 확실해!",
            pos: "top-center",
            tail: "bottom"
          }
        ],
        captions: [],
        audios: [
          "audio/comics/agency_1.wav",
          "audio/comics/agency_2.wav",
          "audio/comics/agency_3.wav",
          "audio/comics/agency_4.wav"
        ],
        creditText: "그림·목소리: 생성형 AI로 제작",
        isAiGenerated: true
      },
      description: "AI는 공부를 돕는 도구이고, 결정은 내가 직접 해요.",
      mission: {
        type: "order",
        tag: "미션",
        title: "AI 쓰기 전 할 일 순서 맞히기",
        deviceTitle: "디벗 학습 도우미",
        prompt: "조사 학습 시간, AI 학습 도우미를 켜기 전에 순서를 정하려고 해요.",
        instruction: "스스로 생각하고 확인하는 흐름이 되도록 카드를 1번부터 차례대로 눌러요.",
        items: [
          { emoji: "💭", text: "내가 아는 것과 궁금한 점 먼저 적기", order: 1 },
          { emoji: "🤖", text: "AI 학습 도우미에게 질문해 힌트 얻기", order: 2 },
          { emoji: "📖", text: "찾은 내용이 맞는지 교과서로 다시 확인하기", order: 3 },
          { emoji: "✏️", text: "확인한 내용을 내 말로 공책에 정리하기", order: 4 }
        ],
        displayOrder: [1, 3, 0, 2],
        hint: "AI를 켜기 전에 내 생각을 먼저 꺼내 보고, 답을 찾은 뒤에는 책으로 한 번 더 확인해 볼까요?",
        learned: "AI·에듀테크를 쓰기 전에 스스로 먼저 생각하고, 찾은 정보는 책이나 선생님께 다시 확인하기로 약속해요!",
        image: "",
        options: [],
        answerIndex: -1,
        feedback: "",
        isAiGenerated: false
      },
      pledges: [
        "AI·에듀테크를 쓰기 전에 스스로 먼저 생각하는 시간을 갖겠습니다. (활용 전·40쪽)",
        "찾은 정보가 맞는지 책이나 선생님께 다시 확인하겠습니다. (활용 중·40쪽)",
        "학습 기록이 나의 성장 과정을 잘 보여주는지 확인하겠습니다. (활용 후·41쪽)"
      ]
    },
    {
      id: "purpose",
      order: 2,
      name: "합목적성",
      // 하늘 파스텔
      color: "#98D7FF",
      colorTop: "#C6E9FF",
      colorDeep: "#4B9CE3",
      colorSoft: "#ECF7FF",
      ink: "#0F3F6B",
      badge: {
        name: "합목적성 배지",
        image: "images/badges/purpose.png",
        isAiGenerated: true
      },
      comic: {
        title: "합목적성 4컷 만화",
        images: [
          "images/comics/purpose_1.jpg",
          "images/comics/purpose_2.jpg",
          "images/comics/purpose_3.jpg",
          "images/comics/purpose_4.jpg"
        ],
        dialogues: [
          {
            speaker: "민지",
            text: "오늘 수업 자료를 태블릿으로 찾아야지.",
            pos: "top-right",
            tail: "bottom-left"
          },
          {
            speaker: "민지",
            text: "어, 재밌는 그림이 있네! 이것부터 볼까?",
            pos: "top-left",
            tail: "bottom-right"
          },
          {
            speaker: "선생님",
            text: "잠깐, 오늘 배울 목표가 무엇이었을까?",
            pos: "top-left-narrow",
            tail: "right"
          },
          {
            speaker: "민지",
            text: "맞아! 공부할 내용만 쏙쏙 찾아볼게!",
            pos: "top-center",
            tail: "bottom"
          }
        ],
        captions: [],
        audios: [
          "audio/comics/purpose_1.wav",
          "audio/comics/purpose_2.wav",
          "audio/comics/purpose_3.wav",
          "audio/comics/purpose_4.wav"
        ],
        creditText: "그림·목소리: 생성형 AI로 제작",
        isAiGenerated: true
      },
      description: "기술 자체보다 나의 배움과 성장에 도움 될 때 써요.",
      mission: {
        type: "notifications",
        tag: "미션",
        title: "공부와 상관없는 알림 닫기",
        deviceTitle: "디벗 수업 알림",
        prompt: "수학 시간, 디벗 화면 위에 알림 다섯 개가 한꺼번에 떴어요.",
        instruction: "지금 수학 수업과 상관없는 알림만 ✕를 눌러 닫고 수업 알림은 남겨 둬요.",
        items: [
          { emoji: "🎮", text: "방과 후 퀴즈 게임 초대: 친구가 대기 중이에요!", shouldClose: true },
          { emoji: "📺", text: "추천 영상: 과학 실험 슬라임 대결 Top 5", shouldClose: true },
          { emoji: "⭐", text: "새 꾸미기 스티커 도착! 아바타를 바꿔 볼까요?", shouldClose: true },
          { emoji: "📐", text: "수학 익힘 42쪽 과제 안내가 올라왔어요.", shouldClose: false },
          { emoji: "👩‍🏫", text: "선생님: 지금 모둠 활동 화면으로 들어오세요.", shouldClose: false }
        ],
        displayOrder: [3, 0, 1, 4, 2],
        hint: "'퀴즈'나 '과학'이라는 말이 있어도 지금 수학 수업 목표에 필요한 알림인지 다시 살펴봐요!",
        learned: "재미만 쫓지 않고 지금 수업의 학습 목표에 맞는 것만 골라 디벗을 쓰기로 약속해요!",
        image: "",
        options: [],
        answerIndex: -1,
        feedback: "",
        isAiGenerated: false
      },
      pledges: [
        "디벗과 AI·에듀테크는 수업 목적으로만 쓰겠다고 다짐하겠습니다. (활용 전·40쪽)",
        "재미만 쫓지 않고 원래의 학습 목표에 맞게 활용하겠습니다. (활용 중·40쪽)",
        "학습 목적 없이 함부로 사용하지 않았는지 돌아보겠습니다. (활용 후·41쪽)"
      ]
    },
    {
      id: "inclusion",
      order: 3,
      name: "포용성",
      // 민트 파스텔
      color: "#98E8C0",
      colorTop: "#C3F5DC",
      colorDeep: "#3CA976",
      colorSoft: "#EAFBF3",
      ink: "#0E4A2E",
      badge: {
        name: "포용성 배지",
        image: "images/badges/inclusion.png",
        isAiGenerated: true
      },
      comic: {
        title: "포용성 4컷 만화",
        images: [
          "images/comics/inclusion_1.jpg",
          "images/comics/inclusion_2.jpg",
          "images/comics/inclusion_3.jpg",
          "images/comics/inclusion_4.jpg"
        ],
        dialogues: [
          {
            speaker: "민지",
            text: "모둠 활동이네, 난 벌써 다 풀었어!",
            pos: "top-left",
            tail: "bottom-left"
          },
          {
            speaker: "민지",
            text: "귀찮은데 그냥 나 혼자만 먼저 낼까?",
            pos: "top-left",
            tail: "bottom-left"
          },
          {
            speaker: "지호",
            text: "민지야, 여기가 잘 이해가 안 돼.",
            pos: "top-right",
            tail: "bottom-right"
          },
          {
            speaker: "민지",
            text: "이리 와! 우리 같이 보면서 해 보자.",
            pos: "top-left",
            tail: "bottom-left"
          }
        ],
        captions: [],
        audios: [
          "audio/comics/inclusion_1.wav",
          "audio/comics/inclusion_2.wav",
          "audio/comics/inclusion_3.wav",
          "audio/comics/inclusion_4.wav"
        ],
        creditText: "그림·목소리: 생성형 AI로 제작",
        isAiGenerated: true
      },
      description: "모든 친구가 빠짐없이 함께 참여하고 배우도록 써요.",
      mission: {
        type: "rewrite",
        tag: "미션",
        title: "속상한 말을 친절한 말로 바꾸기",
        deviceTitle: "우리 반 모둠 채팅방",
        prompt: "짝꿍이 표 만들기를 자꾸 틀려 내 채팅창에 \"아, 왜 자꾸 틀려? 그냥 내가 다 할게.\"라고 적혀 있어요.",
        instruction: "친구를 존중하면서 함께 해낼 수 있는 말을 눌러 내 말풍선을 고쳐 바꿔요.",
        partnerMessage: "미안… 표 칸 나누는 버튼을 자꾸 잘못 눌러.",
        originalDraft: "아, 왜 자꾸 틀려? 그냥 내가 다 할게.",
        items: [
          { emoji: "🤝", text: "괜찮아, 표 버튼 위치 같이 눌러 보자!", isCorrect: true },
          { emoji: "⏩", text: "시간 없으니까 이 부분은 일단 내가 먼저 넣을게.", isCorrect: false },
          { emoji: "😐", text: "여기 틀렸어. 다시 천천히 읽어 보고 고쳐 봐.", isCorrect: false },
          { emoji: "🙈", text: "표는 어려우니까 우리 그냥 빼고 발표하자.", isCorrect: false }
        ],
        displayOrder: [1, 2, 0, 3],
        hint: "내 속도만 맞추기보다 친구도 함께 참여하고 배울 수 있는 따뜻한 말을 골라 볼까요?",
        learned: "친구를 존중하는 말로 돕고, 혼자만 잘하기보다 함께 성장하도록 노력하기로 약속해요!",
        image: "",
        options: [],
        answerIndex: -1,
        feedback: "",
        isAiGenerated: false
      },
      pledges: [
        "선생님, 친구와 협력하며 함께 쓰는 자세를 미리 준비하겠습니다. (활용 전·40쪽)",
        "온오프라인에서 친구와 다른 사람을 존중하는 말과 행동을 하겠습니다. (활용 중·40쪽)",
        "나 혼자만 잘하기보다 친구들과 함께 성장하도록 노력하겠습니다. (활용 후·41쪽)"
      ]
    },
    {
      id: "safety",
      order: 4,
      name: "안전성",
      // 핑크 파스텔
      color: "#FFB0CD",
      colorTop: "#FFD0E2",
      colorDeep: "#DF6A97",
      colorSoft: "#FFF0F6",
      ink: "#611A37",
      badge: {
        name: "안전성 배지",
        image: "images/badges/safety.png",
        isAiGenerated: true
      },
      comic: {
        title: "안전성 4컷 만화",
        images: [
          "images/comics/safety_1.jpg",
          "images/comics/safety_2.jpg",
          "images/comics/safety_3.jpg",
          "images/comics/safety_4.jpg"
        ],
        dialogues: [
          {
            speaker: "민지",
            text: "차근차근 태블릿으로 공부하고 있었어.",
            pos: "top-right",
            tail: "bottom-left"
          },
          {
            speaker: "민지",
            text: "어? 이상한 화면이 떴네… 조용히 넘어갈까?",
            pos: "top-left",
            tail: "bottom-right"
          },
          {
            speaker: "선생님",
            text: "불편할 땐 언제든 바로 말해도 괜찮아.",
            pos: "top-left-narrow",
            tail: "right"
          },
          {
            speaker: "민지",
            text: "바로 말씀드리니까 마음이 놓여요!",
            pos: "top-left-narrow",
            tail: "bottom"
          }
        ],
        captions: [],
        audios: [
          "audio/comics/safety_1.wav",
          "audio/comics/safety_2.wav",
          "audio/comics/safety_3.wav",
          "audio/comics/safety_4.wav"
        ],
        creditText: "그림·목소리: 생성형 AI로 제작",
        isAiGenerated: true
      },
      description: "내 몸과 마음, 소중한 개인정보를 안전하게 지켜요.",
      mission: {
        type: "privacy",
        tag: "미션",
        title: "사진 속 개인정보 찾아 가리기",
        deviceTitle: "사진 올리기 미리보기",
        prompt: "학급 게시판에 올리려고 책상 위에서 찍은 디벗 공부 인증 사진을 확인하고 있어요.",
        instruction: "다른 사람이 보면 위험한 개인정보와 계정 정보만 눌러 스티커로 가려 줘요.",
        items: [
          { emoji: "📛", text: "책상 위 학생 이름표: 김민지 · 4학년 2반 14번", shouldHide: true },
          { emoji: "🔑", text: "모니터 모서리 메모지: 아이디와 비밀번호 적힌 종이", shouldHide: true },
          { emoji: "🏠", text: "가방에 달린 하교 카드: 집 주소와 보호자 번호", shouldHide: true },
          { emoji: "📘", text: "펼쳐진 수학 교과서 표지", shouldHide: false },
          { emoji: "🎨", text: "내가 직접 그린 색연필 별 그림", shouldHide: false }
        ],
        displayOrder: [3, 0, 4, 1, 2],
        hint: "이 정보를 보고 '누구인지, 어디에 사는지, 계정이 무엇인지' 알 수 있다면 꼭 가려야 해요!",
        learned: "이름·주소·전화번호 같은 개인정보와 계정 정보를 남에게 알리거나 올리지 않기로 약속해요!",
        image: "",
        options: [],
        answerIndex: -1,
        feedback: "",
        isAiGenerated: false
      },
      pledges: [
        "이름·주소·전화번호 같은 개인정보와 계정 정보를 남에게 알리거나 입력하지 않겠습니다. (활용 전·40쪽)",
        "수업 중에는 게임·유튜브·SNS 같은 수업과 상관없는 것을 보지 않겠습니다. (활용 중·40쪽)",
        "불편하거나 이상한 내용을 보면 선생님이나 부모님께 바로 말씀드리겠습니다. (활용 후·41쪽)"
      ]
    },
    {
      id: "transparency",
      order: 5,
      name: "투명성",
      // 라벤더 파스텔
      color: "#C2ADFF",
      colorTop: "#DED2FF",
      colorDeep: "#8461E5",
      colorSoft: "#F3EEFF",
      ink: "#321C73",
      badge: {
        name: "투명성 배지",
        image: "images/badges/transparency.png",
        isAiGenerated: true
      },
      comic: {
        title: "투명성 4컷 만화",
        images: [
          "images/comics/transparency_1.jpg",
          "images/comics/transparency_2.jpg",
          "images/comics/transparency_3.jpg",
          "images/comics/transparency_4.jpg"
        ],
        dialogues: [
          {
            speaker: "민지",
            text: "태블릿 사진이랑 내 생각을 모아 정리해!",
            pos: "top-right",
            tail: "bottom-left"
          },
          {
            speaker: "민지",
            text: "어디서 왔는지 안 써도 다 내 것 같지?",
            pos: "top-left",
            tail: "bottom-right"
          },
          {
            speaker: "선생님",
            text: "출처와 네 생각을 따로 적으면 멋져!",
            pos: "top-left-narrow",
            tail: "right"
          },
          {
            speaker: "민지",
            text: "가져온 곳과 내 생각을 따로 표시했어!",
            pos: "top-center",
            tail: "bottom"
          }
        ],
        captions: [],
        audios: [
          "audio/comics/transparency_1.wav",
          "audio/comics/transparency_2.wav",
          "audio/comics/transparency_3.wav",
          "audio/comics/transparency_4.wav"
        ],
        creditText: "그림·목소리: 생성형 AI로 제작",
        isAiGenerated: true
      },
      description: "어디에 썼는지 솔직하게 알려 믿을 수 있게 써요.",
      mission: {
        type: "classify",
        tag: "미션",
        title: "내 생각과 AI 도움 나누기",
        deviceTitle: "발표 자료 편집 화면",
        prompt: "'우리 학교 식물' 발표 자료를 제출하기 전에 자료마다 어디에서 왔는지 표시하려고 해요.",
        instruction: "각 자료 카드를 [내가 직접 생각했어요] 칸이나 [AI·인터넷에서 가져왔어요] 칸으로 끌어다 놓아요.",
        bins: [
          { id: "mine", emoji: "🙋", label: "내가 직접 생각했어요" },
          { id: "source", emoji: "🤖", label: "AI·인터넷에서 가져왔어요" }
        ],
        items: [
          { emoji: "🤖", text: "AI가 추천해 준 계절별 식물 사진", target: "source" },
          { emoji: "📝", text: "AI가 요약해 준 문장을 그대로 옮겨 적은 글", target: "source" },
          { emoji: "🔍", text: "백과사전 사이트에서 찾아 옮긴 식물 이름 설명", target: "source" },
          { emoji: "🌿", text: "학교 화단에서 직접 보고 적은 나의 관찰 느낌", target: "mine" },
          { emoji: "🎨", text: "내가 직접 그린 그림과 만든 발표 끝인사", target: "mine" }
        ],
        displayOrder: [3, 0, 4, 1, 2],
        hint: "내가 타이핑하거나 붙였더라도, 원래 생각과 정보가 내 머릿속에서 나왔는지 AI·인터넷에서 왔는지 따져 봐요!",
        learned: "가져온 자료의 출처와 내가 스스로 생각한 부분을 나누어 정직하게 밝히기로 약속해요!",
        image: "",
        options: [],
        answerIndex: -1,
        feedback: "",
        isAiGenerated: false
      },
      pledges: [
        "쓰기 전에 선생님께 어디까지 활용해도 되는지 먼저 안내받겠습니다. (활용 전·40쪽)",
        "결과물에 가져온 자료가 있다면 어디서 가져왔는지 출처를 정직하게 밝히겠습니다. (활용 중·40쪽)",
        "가져온 자료의 출처와 내가 스스로 생각한 부분을 나누어 밝히겠습니다. (활용 후·41쪽)"
      ]
    }
  ]
};
