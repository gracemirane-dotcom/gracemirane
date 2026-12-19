/* ============================================================
 *  서울신천초등학교 · AI·에듀테크 활용 약속 — 앱 동작
 *  - 이름·서명·진행 상황은 메모리(state)에만 잠시 보관하며,
 *    어디에도 저장하거나 전송하지 않습니다.
 *  - 모든 문구·배지·만화·미션은 data.js 한곳에서 불러옵니다.
 * ============================================================ */

(function () {
  "use strict";

  const DATA = window.APP_DATA;
  const appEl = document.getElementById("app");
  const stageEl = document.getElementById("stage");

  // 오직 현재 탭 메모리에만 유지 (저장소·서버 사용 없음)
  const state = {
    screen: "start", // start | board | comic | description | mission | pledge | badge | certificate
    currentValueId: null,
    earnedBadges: {}, // { agency: true, ... }
    pledgeChecks: {}, // { agency: [false, false, false], ... }
    missionChoice: {}, // { agency: number }
    missionProgress: {}, // { agency: { pickedOrder: number[], wrongIndex: number | null, showHint: boolean, completed: boolean } }
    studentName: "",
    signatureStrokes: [], // [[{ x: 0..1, y: 0..1 }, ...], ...]
    toastMessage: "",
    toastTimer: null,
    certAlertField: "", // "" | "name" | "sign" | "both"
    comicIndex: 0,
    comicMode: "lesson", // "lesson" | "gallery"
    missionMode: "lesson", // "lesson" | "gallery"
    certMode: "lesson", // "lesson" | "preview"
    soundEnabled: true
  };

  const PREVIEW_SIGN_STROKES = [
    [
      { x: 0.22, y: 0.68 },
      { x: 0.27, y: 0.34 },
      { x: 0.33, y: 0.64 },
      { x: 0.4, y: 0.38 },
      { x: 0.46, y: 0.62 },
      { x: 0.54, y: 0.42 },
      { x: 0.61, y: 0.6 },
      { x: 0.72, y: 0.48 },
      { x: 0.79, y: 0.54 }
    ]
  ];

  const COMIC_PANEL_MS = 4000;
  let activeConfettiRaf = null;
  let activeComicTimer = null;
  let activeComicAudio = null;
  let comicPlayToken = 0;
  const comicAudioCache = {};

  // 가치별 초기 체크 상태 준비
  DATA.values.forEach(function (v) {
    state.pledgeChecks[v.id] = v.pledges.map(function () {
      return false;
    });
  });

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getValue(id) {
    return DATA.values.find(function (v) {
      return v.id === id;
    }) || DATA.values[0];
  }

  function getEarnedCount() {
    return DATA.values.filter(function (v) {
      return Boolean(state.earnedBadges[v.id]);
    }).length;
  }

  function isAllBadgesEarned() {
    return getEarnedCount() === DATA.values.length;
  }

  function hasComic(value) {
    return Boolean(value.comic && Array.isArray(value.comic.images) && value.comic.images.length > 0);
  }

  function hasMission(value) {
    return Boolean(value.mission && String(value.mission.prompt || "").trim().length > 0);
  }

  // 가치마다 활성화된 단계 목록 (만화·미션이 비어 있으면 자동으로 설명부터 시작)
  function getValueSteps(value) {
    const steps = [];
    if (hasComic(value)) {
      steps.push({ id: "comic", label: "만화" });
    }
    steps.push({ id: "description", label: "설명" });
    if (hasMission(value)) {
      steps.push({ id: "mission", label: "미션" });
    }
    steps.push({ id: "pledge", label: "약속" });
    steps.push({ id: "badge", label: "배지" });
    return steps;
  }

  function getKoreanToday() {
    const now = new Date();
    return (
      now.getFullYear() +
      "년 " +
      (now.getMonth() + 1) +
      "월 " +
      now.getDate() +
      "일"
    );
  }

  function showToast(message) {
    state.toastMessage = message;
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    const existing = stageEl.querySelector(".toast");
    if (existing) {
      existing.remove();
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.textContent = message;
    stageEl.appendChild(toast);

    state.toastTimer = setTimeout(function () {
      state.toastMessage = "";
      if (toast.parentNode) {
        toast.remove();
      }
    }, 2400);
  }

  function stopConfetti() {
    if (activeConfettiRaf) {
      cancelAnimationFrame(activeConfettiRaf);
      activeConfettiRaf = null;
    }
  }

  function stopComicAudio() {
    if (activeComicAudio) {
      activeComicAudio.onended = null;
      activeComicAudio.onerror = null;
      activeComicAudio.onloadedmetadata = null;
      try {
        activeComicAudio.pause();
        activeComicAudio.currentTime = 0;
      } catch (_) {
        // 무시
      }
      activeComicAudio = null;
    }
  }

  function stopComicTimer() {
    comicPlayToken += 1;
    if (activeComicTimer) {
      clearTimeout(activeComicTimer);
      activeComicTimer = null;
    }
    stopComicAudio();
  }

  function getCachedAudio(src) {
    if (!comicAudioCache[src]) {
      const a = new Audio(src);
      a.preload = "auto";
      comicAudioCache[src] = a;
    }
    return comicAudioCache[src];
  }

  function renderSoundToggleBtn() {
    const on = Boolean(state.soundEnabled);
    const iconSvg = on
      ? '<svg class="sound-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>'
      : '<svg class="sound-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';
    return (
      '<button type="button" class="sound-toggle-btn ' +
      (on ? "is-on" : "is-off") +
      '" data-action="toggle-sound" aria-pressed="' +
      (on ? "true" : "false") +
      '" aria-label="' +
      (on ? "소리 켜짐, 누르면 끄기" : "소리 꺼짐, 누르면 켜기") +
      '">' +
      iconSvg +
      '<span class="sound-toggle-label">' +
      (on ? "소리 켜짐" : "소리 꺼짐") +
      "</span>" +
      "</button>"
    );
  }

  function updateSoundToggleUi() {
    const btns = appEl.querySelectorAll('[data-action="toggle-sound"]');
    btns.forEach(function (btn) {
      const temp = document.createElement("div");
      temp.innerHTML = renderSoundToggleBtn();
      const next = temp.firstChild;
      if (next && btn.parentNode) {
        btn.parentNode.replaceChild(next, btn);
      }
    });
  }

  // 교표 자리 HTML (그림이 없으면 회색 자리에 이름만)
  function renderEmblem(sizeClass, showAiCredit) {
    const emblem = DATA.emblem || { label: "교표", image: "", isAiGenerated: false };
    const hasImg = Boolean(String(emblem.image || "").trim());
    const content = hasImg
      ? '<img src="' + escapeHtml(emblem.image) + '" alt="' + escapeHtml(emblem.label || "교표") + '" />'
      : "<span>" + escapeHtml(emblem.label || "교표") + "</span>";
    const credit =
      hasImg && emblem.isAiGenerated && showAiCredit !== false
        ? '<p class="ai-credit">' + escapeHtml(DATA.aiCreditText) + "</p>"
        : "";
    return (
      '<div class="emblem-slot">' +
      '<div class="emblem-box ' +
      sizeClass +
      (hasImg ? " has-image" : "") +
      '">' +
      content +
      "</div>" +
      credit +
      "</div>"
    );
  }

  // 배지 자리 HTML (그림이 없으면 회색/파스텔 자리에 이름만, 미획득은 흑백)
  function renderBadge(value, sizeClass, earned, extraClass, showAiCredit) {
    const badge = value.badge || { name: value.name + " 배지", image: "", isAiGenerated: false };
    const hasImg = Boolean(String(badge.image || "").trim());
    const stateClass = earned ? "is-earned" : "is-locked";
    const styleVars =
      "--badge-top:" +
      value.colorTop +
      ";--badge-color:" +
      value.color +
      ";--badge-ink:" +
      value.ink +
      ";";
    const content = hasImg
      ? '<img src="' + escapeHtml(badge.image) + '" alt="' + escapeHtml(badge.name) + '" />'
      : "<span>" + escapeHtml(badge.name) + "</span>";
    const credit = "";
    return (
      '<div class="badge-wrap">' +
      '<div class="badge-slot ' +
      sizeClass +
      " " +
      stateClass +
      (hasImg ? " has-image" : "") +
      (extraClass ? " " + extraClass : "") +
      '" style="' +
      styleVars +
      '" aria-label="' +
      escapeHtml(badge.name + (earned ? " (획득 완료)" : " (미획득)")) +
      '">' +
      content +
      "</div>" +
      credit +
      "</div>"
    );
  }

  // 공통 상단 바 (학교·약속 제목 + 상단 5칸 미니 보드)
  function renderTopbar(currentValueId) {
    const earnedCount = getEarnedCount();
    const miniSlots = DATA.values
      .map(function (v) {
        const earned = Boolean(state.earnedBadges[v.id]);
        const isCurrent = currentValueId === v.id;
        const styleVars =
          "--slot-top:" +
          v.colorTop +
          ";--slot-color:" +
          v.color +
          ";--slot-ink:" +
          v.ink +
          ";";
        return (
          '<span class="mini-slot ' +
          (earned ? "is-earned" : "is-locked") +
          (isCurrent ? " is-current" : "") +
          '" style="' +
          styleVars +
          '" title="' +
          escapeHtml(v.name + (earned ? " 완료" : " 미완료")) +
          '">' +
          escapeHtml(v.name) +
          "</span>"
        );
      })
      .join("");

    return (
      '<header class="topbar">' +
      '<button type="button" class="topbar-brand" data-action="go-board" aria-label="보드판으로 이동">' +
      renderEmblem("emblem-box--sm", false) +
      '<div class="topbar-title-group">' +
      '<span class="topbar-school">' +
      escapeHtml(DATA.schoolName) +
      "</span>" +
      '<span class="topbar-app">' +
      escapeHtml(DATA.appTitle) +
      "</span>" +
      "</div>" +
      "</button>" +
      '<div class="topbar-right">' +
      '<div class="mini-board" aria-label="모은 배지 현황">' +
      '<div class="mini-slots">' +
      miniSlots +
      "</div>" +
      '<span class="mini-count">' +
      earnedCount +
      "/" +
      DATA.values.length +
      "</span>" +
      "</div>" +
      renderSoundToggleBtn() +
      "</div>" +
      "</header>"
    );
  }

  // 가치 단계 표시 줄
  function renderStepRow(value, activeStepId) {
    const steps = getValueSteps(value);
    const activeIndex = steps.findIndex(function (s) {
      return s.id === activeStepId;
    });
    return (
      '<div class="step-row" aria-label="진행 단계">' +
      steps
        .map(function (step, idx) {
          const cls =
            idx === activeIndex
              ? "is-active"
              : idx < activeIndex
              ? "is-done"
              : "";
          const sep = idx < steps.length - 1 ? '<span class="step-sep">›</span>' : "";
          return (
            '<span class="step-item ' +
            cls +
            '">' +
            (idx + 1) +
            ". " +
            escapeHtml(step.label) +
            "</span>" +
            sep
          );
        })
        .join("") +
      "</div>"
    );
  }

  // ---------------- 화면 1: 시작 화면 ----------------
  function renderStartScreen() {
    const previews = DATA.values
      .map(function (v) {
        return renderBadge(v, "badge-slot--start", Boolean(state.earnedBadges[v.id]), "", true);
      })
      .join("");

    return (
      '<section class="screen">' +
      '<div class="start-top-row">' +
      '<p class="start-guideline">' +
      escapeHtml(DATA.guidelineNotice) +
      "</p>" +
      renderSoundToggleBtn() +
      "</div>" +
      '<div class="start-center">' +
      '<div class="clay-card start-card">' +
      '<div class="start-school-row">' +
      renderEmblem("emblem-box--lg", true) +
      '<span class="start-school-name">' +
      escapeHtml(DATA.schoolName) +
      "</span>" +
      "</div>" +
      '<h1 class="start-title">' +
      escapeHtml(DATA.appTitle) +
      "</h1>" +
      '<p class="start-subtitle">' +
      escapeHtml(DATA.conceptTitle) +
      " · 5가지 가치 규칙 토큰 모으기</p>" +
      '<div class="start-badge-preview" aria-label="5대 핵심 가치 배지 미리보기">' +
      previews +
      "</div>" +
      '<div class="start-cta-group">' +
      '<button type="button" class="btn btn--primary start-cta" data-action="go-board">보드게임 시작하기</button>' +
      '<div class="start-sub-actions">' +
      '<button type="button" class="btn btn--secondary btn--sm start-gallery-btn" data-action="go-comic-gallery">만화 모아보기</button>' +
      '<button type="button" class="btn btn--secondary btn--sm start-gallery-btn" data-action="go-mission-gallery">미션 모아보기</button>' +
      '<button type="button" class="btn btn--secondary btn--sm start-gallery-btn" data-action="go-cert-preview">인증서 예시 보기</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<p class="bg-ai-credit">' +
      escapeHtml(DATA.backgroundCredit || "배경 그림: 생성형 AI로 제작") +
      "</p>" +
      "</section>"
    );
  }

  // ---------------- 화면 1-2: 만화 모아보기 (진행·배지에 영향 없음) ----------------
  function renderComicGalleryScreen() {
    const cardsHtml = DATA.values
      .filter(hasComic)
      .map(function (v) {
        const thumb = (v.comic.images && v.comic.images[0]) || "";
        const styleVars =
          "--gal-soft:" +
          v.colorSoft +
          ";--gal-color:" +
          v.color +
          ";--gal-ink:" +
          v.ink +
          ";";
        return (
          '<button type="button" class="gallery-card" style="' +
          styleVars +
          '" data-action="watch-gallery-comic" data-value-id="' +
          escapeHtml(v.id) +
          '">' +
          '<div class="gallery-thumb-wrap">' +
          '<img class="gallery-thumb" src="' +
          escapeHtml(thumb) +
          '" alt="' +
          escapeHtml(v.name + " 만화 미리보기") +
          '" />' +
          "</div>" +
          '<span class="gallery-card-name">' +
          escapeHtml(v.name) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    return (
      '<section class="screen screen--gallery">' +
      renderTopbar(null) +
      '<div class="clay-card gallery-card-shell">' +
      '<div class="gallery-header">' +
      '<h1 class="gallery-title">만화 모아보기</h1>' +
      '<p class="gallery-desc">보고 싶은 4컷 만화를 골라 보세요. 배지 진행에는 영향이 없어요.</p>' +
      "</div>" +
      '<div class="gallery-grid" aria-label="5편의 4컷 만화">' +
      cardsHtml +
      "</div>" +
      '<p class="ai-credit gallery-ai-credit">그림·목소리: 생성형 AI로 제작</p>' +
      "</div>" +
      '<div class="bottom-bar bottom-bar--center">' +
      '<button type="button" class="btn btn--secondary" data-action="go-start">처음으로 돌아가기</button>' +
      "</div>" +
      "</section>"
    );
  }

  // ---------------- 화면 1-3: 미션 모아보기 (진행·배지에 영향 없음) ----------------
  function getMissionGalleryEmoji(value) {
    const map = {
      agency: "📋",
      purpose: "🔔",
      inclusion: "💬",
      safety: "🙈",
      transparency: "🗂️"
    };
    return map[value.id] || "🎮";
  }

  function renderMissionGalleryScreen() {
    const cardsHtml = DATA.values
      .filter(hasMission)
      .map(function (v) {
        const styleVars =
          "--gal-soft:" +
          v.colorSoft +
          ";--gal-color:" +
          v.color +
          ";--gal-top:" +
          v.colorTop +
          ";--gal-ink:" +
          v.ink +
          ";";
        return (
          '<button type="button" class="gallery-card mission-gallery-card" style="' +
          styleVars +
          '" data-action="open-gallery-mission" data-value-id="' +
          escapeHtml(v.id) +
          '">' +
          '<div class="mission-gallery-emoji-wrap" aria-hidden="true">' +
          '<span class="mission-gallery-emoji">' +
          escapeHtml(getMissionGalleryEmoji(v)) +
          "</span>" +
          "</div>" +
          '<span class="mission-gallery-value">' +
          escapeHtml(v.name) +
          "</span>" +
          '<span class="mission-gallery-title">' +
          escapeHtml(v.mission.title) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    return (
      '<section class="screen screen--gallery">' +
      renderTopbar(null) +
      '<div class="clay-card gallery-card-shell">' +
      '<div class="gallery-header">' +
      '<h1 class="gallery-title">미션 모아보기</h1>' +
      '<p class="gallery-desc">해보고 싶은 상황 미션을 골라 보세요. 배지 진행에는 영향이 없어요.</p>' +
      "</div>" +
      '<div class="gallery-grid mission-gallery-grid" aria-label="5개의 상황 미션">' +
      cardsHtml +
      "</div>" +
      "</div>" +
      '<div class="bottom-bar bottom-bar--center">' +
      '<button type="button" class="btn btn--secondary" data-action="go-start">처음으로 돌아가기</button>' +
      "</div>" +
      "</section>"
    );
  }

  // ---------------- 화면 2: 홈 큰 보드판 (배경 그림의 빈 점토 칸 5곳에 맞춤 배치) ----------------
  function renderBoardScreen() {
    const earnedCount = getEarnedCount();
    const allDone = isAllBadgesEarned();
    // 생성된 보드게임 그림의 빈 칸 5곳 중심 좌표 (가로 4:3 기준 %)
    const padPositions = [
      { x: "28.5%", y: "32.5%" }, // 1. 주도성 (왼쪽 위)
      { x: "71.9%", y: "32.5%" }, // 2. 합목적성 (오른쪽 위)
      { x: "50.1%", y: "50.0%" }, // 3. 포용성 (가운데)
      { x: "28.5%", y: "67.6%" }, // 4. 안전성 (왼쪽 아래)
      { x: "71.9%", y: "67.6%" }  // 5. 투명성 (오른쪽 아래)
    ];

    function tileHtml(v, idx) {
      const earned = Boolean(state.earnedBadges[v.id]);
      const pos = padPositions[idx] || { x: "50%", y: "50%" };
      const styleVars =
        "--tile-soft:" +
        v.colorSoft +
        ";--tile-ink:" +
        v.ink +
        ";--pad-x:" +
        pos.x +
        ";--pad-y:" +
        pos.y +
        ";";
      return (
        '<button type="button" class="board-tile board-tile--mapped ' +
        (earned ? "is-earned" : "") +
        '" style="' +
        styleVars +
        '" data-action="open-value" data-value-id="' +
        escapeHtml(v.id) +
        '">' +
        '<span class="tile-order">' +
        v.order +
        "</span>" +
        '<span class="tile-status">' +
        (earned ? "✓ 완료" : "도전") +
        "</span>" +
        renderBadge(v, "badge-slot--map", earned, "", true) +
        '<span class="tile-name">' +
        escapeHtml(v.name) +
        "</span>" +
        "</button>"
      );
    }

    return (
      '<section class="screen screen--board">' +
      renderTopbar(null) +
      '<div class="board-heading board-heading--pill">' +
      '<h1 class="board-heading-title">5가지 가치 보드판</h1>' +
      '<span class="board-heading-sep" aria-hidden="true">·</span>' +
      '<p class="board-heading-desc">' +
      (allDone
        ? "모든 배지를 모았어요! 다짐서를 만들어 보세요."
        : "빈 칸의 가치 버튼을 눌러 배지를 모아 보세요.") +
      "</p>" +
      "</div>" +
      '<div class="board-map" aria-label="5가지 가치 선택 보드">' +
      DATA.values.map(tileHtml).join("") +
      "</div>" +
      '<div class="bottom-bar bottom-bar--frosted">' +
      '<button type="button" class="btn btn--secondary btn--sm" data-action="go-start">처음으로</button>' +
      '<span class="bottom-note">모은 배지 ' +
      earnedCount +
      "개 / " +
      DATA.values.length +
      "개</span>" +
      '<button type="button" class="btn btn--primary" data-action="go-certificate"' +
      (allDone ? "" : " disabled") +
      ">" +
      (allDone ? "다짐서 만들기" : "배지 5개를 모아 주세요") +
      "</button>" +
      "</div>" +
      "</section>"
    );
  }

  // ---------------- 화면 3: 4컷 만화 (한 컷씩 크게, 4초 자동 진행, 건너뛰기 불가) ----------------
  function getComicDialogue(value, idx) {
    const dialogues = value.comic && Array.isArray(value.comic.dialogues) ? value.comic.dialogues : [];
    if (dialogues[idx]) {
      return dialogues[idx];
    }
    const captions = value.comic && Array.isArray(value.comic.captions) ? value.comic.captions : [];
    if (captions[idx]) {
      return { speaker: "", text: captions[idx], pos: "top-center", tail: "bottom" };
    }
    return null;
  }

  function renderComicBubbleHtml(dialogue) {
    if (!dialogue || !dialogue.text) {
      return "";
    }
    const posClass = "comic-bubble--pos-" + escapeHtml(dialogue.pos || "top-center");
    const tailClass = "comic-bubble--tail-" + escapeHtml(dialogue.tail || "bottom");
    const speakerHtml = dialogue.speaker
      ? '<span class="comic-bubble-speaker">' + escapeHtml(dialogue.speaker) + "</span>"
      : "";
    return (
      '<div class="comic-bubble ' +
      posClass +
      " " +
      tailClass +
      '">' +
      speakerHtml +
      '<p class="comic-bubble-text">' +
      escapeHtml(dialogue.text) +
      "</p>" +
      "</div>"
    );
  }

  function renderComicScreen(value) {
    const images = (value.comic && value.comic.images) || [];
    const total = Math.min(images.length, 4);
    const idx = Math.max(0, Math.min(state.comicIndex, Math.max(0, total - 1)));
    const isAi = Boolean(value.comic && value.comic.isAiGenerated);
    const hasAudios = Boolean(value.comic && Array.isArray(value.comic.audios) && value.comic.audios.length > 0);
    const creditText =
      (value.comic && value.comic.creditText) ||
      (hasAudios ? "그림·목소리: " + DATA.aiCreditText : "그림: " + DATA.aiCreditText);
    const currentDialogue = getComicDialogue(value, idx);

    const isGallery = state.comicMode === "gallery";
    const footerBtn = isGallery
      ? '<div class="comic-gallery-back"><button type="button" class="btn btn--secondary btn--sm" data-action="go-comic-gallery">모아보기로</button></div>'
      : "";

    return (
      '<section class="screen screen--comic">' +
      renderTopbar(isGallery ? null : value.id) +
      '<div class="comic-stage-wrap">' +
      '<div class="comic-viewer" aria-live="polite">' +
      '<div class="comic-frame" id="comicFrame">' +
      '<img id="comicImg" class="comic-img" src="' +
      escapeHtml(images[idx] || "") +
      '" alt="' +
      escapeHtml(value.name + " 만화 장면") +
      '" />' +
      '<div id="comicBubbleSlot">' +
      renderComicBubbleHtml(currentDialogue) +
      "</div>" +
      "</div>" +
      (isAi
        ? '<p class="ai-credit comic-ai-credit">' + escapeHtml(creditText) + "</p>"
        : "") +
      '<div class="comic-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="만화 진행">' +
      '<div id="comicProgressFill" class="comic-progress-fill"></div>' +
      "</div>" +
      footerBtn +
      "</div>" +
      "</div>" +
      "</section>"
    );
  }

  function animateComicProgress(idx, total, durationMs) {
    const fillEl = document.getElementById("comicProgressFill");
    if (!fillEl || total <= 0) {
      return;
    }
    const startPct = (idx / total) * 100;
    const endPct = ((idx + 1) / total) * 100;
    fillEl.style.transition = "none";
    fillEl.style.width = startPct + "%";
    void fillEl.offsetWidth;
    fillEl.style.transition = "width " + Math.max(200, Math.round(durationMs)) + "ms linear";
    fillEl.style.width = endPct + "%";
  }

  function playComicCut(value) {
    stopComicTimer();
    const myToken = comicPlayToken;
    const images = (value && value.comic && value.comic.images) || [];
    const audios = (value && value.comic && value.comic.audios) || [];
    const total = Math.min(images.length, 4);
    const idx = state.comicIndex;

    if (total === 0) {
      state.screen = "description";
      render();
      return;
    }

    function advanceNext() {
      if (myToken !== comicPlayToken || state.screen !== "comic" || state.currentValueId !== value.id) {
        return;
      }
      if (state.comicIndex < total - 1) {
        state.comicIndex += 1;
        updateComicPanel(value);
        playComicCut(value);
      } else {
        state.comicIndex = 0;
        if (state.comicMode === "gallery") {
          state.screen = "comic-gallery";
        } else {
          state.screen = "description";
        }
        render();
      }
    }

    function fallbackTimer() {
      if (myToken !== comicPlayToken || state.screen !== "comic") {
        return;
      }
      stopComicAudio();
      animateComicProgress(idx, total, COMIC_PANEL_MS);
      activeComicTimer = setTimeout(function () {
        activeComicTimer = null;
        advanceNext();
      }, COMIC_PANEL_MS);
    }

    const audioSrc = audios[idx];
    if (state.soundEnabled && audioSrc) {
      const audio = getCachedAudio(audioSrc);
      activeComicAudio = audio;
      try {
        audio.currentTime = 0;
      } catch (_) {
        // 무시
      }

      if (audio.duration && isFinite(audio.duration) && audio.duration > 0) {
        animateComicProgress(idx, total, audio.duration * 1000 + 200);
      } else {
        animateComicProgress(idx, total, COMIC_PANEL_MS);
        audio.onloadedmetadata = function () {
          if (myToken !== comicPlayToken || state.screen !== "comic") {
            return;
          }
          if (audio.duration && isFinite(audio.duration) && audio.duration > 0) {
            animateComicProgress(idx, total, audio.duration * 1000 + 200);
          }
        };
      }

      audio.onended = function () {
        if (myToken !== comicPlayToken) {
          return;
        }
        activeComicAudio = null;
        activeComicTimer = setTimeout(function () {
          activeComicTimer = null;
          advanceNext();
        }, 200);
      };

      audio.onerror = function () {
        if (myToken !== comicPlayToken) {
          return;
        }
        fallbackTimer();
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(function () {
          if (myToken !== comicPlayToken) {
            return;
          }
          fallbackTimer();
        });
      }
    } else {
      fallbackTimer();
    }
  }

  function startComicPlayback(value) {
    const images = (value && value.comic && value.comic.images) || [];
    const audios = (value && value.comic && value.comic.audios) || [];
    const total = Math.min(images.length, 4);

    // 다음 컷 그림·음성을 미리 불러와 전환 시 지연과 깜빡임을 줄임
    images.slice(0, total).forEach(function (src) {
      const preload = new Image();
      preload.src = src;
    });
    audios.slice(0, total).forEach(function (src) {
      if (src) {
        getCachedAudio(src);
      }
    });

    playComicCut(value);
  }

  function updateComicPanel(value) {
    const images = (value.comic && value.comic.images) || [];
    const idx = state.comicIndex;
    const imgEl = document.getElementById("comicImg");
    const bubbleSlot = document.getElementById("comicBubbleSlot");
    if (imgEl && images[idx]) {
      imgEl.classList.remove("is-entering");
      void imgEl.offsetWidth;
      imgEl.src = images[idx];
      imgEl.classList.add("is-entering");
    }
    if (bubbleSlot) {
      bubbleSlot.innerHTML = renderComicBubbleHtml(getComicDialogue(value, idx));
    }
  }

  // ---------------- 화면 4: 설명 ----------------
  function renderDescriptionScreen(value) {
    const nextStep = hasMission(value) ? "mission" : "pledge";
    const nextLabel = hasMission(value) ? "상황 미션 도전" : "약속 체크하기";
    const prevBtn = hasComic(value)
      ? '<button type="button" class="btn btn--secondary" data-action="go-step" data-step="comic">만화 다시 보기</button>'
      : '<button type="button" class="btn btn--secondary" data-action="go-board">보드판으로</button>';

    return (
      '<section class="screen" style="--value-soft:' +
      value.colorSoft +
      ";--value-color:" +
      value.color +
      ";--value-top:" +
      value.colorTop +
      ";--value-ink:" +
      value.ink +
      ';">' +
      renderTopbar(value.id) +
      renderStepRow(value, "description") +
      '<div class="clay-card lesson-card">' +
      '<div class="lesson-header">' +
      renderBadge(value, "badge-slot--header", Boolean(state.earnedBadges[value.id]), "", true) +
      '<div class="lesson-title-block">' +
      '<span class="lesson-kicker">' +
      value.order +
      "번째 핵심 가치</span>" +
      '<h1 class="lesson-title">' +
      escapeHtml(value.name) +
      "</h1>" +
      "</div>" +
      "</div>" +
      '<div class="description-body">' +
      '<p class="description-text">' +
      escapeHtml(value.description) +
      "</p>" +
      '<p class="description-hint">내용을 읽은 뒤 아래 버튼을 눌러 다음 단계로 넘어가세요.</p>' +
      "</div>" +
      "</div>" +
      '<div class="bottom-bar">' +
      prevBtn +
      '<button type="button" class="btn btn--primary" data-action="go-step" data-step="' +
      nextStep +
      '">' +
      nextLabel +
      "</button>" +
      "</div>" +
      "</section>"
    );
  }

  // ---------------- 화면 5: 상황 미션 (data.js 채우면 자동 표시) ----------------
  function getMissionProgressKey(valueId) {
    return state.missionMode === "gallery" ? "gallery:" + valueId : valueId;
  }

  function getMissionProgress(valueId) {
    const key = getMissionProgressKey(valueId);
    if (!state.missionProgress[key]) {
      state.missionProgress[key] = {
        pickedOrder: [],
        closedIndices: [],
        pickedIndex: null,
        hiddenIndices: [],
        placed: {},
        selectedCardIndex: null,
        wrongIndex: null,
        wrongBinId: null,
        showHint: false,
        completed: false
      };
    }
    return state.missionProgress[key];
  }

  function replayShake(el) {
    if (!el) {
      return;
    }
    el.classList.remove("is-wrong");
    void el.offsetWidth;
    el.classList.add("is-wrong");
  }

  function renderMissionResultBox(prog, mission, waitText) {
    const isGallery = state.missionMode === "gallery";
    const btnAttr = isGallery
      ? 'data-action="go-mission-gallery"'
      : 'data-action="go-step" data-step="pledge"';
    const btnLabel = isGallery ? "모아보기로" : "약속 보러 가기";

    if (prog.completed) {
      return (
        '<div class="mission-result-box is-done" role="status">' +
        '<div class="mission-result-copy">' +
        '<span class="mission-done-badge">미션 완료!</span>' +
        '<p class="mission-learned-text">' +
        escapeHtml(mission.learned || "") +
        "</p>" +
        "</div>" +
        '<button type="button" class="btn btn--primary mission-next-btn" ' +
        btnAttr +
        ">" +
        btnLabel +
        "</button>" +
        "</div>"
      );
    }

    if (prog.showHint) {
      return (
        '<div class="mission-result-box is-hint" role="status">' +
        '<div class="mission-result-copy">' +
        '<span class="mission-hint-pill">힌트</span>' +
        '<p class="mission-hint-text">' +
        escapeHtml(mission.hint || "") +
        "</p>" +
        "</div>" +
        '<button type="button" class="btn btn--primary mission-next-btn" disabled>' +
        btnLabel +
        "</button>" +
        "</div>"
      );
    }

    return (
      '<div class="mission-result-box" role="status">' +
      '<div class="mission-result-copy">' +
      '<p class="mission-guide-wait">' +
      escapeHtml(waitText) +
      "</p>" +
      "</div>" +
      '<button type="button" class="btn btn--primary mission-next-btn" disabled>' +
      btnLabel +
      "</button>" +
      "</div>"
    );
  }

  function renderMissionShell(value, topRightHtml, debotBodyHtml, resultHtml) {
    const mission = value.mission;
    const isGallery = state.missionMode === "gallery";
    const subRowHtml = isGallery
      ? '<div class="mission-gallery-bar">' +
        '<span class="mission-gallery-note">' +
        escapeHtml(value.name) +
        " · 모아보기 체험 (배지 진행에는 영향이 없어요)</span>" +
        '<button type="button" class="btn btn--secondary btn--sm mission-gallery-exit" data-action="go-mission-gallery">모아보기로</button>' +
        "</div>"
      : renderStepRow(value, "mission");

    return (
      '<section class="screen screen--mission" style="--value-soft:' +
      value.colorSoft +
      ";--value-color:" +
      value.color +
      ";--value-top:" +
      value.colorTop +
      ";--value-ink:" +
      value.ink +
      ';">' +
      renderTopbar(isGallery ? null : value.id) +
      subRowHtml +
      '<div class="clay-card mission-shell">' +
      '<div class="mission-top-head">' +
      '<span class="mission-tag-pill">' +
      escapeHtml(mission.tag || "미션") +
      "</span>" +
      '<h1 class="mission-main-title">' +
      escapeHtml(mission.title || value.name + " 상황 미션") +
      "</h1>" +
      "</div>" +
      '<div class="mission-intro">' +
      '<p class="mission-situation">' +
      escapeHtml(mission.prompt) +
      "</p>" +
      '<p class="mission-instruction">' +
      escapeHtml(mission.instruction || "") +
      "</p>" +
      "</div>" +
      '<div class="debot-frame" aria-label="디벗 체험 화면">' +
      '<div class="debot-topbar">' +
      '<span class="debot-dots" aria-hidden="true"><span></span><span></span><span></span></span>' +
      '<span class="debot-app-name">' +
      escapeHtml(mission.deviceTitle || "디벗 학습 화면") +
      "</span>" +
      topRightHtml +
      "</div>" +
      debotBodyHtml +
      "</div>" +
      resultHtml +
      "</div>" +
      "</section>"
    );
  }

  function renderOrderMissionScreen(value) {
    const mission = value.mission;
    const items = mission.items || [];
    const total = items.length;
    const prog = getMissionProgress(value.id);
    const displayOrder =
      Array.isArray(mission.displayOrder) && mission.displayOrder.length === total
        ? mission.displayOrder
        : items.map(function (_, i) {
            return i;
          });
    const nextNum = prog.pickedOrder.length + 1;

    const slotsHtml = items
      .map(function (_, i) {
        const slotNum = i + 1;
        const pickedItemIdx = prog.pickedOrder[i];
        const isFilled = pickedItemIdx !== undefined;
        const isNext = !prog.completed && slotNum === nextNum;
        const sep = i < total - 1 ? '<span class="order-slot-sep" aria-hidden="true">›</span>' : "";
        return (
          '<span class="order-slot ' +
          (isFilled ? "is-filled" : isNext ? "is-next" : "") +
          '">' +
          (isFilled ? escapeHtml(items[pickedItemIdx].emoji) : slotNum) +
          "</span>" +
          sep
        );
      })
      .join("");

    const cardsHtml = displayOrder
      .map(function (itemIdx) {
        const item = items[itemIdx];
        const pickedPos = prog.pickedOrder.indexOf(itemIdx);
        const isDone = pickedPos !== -1;
        const isWrong = prog.wrongIndex === itemIdx;
        const badgeContent = isDone ? pickedPos + 1 + " ✓" : "?";
        return (
          '<button type="button" class="order-card ' +
          (isDone ? "is-correct" : "") +
          (isWrong ? " is-wrong" : "") +
          '" data-action="pick-order-item" data-item-index="' +
          itemIdx +
          '"' +
          (isDone || prog.completed ? " disabled" : "") +
          ">" +
          '<span class="order-card-badge" aria-hidden="true">' +
          badgeContent +
          "</span>" +
          '<span class="order-card-emoji" aria-hidden="true">' +
          escapeHtml(item.emoji) +
          "</span>" +
          '<span class="order-card-text">' +
          escapeHtml(item.text) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    return renderMissionShell(
      value,
      '<div class="order-slots" aria-label="순서 진행 칸">' + slotsHtml + "</div>",
      '<div class="order-grid">' + cardsHtml + "</div>",
      renderMissionResultBox(prog, mission, nextNum + "번에 알맞은 카드를 눌러 보세요.")
    );
  }

  // 합목적성: 공부와 상관없는 알림 닫기
  function renderNotificationsMissionScreen(value) {
    const mission = value.mission;
    const items = mission.items || [];
    const prog = getMissionProgress(value.id);
    const totalToClose = items.filter(function (it) {
      return Boolean(it.shouldClose);
    }).length;
    const closedCount = prog.closedIndices.length;
    const displayOrder =
      Array.isArray(mission.displayOrder) && mission.displayOrder.length === items.length
        ? mission.displayOrder
        : items.map(function (_, i) {
            return i;
          });

    const listHtml = displayOrder
      .map(function (itemIdx) {
        const item = items[itemIdx];
        const isClosed = prog.closedIndices.indexOf(itemIdx) !== -1;
        const isWrong = prog.wrongIndex === itemIdx;
        const rowClass =
          "notif-item" +
          (isClosed ? " is-closed" : "") +
          (isWrong ? " is-wrong" : "") +
          (prog.completed && !item.shouldClose ? " is-kept" : "");
        const rightBtn = isClosed
          ? '<span class="notif-done-pill" aria-label="닫음">닫았어요 ✓</span>'
          : prog.completed && !item.shouldClose
          ? '<span class="notif-kept-pill">수업 알림 ✓</span>'
          : '<button type="button" class="notif-close-btn" data-action="close-notification" data-item-index="' +
            itemIdx +
            '" aria-label="' +
            escapeHtml(item.text) +
            ' 알림 닫기">✕</button>';

        return (
          '<div class="' +
          rowClass +
          '" data-notif-index="' +
          itemIdx +
          '">' +
          '<span class="notif-emoji" aria-hidden="true">' +
          escapeHtml(item.emoji) +
          "</span>" +
          '<span class="notif-text">' +
          escapeHtml(item.text) +
          "</span>" +
          rightBtn +
          "</div>"
        );
      })
      .join("");

    const counterHtml =
      '<span class="mission-counter-pill">닫은 알림 ' +
      closedCount +
      " / " +
      totalToClose +
      "</span>";

    return renderMissionShell(
      value,
      counterHtml,
      '<div class="notif-list">' + listHtml + "</div>",
      renderMissionResultBox(
        prog,
        mission,
        "수학 수업과 상관없는 알림의 ✕ 버튼을 눌러 닫아 보세요. (" + closedCount + "/" + totalToClose + ")"
      )
    );
  }

  // 포용성: 속상한 말을 친절한 말로 바꾸기
  function renderRewriteMissionScreen(value) {
    const mission = value.mission;
    const items = mission.items || [];
    const prog = getMissionProgress(value.id);
    const displayOrder =
      Array.isArray(mission.displayOrder) && mission.displayOrder.length === items.length
        ? mission.displayOrder
        : items.map(function (_, i) {
            return i;
          });
    const replacedItem =
      prog.pickedIndex !== null && items[prog.pickedIndex] ? items[prog.pickedIndex] : null;

    const optionsHtml = displayOrder
      .map(function (itemIdx) {
        const item = items[itemIdx];
        const isPickedRight = prog.completed && prog.pickedIndex === itemIdx;
        const isWrong = prog.wrongIndex === itemIdx;
        return (
          '<button type="button" class="rewrite-option' +
          (isPickedRight ? " is-correct" : "") +
          (isWrong ? " is-wrong" : "") +
          '" data-action="pick-rewrite" data-item-index="' +
          itemIdx +
          '"' +
          (prog.completed ? " disabled" : "") +
          ">" +
          '<span class="rewrite-option-emoji" aria-hidden="true">' +
          escapeHtml(item.emoji) +
          "</span>" +
          '<span class="rewrite-option-text">"' +
          escapeHtml(item.text) +
          '"</span>' +
          "</button>"
        );
      })
      .join("");

    const draftBubbleClass = "chat-bubble chat-bubble--mine" + (replacedItem ? " is-rewritten" : " is-draft");
    const draftLabel = replacedItem ? "바꾼 내 말풍선 ✓" : "보내기 전 내 말풍선";
    const draftText = replacedItem ? replacedItem.text : mission.originalDraft || "";

    const bodyHtml =
      '<div class="rewrite-layout">' +
      '<div class="chat-thread" aria-label="모둠 채팅 대화">' +
      '<div class="chat-row chat-row--partner">' +
      '<span class="chat-avatar" aria-hidden="true">🧒</span>' +
      '<div class="chat-bubble chat-bubble--partner">' +
      '<span class="chat-sender">짝꿍</span>' +
      '<p class="chat-msg">' +
      escapeHtml(mission.partnerMessage || "") +
      "</p>" +
      "</div>" +
      "</div>" +
      '<div class="chat-row chat-row--mine">' +
      '<div class="' +
      draftBubbleClass +
      '">' +
      '<span class="chat-sender">' +
      draftLabel +
      "</span>" +
      '<p class="chat-msg">"' +
      escapeHtml(draftText) +
      '"</p>' +
      "</div>" +
      '<span class="chat-avatar chat-avatar--mine" aria-hidden="true">' +
      (replacedItem ? "🤝" : "💬") +
      "</span>" +
      "</div>" +
      "</div>" +
      '<div class="rewrite-grid" aria-label="바꿔 넣을 말 고르기">' +
      optionsHtml +
      "</div>" +
      "</div>";

    return renderMissionShell(
      value,
      '<span class="mission-counter-pill">' + (prog.completed ? "바꾸기 완료 ✓" : "말 바꾸기") + "</span>",
      bodyHtml,
      renderMissionResultBox(prog, mission, "친구를 돕는 따뜻한 말을 눌러 내 말풍선을 바꿔 보세요.")
    );
  }

  // 안전성: 사진 속 개인정보 찾아 가리기
  function renderPrivacyMissionScreen(value) {
    const mission = value.mission;
    const items = mission.items || [];
    const prog = getMissionProgress(value.id);
    const totalToHide = items.filter(function (it) {
      return Boolean(it.shouldHide);
    }).length;
    const hiddenCount = prog.hiddenIndices.length;
    const displayOrder =
      Array.isArray(mission.displayOrder) && mission.displayOrder.length === items.length
        ? mission.displayOrder
        : items.map(function (_, i) {
            return i;
          });

    const cardsHtml = displayOrder
      .map(function (itemIdx, slotIdx) {
        const item = items[itemIdx];
        const isHidden = prog.hiddenIndices.indexOf(itemIdx) !== -1;
        const isWrong = prog.wrongIndex === itemIdx;
        const isWide = slotIdx === 4;
        const cls =
          "photo-item" +
          (isWide ? " photo-item--wide" : "") +
          (isHidden ? " is-hidden" : "") +
          (isWrong ? " is-wrong" : "") +
          (prog.completed && !item.shouldHide ? " is-safe" : "");

        const overlayHtml = isHidden
          ? '<span class="photo-sticker-mask" aria-hidden="true"><span>🙈</span><strong>가렸어요 ✓</strong></span>'
          : prog.completed && !item.shouldHide
          ? '<span class="photo-safe-pill">올려도 괜찮아요</span>'
          : "";

        return (
          '<button type="button" class="' +
          cls +
          '" data-action="toggle-privacy-item" data-item-index="' +
          itemIdx +
          '"' +
          (isHidden || prog.completed ? " disabled" : "") +
          ">" +
          '<span class="photo-item-emoji" aria-hidden="true">' +
          escapeHtml(item.emoji) +
          "</span>" +
          '<span class="photo-item-text">' +
          escapeHtml(item.text) +
          "</span>" +
          overlayHtml +
          "</button>"
        );
      })
      .join("");

    const counterHtml =
      '<span class="mission-counter-pill">가린 곳 ' +
      hiddenCount +
      " / " +
      totalToHide +
      "</span>";

    return renderMissionShell(
      value,
      counterHtml,
      '<div class="photo-preview" aria-label="책상 공부 인증 사진 미리보기">' + cardsHtml + "</div>",
      renderMissionResultBox(
        prog,
        mission,
        "위험한 개인정보·계정 정보만 눌러 스티커로 가려 보세요. (" + hiddenCount + "/" + totalToHide + ")"
      )
    );
  }

  // 투명성: 내 생각과 AI 도움 나누기 (끌어다 놓기 + 눌러서 넣기 지원)
  function renderClassifyMissionScreen(value) {
    const mission = value.mission;
    const items = mission.items || [];
    const bins = mission.bins || [];
    const prog = getMissionProgress(value.id);
    const displayOrder =
      Array.isArray(mission.displayOrder) && mission.displayOrder.length === items.length
        ? mission.displayOrder
        : items.map(function (_, i) {
            return i;
          });
    const placedCount = Object.keys(prog.placed).length;

    const remainingHtml = displayOrder
      .filter(function (itemIdx) {
        return !prog.placed[itemIdx];
      })
      .map(function (itemIdx) {
        const item = items[itemIdx];
        const isSelected = prog.selectedCardIndex === itemIdx;
        const isWrong = prog.wrongIndex === itemIdx;
        return (
          '<button type="button" class="classify-card' +
          (isSelected ? " is-selected" : "") +
          (isWrong ? " is-wrong" : "") +
          '" data-action="select-classify-card" data-drag-item="' +
          itemIdx +
          '" data-item-index="' +
          itemIdx +
          '">' +
          '<span class="classify-card-emoji" aria-hidden="true">' +
          escapeHtml(item.emoji) +
          "</span>" +
          '<span class="classify-card-text">' +
          escapeHtml(item.text) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    const trayContent = remainingHtml
      ? remainingHtml
      : '<p class="classify-all-done">모든 자료 카드를 알맞은 칸에 나누어 놓았어요! 🎉</p>';

    const binsHtml = bins
      .map(function (bin) {
        const placedHere = items
          .map(function (item, idx) {
            return { item: item, idx: idx };
          })
          .filter(function (entry) {
            return prog.placed[entry.idx] === bin.id;
          });
        const isWrongBin = prog.wrongBinId === bin.id;
        const isTargetReady = prog.selectedCardIndex !== null && !prog.completed;
        const chipsHtml = placedHere
          .map(function (entry) {
            return (
              '<span class="classify-chip" data-placed-index="' +
              entry.idx +
              '">' +
              '<span aria-hidden="true">' +
              escapeHtml(entry.item.emoji) +
              "</span> " +
              escapeHtml(entry.item.text) +
              "</span>"
            );
          })
          .join("");
        const emptyHint = placedHere.length === 0
          ? '<span class="classify-bin-empty">여기로 카드를 끌어다 놓거나 눌러서 넣어요</span>'
          : "";

        return (
          '<div class="classify-bin' +
          (isWrongBin ? " is-wrong" : "") +
          (isTargetReady ? " is-ready" : "") +
          (prog.completed ? " is-complete" : "") +
          '" data-action="pick-classify-bin" data-bin-id="' +
          escapeHtml(bin.id) +
          '" role="button" tabindex="0" aria-label="' +
          escapeHtml(bin.label) +
          ' 칸">' +
          '<div class="classify-bin-head">' +
          '<span class="classify-bin-emoji" aria-hidden="true">' +
          escapeHtml(bin.emoji) +
          "</span>" +
          '<span class="classify-bin-label">' +
          escapeHtml(bin.label) +
          "</span>" +
          '<span class="classify-bin-count">' +
          placedHere.length +
          "</span>" +
          "</div>" +
          '<div class="classify-bin-body">' +
          chipsHtml +
          emptyHint +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    const bodyHtml =
      '<div class="classify-wrap">' +
      '<div class="classify-tray" aria-label="나눌 자료 카드">' +
      trayContent +
      "</div>" +
      '<div class="classify-bins">' +
      binsHtml +
      "</div>" +
      "</div>";

    const counterHtml =
      '<span class="mission-counter-pill">분류한 카드 ' +
      placedCount +
      " / " +
      items.length +
      "</span>";

    const waitText =
      prog.selectedCardIndex !== null
        ? "이제 아래 두 칸 중 알맞은 칸을 눌러 넣어 보세요!"
        : "카드를 아래 칸으로 끌어다 놓거나, 카드를 누른 뒤 칸을 눌러 보세요.";

    return renderMissionShell(
      value,
      counterHtml,
      bodyHtml,
      renderMissionResultBox(prog, mission, waitText)
    );
  }

  function handleClassifyDrop(itemIdx, binId) {
    const value = getValue(state.currentValueId);
    const mission = value && value.mission;
    if (!mission || mission.type !== "classify") {
      return;
    }
    const prog = getMissionProgress(value.id);
    if (prog.completed || prog.placed[itemIdx]) {
      return;
    }
    const item = mission.items[itemIdx];
    if (!item) {
      return;
    }

    if (item.target === binId) {
      prog.placed[itemIdx] = binId;
      prog.selectedCardIndex = null;
      prog.wrongIndex = null;
      prog.wrongBinId = null;
      prog.showHint = false;
      if (Object.keys(prog.placed).length === mission.items.length) {
        prog.completed = true;
      }
      render();
      const chip = appEl.querySelector('[data-placed-index="' + itemIdx + '"]');
      triggerSquash(chip);
    } else {
      prog.wrongIndex = itemIdx;
      prog.wrongBinId = binId;
      prog.showHint = true;
      prog.selectedCardIndex = null;
      render();
      replayShake(appEl.querySelector('.classify-card[data-item-index="' + itemIdx + '"]'));
      replayShake(appEl.querySelector('.classify-bin[data-bin-id="' + binId + '"]'));
    }
  }

  function bindClassifyDrag() {
    const cards = appEl.querySelectorAll(".classify-card[data-drag-item]");
    const bins = appEl.querySelectorAll(".classify-bin[data-bin-id]");
    if (!cards.length || !bins.length) {
      return;
    }

    function findBinAt(clientX, clientY) {
      for (let i = 0; i < bins.length; i += 1) {
        const rect = bins[i].getBoundingClientRect();
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          return bins[i];
        }
      }
      return null;
    }

    cards.forEach(function (card) {
      card.addEventListener("pointerdown", function (e) {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") {
          return;
        }
        const itemIdx = Number(card.getAttribute("data-drag-item"));
        const startX = e.clientX;
        const startY = e.clientY;
        const rect = card.getBoundingClientRect();
        const offsetX = startX - rect.left;
        const offsetY = startY - rect.top;
        let dragging = false;
        let ghost = null;
        let hoveredBin = null;

        try {
          card.setPointerCapture(e.pointerId);
        } catch (_) {
          // 무시
        }

        function setHovered(binEl) {
          if (hoveredBin === binEl) {
            return;
          }
          if (hoveredBin) {
            hoveredBin.classList.remove("is-drop-hover");
          }
          hoveredBin = binEl;
          if (hoveredBin) {
            hoveredBin.classList.add("is-drop-hover");
          }
        }

        function cleanup() {
          card.removeEventListener("pointermove", onMove);
          card.removeEventListener("pointerup", onUp);
          card.removeEventListener("pointercancel", onCancel);
          card.classList.remove("is-dragging-source");
          setHovered(null);
          if (ghost && ghost.parentNode) {
            ghost.parentNode.removeChild(ghost);
          }
          ghost = null;
        }

        function onMove(ev) {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (!dragging && Math.hypot(dx, dy) > 8) {
            dragging = true;
            ghost = card.cloneNode(true);
            ghost.classList.remove("is-wrong", "is-selected");
            ghost.classList.add("drag-ghost");
            ghost.style.width = rect.width + "px";
            ghost.style.height = rect.height + "px";
            document.body.appendChild(ghost);
            card.classList.add("is-dragging-source");
          }
          if (dragging && ghost) {
            ev.preventDefault();
            ghost.style.left = ev.clientX - offsetX + "px";
            ghost.style.top = ev.clientY - offsetY + "px";
            setHovered(findBinAt(ev.clientX, ev.clientY));
          }
        }

        function onUp(ev) {
          const wasDragging = dragging;
          const dropBin = wasDragging ? findBinAt(ev.clientX, ev.clientY) : null;
          cleanup();
          if (wasDragging) {
            if (dropBin) {
              card.setAttribute("data-skip-click", "1");
              handleClassifyDrop(itemIdx, dropBin.getAttribute("data-bin-id"));
            } else {
              card.setAttribute("data-skip-click", "1");
              setTimeout(function () {
                card.removeAttribute("data-skip-click");
              }, 80);
            }
          }
        }

        function onCancel() {
          cleanup();
        }

        card.addEventListener("pointermove", onMove);
        card.addEventListener("pointerup", onUp);
        card.addEventListener("pointercancel", onCancel);
      });
    });
  }

  function renderMissionScreen(value) {
    const mission = value.mission;
    if (mission && mission.type === "order") {
      return renderOrderMissionScreen(value);
    }
    if (mission && mission.type === "notifications") {
      return renderNotificationsMissionScreen(value);
    }
    if (mission && mission.type === "rewrite") {
      return renderRewriteMissionScreen(value);
    }
    if (mission && mission.type === "privacy") {
      return renderPrivacyMissionScreen(value);
    }
    if (mission && mission.type === "classify") {
      return renderClassifyMissionScreen(value);
    }

    const picked = state.missionChoice[value.id];
    const hasAnswer = typeof mission.answerIndex === "number" && mission.answerIndex >= 0;
    const optionsHtml = (mission.options || [])
      .map(function (opt, idx) {
        let cls = "";
        if (picked === idx) {
          cls = hasAnswer && idx === mission.answerIndex ? "is-correct" : "is-selected";
        }
        return (
          '<button type="button" class="mission-option ' +
          cls +
          '" data-action="pick-mission" data-option-index="' +
          idx +
          '">' +
          (idx + 1) +
          ". " +
          escapeHtml(opt) +
          "</button>"
        );
      })
      .join("");

    const imgHtml = mission.image
      ? '<div class="mission-image-wrap">' +
        '<img src="' +
        escapeHtml(mission.image) +
        '" alt="' +
        escapeHtml(value.name + " 미션 그림") +
        '" />' +
        (mission.isAiGenerated
          ? '<p class="ai-credit">' + escapeHtml(DATA.aiCreditText) + "</p>"
          : "") +
        "</div>"
      : "";

    const feedbackText =
      picked !== undefined
        ? mission.feedback ||
          (hasAnswer && picked === mission.answerIndex
            ? "정답이에요! 다음 단계로 이동해 보세요."
            : "다시 생각해 보거나 약속 체크로 넘어가도 좋아요.")
        : "";

    return (
      '<section class="screen">' +
      renderTopbar(value.id) +
      renderStepRow(value, "mission") +
      '<div class="clay-card lesson-card">' +
      '<div class="lesson-header">' +
      renderBadge(value, "badge-slot--header", Boolean(state.earnedBadges[value.id]), "", true) +
      '<div class="lesson-title-block">' +
      '<span class="lesson-kicker">' +
      value.order +
      "번째 가치 · 상황 미션</span>" +
      '<h1 class="lesson-title">' +
      escapeHtml(mission.title || value.name + " 상황 미션") +
      "</h1>" +
      "</div>" +
      "</div>" +
      '<div class="mission-body">' +
      '<p class="mission-prompt">' +
      escapeHtml(mission.prompt) +
      "</p>" +
      imgHtml +
      '<div class="mission-options">' +
      optionsHtml +
      "</div>" +
      '<p class="mission-feedback">' +
      escapeHtml(feedbackText) +
      "</p>" +
      "</div>" +
      "</div>" +
      '<div class="bottom-bar">' +
      '<button type="button" class="btn btn--secondary" data-action="go-step" data-step="description">설명으로</button>' +
      '<button type="button" class="btn btn--primary" data-action="go-step" data-step="pledge"' +
      ((mission.options || []).length > 0 && picked === undefined ? " disabled" : "") +
      ">약속 체크하기</button>" +
      "</div>" +
      "</section>"
    );
  }

  // ---------------- 화면 6: 약속 체크 ----------------
  function renderPledgeScreen(value) {
    const checks = state.pledgeChecks[value.id] || [];
    const checkedCount = checks.filter(Boolean).length;
    const total = value.pledges.length;
    const allChecked = checkedCount === total;
    const prevStep = hasMission(value) ? "mission" : "description";
    const prevLabel = hasMission(value) ? "미션으로" : "설명으로";

    const barsHtml = value.pledges
      .map(function (_, idx) {
        return (
          '<span class="pledge-bar ' + (checks[idx] ? "is-done" : "") + '"></span>'
        );
      })
      .join("");

    const listHtml = value.pledges
      .map(function (text, idx) {
        const isChecked = Boolean(checks[idx]);
        return (
          '<button type="button" class="pledge-item ' +
          (isChecked ? "is-checked" : "") +
          '" role="checkbox" aria-checked="' +
          (isChecked ? "true" : "false") +
          '" data-action="toggle-pledge" data-pledge-index="' +
          idx +
          '">' +
          '<span class="pledge-check-circle" aria-hidden="true">' +
          (isChecked ? "✓" : idx + 1) +
          "</span>" +
          '<span class="pledge-text">' +
          escapeHtml(text) +
          "</span>" +
          '<span class="pledge-state-label">' +
          (isChecked ? "약속 완료" : "눌러서 체크") +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    return (
      '<section class="screen" style="--value-soft:' +
      value.colorSoft +
      ";--value-color:" +
      value.color +
      ";--value-top:" +
      value.colorTop +
      ";--value-ink:" +
      value.ink +
      ';">' +
      renderTopbar(value.id) +
      renderStepRow(value, "pledge") +
      '<div class="clay-card lesson-card">' +
      '<div class="lesson-header">' +
      renderBadge(value, "badge-slot--header", Boolean(state.earnedBadges[value.id]), "", true) +
      '<div class="lesson-title-block">' +
      '<span class="lesson-kicker">약속 ' +
      total +
      "개 중 " +
      checkedCount +
      "개 완료</span>" +
      '<h1 class="lesson-title">' +
      escapeHtml(value.name) +
      " 약속 체크</h1>" +
      "</div>" +
      "</div>" +
      '<div class="pledge-progress-bars" aria-hidden="true">' +
      barsHtml +
      "</div>" +
      '<div class="pledge-list">' +
      listHtml +
      "</div>" +
      "</div>" +
      '<div class="bottom-bar">' +
      '<button type="button" class="btn btn--secondary" data-action="go-step" data-step="' +
      prevStep +
      '">' +
      prevLabel +
      "</button>" +
      '<button type="button" class="btn btn--primary" data-action="earn-badge"' +
      (allChecked ? "" : " disabled") +
      ">" +
      (allChecked ? "배지 받기" : "약속 3개를 모두 체크해요") +
      "</button>" +
      "</div>" +
      "</section>"
    );
  }

  // ---------------- 화면 7: 배지 획득 (톡! 튕기며 색종이 폭죽) ----------------
  function renderBadgeScreen(value) {
    const earnedCount = getEarnedCount();
    const allDone = isAllBadgesEarned();
    const pillsHtml = DATA.values
      .map(function (v) {
        const earned = Boolean(state.earnedBadges[v.id]);
        const styleVars =
          "--pill-top:" + v.colorTop + ";--pill-color:" + v.color + ";";
        return (
          '<span class="badge-pill-bar ' +
          (earned ? "is-earned" : "") +
          '" style="' +
          styleVars +
          '" aria-hidden="true"></span>'
        );
      })
      .join("");

    const burstRaysHtml = Array.from({ length: 12 })
      .map(function (_, i) {
        return '<span class="burst-ray" style="--ray-i:' + i + ';"></span>';
      })
      .join("");

    return (
      '<section class="screen">' +
      '<canvas id="confettiCanvas" class="confetti-canvas" aria-hidden="true"></canvas>' +
      renderTopbar(value.id) +
      renderStepRow(value, "badge") +
      '<div class="badge-celebration-wrap">' +
      '<div class="clay-card badge-card">' +
      '<span class="plus-badge-pill">+1 배지</span>' +
      '<div class="badge-burst-wrap" style="--burst-color:' +
      value.color +
      ";--burst-deep:" +
      value.colorDeep +
      ';">' +
      '<span class="burst-ring" aria-hidden="true"></span>' +
      '<span class="burst-ring burst-ring--second" aria-hidden="true"></span>' +
      '<div class="burst-rays" aria-hidden="true">' +
      burstRaysHtml +
      "</div>" +
      renderBadge(value, "badge-slot--hero", true, "badge-token-animate", true) +
      "</div>" +
      '<h1 class="badge-title">' +
      escapeHtml(value.badge.name) +
      " 획득!</h1>" +
      '<p class="badge-desc">' +
      escapeHtml(value.name) +
      " 약속 3개를 모두 지켰어요. (모은 배지 " +
      earnedCount +
      "/" +
      DATA.values.length +
      ")</p>" +
      '<div class="badge-pills-row">' +
      pillsHtml +
      "</div>" +
      '<div class="badge-actions">' +
      '<button type="button" class="btn btn--secondary" data-action="go-board">보드판으로 돌아가기</button>' +
      (allDone
        ? '<button type="button" class="btn btn--primary" data-action="go-certificate">다짐서 만들러 가기</button>'
        : "") +
      "</div>" +
      "</div>" +
      "</div>" +
      "</section>"
    );
  }

  // ---------------- 화면 8: 다짐서 (보드게임 규칙판형 가로 5칸 + 하단 서명) ----------------
  function renderCertificateScreen() {
    const isPreview = state.certMode === "preview";
    const columnsHtml = DATA.values
      .map(function (v) {
        const earned = isPreview ? true : Boolean(state.earnedBadges[v.id]);
        const styleVars =
          "--col-soft:" + v.colorSoft + ";--col-ink:" + v.ink + ";";
        const pledgeItems = v.pledges
          .map(function (p, idx) {
            return (
              '<li class="cert-pledge-item">' +
              '<span class="cert-pledge-num">' +
              (idx + 1) +
              "</span>" +
              "<span>" +
              escapeHtml(p) +
              "</span>" +
              "</li>"
            );
          })
          .join("");
        return (
          '<article class="cert-col" style="' +
          styleVars +
          '">' +
          renderBadge(v, "badge-slot--cert", earned, "", true) +
          '<h2 class="cert-col-name">' +
          escapeHtml(v.name) +
          "</h2>" +
          '<ul class="cert-pledge-list">' +
          pledgeItems +
          "</ul>" +
          "</article>"
        );
      })
      .join("");

    const nameAlert =
      !isPreview && (state.certAlertField === "name" || state.certAlertField === "both");
    const signAlert =
      !isPreview && (state.certAlertField === "sign" || state.certAlertField === "both");
    const previewPillHtml = isPreview
      ? '<span class="cert-preview-pill">인증서 예시</span>'
      : "";

    const nameInputHtml = isPreview
      ? '<input id="studentNameInput" class="cert-name-input cert-name-input--preview" type="text" value="신천초 어린이 (예시)" readonly aria-readonly="true" />'
      : '<input id="studentNameInput" class="cert-name-input" type="text" maxlength="20" placeholder="이름을 적어 주세요" value="' +
        escapeHtml(state.studentName) +
        '" autocomplete="off" />';

    const clearBtnHtml = isPreview
      ? '<span class="cert-preview-tag">예시 서명</span>'
      : '<button type="button" class="cert-clear-btn" data-action="clear-sign">지우기</button>';

    const signPlaceholderHtml = isPreview
      ? ""
      : '<span id="signPlaceholder" class="cert-sign-placeholder"' +
        (state.signatureStrokes.length > 0 ? ' style="display:none;"' : "") +
        ">여기에 손가락이나 마우스로 서명해 주세요</span>";

    const actionsHtml = isPreview
      ? '<div class="cert-actions">' +
        '<span class="cert-preview-note">배지 5개를 모두 모으면 내 이름과 서명으로 다짐서를 만들어 PNG로 저장할 수 있어요.</span>' +
        '<div class="cert-actions-right">' +
        '<button type="button" class="btn btn--secondary btn--sm" data-action="go-start">처음으로 돌아가기</button>' +
        '<button type="button" class="btn btn--primary btn--sm" data-action="go-board">보드게임 시작하기</button>' +
        "</div>" +
        "</div>"
      : '<div class="cert-actions">' +
        '<button type="button" class="btn btn--secondary btn--sm" data-action="go-board">보드판</button>' +
        '<div class="cert-actions-right">' +
        '<button type="button" class="btn btn--secondary btn--sm" data-action="reset-all">처음부터 다시</button>' +
        '<button type="button" class="btn btn--primary" data-action="download-png">PNG로 내려받기</button>' +
        "</div>" +
        "</div>";

    return (
      '<section class="screen cert-screen">' +
      '<div class="cert-sheet">' +
      '<div class="cert-header">' +
      '<div class="cert-header-left">' +
      renderEmblem("emblem-box--cert", true) +
      "<div>" +
      '<p class="cert-school">' +
      escapeHtml(DATA.schoolName) +
      "</p>" +
      '<div class="cert-title-row">' +
      '<h1 class="cert-title">' +
      escapeHtml(DATA.certificateTitle) +
      "</h1>" +
      previewPillHtml +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="cert-header-right">' +
      '<div class="cert-date-block">' +
      '<p class="cert-subtitle">' +
      escapeHtml(DATA.certificateSubtitle) +
      "</p>" +
      '<p class="cert-date">' +
      escapeHtml(getKoreanToday()) +
      "</p>" +
      "</div>" +
      renderSoundToggleBtn() +
      "</div>" +
      "</div>" +
      '<div class="cert-grid" aria-label="가치별 약속 15개">' +
      columnsHtml +
      "</div>" +
      '<p class="cert-statement">' +
      escapeHtml(DATA.pledgeStatement) +
      "</p>" +
      '<div class="cert-sign-row">' +
      '<div class="cert-field ' +
      (nameAlert ? "is-alert" : "") +
      '" id="certNameField">' +
      '<label class="cert-label" for="studentNameInput">이름</label>' +
      nameInputHtml +
      "</div>" +
      '<div class="cert-field ' +
      (signAlert ? "is-alert" : "") +
      '" id="certSignField">' +
      '<div class="cert-label-row">' +
      '<span class="cert-label">서명</span>' +
      clearBtnHtml +
      "</div>" +
      '<div class="cert-sign-pad-wrap">' +
      '<canvas id="signCanvas" class="cert-sign-canvas' +
      (isPreview ? " is-preview" : "") +
      '" aria-label="서명 입력 패드"></canvas>' +
      signPlaceholderHtml +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>" +
      actionsHtml +
      "</section>"
    );
  }

  // ---------------- 화면 렌더러 ----------------
  function render() {
    stopConfetti();
    stopComicTimer();
    const currentValue = state.currentValueId ? getValue(state.currentValueId) : null;
    let html = "";

    switch (state.screen) {
      case "start":
        html = renderStartScreen();
        break;
      case "comic-gallery":
        html = renderComicGalleryScreen();
        break;
      case "mission-gallery":
        html = renderMissionGalleryScreen();
        break;
      case "board":
        html = renderBoardScreen();
        break;
      case "comic":
        html = renderComicScreen(currentValue);
        break;
      case "description":
        html = renderDescriptionScreen(currentValue);
        break;
      case "mission":
        html = renderMissionScreen(currentValue);
        break;
      case "pledge":
        html = renderPledgeScreen(currentValue);
        break;
      case "badge":
        html = renderBadgeScreen(currentValue);
        break;
      case "certificate":
        html = renderCertificateScreen();
        break;
      default:
        html = renderStartScreen();
    }

    // 무대 배경 모드 (시작·보드판: 선명한 배경 그림 / 나머지 화면: 같은 그림 연하게)
    if (DATA.backgroundImage) {
      stageEl.style.setProperty("--bg-image", 'url("' + DATA.backgroundImage + '")');
    }
    const isVividBg = state.screen === "start" || state.screen === "board";
    stageEl.classList.toggle("has-bg-image", Boolean(DATA.backgroundImage));
    stageEl.classList.toggle("is-bg-vivid", isVividBg);
    stageEl.classList.toggle("is-bg-soft", !isVividBg);

    appEl.innerHTML = html;

    if (state.screen === "comic") {
      startComicPlayback(currentValue);
    } else if (state.screen === "mission" && currentValue && currentValue.mission && currentValue.mission.type === "classify") {
      bindClassifyDrag();
    } else if (state.screen === "badge") {
      launchConfetti(currentValue);
    } else if (state.screen === "certificate") {
      bindCertificateInputs();
    }
  }

  // ---------------- 배지 획득 Burst(터지듯 퍼지기) 폭죽 ----------------
  function drawStarShape(ctx, size) {
    ctx.beginPath();
    for (let k = 0; k < 8; k += 1) {
      const r = k % 2 === 0 ? size : size * 0.36;
      const a = (k * Math.PI) / 4;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (k === 0) {
        ctx.moveTo(sx, sy);
      } else {
        ctx.lineTo(sx, sy);
      }
    }
    ctx.closePath();
    ctx.fill();
  }

  function launchConfetti(value) {
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      return;
    }
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    const rect = stageEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    // 배지 토큰 정중앙에서 사방(360도)으로 Burst!
    let originX = w * 0.5;
    let originY = h * 0.42;
    const heroEl = stageEl.querySelector(".badge-burst-wrap .badge-slot");
    if (heroEl) {
      const hRect = heroEl.getBoundingClientRect();
      originX = hRect.left - rect.left + hRect.width / 2;
      originY = hRect.top - rect.top + hRect.height / 2;
    }

    const baseColor = (value && value.color) || "#FFE184";
    const deepColor = (value && value.colorDeep) || "#8F6EF2";
    const palette = [
      baseColor,
      deepColor,
      "#FFCA3A",
      "#38B6FF",
      "#2EE59D",
      "#FF5D9E",
      "#A78BFA",
      "#FFFFFF"
    ];
    const pieces = [];

    for (let i = 0; i < 88; i += 1) {
      const angle = (Math.PI * 2 * i) / 88 + (Math.random() - 0.5) * 0.28;
      const tier = i % 3;
      const speed = tier === 0 ? 11 + Math.random() * 6 : tier === 1 ? 6 + Math.random() * 5 : 3 + Math.random() * 4;
      pieces.push({
        x: originX + Math.cos(angle) * 12,
        y: originY + Math.sin(angle) * 12,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: tier === 2 ? 7 + Math.random() * 5 : 6 + Math.random() * 7,
        color: palette[i % palette.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
        shape: i % 4 === 0 ? "star" : i % 3 === 0 ? "circle" : "rect",
        life: 0,
        maxLife: 62 + Math.floor(Math.random() * 34)
      });
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      let alive = 0;

      for (let i = 0; i < pieces.length; i += 1) {
        const p = pieces[i];
        p.life += 1;
        if (p.life > p.maxLife) {
          continue;
        }
        alive += 1;
        p.vy += 0.2;
        p.vx *= 0.945;
        p.vy *= 0.965;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;

        const alpha = Math.max(0, 1 - Math.max(0, p.life - p.maxLife * 0.48) / (p.maxLife * 0.52));
        const scale = p.life < 10 ? 0.4 + (p.life / 10) * 0.65 : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(scale, scale);
        ctx.fillStyle = p.color;
        if (p.shape === "star") {
          drawStarShape(ctx, p.size * 0.85);
        } else if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.62, -p.size * 0.34, p.size * 1.24, p.size * 0.68);
        }
        ctx.restore();
      }

      if (alive > 0) {
        activeConfettiRaf = requestAnimationFrame(tick);
      } else {
        activeConfettiRaf = null;
      }
    }

    activeConfettiRaf = requestAnimationFrame(tick);
  }

  // ---------------- 다짐서 이름·서명 패드 연결 ----------------
  function bindCertificateInputs() {
    const nameInput = document.getElementById("studentNameInput");
    const nameField = document.getElementById("certNameField");
    const signField = document.getElementById("certSignField");
    const canvas = document.getElementById("signCanvas");
    const placeholder = document.getElementById("signPlaceholder");

    const isPreview = state.certMode === "preview";

    if (nameInput && !isPreview) {
      nameInput.addEventListener("input", function () {
        state.studentName = nameInput.value;
        if (state.studentName.trim().length > 0 && nameField) {
          nameField.classList.remove("is-alert");
        }
      });
    }

    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");

    function resizeAndRedraw() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStrokes(
        ctx,
        rect.width,
        rect.height,
        isPreview ? "#8F6EF2" : "#2D2642",
        2.8,
        isPreview ? PREVIEW_SIGN_STROKES : state.signatureStrokes
      );
    }

    if (isPreview) {
      requestAnimationFrame(resizeAndRedraw);
      return;
    }

    function getNormPoint(e) {
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      return { x: x, y: y };
    }

    let drawing = false;

    canvas.addEventListener("pointerdown", function (e) {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      state.signatureStrokes.push([getNormPoint(e)]);
      if (placeholder) {
        placeholder.style.display = "none";
      }
      if (signField) {
        signField.classList.remove("is-alert");
      }
      resizeAndRedraw();
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!drawing) {
        return;
      }
      const stroke = state.signatureStrokes[state.signatureStrokes.length - 1];
      if (!stroke) {
        return;
      }
      stroke.push(getNormPoint(e));
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      drawStrokes(ctx, rect.width, rect.height, "#2D2642", 2.8);
    });

    function endStroke(e) {
      if (!drawing) {
        return;
      }
      drawing = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {
        // 무시
      }
    }

    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);

    requestAnimationFrame(resizeAndRedraw);
  }

  function drawStrokes(ctx, w, h, color, lineWidth, strokeList) {
    const list = strokeList || state.signatureStrokes;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let i = 0; i < list.length; i += 1) {
      const pts = list[i];
      if (!pts || pts.length === 0) {
        continue;
      }
      ctx.beginPath();
      if (pts.length === 1) {
        ctx.arc(pts[0].x * w, pts[0].y * h, lineWidth * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.moveTo(pts[0].x * w, pts[0].y * h);
        for (let j = 1; j < pts.length; j += 1) {
          ctx.lineTo(pts[j].x * w, pts[j].y * h);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---------------- 다짐서 PNG 내려받기 (1600×1200, 4:3 보드게임 규칙판형) ----------------
  function drawRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrapKoreanText(ctx, text, maxWidth) {
    const words = String(text || "").split(/\s+/);
    const lines = [];
    let current = "";

    function pushLongWord(word) {
      let chunk = "";
      for (let i = 0; i < word.length; i += 1) {
        const test = chunk + word[i];
        if (ctx.measureText(test).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = word[i];
        } else {
          chunk = test;
        }
      }
      return chunk;
    }

    for (let i = 0; i < words.length; i += 1) {
      const word = words[i];
      const testLine = current ? current + " " + word : word;
      if (ctx.measureText(testLine).width <= maxWidth) {
        current = testLine;
      } else {
        if (current) {
          lines.push(current);
        }
        if (ctx.measureText(word).width > maxWidth) {
          current = pushLongWord(word);
        } else {
          current = word;
        }
      }
    }
    if (current) {
      lines.push(current);
    }
    return lines.length > 0 ? lines : [""];
  }

  function loadOptionalImage(src) {
    return new Promise(function (resolve) {
      if (!src || !String(src).trim()) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  }

  function drawContainedImage(ctx, img, x, y, w, h, grayscale) {
    const scale = Math.min(w / img.width, h / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    ctx.save();
    if (grayscale && "filter" in ctx) {
      ctx.filter = "grayscale(100%)";
    }
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  async function downloadCertificatePng() {
    const trimmedName = state.studentName.trim();
    const hasSign = state.signatureStrokes.length > 0;

    if (!trimmedName || !hasSign) {
      state.certAlertField = !trimmedName && !hasSign ? "both" : !trimmedName ? "name" : "sign";
      const nameField = document.getElementById("certNameField");
      const signField = document.getElementById("certSignField");
      if (nameField) {
        nameField.classList.toggle("is-alert", !trimmedName);
      }
      if (signField) {
        signField.classList.toggle("is-alert", !hasSign);
      }
      if (!trimmedName && !hasSign) {
        showToast("이름을 적고 서명을 그린 뒤 내려받아 주세요.");
      } else if (!trimmedName) {
        showToast("이름을 먼저 적어 주세요.");
      } else {
        showToast("서명 칸에 서명을 먼저 그려 주세요.");
      }
      return;
    }

    state.certAlertField = "";

    // 웹폰트 로딩 대기 (최대 1초)
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise(function (resolve) {
            setTimeout(resolve, 1000);
          })
        ]);
      } catch (_) {
        // 무시
      }
    }

    // 교표·배지 이미지(설정된 경우에만) 불러오기
    const emblemImg = await loadOptionalImage(DATA.emblem && DATA.emblem.image);
    const badgeImgs = await Promise.all(
      DATA.values.map(function (v) {
        return loadOptionalImage(v.badge && v.badge.image);
      })
    );

    const W = 1600;
    const H = 1200;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const fontDisplay = '"Jua", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    const fontBody = '"Gowun Dodum", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

    // 배경 파스텔 그라데이션
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#FEEEF6");
    bgGrad.addColorStop(0.5, "#FCFAFF");
    bgGrad.addColorStop(1, "#E5F1FF");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 장식 점토 구체
    function drawOrb(cx, cy, r, c1, c2) {
      const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }
    drawOrb(90, 1080, 110, "#CEF8E3", "#7CDDB0");
    drawOrb(1510, 1050, 88, "#FFF4C6", "#F7CA54");
    drawOrb(1490, 110, 62, "#FFDCE9", "#FFA0C4");
    drawOrb(100, 120, 52, "#DAF1FF", "#90D0FF");

    // 규칙판 본체 흰색 클레이 프레임
    const fx = 64;
    const fy = 56;
    const fw = W - 128;
    const fh = H - 112;
    ctx.save();
    ctx.shadowColor = "rgba(114, 98, 168, 0.18)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    drawRoundRect(ctx, fx, fy, fw, fh, 44);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.restore();

    drawRoundRect(ctx, fx, fy, fw, fh, 44);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#E4DBFF";
    ctx.stroke();

    // 헤더 영역 (교표 + 학교명 + 제목 + 부제 + 날짜)
    const ex = fx + 52;
    const ey = fy + 42;
    const es = 86;
    if (emblemImg) {
      drawContainedImage(ctx, emblemImg, ex, ey, es, es, false);
      if (DATA.emblem.isAiGenerated) {
        ctx.font = "13px " + fontBody;
        ctx.fillStyle = "#7C8092";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(DATA.aiCreditText, ex + es / 2, ey + es + 4);
      }
    } else {
      drawRoundRect(ctx, ex, ey, es, es, 22);
      const eGrad = ctx.createLinearGradient(0, ey, 0, ey + es);
      eGrad.addColorStop(0, "#ECEEF3");
      eGrad.addColorStop(1, "#D8DCE4");
      ctx.fillStyle = eGrad;
      ctx.fill();
      ctx.font = "22px " + fontDisplay;
      ctx.fillStyle = "#5C6170";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((DATA.emblem && DATA.emblem.label) || "교표", ex + es / 2, ey + es / 2 + 2);
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "24px " + fontBody;
    ctx.fillStyle = "#5C5473";
    ctx.fillText(DATA.schoolName, ex + es + 24, ey + 8);
    ctx.font = "46px " + fontDisplay;
    ctx.fillStyle = "#2D2642";
    ctx.fillText(DATA.certificateTitle, ex + es + 24, ey + 38);

    ctx.textAlign = "right";
    ctx.font = "24px " + fontDisplay;
    ctx.fillStyle = "#6D4CD1";
    ctx.fillText(DATA.certificateSubtitle, fx + fw - 52, ey + 14);
    ctx.font = "26px " + fontBody;
    ctx.fillStyle = "#5C5473";
    ctx.fillText(getKoreanToday(), fx + fw - 52, ey + 48);

    // 가로 5칸 규칙판 카드 (약속 15개 전부)
    const gridX = fx + 44;
    const gridY = fy + 168;
    const gridW = fw - 88;
    const gridH = 588;
    const colGap = 20;
    const colW = (gridW - colGap * 4) / 5;

    DATA.values.forEach(function (v, idx) {
      const cx = gridX + idx * (colW + colGap);
      const earned = Boolean(state.earnedBadges[v.id]);

      drawRoundRect(ctx, cx, gridY, colW, gridH, 28);
      ctx.fillStyle = v.colorSoft;
      ctx.fill();

      // 배지 자리 (이미지 있으면 네모 배경 없이 홀로그램 스티커 모양 그대로 합성)
      const bs = 104;
      const bx = cx + (colW - bs) / 2;
      const by = gridY + 22;
      const bImg = badgeImgs[idx];
      let nameOffsetY = by + bs + 18;

      if (bImg) {
        ctx.save();
        if (!earned) {
          ctx.globalAlpha = 0.92;
        }
        drawContainedImage(ctx, bImg, bx - 4, by - 4, bs + 8, bs + 8, false);
        ctx.restore();
      } else {
        drawRoundRect(ctx, bx, by, bs, bs, 28);
        const bGrad = ctx.createLinearGradient(0, by, 0, by + bs);
        if (earned) {
          bGrad.addColorStop(0, v.colorTop);
          bGrad.addColorStop(1, v.color);
        } else {
          bGrad.addColorStop(0, "#EFF1F5");
          bGrad.addColorStop(1, "#D8DCE4");
        }
        ctx.fillStyle = bGrad;
        ctx.fill();
        ctx.font = "21px " + fontDisplay;
        ctx.fillStyle = earned ? v.ink : "#5C6170";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const bLines = wrapKoreanText(ctx, (v.badge && v.badge.name) || v.name + " 배지", bs - 18);
        const lh = 25;
        const startY = by + bs / 2 - ((bLines.length - 1) * lh) / 2;
        bLines.forEach(function (line, li) {
          ctx.fillText(line, bx + bs / 2, startY + li * lh);
        });
      }

      // 가치 이름
      ctx.font = "28px " + fontDisplay;
      ctx.fillStyle = v.ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(v.name, cx + colW / 2, nameOffsetY);

      // 약속 3개 카드 (총 15개 전부 표시 · 출처 포함 잘림 방지)
      const listTop = by + bs + 62;
      const listH = gridY + gridH - listTop - 18;
      const pGap = 11;
      const pH = (listH - pGap * 2) / 3;

      v.pledges.forEach(function (pText, pIdx) {
        const px = cx + 11;
        const py = listTop + pIdx * (pH + pGap);
        const pw = colW - 22;
        drawRoundRect(ctx, px, py, pw, pH, 16);
        ctx.fillStyle = "rgba(255,255,255,0.94)";
        ctx.fill();

        const maxTextW = pw - 42;
        let pFontSize = 17;
        ctx.font = pFontSize + "px " + fontBody;
        let wrapped = wrapKoreanText(ctx, pText, maxTextW);
        if (wrapped.length > 5) {
          pFontSize = 15;
          ctx.font = pFontSize + "px " + fontBody;
          wrapped = wrapKoreanText(ctx, pText, maxTextW);
        }
        const lineH = pFontSize + 4;
        const blockH = wrapped.length * lineH;
        const textStartY = py + Math.max(10, (pH - blockH) / 2);

        ctx.font = "16px " + fontDisplay;
        ctx.fillStyle = v.ink;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(String(pIdx + 1) + ".", px + 11, textStartY + 1);

        ctx.font = pFontSize + "px " + fontBody;
        ctx.fillStyle = "#2D2642";
        wrapped.slice(0, 6).forEach(function (line, li) {
          ctx.fillText(line, px + 31, textStartY + li * lineH);
        });
      });
    });

    // 다짐 문구
    const stY = gridY + gridH + 28;
    const stH = 82;
    drawRoundRect(ctx, gridX, stY, gridW, stH, 20);
    ctx.fillStyle = "#F2ECFF";
    ctx.fill();
    ctx.font = "24px " + fontBody;
    ctx.fillStyle = "#2D2642";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const stLines = wrapKoreanText(ctx, DATA.pledgeStatement, gridW - 60);
    const stLineH = 30;
    const stStartY = stY + stH / 2 - ((stLines.length - 1) * stLineH) / 2;
    stLines.forEach(function (line, li) {
      ctx.fillText(line, gridX + gridW / 2, stStartY + li * stLineH);
    });

    // 하단 이름·서명 칸
    const rowY = stY + stH + 24;
    const rowH = fy + fh - rowY - 36;
    const nameW = Math.floor(gridW * 0.42);
    const signGap = 28;
    const signX = gridX + nameW + signGap;
    const signW = gridW - nameW - signGap;

    // 이름 카드
    drawRoundRect(ctx, gridX, rowY, nameW, rowH, 24);
    ctx.fillStyle = "#F6F4FB";
    ctx.fill();
    ctx.font = "22px " + fontDisplay;
    ctx.fillStyle = "#5C5473";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("이름", gridX + 26, rowY + 18);

    drawRoundRect(ctx, gridX + 24, rowY + 52, nameW - 48, rowH - 72, 16);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.font = "36px " + fontDisplay;
    ctx.fillStyle = "#2D2642";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(trimmedName, gridX + nameW / 2, rowY + 52 + (rowH - 72) / 2 + 2);

    // 서명 카드
    drawRoundRect(ctx, signX, rowY, signW, rowH, 24);
    ctx.fillStyle = "#F6F4FB";
    ctx.fill();
    ctx.font = "22px " + fontDisplay;
    ctx.fillStyle = "#5C5473";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("서명", signX + 26, rowY + 18);

    const padX = signX + 24;
    const padY = rowY + 52;
    const padW = signW - 48;
    const padH = rowH - 72;
    drawRoundRect(ctx, padX, padY, padW, padH, 16);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    ctx.save();
    ctx.translate(padX, padY);
    drawStrokes(ctx, padW, padH, "#2D2642", 4.5);
    ctx.restore();

    // PNG 다운로드 트리거
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const safeName = trimmedName.replace(/[\\/:*?"<>|]/g, "_");
      const link = document.createElement("a");
      link.download = DATA.downloadFileNamePrefix + "_" + safeName + ".png";
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast("다짐서 PNG를 내려받았어요!");
    } catch (_) {
      showToast("이미지 저장을 위해 로컬 서버나 GitHub Pages에서 열어 주세요.");
    }
  }

  function triggerSquash(el) {
    if (!el) {
      return;
    }
    el.classList.remove("is-squashing");
    // 재실행을 위해 리플로우 한 번
    void el.offsetWidth;
    el.classList.add("is-squashing");
    el.addEventListener(
      "animationend",
      function () {
        el.classList.remove("is-squashing");
      },
      { once: true }
    );
  }

  let pendingNavTimer = null;
  function runWithSquash(btn, callback) {
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      callback();
      return;
    }
    triggerSquash(btn);
    if (pendingNavTimer) {
      clearTimeout(pendingNavTimer);
    }
    pendingNavTimer = setTimeout(function () {
      pendingNavTimer = null;
      callback();
    }, 140);
  }

  // ---------------- 클릭 이벤트 위임 ----------------
  appEl.addEventListener("click", function (e) {
    const btn = e.target.closest("[data-action]");
    if (!btn || btn.disabled) {
      return;
    }

    const action = btn.getAttribute("data-action");

    if (action === "toggle-sound") {
      state.soundEnabled = !state.soundEnabled;
      updateSoundToggleUi();
      const refreshedBtn = appEl.querySelector('[data-action="toggle-sound"]');
      triggerSquash(refreshedBtn);
      if (state.screen === "comic" && state.currentValueId) {
        playComicCut(getValue(state.currentValueId));
      }
      return;
    }

    if (action === "go-start") {
      runWithSquash(btn, function () {
        state.certMode = "lesson";
        state.screen = "start";
        render();
      });
      return;
    }

    if (action === "go-cert-preview") {
      runWithSquash(btn, function () {
        state.certMode = "preview";
        state.certAlertField = "";
        state.screen = "certificate";
        render();
      });
      return;
    }

    if (action === "go-comic-gallery") {
      runWithSquash(btn, function () {
        state.comicMode = "gallery";
        state.comicIndex = 0;
        state.currentValueId = null;
        state.screen = "comic-gallery";
        render();
      });
      return;
    }

    if (action === "watch-gallery-comic") {
      const valueId = btn.getAttribute("data-value-id");
      runWithSquash(btn, function () {
        const value = getValue(valueId);
        state.comicMode = "gallery";
        state.comicIndex = 0;
        state.currentValueId = value.id;
        state.screen = "comic";
        render();
      });
      return;
    }

    if (action === "go-mission-gallery") {
      runWithSquash(btn, function () {
        state.missionMode = "gallery";
        state.currentValueId = null;
        state.screen = "mission-gallery";
        render();
      });
      return;
    }

    if (action === "open-gallery-mission") {
      const valueId = btn.getAttribute("data-value-id");
      runWithSquash(btn, function () {
        const value = getValue(valueId);
        state.missionMode = "gallery";
        delete state.missionProgress["gallery:" + value.id];
        state.currentValueId = value.id;
        state.screen = "mission";
        render();
      });
      return;
    }

    if (action === "go-board") {
      // 학습 흐름의 만화 재생 중에는 학생이 건너뛰지 못하게 막음
      if (state.screen === "comic" && state.comicMode !== "gallery") {
        return;
      }
      runWithSquash(btn, function () {
        state.comicMode = "lesson";
        state.missionMode = "lesson";
        state.certMode = "lesson";
        state.screen = "board";
        state.currentValueId = null;
        render();
      });
      return;
    }

    if (action === "open-value") {
      const valueId = btn.getAttribute("data-value-id");
      runWithSquash(btn, function () {
        const value = getValue(valueId);
        state.comicMode = "lesson";
        state.missionMode = "lesson";
        state.currentValueId = value.id;
        state.comicIndex = 0;
        const steps = getValueSteps(value);
        // 만화·미션이 비어 있으면 첫 단계가 자동으로 'description'(설명)
        state.screen = steps[0].id;
        render();
      });
      return;
    }

    if (action === "go-step") {
      const step = btn.getAttribute("data-step");
      runWithSquash(btn, function () {
        if (step === "comic") {
          state.comicMode = "lesson";
          state.comicIndex = 0;
        }
        state.missionMode = "lesson";
        state.screen = step;
        render();
      });
      return;
    }

    if (action === "pick-order-item") {
      const value = getValue(state.currentValueId);
      const mission = value && value.mission;
      if (!mission || mission.type !== "order") {
        return;
      }
      const prog = getMissionProgress(value.id);
      if (prog.completed) {
        return;
      }
      const itemIdx = Number(btn.getAttribute("data-item-index"));
      const item = mission.items[itemIdx];
      if (!item || prog.pickedOrder.indexOf(itemIdx) !== -1) {
        return;
      }

      const expectedOrder = prog.pickedOrder.length + 1;
      if (item.order === expectedOrder) {
        prog.pickedOrder.push(itemIdx);
        prog.wrongIndex = null;
        prog.showHint = false;
        if (prog.pickedOrder.length === mission.items.length) {
          prog.completed = true;
        }
        render();
        const refreshed = appEl.querySelector(
          '[data-action="pick-order-item"][data-item-index="' + itemIdx + '"]'
        );
        triggerSquash(refreshed);
      } else {
        prog.wrongIndex = itemIdx;
        prog.showHint = true;
        render();
        const wrongEl = appEl.querySelector(
          '[data-action="pick-order-item"][data-item-index="' + itemIdx + '"]'
        );
        replayShake(wrongEl);
      }
      return;
    }

    if (action === "close-notification") {
      const value = getValue(state.currentValueId);
      const mission = value && value.mission;
      if (!mission || mission.type !== "notifications") {
        return;
      }
      const prog = getMissionProgress(value.id);
      if (prog.completed) {
        return;
      }
      const itemIdx = Number(btn.getAttribute("data-item-index"));
      const item = mission.items[itemIdx];
      if (!item || prog.closedIndices.indexOf(itemIdx) !== -1) {
        return;
      }
      const totalToClose = mission.items.filter(function (it) {
        return Boolean(it.shouldClose);
      }).length;
      if (item.shouldClose) {
        prog.closedIndices.push(itemIdx);
        prog.wrongIndex = null;
        prog.showHint = false;
        if (prog.closedIndices.length === totalToClose) {
          prog.completed = true;
        }
        render();
        const row = appEl.querySelector('.notif-item[data-notif-index="' + itemIdx + '"]');
        triggerSquash(row);
      } else {
        prog.wrongIndex = itemIdx;
        prog.showHint = true;
        render();
        replayShake(appEl.querySelector('.notif-item[data-notif-index="' + itemIdx + '"]'));
      }
      return;
    }

    if (action === "pick-rewrite") {
      const value = getValue(state.currentValueId);
      const mission = value && value.mission;
      if (!mission || mission.type !== "rewrite") {
        return;
      }
      const prog = getMissionProgress(value.id);
      if (prog.completed) {
        return;
      }
      const itemIdx = Number(btn.getAttribute("data-item-index"));
      const item = mission.items[itemIdx];
      if (!item) {
        return;
      }
      if (item.isCorrect) {
        prog.pickedIndex = itemIdx;
        prog.wrongIndex = null;
        prog.showHint = false;
        prog.completed = true;
        render();
        triggerSquash(appEl.querySelector('.chat-bubble--mine'));
        triggerSquash(appEl.querySelector('[data-action="pick-rewrite"][data-item-index="' + itemIdx + '"]'));
      } else {
        prog.wrongIndex = itemIdx;
        prog.showHint = true;
        render();
        replayShake(appEl.querySelector('[data-action="pick-rewrite"][data-item-index="' + itemIdx + '"]'));
      }
      return;
    }

    if (action === "toggle-privacy-item") {
      const value = getValue(state.currentValueId);
      const mission = value && value.mission;
      if (!mission || mission.type !== "privacy") {
        return;
      }
      const prog = getMissionProgress(value.id);
      if (prog.completed) {
        return;
      }
      const itemIdx = Number(btn.getAttribute("data-item-index"));
      const item = mission.items[itemIdx];
      if (!item || prog.hiddenIndices.indexOf(itemIdx) !== -1) {
        return;
      }
      const totalToHide = mission.items.filter(function (it) {
        return Boolean(it.shouldHide);
      }).length;
      if (item.shouldHide) {
        prog.hiddenIndices.push(itemIdx);
        prog.wrongIndex = null;
        prog.showHint = false;
        if (prog.hiddenIndices.length === totalToHide) {
          prog.completed = true;
        }
        render();
        triggerSquash(appEl.querySelector('[data-action="toggle-privacy-item"][data-item-index="' + itemIdx + '"]'));
      } else {
        prog.wrongIndex = itemIdx;
        prog.showHint = true;
        render();
        replayShake(appEl.querySelector('[data-action="toggle-privacy-item"][data-item-index="' + itemIdx + '"]'));
      }
      return;
    }

    if (action === "select-classify-card") {
      if (btn.getAttribute("data-skip-click") === "1") {
        btn.removeAttribute("data-skip-click");
        return;
      }
      const value = getValue(state.currentValueId);
      const mission = value && value.mission;
      if (!mission || mission.type !== "classify") {
        return;
      }
      const prog = getMissionProgress(value.id);
      if (prog.completed) {
        return;
      }
      const itemIdx = Number(btn.getAttribute("data-item-index"));
      if (prog.placed[itemIdx]) {
        return;
      }
      prog.selectedCardIndex = prog.selectedCardIndex === itemIdx ? null : itemIdx;
      prog.wrongIndex = null;
      prog.wrongBinId = null;
      render();
      triggerSquash(appEl.querySelector('.classify-card[data-item-index="' + itemIdx + '"]'));
      return;
    }

    if (action === "pick-classify-bin") {
      const value = getValue(state.currentValueId);
      const mission = value && value.mission;
      if (!mission || mission.type !== "classify") {
        return;
      }
      const prog = getMissionProgress(value.id);
      if (prog.completed || prog.selectedCardIndex === null) {
        return;
      }
      const binId = btn.getAttribute("data-bin-id");
      handleClassifyDrop(prog.selectedCardIndex, binId);
      return;
    }

    if (action === "pick-mission") {
      const idx = Number(btn.getAttribute("data-option-index"));
      state.missionChoice[state.currentValueId] = idx;
      render();
      const refreshed = appEl.querySelector(
        '[data-action="pick-mission"][data-option-index="' + idx + '"]'
      );
      triggerSquash(refreshed);
      return;
    }

    if (action === "toggle-pledge") {
      const idx = Number(btn.getAttribute("data-pledge-index"));
      const checks = state.pledgeChecks[state.currentValueId];
      if (checks && typeof checks[idx] === "boolean") {
        checks[idx] = !checks[idx];
        render();
        const refreshed = appEl.querySelector(
          '[data-action="toggle-pledge"][data-pledge-index="' + idx + '"]'
        );
        triggerSquash(refreshed);
      }
      return;
    }

    if (action === "earn-badge") {
      runWithSquash(btn, function () {
        state.earnedBadges[state.currentValueId] = true;
        state.screen = "badge";
        render();
      });
      return;
    }

    if (action === "go-certificate") {
      runWithSquash(btn, function () {
        state.certMode = "lesson";
        state.certAlertField = "";
        state.screen = "certificate";
        render();
      });
      return;
    }

    if (action === "clear-sign") {
      triggerSquash(btn);
      state.signatureStrokes = [];
      const canvas = document.getElementById("signCanvas");
      const placeholder = document.getElementById("signPlaceholder");
      if (canvas) {
        const ctx = canvas.getContext("2d");
        const rect = canvas.getBoundingClientRect();
        ctx.clearRect(0, 0, rect.width, rect.height);
      }
      if (placeholder) {
        placeholder.style.display = "flex";
      }
      return;
    }

    if (action === "download-png") {
      triggerSquash(btn);
      downloadCertificatePng();
      return;
    }

    if (action === "reset-all") {
      runWithSquash(btn, function () {
        state.earnedBadges = {};
        state.missionChoice = {};
        state.missionProgress = {};
        state.studentName = "";
        state.signatureStrokes = [];
        state.certAlertField = "";
        state.currentValueId = null;
        DATA.values.forEach(function (v) {
          state.pledgeChecks[v.id] = v.pledges.map(function () {
            return false;
          });
        });
        state.comicMode = "lesson";
        state.missionMode = "lesson";
        state.certMode = "lesson";
        state.screen = "start";
        render();
      });
    }
  });

  // 화면 크기 변경 시 서명 패드 선명하게 다시 그리기
  window.addEventListener("resize", function () {
    if (state.screen === "certificate") {
      const canvas = document.getElementById("signCanvas");
      if (canvas) {
        const ctx = canvas.getContext("2d");
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const isPreview = state.certMode === "preview";
        drawStrokes(
          ctx,
          rect.width,
          rect.height,
          isPreview ? "#8F6EF2" : "#2D2642",
          2.8,
          isPreview ? PREVIEW_SIGN_STROKES : state.signatureStrokes
        );
      }
    }
  });

  // 첫 화면 실행
  render();
})();
