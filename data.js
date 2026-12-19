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
        title: "주도성 상황 미션",
        prompt: "", // 채우면 설명 다음 단계로 자동 표시
        image: "",
        options: [], // 예: ["선택지 1", "선택지 2", "선택지 3"]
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
        title: "합목적성 상황 미션",
        prompt: "",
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
        title: "포용성 상황 미션",
        prompt: "",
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
            text: "어? 이상한 화면이 떴네… 혼자 숨길까?",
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
        title: "안전성 상황 미션",
        prompt: "",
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
        title: "투명성 상황 미션",
        prompt: "",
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
