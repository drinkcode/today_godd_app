var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// ts/config.ts
function setDayWidth(width) {
  DAY_WIDTH = Math.max(20, Math.min(200, width));
}
var DAY_WIDTH, ROW_HEIGHT, INDENT_WIDTH, BUFFER_SIZE, DEFAULT_CALENDAR_SETTINGS, getCurrentYearRange, defaultDateRange, state;
var init_config = __esm({
  "ts/config.ts"() {
    DAY_WIDTH = 40;
    ROW_HEIGHT = 40;
    INDENT_WIDTH = 20;
    BUFFER_SIZE = 20;
    DEFAULT_CALENDAR_SETTINGS = {
      cardHeight: 30,
      cardMargin: 4,
      columnMinHeight: 400,
      maxTaskNameLength: 15
    };
    getCurrentYearRange = () => {
      const today = /* @__PURE__ */ new Date();
      const currentYear = today.getFullYear();
      return {
        start: /* @__PURE__ */ new Date(`${currentYear}-01-01`),
        end: /* @__PURE__ */ new Date(`${currentYear + 1}-12-31`)
      };
    };
    defaultDateRange = getCurrentYearRange();
    state = {
      // 렌더링
      renderCallCount: 0,
      isRendering: false,
      // 뷰 모드
      viewMode: "timeline",
      calendarViewSettings: { ...DEFAULT_CALENDAR_SETTINGS },
      // 타임라인 범위
      timelineStartDate: defaultDateRange.start,
      timelineEndDate: defaultDateRange.end,
      datesInRange: [],
      // 선택
      selectedTaskIds: /* @__PURE__ */ new Set(),
      lastSelectedTaskId: null,
      // UI 표시
      taskNameOutsideBar: true,
      useGroupColorForChildTasks: true,
      // 베이스라인
      isBaselineMode: false,
      baselinePosition: null,
      baselineTaskId: null,
      // 편집 권한
      isEditLocked: true,
      // 데이터
      tasks: [],
      // 가상 스크롤
      allTasksReordered: [],
      visibleTasksCache: [],
      visibleTasksStartIndex: 0,
      visibleTasksEndIndex: 0,
      // 태그 사이드바
      isTagSidebarOpen: false,
      isTagGroupingActive: false,
      selectedTagPath: null,
      tagTreeCollapsedState: {},
      // 검색 및 필터
      searchQuery: "",
      isFilterBarOpen: false,
      colorFilter: /* @__PURE__ */ new Set(),
      tagSearchQuery: "",
      // 우선순위 시스템
      tagWeights: {},
      prioritySortMode: "default",
      globalPriorityCache: /* @__PURE__ */ new Map(),
      tagSortMode: "alpha",
      // 멤버 시스템
      projectMembers: [],
      currentMember: null
    };
  }
});

// ts/constants.ts
var SAVE_DEBOUNCE_MS, FRAME_THROTTLE_MS, DOUBLE_TAP_DELAY_MS, KEEP_ALIVE_INTERVAL_MS, BACKUP_INTERVAL_MS, BACKUP_CHECK_INTERVAL_MS, SESSION_CHECK_INTERVAL_MS, MS_PER_DAY, MOBILE_BREAKPOINT, MAX_FILE_SIZE, MAX_VIDEO_FILE_SIZE, MIN_DRAG_DISTANCE, HEADER_HEIGHT_BASELINE, LS_KEY_DEFAULT_VALUES, LS_KEY_TASK_LIST_WIDTH, lsKeyTimelineStart, lsKeyTimelineEnd, LS_KEY_TAG_SIDEBAR_OPEN, LS_KEY_TAG_GROUPING_ACTIVE, LS_KEY_SELECTED_TAG_PATH, LS_KEY_TAG_TREE_COLLAPSED, LS_KEY_TAG_SORT_MODE, TAG_WEIGHT_SAVE_DEBOUNCE_MS, CONTEXT_RECALL_DEBOUNCE_MS, CONTEXT_RECALL_SAVE_DEBOUNCE_MS, CONTEXT_RECALL_MAX_RESULTS, CONTEXT_RECALL_MIN_SCORE, API_FILES_TEMPLATE, API_POSTGRES_BASE;
var init_constants = __esm({
  "ts/constants.ts"() {
    SAVE_DEBOUNCE_MS = 300;
    FRAME_THROTTLE_MS = 16;
    DOUBLE_TAP_DELAY_MS = 300;
    KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1e3;
    BACKUP_INTERVAL_MS = 8 * 60 * 60 * 1e3;
    BACKUP_CHECK_INTERVAL_MS = 30 * 60 * 1e3;
    SESSION_CHECK_INTERVAL_MS = 60 * 60 * 1e3;
    MS_PER_DAY = 24 * 60 * 60 * 1e3;
    MOBILE_BREAKPOINT = 768;
    MAX_FILE_SIZE = 10 * 1024 * 1024;
    MAX_VIDEO_FILE_SIZE = 1e3 * 1024 * 1024;
    MIN_DRAG_DISTANCE = 5;
    HEADER_HEIGHT_BASELINE = 180;
    LS_KEY_DEFAULT_VALUES = "ganttDefaultValues";
    LS_KEY_TASK_LIST_WIDTH = "ganttTaskListWidth";
    lsKeyTimelineStart = (pid) => `ganttTimelineStart_${pid}`;
    lsKeyTimelineEnd = (pid) => `ganttTimelineEnd_${pid}`;
    LS_KEY_TAG_SIDEBAR_OPEN = "ganttTagSidebarOpen";
    LS_KEY_TAG_GROUPING_ACTIVE = "ganttTagGroupingActive";
    LS_KEY_SELECTED_TAG_PATH = "ganttSelectedTagPath";
    LS_KEY_TAG_TREE_COLLAPSED = "ganttTagTreeCollapsed";
    LS_KEY_TAG_SORT_MODE = "ganttTagSortMode";
    TAG_WEIGHT_SAVE_DEBOUNCE_MS = 500;
    CONTEXT_RECALL_DEBOUNCE_MS = 300;
    CONTEXT_RECALL_SAVE_DEBOUNCE_MS = 5e3;
    CONTEXT_RECALL_MAX_RESULTS = 5;
    CONTEXT_RECALL_MIN_SCORE = 0.15;
    API_FILES_TEMPLATE = "/api/files/{projectId}";
    API_POSTGRES_BASE = "/api/postgres";
  }
});

// ts/colorManager.ts
var createColorManager, colorManager;
var init_colorManager = __esm({
  "ts/colorManager.ts"() {
    createColorManager = () => {
      let recentColors = [];
      let colorUsage = /* @__PURE__ */ new Map();
      const MAX_RECENT_COLORS = 10;
      const MAX_FREQUENT_COLORS = 10;
      const STORAGE_KEY_RECENT = "ganttRecentColors";
      const STORAGE_KEY_USAGE = "ganttColorUsage";
      const loadFromStorage = () => {
        const recentData = localStorage.getItem(STORAGE_KEY_RECENT);
        if (recentData) {
          try {
            recentColors = JSON.parse(recentData);
          } catch (e) {
            console.error("\uCD5C\uADFC \uC0C9\uC0C1 \uB85C\uB4DC \uC2E4\uD328:", e);
            recentColors = [];
          }
        }
        const usageData = localStorage.getItem(STORAGE_KEY_USAGE);
        if (usageData) {
          try {
            const usageArray = JSON.parse(usageData);
            colorUsage = new Map(usageArray.map((item) => [item.color, item]));
          } catch (e) {
            console.error("\uC0C9\uC0C1 \uC0AC\uC6A9 \uD1B5\uACC4 \uB85C\uB4DC \uC2E4\uD328:", e);
            colorUsage = /* @__PURE__ */ new Map();
          }
        }
      };
      const saveToStorage = () => {
        localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(recentColors));
        const usageArray = Array.from(colorUsage.values());
        localStorage.setItem(STORAGE_KEY_USAGE, JSON.stringify(usageArray));
      };
      const createColorChip = (color, count) => {
        const chip = document.createElement("div");
        chip.className = "color-chip";
        chip.style.backgroundColor = color;
        chip.title = color;
        if (count && count > 1) {
          const countEl = document.createElement("span");
          countEl.className = "color-chip-count";
          countEl.textContent = count.toString();
          chip.appendChild(countEl);
        }
        chip.addEventListener("click", () => {
          const colorInput = document.getElementById("editTaskColor");
          const colorPreview = document.getElementById("colorPreview");
          if (colorInput && colorPreview) {
            colorInput.value = color;
            colorPreview.style.backgroundColor = color;
            const event = new Event("input", { bubbles: true });
            colorInput.dispatchEvent(event);
          }
          document.querySelectorAll(".color-chip").forEach((c) => c.classList.remove("selected"));
          chip.classList.add("selected");
        });
        return chip;
      };
      loadFromStorage();
      return {
        /**
         * 색상 추가 및 사용 통계 업데이트
         * @param {string} color - 추가할 색상 (HEX 형식)
         */
        addColor: (color) => {
          color = color.toUpperCase();
          const existingIndex = recentColors.indexOf(color);
          if (existingIndex !== -1) {
            recentColors.splice(existingIndex, 1);
          }
          recentColors.unshift(color);
          if (recentColors.length > MAX_RECENT_COLORS) {
            recentColors = recentColors.slice(0, MAX_RECENT_COLORS);
          }
          const usage = colorUsage.get(color) || { color, count: 0, lastUsed: 0 };
          usage.count++;
          usage.lastUsed = Date.now();
          colorUsage.set(color, usage);
          saveToStorage();
        },
        /**
         * 최근 사용한 색상 목록 조회
         * @returns {string[]} 최근 사용한 색상 배열
         */
        getRecentColors: () => {
          return [...recentColors];
        },
        /**
         * 자주 사용하는 색상 목록 조회
         * @returns {ColorUsage[]} 사용 빈도순으로 정렬된 색상 목록
         * @description 사용 횟수가 같으면 최근 사용 시간순으로 정렬
         */
        getFrequentColors: () => {
          const sorted = Array.from(colorUsage.values()).sort((a, b) => {
            if (b.count !== a.count) {
              return b.count - a.count;
            }
            return b.lastUsed - a.lastUsed;
          }).slice(0, MAX_FREQUENT_COLORS);
          return sorted;
        },
        /**
         * 색상 팔레트 UI 렌더링
         * @description 최근 색상과 자주 사용하는 색상을 화면에 표시
         */
        renderColorPalette: () => {
          const recentColorsEl = document.getElementById("recentColors");
          const frequentColorsEl = document.getElementById("frequentColors");
          if (!recentColorsEl || !frequentColorsEl) return;
          recentColorsEl.innerHTML = "";
          const recentColorsList = [...recentColors];
          if (recentColorsList.length === 0) {
            recentColorsEl.innerHTML = '<span style="color: #999; font-size: 12px;">\uC0C9\uC0C1\uC744 \uC120\uD0DD\uD558\uBA74 \uC5EC\uAE30\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4</span>';
          } else {
            recentColorsList.forEach((color) => {
              const chip = createColorChip(color);
              recentColorsEl.appendChild(chip);
            });
          }
          frequentColorsEl.innerHTML = "";
          const frequentColorsList = Array.from(colorUsage.values()).sort((a, b) => {
            if (b.count !== a.count) {
              return b.count - a.count;
            }
            return b.lastUsed - a.lastUsed;
          }).slice(0, MAX_FREQUENT_COLORS);
          if (frequentColorsList.length === 0) {
            frequentColorsEl.innerHTML = '<span style="color: #999; font-size: 12px;">\uC790\uC8FC \uC0AC\uC6A9\uD558\uB294 \uC0C9\uC0C1\uC774 \uC5EC\uAE30\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4</span>';
          } else {
            frequentColorsList.forEach((usage) => {
              const chip = createColorChip(usage.color, usage.count);
              frequentColorsEl.appendChild(chip);
            });
          }
        }
      };
    };
    colorManager = createColorManager();
  }
});

// ts/crypto.ts
var crypto_exports = {};
__export(crypto_exports, {
  clearDEK: () => clearDEK,
  clearDEKFromSession: () => clearDEKFromSession,
  clearKeys: () => clearKeys,
  decryptContextRecallData: () => decryptContextRecallData,
  decryptImageFile: () => decryptImageFile,
  decryptTagWeights: () => decryptTagWeights,
  decryptTask: () => decryptTask,
  decryptTasks: () => decryptTasks,
  encryptContextRecallData: () => encryptContextRecallData,
  encryptImageFile: () => encryptImageFile,
  encryptPatchPayload: () => encryptPatchPayload,
  encryptTagWeights: () => encryptTagWeights,
  encryptTask: () => encryptTask,
  fetchEncryptionMeta: () => fetchEncryptionMeta,
  generateE2EKeys: () => generateE2EKeys,
  getRawDEK: () => getRawDEK,
  initializeEncryption: () => initializeEncryption,
  initializeEncryptionFromMember: () => initializeEncryptionFromMember,
  isE2EEnabled: () => isE2EEnabled,
  isInitialized: () => isInitialized,
  markE2EDisabled: () => markE2EDisabled,
  persistDEK: () => persistDEK,
  persistDEKToSession: () => persistDEKToSession,
  restoreDEK: () => restoreDEK,
  restoreDEKFromSession: () => restoreDEKFromSession,
  rewrapDEKForPasswordChange: () => rewrapDEKForPasswordChange,
  wrapDEKForMember: () => wrapDEKForMember
});
async function deriveKEK(password, salt, iterations) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
async function generateDEK() {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    // extractable (raw bytes 추출 필요)
    ["encrypt", "decrypt"]
  );
  const raw = await crypto.subtle.exportKey("raw", key);
  return { key, raw };
}
async function wrapDEK(rawDek, kek) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    kek,
    rawDek
  );
  return { encrypted, iv };
}
async function unwrapDEK(encryptedDek, iv, kek) {
  const raw = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    kek,
    encryptedDek
  );
  const key = await crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    // non-extractable
    ["encrypt", "decrypt"]
  );
  return { key, raw };
}
async function encryptField(plaintext, dek) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    dek,
    encoder.encode(plaintext)
  );
  const result = new Uint8Array(12 + ciphertext.byteLength);
  result.set(iv, 0);
  result.set(new Uint8Array(ciphertext), 12);
  return result.buffer;
}
async function decryptField(data, dek) {
  const arr = new Uint8Array(data);
  const iv = arr.slice(0, 12);
  const ciphertext = arr.slice(12);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    dek,
    ciphertext
  );
  return new TextDecoder().decode(plaintext);
}
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
async function encryptTask(task) {
  if (!currentKeys) throw new Error("Encryption not initialized");
  const [encName, encDesc, encTags, encTagPri] = await Promise.all([
    encryptField(task.name || "", currentKeys.dek),
    encryptField(task.description || "", currentKeys.dek),
    encryptField(JSON.stringify(task.tags || []), currentKeys.dek),
    encryptField(JSON.stringify(task.tagPriorities || {}), currentKeys.dek)
  ]);
  return {
    id: task.id,
    encryptedName: arrayBufferToBase64(encName),
    encryptedDescription: arrayBufferToBase64(encDesc),
    encryptedTags: arrayBufferToBase64(encTags),
    encryptedTagPriorities: arrayBufferToBase64(encTagPri),
    isGroup: task.isGroup,
    parentId: task.parentId,
    color: task.color,
    isCollapsed: task.isCollapsed,
    start: task.start,
    end: task.end,
    pinToToday: task.pinToToday,
    pinToTop: task.pinToTop,
    assigneeMemberId: task.assigneeMemberId ?? null
  };
}
async function decryptTask(payload) {
  if (!currentKeys) throw new Error("Encryption not initialized");
  let name = payload.name || "";
  let description = payload.description || "";
  if (payload.encryptedName) {
    try {
      name = await decryptField(base64ToArrayBuffer(payload.encryptedName), currentKeys.dek);
    } catch (e) {
      console.error(`[Crypto] Failed to decrypt name for task ${payload.id}:`, e);
      name = "[\uBCF5\uD638\uD654 \uC2E4\uD328]";
    }
  }
  if (payload.encryptedDescription) {
    try {
      description = await decryptField(base64ToArrayBuffer(payload.encryptedDescription), currentKeys.dek);
    } catch (e) {
      console.error(`[Crypto] Failed to decrypt description for task ${payload.id}:`, e);
      description = "";
    }
  }
  let tags = payload.tags || [];
  let tagPriorities = payload.tagPriorities || {};
  if (payload.encryptedTags) {
    try {
      const decrypted = await decryptField(base64ToArrayBuffer(payload.encryptedTags), currentKeys.dek);
      tags = JSON.parse(decrypted);
    } catch (e) {
      console.error(`[Crypto] Failed to decrypt tags for task ${payload.id}:`, e);
      tags = [];
    }
  }
  if (payload.encryptedTagPriorities) {
    try {
      const decrypted = await decryptField(base64ToArrayBuffer(payload.encryptedTagPriorities), currentKeys.dek);
      tagPriorities = JSON.parse(decrypted);
    } catch (e) {
      console.error(`[Crypto] Failed to decrypt tagPriorities for task ${payload.id}:`, e);
      tagPriorities = {};
    }
  }
  return {
    id: payload.id,
    name,
    description,
    isGroup: payload.isGroup,
    parentId: payload.parentId,
    color: payload.color,
    isCollapsed: payload.isCollapsed,
    start: payload.start,
    end: payload.end,
    pinToToday: payload.pinToToday,
    pinToTop: payload.pinToTop,
    tags,
    tagPriorities,
    assigneeMemberId: payload.assigneeMemberId ?? null
  };
}
async function decryptTasks(payloads) {
  return Promise.all(payloads.map((p) => decryptTask(p)));
}
async function encryptPatchPayload(fields) {
  if (!currentKeys) throw new Error("Encryption not initialized");
  const result = { ...fields };
  if ("name" in fields) {
    result.encryptedName = arrayBufferToBase64(
      await encryptField(fields.name || "", currentKeys.dek)
    );
    delete result.name;
  }
  if ("description" in fields) {
    result.encryptedDescription = arrayBufferToBase64(
      await encryptField(fields.description || "", currentKeys.dek)
    );
    delete result.description;
  }
  if ("tags" in fields) {
    result.encryptedTags = arrayBufferToBase64(
      await encryptField(JSON.stringify(fields.tags || []), currentKeys.dek)
    );
    delete result.tags;
  }
  if ("tagPriorities" in fields) {
    result.encryptedTagPriorities = arrayBufferToBase64(
      await encryptField(JSON.stringify(fields.tagPriorities || {}), currentKeys.dek)
    );
    delete result.tagPriorities;
  }
  return result;
}
async function encryptTagWeights(weights) {
  if (!currentKeys) throw new Error("Encryption not initialized");
  const encrypted = await encryptField(JSON.stringify(weights), currentKeys.dek);
  return arrayBufferToBase64(encrypted);
}
async function decryptTagWeights(encryptedBase64) {
  if (!currentKeys) throw new Error("Encryption not initialized");
  const decrypted = await decryptField(base64ToArrayBuffer(encryptedBase64), currentKeys.dek);
  return JSON.parse(decrypted);
}
async function encryptContextRecallData(data) {
  if (!currentKeys) throw new Error("Encryption not initialized");
  const encrypted = await encryptField(JSON.stringify(data), currentKeys.dek);
  return arrayBufferToBase64(encrypted);
}
async function decryptContextRecallData(encryptedBase64) {
  if (!currentKeys) throw new Error("Encryption not initialized");
  const decrypted = await decryptField(base64ToArrayBuffer(encryptedBase64), currentKeys.dek);
  return JSON.parse(decrypted);
}
async function initializeEncryption(password, meta) {
  if (!meta.e2eEnabled || !meta.encryptedDek || !meta.dekIv || !meta.kekSalt) {
    throw new Error("Invalid encryption metadata");
  }
  const salt = new Uint8Array(base64ToArrayBuffer(meta.kekSalt));
  const kek = await deriveKEK(password, salt, meta.kekIterations);
  const encDek = base64ToArrayBuffer(meta.encryptedDek);
  const dekIv = new Uint8Array(base64ToArrayBuffer(meta.dekIv));
  const { key: dek, raw: rawDek } = await unwrapDEK(encDek, dekIv, kek);
  currentKeys = { kek, dek, rawDek };
  currentMeta = meta;
  console.log("[Crypto] E2E \uC554\uD638\uD654 \uCD08\uAE30\uD654 \uC644\uB8CC");
}
function clearKeys() {
  currentKeys = null;
  currentMeta = null;
  console.log("[Crypto] \uD0A4 \uC815\uB9AC \uC644\uB8CC");
}
function markE2EDisabled() {
  currentMeta = null;
}
function isInitialized() {
  return currentKeys !== null;
}
function isE2EEnabled() {
  return currentMeta?.e2eEnabled === true;
}
function persistDEK(projectId, requireEveryAccess) {
  if (!currentKeys) return;
  const key = DEK_KEY(projectId);
  const value = arrayBufferToBase64(currentKeys.rawDek);
  if (requireEveryAccess) {
    sessionStorage.setItem(key, value);
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, value);
    sessionStorage.setItem(key, value);
  }
  console.log(`[Crypto] DEK \uC800\uC7A5\uB428 (${requireEveryAccess ? "sessionStorage" : "localStorage"})`);
}
function persistDEKToSession(projectId) {
  if (!currentKeys) return;
  sessionStorage.setItem(DEK_KEY(projectId), arrayBufferToBase64(currentKeys.rawDek));
  console.log("[Crypto] DEK sessionStorage\uC5D0 \uC800\uC7A5\uB428");
}
async function restoreDEK(projectId, meta) {
  const key = DEK_KEY(projectId);
  const stored = localStorage.getItem(key) || sessionStorage.getItem(key);
  if (!stored) return false;
  try {
    const rawDek = base64ToArrayBuffer(stored);
    const dek = await crypto.subtle.importKey(
      "raw",
      rawDek,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
    currentKeys = { kek: null, dek, rawDek };
    currentMeta = meta;
    console.log("[Crypto] DEK \uBCF5\uC6D0\uB428");
    return true;
  } catch (e) {
    console.warn("[Crypto] DEK \uBCF5\uC6D0 \uC2E4\uD328:", e);
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
    return false;
  }
}
async function restoreDEKFromSession(projectId, meta) {
  return restoreDEK(projectId, meta);
}
function clearDEK(projectId) {
  const key = DEK_KEY(projectId);
  localStorage.removeItem(key);
  sessionStorage.removeItem(key);
}
function clearDEKFromSession(projectId) {
  clearDEK(projectId);
}
async function wrapDEKForMember(rawToken, rawDEK) {
  const salt = crypto.getRandomValues(new Uint8Array(32));
  const memberKEK = await deriveKEK(rawToken, salt, 1e5);
  const { encrypted, iv } = await wrapDEK(rawDEK, memberKEK);
  return {
    memberEncryptedDek: arrayBufferToBase64(encrypted),
    memberDekIv: arrayBufferToBase64(iv.buffer),
    memberKekSalt: arrayBufferToBase64(salt.buffer)
  };
}
async function initializeEncryptionFromMember(rawToken, memberMeta, encryptionMeta) {
  const salt = new Uint8Array(base64ToArrayBuffer(memberMeta.memberKekSalt));
  const memberKEK = await deriveKEK(rawToken, salt, 1e5);
  const encDek = base64ToArrayBuffer(memberMeta.memberEncryptedDek);
  const dekIv = new Uint8Array(base64ToArrayBuffer(memberMeta.memberDekIv));
  const { key: dek, raw: rawDek } = await unwrapDEK(encDek, dekIv, memberKEK);
  currentKeys = { kek: memberKEK, dek, rawDek };
  currentMeta = encryptionMeta;
  console.log("[Crypto] \uBA64\uBC84 \uD1A0\uD070\uC73C\uB85C E2E \uC554\uD638\uD654 \uCD08\uAE30\uD654 \uC644\uB8CC");
}
function getRawDEK() {
  return currentKeys?.rawDek ?? null;
}
async function generateE2EKeys(password) {
  const { key: dek, raw: rawDek } = await generateDEK();
  const kekSalt = crypto.getRandomValues(new Uint8Array(32));
  const kekIterations = 1e5;
  const kek = await deriveKEK(password, kekSalt, kekIterations);
  const { encrypted: encDek, iv: dekIv } = await wrapDEK(rawDek, kek);
  const recoveryKeyBytes = crypto.getRandomValues(new Uint8Array(32));
  const recoveryKey = arrayBufferToBase64(recoveryKeyBytes.buffer);
  const recoveryKek = await deriveKEK(recoveryKey, new Uint8Array(32), kekIterations);
  const { encrypted: recoveryEncDek, iv: recoveryDekIv } = await wrapDEK(rawDek, recoveryKek);
  const recoveryHashBuffer = await crypto.subtle.digest("SHA-256", recoveryKeyBytes);
  const recoveryKeyHash = arrayBufferToBase64(recoveryHashBuffer);
  currentKeys = { kek, dek, rawDek };
  currentMeta = {
    e2eEnabled: true,
    encryptedDek: arrayBufferToBase64(encDek),
    dekIv: arrayBufferToBase64(dekIv.buffer),
    kekSalt: arrayBufferToBase64(kekSalt.buffer),
    kekIterations,
    encryptionVersion: 1,
    hasRecoveryKey: true
  };
  return {
    encryptedDek: arrayBufferToBase64(encDek),
    dekIv: arrayBufferToBase64(dekIv.buffer),
    kekSalt: arrayBufferToBase64(kekSalt.buffer),
    kekIterations,
    recoveryKey,
    recoveryEncryptedDek: arrayBufferToBase64(recoveryEncDek),
    recoveryDekIv: arrayBufferToBase64(recoveryDekIv.buffer),
    recoveryKeyHash
  };
}
async function rewrapDEKForPasswordChange(newPassword) {
  if (!currentKeys) throw new Error("Encryption not initialized");
  const kekSalt = crypto.getRandomValues(new Uint8Array(32));
  const kekIterations = currentMeta?.kekIterations || 1e5;
  const newKek = await deriveKEK(newPassword, kekSalt, kekIterations);
  const { encrypted: encDek, iv: dekIv } = await wrapDEK(currentKeys.rawDek, newKek);
  currentKeys.kek = newKek;
  return {
    encryptedDek: arrayBufferToBase64(encDek),
    dekIv: arrayBufferToBase64(dekIv.buffer),
    kekSalt: arrayBufferToBase64(kekSalt.buffer),
    kekIterations
  };
}
async function fetchEncryptionMeta(projectId) {
  const response = await fetch(`/api/projects/${projectId}/encryption-meta`, {
    credentials: "include"
  });
  if (!response.ok) throw new Error(`Failed to fetch encryption meta: ${response.status}`);
  return response.json();
}
async function encryptImageFile(data) {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data);
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);
  const rawKey = await crypto.subtle.exportKey("raw", key);
  return { encrypted: combined.buffer, key: arrayBufferToBase64(rawKey) };
}
async function decryptImageFile(combined, keyBase64) {
  const data = new Uint8Array(combined);
  const iv = data.slice(0, 12);
  const encrypted = data.slice(12);
  const rawKey = base64ToArrayBuffer(keyBase64);
  const key = await crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, encrypted);
}
var currentKeys, currentMeta, DEK_KEY;
var init_crypto = __esm({
  "ts/crypto.ts"() {
    currentKeys = null;
    currentMeta = null;
    DEK_KEY = (id) => `e2e_dek_${id}`;
  }
});

// ts/imageDecrypt.ts
function convertVideoElements(container) {
  const images = container.querySelectorAll("img");
  for (const img of images) {
    const alt = img.getAttribute("alt") || "";
    if (!alt.startsWith("video:")) continue;
    const src = img.getAttribute("src") || "";
    const video = document.createElement("video");
    video.controls = true;
    video.preload = "metadata";
    video.style.maxWidth = "100%";
    video.setAttribute("src", src);
    img.replaceWith(video);
  }
}
async function decryptRenderedImages(container) {
  convertVideoElements(container);
  const mediaElements = [
    ...container.querySelectorAll("img"),
    ...container.querySelectorAll("video")
  ];
  const tasks = [];
  for (const el of mediaElements) {
    const src = el.getAttribute("src") || "";
    const hashIdx = src.indexOf("#enckey=");
    if (hashIdx === -1) continue;
    const url = src.substring(0, hashIdx);
    const key = src.substring(hashIdx + 8);
    const cacheKey = `${url}:${key}`;
    if (blobUrlCache.has(cacheKey)) {
      el.setAttribute("src", blobUrlCache.get(cacheKey));
      continue;
    }
    const isVideo = el.tagName === "VIDEO";
    if (!isVideo) {
      el.removeAttribute("src");
      el.alt = "\u{1F513} \uBCF5\uD638\uD654 \uC911...";
    }
    el.style.minHeight = "60px";
    el.style.opacity = "0.5";
    tasks.push(
      (async () => {
        try {
          const response = await fetch(url);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const encryptedData = await response.arrayBuffer();
          const decrypted = await decryptImageFile(encryptedData, key);
          const blob = new Blob([decrypted]);
          const blobUrl = URL.createObjectURL(blob);
          blobUrlCache.set(cacheKey, blobUrl);
          el.setAttribute("src", blobUrl);
          if (!isVideo) el.alt = "";
          el.style.minHeight = "";
          el.style.opacity = "";
        } catch (e) {
          console.error("[MediaDecrypt] \uBCF5\uD638\uD654 \uC2E4\uD328:", e);
          if (!isVideo) el.alt = "\uBCF5\uD638\uD654 \uC2E4\uD328";
          el.style.opacity = "1";
          el.style.minHeight = "";
        }
      })()
    );
  }
  await Promise.all(tasks);
}
var blobUrlCache;
var init_imageDecrypt = __esm({
  "ts/imageDecrypt.ts"() {
    init_crypto();
    blobUrlCache = /* @__PURE__ */ new Map();
  }
});

// ts/postgresApi.ts
var postgresApi_exports = {};
__export(postgresApi_exports, {
  postgresApi: () => postgresApi
});
var createPostgresApiService, postgresApi;
var init_postgresApi = __esm({
  "ts/postgresApi.ts"() {
    init_constants();
    init_crypto();
    createPostgresApiService = () => {
      let currentProjectId = null;
      const baseUrl = window.location.origin + API_POSTGRES_BASE;
      const savedProjectId = localStorage.getItem("currentProjectId");
      if (savedProjectId) {
        currentProjectId = savedProjectId;
      }
      return {
        /**
         * 현재 프로젝트 ID 설정
         */
        setCurrentProject: (projectId) => {
          currentProjectId = projectId;
          localStorage.setItem("currentProjectId", projectId);
        },
        /**
         * 현재 프로젝트 ID 가져오기
         */
        getCurrentProject: () => {
          return currentProjectId;
        },
        /**
         * 파일 업로드 토큰 가져오기 (localStorage 캐시 → 백엔드 fetch)
         */
        fetchFileUploadToken: async (projectId) => {
          const cached = localStorage.getItem(`file_upload_token_${projectId}`);
          if (cached) return cached;
          try {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/file-upload-token`, {
              method: "GET",
              credentials: "include"
            });
            if (!response.ok) return void 0;
            const data = await response.json();
            if (data.file_upload_token) {
              localStorage.setItem(`file_upload_token_${projectId}`, data.file_upload_token);
              return data.file_upload_token;
            }
            return void 0;
          } catch (error) {
            console.error("\uD30C\uC77C \uC5C5\uB85C\uB4DC \uD1A0\uD070 \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
            return void 0;
          }
        },
        /**
         * 단일 프로젝트 정보 가져오기 (공개/비공개 무관)
         */
        getProjectInfo: async (projectId) => {
          try {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/info`, {
              method: "GET",
              credentials: "include",
              headers: {
                "Content-Type": "application/json"
              }
            });
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            return await response.json();
          } catch (error) {
            console.error("\uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4 \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
            throw error;
          }
        },
        /**
         * 프로젝트 목록 가져오기
         */
        getProjects: async () => {
          try {
            const response = await fetch(`${window.location.origin}/api/projects`, {
              method: "GET",
              credentials: "include",
              headers: {
                "Content-Type": "application/json"
              }
            });
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            return await response.json();
          } catch (error) {
            console.error("\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
            throw error;
          }
        },
        /**
         * 내 프로젝트 목록 가져오기 (세션 기반)
         */
        getMyProjects: async () => {
          try {
            const response = await fetch(`${window.location.origin}/api/projects/mine`, {
              method: "GET",
              credentials: "include",
              headers: {
                "Content-Type": "application/json"
              }
            });
            if (!response.ok) return [];
            return await response.json();
          } catch (error) {
            console.error("\uB0B4 \uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
            return [];
          }
        },
        /**
         * 프로젝트 생성
         */
        createProject: async (name, description, password, isPublic = true, isPremium = false, requirePasswordForAccess = false) => {
          try {
            const response = await fetch(`${window.location.origin}/api/projects`, {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                name,
                description,
                password,
                is_public: isPublic,
                is_premium: isPremium,
                require_password_for_access: requirePasswordForAccess
              })
            });
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            const result = await response.json();
            if (result.success && result.project) {
              currentProjectId = result.project.id;
              localStorage.setItem("currentProjectId", result.project.id);
              if (result.file_upload_token) {
                localStorage.setItem(`file_upload_token_${result.project.id}`, result.file_upload_token);
              }
            }
            return result;
          } catch (error) {
            console.error("\uD504\uB85C\uC81D\uD2B8 \uC0DD\uC131 \uC2E4\uD328:", error);
            throw error;
          }
        },
        /**
         * 프로젝트 인증
         */
        authenticateProject: async (projectId, password) => {
          try {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/auth`, {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify(
                password ? { password } : { token: localStorage.getItem(`project_token_${projectId}`) }
              )
            });
            if (!response.ok) {
              const errorData = await response.json();
              const err = new Error(errorData.error || `HTTP error! status: ${response.status}`);
              err.attemptsRemaining = errorData.attemptsRemaining;
              err.lockedUntilSeconds = errorData.lockedUntilSeconds;
              err.requiresPassword = errorData.requiresPassword;
              throw err;
            }
            const result = await response.json();
            if (result.success) {
              currentProjectId = projectId;
              localStorage.setItem("currentProjectId", projectId);
              if (result.token) {
                localStorage.setItem(`project_token_${projectId}`, result.token);
              }
              if (result.file_upload_token) {
                localStorage.setItem(`file_upload_token_${projectId}`, result.file_upload_token);
              }
              if (password) {
                try {
                  const meta = await fetchEncryptionMeta(projectId);
                  if (meta.e2eEnabled) {
                    await initializeEncryption(password, meta);
                    persistDEKToSession(projectId);
                    console.log("[PostgresAPI] E2E \uC554\uD638\uD654 \uCD08\uAE30\uD654 \uC644\uB8CC");
                  }
                } catch (e) {
                  console.error("[PostgresAPI] E2E \uC554\uD638\uD654 \uCD08\uAE30\uD654 \uC2E4\uD328:", e);
                }
              }
            }
            return result;
          } catch (error) {
            console.error("\uD504\uB85C\uC81D\uD2B8 \uC778\uC99D \uC2E4\uD328:", error);
            throw error;
          }
        },
        /**
         * 데이터베이스 초기화 (테이블 생성)
         */
        initializeDatabase: async () => {
          try {
            const response = await fetch(`${baseUrl}/initialize`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              }
            });
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            console.log("PostgreSQL \uD14C\uC774\uBE14 \uCD08\uAE30\uD654 \uC644\uB8CC");
          } catch (error) {
            console.error("\uB370\uC774\uD130\uBCA0\uC774\uC2A4 \uCD08\uAE30\uD654 \uC2E4\uD328:", error);
            throw error;
          }
        },
        /**
         * 프로젝트 정보 업데이트
         */
        updateProject: async (projectId, name, description, isPublic, requirePasswordForAccess, password, requirePasswordEveryAccess) => {
          try {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}`, {
              method: "PUT",
              credentials: "include",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                name,
                description,
                is_public: isPublic,
                require_password_for_access: requirePasswordForAccess,
                require_password_every_access: requirePasswordEveryAccess,
                password
              })
            });
            if (!response.ok) {
              const error = await response.json();
              throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return await response.json();
          } catch (error) {
            console.error("\uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328:", error);
            throw error;
          }
        },
        /**
         * 프로젝트 비밀번호 변경
         */
        updateProjectPassword: async (projectId, currentPassword, newPassword) => {
          try {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}/password`, {
              method: "PUT",
              credentials: "include",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
            });
            if (!response.ok) {
              const error = await response.json();
              throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            const result = await response.json();
            const { isE2EEnabled: isE2EEnabled2, isInitialized: isInitialized2, rewrapDEKForPasswordChange: rewrapDEKForPasswordChange2 } = await Promise.resolve().then(() => (init_crypto(), crypto_exports));
            if (isE2EEnabled2() && isInitialized2()) {
              try {
                const newKeys = await rewrapDEKForPasswordChange2(newPassword);
                await fetch(`${window.location.origin}/api/projects/${projectId}/encryption-keys`, {
                  method: "PUT",
                  credentials: "include",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(newKeys)
                });
                console.log("[PostgresAPI] E2E \uD0A4 \uC7AC\uB798\uD551 \uC644\uB8CC");
              } catch (e) {
                console.error("[PostgresAPI] E2E \uD0A4 \uC7AC\uB798\uD551 \uC2E4\uD328:", e);
              }
            }
            return result;
          } catch (error) {
            console.error("\uBE44\uBC00\uBC88\uD638 \uBCC0\uACBD \uC2E4\uD328:", error);
            throw error;
          }
        },
        /**
         * E2E 활성화
         */
        enableE2E: async (projectId, password) => {
          const { generateE2EKeys: generateE2EKeys2 } = await Promise.resolve().then(() => (init_crypto(), crypto_exports));
          const keys = await generateE2EKeys2(password);
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/enable-e2e`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              encryptedDek: keys.encryptedDek,
              dekIv: keys.dekIv,
              kekSalt: keys.kekSalt,
              kekIterations: keys.kekIterations,
              recoveryEncryptedDek: keys.recoveryEncryptedDek,
              recoveryDekIv: keys.recoveryDekIv,
              recoveryKeyHash: keys.recoveryKeyHash
            })
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `E2E \uD65C\uC131\uD654 \uC2E4\uD328: ${response.status}`);
          }
          return { ...await response.json(), recoveryKey: keys.recoveryKey };
        },
        /**
         * E2E 비활성화
         */
        disableE2E: async (projectId) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/disable-e2e`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" }
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `E2E \uBE44\uD65C\uC131\uD654 \uC2E4\uD328: ${response.status}`);
          }
          return response.json();
        },
        /**
         * 프로젝트 삭제
         */
        deleteProject: async (projectId, password) => {
          try {
            const response = await fetch(`${window.location.origin}/api/projects/${projectId}`, {
              method: "DELETE",
              credentials: "include",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({ password })
            });
            if (!response.ok) {
              const error = await response.json();
              throw new Error(error.error || `HTTP error! status: ${response.status}`);
            }
            return await response.json();
          } catch (error) {
            console.error("\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C \uC2E4\uD328:", error);
            throw error;
          }
        },
        // ===== API Key Management =====
        getApiKeyInfo: async (projectId) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key`, {
            method: "GET",
            credentials: "include",
            headers: { "Content-Type": "application/json" }
          });
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          return response.json();
        },
        generateApiKey: async (projectId, password) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password })
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        revokeApiKey: async (projectId, password) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key`, {
            method: "DELETE",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password })
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        updateApiKeyPermission: async (projectId, permission, password) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key/permission`, {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ permission, password })
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        regenerateApiKey: async (projectId, password) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/api-key/regenerate`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password })
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        // ===== Members =====
        listMembers: async (projectId) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members`, {
            credentials: "include"
          });
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          return response.json();
        },
        createMember: async (projectId, name, color, role) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, color, role })
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        updateMember: async (projectId, memberId, attrs) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members/${memberId}`, {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(attrs)
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        deleteMember: async (projectId, memberId) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members/${memberId}`, {
            method: "DELETE",
            credentials: "include"
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        regenerateMemberToken: async (projectId, memberId) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members/${memberId}/regenerate`, {
            method: "POST",
            credentials: "include"
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        uploadMemberDEK: async (projectId, memberId, dekMeta) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/members/${memberId}/dek`, {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(dekMeta)
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        },
        authMember: async (projectId, token) => {
          const response = await fetch(`${window.location.origin}/api/projects/${projectId}/auth/member`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token })
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          return response.json();
        }
      };
    };
    postgresApi = createPostgresApiService();
  }
});

// ts/imageUpload.ts
function insertTextAtCursor(editor, text2) {
  const startPos = editor.selectionStart;
  const endPos = editor.selectionEnd;
  const beforeText = editor.value.substring(0, startPos);
  const afterText = editor.value.substring(endPos);
  editor.value = beforeText + text2 + afterText;
  editor.setSelectionRange(startPos + text2.length, startPos + text2.length);
  editor.focus();
}
function showUploadProgress(container, message, type = "loading") {
  const existing = container.querySelector(".upload-progress");
  if (existing) {
    existing.remove();
  }
  const progress = document.createElement("div");
  progress.className = `upload-progress ${type}`;
  if (type === "loading") {
    progress.innerHTML = `<div class="upload-spinner"></div><span>${message}</span>`;
  } else {
    progress.innerHTML = `<span>${message}</span>`;
  }
  container.appendChild(progress);
  if (type !== "loading") {
    setTimeout(() => progress.remove(), 3e3);
  }
  return progress;
}
async function handleImageUpload(file, editor, container) {
  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");
  if (!isImage && !isVideo) {
    showUploadProgress(container, "\uC774\uBBF8\uC9C0 \uB610\uB294 \uC601\uC0C1 \uD30C\uC77C\uB9CC \uC5C5\uB85C\uB4DC \uAC00\uB2A5\uD569\uB2C8\uB2E4.", "error");
    return;
  }
  const sizeLimit = isVideo ? MAX_VIDEO_FILE_SIZE : MAX_FILE_SIZE;
  if (file.size > sizeLimit) {
    const limitMB = sizeLimit / (1024 * 1024);
    showUploadProgress(container, `\uD30C\uC77C \uD06C\uAE30\uB294 ${limitMB}MB \uC774\uD558\uC5EC\uC57C \uD569\uB2C8\uB2E4.`, "error");
    return;
  }
  const e2e = isE2EEnabled();
  const mediaType = isVideo ? "\uC601\uC0C1" : "\uC774\uBBF8\uC9C0";
  const progress = showUploadProgress(container, e2e ? `${mediaType} \uC554\uD638\uD654 \uBC0F \uC5C5\uB85C\uB4DC \uC911...` : `${mediaType} \uC5C5\uB85C\uB4DC \uC911...`, "loading");
  try {
    let mediaUrl;
    const filename = file.name;
    const { postgresApi: postgresApi2 } = await Promise.resolve().then(() => (init_postgresApi(), postgresApi_exports));
    const projectId = postgresApi2.getCurrentProject();
    const fileUploadToken = projectId ? await postgresApi2.fetchFileUploadToken(projectId) : void 0;
    if (e2e) {
      const arrayBuffer = await file.arrayBuffer();
      const { encrypted, key } = await encryptImageFile(arrayBuffer);
      const encryptedFile = new File(
        [encrypted],
        `enc_${Date.now()}.bin`,
        { type: "application/octet-stream" }
      );
      const response = await imageUploader.uploadImage(encryptedFile, fileUploadToken);
      if (!response.success) throw new Error("\uC5C5\uB85C\uB4DC \uC2E4\uD328");
      mediaUrl = `${imageUploader.getImageUrl(response.file_id)}#enckey=${key}`;
    } else {
      const response = await imageUploader.uploadImage(file, fileUploadToken);
      if (!response.success) throw new Error("\uC5C5\uB85C\uB4DC \uC2E4\uD328");
      mediaUrl = imageUploader.getImageUrl(response.file_id);
    }
    const altText = isVideo ? `video:${filename}` : filename;
    const markdown = imageUploader.createMarkdownImage(altText, mediaUrl);
    const beforeText = editor.value.substring(0, editor.selectionStart);
    const needsNewlineBefore = beforeText.length > 0 && !beforeText.endsWith("\n");
    insertTextAtCursor(editor, (needsNewlineBefore ? "\n" : "") + markdown + "\n");
    progress.remove();
    showUploadProgress(container, `${mediaType} \uC5C5\uB85C\uB4DC \uC644\uB8CC!`, "success");
    const preview = container.querySelector('.markdown-preview:not([style*="display: none"])');
    if (preview) {
      preview.innerHTML = window.marked.parse(editor.value || "");
      decryptRenderedImages(preview);
    }
  } catch (error) {
    progress.remove();
    showUploadProgress(container, `${mediaType} \uC5C5\uB85C\uB4DC \uC2E4\uD328: ` + error.message, "error");
  }
}
function initImageUpload(getEditor, uploadBtn, fileInput, container) {
  const handlePaste = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith("image/") || item.type.startsWith("video/")) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) {
          const ext = item.type.startsWith("video/") ? "mp4" : "png";
          const prefix = item.type.startsWith("video/") ? "clipboard-video" : "clipboard-image";
          const file = new File([blob], `${prefix}-${Date.now()}.${ext}`, {
            type: blob.type,
            lastModified: Date.now()
          });
          await handleImageUpload(file, getEditor(), container);
        }
        break;
      }
    }
  };
  uploadBtn.addEventListener("click", () => {
    fileInput.click();
  });
  fileInput.addEventListener("change", async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        if (files[i].type.startsWith("image/") || files[i].type.startsWith("video/")) {
          await handleImageUpload(files[i], getEditor(), container);
        }
      }
      fileInput.value = "";
    }
  });
  container.addEventListener("paste", handlePaste, { capture: true });
  let dragCounter = 0;
  container.addEventListener("dragenter", (e) => {
    e.preventDefault();
    dragCounter++;
    container.classList.add("drag-over");
  });
  container.addEventListener("dragleave", (e) => {
    e.preventDefault();
    dragCounter--;
    if (dragCounter === 0) {
      container.classList.remove("drag-over");
    }
  });
  container.addEventListener("dragover", (e) => {
    e.preventDefault();
  });
  container.addEventListener("drop", async (e) => {
    e.preventDefault();
    dragCounter = 0;
    container.classList.remove("drag-over");
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        if (files[i].type.startsWith("image/") || files[i].type.startsWith("video/")) {
          await handleImageUpload(files[i], getEditor(), container);
        }
      }
    }
  });
}
var createImageUploader, imageUploader;
var init_imageUpload = __esm({
  "ts/imageUpload.ts"() {
    init_constants();
    init_crypto();
    init_imageDecrypt();
    createImageUploader = () => {
      const uploadUrl = "https://fileupload.godd.app/api/upload";
      const downloadBaseUrl = "https://fileupload.godd.app/api/files";
      return {
        /**
         * 이미지 파일 업로드
         * @param {File} file - 업로드할 파일 객체
         * @returns {Promise<UploadResponse>} 업로드 결과
         */
        uploadImage: async (file, token) => {
          const formData = new FormData();
          formData.append("file", file);
          const headers = {};
          if (token) {
            headers["Authorization"] = `Bearer ${token}`;
          }
          const response = await fetch(uploadUrl, {
            method: "POST",
            headers,
            body: formData
          });
          if (!response.ok) {
            let detail = response.statusText;
            try {
              const body = await response.text();
              if (body) detail = body;
            } catch {
            }
            if (response.status === 413) {
              throw new Error("\uC800\uC7A5 \uC6A9\uB7C9\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4. \uAD00\uB9AC\uC790\uC5D0\uAC8C \uBB38\uC758\uD558\uC138\uC694.");
            } else if (response.status === 401) {
              throw new Error("\uC5C5\uB85C\uB4DC \uC778\uC99D\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uD398\uC774\uC9C0\uB97C \uC0C8\uB85C\uACE0\uCE68 \uD574\uC8FC\uC138\uC694.");
            }
            throw new Error(`\uC5C5\uB85C\uB4DC \uC2E4\uD328 (${response.status}): ${detail}`);
          }
          return await response.json();
        },
        /**
         * 파일 ID로 이미지 URL 생성
         * @param {string} fileId - 파일 ID
         * @returns {string} 이미지 다운로드 URL
         */
        getImageUrl: (fileId) => {
          return `${downloadBaseUrl}/${fileId}/download`;
        },
        /**
         * 마크다운 이미지 문법 생성
         * @param {string} filename - 파일명
         * @param {string} url - 이미지 URL
         * @returns {string} 마크다운 이미지 문법
         */
        createMarkdownImage: (filename, url) => {
          return `![${filename}](${url})`;
        }
      };
    };
    imageUploader = createImageUploader();
  }
});

// ts/defaultValueModal.ts
function closeDefaultValueModal() {
  const newDefaultValues = {
    taskDuration: parseInt(defaultTaskDurationInput.value, 10) || 1,
    taskColor: defaultTaskColorInput.value || "#C7C7C7",
    groupColor: defaultGroupColorInput.value || "#2196F3",
    useCurrentDateAsDefault: useTodayDateRadio.checked,
    defaultStartDate: useTodayDateRadio.checked ? void 0 : defaultStartDateInput.value,
    dayWidth: parseInt(defaultDayWidthInput.value, 10) || 40
  };
  setDefaultValues(newDefaultValues);
  setDayWidth(newDefaultValues.dayWidth);
  renderGantt();
  defaultValueModal.style.display = "none";
  alert("\uCD08\uAE30\uAC12\uC774 \uC800\uC7A5\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
}
function saveDefaultValues() {
  const newDefaultValues = {
    taskDuration: parseInt(defaultTaskDurationInput.value, 10) || 1,
    taskColor: defaultTaskColorInput.value || "#C7C7C7",
    groupColor: defaultGroupColorInput.value || "#2196F3",
    useCurrentDateAsDefault: useTodayDateRadio.checked,
    defaultStartDate: useTodayDateRadio.checked ? void 0 : defaultStartDateInput.value,
    dayWidth: parseInt(defaultDayWidthInput.value, 10) || 40
  };
  setDefaultValues(newDefaultValues);
  setDayWidth(newDefaultValues.dayWidth);
  renderGantt();
  closeDefaultValueModal();
}
function initDefaultValueModalEventListeners() {
  if (defaultValueModalCloseBtn) defaultValueModalCloseBtn.addEventListener("click", closeDefaultValueModal);
  if (defaultValueModalSaveBtn) defaultValueModalSaveBtn.addEventListener("click", saveDefaultValues);
  if (defaultValueModalCancelBtn) defaultValueModalCancelBtn.addEventListener("click", closeDefaultValueModal);
  if (defaultTaskColorInput) {
    defaultTaskColorInput.oninput = () => {
      defaultTaskColorPreview.style.backgroundColor = defaultTaskColorInput.value;
    };
  }
  if (defaultGroupColorInput) {
    defaultGroupColorInput.oninput = () => {
      defaultGroupColorPreview.style.backgroundColor = defaultGroupColorInput.value;
    };
  }
  if (useTodayDateRadio) {
    useTodayDateRadio.addEventListener("change", () => {
      if (useTodayDateRadio.checked) {
        customStartDateGroup.style.display = "none";
      }
    });
  }
  if (useCustomDateRadio) {
    useCustomDateRadio.addEventListener("change", () => {
      if (useCustomDateRadio.checked) {
        customStartDateGroup.style.display = "block";
      }
    });
  }
}
var defaultValueModal, defaultValueModalCloseBtn, defaultValueModalSaveBtn, defaultValueModalCancelBtn, defaultTaskDurationInput, defaultTaskColorInput, defaultTaskColorPreview, defaultGroupColorInput, defaultGroupColorPreview, useTodayDateRadio, useCustomDateRadio, customStartDateGroup, defaultStartDateInput, defaultDayWidthInput;
var init_defaultValueModal = __esm({
  "ts/defaultValueModal.ts"() {
    init_data();
    init_utils();
    init_config();
    init_render();
    defaultValueModal = document.getElementById("defaultValueModal");
    defaultValueModalCloseBtn = document.getElementById("defaultValueModalCloseBtn");
    defaultValueModalSaveBtn = document.getElementById("defaultValueModalSaveBtn");
    defaultValueModalCancelBtn = document.getElementById("defaultValueModalCancelBtn");
    defaultTaskDurationInput = document.getElementById("defaultTaskDuration");
    defaultTaskColorInput = document.getElementById("defaultTaskColor");
    defaultTaskColorPreview = document.getElementById("defaultTaskColorPreview");
    defaultGroupColorInput = document.getElementById("defaultGroupColor");
    defaultGroupColorPreview = document.getElementById("defaultGroupColorPreview");
    useTodayDateRadio = document.getElementById("useTodayDate");
    useCustomDateRadio = document.getElementById("useCustomDate");
    customStartDateGroup = document.getElementById("customStartDateGroup");
    defaultStartDateInput = document.getElementById("defaultStartDate");
    defaultDayWidthInput = document.getElementById("defaultDayWidth");
  }
});

// ts/permissions.ts
function canEditTask(task) {
  if (state.currentMember) {
    const role = state.currentMember.role;
    if (role === "owner") return true;
    if (role === "viewer") return false;
    if (role === "editor") return task.assigneeMemberId === state.currentMember.id;
    return false;
  }
  if (state.isEditLocked) return false;
  return true;
}
function canCreateTask() {
  if (state.currentMember) {
    return state.currentMember.role === "owner" || state.currentMember.role === "editor";
  }
  if (state.isEditLocked) return false;
  return true;
}
var init_permissions = __esm({
  "ts/permissions.ts"() {
    init_config();
  }
});

// ts/tagInput.ts
function getAllProjectTags() {
  const tagSet = /* @__PURE__ */ new Set();
  state.tasks.forEach((task) => {
    if (task.tags) {
      task.tags.forEach((tag) => tagSet.add(tag));
    }
  });
  return Array.from(tagSet).sort();
}
function getTagSuggestions(input, existingTags) {
  if (!input.trim()) return [];
  const query = input.toLowerCase();
  const allTags = getAllProjectTags();
  return allTags.filter((tag) => tag.toLowerCase().includes(query) && !existingTags.includes(tag)).slice(0, 10);
}
function getTagLeafName(tag) {
  const parts = tag.split("/");
  return parts[parts.length - 1];
}
function renderTagChips(container, tags, onRemove) {
  container.innerHTML = "";
  tags.forEach((tag) => {
    const chip = document.createElement("span");
    chip.className = "tag-chip";
    chip.title = tag;
    const label = document.createElement("span");
    label.className = "tag-chip-label";
    label.textContent = tag;
    chip.appendChild(label);
    if (onRemove) {
      const removeBtn = document.createElement("span");
      removeBtn.className = "tag-chip-remove";
      removeBtn.textContent = "\xD7";
      removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onRemove(tag);
      });
      chip.appendChild(removeBtn);
    }
    container.appendChild(chip);
  });
}
function initTagInput(inputEl, chipsContainer, autocompleteContainer, getTags, setTags) {
  const prev = handlerMap.get(inputEl);
  if (prev) {
    inputEl.removeEventListener("input", prev.onInput);
    inputEl.removeEventListener("keydown", prev.onKeydown);
    inputEl.removeEventListener("blur", prev.onBlur);
  }
  const refreshChips = () => {
    renderTagChips(chipsContainer, getTags(), (tag) => {
      setTags(getTags().filter((t) => t !== tag));
      refreshChips();
    });
  };
  const addTag = (tag) => {
    const trimmed = tag.trim();
    if (!trimmed) return;
    const current = getTags();
    if (!current.includes(trimmed)) {
      setTags([...current, trimmed]);
      refreshChips();
    }
    inputEl.value = "";
    hideAutocomplete();
  };
  let activeIndex = -1;
  const hideAutocomplete = () => {
    autocompleteContainer.style.display = "none";
    autocompleteContainer.innerHTML = "";
    activeIndex = -1;
  };
  const updateActiveItem = () => {
    const items = autocompleteContainer.querySelectorAll(".tags-autocomplete-item");
    items.forEach((item, i) => {
      item.classList.toggle("active", i === activeIndex);
    });
    if (activeIndex >= 0 && items[activeIndex]) {
      items[activeIndex].scrollIntoView({ block: "nearest" });
    }
  };
  const showAutocomplete = (suggestions) => {
    if (suggestions.length === 0) {
      hideAutocomplete();
      return;
    }
    activeIndex = -1;
    autocompleteContainer.innerHTML = "";
    suggestions.forEach((suggestion) => {
      const item = document.createElement("div");
      item.className = "tags-autocomplete-item";
      item.textContent = suggestion;
      item.addEventListener("mousedown", (e) => {
        e.preventDefault();
        addTag(suggestion);
      });
      autocompleteContainer.appendChild(item);
    });
    autocompleteContainer.style.display = "block";
  };
  const onInput = () => {
    const value = inputEl.value;
    if (value.trim()) {
      const suggestions = getTagSuggestions(value, getTags());
      showAutocomplete(suggestions);
    } else {
      hideAutocomplete();
    }
  };
  const onKeydown = (e) => {
    const ke = e;
    const items = autocompleteContainer.querySelectorAll(".tags-autocomplete-item");
    const isOpen = items.length > 0 && autocompleteContainer.style.display !== "none";
    if (ke.key === "ArrowDown" && isOpen) {
      ke.preventDefault();
      activeIndex = activeIndex < items.length - 1 ? activeIndex + 1 : 0;
      updateActiveItem();
    } else if (ke.key === "ArrowUp" && isOpen) {
      ke.preventDefault();
      activeIndex = activeIndex > 0 ? activeIndex - 1 : items.length - 1;
      updateActiveItem();
    } else if (ke.key === "Escape") {
      ke.preventDefault();
      hideAutocomplete();
    } else if (ke.key === "Enter" || ke.key === ",") {
      ke.preventDefault();
      if (activeIndex >= 0 && items[activeIndex]) {
        addTag(items[activeIndex].textContent || "");
      } else {
        const value = inputEl.value.replace(/,/g, "");
        addTag(value);
      }
    } else if (ke.key === "Backspace" && inputEl.value === "") {
      const current = getTags();
      if (current.length > 0) {
        setTags(current.slice(0, -1));
        refreshChips();
      }
    }
  };
  const onBlur = () => {
    setTimeout(hideAutocomplete, 200);
  };
  inputEl.addEventListener("input", onInput);
  inputEl.addEventListener("keydown", onKeydown);
  inputEl.addEventListener("blur", onBlur);
  handlerMap.set(inputEl, { onInput, onKeydown, onBlur });
  refreshChips();
}
function renderMiniTagChips(tags, maxDisplay = 3) {
  if (!tags || tags.length === 0) return "";
  const displayed = tags.slice(0, maxDisplay);
  const remaining = tags.length - maxDisplay;
  let html2 = displayed.map((tag) => `<span class="task-item-tag-mini" title="${tag}">${getTagLeafName(tag)}</span>`).join("");
  if (remaining > 0) {
    html2 += `<span class="task-item-tag-mini tag-more">+${remaining}</span>`;
  }
  return html2;
}
var handlerMap;
var init_tagInput = __esm({
  "ts/tagInput.ts"() {
    init_config();
    handlerMap = /* @__PURE__ */ new WeakMap();
  }
});

// ts/inlineTagSyntax.ts
function registerInlineTagExtension() {
  if (typeof marked !== "undefined" && marked.use) {
    marked.use({ extensions: [inlineTagExtension] });
  }
}
function extractInlineTags(markdown) {
  const tags = /* @__PURE__ */ new Set();
  let match;
  while ((match = CLOSING_TAG_REGEX.exec(markdown)) !== null) {
    match[1].split(/\s+/).forEach((t) => tags.add(t.replace(/^#/, "")));
  }
  CLOSING_TAG_REGEX.lastIndex = 0;
  return Array.from(tags);
}
function wrapSelectionWithTagSyntax(editor) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selectedText = editor.value.substring(start, end);
  if (!selectedText.trim()) return;
  const wrapped = `[${selectedText}]{#}`;
  const cursorPos = start + wrapped.length - 1;
  editor.setRangeText(wrapped, start, end, "end");
  editor.focus();
  editor.setSelectionRange(cursorPos, cursorPos);
}
function unwrapTagSyntax(editor) {
  const value = editor.value;
  const cursor = editor.selectionStart;
  const pattern = /\[([^\]]*)\]\{#[^}]*\}/g;
  let match;
  while ((match = pattern.exec(value)) !== null) {
    const blockStart = match.index;
    const blockEnd = blockStart + match[0].length;
    if (cursor >= blockStart && cursor <= blockEnd) {
      const innerText = match[1];
      editor.setRangeText(innerText, blockStart, blockEnd, "end");
      editor.focus();
      editor.setSelectionRange(blockStart, blockStart + innerText.length);
      return true;
    }
  }
  return false;
}
function toggleTagSyntax(editor) {
  if (unwrapTagSyntax(editor)) return;
  wrapSelectionWithTagSyntax(editor);
}
var TAG_PATTERN, inlineTagExtension, CLOSING_TAG_REGEX;
var init_inlineTagSyntax = __esm({
  "ts/inlineTagSyntax.ts"() {
    TAG_PATTERN = /^\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/;
    inlineTagExtension = {
      name: "inlineTag",
      level: "inline",
      start(src) {
        return src.indexOf("[");
      },
      tokenizer(src) {
        if (src[0] !== "[") return void 0;
        let depth = 0;
        let pos = 1;
        while (pos < src.length) {
          const ch = src[pos];
          if (ch === "\\") {
            pos += 2;
            continue;
          }
          if (ch === "[") {
            depth++;
            pos++;
          } else if (ch === "]") {
            const afterClose = src.substring(pos + 1);
            const tagMatch = afterClose.match(TAG_PATTERN);
            if (depth === 0) {
              if (tagMatch) {
                const text2 = src.substring(1, pos);
                if (!text2) return void 0;
                const token = {
                  type: "inlineTag",
                  raw: src.substring(0, pos + 1 + tagMatch[0].length),
                  text: text2,
                  tags: tagMatch[1].split(/\s+/).map((t) => t.replace(/^#/, "")),
                  tokens: []
                };
                this.lexer.inlineTokens(token.text, token.tokens);
                return token;
              } else {
                pos++;
              }
            } else {
              if (tagMatch) {
                depth--;
                pos = pos + 1 + tagMatch[0].length;
              } else {
                depth--;
                pos++;
              }
            }
          } else {
            pos++;
          }
        }
        return void 0;
      },
      renderer(token) {
        const tagChips = token.tags.map((t) => {
          const leaf = t.split("/").pop();
          return `<span class="inline-tag-chip" data-tag="${t}" title="${t}">${leaf}</span>`;
        }).join("");
        const innerHtml = this.parser.parseInline(token.tokens);
        return `<mark class="inline-tagged" data-tags="${token.tags.join(",")}">${innerHtml}<sup class="inline-tag-badges">${tagChips}</sup></mark>`;
      }
    };
    CLOSING_TAG_REGEX = /\]\{(#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+(?:\s+#[\w가-힣ㄱ-ㅎㅏ-ㅣ\/]+)*)\}/g;
  }
});

// ts/searchEngine.ts
function getChosung(str) {
  return [...str].map((ch) => {
    const code = ch.charCodeAt(0);
    if (code < HANGUL_START || code > HANGUL_END) return ch;
    return CHOSUNG_TABLE[Math.floor((code - HANGUL_START) / 588)];
  }).join("");
}
function isChosungOnly(str) {
  const trimmed = str.replace(/\s/g, "");
  if (!trimmed) return false;
  return /^[ㄱ-ㅎ]+$/.test(trimmed);
}
function escapeHtml(text2) {
  return text2.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function highlightMatch(text2, query) {
  if (!query) return escapeHtml(text2);
  const lower = text2.toLowerCase();
  const qLower = query.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx < 0) return escapeHtml(text2);
  return escapeHtml(text2.slice(0, idx)) + '<mark class="search-highlight">' + escapeHtml(text2.slice(idx, idx + query.length)) + "</mark>" + escapeHtml(text2.slice(idx + query.length));
}
function getDescriptionSnippet(description, query, maxLen = 60) {
  if (!description || !query) return "";
  const lower = description.toLowerCase();
  const qLower = query.toLowerCase();
  const idx = lower.indexOf(qLower);
  if (idx < 0) return "";
  const start = Math.max(0, idx - 20);
  const end = Math.min(description.length, idx + query.length + maxLen - 20);
  let snippet = description.slice(start, end).replace(/\n/g, " ");
  if (start > 0) snippet = "\u2026" + snippet;
  if (end < description.length) snippet += "\u2026";
  return highlightMatch(snippet, query);
}
var CHOSUNG_TABLE, HANGUL_START, HANGUL_END, TaskSearchEngine;
var init_searchEngine = __esm({
  "ts/searchEngine.ts"() {
    CHOSUNG_TABLE = [
      "\u3131",
      "\u3132",
      "\u3134",
      "\u3137",
      "\u3138",
      "\u3139",
      "\u3141",
      "\u3142",
      "\u3143",
      "\u3145",
      "\u3146",
      "\u3147",
      "\u3148",
      "\u3149",
      "\u314A",
      "\u314B",
      "\u314C",
      "\u314D",
      "\u314E"
    ];
    HANGUL_START = 44032;
    HANGUL_END = 55203;
    TaskSearchEngine = class {
      constructor() {
        this.nameCache = /* @__PURE__ */ new Map();
        this.chosungCache = /* @__PURE__ */ new Map();
        this.tagCache = /* @__PURE__ */ new Map();
        this.descriptionCache = /* @__PURE__ */ new Map();
        this.colorCache = /* @__PURE__ */ new Map();
        this.taskRef = /* @__PURE__ */ new Map();
        /* ----- Incremental narrowing ----- */
        this.lastQuery = "";
        this.lastResultIds = /* @__PURE__ */ new Set();
        /* ----- Progressive description search ----- */
        this.descSearchRafId = null;
      }
      /* ===== 캐시 빌드 ===== */
      build(tasks) {
        this.nameCache.clear();
        this.chosungCache.clear();
        this.tagCache.clear();
        this.descriptionCache.clear();
        this.colorCache.clear();
        this.taskRef.clear();
        this.lastQuery = "";
        this.lastResultIds.clear();
        for (const task of tasks) {
          this.indexTask(task);
        }
      }
      updateTask(task) {
        this.indexTask(task);
        this.lastQuery = "";
        this.lastResultIds.clear();
      }
      removeTask(taskId) {
        this.nameCache.delete(taskId);
        this.chosungCache.delete(taskId);
        this.tagCache.delete(taskId);
        this.descriptionCache.delete(taskId);
        this.colorCache.delete(taskId);
        this.taskRef.delete(taskId);
        this.lastQuery = "";
        this.lastResultIds.clear();
      }
      indexTask(task) {
        this.nameCache.set(task.id, task.name.toLowerCase());
        this.chosungCache.set(task.id, getChosung(task.name));
        this.tagCache.set(task.id, (task.tags || []).join(" ").toLowerCase());
        this.descriptionCache.set(task.id, (task.description || "").toLowerCase());
        this.colorCache.set(task.id, (task.color || "").toUpperCase());
        this.taskRef.set(task.id, task);
      }
      /* ===== 색상 집계 ===== */
      getUsedColors() {
        const colorCounts = /* @__PURE__ */ new Map();
        for (const color of this.colorCache.values()) {
          if (!color) continue;
          colorCounts.set(color, (colorCounts.get(color) || 0) + 1);
        }
        return colorCounts;
      }
      /* ===== Phase 1+2: 동기 검색 (이름/초성/태그) ===== */
      search(query, colorFilter, limit = 50) {
        const q = query.toLowerCase().trim();
        if (!q) return [];
        const qIsChosung = isChosungOnly(q);
        const qChosung = qIsChosung ? q.replace(/\s/g, "") : "";
        const canNarrow = this.lastQuery && q.startsWith(this.lastQuery) && this.lastResultIds.size > 0;
        const scanIds = canNarrow ? this.lastResultIds : new Set(this.nameCache.keys());
        const results = [];
        for (const id of scanIds) {
          if (colorFilter && colorFilter.size > 0) {
            const taskColor = this.colorCache.get(id) || "";
            if (!colorFilter.has(taskColor)) continue;
          }
          let score = 0;
          let matchField = "name";
          const name = this.nameCache.get(id);
          if (name.includes(q)) {
            score += name.startsWith(q) ? 150 : 100;
            matchField = "name";
          } else if (qIsChosung) {
            const chosung = this.chosungCache.get(id);
            const chosungNoSpace = chosung.replace(/\s/g, "");
            if (chosungNoSpace.includes(qChosung)) {
              score += 80;
              matchField = "chosung";
            }
          }
          const tags = this.tagCache.get(id);
          if (tags.includes(q)) {
            score += tags.split(" ").some((t) => t === q) ? 70 : 50;
            if (!score || matchField === "name") matchField = score > 70 ? "tag" : matchField;
          }
          if (score === 0) {
            const desc = this.descriptionCache.get(id);
            if (desc && desc.includes(q)) {
              score += 30;
              matchField = "description";
            }
          }
          if (score > 0) {
            const task = this.taskRef.get(id);
            if (task) {
              results.push({ taskId: id, task, score, matchField });
            }
          }
        }
        this.lastQuery = q;
        this.lastResultIds = new Set(results.map((r) => r.taskId));
        return results.slice(0, limit);
      }
      /* ===== Phase 3: 비동기 설명 검색 ===== */
      cancelDescriptionSearch() {
        if (this.descSearchRafId !== null) {
          cancelAnimationFrame(this.descSearchRafId);
          this.descSearchRafId = null;
        }
      }
      searchDescriptions(query, tasks, colorFilter, existingIds, onResults) {
        this.cancelDescriptionSearch();
        const q = query.toLowerCase().trim();
        if (!q) return;
        const CHUNK_SIZE = 500;
        let index = 0;
        const processChunk = () => {
          const batchResults = [];
          const end = Math.min(index + CHUNK_SIZE, tasks.length);
          for (let i = index; i < end; i++) {
            const task = tasks[i];
            if (existingIds.has(task.id)) continue;
            if (!task.description) continue;
            if (colorFilter && colorFilter.size > 0) {
              const taskColor = (task.color || "").toUpperCase();
              if (!colorFilter.has(taskColor)) continue;
            }
            if (task.description.toLowerCase().includes(q)) {
              batchResults.push({
                taskId: task.id,
                task,
                score: 10,
                matchField: "description"
              });
            }
          }
          index = end;
          if (batchResults.length > 0) {
            onResults(batchResults);
          }
          if (index < tasks.length) {
            this.descSearchRafId = requestAnimationFrame(processChunk);
          } else {
            this.descSearchRafId = null;
          }
        };
        this.descSearchRafId = requestAnimationFrame(processChunk);
      }
    };
  }
});

// ts/priority.ts
function computeGlobalPriority(task, tagWeights, tagTaskCounts) {
  if (!task.tags || task.tags.length === 0) return 0;
  const priorities = task.tagPriorities || {};
  let score = 0;
  for (const tag of task.tags) {
    const weight = tagWeights[tag] ?? 1;
    const rank = priorities[tag];
    const totalInTag = tagTaskCounts.get(tag) ?? 1;
    if (rank === void 0 || rank === null) continue;
    const normalizedRank = totalInTag > 1 ? 1 - rank / (totalInTag - 1) : 1;
    score += weight * Math.max(0, normalizedRank);
  }
  return score;
}
function buildTagTaskCounts(tasks) {
  const counts = /* @__PURE__ */ new Map();
  for (const task of tasks) {
    if (task.isGroup || !task.tags) continue;
    for (const tag of task.tags) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return counts;
}
function recomputeGlobalPriorities() {
  const tagTaskCounts = buildTagTaskCounts(state.tasks);
  state.globalPriorityCache.clear();
  for (const task of state.tasks) {
    if (task.isGroup) continue;
    const score = computeGlobalPriority(task, state.tagWeights, tagTaskCounts);
    state.globalPriorityCache.set(task.id, score);
  }
}
var init_priority = __esm({
  "ts/priority.ts"() {
    init_config();
  }
});

// ts/tagSidebar.ts
var tagSidebar_exports = {};
__export(tagSidebar_exports, {
  buildTagTree: () => buildTagTree,
  clearTagGrouping: () => clearTagGrouping,
  filterTagTree: () => filterTagTree,
  initTagSidebar: () => initTagSidebar,
  isVirtualTagGroup: () => isVirtualTagGroup,
  loadTagSidebarState: () => loadTagSidebarState,
  renderTagSidebar: () => renderTagSidebar,
  reorderTasksForTagGrouping: () => reorderTasksForTagGrouping,
  saveTagSidebarState: () => saveTagSidebarState,
  selectTag: () => selectTag,
  toggleTagSidebar: () => toggleTagSidebar
});
function buildTagTree(tasks) {
  const roots = [];
  const nodeMap = /* @__PURE__ */ new Map();
  const allTags = getAllProjectTags();
  for (const tag of allTags) {
    const segments = tag.split("/");
    let currentPath = "";
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      const parentPath = currentPath;
      currentPath = currentPath ? `${currentPath}/${segment}` : segment;
      if (!nodeMap.has(currentPath)) {
        const node = {
          name: segment,
          fullPath: currentPath,
          children: [],
          taskCount: 0,
          isCollapsed: state.tagTreeCollapsedState[currentPath] ?? false
        };
        nodeMap.set(currentPath, node);
        if (parentPath && nodeMap.has(parentPath)) {
          nodeMap.get(parentPath).children.push(node);
        } else if (!parentPath) {
          roots.push(node);
        }
      }
    }
  }
  for (const task of tasks) {
    if (!task.tags || task.tags.length === 0) continue;
    for (const tag of task.tags) {
      const segments = tag.split("/");
      let path = "";
      for (const segment of segments) {
        path = path ? `${path}/${segment}` : segment;
        const node = nodeMap.get(path);
        if (node) node.taskCount++;
      }
    }
  }
  sortTagTree(roots);
  return roots;
}
function sortTagTree(nodes) {
  if (state.tagSortMode === "weight") {
    nodes.sort((a, b) => {
      const wA = state.tagWeights[a.fullPath] ?? 1;
      const wB = state.tagWeights[b.fullPath] ?? 1;
      if (wA !== wB) return wB - wA;
      return a.name.localeCompare(b.name);
    });
  } else {
    nodes.sort((a, b) => a.name.localeCompare(b.name));
  }
  for (const node of nodes) {
    if (node.children.length > 0) sortTagTree(node.children);
  }
}
function escapeHtml2(text2) {
  return text2.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function highlightTagMatch(text2, query) {
  const lower = text2.toLowerCase();
  const q = query.toLowerCase().trim();
  const idx = lower.indexOf(q);
  if (idx >= 0) {
    return escapeHtml2(text2.slice(0, idx)) + '<span class="tag-search-highlight">' + escapeHtml2(text2.slice(idx, idx + q.length)) + "</span>" + escapeHtml2(text2.slice(idx + q.length));
  }
  return '<span class="tag-search-highlight">' + escapeHtml2(text2) + "</span>";
}
function filterTagTree(tree, query) {
  const q = query.toLowerCase().trim();
  if (!q) {
    return { filteredTree: tree, matchCount: 0, matchPaths: /* @__PURE__ */ new Set(), ancestorPaths: /* @__PURE__ */ new Set() };
  }
  const qIsChosung = isChosungOnly(q);
  const qChosung = qIsChosung ? q.replace(/\s/g, "") : "";
  const matchPaths = /* @__PURE__ */ new Set();
  const ancestorPaths = /* @__PURE__ */ new Set();
  function findMatches(nodes) {
    for (const node of nodes) {
      const nameLower = node.name.toLowerCase();
      const pathLower = node.fullPath.toLowerCase();
      let isMatch = false;
      if (nameLower.includes(q)) {
        isMatch = true;
      } else if (pathLower.includes(q)) {
        isMatch = true;
      } else if (qIsChosung) {
        const nameChosung = getChosung(node.name).replace(/\s/g, "");
        if (nameChosung.includes(qChosung)) {
          isMatch = true;
        }
      }
      if (isMatch) {
        matchPaths.add(node.fullPath);
        const segments = node.fullPath.split("/");
        let ancestorPath = "";
        for (let i = 0; i < segments.length - 1; i++) {
          ancestorPath = ancestorPath ? `${ancestorPath}/${segments[i]}` : segments[i];
          ancestorPaths.add(ancestorPath);
        }
      }
      if (node.children.length > 0) {
        findMatches(node.children);
      }
    }
  }
  findMatches(tree);
  for (const p of matchPaths) {
    ancestorPaths.delete(p);
  }
  const visiblePaths = /* @__PURE__ */ new Set([...matchPaths, ...ancestorPaths]);
  function buildFiltered(nodes) {
    const result = [];
    for (const node of nodes) {
      if (!visiblePaths.has(node.fullPath)) continue;
      const filteredChildren = node.children.length > 0 ? buildFiltered(node.children) : [];
      result.push({
        ...node,
        children: filteredChildren,
        isCollapsed: false
      });
    }
    return result;
  }
  const filteredTree = buildFiltered(tree);
  return { filteredTree, matchCount: matchPaths.size, matchPaths, ancestorPaths };
}
function reorderTasksForTagGrouping(tasks, selectedTagPath) {
  const result = [];
  const tagTasksMap = /* @__PURE__ */ new Map();
  const untaggedTasks = [];
  for (const task of tasks) {
    if (task.id.startsWith(TAG_GROUP_PREFIX)) continue;
    if (!task.tags || task.tags.length === 0) {
      untaggedTasks.push(task);
      continue;
    }
    for (const tag of task.tags) {
      if (selectedTagPath && !tag.startsWith(selectedTagPath)) continue;
      if (!tagTasksMap.has(tag)) {
        tagTasksMap.set(tag, []);
      }
      tagTasksMap.get(tag).push(task);
    }
  }
  const sortedTags = Array.from(tagTasksMap.keys()).sort((a, b) => {
    const weightA = state.tagWeights[a] ?? 1;
    const weightB = state.tagWeights[b] ?? 1;
    if (weightA !== weightB) return weightB - weightA;
    return a.localeCompare(b);
  });
  for (const tag of sortedTags) {
    const groupTasks = tagTasksMap.get(tag);
    const isCollapsed = state.tagTreeCollapsedState[tag] ?? false;
    groupTasks.sort((a, b) => {
      const rankA = a.tagPriorities?.[tag] ?? Infinity;
      const rankB = b.tagPriorities?.[tag] ?? Infinity;
      return rankA - rankB;
    });
    let minStart;
    let maxEnd;
    for (const t of groupTasks) {
      if (t.start && (!minStart || t.start < minStart)) minStart = t.start;
      if (t.end && (!maxEnd || t.end > maxEnd)) maxEnd = t.end;
    }
    const displayName = tag.split("/").join(" / ");
    const virtualGroup = {
      id: TAG_GROUP_PREFIX + tag,
      name: `${displayName}`,
      isGroup: true,
      parentId: null,
      color: "#2196F3",
      isCollapsed,
      start: minStart,
      end: maxEnd,
      tags: [tag]
    };
    result.push(virtualGroup);
    if (!isCollapsed) {
      for (const task of groupTasks) {
        result.push({
          ...task,
          parentId: virtualGroup.id
        });
      }
    }
  }
  if (!selectedTagPath && untaggedTasks.length > 0) {
    const isCollapsed = state.tagTreeCollapsedState["__untagged"] ?? false;
    let minStart;
    let maxEnd;
    for (const t of untaggedTasks) {
      if (t.start && (!minStart || t.start < minStart)) minStart = t.start;
      if (t.end && (!maxEnd || t.end > maxEnd)) maxEnd = t.end;
    }
    const untaggedGroup = {
      id: UNTAGGED_GROUP_ID,
      name: "\uBBF8\uBD84\uB958",
      isGroup: true,
      parentId: null,
      color: "#9E9E9E",
      isCollapsed,
      start: minStart,
      end: maxEnd,
      tags: []
    };
    result.push(untaggedGroup);
    if (!isCollapsed) {
      for (const task of untaggedTasks) {
        result.push({
          ...task,
          parentId: UNTAGGED_GROUP_ID
        });
      }
    }
  }
  return result;
}
function isVirtualTagGroup(taskId) {
  return taskId.startsWith(TAG_GROUP_PREFIX);
}
function toggleTagSidebar() {
  state.isTagSidebarOpen = !state.isTagSidebarOpen;
  const panel = document.getElementById("tagSidebarPanel");
  if (panel) {
    panel.style.display = state.isTagSidebarOpen ? "flex" : "none";
  }
  const btn = document.getElementById("toggleTagSidebarBtn");
  if (btn) {
    btn.textContent = state.isTagSidebarOpen ? "\u{1F3F7}\uFE0F \uD0DC\uADF8 \u2713" : "\u{1F3F7}\uFE0F \uD0DC\uADF8";
  }
  if (state.isTagSidebarOpen) {
    renderTagSidebar();
  }
  saveTagSidebarState();
}
function selectTag(fullPath) {
  state.isTagGroupingActive = true;
  state.selectedTagPath = fullPath;
  const clearBtn = document.getElementById("tagSidebarClearBtn");
  const allBtn = document.getElementById("tagSidebarAllBtn");
  if (clearBtn) clearBtn.style.display = "";
  if (allBtn) allBtn.classList.toggle("active", fullPath === null);
  renderTagSidebar();
  saveTagSidebarState();
  renderGantt();
}
function clearTagGrouping() {
  state.isTagGroupingActive = false;
  state.selectedTagPath = null;
  const clearBtn = document.getElementById("tagSidebarClearBtn");
  const allBtn = document.getElementById("tagSidebarAllBtn");
  if (clearBtn) clearBtn.style.display = "none";
  if (allBtn) allBtn.classList.remove("active");
  renderTagSidebar();
  saveTagSidebarState();
  renderGantt();
}
function toggleTagTreeNode(fullPath) {
  state.tagTreeCollapsedState[fullPath] = !state.tagTreeCollapsedState[fullPath];
  renderTagSidebar();
  saveTagSidebarState();
  if (state.isTagGroupingActive) {
    renderGantt();
  }
}
function renderTagSidebar() {
  const treeContainer = document.getElementById("tagSidebarTree");
  if (!treeContainer) return;
  let tree = buildTagTree(state.tasks);
  if (tree.length === 0) {
    treeContainer.innerHTML = '<div class="tag-sidebar-empty">\uD0DC\uADF8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.<br>\uC791\uC5C5 \uD3B8\uC9D1\uC5D0\uC11C \uD0DC\uADF8\uB97C \uCD94\uAC00\uD558\uC138\uC694.</div>';
    updateTagSearchStatus(-1);
    return;
  }
  let matchPaths = null;
  let ancestorPaths = null;
  const query = state.tagSearchQuery;
  if (query) {
    const result = filterTagTree(tree, query);
    tree = result.filteredTree;
    matchPaths = result.matchPaths;
    ancestorPaths = result.ancestorPaths;
    updateTagSearchStatus(result.matchCount);
    if (result.matchCount === 0) {
      treeContainer.innerHTML = '<div class="tag-sidebar-empty">\uC77C\uCE58\uD558\uB294 \uD0DC\uADF8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.</div>';
      return;
    }
  } else {
    updateTagSearchStatus(-1);
  }
  treeContainer.innerHTML = "";
  renderTreeNodes(treeContainer, tree, 0, query, matchPaths, ancestorPaths);
}
function renderTreeNodes(container, nodes, depth, searchQuery, matchPaths, ancestorPaths) {
  for (const node of nodes) {
    const nodeEl = document.createElement("div");
    nodeEl.className = "tag-tree-node";
    const contentEl = document.createElement("div");
    contentEl.className = "tag-tree-node-content";
    contentEl.style.paddingLeft = 12 + depth * 16 + "px";
    if (state.isTagGroupingActive && state.selectedTagPath === node.fullPath) {
      contentEl.classList.add("selected");
    }
    if (matchPaths && matchPaths.has(node.fullPath)) {
      contentEl.classList.add("search-match");
    } else if (ancestorPaths && ancestorPaths.has(node.fullPath)) {
      contentEl.classList.add("search-ancestor");
    }
    const toggleEl = document.createElement("span");
    toggleEl.className = "tag-tree-toggle";
    if (node.children.length > 0) {
      toggleEl.textContent = node.isCollapsed ? "\u25B6" : "\u25BC";
      toggleEl.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleTagTreeNode(node.fullPath);
      });
    } else {
      toggleEl.textContent = "";
    }
    contentEl.appendChild(toggleEl);
    const iconEl = document.createElement("span");
    iconEl.className = "tag-tree-icon";
    iconEl.textContent = node.children.length > 0 ? "\u{1F4C1}" : "\u{1F3F7}\uFE0F";
    contentEl.appendChild(iconEl);
    const labelEl = document.createElement("span");
    labelEl.className = "tag-tree-label";
    if (searchQuery && matchPaths?.has(node.fullPath)) {
      labelEl.innerHTML = highlightTagMatch(node.name, searchQuery);
    } else {
      labelEl.textContent = node.name;
    }
    contentEl.appendChild(labelEl);
    const countEl = document.createElement("span");
    countEl.className = "tag-tree-count";
    countEl.textContent = String(node.taskCount);
    contentEl.appendChild(countEl);
    const weightVal = state.tagWeights[node.fullPath] ?? 1;
    const weightEl = document.createElement("span");
    weightEl.className = "tag-tree-weight";
    weightEl.textContent = `W${weightVal}`;
    weightEl.title = "\uD0DC\uADF8 \uAC00\uC911\uCE58 (\uD074\uB9AD\uD558\uC5EC \uD3B8\uC9D1)";
    if (weightVal > 1) {
      weightEl.classList.add("tag-tree-weight-high");
    }
    weightEl.addEventListener("click", (e) => {
      e.stopPropagation();
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.max = "100";
      input.value = String(weightVal);
      input.className = "tag-weight-input";
      weightEl.replaceWith(input);
      input.focus();
      input.select();
      const commit = () => {
        const newWeight = Math.max(0, Math.min(100, parseInt(input.value) || 1));
        state.tagWeights[node.fullPath] = newWeight;
        saveTagWeightsDebounced();
        recomputeGlobalPriorities();
        renderTagSidebar();
        if (state.isTagGroupingActive) renderGantt();
      };
      input.addEventListener("blur", commit);
      input.addEventListener("keydown", (ke) => {
        if (ke.key === "Enter") {
          ke.preventDefault();
          commit();
        }
        if (ke.key === "Escape") {
          ke.preventDefault();
          renderTagSidebar();
        }
      });
    });
    contentEl.appendChild(weightEl);
    contentEl.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        selectTasksByTag(node.fullPath);
        return;
      }
      selectTag(node.fullPath);
    });
    nodeEl.appendChild(contentEl);
    if (node.children.length > 0) {
      const collapsed = searchQuery ? false : node.isCollapsed;
      const childrenEl = document.createElement("div");
      childrenEl.className = `tag-tree-children${collapsed ? " collapsed" : ""}`;
      renderTreeNodes(childrenEl, node.children, depth + 1, searchQuery, matchPaths, ancestorPaths);
      nodeEl.appendChild(childrenEl);
    }
    container.appendChild(nodeEl);
  }
}
function clearTagFilter() {
  const filterInput = document.getElementById("tagSidebarFilterInput");
  const filterClear = document.getElementById("tagSidebarFilterClear");
  const filterContainer = document.getElementById("tagSidebarFilter");
  if (filterInput) filterInput.value = "";
  if (filterClear) filterClear.style.display = "none";
  if (filterContainer) filterContainer.classList.remove("has-query");
  state.tagSearchQuery = "";
  renderTagSidebar();
}
function updateTagSearchStatus(matchCount) {
  const countEl = document.getElementById("tagSidebarFilterCount");
  const allBtn = document.getElementById("tagSidebarAllBtn");
  const clearBtn = document.getElementById("tagSidebarClearBtn");
  if (!countEl) return;
  if (matchCount >= 0) {
    if (allBtn) allBtn.style.display = "none";
    if (clearBtn) clearBtn.style.display = "none";
    countEl.style.display = "";
    countEl.textContent = `${matchCount}\uAC74 \uC77C\uCE58`;
  } else {
    if (allBtn) allBtn.style.display = "";
    if (clearBtn) clearBtn.style.display = state.isTagGroupingActive ? "" : "none";
    countEl.style.display = "none";
  }
}
function saveTagSidebarState() {
  localStorage.setItem(LS_KEY_TAG_SIDEBAR_OPEN, JSON.stringify(state.isTagSidebarOpen));
  localStorage.setItem(LS_KEY_TAG_GROUPING_ACTIVE, JSON.stringify(state.isTagGroupingActive));
  if (state.selectedTagPath !== null) {
    localStorage.setItem(LS_KEY_SELECTED_TAG_PATH, state.selectedTagPath);
  } else {
    localStorage.removeItem(LS_KEY_SELECTED_TAG_PATH);
  }
  localStorage.setItem(LS_KEY_TAG_TREE_COLLAPSED, JSON.stringify(state.tagTreeCollapsedState));
}
function loadTagSidebarState() {
  try {
    const sidebarOpen = localStorage.getItem(LS_KEY_TAG_SIDEBAR_OPEN);
    if (sidebarOpen !== null) {
      state.isTagSidebarOpen = JSON.parse(sidebarOpen);
    }
    const groupingActive = localStorage.getItem(LS_KEY_TAG_GROUPING_ACTIVE);
    if (groupingActive !== null) {
      state.isTagGroupingActive = JSON.parse(groupingActive);
    }
    const selectedPath = localStorage.getItem(LS_KEY_SELECTED_TAG_PATH);
    state.selectedTagPath = selectedPath;
    const collapsed = localStorage.getItem(LS_KEY_TAG_TREE_COLLAPSED);
    if (collapsed) {
      state.tagTreeCollapsedState = JSON.parse(collapsed);
    }
    const sortMode = localStorage.getItem(LS_KEY_TAG_SORT_MODE);
    if (sortMode === "alpha" || sortMode === "weight") {
      state.tagSortMode = sortMode;
    }
  } catch (e) {
    console.warn("[TagSidebar] Failed to load state:", e);
  }
  updateTagSortToggleBtn();
  const panel = document.getElementById("tagSidebarPanel");
  if (panel) {
    panel.style.display = state.isTagSidebarOpen ? "flex" : "none";
  }
  const btn = document.getElementById("toggleTagSidebarBtn");
  if (btn) {
    btn.textContent = state.isTagSidebarOpen ? "\u{1F3F7}\uFE0F \uD0DC\uADF8 \u2713" : "\u{1F3F7}\uFE0F \uD0DC\uADF8";
  }
  const clearBtn = document.getElementById("tagSidebarClearBtn");
  if (clearBtn) {
    clearBtn.style.display = state.isTagGroupingActive ? "" : "none";
  }
  const allBtn = document.getElementById("tagSidebarAllBtn");
  if (allBtn && state.isTagGroupingActive && state.selectedTagPath === null) {
    allBtn.classList.add("active");
  }
}
function updateTagSortToggleBtn() {
  const btn = document.getElementById("tagSortToggleBtn");
  if (!btn) return;
  if (state.tagSortMode === "weight") {
    btn.textContent = "W\u2193";
    btn.title = "\uAC00\uC911\uCE58\uC21C (\uD074\uB9AD: \uC54C\uD30C\uBCB3\uC21C)";
    btn.classList.add("active");
  } else {
    btn.textContent = "A\u2192Z";
    btn.title = "\uC54C\uD30C\uBCB3\uC21C (\uD074\uB9AD: \uAC00\uC911\uCE58\uC21C)";
    btn.classList.remove("active");
  }
}
function initTagSidebar() {
  document.getElementById("tagSidebarCloseBtn")?.addEventListener("click", () => {
    clearTagFilter();
    state.isTagSidebarOpen = false;
    const panel = document.getElementById("tagSidebarPanel");
    if (panel) panel.style.display = "none";
    const btn = document.getElementById("toggleTagSidebarBtn");
    if (btn) btn.textContent = "\u{1F3F7}\uFE0F \uD0DC\uADF8";
    saveTagSidebarState();
  });
  document.getElementById("tagSidebarAllBtn")?.addEventListener("click", () => {
    selectTag(null);
  });
  document.getElementById("tagSidebarClearBtn")?.addEventListener("click", () => {
    clearTagGrouping();
  });
  document.getElementById("tagSortToggleBtn")?.addEventListener("click", () => {
    state.tagSortMode = state.tagSortMode === "alpha" ? "weight" : "alpha";
    localStorage.setItem(LS_KEY_TAG_SORT_MODE, state.tagSortMode);
    updateTagSortToggleBtn();
    renderTagSidebar();
    if (state.isTagGroupingActive) renderGantt();
  });
  const filterInput = document.getElementById("tagSidebarFilterInput");
  const filterClear = document.getElementById("tagSidebarFilterClear");
  const filterContainer = document.getElementById("tagSidebarFilter");
  filterInput?.addEventListener("input", () => {
    if (tagSearchDebounceTimer) clearTimeout(tagSearchDebounceTimer);
    tagSearchDebounceTimer = setTimeout(() => {
      state.tagSearchQuery = filterInput.value.trim();
      if (filterClear) {
        filterClear.style.display = state.tagSearchQuery ? "" : "none";
      }
      if (filterContainer) {
        filterContainer.classList.toggle("has-query", !!state.tagSearchQuery);
      }
      renderTagSidebar();
    }, TAG_SEARCH_DEBOUNCE_MS);
  });
  filterInput?.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (filterInput.value) {
        clearTagFilter();
      } else {
        filterInput.blur();
      }
    }
  });
  filterClear?.addEventListener("click", () => {
    clearTagFilter();
    filterInput?.focus();
  });
  if (state.isTagSidebarOpen) {
    renderTagSidebar();
  }
}
var TAG_GROUP_PREFIX, UNTAGGED_GROUP_ID, tagSearchDebounceTimer, TAG_SEARCH_DEBOUNCE_MS;
var init_tagSidebar = __esm({
  "ts/tagSidebar.ts"() {
    init_config();
    init_tagInput();
    init_render();
    init_tasks();
    init_searchEngine();
    init_constants();
    init_data();
    init_priority();
    TAG_GROUP_PREFIX = "__tag_group_";
    UNTAGGED_GROUP_ID = "__tag_group___untagged";
    tagSearchDebounceTimer = null;
    TAG_SEARCH_DEBOUNCE_MS = 100;
  }
});

// ts/colorMarkdown.ts
function registerColorExtensions() {
  if (typeof marked !== "undefined" && marked.use) {
    marked.use({ extensions: [
      colorHeadingExtension,
      colorTextExtension,
      highlightHeadingExtension,
      highlightTextExtension
    ] });
  }
}
var COLOR_MAP, HIGHLIGHT_MAP, colorHeadingExtension, colorTextExtension, highlightHeadingExtension, highlightTextExtension;
var init_colorMarkdown = __esm({
  "ts/colorMarkdown.ts"() {
    COLOR_MAP = {
      R: "#C0392B",
      B: "#26619C",
      G: "#2A9D8F",
      O: "#E6A817",
      P: "#6B5B95"
    };
    HIGHLIGHT_MAP = {
      R: "#F9D5D3",
      B: "#D0E1F9",
      G: "#D0F0EB",
      O: "#FDF2C5",
      P: "#E2DDF0"
    };
    colorHeadingExtension = {
      name: "colorHeading",
      level: "block",
      start(src) {
        return src.match(/^#{1,4}[RrBbGgOoPp]\s/m)?.index;
      },
      tokenizer(src) {
        const match = src.match(/^(#{1,4})([RrBbGgOoPp])\s+(.+?)(?:\n|$)/);
        if (!match) return void 0;
        const token = {
          type: "colorHeading",
          raw: match[0],
          depth: match[1].length,
          colorCode: match[2].toUpperCase(),
          text: match[3].trim(),
          tokens: []
        };
        this.lexer.inlineTokens(token.text, token.tokens);
        return token;
      },
      renderer(token) {
        const color = COLOR_MAP[token.colorCode];
        const inner = this.parser.parseInline(token.tokens);
        return `<h${token.depth} style="color:${color}">${inner}</h${token.depth}>
`;
      }
    };
    colorTextExtension = {
      name: "colorText",
      level: "inline",
      start(src) {
        return src.match(/\*[RrBbGgOoPp]\*/)?.index;
      },
      tokenizer(src) {
        const match = src.match(/^\*([RrBbGgOoPp])\*([\s\S]+?)\*([RrBbGgOoPp])\*/);
        if (!match) return void 0;
        if (match[1].toUpperCase() !== match[3].toUpperCase()) return void 0;
        const token = {
          type: "colorText",
          raw: match[0],
          colorCode: match[1].toUpperCase(),
          text: match[2],
          tokens: []
        };
        this.lexer.inlineTokens(token.text, token.tokens);
        return token;
      },
      renderer(token) {
        const color = COLOR_MAP[token.colorCode];
        const inner = this.parser.parseInline(token.tokens);
        return `<strong style="color:${color}">${inner}</strong>`;
      }
    };
    highlightHeadingExtension = {
      name: "highlightHeading",
      level: "block",
      start(src) {
        return src.match(/^#{1,4}[Hh][RrBbGgOoPp]\s/m)?.index;
      },
      tokenizer(src) {
        const match = src.match(/^(#{1,4})[Hh]([RrBbGgOoPp])\s+(.+?)(?:\n|$)/);
        if (!match) return void 0;
        const token = {
          type: "highlightHeading",
          raw: match[0],
          depth: match[1].length,
          colorCode: match[2].toUpperCase(),
          text: match[3].trim(),
          tokens: []
        };
        this.lexer.inlineTokens(token.text, token.tokens);
        return token;
      },
      renderer(token) {
        const bg = HIGHLIGHT_MAP[token.colorCode];
        const inner = this.parser.parseInline(token.tokens);
        return `<h${token.depth}><span style="background-color:${bg};padding:0 4px;border-radius:3px">${inner}</span></h${token.depth}>
`;
      }
    };
    highlightTextExtension = {
      name: "highlightText",
      level: "inline",
      start(src) {
        return src.match(/\*[Hh][RrBbGgOoPp]\*/)?.index;
      },
      tokenizer(src) {
        const match = src.match(/^\*[Hh]([RrBbGgOoPp])\*([\s\S]+?)\*[Hh]([RrBbGgOoPp])\*/);
        if (!match) return void 0;
        if (match[1].toUpperCase() !== match[3].toUpperCase()) return void 0;
        const token = {
          type: "highlightText",
          raw: match[0],
          colorCode: match[1].toUpperCase(),
          text: match[2],
          tokens: []
        };
        this.lexer.inlineTokens(token.text, token.tokens);
        return token;
      },
      renderer(token) {
        const bg = HIGHLIGHT_MAP[token.colorCode];
        const inner = this.parser.parseInline(token.tokens);
        return `<mark style="background-color:${bg};padding:0 2px;border-radius:2px">${inner}</mark>`;
      }
    };
  }
});

// ts/mermaidRenderer.ts
function renderMermaidBlocks(container) {
  const mermaidBlocks = container.querySelectorAll("pre code.language-mermaid");
  if (mermaidBlocks.length === 0) return;
  mermaidBlocks.forEach((codeEl) => {
    const pre = codeEl.parentElement;
    if (!pre) return;
    const div = document.createElement("div");
    div.className = "mermaid";
    div.textContent = codeEl.textContent || "";
    pre.replaceWith(div);
  });
  if (typeof mermaid !== "undefined") {
    mermaid.run({ nodes: container.querySelectorAll(".mermaid") });
  }
}
var init_mermaidRenderer = __esm({
  "ts/mermaidRenderer.ts"() {
  }
});

// ts/htmlRenderer.ts
function isHtmlContent(content) {
  const trimmed = content.trim();
  return /^<!DOCTYPE\s+html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed) || /<head[\s>]/i.test(trimmed) && /<body[\s>]/i.test(trimmed);
}
function isMhtmlContent(content) {
  const trimmed = content.trim();
  return /^(From:|MIME-Version:|Content-Type:\s*multipart\/related)/im.test(trimmed);
}
function parseMhtml(content) {
  const boundaryMatch = content.match(/boundary="?([^"\r\n]+)"?/i);
  if (!boundaryMatch) {
    const htmlMatch = content.match(/<html[\s\S]*<\/html>/i);
    return htmlMatch ? htmlMatch[0] : content;
  }
  const boundary = boundaryMatch[1].trim();
  const parts = content.split(new RegExp(`--${escapeRegExp(boundary)}`));
  let htmlPart = "";
  const resources = /* @__PURE__ */ new Map();
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed || trimmed === "--") continue;
    const headerBodySplit = trimmed.indexOf("\r\n\r\n");
    const headerBodySplitLF = trimmed.indexOf("\n\n");
    const splitIndex = headerBodySplit !== -1 ? headerBodySplit : headerBodySplitLF;
    if (splitIndex === -1) continue;
    const headerSection = trimmed.substring(0, splitIndex);
    const bodyStartOffset = headerBodySplit !== -1 ? 4 : 2;
    const body = trimmed.substring(splitIndex + bodyStartOffset);
    const headers = parseHeaders(headerSection);
    const contentType = headers["content-type"] || "";
    const encoding = headers["content-transfer-encoding"] || "";
    const location = headers["content-location"] || "";
    if (contentType.includes("text/html")) {
      htmlPart = encoding.toLowerCase() === "base64" ? decodeBase64(body) : decodeQuotedPrintable(body, encoding);
    } else if (location && body.trim()) {
      const mimeType = contentType.split(";")[0].trim();
      if (encoding.toLowerCase() === "base64") {
        const cleanBase64 = body.replace(/\s/g, "");
        resources.set(location, `data:${mimeType};base64,${cleanBase64}`);
      }
    }
  }
  if (!htmlPart) {
    const htmlMatch = content.match(/<html[\s\S]*<\/html>/i);
    return htmlMatch ? htmlMatch[0] : content;
  }
  for (const [url, dataUri] of resources) {
    const escaped = escapeRegExp(url);
    htmlPart = htmlPart.replace(new RegExp(escaped, "g"), dataUri);
  }
  return htmlPart;
}
function renderHtmlPreview(container, html2) {
  container.innerHTML = "";
  const iframe = document.createElement("iframe");
  iframe.className = "html-preview-frame";
  iframe.setAttribute("sandbox", "allow-same-origin");
  iframe.srcdoc = html2;
  container.appendChild(iframe);
  iframe.onload = () => {
    try {
      const height = iframe.contentDocument?.documentElement?.scrollHeight;
      if (height) iframe.style.height = height + "px";
    } catch (e) {
    }
  };
}
function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function parseHeaders(headerSection) {
  const headers = {};
  const lines = headerSection.split(/\r?\n/);
  let currentKey = "";
  let currentValue = "";
  for (const line of lines) {
    if (/^\s/.test(line)) {
      currentValue += " " + line.trim();
    } else {
      if (currentKey) {
        headers[currentKey.toLowerCase()] = currentValue;
      }
      const colonIndex = line.indexOf(":");
      if (colonIndex !== -1) {
        currentKey = line.substring(0, colonIndex).trim();
        currentValue = line.substring(colonIndex + 1).trim();
      }
    }
  }
  if (currentKey) {
    headers[currentKey.toLowerCase()] = currentValue;
  }
  return headers;
}
function decodeBase64(data) {
  try {
    const cleaned = data.replace(/\s/g, "");
    return atob(cleaned);
  } catch {
    return data;
  }
}
function decodeQuotedPrintable(data, encoding) {
  if (encoding.toLowerCase() !== "quoted-printable") return data;
  return data.replace(/=\r?\n/g, "").replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}
var init_htmlRenderer = __esm({
  "ts/htmlRenderer.ts"() {
  }
});

// ts/editorShared.ts
function renderMarkdownPreview(element, rawContent) {
  if (isMhtmlContent(rawContent)) {
    renderHtmlPreview(element, parseMhtml(rawContent));
    return;
  }
  if (isHtmlContent(rawContent)) {
    renderHtmlPreview(element, rawContent);
    return;
  }
  let content = convertYouTubeLinks(rawContent);
  content = content.replace(/\n\n(\n+)/g, (match) => {
    const extra = match.length - 2;
    let result = "\n\n";
    for (let i = 0; i < extra; i++) result += "&nbsp;\n\n";
    return result;
  });
  element.innerHTML = marked ? marked.parse(content) : content;
  decryptRenderedImages(element);
  renderMermaidBlocks(element);
  if (typeof hljs !== "undefined") {
    element.querySelectorAll("pre code").forEach((block) => {
      hljs.highlightElement(block);
    });
  }
}
function initMarkedOptions() {
  if (marked) {
    marked.setOptions({
      breaks: true,
      gfm: true,
      sanitize: false,
      highlight: function(code, lang) {
        if (hljs && lang && hljs.getLanguage(lang)) {
          try {
            return hljs.highlight(code, { language: lang }).value;
          } catch (err) {
            console.error("Highlight.js error:", err);
          }
        }
        return code;
      }
    });
  }
}
var init_editorShared = __esm({
  "ts/editorShared.ts"() {
    init_utils();
    init_imageDecrypt();
    init_mermaidRenderer();
    init_htmlRenderer();
  }
});

// ts/mathRenderer.ts
function registerMathExtensions() {
  if (typeof marked !== "undefined" && marked.use) {
    marked.use({ extensions: [blockMathExtension, inlineMathExtension] });
  }
}
var blockMathExtension, inlineMathExtension;
var init_mathRenderer = __esm({
  "ts/mathRenderer.ts"() {
    blockMathExtension = {
      name: "blockMath",
      level: "block",
      start(src) {
        return src.match(/^\$\$/m)?.index;
      },
      tokenizer(src) {
        const match = src.match(/^\$\$([\s\S]+?)\$\$/);
        if (!match) return void 0;
        return {
          type: "blockMath",
          raw: match[0],
          tex: match[1].trim()
        };
      },
      renderer(token) {
        if (typeof katex !== "undefined") {
          try {
            return `<div class="math-block">${katex.renderToString(token.tex, { displayMode: true, throwOnError: false })}</div>
`;
          } catch (e) {
          }
        }
        return `<div class="math-block"><code>$$${token.tex}$$</code></div>
`;
      }
    };
    inlineMathExtension = {
      name: "inlineMath",
      level: "inline",
      start(src) {
        return src.match(/\$/)?.index;
      },
      tokenizer(src) {
        const match = src.match(/^\$([^\$\n]+?)\$/);
        if (!match) return void 0;
        return {
          type: "inlineMath",
          raw: match[0],
          tex: match[1].trim()
        };
      },
      renderer(token) {
        if (typeof katex !== "undefined") {
          try {
            return `<span class="math-inline">${katex.renderToString(token.tex, { displayMode: false, throwOnError: false })}</span>`;
          } catch (e) {
          }
        }
        return `<span class="math-inline"><code>$${token.tex}$</code></span>`;
      }
    };
  }
});

// ts/contextRecall.ts
function stripNoise(text2) {
  return text2.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/```[\s\S]*?```/g, "").replace(/`[^`]+`/g, "").replace(/https?:\/\/[^\s)]+/g, "").replace(/ftp:\/\/[^\s)]+/g, "").replace(/(?:\/[\w.-]+){2,}/g, "").replace(/[A-Z]:\\[\w\\.-]+/gi, "");
}
function tokenize(text2) {
  const cleaned = stripNoise(text2);
  return cleaned.replace(/<[^>]+>/g, "").replace(/[^\w가-힣]/g, " ").toLowerCase().split(/\s+/).filter((t) => t.length >= 2 && !STOP_TOKENS.has(t)).map((t) => t.replace(PARTICLES, "")).filter((t) => t.length >= 2);
}
function isNoiseSentence(s) {
  const trimmed = s.trim();
  if (/^[a-f0-9]{16,}$/i.test(trimmed)) return true;
  if (/^\d+$/.test(trimmed)) return true;
  return false;
}
function splitSentences(text2) {
  if (!text2) return [];
  const clean = stripNoise(text2).replace(/<[^>]+>/g, "");
  return clean.split(/[.\n!?。]+/).map((s) => s.trim()).filter((s) => s.length >= 4).filter((s) => !isNoiseSentence(s));
}
function initContextRecall(tasks) {
  recallState.tokenIndex.clear();
  recallState.tagIndex.clear();
  recallState.taskTokens.clear();
  recallState.taskSentences.clear();
  taskMap.clear();
  for (const task of tasks) {
    taskMap.set(task.id, task);
    indexTask(task);
  }
  initialized = true;
  console.log(`[ContextRecall] Initialized: ${tasks.length} tasks indexed`);
}
function updateTaskInIndex(task) {
  removeTaskFromIndex(task.id);
  taskMap.set(task.id, task);
  indexTask(task);
}
function removeTaskFromIndex(taskId) {
  const oldTokens = recallState.taskTokens.get(taskId);
  if (oldTokens) {
    for (const token of oldTokens) {
      const set = recallState.tokenIndex.get(token);
      if (set) {
        set.delete(taskId);
        if (set.size === 0) recallState.tokenIndex.delete(token);
      }
    }
  }
  recallState.taskTokens.delete(taskId);
  recallState.taskSentences.delete(taskId);
  taskMap.delete(taskId);
  const task = state.tasks.find((t) => t.id === taskId);
  if (task?.tags) {
    for (const tag of task.tags) {
      const set = recallState.tagIndex.get(tag);
      if (set) {
        set.delete(taskId);
        if (set.size === 0) recallState.tagIndex.delete(tag);
      }
    }
  }
}
function indexTask(task) {
  const text2 = `${task.name || ""} ${task.description || ""}`;
  const tokens = tokenize(text2);
  const uniqueTokens = [...new Set(tokens)].slice(0, MAX_TOKENS_PER_TASK);
  recallState.taskTokens.set(task.id, uniqueTokens);
  const sentences = splitSentences(task.description || "");
  if (task.name) sentences.unshift(task.name);
  recallState.taskSentences.set(task.id, sentences.slice(0, 20));
  for (const token of uniqueTokens) {
    let set = recallState.tokenIndex.get(token);
    if (!set) {
      set = /* @__PURE__ */ new Set();
      recallState.tokenIndex.set(token, set);
    }
    set.add(task.id);
  }
  if (task.tags && task.tags.length > 0) {
    for (const tag of task.tags) {
      let set = recallState.tagIndex.get(tag);
      if (!set) {
        set = /* @__PURE__ */ new Set();
        recallState.tagIndex.set(tag, set);
      }
      set.add(task.id);
    }
  }
}
function buildCooccurrenceMatrix() {
  recallState.cooccurrence.clear();
  cooccurrenceIndex.clear();
  const entries2 = [...recallState.taskTokens.values()];
  let idx = 0;
  function processChunk() {
    const end = Math.min(idx + COOCCURRENCE_BUILD_CHUNK_SIZE, entries2.length);
    for (; idx < end; idx++) {
      const tokens = entries2[idx];
      learnCooccurrenceFromTokens(tokens);
    }
    if (idx < entries2.length) {
      setTimeout(processChunk, 0);
    } else {
      pruneCooccurrence();
      console.log(`[ContextRecall] Co-occurrence built: ${recallState.cooccurrence.size} pairs`);
    }
  }
  if (entries2.length > 0) {
    setTimeout(processChunk, 0);
  }
}
function learnCooccurrenceFromTokens(tokens) {
  const unique = tokens.slice(0, MAX_TOKENS_PER_TASK);
  for (let i = 0; i < unique.length; i++) {
    for (let j = i + 1; j < unique.length; j++) {
      addCooccurrencePair(unique[i], unique[j]);
    }
  }
}
function addCooccurrencePair(a, b) {
  const pair = a < b ? `${a}|${b}` : `${b}|${a}`;
  const count = (recallState.cooccurrence.get(pair) || 0) + 1;
  recallState.cooccurrence.set(pair, count);
  if (!cooccurrenceIndex.has(a)) cooccurrenceIndex.set(a, /* @__PURE__ */ new Map());
  cooccurrenceIndex.get(a).set(b, count);
  if (!cooccurrenceIndex.has(b)) cooccurrenceIndex.set(b, /* @__PURE__ */ new Map());
  cooccurrenceIndex.get(b).set(a, count);
}
function pruneCooccurrence() {
  if (recallState.cooccurrence.size <= MAX_COOCCURRENCE_PAIRS) return;
  const entries2 = [...recallState.cooccurrence.entries()].sort((a, b) => a[1] - b[1]);
  const removeCount = entries2.length - MAX_COOCCURRENCE_PAIRS;
  for (let i = 0; i < removeCount; i++) {
    recallState.cooccurrence.delete(entries2[i][0]);
  }
  rebuildCooccurrenceIndex();
}
function rebuildCooccurrenceIndex() {
  cooccurrenceIndex.clear();
  for (const [pair, count] of recallState.cooccurrence) {
    const [a, b] = pair.split("|");
    if (!cooccurrenceIndex.has(a)) cooccurrenceIndex.set(a, /* @__PURE__ */ new Map());
    cooccurrenceIndex.get(a).set(b, count);
    if (!cooccurrenceIndex.has(b)) cooccurrenceIndex.set(b, /* @__PURE__ */ new Map());
    cooccurrenceIndex.get(b).set(a, count);
  }
}
function getCooccurringTokens(token, topN = 5) {
  const map = cooccurrenceIndex.get(token);
  if (!map || map.size === 0) return [];
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, topN).map(([t]) => t);
}
function searchContextRecall(query, currentTaskId2) {
  if (!initialized || !query || query.trim().length < 2) return [];
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];
  const currentTask = taskMap.get(currentTaskId2);
  const currentTags = currentTask?.tags || [];
  const scoreMap = /* @__PURE__ */ new Map();
  function addScore(taskId, score, matchType, tokens) {
    if (taskId === currentTaskId2) return;
    const existing = scoreMap.get(taskId);
    if (existing) {
      existing.score += score;
      for (const t of tokens) existing.matchedTokens.add(t);
    } else {
      scoreMap.set(taskId, { score, matchType, matchedTokens: new Set(tokens) });
    }
  }
  for (const token of queryTokens) {
    const taskIds = recallState.tokenIndex.get(token);
    if (taskIds) {
      const keywordScore = 1 / queryTokens.length;
      for (const taskId of taskIds) {
        addScore(taskId, keywordScore, "keyword", [token]);
      }
    }
  }
  if (currentTags.length > 0) {
    const taggedTaskIds = /* @__PURE__ */ new Set();
    for (const tag of currentTags) {
      const taskIds = recallState.tagIndex.get(tag);
      if (taskIds) {
        for (const taskId of taskIds) {
          if (taskId !== currentTaskId2) taggedTaskIds.add(taskId);
        }
      }
    }
    for (const taskId of taggedTaskIds) {
      const targetTask = taskMap.get(taskId);
      const targetTags = targetTask?.tags || [];
      if (targetTags.length === 0) continue;
      let sharedCount = 0;
      for (const t of currentTags) {
        if (targetTags.includes(t)) sharedCount++;
      }
      const maxTags = Math.max(currentTags.length, targetTags.length);
      const tagScore = sharedCount / maxTags * 0.7;
      addScore(taskId, tagScore, "tag-bridge", []);
    }
  }
  if (cooccurrenceIndex.size > 0) {
    const expandedTokens = /* @__PURE__ */ new Set();
    for (const token of queryTokens) {
      const coTokens = getCooccurringTokens(token, 3);
      for (const ct of coTokens) expandedTokens.add(ct);
    }
    for (const token of queryTokens) expandedTokens.delete(token);
    if (expandedTokens.size > 0) {
      const coScore = 0.5 / expandedTokens.size;
      for (const token of expandedTokens) {
        const taskIds = recallState.tokenIndex.get(token);
        if (taskIds) {
          for (const taskId of taskIds) {
            addScore(taskId, coScore, "cooccurrence", [token]);
          }
        }
      }
    }
  }
  if (recallState.synonyms.size > 0) {
    for (const token of queryTokens) {
      const syns = recallState.synonyms.get(token);
      if (syns) {
        for (const syn of syns) {
          const taskIds = recallState.tokenIndex.get(syn);
          if (taskIds) {
            const synScore = 0.8 / queryTokens.length;
            for (const taskId of taskIds) {
              addScore(taskId, synScore, "synonym", [syn]);
            }
          }
        }
      }
    }
  }
  const results = [];
  for (const [taskId, data] of scoreMap) {
    if (data.score < CONTEXT_RECALL_MIN_SCORE) continue;
    const task = taskMap.get(taskId);
    if (!task) continue;
    const snippet = findBestSnippet(taskId, [...data.matchedTokens]);
    results.push({
      taskId,
      taskName: task.name || "(\uBB34\uC81C)",
      snippet,
      score: Math.min(data.score, 1),
      matchType: data.matchType,
      matchedTokens: [...data.matchedTokens]
    });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, CONTEXT_RECALL_MAX_RESULTS);
}
function findBestSnippet(taskId, matchedTokens) {
  const sentences = recallState.taskSentences.get(taskId) || [];
  if (sentences.length === 0) return "";
  if (matchedTokens.length === 0) return sentences[0]?.slice(0, 100) || "";
  let bestSentence = sentences[0] || "";
  let bestScore = 0;
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    let score = 0;
    for (const mt of matchedTokens) {
      if (lower.includes(mt)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestSentence = sentence;
    }
  }
  return bestSentence.length > 100 ? bestSentence.slice(0, 97) + "..." : bestSentence;
}
function ensureRecallCard() {
  if (recallCardEl) return recallCardEl;
  recallCardEl = document.createElement("div");
  recallCardEl.className = "context-recall-card";
  recallCardEl.style.display = "none";
  document.body.appendChild(recallCardEl);
  return recallCardEl;
}
function showRecallCard(results, anchor) {
  const card = ensureRecallCard();
  if (results.length === 0) {
    card.style.display = "none";
    return;
  }
  card.innerHTML = `
        <div class="context-recall-header">
            <span class="context-recall-title">\uB9E5\uB77D \uD68C\uC0C1</span>
            <button class="context-recall-close" title="\uB2EB\uAE30">&times;</button>
        </div>
        <div class="context-recall-list">
            ${results.map((r) => `
                <div class="context-recall-item" data-task-id="${escapeHtml3(r.taskId)}">
                    <div class="context-recall-item-header">
                        <span class="context-recall-task-name">${escapeHtml3(r.taskName)}</span>
                        <span class="context-recall-match-type ${r.matchType}">${matchTypeLabel(r.matchType)}</span>
                    </div>
                    <div class="context-recall-snippet">${highlightTokens(escapeHtml3(r.snippet), r.matchedTokens)}</div>
                </div>
            `).join("")}
        </div>
    `;
  const closeBtn = card.querySelector(".context-recall-close");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      card.style.display = "none";
    });
  }
  card.querySelectorAll(".context-recall-task-name").forEach((nameEl) => {
    nameEl.style.cursor = "pointer";
    nameEl.addEventListener("click", (e) => {
      e.stopPropagation();
      const taskId = nameEl.closest(".context-recall-item")?.dataset.taskId;
      if (taskId) {
        card.style.display = "none";
        document.dispatchEvent(new CustomEvent("context-recall-navigate", { detail: { taskId } }));
      }
    });
  });
  card.querySelectorAll(".context-recall-item").forEach((item) => {
    item.addEventListener("click", () => {
      const snippet = item.querySelector(".context-recall-snippet")?.textContent || "";
      if (snippet.trim()) {
        card.style.display = "none";
        document.dispatchEvent(new CustomEvent("context-recall-insert", { detail: { text: snippet.trim() } }));
      }
    });
  });
  currentRecallAnchor = anchor;
  positionCard(card, anchor);
  card.style.display = "block";
  if (!vvListenerRegistered && window.visualViewport) {
    window.visualViewport.addEventListener("resize", () => {
      if (recallCardEl && recallCardEl.style.display !== "none" && currentRecallAnchor) {
        positionCard(recallCardEl, currentRecallAnchor);
      }
    });
    vvListenerRegistered = true;
  }
}
function hideRecallCard() {
  if (recallCardEl) {
    recallCardEl.style.display = "none";
  }
  currentRecallAnchor = null;
}
function positionCard(card, anchor) {
  const isMobileView = window.innerWidth < 768;
  if (isMobileView) {
    if (card.parentElement !== document.body) {
      document.body.appendChild(card);
    }
    card.style.position = "fixed";
    card.style.left = "8px";
    card.style.right = "8px";
    const vv = window.visualViewport;
    const keyboardOffset = vv ? window.innerHeight - vv.height : 0;
    card.style.bottom = keyboardOffset + 8 + "px";
    card.style.top = "auto";
    card.style.maxWidth = "none";
  } else {
    const wrapper = anchor.closest(".textarea-wrapper");
    if (!wrapper) return;
    if (card.parentElement !== wrapper) {
      wrapper.appendChild(card);
    }
    wrapper.style.position = "relative";
    card.style.position = "absolute";
    card.style.right = "12px";
    card.style.top = "12px";
    card.style.left = "auto";
    card.style.bottom = "auto";
    card.style.maxWidth = "280px";
  }
}
function matchTypeLabel(type) {
  switch (type) {
    case "keyword":
      return "\uD0A4\uC6CC\uB4DC";
    case "tag-bridge":
      return "\uD0DC\uADF8";
    case "cooccurrence":
      return "\uC5F0\uAD00";
    case "synonym":
      return "\uC720\uC758\uC5B4";
  }
}
function highlightTokens(html2, tokens) {
  let result = html2;
  for (const token of tokens) {
    if (token.length < 2) continue;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(new RegExp(`(${escaped})`, "gi"), "<mark>$1</mark>");
  }
  return result;
}
function escapeHtml3(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
async function loadContextRecallData(apiUrl) {
  try {
    const response = await fetch(`${apiUrl}/context-recall`);
    if (!response.ok) return;
    const data = await response.json();
    if (data.encrypted && isInitialized()) {
      isE2EProject = true;
      const { decryptContextRecallData: decryptContextRecallData2 } = await Promise.resolve().then(() => (init_crypto(), crypto_exports));
      const decrypted = await decryptContextRecallData2(data.encrypted);
      applyLoadedData(decrypted);
    } else if (data && !data.encrypted) {
      applyLoadedData(data);
    }
  } catch (error) {
    console.error("[ContextRecall] Failed to load data:", error);
  }
}
function applyLoadedData(data) {
  if (data.cooccurrence && typeof data.cooccurrence === "object") {
    recallState.cooccurrence.clear();
    for (const [key, val] of Object.entries(data.cooccurrence)) {
      recallState.cooccurrence.set(key, val);
    }
    rebuildCooccurrenceIndex();
  }
  if (data.synonyms && typeof data.synonyms === "object") {
    recallState.synonyms.clear();
    for (const [word, syns] of Object.entries(data.synonyms)) {
      recallState.synonyms.set(word, new Set(syns));
    }
  }
  console.log(`[ContextRecall] Data loaded: ${recallState.cooccurrence.size} co-occurrences, ${recallState.synonyms.size} synonym groups`);
}
function scheduleRecallSave() {
  if (recallSaveTimer) clearTimeout(recallSaveTimer);
  recallSaveTimer = setTimeout(() => saveContextRecallData(), CONTEXT_RECALL_SAVE_DEBOUNCE_MS);
}
async function saveContextRecallData() {
  const projectId = postgresApi?.getCurrentProject();
  if (!projectId) return;
  const apiUrl = `/api/files/${projectId}`;
  const payload = serializeRecallData();
  try {
    if (isE2EProject && isInitialized()) {
      const { encryptContextRecallData: encryptContextRecallData2 } = await Promise.resolve().then(() => (init_crypto(), crypto_exports));
      const encrypted = await encryptContextRecallData2(payload);
      await fetch(`${apiUrl}/context-recall`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ encrypted })
      });
    } else {
      await fetch(`${apiUrl}/context-recall`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    }
  } catch (error) {
    console.error("[ContextRecall] Failed to save data:", error);
  }
}
function serializeRecallData() {
  const cooccurrence = {};
  for (const [key, val] of recallState.cooccurrence) {
    cooccurrence[key] = val;
  }
  const synonyms = {};
  for (const [word, syns] of recallState.synonyms) {
    synonyms[word] = [...syns];
  }
  return { cooccurrence, synonyms };
}
function extractCursorContext(text2, cursorPos) {
  const lineStart = text2.lastIndexOf("\n", cursorPos - 1) + 1;
  const lineEnd = text2.indexOf("\n", cursorPos);
  const currentLine = text2.slice(lineStart, lineEnd === -1 ? void 0 : lineEnd);
  return currentLine.trim();
}
function onEditorInput(text2, currentTaskId2, anchor, cursorPos) {
  if (!initialized) return;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    const pos = cursorPos ?? text2.length;
    const queryText = extractCursorContext(text2, pos);
    if (queryText.trim().length < 2) {
      hideRecallCard();
      return;
    }
    const results = searchContextRecall(queryText, currentTaskId2);
    showRecallCard(results, anchor);
  }, CONTEXT_RECALL_DEBOUNCE_MS);
}
function isRecallInitialized() {
  return initialized;
}
var MAX_TOKENS_PER_TASK, MAX_COOCCURRENCE_PAIRS, COOCCURRENCE_BUILD_CHUNK_SIZE, recallState, cooccurrenceIndex, taskMap, initialized, recallSaveTimer, recallCardEl, currentRecallAnchor, vvListenerRegistered, isE2EProject, PARTICLES, STOP_TOKENS, searchTimer;
var init_contextRecall = __esm({
  "ts/contextRecall.ts"() {
    init_config();
    init_constants();
    init_crypto();
    init_postgresApi();
    MAX_TOKENS_PER_TASK = 50;
    MAX_COOCCURRENCE_PAIRS = 5e4;
    COOCCURRENCE_BUILD_CHUNK_SIZE = 20;
    recallState = {
      tokenIndex: /* @__PURE__ */ new Map(),
      cooccurrence: /* @__PURE__ */ new Map(),
      synonyms: /* @__PURE__ */ new Map(),
      tagIndex: /* @__PURE__ */ new Map(),
      taskTokens: /* @__PURE__ */ new Map(),
      taskSentences: /* @__PURE__ */ new Map()
    };
    cooccurrenceIndex = /* @__PURE__ */ new Map();
    taskMap = /* @__PURE__ */ new Map();
    initialized = false;
    recallSaveTimer = null;
    recallCardEl = null;
    currentRecallAnchor = null;
    vvListenerRegistered = false;
    isE2EProject = false;
    PARTICLES = /(?:은|는|이|가|을|를|에|의|로|와|과|도|만|부터|까지|에서|으로|처럼|보다|라고|라는|이라|란)$/;
    STOP_TOKENS = /* @__PURE__ */ new Set([
      // 파일 확장자
      "png",
      "jpg",
      "jpeg",
      "gif",
      "svg",
      "webp",
      "bmp",
      "ico",
      "pdf",
      "doc",
      "docx",
      "xls",
      "xlsx",
      "ppt",
      "pptx",
      "mp4",
      "mp3",
      "wav",
      "avi",
      "mov",
      "webm",
      "zip",
      "tar",
      "gz",
      "rar",
      "html",
      "css",
      "json",
      "xml",
      "csv",
      "txt",
      // URL 찌꺼기
      "https",
      "http",
      "www",
      "com",
      "org",
      "net",
      "io",
      // 이미지 업로드 경로 토큰
      "uploads",
      "images",
      "assets",
      "static",
      "public",
      "media",
      "blob",
      "amazonaws",
      "cloudfront",
      // 공통 무의미 토큰
      "the",
      "and",
      "for",
      "that",
      "this",
      "with",
      "from"
    ]);
    searchTimer = null;
  }
});

// ts/modal.ts
function updateTaskDuration(startId, endId, durationId) {
  const startVal = document.getElementById(startId)?.value;
  const endVal = document.getElementById(endId)?.value;
  const el = document.getElementById(durationId);
  if (!el) return;
  if (!startVal || !endVal) {
    el.textContent = "";
    return;
  }
  const days = Math.round((new Date(endVal).getTime() - new Date(startVal).getTime()) / 864e5) + 1;
  el.textContent = days > 0 ? `${days}\uC77C` : "";
}
function toggleDateRange(expand, prefix = "edit") {
  isDateRangeExpanded = expand;
  const endInput = document.getElementById(`${prefix}TaskEnd`);
  const toggleBtn = document.getElementById(`${prefix}DateRangeToggle`);
  if (!endInput || !toggleBtn) return;
  if (expand) {
    endInput.classList.remove("task-date-end-collapsed");
    endInput.classList.add("task-date-end-expanded");
    toggleBtn.classList.add("expanded");
  } else {
    endInput.classList.add("task-date-end-collapsed");
    endInput.classList.remove("task-date-end-expanded");
    toggleBtn.classList.remove("expanded");
    const startInput = document.getElementById(`${prefix}TaskStart`);
    if (startInput?.value) endInput.value = startInput.value;
  }
}
function formatDateISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function openEditTaskModal(taskId, readOnly = false) {
  if (isMobile()) {
    loadTaskInEditor(taskId);
    return;
  }
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) {
    console.error("\uD3B8\uC9D1\uD560 \uC791\uC5C5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. ID:", taskId);
    return;
  }
  if (!canEditTask(task) && !readOnly) {
    readOnly = true;
  }
  const modal = document.getElementById("taskEditModal");
  if (!modal) {
    console.error("#taskEditModal \uC694\uC18C\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4!");
    return;
  }
  const modalTitle = document.getElementById("modalTitle");
  const taskIdInput = document.getElementById("editTaskId");
  const taskNameInput = document.getElementById("editTaskName");
  const taskStartDateInput = document.getElementById("editTaskStart");
  const taskEndDateInput = document.getElementById("editTaskEnd");
  const taskDescriptionTextarea = document.getElementById("editTaskDescription");
  const taskColorInput = document.getElementById("editTaskColor");
  const colorPreviewElement = document.getElementById("colorPreview");
  const taskDatesGroupElement = document.getElementById("editTaskDatesGroup");
  const pinToTodayCheckbox = document.getElementById("editPinToToday");
  const pinToTopCheckbox = document.getElementById("editPinToTop");
  const isGroupCheckbox = document.getElementById("editIsGroup");
  const sidebar = modal.querySelector(".modal-edit-sidebar");
  if (readOnly) {
    modalTitle.textContent = task.isGroup ? "\uADF8\uB8F9 \uBCF4\uAE30" : "\uC791\uC5C5 \uBCF4\uAE30";
    taskNameInput.disabled = true;
    taskDescriptionTextarea.disabled = true;
    if (sidebar) sidebar.style.display = "none";
    modal.setAttribute("data-readonly", "true");
  } else {
    modalTitle.textContent = task.isGroup ? "\uADF8\uB8F9 \uD3B8\uC9D1" : "\uC791\uC5C5 \uD3B8\uC9D1";
    taskNameInput.disabled = false;
    taskStartDateInput.disabled = false;
    taskEndDateInput.disabled = false;
    taskDescriptionTextarea.disabled = false;
    taskColorInput.disabled = false;
    pinToTodayCheckbox.disabled = false;
    pinToTopCheckbox.disabled = false;
    if (sidebar) sidebar.style.display = "";
    modal.removeAttribute("data-readonly");
  }
  taskIdInput.value = task.id;
  taskNameInput.value = task.name;
  if (task.isGroup) {
    taskDatesGroupElement.style.display = "none";
  } else {
    taskDatesGroupElement.style.display = "block";
    taskStartDateInput.value = task.start || "";
    taskEndDateInput.value = task.end || "";
    const sameDay = !task.start || !task.end || task.start === task.end;
    toggleDateRange(!sameDay, "edit");
    updateTaskDuration("editTaskStart", "editTaskEnd", "editTaskDuration");
  }
  taskDescriptionTextarea.value = task.description || "";
  const defaultColors = getDefaultValues();
  taskColorInput.value = task.color || (task.isGroup ? defaultColors.groupColor : defaultColors.taskColor);
  colorPreviewElement.style.backgroundColor = taskColorInput.value;
  const hexLabelInit = document.getElementById("colorHexLabel");
  if (hexLabelInit) hexLabelInit.textContent = taskColorInput.value.toUpperCase();
  if (pinToTodayCheckbox) {
    pinToTodayCheckbox.checked = task.pinToToday || false;
  }
  if (pinToTopCheckbox) {
    pinToTopCheckbox.checked = task.pinToTop || false;
  }
  if (isGroupCheckbox) {
    isGroupCheckbox.checked = task.isGroup || false;
    isGroupCheckbox.disabled = readOnly;
  }
  const syncColorUI = (color) => {
    colorPreviewElement.style.backgroundColor = color;
    const hexLabel = document.getElementById("colorHexLabel");
    if (hexLabel) hexLabel.textContent = color.toUpperCase();
  };
  syncColorUI(taskColorInput.value);
  taskColorInput.oninput = function() {
    const val = this.value;
    syncColorUI(val);
    if (!readOnly) scheduleDesktopAutoSave();
  };
  const colorCurrent = document.getElementById("colorCurrent");
  if (colorCurrent) {
    colorCurrent.onclick = () => {
      if (!readOnly) taskColorInput.click();
    };
  }
  const detailLink = document.getElementById("modalDetailPageLink");
  if (detailLink) {
    const projectMatch = window.location.pathname.match(/\/project\/([^/]+)/);
    if (projectMatch) {
      detailLink.href = getTaskDetailUrl(projectMatch[1], task.id, task.name);
      detailLink.textContent = "\uC0C1\uC138 \uD398\uC774\uC9C0 \uC5F4\uAE30 \u2197";
      detailLink.style.display = "";
    } else {
      detailLink.style.display = "none";
    }
  }
  modal.style.display = "flex";
  taskStartDateInput.addEventListener("change", () => {
    if (!isDateRangeExpanded) {
      taskEndDateInput.value = taskStartDateInput.value;
    }
    updateTaskDuration("editTaskStart", "editTaskEnd", "editTaskDuration");
    if (!readOnly) scheduleDesktopAutoSave();
  });
  taskEndDateInput.addEventListener("change", () => {
    updateTaskDuration("editTaskStart", "editTaskEnd", "editTaskDuration");
    if (!readOnly) scheduleDesktopAutoSave();
  });
  const dateRangeToggle = document.getElementById("editDateRangeToggle");
  if (dateRangeToggle) {
    dateRangeToggle.onclick = () => {
      if (readOnly) return;
      toggleDateRange(!isDateRangeExpanded, "edit");
      updateTaskDuration("editTaskStart", "editTaskEnd", "editTaskDuration");
    };
  }
  document.querySelectorAll("#editTaskDatesGroup .task-date-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (readOnly) return;
      const preset = btn.dataset.preset;
      if (preset === "today") {
        const today = formatDateISO(/* @__PURE__ */ new Date());
        taskStartDateInput.value = today;
        taskEndDateInput.value = today;
        toggleDateRange(false, "edit");
      } else {
        const days = parseInt(btn.dataset.days || "7");
        const startDate = taskStartDateInput.value ? new Date(taskStartDateInput.value) : /* @__PURE__ */ new Date();
        if (!taskStartDateInput.value) taskStartDateInput.value = formatDateISO(startDate);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + days - 1);
        taskEndDateInput.value = formatDateISO(endDate);
        toggleDateRange(true, "edit");
      }
      updateTaskDuration("editTaskStart", "editTaskEnd", "editTaskDuration");
    });
  });
  colorManager.renderColorPalette();
  const tagsChips = document.getElementById("tagsChips");
  const tagsInput = document.getElementById("editTagsInput");
  const tagsAutocomplete = document.getElementById("tagsAutocomplete");
  const editTagsGroup = document.getElementById("editTagsGroup");
  if (tagsChips && tagsInput && tagsAutocomplete) {
    let modalTags = [...task.tags || []];
    modal.dataset.modalTagsJson = JSON.stringify(modalTags);
    if (readOnly) {
      renderTagChips(tagsChips, modalTags, null);
      tagsInput.style.display = "none";
    } else {
      tagsInput.style.display = "";
      initTagInput(
        tagsInput,
        tagsChips,
        tagsAutocomplete,
        () => modalTags,
        (newTags) => {
          modalTags = newTags;
          modal.dataset.modalTagsJson = JSON.stringify(newTags);
          scheduleDesktopAutoSave();
        }
      );
    }
    if (readOnly && modalTags.length === 0 && editTagsGroup) {
      editTagsGroup.style.display = "none";
    } else if (editTagsGroup) {
      editTagsGroup.style.display = "";
    }
  }
  const assigneeGroup = document.getElementById("editAssigneeGroup");
  const assigneeSelect = document.getElementById("editAssignee");
  if (assigneeGroup && assigneeSelect && state.projectMembers.length > 0) {
    assigneeGroup.style.display = "";
    assigneeSelect.innerHTML = '<option value="">\uC5C6\uC74C</option>' + state.projectMembers.map(
      (m) => `<option value="${m.id}" ${task.assigneeMemberId === m.id ? "selected" : ""}>${m.name}</option>`
    ).join("");
    if (!readOnly) {
      assigneeSelect.addEventListener("change", () => scheduleDesktopAutoSave());
    } else {
      assigneeSelect.disabled = true;
    }
  }
  if (!readOnly) {
    taskNameInput.addEventListener("input", () => scheduleDesktopAutoSave());
    if (descRecallHandler) {
      taskDescriptionTextarea.removeEventListener("input", descRecallHandler);
    }
    descRecallHandler = () => {
      scheduleDesktopAutoSave();
      if (suppressRecallOnInsert) return;
      if (isRecallInitialized()) {
        const text2 = taskDescriptionTextarea.value;
        const cursorPos = taskDescriptionTextarea.selectionStart;
        const currentTaskId2 = document.getElementById("editTaskId")?.value;
        if (currentTaskId2 && text2) {
          onEditorInput(text2, currentTaskId2, taskDescriptionTextarea, cursorPos);
        }
      }
    };
    taskDescriptionTextarea.addEventListener("input", descRecallHandler);
    pinToTodayCheckbox?.addEventListener("change", () => scheduleDesktopAutoSave());
    pinToTopCheckbox?.addEventListener("change", () => scheduleDesktopAutoSave());
    isGroupCheckbox?.addEventListener("change", () => {
      if (isGroupCheckbox.checked) {
        taskDatesGroupElement.style.display = "none";
      } else {
        taskDatesGroupElement.style.display = "block";
      }
      scheduleDesktopAutoSave();
    });
  }
  if (shouldUseMonaco()) {
    const monacoContainer = document.getElementById("editTaskDescriptionMonaco");
    if (monacoContainer) {
      if (currentDesktopAdapter) {
        currentDesktopAdapter.dispose();
        currentDesktopAdapter = null;
      }
      const wrapper = taskDescriptionTextarea.closest(".textarea-wrapper");
      currentDesktopAdapter = new MonacoEditorAdapter(monacoContainer, taskDescriptionTextarea);
      loadMonaco().then(async (monacoLib2) => {
        if (!currentDesktopAdapter) return;
        await currentDesktopAdapter.init(monacoLib2, task.description || "");
        currentDesktopAdapter.setReadOnly(readOnly);
        if (wrapper) wrapper.classList.add("monaco-active");
        if (isMarkdownMode) {
          monacoContainer.style.display = "none";
        } else {
          monacoContainer.style.display = "block";
        }
      }).catch((err) => {
        console.warn("Monaco \uB85C\uB4DC \uC2E4\uD328, textarea fallback:", err);
        currentDesktopAdapter = null;
      });
    }
  }
  const markdownToggleBtn = document.getElementById("markdownToggleBtn");
  const fullscreenToggleBtn = document.getElementById("fullscreenToggleBtn");
  const imageUploadBtn = document.getElementById("imageUploadBtn");
  const taskDescriptionPreview = document.getElementById("editTaskDescriptionPreview");
  const splitToggleBtn = document.getElementById("splitToggleBtn");
  if (readOnly) {
    if (imageUploadBtn) imageUploadBtn.style.display = "none";
    if (fullscreenToggleBtn) fullscreenToggleBtn.style.display = "none";
    if (splitToggleBtn) splitToggleBtn.style.display = "none";
    if (markdownToggleBtn) markdownToggleBtn.style.display = "none";
  } else {
    if (imageUploadBtn) imageUploadBtn.style.display = "";
    if (fullscreenToggleBtn) fullscreenToggleBtn.style.display = "";
    if (splitToggleBtn) splitToggleBtn.style.display = "";
    if (markdownToggleBtn) markdownToggleBtn.style.display = "";
  }
  if (markdownToggleBtn && taskDescriptionPreview && taskDescriptionTextarea) {
    initMarkdownToggle(taskDescriptionTextarea, taskDescriptionPreview, markdownToggleBtn);
    markdownToggleBtn.title = "\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)";
    if (currentMarkdownToggle) {
      currentMarkdownToggle();
    }
  }
  if (splitToggleBtn && taskDescriptionTextarea && taskDescriptionPreview && !readOnly) {
    splitToggleBtn.onclick = () => {
      const wrapper = taskDescriptionTextarea.closest(".textarea-wrapper");
      if (wrapper) {
        toggleSplitMode(taskDescriptionTextarea, taskDescriptionPreview, wrapper);
      }
    };
  }
  const splitScrollSyncBtn = document.getElementById("splitScrollSyncBtn");
  if (splitScrollSyncBtn) {
    splitScrollSyncBtn.onclick = () => toggleScrollSync();
  }
  if (fullscreenToggleBtn && taskDescriptionTextarea && !readOnly) {
    initFullscreenToggle(taskDescriptionTextarea, fullscreenToggleBtn);
  }
  if (!isImageUploadInitialized && !readOnly) {
    const imageFileInput = document.getElementById("imageFileInput");
    const textareaWrapper = document.querySelector(".textarea-wrapper");
    if (imageUploadBtn && imageFileInput && textareaWrapper && taskDescriptionTextarea) {
      initImageUpload(() => currentDesktopAdapter || taskDescriptionTextarea, imageUploadBtn, imageFileInput, textareaWrapper);
      isImageUploadInitialized = true;
    }
  }
  const tagWrapBtn = document.getElementById("tagWrapBtn");
  if (tagWrapBtn) {
    tagWrapBtn.addEventListener("mousedown", (e) => {
      e.preventDefault();
    });
    tagWrapBtn.onclick = () => {
      if (isMarkdownMode) return;
      if (currentDesktopAdapter) {
        toggleTagSyntax(currentDesktopAdapter);
      } else {
        toggleTagSyntax(taskDescriptionTextarea);
      }
    };
    if (readOnly) {
      tagWrapBtn.style.display = "none";
    } else {
      tagWrapBtn.style.display = "";
    }
  }
  const markdownHelpBtn = document.getElementById("markdownHelpBtn");
  if (markdownHelpBtn) {
    markdownHelpBtn.onclick = () => toggleMarkdownHelp(markdownHelpBtn);
  }
  if (taskDescriptionPreview) {
    taskDescriptionPreview.addEventListener("click", (e) => {
      const chip = e.target.closest(".inline-tag-chip");
      if (chip) {
        const tag = chip.dataset.tag;
        if (tag) {
          Promise.resolve().then(() => (init_tagSidebar(), tagSidebar_exports)).then((m) => m.selectTag(tag));
        }
      }
    });
  }
  updateBackBtn();
}
async function closeEditTaskModal() {
  const modal = document.getElementById("taskEditModal");
  if (desktopAutoSaveTimer) {
    clearTimeout(desktopAutoSaveTimer);
    desktopAutoSaveTimer = null;
  }
  const isReadOnly = modal?.getAttribute("data-readonly") === "true";
  if (!isReadOnly) {
    await saveTaskChanges();
  }
  renderGantt();
  if (state.isTagSidebarOpen) {
    renderTagSidebar();
  }
  if (modal) modal.style.display = "none";
  hideRecallCard();
  if (descRecallHandler) {
    const textarea2 = document.getElementById("editTaskDescription");
    if (textarea2) textarea2.removeEventListener("input", descRecallHandler);
    descRecallHandler = null;
  }
  isMarkdownMode = false;
  currentMarkdownToggle = null;
  isSplitMode = false;
  const wrapper = document.querySelector("#taskEditModal .textarea-wrapper");
  if (wrapper) {
    wrapper.classList.remove("split-mode");
    wrapper.classList.remove("monaco-active");
  }
  isScrollSynced = false;
  const syncBtn = document.getElementById("splitScrollSyncBtn");
  if (syncBtn) {
    syncBtn.style.display = "none";
    syncBtn.classList.remove("active");
  }
  if (currentDesktopAdapter) {
    currentDesktopAdapter.dispose();
    currentDesktopAdapter = null;
  }
  const monacoContainer = document.getElementById("editTaskDescriptionMonaco");
  if (monacoContainer) monacoContainer.style.display = "none";
  const textarea = document.getElementById("editTaskDescription");
  const preview = document.getElementById("editTaskDescriptionPreview");
  if (textarea && preview) {
    textarea.style.display = "block";
    preview.style.display = "none";
  }
  const extraSettings = document.getElementById("taskEditExtraSettings");
  const extraSettingsBackdrop = document.getElementById("taskEditExtraSettingsBackdrop");
  if (extraSettings) extraSettings.classList.remove("show");
  if (extraSettingsBackdrop) extraSettingsBackdrop.classList.remove("show");
  if (!isRecallNavigating) {
    recallNavStack.length = 0;
    updateBackBtn();
  }
}
async function saveTaskChanges() {
  const taskId = document.getElementById("editTaskId").value;
  const taskName = document.getElementById("editTaskName").value;
  const taskStartDate = document.getElementById("editTaskStart").value;
  let taskEndDate = document.getElementById("editTaskEnd").value;
  if (!taskEndDate && taskStartDate) taskEndDate = taskStartDate;
  const taskDescription = currentDesktopAdapter ? currentDesktopAdapter.value : document.getElementById("editTaskDescription").value;
  const taskColor = document.getElementById("editTaskColor").value;
  const pinToTodayCheckbox = document.getElementById("editPinToToday");
  const pinToToday = pinToTodayCheckbox ? pinToTodayCheckbox.checked : false;
  const pinToTopCheckbox = document.getElementById("editPinToTop");
  const pinToTop = pinToTopCheckbox ? pinToTopCheckbox.checked : false;
  const isGroupCheckbox = document.getElementById("editIsGroup");
  const isGroup = isGroupCheckbox ? isGroupCheckbox.checked : false;
  const assigneeSelect = document.getElementById("editAssignee");
  const assigneeMemberId = assigneeSelect?.value ? parseInt(assigneeSelect.value, 10) : state.tasks.find((t) => t.id === taskId)?.assigneeMemberId ?? null;
  if (isFullscreenMode) {
    const fullscreenValue = currentFullscreenAdapter ? currentFullscreenAdapter.value : document.getElementById("fullscreenDescription")?.value || "";
    document.getElementById("editTaskDescription").value = fullscreenValue;
    if (currentDesktopAdapter) {
      currentDesktopAdapter.value = fullscreenValue;
    }
  }
  const taskIndex = state.tasks.findIndex((t) => t.id === taskId);
  if (taskIndex === -1) return;
  const taskToUpdate = state.tasks[taskIndex];
  let finalName = taskName.trim();
  if (!finalName) {
    const desc = taskDescription || "";
    const firstLine = desc.split("\n").find((line) => line.trim())?.trim() || "";
    finalName = firstLine.substring(0, 100) || "\uC81C\uBAA9 \uC5C6\uC74C";
  }
  if (!taskToUpdate.isGroup) {
    if (taskStartDate && taskEndDate) {
      const startDate = new Date(taskStartDate);
      const endDate = new Date(taskEndDate);
      if (startDate > endDate) return;
    }
  }
  taskToUpdate.name = finalName;
  taskToUpdate.description = taskDescription;
  taskToUpdate.color = taskColor;
  taskToUpdate.pinToToday = pinToToday;
  taskToUpdate.pinToTop = pinToTop;
  taskToUpdate.isGroup = isGroup;
  taskToUpdate.assigneeMemberId = assigneeMemberId;
  const modal = document.getElementById("taskEditModal");
  if (modal?.dataset.modalTagsJson) {
    try {
      taskToUpdate.tags = JSON.parse(modal.dataset.modalTagsJson);
    } catch {
    }
  }
  const inlineTags = extractInlineTags(taskToUpdate.description || "");
  if (inlineTags.length > 0) {
    const chipTags = taskToUpdate.tags || [];
    taskToUpdate.tags = [.../* @__PURE__ */ new Set([...chipTags, ...inlineTags])];
  }
  if (!taskToUpdate.isGroup) {
    if (taskStartDate) taskToUpdate.start = taskStartDate;
    if (taskEndDate) taskToUpdate.end = taskEndDate;
  }
  try {
    markDirtyTask(taskId);
    colorManager.addColor(taskColor);
    getSearchEngine().updateTask(taskToUpdate);
  } catch (error) {
    console.error("Auto-save failed:", error);
  }
}
function updateBackBtn() {
  const btn = document.getElementById("modalBackBtn");
  if (!btn) return;
  if (recallNavStack.length > 0) {
    btn.style.display = "";
    const prevId = recallNavStack[recallNavStack.length - 1];
    const prevTask = state.tasks.find((t) => t.id === prevId);
    btn.title = prevTask ? prevTask.name : "\uC774\uC804 \uC791\uC5C5";
  } else {
    btn.style.display = "none";
  }
}
function refreshEditTaskModal() {
  const modal = document.getElementById("taskEditModal");
  if (!modal || modal.style.display !== "flex") return;
  const taskId = document.getElementById("editTaskId")?.value;
  if (!taskId) return;
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) {
    modal.style.display = "none";
    return;
  }
  const focused = document.activeElement;
  const nameInput = document.getElementById("editTaskName");
  if (nameInput && focused !== nameInput) nameInput.value = task.name;
  const startInput = document.getElementById("editTaskStart");
  if (startInput && focused !== startInput) startInput.value = task.start || "";
  const endInput = document.getElementById("editTaskEnd");
  if (endInput && focused !== endInput) endInput.value = task.end || "";
  const descTextarea = document.getElementById("editTaskDescription");
  if (descTextarea && focused !== descTextarea) {
    descTextarea.value = task.description || "";
    if (currentDesktopAdapter) {
      currentDesktopAdapter.value = task.description || "";
    }
  }
  const colorInput = document.getElementById("editTaskColor");
  if (colorInput && focused !== colorInput) {
    colorInput.value = task.color || "";
    const colorPreview = document.getElementById("colorPreview");
    if (colorPreview) colorPreview.style.backgroundColor = colorInput.value;
    const hexLabel = document.getElementById("colorHexLabel");
    if (hexLabel) hexLabel.textContent = colorInput.value.toUpperCase();
  }
  const pinToday = document.getElementById("editPinToToday");
  if (pinToday) pinToday.checked = task.pinToToday || false;
  const pinTop = document.getElementById("editPinToTop");
  if (pinTop) pinTop.checked = task.pinToTop || false;
  modal.dataset.modalTagsJson = JSON.stringify(task.tags || []);
  const preview = document.getElementById("editTaskDescriptionPreview");
  if (preview && preview.style.display !== "none") {
    renderMarkdownPreview(preview, task.description || "");
  }
}
function scheduleDesktopAutoSave() {
  if (desktopAutoSaveTimer) clearTimeout(desktopAutoSaveTimer);
  desktopAutoSaveTimer = setTimeout(() => {
    saveTaskChanges();
  }, 500);
}
function updateSplitPreview(textarea, preview) {
  renderMarkdownPreview(preview, textarea.value || "");
}
function onSplitScrollSync(source, target) {
  if (!isScrollSynced || !isSplitMode) return;
  const maxScroll = source.scrollHeight - source.clientHeight;
  const ratio = maxScroll > 0 ? source.scrollTop / maxScroll : 0;
  const targetMax = target.scrollHeight - target.clientHeight;
  target.scrollTop = ratio * targetMax;
}
function toggleScrollSync() {
  isScrollSynced = !isScrollSynced;
  const btn = document.getElementById("splitScrollSyncBtn");
  if (btn) {
    btn.classList.toggle("active", isScrollSynced);
    btn.title = isScrollSynced ? "\uC2A4\uD06C\uB864 \uB3D9\uAE30\uD654 \uD574\uC81C" : "\uC2A4\uD06C\uB864 \uB3D9\uAE30\uD654";
  }
}
function toggleSplitMode(textarea, preview, wrapper) {
  isSplitMode = !isSplitMode;
  const syncBtn = document.getElementById("splitScrollSyncBtn");
  const adapter = currentDesktopAdapter;
  if (isSplitMode) {
    wrapper.classList.add("split-mode");
    if (adapter) {
      adapter.setVisible(true);
    } else {
      textarea.style.display = "block";
    }
    preview.style.display = "block";
    preview.style.height = "";
    preview.style.minHeight = "";
    preview.style.maxHeight = "";
    isMarkdownMode = false;
    updateSplitPreview(textarea, preview);
    if (syncBtn) syncBtn.style.display = "";
  } else {
    wrapper.classList.remove("split-mode");
    if (adapter) {
      adapter.setVisible(true);
    } else {
      textarea.style.display = "block";
    }
    preview.style.display = "none";
    if (syncBtn) syncBtn.style.display = "none";
  }
}
function initMarkdownToggle(textarea, preview, toggleBtn) {
  initMarkedOptions();
  const getActiveAdapter = () => {
    if (textarea.id === "fullscreenDescription") return currentFullscreenAdapter;
    return currentDesktopAdapter;
  };
  isMarkdownMode = false;
  const adapter = getActiveAdapter();
  if (adapter) {
    adapter.setVisible(true);
  } else {
    textarea.style.display = "block";
  }
  preview.style.display = "none";
  const toggleMarkdown = () => {
    if (isSplitMode) {
      isSplitMode = false;
      const wrapper = textarea.closest(".textarea-wrapper");
      if (wrapper) wrapper.classList.remove("split-mode");
    }
    isMarkdownMode = !isMarkdownMode;
    const activeAdapter = getActiveAdapter();
    if (isMarkdownMode) {
      renderMarkdownPreview(preview, textarea.value || "");
      if (activeAdapter) {
        activeAdapter.setVisible(false);
      } else {
        textarea.style.display = "none";
      }
      preview.style.display = "block";
      toggleBtn.title = "\uD3B8\uC9D1 \uBAA8\uB4DC (Ctrl+E)";
      if (!activeAdapter) {
        const computedStyle = window.getComputedStyle(textarea);
        preview.style.height = computedStyle.height;
        preview.style.minHeight = computedStyle.minHeight;
        preview.style.maxHeight = computedStyle.maxHeight;
      } else {
        preview.style.height = "";
        preview.style.minHeight = "";
        preview.style.maxHeight = "";
      }
      localStorage.setItem("noteEditMode", "preview");
    } else {
      if (activeAdapter) {
        activeAdapter.setVisible(true);
      } else {
        textarea.style.display = "block";
      }
      preview.style.display = "none";
      toggleBtn.title = "\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)";
      localStorage.setItem("noteEditMode", "edit");
    }
  };
  toggleBtn.onclick = () => {
    const modal = textarea.closest("#taskEditModal, #fullscreenModal");
    if (modal && modal.getAttribute("data-readonly") === "true") {
      return;
    }
    toggleMarkdown();
  };
  currentMarkdownToggle = toggleMarkdown;
  const handleKeydown = (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === "e") {
      const modal = textarea.closest("#taskEditModal, #fullscreenModal");
      if (modal && modal.getAttribute("data-readonly") === "true") {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      toggleMarkdown();
    }
  };
  textarea.addEventListener("keydown", handleKeydown, true);
  preview.addEventListener("keydown", handleKeydown, true);
  const modalContent = textarea.closest(".modal-content") || textarea.closest(".fullscreen-modal-content");
  if (modalContent) {
    modalContent.addEventListener("keydown", handleKeydown, true);
  }
  preview.setAttribute("tabindex", "0");
  textarea.addEventListener("input", () => {
    if (!isSplitMode) return;
    if (splitPreviewTimer) clearTimeout(splitPreviewTimer);
    splitPreviewTimer = setTimeout(() => updateSplitPreview(textarea, preview), 200);
  });
  textarea.addEventListener("scroll", () => {
    if (isSyncingScroll) return;
    isSyncingScroll = true;
    const activeAdapter = getActiveAdapter();
    if (activeAdapter) {
      if (isScrollSynced && isSplitMode) {
        const maxScroll = activeAdapter.scrollHeight - activeAdapter.clientHeight;
        const ratio = maxScroll > 0 ? activeAdapter.scrollTop / maxScroll : 0;
        const targetMax = preview.scrollHeight - preview.clientHeight;
        preview.scrollTop = ratio * targetMax;
      }
    } else {
      onSplitScrollSync(textarea, preview);
    }
    isSyncingScroll = false;
  });
  preview.addEventListener("scroll", () => {
    if (isSyncingScroll) return;
    isSyncingScroll = true;
    const activeAdapter = getActiveAdapter();
    if (activeAdapter) {
      if (isScrollSynced && isSplitMode) {
        const maxScroll = preview.scrollHeight - preview.clientHeight;
        const ratio = maxScroll > 0 ? preview.scrollTop / maxScroll : 0;
        const targetMax = activeAdapter.scrollHeight - activeAdapter.clientHeight;
        activeAdapter.scrollTop = ratio * targetMax;
      }
    } else {
      onSplitScrollSync(preview, textarea);
    }
    isSyncingScroll = false;
  });
}
function initFullscreenToggle(textarea, toggleBtn) {
  toggleBtn.onclick = function() {
    const fullscreenModal = document.getElementById("fullscreenModal");
    const fullscreenTextarea = document.getElementById("fullscreenDescription");
    const fullscreenPreview = document.getElementById("fullscreenDescriptionPreview");
    const fullscreenMarkdownBtn = document.getElementById("fullscreenMarkdownToggleBtn");
    const fullscreenCloseBtn = document.getElementById("fullscreenCloseBtn");
    if (!fullscreenModal || !fullscreenTextarea || !fullscreenPreview || !fullscreenMarkdownBtn || !fullscreenCloseBtn) {
      console.error("\uC804\uCCB4 \uD654\uBA74 \uBAA8\uB2EC \uC694\uC18C\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
      return;
    }
    const sourceValue = currentDesktopAdapter ? currentDesktopAdapter.value : textarea.value;
    fullscreenTextarea.value = sourceValue;
    fullscreenModal.style.display = "flex";
    isFullscreenMode = true;
    const fullscreenMonacoContainer = document.getElementById("fullscreenDescriptionMonaco");
    if (shouldUseMonaco() && fullscreenMonacoContainer) {
      if (currentFullscreenAdapter) {
        currentFullscreenAdapter.dispose();
        currentFullscreenAdapter = null;
      }
      currentFullscreenAdapter = new MonacoEditorAdapter(fullscreenMonacoContainer, fullscreenTextarea);
      loadMonaco().then(async (monacoLib2) => {
        if (!currentFullscreenAdapter) return;
        await currentFullscreenAdapter.init(monacoLib2, sourceValue);
        fullscreenMonacoContainer.style.display = "block";
        fullscreenTextarea.style.display = "none";
      }).catch((err) => {
        console.warn("\uD480\uC2A4\uD06C\uB9B0 Monaco \uB85C\uB4DC \uC2E4\uD328, textarea fallback:", err);
        currentFullscreenAdapter = null;
      });
    }
    const fullscreenHelpBtn = document.getElementById("fullscreenMarkdownHelpBtn");
    if (fullscreenHelpBtn) {
      fullscreenHelpBtn.onclick = () => toggleMarkdownHelp(fullscreenHelpBtn);
    }
    initMarkdownToggle(fullscreenTextarea, fullscreenPreview, fullscreenMarkdownBtn);
    fullscreenMarkdownBtn.title = "\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)";
    if (!isFullscreenImageUploadInitialized) {
      const fullscreenImageUploadBtn = document.getElementById("fullscreenImageUploadBtn");
      const fullscreenImageFileInput = document.getElementById("fullscreenImageFileInput");
      const fullscreenModalBody = document.querySelector(".fullscreen-modal-body");
      if (fullscreenImageUploadBtn && fullscreenImageFileInput && fullscreenModalBody) {
        initImageUpload(() => currentFullscreenAdapter || fullscreenTextarea, fullscreenImageUploadBtn, fullscreenImageFileInput, fullscreenModalBody);
        isFullscreenImageUploadInitialized = true;
      }
    }
    fullscreenCloseBtn.onclick = function() {
      const fullscreenValue = currentFullscreenAdapter ? currentFullscreenAdapter.value : fullscreenTextarea.value;
      if (currentDesktopAdapter) {
        currentDesktopAdapter.value = fullscreenValue;
      }
      textarea.value = fullscreenValue;
      if (currentFullscreenAdapter) {
        currentFullscreenAdapter.dispose();
        currentFullscreenAdapter = null;
      }
      if (fullscreenMonacoContainer) {
        fullscreenMonacoContainer.style.display = "none";
      }
      fullscreenTextarea.style.display = "";
      fullscreenModal.style.display = "none";
      isFullscreenMode = false;
      const originalPreview = document.getElementById("editTaskDescriptionPreview");
      if (isMarkdownMode && originalPreview) {
        renderMarkdownPreview(originalPreview, textarea.value || "");
        if (!currentDesktopAdapter) {
          const computedStyle = window.getComputedStyle(textarea);
          originalPreview.style.height = computedStyle.height;
          originalPreview.style.minHeight = computedStyle.minHeight;
          originalPreview.style.maxHeight = computedStyle.maxHeight;
        } else {
          originalPreview.style.height = "";
          originalPreview.style.minHeight = "";
          originalPreview.style.maxHeight = "";
        }
      }
      const originalMarkdownBtn = document.getElementById("markdownToggleBtn");
      const originalTaskDescription = document.getElementById("editTaskDescription");
      const originalPreviewEl = document.getElementById("editTaskDescriptionPreview");
      if (originalMarkdownBtn && originalPreviewEl && originalTaskDescription) {
        initMarkdownToggle(originalTaskDescription, originalPreviewEl, originalMarkdownBtn);
      }
    };
  };
}
function initModalEventListeners() {
  const modalCancelBtn = document.getElementById("modalCancelBtn");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const moreBtn = document.getElementById("taskEditMoreBtn");
  const extraSettings = document.getElementById("taskEditExtraSettings");
  const extraSettingsBackdrop = document.getElementById("taskEditExtraSettingsBackdrop");
  if (modalCancelBtn) modalCancelBtn.onclick = closeEditTaskModal;
  if (modalCloseBtn) modalCloseBtn.onclick = closeEditTaskModal;
  if (moreBtn && extraSettings && extraSettingsBackdrop) {
    moreBtn.onclick = (e) => {
      if (window.innerWidth > MOBILE_BREAKPOINT) return;
      console.log("[Modal] More button clicked (Mobile)");
      e.stopPropagation();
      const isShowing = extraSettings.classList.toggle("show");
      extraSettingsBackdrop.classList.toggle("show", isShowing);
      if (isShowing) {
        if (typeof colorManager?.renderColorPalette === "function") {
          colorManager.renderColorPalette();
        }
      }
    };
    extraSettingsBackdrop.onclick = (e) => {
      if (window.innerWidth > MOBILE_BREAKPOINT) return;
      console.log("[Modal] Backdrop clicked");
      e.stopPropagation();
      extraSettings.classList.remove("show");
      extraSettingsBackdrop.classList.remove("show");
    };
  }
}
function toggleMarkdownHelp(btn) {
  const popover = document.getElementById("markdownHelpPopover");
  if (!popover) return;
  if (popover.classList.contains("active")) {
    popover.classList.remove("active");
    return;
  }
  const rect = btn.getBoundingClientRect();
  popover.style.top = "auto";
  popover.style.bottom = window.innerHeight - rect.top + 6 + "px";
  popover.style.left = Math.max(8, rect.left - 160) + "px";
  popover.classList.add("active");
}
function closeMarkdownHelp() {
  const popover = document.getElementById("markdownHelpPopover");
  if (popover) popover.classList.remove("active");
}
var isDateRangeExpanded, isMarkdownMode, isSplitMode, isScrollSynced, isSyncingScroll, isFullscreenMode, isImageUploadInitialized, isFullscreenImageUploadInitialized, currentMarkdownToggle, splitPreviewTimer, currentDesktopAdapter, currentFullscreenAdapter, desktopAutoSaveTimer, descRecallHandler, suppressRecallOnInsert, recallNavStack, isRecallNavigating;
var init_modal = __esm({
  "ts/modal.ts"() {
    init_config();
    init_utils();
    init_data();
    init_render();
    init_colorManager();
    init_imageUpload();
    init_constants();
    init_defaultValueModal();
    init_mobileEditor();
    init_permissions();
    init_tagInput();
    init_inlineTagSyntax();
    init_tagSidebar();
    init_colorMarkdown();
    init_monacoAdapter();
    init_editorShared();
    init_mathRenderer();
    init_contextRecall();
    if (typeof marked !== "undefined") {
      marked.setOptions({
        breaks: true,
        // 단일 \n으로 줄바꿈 활성화
        gfm: true,
        // GitHub Flavored Markdown 활성화
        sanitize: false,
        // HTML 태그 허용 (YouTube 임베드를 위해)
        highlight: function(code, lang) {
          if (hljs && lang && hljs.getLanguage(lang)) {
            try {
              return hljs.highlight(code, { language: lang }).value;
            } catch (err) {
              console.error("Highlight.js error:", err);
            }
          }
          return code;
        }
      });
      registerInlineTagExtension();
      registerColorExtensions();
      registerMathExtensions();
    }
    isDateRangeExpanded = false;
    isMarkdownMode = false;
    isSplitMode = false;
    isScrollSynced = false;
    isSyncingScroll = false;
    isFullscreenMode = false;
    isImageUploadInitialized = false;
    isFullscreenImageUploadInitialized = false;
    currentMarkdownToggle = null;
    splitPreviewTimer = null;
    currentDesktopAdapter = null;
    currentFullscreenAdapter = null;
    desktopAutoSaveTimer = null;
    descRecallHandler = null;
    suppressRecallOnInsert = false;
    recallNavStack = [];
    isRecallNavigating = false;
    document.addEventListener("DOMContentLoaded", () => {
      initModalEventListeners();
      initDefaultValueModalEventListeners();
      document.addEventListener("context-recall-navigate", ((e) => {
        const taskId = e.detail?.taskId;
        if (!taskId) return;
        const currentId = document.getElementById("editTaskId")?.value;
        if (currentId && currentId !== taskId) {
          recallNavStack.push(currentId);
          if (recallNavStack.length > 20) recallNavStack.shift();
        }
        isRecallNavigating = true;
        closeEditTaskModal().then(() => {
          openEditTaskModal(taskId);
          isRecallNavigating = false;
          updateBackBtn();
        });
      }));
      document.getElementById("modalBackBtn")?.addEventListener("click", () => {
        if (recallNavStack.length === 0) return;
        let prevId;
        while (recallNavStack.length > 0) {
          prevId = recallNavStack.pop();
          if (state.tasks.find((t) => t.id === prevId)) break;
          prevId = void 0;
        }
        if (!prevId) {
          updateBackBtn();
          return;
        }
        isRecallNavigating = true;
        closeEditTaskModal().then(() => {
          openEditTaskModal(prevId);
          isRecallNavigating = false;
          updateBackBtn();
        });
      });
      document.addEventListener("context-recall-insert", ((e) => {
        const text2 = e.detail?.text;
        if (!text2) return;
        suppressRecallOnInsert = true;
        if (currentDesktopAdapter) {
          const pos = currentDesktopAdapter.selectionStart;
          const current = currentDesktopAdapter.value;
          currentDesktopAdapter.value = current.slice(0, pos) + text2 + current.slice(pos);
        } else {
          const textarea = document.getElementById("editTaskDescription");
          if (textarea) {
            const pos = textarea.selectionStart;
            textarea.value = textarea.value.slice(0, pos) + text2 + textarea.value.slice(pos);
            textarea.selectionStart = textarea.selectionEnd = pos + text2.length;
            textarea.focus();
          }
        }
        scheduleDesktopAutoSave();
        setTimeout(() => {
          suppressRecallOnInsert = false;
        }, 500);
      }));
      const helpCloseBtn = document.getElementById("markdownHelpClose");
      if (helpCloseBtn) helpCloseBtn.onclick = closeMarkdownHelp;
      document.addEventListener("click", (e) => {
        const popover = document.getElementById("markdownHelpPopover");
        if (!popover || !popover.classList.contains("active")) return;
        const target = e.target;
        if (!popover.contains(target) && !target.closest(".markdown-help-btn")) {
          closeMarkdownHelp();
        }
      });
      document.addEventListener("keydown", async (e) => {
        const keyEvent = e;
        const taskEditModal = document.getElementById("taskEditModal");
        const defaultValueModal2 = document.getElementById("defaultValueModal");
        const fullscreenModal = document.getElementById("fullscreenModal");
        const isTaskEditModalOpen = taskEditModal && taskEditModal.style.display === "flex";
        const isDefaultValueModalOpen = defaultValueModal2 && defaultValueModal2.style.display === "flex";
        const isFullscreenModalOpen = fullscreenModal && fullscreenModal.style.display === "flex";
        const isAnyModalOpen = isTaskEditModalOpen || isDefaultValueModalOpen || isFullscreenModalOpen;
        if (!isAnyModalOpen) return;
        if (keyEvent.altKey && keyEvent.key === "ArrowLeft" && isTaskEditModalOpen && recallNavStack.length > 0) {
          keyEvent.preventDefault();
          document.getElementById("modalBackBtn")?.click();
          return;
        }
        if (keyEvent.key === "Escape") {
          const helpPopover = document.getElementById("markdownHelpPopover");
          if (helpPopover && helpPopover.classList.contains("active")) {
            closeMarkdownHelp();
            keyEvent.preventDefault();
            return;
          }
          keyEvent.preventDefault();
          keyEvent.stopPropagation();
          if (isTaskEditModalOpen && !isFullscreenMode) {
            await closeEditTaskModal();
          } else if (isDefaultValueModalOpen) {
            closeDefaultValueModal();
          } else if (isFullscreenModalOpen) {
            const fullscreenCloseBtn = document.getElementById("fullscreenCloseBtn");
            if (fullscreenCloseBtn) fullscreenCloseBtn.click();
          }
          return;
        }
        if (keyEvent.ctrlKey && keyEvent.altKey && keyEvent.key.toLowerCase() === "s") {
          keyEvent.preventDefault();
          keyEvent.stopPropagation();
          const textarea = document.getElementById("editTaskDescription");
          const preview = document.getElementById("editTaskDescriptionPreview");
          const wrapper = textarea?.closest(".textarea-wrapper");
          if (textarea && preview && wrapper) {
            toggleSplitMode(textarea, preview, wrapper);
          }
          return;
        }
        if (keyEvent.altKey && !keyEvent.ctrlKey && keyEvent.key.toLowerCase() === "t") {
          if (isMarkdownMode) return;
          keyEvent.preventDefault();
          keyEvent.stopPropagation();
          if (isFullscreenModalOpen) {
            if (currentFullscreenAdapter) {
              toggleTagSyntax(currentFullscreenAdapter);
            } else {
              const fsTA = document.getElementById("fullscreenDescription");
              if (fsTA) toggleTagSyntax(fsTA);
            }
          } else if (isTaskEditModalOpen) {
            const modal = document.getElementById("taskEditModal");
            if (modal?.getAttribute("data-readonly") === "true") return;
            if (currentDesktopAdapter) {
              toggleTagSyntax(currentDesktopAdapter);
            } else {
              const ta = document.getElementById("editTaskDescription");
              if (ta) toggleTagSyntax(ta);
            }
          }
          return;
        }
        if (keyEvent.ctrlKey && keyEvent.key.toLowerCase() === "e") {
          keyEvent.preventDefault();
          keyEvent.stopPropagation();
          if (currentMarkdownToggle) {
            currentMarkdownToggle();
          }
        }
      }, true);
    });
  }
});

// ts/batchActions.ts
function updateBatchToolbarVisibility() {
  if (!toolbarEl) return;
  const count = state.selectedTaskIds.size;
  const countEl = toolbarEl.querySelector("#batchSelectedCount");
  if (countEl) countEl.textContent = String(count);
  const ids = getRealSelectedIds();
  const hasUneditable = ids.some((id) => {
    const t = state.tasks.find((task) => task.id === id);
    return t && !canEditTask(t);
  });
  const actionBtns = toolbarEl.querySelectorAll("#batchTagAddBtn, #batchTagRemoveBtn, #batchColorBtn, #batchDeleteBtn");
  actionBtns.forEach((btn) => {
    btn.disabled = hasUneditable;
  });
  if (count >= 2) {
    toolbarEl.classList.add("visible");
  } else {
    toolbarEl.classList.remove("visible");
    closeAllPopovers();
  }
}
function getRealSelectedIds() {
  return getSelectedTaskIds().filter((id) => !isVirtualTagGroup(id));
}
function closeAllPopovers() {
  if (popoverEl) {
    popoverEl.classList.remove("active");
    isPopoverOpen = false;
  }
  if (colorPopoverEl) {
    colorPopoverEl.classList.remove("active");
    isColorPopoverOpen = false;
  }
  if (backdropEl) {
    backdropEl.remove();
    backdropEl = null;
  }
  checkedTags.clear();
  toolbarEl?.querySelectorAll(".batch-action-btn.active").forEach((btn) => {
    btn.classList.remove("active");
  });
}
var toolbarEl, popoverEl, colorPopoverEl, backdropEl, isPopoverOpen, isColorPopoverOpen, checkedTags;
var init_batchActions = __esm({
  "ts/batchActions.ts"() {
    init_config();
    init_data();
    init_render();
    init_tasks();
    init_tagInput();
    init_tagSidebar();
    init_permissions();
    init_colorManager();
    init_mobileEditor();
    toolbarEl = null;
    popoverEl = null;
    colorPopoverEl = null;
    backdropEl = null;
    isPopoverOpen = false;
    isColorPopoverOpen = false;
    checkedTags = /* @__PURE__ */ new Set();
  }
});

// ts/tasks.ts
function selectTask(taskId, event) {
  if (!taskId) {
    clearSelection();
    return;
  }
  const ctrlKey = event?.ctrlKey || event?.metaKey || false;
  const shiftKey = event?.shiftKey || false;
  if (shiftKey && state.lastSelectedTaskId) {
    selectTaskRange(state.lastSelectedTaskId, taskId);
  } else if (ctrlKey) {
    if (state.selectedTaskIds.has(taskId)) {
      state.selectedTaskIds.delete(taskId);
      if (state.lastSelectedTaskId === taskId) {
        state.lastSelectedTaskId = state.selectedTaskIds.size > 0 ? Array.from(state.selectedTaskIds)[0] : null;
      }
    } else {
      state.selectedTaskIds.add(taskId);
      state.lastSelectedTaskId = taskId;
    }
  } else {
    state.selectedTaskIds.clear();
    state.selectedTaskIds.add(taskId);
    state.lastSelectedTaskId = taskId;
  }
  updateSelectionUI();
  if (state.viewMode === "editor" && state.selectedTaskIds.size === 1) {
    Promise.resolve().then(() => (init_editorMode(), editorMode_exports)).then((m) => m.loadTaskInEditor(taskId));
  }
}
function selectTaskRange(startTaskId, endTaskId) {
  const visibleTasks = getVisibleTasksInOrder();
  const startIndex = visibleTasks.findIndex((t) => t.id === startTaskId);
  const endIndex = visibleTasks.findIndex((t) => t.id === endTaskId);
  if (startIndex === -1 || endIndex === -1) return;
  const minIndex = Math.min(startIndex, endIndex);
  const maxIndex = Math.max(startIndex, endIndex);
  for (let i = minIndex; i <= maxIndex; i++) {
    state.selectedTaskIds.add(visibleTasks[i].id);
  }
  state.lastSelectedTaskId = endTaskId;
}
function getVisibleTasksInOrder() {
  const visible = [];
  function addVisibleTasks(parentId) {
    state.tasks.forEach((task) => {
      if (task.parentId === parentId) {
        visible.push(task);
        if (task.isGroup && !task.isCollapsed) {
          addVisibleTasks(task.id);
        }
      }
    });
  }
  addVisibleTasks(null);
  return visible;
}
function clearSelection() {
  closeAllPopovers();
  state.selectedTaskIds.clear();
  state.lastSelectedTaskId = null;
  updateSelectionUI();
}
function getSelectedTaskIds() {
  return Array.from(state.selectedTaskIds);
}
function getTaskIdsByTag(tag) {
  return state.tasks.filter((t) => !t.id.startsWith("__tag_group_") && t.tags?.some((tt) => tt === tag || tt.startsWith(tag + "/"))).map((t) => t.id);
}
function selectTasksByTag(tag) {
  const tagTaskIds = getTaskIdsByTag(tag);
  if (tagTaskIds.length === 0) return;
  tagTaskIds.forEach((id) => state.selectedTaskIds.add(id));
  state.lastSelectedTaskId = tagTaskIds[tagTaskIds.length - 1];
  updateSelectionUI();
  tagTaskIds.forEach((id) => {
    const el = document.querySelector(`.task-item[data-task-id="${id}"]`);
    if (el) {
      el.classList.add("batch-flash");
      el.addEventListener("animationend", () => el.classList.remove("batch-flash"), { once: true });
    }
  });
}
function updateSelectionUI() {
  document.querySelectorAll(".task-item.selected, .task-bar.selected").forEach((el) => {
    el.classList.remove("selected");
  });
  state.selectedTaskIds.forEach((taskId) => {
    const taskItem = document.querySelector(`.task-item[data-task-id="${taskId}"]`);
    const taskBar = document.querySelector(`.task-bar[data-task-id="${taskId}"]`);
    if (taskItem) taskItem.classList.add("selected");
    if (taskBar) taskBar.classList.add("selected");
  });
  updateBatchToolbarVisibility();
}
function detectDoubleTap(taskId, e) {
  const currentTime = Date.now();
  const tapInterval = currentTime - lastTapTime;
  if (tapInterval < DOUBLE_TAP_DELAY_MS && tapInterval > 0 && lastTapTaskId === taskId) {
    e.preventDefault();
    lastTapTime = 0;
    lastTapTaskId = null;
    return true;
  }
  lastTapTime = currentTime;
  lastTapTaskId = taskId;
  return false;
}
function isActionButton(target) {
  return target.classList.contains("task-item-action-btn") || !!target.closest(".task-item-action-btn");
}
function isGroupToggle(target) {
  return target.classList.contains("group-toggle") || !!target.closest(".group-toggle");
}
function openEditForTask(taskId) {
  state.selectedTaskIds.clear();
  state.selectedTaskIds.add(taskId);
  state.lastSelectedTaskId = taskId;
  updateSelectionUI();
  openEditTaskModal(taskId);
}
function enableTaskSelection() {
  if (_taskSelectionDelegationInitialized) return;
  _taskSelectionDelegationInitialized = true;
  taskListPanel.addEventListener("click", (e) => {
    const target = e.target;
    if (isActionButton(target)) return;
    const tagChip = target.closest(".task-item-tag-mini");
    if (tagChip && (e.ctrlKey || e.metaKey)) {
      const tag = tagChip.title;
      if (tag) {
        e.stopPropagation();
        selectTasksByTag(tag);
        return;
      }
    }
    const taskItem = target.closest(".task-item");
    if (!taskItem) return;
    const taskId = taskItem.dataset.taskId || "";
    if (!taskId) return;
    selectTask(taskId, e);
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
      const task = state.tasks.find((t) => t.id === taskId);
      if (task?.start) scrollToDate(new Date(task.start));
    }
  });
  taskListPanel.addEventListener("dblclick", (e) => {
    const target = e.target;
    if (isActionButton(target) || isGroupToggle(target)) return;
    const taskItem = target.closest(".task-item");
    if (!taskItem) return;
    const taskId = taskItem.dataset.taskId || "";
    if (taskId) {
      openEditForTask(taskId);
      e.stopPropagation();
    }
  });
  timelineGrid.addEventListener("click", (e) => {
    const target = e.target;
    if (state.isBaselineMode) {
      e.stopPropagation();
      const clickY = e.clientY - HEADER_HEIGHT_BASELINE;
      const rowIndex = Math.floor(clickY / ROW_HEIGHT);
      const visibleTasks = reorderTasksForHierarchy(state.tasks).filter((task) => {
        const tMap = new Map(state.tasks.map((t) => [t.id, t]));
        return isTaskEffectivelyVisible(task.id, tMap);
      });
      const scrolledRows = Math.floor(timelineScrollable.scrollTop / ROW_HEIGHT);
      const actualRowIndex = scrolledRows + rowIndex;
      const baselinePos = Math.min(Math.max(0, actualRowIndex), visibleTasks.length);
      state.baselineTaskId = baselinePos < visibleTasks.length ? visibleTasks[baselinePos].id : null;
      setBaselinePosition(baselinePos);
      toggleBaselineMode();
      return;
    }
    if (target.classList.contains("task-bar-resizer")) return;
    const taskBar = target.closest(".task-bar");
    if (!taskBar) return;
    const taskId = taskBar.dataset.taskId || "";
    if (taskId) {
      selectTask(taskId, e);
      e.stopPropagation();
    }
  });
  timelineGrid.addEventListener("dblclick", (e) => {
    const target = e.target;
    if (target.classList.contains("task-bar-resizer")) return;
    const taskBar = target.closest(".task-bar");
    if (!taskBar) return;
    const taskId = taskBar.dataset.taskId || "";
    if (taskId) {
      openEditForTask(taskId);
      e.stopPropagation();
    }
  });
  taskListPanel.addEventListener("touchend", (e) => {
    const touchEvent = e;
    const target = touchEvent.target;
    if (isActionButton(target) || isGroupToggle(target)) return;
    const taskItem = target.closest(".task-item");
    if (!taskItem) return;
    const taskId = taskItem.dataset.taskId || "";
    if (taskId && detectDoubleTap(taskId, touchEvent)) {
      openEditForTask(taskId);
    }
  });
  timelineGrid.addEventListener("touchend", (e) => {
    const touchEvent = e;
    const target = touchEvent.target;
    if (target.classList.contains("task-bar-resizer")) return;
    const taskBar = target.closest(".task-bar");
    if (!taskBar) return;
    const taskId = taskBar.dataset.taskId || "";
    if (taskId && detectDoubleTap(taskId, touchEvent)) {
      openEditForTask(taskId);
    }
  });
}
async function addEventListenersToGroupItems() {
  taskListPanel.querySelectorAll(".task-item.task-group").forEach((groupDiv) => {
    const toggleElement = groupDiv.querySelector(".group-toggle");
    if (toggleElement) {
      toggleElement.removeEventListener("click", groupToggleClickHandler);
      toggleElement.addEventListener("click", groupToggleClickHandler);
    }
    groupDiv.removeEventListener("click", groupItemClickHandler);
    groupDiv.addEventListener("click", groupItemClickHandler);
  });
}
async function groupToggleClickHandler(e) {
  const mouseEvent = e;
  mouseEvent.stopPropagation();
  const taskId = this.closest(".task-item.task-group")?.dataset.taskId || "";
  const groupTask = state.tasks.find((t) => t.id === taskId);
  if (groupTask && groupTask.isGroup) {
    groupTask.isCollapsed = !groupTask.isCollapsed;
    updateBaselineAfterGroupToggle(state.tasks);
    markDirtyTask(taskId);
    renderGantt();
  }
}
async function groupItemClickHandler(e) {
  const mouseEvent = e;
  const taskId = this.dataset.taskId || "";
  selectTask(taskId, mouseEvent);
  if (!mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
    const selectedTask = state.tasks.find((t) => t.id === taskId);
    if (selectedTask && selectedTask.start) {
      const taskStartDate = new Date(selectedTask.start);
      scrollToDate(taskStartDate);
    }
  }
  const target = mouseEvent.target;
  if (target.classList.contains("group-toggle") || target.closest(".group-toggle") || target.classList.contains("task-item-action-btn") || target.closest(".task-item-action-btn")) {
    return;
  }
  const groupTask = state.tasks.find((t) => t.id === taskId);
  if (groupTask && groupTask.isGroup) {
    groupTask.isCollapsed = !groupTask.isCollapsed;
    updateBaselineAfterGroupToggle(state.tasks);
    markDirtyTask(taskId);
    renderGantt();
  }
}
async function addEventListenersToTaskActions() {
  taskListPanel.querySelectorAll(".add-sub-task-btn").forEach((button) => {
    button.removeEventListener("click", addSubTaskBtnClickHandler);
    button.addEventListener("click", addSubTaskBtnClickHandler);
  });
  taskListPanel.querySelectorAll(".add-sub-group-btn").forEach((button) => {
    button.removeEventListener("click", addSubGroupBtnClickHandler);
    button.addEventListener("click", addSubGroupBtnClickHandler);
  });
}
async function addSubTaskBtnClickHandler(e) {
  const mouseEvent = e;
  mouseEvent.stopPropagation();
  const parentId = this.dataset.parentId || "";
  const parentTask = state.tasks.find((t) => t.id === parentId);
  if (!parentTask) return;
  const newTaskName = prompt("\uC0C8 \uD558\uC704 \uC791\uC5C5\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:", "\uC0C8 \uD558\uC704 \uC791\uC5C5");
  if (newTaskName) {
    let startDate, endDate;
    const defaultValues = getDefaultValues();
    if (parentTask.isGroup) {
      const today = getTodayDate();
      if (isDateInRange(today, state.timelineStartDate, state.timelineEndDate)) {
        startDate = today;
      } else {
        startDate = getClosestDateInRange(today, state.timelineStartDate, state.timelineEndDate);
      }
      endDate = addDaysToDate(startDate, defaultValues.taskDuration - 1);
    } else {
      startDate = new Date(parentTask.start || "");
      endDate = new Date(parentTask.end || "");
    }
    const newTask = {
      id: generateUniqueId2(),
      name: newTaskName,
      isGroup: false,
      parentId,
      start: formatDate(startDate),
      end: formatDate(endDate),
      color: defaultValues.taskColor,
      description: ""
    };
    const parentIndex = state.tasks.findIndex((t) => t.id === parentId);
    let insertAtIndex = parentIndex + 1;
    state.tasks.splice(insertAtIndex, 0, newTask);
    await createTaskOnServer(newTask, insertAtIndex);
    markDirtyReorder();
    renderGantt();
  }
}
async function addSubGroupBtnClickHandler(e) {
  const mouseEvent = e;
  mouseEvent.stopPropagation();
  const parentId = this.dataset.parentId || "";
  const newGroupName = prompt("\uC0C8 \uD558\uC704 \uADF8\uB8F9\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:", "\uC0C8 \uD558\uC704 \uADF8\uB8F9");
  if (newGroupName) {
    const newGroup = {
      id: generateUniqueId2(),
      name: newGroupName,
      isGroup: true,
      parentId,
      color: getDefaultValues().groupColor || "#e0e0e0",
      isCollapsed: false,
      description: ""
    };
    const parentIndex = state.tasks.findIndex((t) => t.id === parentId);
    let insertAtIndex = parentIndex + 1;
    state.tasks.splice(insertAtIndex, 0, newGroup);
    await createTaskOnServer(newGroup, insertAtIndex);
    markDirtyReorder();
    renderGantt();
  }
}
var lastTapTime, lastTapTaskId, _taskSelectionDelegationInitialized;
var init_tasks = __esm({
  "ts/tasks.ts"() {
    init_config();
    init_utils();
    init_data();
    init_render();
    init_modal();
    init_constants();
    init_batchActions();
    init_permissions();
    lastTapTime = 0;
    lastTapTaskId = null;
    _taskSelectionDelegationInitialized = false;
  }
});

// ts/dragdrop.ts
function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}
function enableTimeLineDragAndDrop() {
  const taskBars = document.querySelectorAll(".task-bar");
  let dragClone = null;
  let originalTaskElement = null;
  let originalTaskDataRef = null;
  let originalTaskId = null;
  let taskDurationDays = 0;
  let cloneOffsetX = 0;
  let cloneOffsetY = 0;
  let initialMouseDownX = 0;
  let initialMouseDownY = 0;
  let timelineContentRect = null;
  taskBars.forEach((bar) => {
    bar.addEventListener("mousedown", (e) => {
      const mouseEvent = e;
      const target = mouseEvent.target;
      const taskId = target.dataset.taskId || "";
      if (target.classList.contains("task-bar-resizer")) {
        return;
      }
      originalTaskId = taskId;
      originalTaskDataRef = state.tasks.find((t) => t.id === taskId) || null;
      if (!originalTaskDataRef) return;
      mouseEvent.preventDefault();
      if (!state.selectedTaskIds.has(taskId) && !mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
        selectTask(taskId, mouseEvent);
      }
      {
        const dragTask = state.tasks.find((t) => t.id === taskId);
        if (!dragTask || !canEditTask(dragTask)) {
          return;
        }
      }
      if (!state.selectedTaskIds.has(taskId)) {
        return;
      }
      initialMouseDownX = mouseEvent.clientX;
      initialMouseDownY = mouseEvent.clientY;
      originalTaskElement = target;
      taskDurationDays = dateDiffInDays(new Date(originalTaskDataRef.start || ""), new Date(originalTaskDataRef.end || "")) + 1;
      if (taskDurationDays < 1) taskDurationDays = 1;
      timelineContentRect = timelineContentWrapper.getBoundingClientRect();
      dragClone = originalTaskElement.cloneNode(true);
      dragClone.classList.remove("task-bar");
      dragClone.classList.add("task-bar-clone");
      const originalRect = originalTaskElement.getBoundingClientRect();
      dragClone.style.width = originalRect.width + "px";
      cloneOffsetX = mouseEvent.clientX - originalRect.left;
      cloneOffsetY = mouseEvent.clientY - originalRect.top;
      dragClone.style.left = mouseEvent.clientX - cloneOffsetX + "px";
      dragClone.style.top = mouseEvent.clientY - cloneOffsetY + "px";
      document.body.appendChild(dragClone);
      document.addEventListener("mousemove", throttledTimeLineMouseMove);
      document.addEventListener("mouseup", onTimeLineMouseUp);
    });
  });
  const throttledTimeLineMouseMove = throttle(onTimeLineMouseMove, FRAME_THROTTLE_MS);
  function onTimeLineMouseMove(e) {
    if (!dragClone) return;
    dragClone.style.left = e.clientX - cloneOffsetX + "px";
    dragClone.style.top = e.clientY - cloneOffsetY + "px";
  }
  function onTimeLineMouseUp(e) {
    if (!dragClone || !originalTaskDataRef) {
      cleanupTimeLineDrag();
      return;
    }
    const mouseUpX = e.clientX;
    const mouseUpY = e.clientY;
    const movedDistance = Math.sqrt(Math.pow(mouseUpX - initialMouseDownX, 2) + Math.pow(mouseUpY - initialMouseDownY, 2));
    document.body.removeChild(dragClone);
    dragClone = null;
    document.removeEventListener("mousemove", throttledTimeLineMouseMove);
    document.removeEventListener("mouseup", onTimeLineMouseUp);
    if (movedDistance < MIN_DRAG_DISTANCE) {
      cleanupTimeLineDrag();
      return;
    }
    if (!timelineContentRect) {
      timelineContentRect = timelineContentWrapper.getBoundingClientRect();
    }
    const cloneLeftRelativeToTimelineContent = mouseUpX - cloneOffsetX - timelineContentRect.left;
    let newDaysOffset = Math.round(cloneLeftRelativeToTimelineContent / DAY_WIDTH);
    const maxPossibleOffset = state.datesInRange.length > 0 ? state.datesInRange.length - Math.max(1, taskDurationDays) : 0;
    newDaysOffset = Math.max(0, Math.min(newDaysOffset, maxPossibleOffset));
    if (state.datesInRange.length === 0 && newDaysOffset > 0) newDaysOffset = 0;
    const newStartDate = addDaysToDate(new Date(state.timelineStartDate), newDaysOffset);
    const newEndDate = addDaysToDate(new Date(newStartDate), Math.max(1, taskDurationDays) - 1);
    const taskIndex = state.tasks.findIndex((t) => t.id === originalTaskId);
    if (taskIndex !== -1) {
      const task = state.tasks[taskIndex];
      const oldStartDate = new Date(task.start || "");
      const daysDelta = dateDiffInDays(oldStartDate, newStartDate);
      const selectedIds = Array.from(state.selectedTaskIds);
      const movedTaskIds = /* @__PURE__ */ new Set();
      selectedIds.forEach((taskId) => {
        if (movedTaskIds.has(taskId)) return;
        const selectedTask = state.tasks.find((t) => t.id === taskId);
        if (!selectedTask || !selectedTask.start) return;
        if (selectedTask.isGroup) {
          moveGroupAndChildren(selectedTask.id, daysDelta, state.tasks);
          const addDescendants = (parentId) => {
            movedTaskIds.add(parentId);
            state.tasks.forEach((t) => {
              if (t.parentId === parentId) {
                addDescendants(t.id);
              }
            });
          };
          addDescendants(selectedTask.id);
        } else {
          const taskOldStart = new Date(selectedTask.start);
          const taskNewStart = addDaysToDate(taskOldStart, daysDelta);
          const taskOldEnd = new Date(selectedTask.end || selectedTask.start);
          const taskNewEnd = addDaysToDate(taskOldEnd, daysDelta);
          selectedTask.start = formatDate(taskNewStart);
          selectedTask.end = formatDate(taskNewEnd);
          movedTaskIds.add(taskId);
        }
      });
      updateAllGroupDates(state.tasks);
      const mouseYRelativeToTaskList = mouseUpY - taskListScrollable.getBoundingClientRect().top + taskListScrollable.scrollTop;
      const newTaskIndex = Math.floor(mouseYRelativeToTaskList / ROW_HEIGHT);
      let positionChanged = false;
      if (newTaskIndex >= 0 && newTaskIndex < state.visibleTasksCache.length && Math.abs(newTaskIndex - parseInt(originalTaskElement.dataset.taskIndex || "0")) > 0) {
        const targetTask = state.visibleTasksCache[newTaskIndex];
        const movedTask = state.tasks.splice(taskIndex, 1)[0];
        if (targetTask.parentId === movedTask.id) {
          console.warn(`Cannot set task "${movedTask.name}" as parent of itself`);
          state.tasks.splice(taskIndex, 0, movedTask);
          cleanupTimeLineDrag();
          return;
        }
        if (movedTask.isGroup) {
          let currentParentId = targetTask.parentId;
          while (currentParentId) {
            if (currentParentId === movedTask.id) {
              console.warn(`Cannot move group "${movedTask.name}" into its own subtree`);
              state.tasks.splice(taskIndex, 0, movedTask);
              cleanupTimeLineDrag();
              return;
            }
            const parentTask = state.tasks.find((t) => t.id === currentParentId);
            currentParentId = parentTask?.parentId || null;
          }
        }
        movedTask.parentId = targetTask.parentId;
        const targetIndex = state.tasks.findIndex((t) => t.id === targetTask.id);
        state.tasks.splice(targetIndex, 0, movedTask);
        state.tasks = reorderTasksForHierarchy(state.tasks);
        positionChanged = true;
      }
      selectedIds.forEach((id) => markDirtyTask(id));
      if (positionChanged) markDirtyReorder();
      if (positionChanged) {
        renderGantt();
      } else {
        renderVisibleTasks();
      }
    }
    cleanupTimeLineDrag();
  }
  function cleanupTimeLineDrag() {
    if (dragClone) document.body.removeChild(dragClone);
    dragClone = null;
    originalTaskDataRef = null;
    originalTaskId = null;
    timelineContentRect = null;
    document.removeEventListener("mousemove", throttledTimeLineMouseMove);
    document.removeEventListener("mouseup", onTimeLineMouseUp);
  }
}
function enableTaskListDragAndDrop() {
  const taskItems = taskListScrollable.querySelectorAll(".task-item");
  let dragItemClone = null;
  let originalListItemElement = null;
  let originalTaskDataRef = null;
  let originalTaskId = null;
  let originalTaskIndex = -1;
  let cloneOffsetY = 0;
  let scrollInterval = null;
  let lastFrameTime = 0;
  let isFirstDragMove = true;
  const SCROLL_THRESHOLD = 50;
  const SCROLL_SPEED = 10;
  let currentDropTarget = null;
  let currentDropPosition = null;
  let taskListScrollableRect = null;
  let cachedVisibleTasks = [];
  let cachedTaskElements = {};
  let tasksIdMap = /* @__PURE__ */ new Map();
  let renderedTasksMap = /* @__PURE__ */ new Map();
  taskItems.forEach((item) => {
    item.addEventListener("mousedown", onTaskItemMouseDown);
  });
  function onTaskItemMouseDown(e) {
    const mouseEvent = e;
    const target = mouseEvent.target;
    if (target.classList.contains("group-toggle") || target.closest(".group-toggle") || target.classList.contains("task-item-action-btn") || target.closest(".task-item-action-btn")) {
      return;
    }
    const taskId = this.dataset.taskId || "";
    originalTaskId = taskId;
    originalTaskIndex = parseInt(this.dataset.taskIndex || "-1");
    if (tasksIdMap.size === 0) {
      state.tasks.forEach((task, index) => {
        tasksIdMap.set(task.id, index);
      });
    }
    const taskIndex = tasksIdMap.get(taskId);
    if (taskIndex === void 0) return;
    originalTaskDataRef = state.tasks[taskIndex];
    if (!originalTaskDataRef) return;
    mouseEvent.preventDefault();
    originalListItemElement = this;
    if (!state.selectedTaskIds.has(taskId) && !mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
      selectTask(taskId, mouseEvent);
    }
    {
      const dragTask = state.tasks.find((t) => t.id === taskId);
      if (!dragTask || !canEditTask(dragTask)) {
        return;
      }
    }
    if (!state.selectedTaskIds.has(taskId)) {
      return;
    }
    isFirstDragMove = true;
    prepareDragCache();
    createDragClone(mouseEvent);
    document.addEventListener("mousemove", onTaskListItemMove);
    document.addEventListener("mouseup", onTaskListItemUp);
  }
  function prepareDragCache() {
    taskListScrollableRect = taskListScrollable.getBoundingClientRect();
    cachedVisibleTasks = [...state.visibleTasksCache];
    cachedTaskElements = {};
    renderedTasksMap.clear();
    const elements = taskListScrollable.querySelectorAll(".task-item");
    elements.forEach((el) => {
      const taskId = el.dataset.taskId || "";
      if (taskId) {
        cachedTaskElements[taskId] = el;
        const rect = el.getBoundingClientRect();
        renderedTasksMap.set(taskId, {
          top: rect.top,
          height: rect.height,
          index: parseInt(el.dataset.taskIndex || "0")
        });
      }
    });
  }
  function createDragClone(e) {
    if (!originalListItemElement) return;
    dragItemClone = originalListItemElement.cloneNode(true);
    dragItemClone.classList.add("task-item-clone");
    dragItemClone.style.display = "";
    const originalRect = originalListItemElement.getBoundingClientRect();
    cloneOffsetY = e.clientY - originalRect.top;
    dragItemClone.style.left = originalRect.left + "px";
    dragItemClone.style.top = e.clientY - cloneOffsetY + "px";
    dragItemClone.style.width = originalRect.width + "px";
    dragItemClone.style.transform = "translateZ(0)";
    dragItemClone.style.willChange = "transform";
    document.body.appendChild(dragItemClone);
  }
  function onTaskListItemMove(e) {
    const mouseEvent = e;
    if (isFirstDragMove) {
      isFirstDragMove = false;
    }
    const now = performance.now();
    if (now - lastFrameTime >= FRAME_THROTTLE_MS) {
      lastFrameTime = now;
      if (dragItemClone) {
        const y = mouseEvent.clientY - cloneOffsetY;
        dragItemClone.style.transform = `translate3d(0, ${y - dragItemClone.offsetTop}px, 0)`;
        dragItemClone.style.top = y + "px";
      }
      handleAutoScroll(mouseEvent);
      updateDropTargets(mouseEvent);
    }
    mouseEvent.preventDefault();
  }
  function handleAutoScroll(e) {
    if (!taskListScrollableRect) {
      taskListScrollableRect = taskListScrollable.getBoundingClientRect();
    }
    const mouseYRelativeToScrollable = e.clientY - taskListScrollableRect.top;
    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }
    if (mouseYRelativeToScrollable < SCROLL_THRESHOLD) {
      const speed = Math.max(1, Math.round(SCROLL_SPEED * (1 - mouseYRelativeToScrollable / SCROLL_THRESHOLD)));
      scrollInterval = window.setInterval(() => {
        const newScrollTop = Math.max(0, taskListScrollable.scrollTop - speed);
        if (newScrollTop !== taskListScrollable.scrollTop) {
          taskListScrollable.scrollTop = newScrollTop;
          timelineScrollable.scrollTop = newScrollTop;
          if (Math.abs(taskListScrollable.scrollTop - newScrollTop) > ROW_HEIGHT * 5) {
            prepareDragCache();
          }
          updateDropTargets(e);
        } else {
          clearInterval(scrollInterval);
          scrollInterval = null;
        }
      }, 16);
    } else if (mouseYRelativeToScrollable > taskListScrollableRect.height - SCROLL_THRESHOLD) {
      const fromBottom = taskListScrollableRect.height - mouseYRelativeToScrollable;
      const speed = Math.max(1, Math.round(SCROLL_SPEED * (1 - fromBottom / SCROLL_THRESHOLD)));
      scrollInterval = window.setInterval(() => {
        const maxScrollTop = taskListScrollable.scrollHeight - taskListScrollable.clientHeight;
        const newScrollTop = Math.min(maxScrollTop, taskListScrollable.scrollTop + speed);
        if (newScrollTop !== taskListScrollable.scrollTop) {
          taskListScrollable.scrollTop = newScrollTop;
          timelineScrollable.scrollTop = newScrollTop;
          if (Math.abs(taskListScrollable.scrollTop - newScrollTop) > ROW_HEIGHT * 5) {
            prepareDragCache();
          }
          updateDropTargets(e);
        } else {
          clearInterval(scrollInterval);
          scrollInterval = null;
        }
      }, 16);
    }
  }
  function updateDropTargets(e) {
    if (currentDropTarget && currentDropPosition) {
      currentDropTarget.classList.remove(`drop-target-${currentDropPosition}`);
      currentDropTarget = null;
      currentDropPosition = null;
    }
    if (!taskListScrollableRect) {
      taskListScrollableRect = taskListScrollable.getBoundingClientRect();
    }
    const mouseYWithScroll = e.clientY - taskListScrollableRect.top + taskListScrollable.scrollTop;
    let targetTask = null;
    let targetElement = null;
    let relativePosition = 0;
    for (let i = 0; i < cachedVisibleTasks.length; i++) {
      const task = cachedVisibleTasks[i];
      const taskInfo = renderedTasksMap.get(task.id);
      if (taskInfo) {
        const taskTop = taskListScrollableRect.top + i * ROW_HEIGHT - taskListScrollable.scrollTop;
        const taskBottom = taskTop + ROW_HEIGHT;
        if (e.clientY >= taskTop && e.clientY <= taskBottom) {
          targetTask = task;
          targetElement = cachedTaskElements[task.id];
          relativePosition = (e.clientY - taskTop) / ROW_HEIGHT;
          break;
        }
      }
    }
    if (targetElement && targetTask && targetElement !== originalListItemElement) {
      if (targetElement.classList.contains("task-group")) {
        if (relativePosition < 0.3) {
          currentDropPosition = "top";
        } else if (relativePosition > 0.7) {
          currentDropPosition = "bottom";
        } else {
          currentDropPosition = "middle";
        }
      } else {
        if (relativePosition < 0.5) {
          currentDropPosition = "top";
        } else {
          currentDropPosition = "bottom";
        }
      }
      currentDropTarget = targetElement;
      currentDropTarget.classList.add(`drop-target-${currentDropPosition}`);
    }
  }
  async function onTaskListItemUp(e) {
    const mouseEvent = e;
    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }
    if (!dragItemClone || !originalTaskDataRef) {
      cleanupTaskListDrag();
      return;
    }
    document.body.removeChild(dragItemClone);
    dragItemClone = null;
    document.removeEventListener("mousemove", onTaskListItemMove);
    document.removeEventListener("mouseup", onTaskListItemUp);
    let targetTaskId = null;
    let targetPosition = null;
    if (currentDropTarget && currentDropPosition) {
      targetTaskId = currentDropTarget.dataset.taskId || null;
      targetPosition = currentDropPosition;
      currentDropTarget.classList.remove(`drop-target-${currentDropPosition}`);
    }
    if (targetTaskId && targetPosition) {
      const selectedIds = Array.from(state.selectedTaskIds);
      if (selectedIds.includes(targetTaskId)) {
        cleanupTaskListDrag();
        return;
      }
      const targetIndex = tasksIdMap.get(targetTaskId);
      if (targetIndex === void 0) {
        cleanupTaskListDrag();
        return;
      }
      const targetTask = state.tasks[targetIndex];
      if (!targetTask) {
        cleanupTaskListDrag();
        return;
      }
      const movedTasks = [];
      const selectedIndices = selectedIds.map((id) => tasksIdMap.get(id)).filter((idx) => idx !== void 0).sort((a, b) => b - a);
      selectedIndices.forEach((idx) => {
        const task = state.tasks[idx];
        if (task) {
          movedTasks.unshift(task);
          state.tasks.splice(idx, 1);
        }
      });
      if (movedTasks.length === 0) {
        cleanupTaskListDrag();
        return;
      }
      let newTargetIndex = state.tasks.findIndex((t) => t.id === targetTaskId);
      if (newTargetIndex === -1) {
        state.tasks.push(...movedTasks);
        cleanupTaskListDrag();
        return;
      }
      let insertIndex = newTargetIndex;
      let newParentId = null;
      if (targetPosition === "middle" && targetTask.isGroup) {
        newParentId = targetTaskId;
        insertIndex = newTargetIndex + 1;
      } else if (targetPosition === "top") {
        newParentId = targetTask.parentId;
        insertIndex = newTargetIndex;
      } else {
        newParentId = targetTask.parentId;
        insertIndex = newTargetIndex + 1;
      }
      movedTasks.forEach((task) => {
        task.parentId = newParentId;
      });
      state.tasks.splice(insertIndex, 0, ...movedTasks);
      state.tasks = reorderTasksForHierarchy(state.tasks);
      tasksIdMap.clear();
      markDirtyReorder();
      renderGantt();
    } else {
    }
    cleanupTaskListDrag();
  }
  function cleanupTaskListDrag() {
    if (dragItemClone) document.body.removeChild(dragItemClone);
    dragItemClone = null;
    originalTaskDataRef = null;
    originalTaskId = null;
    currentDropTarget = null;
    currentDropPosition = null;
    taskListScrollableRect = null;
    if (cachedVisibleTasks.length > 1e3) {
      cachedVisibleTasks = [];
    }
    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }
    document.removeEventListener("mousemove", onTaskListItemMove);
    document.removeEventListener("mouseup", onTaskListItemUp);
  }
}
function enableTagGroupDragAndDrop() {
  const taskItems = taskListScrollable.querySelectorAll(".task-item:not(.task-group)");
  let dragItemClone = null;
  let originalElement = null;
  let originalTaskId = null;
  let originalGroupTag = null;
  let cloneOffsetY = 0;
  let scrollInterval = null;
  let currentDropTarget = null;
  let currentDropPosition = null;
  let taskListScrollableRect = null;
  const SCROLL_THRESHOLD = 50;
  const SCROLL_SPEED = 10;
  taskItems.forEach((item) => {
    item.addEventListener("mousedown", onTagGroupItemMouseDown);
  });
  function onTagGroupItemMouseDown(e) {
    const mouseEvent = e;
    const target = mouseEvent.target;
    if (target.classList.contains("group-toggle") || target.closest(".group-toggle") || target.classList.contains("task-item-action-btn") || target.closest(".task-item-action-btn")) {
      return;
    }
    const taskId = this.dataset.taskId || "";
    if (!taskId) return;
    const task = state.visibleTasksCache.find((t) => t.id === taskId);
    if (!task || task.isGroup) return;
    if (!canEditTask(task)) return;
    const parentId = task.parentId;
    if (!parentId || !parentId.startsWith(TAG_GROUP_PREFIX2)) return;
    originalGroupTag = parentId.replace(TAG_GROUP_PREFIX2, "");
    originalTaskId = taskId;
    originalElement = this;
    mouseEvent.preventDefault();
    taskListScrollableRect = taskListScrollable.getBoundingClientRect();
    dragItemClone = originalElement.cloneNode(true);
    dragItemClone.classList.add("task-item-clone");
    const rect = originalElement.getBoundingClientRect();
    cloneOffsetY = mouseEvent.clientY - rect.top;
    dragItemClone.style.left = rect.left + "px";
    dragItemClone.style.top = mouseEvent.clientY - cloneOffsetY + "px";
    dragItemClone.style.width = rect.width + "px";
    document.body.appendChild(dragItemClone);
    document.addEventListener("mousemove", onTagGroupMove);
    document.addEventListener("mouseup", onTagGroupUp);
  }
  function onTagGroupMove(e) {
    if (!dragItemClone) return;
    e.preventDefault();
    const y = e.clientY - cloneOffsetY;
    dragItemClone.style.top = y + "px";
    if (!taskListScrollableRect) {
      taskListScrollableRect = taskListScrollable.getBoundingClientRect();
    }
    const relY = e.clientY - taskListScrollableRect.top;
    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }
    if (relY < SCROLL_THRESHOLD) {
      const speed = Math.max(1, Math.round(SCROLL_SPEED * (1 - relY / SCROLL_THRESHOLD)));
      scrollInterval = window.setInterval(() => {
        taskListScrollable.scrollTop = Math.max(0, taskListScrollable.scrollTop - speed);
        timelineScrollable.scrollTop = taskListScrollable.scrollTop;
      }, 16);
    } else if (relY > taskListScrollableRect.height - SCROLL_THRESHOLD) {
      const fromBottom = taskListScrollableRect.height - relY;
      const speed = Math.max(1, Math.round(SCROLL_SPEED * (1 - fromBottom / SCROLL_THRESHOLD)));
      scrollInterval = window.setInterval(() => {
        const max = taskListScrollable.scrollHeight - taskListScrollable.clientHeight;
        taskListScrollable.scrollTop = Math.min(max, taskListScrollable.scrollTop + speed);
        timelineScrollable.scrollTop = taskListScrollable.scrollTop;
      }, 16);
    }
    if (currentDropTarget && currentDropPosition) {
      currentDropTarget.classList.remove(`drop-target-${currentDropPosition}`);
      currentDropTarget = null;
      currentDropPosition = null;
    }
    const groupParentId = TAG_GROUP_PREFIX2 + originalGroupTag;
    const sameGroupItems = taskListScrollable.querySelectorAll(`.task-item[data-task-id]`);
    for (const el of sameGroupItems) {
      const htmlEl = el;
      const elTaskId = htmlEl.dataset.taskId || "";
      if (elTaskId === originalTaskId) continue;
      const elTask = state.visibleTasksCache.find((t) => t.id === elTaskId);
      if (!elTask || elTask.isGroup || elTask.parentId !== groupParentId) continue;
      const elRect = htmlEl.getBoundingClientRect();
      if (e.clientY >= elRect.top && e.clientY <= elRect.bottom) {
        const relPos = (e.clientY - elRect.top) / elRect.height;
        currentDropPosition = relPos < 0.5 ? "top" : "bottom";
        currentDropTarget = htmlEl;
        htmlEl.classList.add(`drop-target-${currentDropPosition}`);
        break;
      }
    }
  }
  function onTagGroupUp(e) {
    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }
    document.removeEventListener("mousemove", onTagGroupMove);
    document.removeEventListener("mouseup", onTagGroupUp);
    if (dragItemClone) {
      document.body.removeChild(dragItemClone);
      dragItemClone = null;
    }
    if (!currentDropTarget || !currentDropPosition || !originalTaskId || !originalGroupTag) {
      cleanup();
      return;
    }
    const dropTargetId = currentDropTarget.dataset.taskId || "";
    currentDropTarget.classList.remove(`drop-target-${currentDropPosition}`);
    if (dropTargetId === originalTaskId) {
      cleanup();
      return;
    }
    const groupParentId = TAG_GROUP_PREFIX2 + originalGroupTag;
    const groupTasks = state.visibleTasksCache.filter(
      (t) => !t.isGroup && t.parentId === groupParentId
    );
    const orderedIds = groupTasks.map((t) => t.id).filter((id) => id !== originalTaskId);
    const dropIdx = orderedIds.indexOf(dropTargetId);
    if (dropIdx === -1) {
      cleanup();
      return;
    }
    const insertIdx = currentDropPosition === "top" ? dropIdx : dropIdx + 1;
    orderedIds.splice(insertIdx, 0, originalTaskId);
    saveTagGroupReorder(originalGroupTag, orderedIds);
    renderGantt();
    cleanup();
  }
  function cleanup() {
    if (dragItemClone) document.body.removeChild(dragItemClone);
    dragItemClone = null;
    originalElement = null;
    originalTaskId = null;
    originalGroupTag = null;
    currentDropTarget = null;
    currentDropPosition = null;
    taskListScrollableRect = null;
    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }
    document.removeEventListener("mousemove", onTagGroupMove);
    document.removeEventListener("mouseup", onTagGroupUp);
  }
}
var TAG_GROUP_PREFIX2;
var init_dragdrop = __esm({
  "ts/dragdrop.ts"() {
    init_config();
    init_utils();
    init_data();
    init_render();
    init_tasks();
    init_constants();
    init_permissions();
    TAG_GROUP_PREFIX2 = "__tag_group_";
  }
});

// ts/resizing.ts
function enableTaskListResizing() {
  const resizer = document.querySelector(".task-list-resizer");
  if (!resizer) return;
  let startX, startWidth;
  resizer.addEventListener("mousedown", function(e) {
    const mouseEvent = e;
    mouseEvent.preventDefault();
    startX = mouseEvent.clientX;
    startWidth = parseInt(getComputedStyle(taskListPanel).width, 10);
    document.addEventListener("mousemove", onResizeMouseMove);
    document.addEventListener("mouseup", onResizeMouseUp);
  });
  function onResizeMouseMove(e) {
    const newWidth = startWidth + e.clientX - startX;
    const ganttContainerWidth = document.querySelector(".gantt-container").offsetWidth;
    const maxWidth = Math.floor(ganttContainerWidth * 5 / 6);
    if (newWidth >= 150 && newWidth <= maxWidth) {
      taskListPanel.style.width = newWidth + "px";
    } else if (newWidth > maxWidth) {
      taskListPanel.style.width = maxWidth + "px";
    }
  }
  function onResizeMouseUp() {
    document.removeEventListener("mousemove", onResizeMouseMove);
    document.removeEventListener("mouseup", onResizeMouseUp);
    localStorage.setItem(LS_KEY_TASK_LIST_WIDTH, taskListPanel.style.width);
  }
}
function enableAIPanelResizing() {
  const aiPanel = document.getElementById("aiPanel");
  const resizer = aiPanel?.querySelector(".ai-panel-resizer");
  if (!resizer || !aiPanel) return;
  let startX, startWidth;
  resizer.addEventListener("mousedown", function(e) {
    const mouseEvent = e;
    mouseEvent.preventDefault();
    startX = mouseEvent.clientX;
    startWidth = parseInt(getComputedStyle(aiPanel).width, 10);
    document.addEventListener("mousemove", onResizeMouseMove);
    document.addEventListener("mouseup", onResizeMouseUp);
  });
  function onResizeMouseMove(e) {
    const newWidth = startWidth - (e.clientX - startX);
    const ganttContainerWidth = document.querySelector(".gantt-container").offsetWidth;
    const maxWidth = Math.floor(ganttContainerWidth * 1 / 2);
    const clampedWidth = Math.min(Math.max(newWidth, 280), maxWidth);
    aiPanel.style.width = clampedWidth + "px";
    document.documentElement.style.setProperty("--ai-panel-width", clampedWidth + "px");
  }
  function onResizeMouseUp() {
    document.removeEventListener("mousemove", onResizeMouseMove);
    document.removeEventListener("mouseup", onResizeMouseUp);
    localStorage.setItem("ai-panel-width", aiPanel.style.width);
  }
}
function enableTaskBarResizing() {
  const resizers = document.querySelectorAll(".task-bar-resizer");
  let currentResizingTask = null;
  let originalTaskDataRef = null;
  let resizeType = null;
  let initialMouseX = 0;
  let initialTaskStart = null;
  let initialTaskEnd = null;
  let taskBarElement = null;
  resizers.forEach((resizer) => {
    resizer.addEventListener("mousedown", (e) => {
      const mouseEvent = e;
      mouseEvent.stopPropagation();
      mouseEvent.preventDefault();
      const taskId = resizer.dataset.taskId || "";
      originalTaskDataRef = state.tasks.find((t) => t.id === taskId) || null;
      if (!originalTaskDataRef || originalTaskDataRef.isGroup || !canEditTask(originalTaskDataRef)) return;
      currentResizingTask = taskId;
      resizeType = resizer.dataset.type || null;
      initialMouseX = mouseEvent.clientX;
      initialTaskStart = new Date(originalTaskDataRef.start || "");
      initialTaskEnd = new Date(originalTaskDataRef.end || "");
      taskBarElement = resizer.closest(".task-bar");
      document.addEventListener("mousemove", onResizeMouseMove);
      document.addEventListener("mouseup", onResizeMouseUp);
    });
  });
  function onResizeMouseMove(e) {
    if (!currentResizingTask || !taskBarElement || !initialTaskStart || !initialTaskEnd) return;
    const deltaX = e.clientX - initialMouseX;
    let dayDelta = Math.round(deltaX / DAY_WIDTH);
    let newStartDate = new Date(initialTaskStart);
    let newEndDate = new Date(initialTaskEnd);
    if (resizeType === "left") {
      newStartDate = addDaysToDate(initialTaskStart, dayDelta);
      if (newStartDate > newEndDate) {
        newStartDate = new Date(newEndDate);
        dayDelta = dateDiffInDays(initialTaskStart, newStartDate);
      }
    } else {
      newEndDate = addDaysToDate(initialTaskEnd, dayDelta);
      if (newEndDate < newStartDate) {
        newEndDate = new Date(newStartDate);
        dayDelta = dateDiffInDays(initialTaskEnd, newEndDate);
      }
    }
    if (newStartDate < state.timelineStartDate) newStartDate = new Date(state.timelineStartDate);
    if (newEndDate > state.timelineEndDate) newEndDate = new Date(state.timelineEndDate);
    if (newStartDate > newEndDate) {
      if (resizeType === "left") newStartDate = new Date(newEndDate);
      else newEndDate = new Date(newStartDate);
    }
    const visibleTaskStart = newStartDate < state.timelineStartDate ? state.timelineStartDate : newStartDate;
    const visibleTaskEnd = newEndDate > state.timelineEndDate ? state.timelineEndDate : newEndDate;
    if (visibleTaskStart <= visibleTaskEnd) {
      const offsetDays = dateDiffInDays(state.timelineStartDate, visibleTaskStart);
      const durationDays = dateDiffInDays(visibleTaskStart, visibleTaskEnd) + 1;
      taskBarElement.style.left = offsetDays * DAY_WIDTH + "px";
      taskBarElement.style.width = durationDays * DAY_WIDTH - 2 + "px";
    }
  }
  function onResizeMouseUp(e) {
    if (!currentResizingTask || !originalTaskDataRef || !initialTaskStart || !initialTaskEnd) return;
    const deltaX = e.clientX - initialMouseX;
    let dayDelta = Math.round(deltaX / DAY_WIDTH);
    let newStartDate = new Date(initialTaskStart);
    let newEndDate = new Date(initialTaskEnd);
    if (resizeType === "left") {
      newStartDate = addDaysToDate(initialTaskStart, dayDelta);
      if (newStartDate > newEndDate) newStartDate = new Date(newEndDate);
    } else {
      newEndDate = addDaysToDate(initialTaskEnd, dayDelta);
      if (newEndDate < newStartDate) newEndDate = new Date(newStartDate);
    }
    if (newStartDate < state.timelineStartDate) newStartDate = new Date(state.timelineStartDate);
    if (newEndDate > state.timelineEndDate) newEndDate = new Date(state.timelineEndDate);
    if (newStartDate > newEndDate) {
      if (resizeType === "left") newStartDate = new Date(newEndDate);
      else newEndDate = new Date(newStartDate);
    }
    const taskIndex = state.tasks.findIndex((t) => t.id === currentResizingTask);
    if (taskIndex !== -1) {
      state.tasks[taskIndex].start = formatDate(newStartDate);
      state.tasks[taskIndex].end = formatDate(newEndDate);
      markDirtyTask(currentResizingTask);
      renderVisibleTasks();
    }
    currentResizingTask = null;
    originalTaskDataRef = null;
    initialTaskStart = null;
    initialTaskEnd = null;
    taskBarElement = null;
    document.removeEventListener("mousemove", onResizeMouseMove);
    document.removeEventListener("mouseup", onResizeMouseUp);
  }
}
var init_resizing = __esm({
  "ts/resizing.ts"() {
    init_config();
    init_utils();
    init_data();
    init_permissions();
    init_render();
    init_constants();
  }
});

// ts/render.ts
function renderAssigneeAvatar(task) {
  if (!task.assigneeMemberId) return "";
  const member = state.projectMembers.find((m) => m.id === task.assigneeMemberId);
  if (!member) return "";
  const initial = member.name.charAt(0).toUpperCase();
  return `<span class="assignee-avatar" style="background:${member.color}" title="${member.name}">${initial}</span>`;
}
function getEffectiveRowHeight() {
  return state.searchQuery ? SEARCH_ROW_HEIGHT : ROW_HEIGHT;
}
function updatePinnedTaskDates() {
  const today = formatDate(/* @__PURE__ */ new Date());
  const defaultValues = getDefaultValues();
  const duration = defaultValues.taskDuration || 1;
  const endDate = formatDate(addDaysToDate(/* @__PURE__ */ new Date(), duration - 1));
  state.tasks.forEach((task) => {
    if (task.pinToToday) {
      task.start = today;
      task.end = endDate;
    }
  });
}
function adjustMobileTimelineRange() {
  if (window.innerWidth > 768 || state.tasks.length === 0) return;
  const range = getTasksDateRange(state.tasks);
  if (!range) return;
  const newStart = new Date(range.start);
  newStart.setDate(newStart.getDate() - 2);
  const newEnd = new Date(range.end);
  newEnd.setDate(newEnd.getDate() + 2);
  state.timelineStartDate = newStart;
  state.timelineEndDate = newEnd;
}
function buildDatesInRange() {
  const start = new Date(state.timelineStartDate);
  const end = new Date(state.timelineEndDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  const dates = [];
  const current = new Date(start);
  while (current <= end) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}
function calculateMonthDayCounts(dates) {
  return dates.reduce((months, date) => {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    months[key] = (months[key] || 0) + 1;
    return months;
  }, {});
}
function renderTimelineHeaders(dates, months) {
  timelineHeaderTop.innerHTML = Object.entries(months).map(([month, count]) => {
    const w = count * DAY_WIDTH;
    return `<div class="timeline-month" style="min-width:${w}px;width:${w}px;border-right:1px solid #ccc;">${month}</div>`;
  }).join("");
  timelineHeaderBottom.innerHTML = dates.map((date) => {
    const weekend = date.getDay() === 0 || date.getDay() === 6 ? " weekend" : "";
    return `<div class="timeline-day${weekend}" style="min-width:${DAY_WIDTH}px;width:${DAY_WIDTH}px;">${date.getDate()}</div>`;
  }).join("");
}
function createGridContainers() {
  timelineGrid.innerHTML = "";
  const gridLayerStyle = {
    position: "absolute",
    top: "0",
    left: "0",
    width: "100%",
    height: "100%"
  };
  timelineGridBackground = createElement({
    tag: "div",
    className: "timeline-grid-background",
    style: { ...gridLayerStyle, zIndex: "-1" }
  });
  timelineGridLines = createElement({
    tag: "div",
    className: "timeline-grid-lines",
    style: { ...gridLayerStyle, zIndex: "0" }
  });
  timelineGrid.appendChild(timelineGridBackground);
  timelineGrid.appendChild(timelineGridLines);
}
function buildFilteredTasksCache(allTasks, tasksMap) {
  if (state.searchQuery && window.__searchEngine) {
    const engine = window.__searchEngine;
    const colorFilter = state.colorFilter.size > 0 ? state.colorFilter : void 0;
    const results = engine.search(state.searchQuery, colorFilter);
    if (state.prioritySortMode === "priority") {
      results.sort((a, b) => b.score - a.score);
    }
    return results.map((r) => r.task);
  }
  let tasks = allTasks;
  if (state.colorFilter.size > 0) {
    const colorSet = state.colorFilter;
    tasks = tasks.filter((t) => {
      const c = (t.color || "").toUpperCase();
      if (colorSet.has(c)) return true;
      if (t.isGroup) {
        return allTasks.some(
          (child) => child.parentId === t.id && colorSet.has((child.color || "").toUpperCase())
        );
      }
      return false;
    });
  }
  return tasks.filter((t) => isTaskEffectivelyVisible(t.id, tasksMap));
}
function renderGantt() {
  if (state.isRendering) {
    console.warn("renderGantt called while already rendering. Aborting.");
    return;
  }
  state.isRendering = true;
  state.renderCallCount++;
  try {
    updatePinnedTaskDates();
    updateAllGroupDates(state.tasks);
    if (state.isTagGroupingActive) {
      state.allTasksReordered = reorderTasksForTagGrouping(state.tasks, state.selectedTagPath);
    } else {
      state.allTasksReordered = applyPinToTopWithChildren(reorderTasksForHierarchy(state.tasks));
    }
    if (state.prioritySortMode === "priority" && !state.isTagGroupingActive) {
      recomputeGlobalPriorities();
      const groups = [];
      const nonGroups = [];
      for (const t of state.allTasksReordered) {
        if (t.isGroup) groups.push(t);
        else nonGroups.push(t);
      }
      nonGroups.sort((a, b) => {
        const scoreA = state.globalPriorityCache.get(a.id) ?? 0;
        const scoreB = state.globalPriorityCache.get(b.id) ?? 0;
        return scoreB - scoreA;
      });
      state.allTasksReordered = [...nonGroups];
    }
    const tasksMap = new Map(state.allTasksReordered.map((t) => [t.id, t]));
    adjustMobileTimelineRange();
    state.datesInRange = buildDatesInRange();
    const months = calculateMonthDayCounts(state.datesInRange);
    renderTimelineHeaders(state.datesInRange, months);
    const timelineWidth = state.datesInRange.length * DAY_WIDTH;
    timelineHeaderBottom.style.width = timelineWidth + "px";
    timelineHeaderTop.style.width = timelineWidth + "px";
    timelineContentWrapper.style.width = timelineWidth + "px";
    state.visibleTasksCache = buildFilteredTasksCache(state.allTasksReordered, tasksMap);
    const totalContentHeight = state.visibleTasksCache.length * getEffectiveRowHeight();
    timelineContentWrapper.style.height = `${totalContentHeight}px`;
    const editorPanel = document.getElementById("editorPanel");
    const aiPanel = document.getElementById("aiPanel");
    if (state.viewMode === "calendar") {
      timelineGrid.innerHTML = "";
      taskListPanel.style.display = "none";
      timelinePanel.style.display = "";
      timelinePanel.style.width = "100%";
      if (editorPanel) editorPanel.style.display = "none";
      if (aiPanel) aiPanel.style.display = "none";
      document.body.classList.remove("editor-mode");
      renderCalendarView();
    } else if (state.viewMode === "editor") {
      timelinePanel.style.display = "none";
      taskListPanel.style.display = "flex";
      if (editorPanel) editorPanel.style.display = "flex";
      if (aiPanel) aiPanel.style.display = "flex";
      document.body.classList.add("editor-mode");
      const savedModelLabel = localStorage.getItem("ai-selected-model-label");
      if (savedModelLabel) {
        const labelEl = document.getElementById("aiModelLabel");
        if (labelEl) labelEl.textContent = savedModelLabel;
      }
      renderVisibleTasks();
      if (!taskListPanel.querySelector(".task-list-resizer")) {
        taskListPanel.appendChild(createElement({ tag: "div", className: "task-list-resizer" }));
      }
      enableTaskListResizing();
      if (aiPanel && !aiPanel.querySelector(".ai-panel-resizer")) {
        aiPanel.appendChild(createElement({ tag: "div", className: "ai-panel-resizer" }));
      }
      const savedAIWidth = localStorage.getItem("ai-panel-width");
      if (savedAIWidth && aiPanel) {
        aiPanel.style.width = savedAIWidth;
        document.documentElement.style.setProperty("--ai-panel-width", savedAIWidth);
      }
      enableAIPanelResizing();
      Promise.resolve().then(() => (init_editorMode(), editorMode_exports)).then((m) => m.onEditorModeEnter());
    } else {
      if (taskListPanel.style.display === "none") {
        taskListPanel.style.display = "flex";
      }
      timelinePanel.style.display = "";
      timelinePanel.style.width = "";
      if (editorPanel) editorPanel.style.display = "none";
      if (aiPanel) aiPanel.style.display = "none";
      document.body.classList.remove("editor-mode");
      createGridContainers();
      renderGridLines(totalContentHeight);
      renderVisibleTasks();
      setupScrollListeners();
      if (!taskListPanel.querySelector(".task-list-resizer")) {
        taskListPanel.appendChild(createElement({ tag: "div", className: "task-list-resizer" }));
      }
      enableTaskListResizing();
    }
    if (isMobile()) {
      refreshMobileEditor();
    }
    if (!isMobile()) {
      refreshEditTaskModal();
    }
  } finally {
    state.isRendering = false;
  }
}
function renderGridLines(totalHeight) {
  if (!timelineGridBackground || !timelineGridLines) return;
  timelineGridBackground.innerHTML = "";
  timelineGridLines.innerHTML = "";
  state.datesInRange.forEach((date, index) => {
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      const weekendBackground = document.createElement("div");
      weekendBackground.className = "timeline-grid-line weekend";
      weekendBackground.style.left = index * DAY_WIDTH + "px";
      weekendBackground.style.width = DAY_WIDTH + "px";
      weekendBackground.style.height = totalHeight ? totalHeight + "px" : "100%";
      timelineGridBackground.appendChild(weekendBackground);
    }
  });
  state.datesInRange.forEach((date, index) => {
    const line = document.createElement("div");
    line.className = "timeline-grid-line";
    line.style.left = index * DAY_WIDTH + "px";
    line.style.height = totalHeight ? totalHeight + "px" : "100%";
    timelineGridLines.appendChild(line);
  });
}
function setupScrollListeners() {
  timelineScrollable.removeEventListener("scroll", handleTimelineScroll);
  taskListScrollable.removeEventListener("scroll", handleTaskListScroll);
  timelineScrollable.addEventListener("scroll", handleTimelineScroll);
  taskListScrollable.addEventListener("scroll", handleTaskListScroll);
}
function handleTimelineScroll() {
  taskListScrollable.scrollTop = timelineScrollable.scrollTop;
  requestAnimationFrame(renderVisibleTasks);
}
function handleTaskListScroll() {
  timelineScrollable.scrollTop = taskListScrollable.scrollTop;
  requestAnimationFrame(renderVisibleTasks);
}
function renderVisibleTasks() {
  if (state.viewMode === "calendar") return;
  const tasksMap = new Map(state.allTasksReordered.map((task) => [task.id, task]));
  const taskListScroll = taskListScrollable.scrollTop;
  const timelineScroll = timelineScrollable.scrollTop;
  const taskListHeight = taskListScrollable.clientHeight;
  const timelineHeight = timelineScrollable.clientHeight;
  const scrollTop = Math.max(taskListScroll, timelineScroll);
  const scrollHeight = Math.max(taskListHeight, timelineHeight);
  const startIndex = Math.floor(scrollTop / getEffectiveRowHeight()) - BUFFER_SIZE;
  const endIndex = Math.ceil((scrollTop + scrollHeight) / getEffectiveRowHeight()) + BUFFER_SIZE;
  state.visibleTasksStartIndex = Math.max(0, startIndex);
  state.visibleTasksEndIndex = Math.min(state.visibleTasksCache.length - 1, endIndex);
  renderTaskListItems(state.visibleTasksCache, state.visibleTasksStartIndex, state.visibleTasksEndIndex, tasksMap);
  renderTaskBars(state.visibleTasksCache, state.visibleTasksStartIndex, state.visibleTasksEndIndex, tasksMap);
  enableTaskSelection();
  addEventListenersToGroupItems();
  addEventListenersToTaskActions();
  addEventListenersToGroupToggleButtons();
  if (state.isTagGroupingActive) {
    enableTagGroupDragAndDrop();
  } else {
    enableTimeLineDragAndDrop();
    enableTaskListDragAndDrop();
  }
  enableTaskBarResizing();
  updateSelectionUI();
}
function renderTaskListItems(visibleTasks, startIndex, endIndex, tasksMap) {
  taskListScrollable.innerHTML = "";
  for (let i = startIndex; i <= endIndex && i < visibleTasks.length; i++) {
    const task = visibleTasks[i];
    const depth = getTaskDepth(task.id, tasksMap);
    const isVirtual = isVirtualTagGroup(task.id);
    const actionButtons = isVirtual ? [] : [
      ...task.isGroup ? [{
        tag: "button",
        className: "task-item-action-btn add-sub-group-btn",
        dataset: { parentId: task.id },
        attrs: { title: "Add Sub-Group" },
        text: "+G"
      }] : [],
      {
        tag: "button",
        className: "task-item-action-btn add-sub-task-btn",
        dataset: { parentId: task.id },
        attrs: { title: "Add Sub-Task" },
        text: "+T"
      }
    ];
    const toggleHtml = task.isGroup ? `<span class="group-toggle">${task.isCollapsed ? "[+]" : "[-]"}</span>` : "";
    const hasSnippet = !!(state.searchQuery && task.description && task.description.toLowerCase().includes(state.searchQuery.toLowerCase()));
    const config = {
      tag: "div",
      className: [
        "task-item",
        task.isGroup ? "task-group" : "",
        isVirtual ? "tag-group-header" : "",
        state.selectedTaskIds.has(task.id) ? "selected" : "",
        !canEditTask(task) && state.currentMember ? "task-readonly" : ""
      ].filter(Boolean).join(" "),
      dataset: { taskId: task.id, taskIndex: i.toString() },
      style: {
        backgroundColor: task.isGroup ? task.color : "#fff",
        height: getEffectiveRowHeight() + "px",
        lineHeight: hasSnippet ? "normal" : getEffectiveRowHeight() + "px",
        paddingLeft: 10 + depth * INDENT_WIDTH + "px",
        paddingTop: hasSnippet ? "4px" : "",
        position: "absolute",
        top: i * getEffectiveRowHeight() + "px",
        width: "100%"
      },
      children: [
        { tag: "div", className: "task-item-actions", children: actionButtons }
      ]
    };
    const el = createElement(config);
    const tagsHtml = task.tags && task.tags.length > 0 ? `<span class="task-item-tags">${renderMiniTagChips(task.tags)}</span>` : "";
    const nameHtml = state.searchQuery ? highlightMatch(task.name, state.searchQuery) : task.name;
    let priorityHtml = "";
    if (state.prioritySortMode === "priority" && !task.isGroup) {
      const score = state.globalPriorityCache.get(task.id);
      if (score !== void 0 && score > 0) {
        priorityHtml = `<span class="task-priority-badge" title="\uC6B0\uC120\uC21C\uC704 \uC810\uC218: ${score.toFixed(1)}">\u2605${score.toFixed(1)}</span>`;
      }
    }
    const assigneeHtml = renderAssigneeAvatar(task);
    const actionsDiv = el.querySelector(".task-item-actions");
    if (actionsDiv) {
      actionsDiv.insertAdjacentHTML("beforebegin", `${toggleHtml}${nameHtml}${tagsHtml}${priorityHtml}${assigneeHtml}`);
    }
    if (hasSnippet) {
      const snippet = getDescriptionSnippet(task.description, state.searchQuery);
      if (snippet && actionsDiv) {
        actionsDiv.insertAdjacentHTML(
          "beforebegin",
          `<div class="search-match-snippet">${snippet}</div>`
        );
      }
    }
    taskListScrollable.appendChild(el);
  }
}
function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
function getTaskBarStyle(task, tasksMap) {
  if (task.isGroup) {
    const groupColor = task.color || "#2196F3";
    return {
      backgroundColor: hexToRgba(groupColor, 0.3),
      borderColor: groupColor
    };
  }
  if (task.parentId) {
    const parentTask = tasksMap.get(task.parentId);
    if (parentTask?.isGroup) {
      const parentColor = parentTask.color || "#2196F3";
      return {
        backgroundColor: state.useGroupColorForChildTasks ? hexToRgba(parentColor, 0.1) : task.color || "#5cb85c",
        borderLeft: `4px solid ${parentColor}`,
        borderRight: "1px solid #ddd",
        borderTop: "1px solid #ddd",
        borderBottom: "1px solid #ddd"
      };
    }
  }
  return { backgroundColor: task.color || "#5cb85c" };
}
function buildGroupToggleConfig(task, leftPx) {
  const groupColor = task.color || "#2196F3";
  const style = {
    position: "absolute",
    left: (leftPx !== void 0 ? leftPx : 10) + "px",
    top: "50%",
    transform: "translateY(-50%)",
    width: "20px",
    height: "20px",
    backgroundColor: groupColor,
    color: "white",
    border: "none",
    borderRadius: "4px",
    fontSize: "12px",
    fontWeight: "bold",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: "1",
    zIndex: "10"
  };
  return {
    tag: "div",
    className: "group-toggle-button",
    text: task.isCollapsed ? "+" : "-",
    style,
    dataset: { taskId: task.id }
  };
}
function calculateBarDimensions(task) {
  if (!task.start || !task.end) return null;
  const taskStart = new Date(task.start);
  const taskEnd = new Date(task.end);
  const visibleStart = taskStart < state.timelineStartDate ? state.timelineStartDate : taskStart;
  const visibleEnd = taskEnd > state.timelineEndDate ? state.timelineEndDate : taskEnd;
  if (visibleStart > visibleEnd) return null;
  return {
    offsetDays: dateDiffInDays(state.timelineStartDate, visibleStart),
    durationDays: dateDiffInDays(visibleStart, visibleEnd) + 1
  };
}
function renderTaskBars(visibleTasks, startIndex, endIndex, tasksMap) {
  timelineGrid.querySelectorAll(".task-bar-container").forEach((c) => c.remove());
  for (let i = startIndex; i <= endIndex && i < visibleTasks.length; i++) {
    const task = visibleTasks[i];
    if (task.isGroup && !isVirtualTagGroup(task.id)) {
      const groupDates = calculateGroupDates(task.id, state.tasks);
      task.start = groupDates.start;
      task.end = groupDates.end;
    }
    const isReadonly = !canEditTask(task) && state.currentMember;
    const containerConfig = {
      tag: "div",
      className: "task-bar-container" + (isReadonly ? " task-readonly" : ""),
      style: { top: `${i * getEffectiveRowHeight()}px`, height: getEffectiveRowHeight() + "px" },
      dataset: { taskId: task.id, taskIndex: i.toString() },
      children: []
    };
    const dims = calculateBarDimensions(task);
    if (dims) {
      const { offsetDays, durationDays } = dims;
      const barClassName = [
        "task-bar",
        task.isGroup ? "task-bar-group" : "",
        isVirtualTagGroup(task.id) ? "tag-group-bar" : "",
        !task.isGroup && task.parentId && tasksMap.get(task.parentId)?.isGroup ? "task-bar-child" : "",
        state.selectedTaskIds.has(task.id) ? "selected" : ""
      ].filter(Boolean).join(" ");
      const barStyle = {
        left: offsetDays * DAY_WIDTH + "px",
        width: durationDays * DAY_WIDTH - 2 + "px",
        ...getTaskBarStyle(task, tasksMap)
      };
      const barChildren = [];
      if (!task.isGroup) {
        barChildren.push(
          { tag: "div", className: "task-bar-resizer left", dataset: { taskId: task.id, type: "left" } },
          { tag: "div", className: "task-bar-resizer right", dataset: { taskId: task.id, type: "right" } }
        );
      }
      const barConfig = {
        tag: "div",
        className: barClassName,
        style: barStyle,
        dataset: { taskId: task.id, taskIndex: i.toString() },
        text: state.taskNameOutsideBar ? void 0 : task.name,
        children: barChildren
      };
      containerConfig.children.push(barConfig);
      if (task.isGroup) {
        containerConfig.children.push(
          buildGroupToggleConfig(task, offsetDays * DAY_WIDTH - 25)
        );
      }
      if (state.taskNameOutsideBar) {
        const labelLeft = offsetDays * DAY_WIDTH + (durationDays * DAY_WIDTH - 2) + 5;
        containerConfig.children.push({
          tag: "div",
          className: "task-bar-label",
          text: task.name,
          style: { position: "absolute", left: labelLeft + "px", top: "50%" }
        });
      }
      if (task.assigneeMemberId && !task.isGroup) {
        const member = state.projectMembers.find((m) => m.id === task.assigneeMemberId);
        if (member) {
          barChildren.push({
            tag: "span",
            className: "task-bar-assignee",
            text: member.name.charAt(0).toUpperCase(),
            style: { background: member.color },
            attrs: { title: member.name }
          });
        }
      }
    } else if (task.isGroup) {
      containerConfig.children.push(buildGroupToggleConfig(task));
    }
    timelineGrid.appendChild(createElement(containerConfig));
  }
  renderBaselineIfExists();
}
function renderBaselineIfExists() {
  if (state.baselineTaskId === null && (state.baselinePosition === null || state.baselinePosition < 0)) return;
  const actualPosition = calculateBaselineVisualPosition(state.tasks);
  if (actualPosition === null || actualPosition < 0) return;
  timelineGrid.appendChild(createElement({
    tag: "div",
    className: "baseline",
    style: { top: `${actualPosition * getEffectiveRowHeight()}px` }
  }));
}
function renderCalendarView() {
  timelineGrid.innerHTML = "";
  timelineGrid.querySelectorAll(".timeline-grid-background, .timeline-grid-lines").forEach((el) => {
    el.remove();
  });
  const tasksByDate = groupTasksByDate(state.visibleTasksCache);
  const calendarContainer = createElement({
    tag: "div",
    className: "calendar-view-container",
    style: {
      position: "relative",
      width: state.datesInRange.length * DAY_WIDTH + "px",
      minHeight: state.calendarViewSettings.columnMinHeight + "px",
      display: "flex",
      flexDirection: "row"
    }
  });
  state.datesInRange.forEach((date, index) => {
    const dateStr = formatDate(date);
    const tasksForDate = tasksByDate[dateStr] || [];
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    const dateColumn = createElement({
      tag: "div",
      className: `calendar-date-column ${isWeekend ? "weekend" : ""}`,
      dataset: { date: dateStr },
      style: {
        position: "absolute",
        left: index * DAY_WIDTH + "px",
        width: DAY_WIDTH + "px",
        minHeight: state.calendarViewSettings.columnMinHeight + "px",
        borderRight: "1px solid #ddd",
        backgroundColor: isWeekend ? "rgba(200, 200, 200, 0.1)" : "transparent",
        padding: "4px 2px",
        boxSizing: "border-box"
      }
    });
    tasksForDate.forEach((task, taskIndex) => {
      const taskCard = createTaskCard(task, taskIndex);
      dateColumn.appendChild(taskCard);
    });
    calendarContainer.appendChild(dateColumn);
  });
  timelineGrid.appendChild(calendarContainer);
  const taskCounts = Object.values(tasksByDate).map((tasks) => tasks.length);
  const maxTasks = taskCounts.length > 0 ? Math.max(...taskCounts) : 0;
  const requiredHeight = Math.max(
    state.calendarViewSettings.columnMinHeight,
    maxTasks * (state.calendarViewSettings.cardHeight + state.calendarViewSettings.cardMargin) + 20
  );
  timelineContentWrapper.style.height = requiredHeight + "px";
  timelineScrollable.scrollTop = 0;
  setupCalendarViewEvents();
}
function groupTasksByDate(tasks) {
  const grouped = {};
  tasks.forEach((task) => {
    if (!task.start || !task.end) return;
    const startDate = new Date(task.start);
    const endDate = new Date(task.end);
    const current = new Date(startDate);
    while (current <= endDate) {
      const dateStr = formatDate(current);
      if (!grouped[dateStr]) {
        grouped[dateStr] = [];
      }
      grouped[dateStr].push(task);
      current.setDate(current.getDate() + 1);
    }
  });
  return grouped;
}
function createTaskCard(task, index) {
  const cardStyle = {
    position: "relative",
    height: state.calendarViewSettings.cardHeight + "px",
    marginBottom: state.calendarViewSettings.cardMargin + "px",
    padding: "4px",
    borderRadius: "4px",
    fontSize: "11px",
    cursor: "pointer",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    boxSizing: "border-box",
    lineHeight: state.calendarViewSettings.cardHeight - 8 + "px"
  };
  if (task.isGroup) {
    cardStyle.backgroundColor = task.color || "#2196F3";
    cardStyle.color = "white";
    cardStyle.fontWeight = "bold";
    cardStyle.border = "1px solid " + (task.color || "#2196F3");
  } else {
    cardStyle.backgroundColor = hexToRgba(task.color || "#5cb85c", 0.3);
    cardStyle.border = "1px solid " + (task.color || "#5cb85c");
    cardStyle.color = "#333";
  }
  const isSelected = state.selectedTaskIds.has(task.id);
  if (isSelected) {
    cardStyle.boxShadow = "0 0 4px rgba(0,0,0,0.5)";
    cardStyle.border = "2px solid #333";
  }
  const el = createElement({
    tag: "div",
    className: `calendar-task-card ${task.isGroup ? "group-card" : "task-card"} ${isSelected ? "selected" : ""}`,
    dataset: { taskId: task.id },
    style: cardStyle,
    text: task.name,
    attrs: { title: task.name + (task.description ? "\n\n" + task.description : "") }
  });
  const avatarHtml = renderAssigneeAvatar(task);
  if (avatarHtml) {
    el.insertAdjacentHTML("beforeend", avatarHtml);
  }
  return el;
}
function setupCalendarViewEvents() {
  const taskCards = document.querySelectorAll(".calendar-task-card");
  taskCards.forEach((card) => {
    card.addEventListener("click", (e) => {
      e.stopPropagation();
      const taskId = card.dataset.taskId;
      if (taskId) {
        selectTask(taskId, e);
      }
    });
    card.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      const taskId = card.dataset.taskId;
      if (taskId && !state.isEditLocked) {
        openEditTaskModal(taskId);
      }
    });
  });
}
function addEventListenersToGroupToggleButtons() {
  const toggleButtons = document.querySelectorAll(".group-toggle-button");
  toggleButtons.forEach((button) => {
    button.removeEventListener("click", groupToggleButtonClickHandler);
    button.addEventListener("click", groupToggleButtonClickHandler);
  });
}
async function groupToggleButtonClickHandler(e) {
  const mouseEvent = e;
  mouseEvent.stopPropagation();
  mouseEvent.preventDefault();
  const taskId = this.dataset.taskId || "";
  if (isVirtualTagGroup(taskId)) {
    const tagPath = taskId.replace("__tag_group_", "");
    state.tagTreeCollapsedState[tagPath] = !state.tagTreeCollapsedState[tagPath];
    renderGantt();
    return;
  }
  const groupTask = state.tasks.find((t) => t.id === taskId);
  if (groupTask && groupTask.isGroup) {
    groupTask.isCollapsed = !groupTask.isCollapsed;
    updateBaselineAfterGroupToggle(state.tasks);
    markDirtyTask(taskId);
    renderGantt();
  }
}
var SEARCH_ROW_HEIGHT, taskListPanel, timelineHeaderTop, timelineHeaderBottom, timelineGrid, taskListScrollable, timelineScrollable, timelineContentWrapper, timelinePanel, timelineGridBackground, timelineGridLines;
var init_render = __esm({
  "ts/render.ts"() {
    init_config();
    init_utils();
    init_data();
    init_tasks();
    init_dragdrop();
    init_resizing();
    init_mobileEditor();
    init_modal();
    init_tagInput();
    init_tagSidebar();
    init_searchEngine();
    init_priority();
    init_permissions();
    SEARCH_ROW_HEIGHT = 56;
    taskListPanel = document.getElementById("taskListPanel");
    timelineHeaderTop = document.getElementById("timelineHeaderTop");
    timelineHeaderBottom = document.getElementById("timelineHeaderBottom");
    timelineGrid = document.getElementById("timelineGrid");
    taskListScrollable = document.getElementById("taskListScrollable");
    timelineScrollable = document.getElementById("timelineScrollable");
    timelineContentWrapper = document.querySelector(".timeline-content-wrapper");
    timelinePanel = document.getElementById("timelinePanel");
    timelineGridBackground = null;
    timelineGridLines = null;
  }
});

// ts/utils.ts
function createElement(config) {
  const el = document.createElement(config.tag);
  if (config.className) el.className = config.className;
  if (config.style) Object.assign(el.style, config.style);
  if (config.attrs) Object.entries(config.attrs).forEach(([k, v]) => el.setAttribute(k, v));
  if (config.dataset) Object.entries(config.dataset).forEach(([k, v]) => {
    el.dataset[k] = v;
  });
  if (config.text) el.textContent = config.text;
  if (config.html) el.innerHTML = config.html;
  if (config.children) config.children.map(createElement).forEach((child) => el.appendChild(child));
  return el;
}
function dateDiffInDays(date1, date2) {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  const diffTime = d2.getTime() - d1.getTime();
  return Math.round(diffTime / (1e3 * 60 * 60 * 24));
}
function addDaysToDate(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function getTodayDate() {
  return /* @__PURE__ */ new Date();
}
function isDateInRange(date, startDate, endDate) {
  return date >= startDate && date <= endDate;
}
function getClosestDateInRange(date, startDate, endDate) {
  if (date < startDate) return new Date(startDate);
  if (date > endDate) return new Date(endDate);
  return new Date(date);
}
function getTasksDateRange(allTasks) {
  const tasksWithDates = allTasks.filter(
    (task) => task.start && task.end && !isNaN(new Date(task.start).getTime()) && !isNaN(new Date(task.end).getTime())
  );
  if (tasksWithDates.length === 0) return null;
  return tasksWithDates.reduce((range, task) => ({
    start: new Date(task.start) < range.start ? new Date(task.start) : range.start,
    end: new Date(task.end) > range.end ? new Date(task.end) : range.end
  }), {
    start: new Date(tasksWithDates[0].start),
    end: new Date(tasksWithDates[0].end)
  });
}
function getTaskDepth(taskId, allTasksMap) {
  let depth = 0;
  let currentId = taskId;
  while (currentId) {
    const currentTask = allTasksMap.get(currentId);
    if (!currentTask || !currentTask.parentId) break;
    depth++;
    currentId = currentTask.parentId;
    if (depth > 20) break;
  }
  return depth;
}
function isTaskEffectivelyVisible(taskId, allTasksMap) {
  let currentId = taskId;
  while (currentId) {
    const task = allTasksMap.get(currentId);
    if (!task) return false;
    if (task.isGroup && task.isCollapsed && task.id !== taskId) {
      return false;
    }
    currentId = task.parentId;
  }
  return true;
}
function reorderTasksForHierarchy(taskArray) {
  if (!taskArray || taskArray.length <= 1) return taskArray;
  const taskMap2 = new Map(
    taskArray.map((task) => [task.id, { ...task, children: [] }])
  );
  const roots = [];
  for (const node of taskMap2.values()) {
    if (node.parentId && taskMap2.has(node.parentId)) {
      const parentNode = taskMap2.get(node.parentId);
      if (parentNode && parentNode.isGroup) {
        parentNode.children.push(node);
      } else {
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  }
  const originalOrderMap = new Map(taskArray.map((task, index) => [task.id, index]));
  const flatList = [];
  function flatten(nodes) {
    if (!nodes || nodes.length === 0) return;
    nodes.sort((a, b) => {
      const orderA = originalOrderMap.get(a.id) ?? Infinity;
      const orderB = originalOrderMap.get(b.id) ?? Infinity;
      return orderA - orderB;
    });
    for (const node of nodes) {
      const originalTask = taskArray.find((t) => t.id === node.id);
      if (originalTask) {
        flatList.push(originalTask);
      }
      if (node.isGroup && node.children.length > 0) {
        flatten(node.children);
      }
    }
  }
  flatten(roots);
  const addedIds = new Set(flatList.map((task) => task.id));
  for (const task of taskArray) {
    if (!addedIds.has(task.id)) {
      flatList.push(task);
    }
  }
  const uniqueIds = /* @__PURE__ */ new Set();
  const uniqueList = flatList.filter((task) => {
    if (uniqueIds.has(task.id)) return false;
    uniqueIds.add(task.id);
    return true;
  });
  return uniqueList;
}
function applyPinToTopWithChildren(taskList) {
  const pinToTopRoots = taskList.filter((t) => t.pinToTop);
  if (pinToTopRoots.length === 0) return taskList;
  const childrenMap = /* @__PURE__ */ new Map();
  for (const task of taskList) {
    if (task.parentId) {
      if (!childrenMap.has(task.parentId)) childrenMap.set(task.parentId, []);
      childrenMap.get(task.parentId).push(task);
    }
  }
  const pinnedIds = /* @__PURE__ */ new Set();
  const pinnedBlocks = [];
  function collectSubtree(task) {
    if (pinnedIds.has(task.id)) return;
    pinnedIds.add(task.id);
    pinnedBlocks.push(task);
    const children = childrenMap.get(task.id);
    if (children) children.forEach((c) => collectSubtree(c));
  }
  pinToTopRoots.forEach((root) => collectSubtree(root));
  const unpinned = taskList.filter((t) => !pinnedIds.has(t.id));
  return [...pinnedBlocks, ...unpinned];
}
function calculateGroupDates(groupId, allTasks) {
  const childTaskDates = allTasks.filter((task) => task.parentId === groupId && !task.isGroup && task.start && task.end).map((task) => ({ start: new Date(task.start), end: new Date(task.end) }));
  const childGroupDates = allTasks.filter((task) => task.parentId === groupId && task.isGroup).map((childGroup) => {
    const dates = calculateGroupDates(childGroup.id, allTasks);
    return { start: new Date(dates.start), end: new Date(dates.end) };
  });
  const allDates = [...childTaskDates, ...childGroupDates];
  if (allDates.length === 0) {
    const group = allTasks.find((task) => task.id === groupId);
    if (group?.start && group?.end) {
      return { start: group.start, end: group.end };
    }
    const defaultValues = getDefaultValues();
    const startDate = defaultValues.useCurrentDateAsDefault ? /* @__PURE__ */ new Date() : new Date(defaultValues.defaultStartDate || /* @__PURE__ */ new Date());
    const endDate = addDaysToDate(startDate, (defaultValues.taskDuration || 1) - 1);
    return { start: formatDate(startDate), end: formatDate(endDate) };
  }
  const { start, end } = allDates.reduce((range, dates) => ({
    start: dates.start < range.start ? dates.start : range.start,
    end: dates.end > range.end ? dates.end : range.end
  }), allDates[0]);
  return { start: formatDate(start), end: formatDate(end) };
}
function updateAllGroupDates(tasksArray) {
  tasksArray.filter((task) => task.isGroup).forEach((group) => {
    const dates = calculateGroupDates(group.id, tasksArray);
    group.start = dates.start;
    group.end = dates.end;
  });
}
function collectDescendantIds3(rootId, allTasks) {
  const ids = /* @__PURE__ */ new Set([rootId]);
  let frontier = [rootId];
  while (frontier.length > 0) {
    const nextFrontier = [];
    for (const id of frontier) {
      allTasks.filter((t) => t.parentId === id && !ids.has(t.id)).forEach((t) => {
        ids.add(t.id);
        nextFrontier.push(t.id);
      });
    }
    frontier = nextFrontier;
  }
  return ids;
}
function moveGroupAndChildren(groupId, daysDelta, allTasks) {
  const idsToMove = collectDescendantIds3(groupId, allTasks);
  allTasks.filter((task) => idsToMove.has(task.id) && task.start && task.end).forEach((task) => {
    task.start = formatDate(addDaysToDate(task.start, daysDelta));
    task.end = formatDate(addDaysToDate(task.end, daysDelta));
  });
}
function saveBaselinePosition() {
  if (state.baselinePosition !== null || state.baselineTaskId !== null) {
    const baselineData = {
      position: state.baselinePosition,
      taskId: state.baselineTaskId
    };
    localStorage.setItem("ganttBaselineData", JSON.stringify(baselineData));
  } else {
    localStorage.removeItem("ganttBaselineData");
  }
}
function setBaselinePosition(position) {
  state.baselinePosition = position;
  saveBaselinePosition();
  renderGantt();
}
function toggleBaselineMode() {
  state.isBaselineMode = !state.isBaselineMode;
  const button = document.getElementById("baselineToggleButton");
  const timelineGrid2 = document.getElementById("timelineGrid");
  if (button) {
    if (state.isBaselineMode) {
      button.classList.add("baseline-mode-active");
      button.textContent = "\uAE30\uC900\uC120 \uC124\uC815 \uC911...";
    } else {
      button.classList.remove("baseline-mode-active");
      button.textContent = "\uAE30\uC900\uC120 \uC124\uC815";
    }
  }
  if (timelineGrid2) {
    if (state.isBaselineMode) {
      timelineGrid2.classList.add("baseline-mode");
    } else {
      timelineGrid2.classList.remove("baseline-mode");
    }
  }
}
function calculateBaselineVisualPosition(allTasks) {
  if (!state.baselineTaskId && (state.baselinePosition === null || state.baselinePosition < 0)) {
    return null;
  }
  const reorderedTasks = applyPinToTopWithChildren(reorderTasksForHierarchy(allTasks));
  const tasksMap = new Map(reorderedTasks.map((task) => [task.id, task]));
  const visibleTasks = reorderedTasks.filter(
    (task) => isTaskEffectivelyVisible(task.id, tasksMap)
  );
  if (state.baselineTaskId) {
    const baselineTaskIndex = visibleTasks.findIndex((task) => task.id === state.baselineTaskId);
    if (baselineTaskIndex !== -1) {
      return baselineTaskIndex;
    }
    const baselineTaskInAllTasks = reorderedTasks.find((task) => task.id === state.baselineTaskId);
    if (baselineTaskInAllTasks) {
      let parentId = baselineTaskInAllTasks.parentId;
      while (parentId) {
        const parentTask = tasksMap.get(parentId);
        if (parentTask && parentTask.isGroup && parentTask.isCollapsed) {
          const parentIndex = visibleTasks.findIndex((task) => task.id === parentId);
          if (parentIndex !== -1) {
            return parentIndex + 1;
          }
        }
        parentId = parentTask?.parentId || null;
      }
    }
    return null;
  } else {
    const storedPosition = state.baselinePosition || 0;
    return Math.min(storedPosition, visibleTasks.length);
  }
}
function updateBaselineAfterGroupToggle(allTasks) {
  if (state.baselineTaskId || state.baselinePosition !== null && state.baselinePosition >= 0) {
    const newPosition = calculateBaselineVisualPosition(allTasks);
    if (newPosition !== null) {
      state.baselinePosition = newPosition;
    } else {
      state.baselineTaskId = null;
      state.baselinePosition = null;
    }
  }
}
function parseYouTubeUrl(url) {
  const patterns = [
    // https://www.youtube.com/watch?v=VIDEO_ID
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
    // https://youtu.be/VIDEO_ID
    /(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{11})/,
    // https://www.youtube.com/embed/VIDEO_ID
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    // https://www.youtube.com/v/VIDEO_ID
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
    // https://www.youtube.com/shorts/VIDEO_ID
    /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    // https://youtube.com/shorts/VIDEO_ID (www 없는 경우)
    /(?:https?:\/\/)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }
  return null;
}
function convertYouTubeLinks(text2) {
  const lines = text2.split("\n");
  const processedLines = lines.map((line) => {
    const trimmedLine = line.trim();
    const videoId = parseYouTubeUrl(trimmedLine);
    if (videoId && trimmedLine.match(/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|youtube\.com\/shorts)/)) {
      return `<div class="youtube-embed-container">
                <iframe
                    src="https://www.youtube.com/embed/${videoId}"
                    frameborder="0"
                    allowfullscreen
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture">
                </iframe>
            </div>`;
    }
    return line;
  });
  return processedLines.join("\n");
}
function generateSlug(name) {
  if (!name) return "untitled";
  return name.toLowerCase().replace(/[^\w\s가-힣ㄱ-ㅎㅏ-ㅣ-]/gu, "").replace(/[\s_]+/g, "-").replace(/-{2,}/g, "-").replace(/^-|-$/g, "") || "untitled";
}
function getTaskDetailUrl(projectId, taskId, taskName) {
  const slug = generateSlug(taskName);
  return `/project/${projectId}/t/${taskId}/${slug}`;
}
function scrollToDate(targetDate) {
  const timelineScrollable2 = document.getElementById("timelineScrollable");
  if (!timelineScrollable2) return;
  if (isDateInRange(targetDate, state.timelineStartDate, state.timelineEndDate)) {
    const daysFromStart = dateDiffInDays(state.timelineStartDate, targetDate);
    const scrollPosition = daysFromStart * DAY_WIDTH;
    const timelinePanelWidth = document.getElementById("timelinePanel").clientWidth;
    const centeredScrollPosition = Math.max(0, scrollPosition - timelinePanelWidth / 2);
    timelineScrollable2.scrollLeft = centeredScrollPosition;
  } else {
    const closestDate = getClosestDateInRange(targetDate, state.timelineStartDate, state.timelineEndDate);
    const daysFromStart = dateDiffInDays(state.timelineStartDate, closestDate);
    const scrollPosition = daysFromStart * DAY_WIDTH;
    const timelinePanelWidth = document.getElementById("timelinePanel").clientWidth;
    const centeredScrollPosition = Math.max(0, scrollPosition - timelinePanelWidth / 2);
    timelineScrollable2.scrollLeft = centeredScrollPosition;
  }
}
var init_utils = __esm({
  "ts/utils.ts"() {
    init_config();
    init_data();
    init_render();
  }
});

// ts/validation.ts
function applyValidationRules(tasksArray, rules) {
  const taskMap2 = new Map(tasksArray.map((t) => [t.id, t]));
  return tasksArray.reduce((result, task) => {
    let current = task;
    let rejected = false;
    for (const rule of rules) {
      if (!rule.test(current, taskMap2)) {
        if (rule.severity === "error") {
          console.warn(`[${rule.name}] ${rule.message}:`, current);
          rejected = true;
          break;
        }
        if (rule.fix) {
          current = rule.fix(current, taskMap2);
        }
      }
    }
    if (!rejected) result.push(current);
    return result;
  }, []);
}
function validateAndCleanupTasks(tasksArray) {
  console.log(`=== \uB370\uC774\uD130 \uAC80\uC99D: ${tasksArray.length}\uAC1C \uC791\uC5C5 ===`);
  const validTasks = applyValidationRules(tasksArray, taskValidationRules);
  console.log(`=== \uAC80\uC99D \uC644\uB8CC: ${validTasks.length}\uAC1C \uC720\uD6A8 ===`);
  return validTasks;
}
var taskValidationRules;
var init_validation = __esm({
  "ts/validation.ts"() {
    init_config();
    init_utils();
    init_data();
    init_render();
    taskValidationRules = [
      {
        name: "required-id",
        test: (t) => Boolean(t.id),
        message: "\uD544\uC218 \uD544\uB4DC \uB204\uB77D: id",
        severity: "error"
      },
      {
        name: "required-name",
        test: (t) => Boolean(t.name),
        message: "\uD544\uC218 \uD544\uB4DC \uB204\uB77D: name",
        severity: "error"
      },
      {
        name: "self-reference",
        test: (t) => t.parentId !== t.id,
        message: "\uC790\uAE30 \uC790\uC2E0\uC744 \uBD80\uBAA8\uB85C \uCC38\uC870",
        severity: "warning",
        fix: (t) => ({ ...t, parentId: null })
      },
      {
        name: "orphan-parent",
        test: (t, ctx) => !t.parentId || (ctx?.has(t.parentId) ?? false),
        message: "\uC874\uC7AC\uD558\uC9C0 \uC54A\uB294 \uBD80\uBAA8 \uCC38\uC870 -> \uCD5C\uC0C1\uC704\uB85C \uC774\uB3D9",
        severity: "warning",
        fix: (t) => ({ ...t, parentId: null })
      },
      {
        name: "non-group-parent",
        test: (t, ctx) => {
          if (!t.parentId) return true;
          const parent = ctx?.get(t.parentId);
          return !parent || parent.isGroup;
        },
        message: "\uBD80\uBAA8\uAC00 \uADF8\uB8F9\uC774 \uC544\uB2D8 -> \uCD5C\uC0C1\uC704\uB85C \uC774\uB3D9",
        severity: "warning",
        fix: (t) => ({ ...t, parentId: null })
      },
      {
        name: "default-isGroup",
        test: (t) => t.isGroup !== void 0,
        message: "isGroup \uAE30\uBCF8\uAC12 \uC124\uC815",
        severity: "warning",
        fix: (t) => ({ ...t, isGroup: t.isGroup ?? false })
      },
      {
        name: "default-isCollapsed",
        test: (t) => !t.isGroup || t.isCollapsed !== void 0,
        message: "isCollapsed \uAE30\uBCF8\uAC12 \uC124\uC815",
        severity: "warning",
        fix: (t) => ({ ...t, isCollapsed: t.isGroup ? t.isCollapsed ?? false : t.isCollapsed })
      },
      {
        name: "default-pinToTop",
        test: (t) => t.pinToTop !== void 0,
        message: "pinToTop \uAE30\uBCF8\uAC12 \uC124\uC815",
        severity: "warning",
        fix: (t) => ({ ...t, pinToTop: t.pinToTop ?? false })
      },
      {
        name: "default-pinToToday",
        test: (t) => t.pinToToday !== void 0,
        message: "pinToToday \uAE30\uBCF8\uAC12 \uC124\uC815",
        severity: "warning",
        fix: (t) => ({ ...t, pinToToday: t.pinToToday ?? false })
      },
      {
        name: "default-tags",
        test: (t) => Array.isArray(t.tags),
        message: "tags \uAE30\uBCF8\uAC12 \uC124\uC815",
        severity: "warning",
        fix: (t) => ({ ...t, tags: [] })
      }
    ];
  }
});

// ts/data.ts
var data_exports = {};
__export(data_exports, {
  addMultipleTasksFromAPI: () => addMultipleTasksFromAPI,
  addTaskFromAPI: () => addTaskFromAPI,
  createTaskOnServer: () => createTaskOnServer,
  flushDirtyOnUnload: () => flushDirtyOnUnload,
  generateUniqueId: () => generateUniqueId2,
  getApiBaseUrl: () => getApiBaseUrl,
  getDefaultValues: () => getDefaultValues,
  getSearchEngine: () => getSearchEngine,
  hasPendingChanges: () => hasPendingChanges,
  isRecentlySaved: () => isRecentlySaved,
  isReorderRecentlySaved: () => isReorderRecentlySaved,
  loadTagWeights: () => loadTagWeights,
  loadTasksOrder: () => loadTasksOrder,
  markDirtyReorder: () => markDirtyReorder,
  markDirtyTask: () => markDirtyTask,
  saveBulk: () => saveBulk,
  saveTagGroupReorder: () => saveTagGroupReorder,
  saveTagWeightsDebounced: () => saveTagWeightsDebounced,
  saveTasksOrder: () => saveTasksOrder,
  setDefaultTaskProperties: () => setDefaultTaskProperties,
  setDefaultValues: () => setDefaultValues,
  snapshotOrder: () => snapshotOrder,
  startAutoBackup: () => startAutoBackup,
  startSessionKeepAlive: () => startSessionKeepAlive,
  updateProjectThumbnail: () => updateProjectThumbnail
});
function getApiBaseUrl() {
  const projectId = postgresApi?.getCurrentProject();
  if (!projectId) {
    console.warn("No project selected. API calls will fail.");
    return "";
  }
  return API_FILES_TEMPLATE.replace("{projectId}", projectId);
}
function getSearchEngine() {
  return searchEngine;
}
function isReorderRecentlySaved() {
  return Date.now() < reorderEchoGuardUntil;
}
function isRecentlySaved(taskId) {
  if (dirtyTasks.has(taskId)) return true;
  const expiry = recentlySavedTaskIds.get(taskId);
  if (!expiry) return false;
  if (Date.now() > expiry) {
    recentlySavedTaskIds.delete(taskId);
    return false;
  }
  return true;
}
function snapshotOrder() {
  previousOrder.clear();
  state.tasks.forEach((task, index) => {
    previousOrder.set(task.id, { sortOrder: index, parentId: task.parentId || null });
  });
}
function hasPendingChanges() {
  return dirtyTasks.size > 0 || dirtyReorder;
}
function markDirtyTask(taskId) {
  dirtyTasks.add(taskId);
  if (saveTaskTimer) clearTimeout(saveTaskTimer);
  saveTaskTimer = setTimeout(() => {
    flushDirtyTasks();
  }, SAVE_DEBOUNCE_MS);
  pendingRecallUpdates.add(taskId);
  if (recallUpdateTimer) clearTimeout(recallUpdateTimer);
  recallUpdateTimer = setTimeout(() => {
    for (const id of pendingRecallUpdates) {
      const task = state.tasks.find((t) => t.id === id);
      if (task) updateTaskInIndex(task);
    }
    pendingRecallUpdates.clear();
    scheduleRecallSave();
  }, 2e3);
}
function markDirtyReorder() {
  dirtyReorder = true;
  if (reorderTimer) clearTimeout(reorderTimer);
  reorderTimer = setTimeout(() => {
    flushReorder();
  }, SAVE_DEBOUNCE_MS);
}
async function flushDirtyTasks() {
  if (dirtyTasks.size === 0) return;
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) return;
  const taskIds = Array.from(dirtyTasks);
  dirtyTasks.clear();
  taskIds.forEach((id) => recentlySavedTaskIds.set(id, Date.now() + SELF_ECHO_GUARD_MS));
  if (taskIds.length > 10) {
    await saveBulk();
    return;
  }
  const e2e = isE2EEnabled() && isInitialized();
  const promises = taskIds.map(async (taskId) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    try {
      let payload = {
        name: task.name,
        isGroup: task.isGroup,
        parentId: task.parentId,
        color: task.color,
        isCollapsed: task.isCollapsed,
        start: task.start,
        end: task.end,
        description: task.description,
        pinToToday: task.pinToToday,
        pinToTop: task.pinToTop,
        tags: task.tags || [],
        tagPriorities: task.tagPriorities || {},
        assigneeMemberId: task.assigneeMemberId ?? null
      };
      if (e2e) {
        payload = await encryptPatchPayload(payload);
      }
      const response = await fetch(`${apiUrl}/items/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        console.error(`PATCH failed for ${taskId}: ${response.status}`);
        recentlySavedTaskIds.delete(taskId);
        dirtyTasks.add(taskId);
      }
    } catch (error) {
      console.error(`PATCH error for ${taskId}:`, error);
      dirtyTasks.add(taskId);
    }
  });
  await Promise.all(promises);
  if (shouldCreateBackup()) {
    createBackup();
  }
}
async function flushReorder() {
  if (!dirtyReorder) return;
  dirtyReorder = false;
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) return;
  const changedItems = [];
  state.tasks.forEach((task, index) => {
    const prev = previousOrder.get(task.id);
    if (!prev || prev.sortOrder !== index || prev.parentId !== (task.parentId || null)) {
      changedItems.push({
        id: task.id,
        sort_order: index,
        parent_id: task.parentId || null
      });
    }
  });
  if (changedItems.length === 0) return;
  reorderEchoGuardUntil = Date.now() + SELF_ECHO_GUARD_MS;
  try {
    const response = await fetch(`${apiUrl}/items/reorder`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changedItems)
    });
    if (response.ok) {
      snapshotOrder();
      reorderEchoGuardUntil = Date.now() + SELF_ECHO_GUARD_MS;
    } else {
      console.error(`Reorder failed: ${response.status}`);
      dirtyReorder = true;
    }
  } catch (error) {
    console.error("Reorder error:", error);
    dirtyReorder = true;
  }
}
async function createTaskOnServer(task, sortOrder) {
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) return false;
  try {
    let payload = {
      id: task.id,
      name: task.name,
      isGroup: task.isGroup || false,
      parentId: task.parentId || null,
      color: task.color,
      isCollapsed: task.isCollapsed || false,
      start: task.start,
      end: task.end,
      description: task.description || "",
      pinToToday: task.pinToToday || false,
      pinToTop: task.pinToTop || false,
      tags: task.tags || [],
      sortOrder,
      assigneeMemberId: task.assigneeMemberId ?? null
    };
    if (isE2EEnabled() && isInitialized()) {
      const encrypted = await encryptTask(task);
      payload = { ...encrypted, sortOrder };
    }
    const response = await fetch(`${apiUrl}/items/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      console.error(`Create task failed: ${response.status}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Create task error:", error);
    return false;
  }
}
function flushDirtyOnUnload() {
  if (dirtyTasks.size === 0 && !dirtyReorder) return;
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) return;
  navigator.sendBeacon && navigator.sendBeacon(
    `${apiUrl}/items`,
    JSON.stringify(state.tasks)
  );
}
async function saveBulk() {
  try {
    const apiUrl = getApiBaseUrl();
    if (!apiUrl) {
      console.warn("No project selected. Cannot save tasks.");
      return;
    }
    let payload = state.tasks;
    if (isE2EEnabled() && isInitialized()) {
      payload = await Promise.all(state.tasks.map((t) => encryptTask(t)));
    }
    const response = await fetch(`${apiUrl}/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`API Error: ${response.status} ${response.statusText}. Server response: ${errorText}`);
      throw new Error(`Failed to save tasks: ${response.status} ${response.statusText}. Server: ${errorText}`);
    }
    snapshotOrder();
    dirtyTasks.clear();
    dirtyReorder = false;
    if (window.innerWidth > MOBILE_BREAKPOINT) {
      const projectId = postgresApi?.getCurrentProject();
      if (projectId) {
        localStorage.setItem(lsKeyTimelineStart(projectId), state.timelineStartDate.toISOString().split("T")[0]);
        localStorage.setItem(lsKeyTimelineEnd(projectId), state.timelineEndDate.toISOString().split("T")[0]);
      }
    }
    if (shouldCreateBackup()) {
      createBackup();
    }
  } catch (error) {
    console.error("Error saving tasks to API (in catch block):", error);
    throw error;
  }
}
async function saveTasksOrder() {
  await saveBulk();
}
async function updateProjectThumbnail(projectId, thumbnailUrl) {
  console.log("[Thumbnail] Updating thumbnail for project:", projectId);
  console.log("[Thumbnail] Thumbnail URL:", thumbnailUrl);
  try {
    const response = await fetch(`/api/projects/${projectId}/thumbnail`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ thumbnail_url: thumbnailUrl })
    });
    const result = await response.json();
    console.log("[Thumbnail] Server response:", result);
    if (!response.ok) {
      console.error("[Thumbnail] Failed to update:", response.status, result);
    } else {
      console.log("[Thumbnail] Successfully updated!");
    }
  } catch (error) {
    console.error("[Thumbnail] Error:", error);
  }
}
function startSessionKeepAlive() {
  const pingServer = async () => {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) return;
    try {
      const apiUrl = getApiBaseUrl();
      if (apiUrl) {
        const response = await fetch(`${apiUrl}/items`, { method: "HEAD" });
        if (response.ok) {
          console.log("[KeepAlive] \uC138\uC158 \uC720\uC9C0 \uD551 \uC131\uACF5");
        } else {
          console.warn("[KeepAlive] \uC138\uC158 \uC720\uC9C0 \uD551 \uC2E4\uD328 status:", response.status);
        }
      }
    } catch (error) {
      console.warn("[KeepAlive] \uC138\uC158 \uC720\uC9C0 \uD551 \uC5D0\uB7EC:", error);
    }
  };
  console.log("[KeepAlive] \uC138\uC158 \uC720\uC9C0 \uAE30\uB2A5\uC774 \uC2DC\uC791\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
  setInterval(pingServer, KEEP_ALIVE_INTERVAL_MS);
  window.addEventListener("online", () => {
    console.log("[KeepAlive] \uC778\uD130\uB137 \uC7AC\uC5F0\uACB0 \uAC10\uC9C0! \uC989\uC2DC \uC11C\uBC84 \uD551\uC744 \uBCF4\uB0C5\uB2C8\uB2E4.");
    pingServer();
  });
}
async function loadTasksOrder() {
  try {
    const apiUrl2 = getApiBaseUrl();
    if (!apiUrl2) {
      console.warn("No project selected. Cannot load tasks.");
      state.tasks = [];
      return;
    }
    const response = await fetch(`${apiUrl2}/items`, { cache: "no-store" });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to load tasks: ${response.status} ${response.statusText}. Server: ${errorText}`);
    }
    let loadedTasks = await response.json();
    if (isE2EEnabled() && isInitialized() && Array.isArray(loadedTasks) && loadedTasks.length > 0 && loadedTasks[0].encryptedName) {
      loadedTasks = await decryptTasks(loadedTasks);
    }
    if (Array.isArray(loadedTasks)) {
      const originalLength = loadedTasks.length;
      state.tasks = validateAndCleanupTasks(loadedTasks);
      if (state.tasks.length !== originalLength || state.tasks.some((task, index) => loadedTasks[index] && task.parentId !== loadedTasks[index].parentId)) {
        console.log("\uB370\uC774\uD130 \uC624\uB958\uAC00 \uAC10\uC9C0\uB418\uACE0 \uC218\uC815\uB428, \uC218\uC815\uB41C \uBC84\uC804 \uC800\uC7A5 \uC911...");
        setTimeout(() => saveBulk(), 1e3);
      }
    } else {
      console.warn("\uB85C\uB4DC\uB41C \uB370\uC774\uD130\uAC00 \uBC30\uC5F4\uC774 \uC544\uB2D8. \uBE48 \uC791\uC5C5 \uBAA9\uB85D \uC0AC\uC6A9.", loadedTasks);
      state.tasks = [];
    }
  } catch (error) {
    console.error("API\uC5D0\uC11C \uC791\uC5C5 \uB85C\uB4DC \uC624\uB958:", error);
    if (error.message.includes("401") || error.message.includes("Unauthorized")) {
      throw error;
    }
    if (!error.message.includes("404")) {
    }
    state.tasks = [];
  }
  searchEngine.build(state.tasks);
  snapshotOrder();
  const projectId = postgresApi?.getCurrentProject() || "gantt";
  const savedTimelineStart = localStorage.getItem(lsKeyTimelineStart(projectId));
  const savedTimelineEnd = localStorage.getItem(lsKeyTimelineEnd(projectId));
  if (savedTimelineStart) {
    state.timelineStartDate = new Date(savedTimelineStart);
    const startDateInput = document.getElementById("startDateInput");
    if (startDateInput) {
      startDateInput.value = savedTimelineStart;
    }
  }
  if (savedTimelineEnd) {
    state.timelineEndDate = new Date(savedTimelineEnd);
    const endDateInput = document.getElementById("endDateInput");
    if (endDateInput) {
      endDateInput.value = savedTimelineEnd;
    }
  }
  document.dispatchEvent(new CustomEvent("timeline-dates-restored"));
  await loadTagWeights();
  const apiUrl = getApiBaseUrl();
  if (apiUrl) {
    loadContextRecallData(apiUrl).then(() => {
      initContextRecall(state.tasks);
      buildCooccurrenceMatrix();
    }).catch((err) => {
      console.warn("[Data] Context recall load failed:", err);
      initContextRecall(state.tasks);
      buildCooccurrenceMatrix();
    });
  } else {
    initContextRecall(state.tasks);
    buildCooccurrenceMatrix();
  }
}
function setDefaultTaskProperties() {
  state.tasks = state.tasks.map((task) => ({
    ...task,
    isCollapsed: task.isGroup ? task.isCollapsed ?? false : task.isCollapsed,
    isGroup: task.isGroup ?? !(task.start && task.end)
  }));
}
function generateUniqueId2() {
  return "task_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
}
function getDefaultValues() {
  const storedValues = localStorage.getItem(LS_KEY_DEFAULT_VALUES);
  if (storedValues) {
    const parsed = JSON.parse(storedValues);
    return {
      taskDuration: parsed.taskDuration || 1,
      taskColor: parsed.taskColor || "#C7C7C7",
      groupColor: parsed.groupColor || "#2196F3",
      useCurrentDateAsDefault: parsed.useCurrentDateAsDefault !== void 0 ? parsed.useCurrentDateAsDefault : true,
      defaultStartDate: parsed.defaultStartDate,
      dayWidth: parsed.dayWidth || 40
    };
  }
  return initialDefaultValues;
}
function setDefaultValues(newValues) {
  localStorage.setItem(LS_KEY_DEFAULT_VALUES, JSON.stringify(newValues));
}
async function createBackup() {
  const projectId = postgresApi?.getCurrentProject();
  if (!projectId) return;
  try {
    const response = await fetch(`/api/projects/${projectId}/backups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state.tasks)
    });
    if (!response.ok) {
      throw new Error(`Backup failed: ${response.status} ${response.statusText}`);
    }
    console.log(`\uBC31\uC5C5 \uC0DD\uC131 \uC131\uACF5: ${projectId}`);
    localStorage.setItem(`lastBackupTime_${projectId}`, (/* @__PURE__ */ new Date()).toISOString());
  } catch (error) {
    console.error("\uBC31\uC5C5 \uC0DD\uC131 \uC2E4\uD328:", error);
  }
}
function shouldCreateBackup() {
  const projectId = postgresApi?.getCurrentProject() || "gantt";
  const lastBackupTime = localStorage.getItem(`lastBackupTime_${projectId}`);
  if (!lastBackupTime) return true;
  const lastBackup = new Date(lastBackupTime);
  const now = /* @__PURE__ */ new Date();
  return now.getTime() - lastBackup.getTime() >= BACKUP_INTERVAL_MS;
}
function startAutoBackup() {
  if (shouldCreateBackup()) {
    createBackup();
  }
  setInterval(() => {
    if (shouldCreateBackup()) {
      createBackup();
    }
  }, BACKUP_CHECK_INTERVAL_MS);
  console.log("\uC790\uB3D9 \uBC31\uC5C5 \uC2DC\uC2A4\uD15C \uC2DC\uC791 - 30\uBD84\uB9C8\uB2E4 \uD655\uC778\uD558\uACE0 8\uC2DC\uAC04\uC774 \uC9C0\uB0AC\uC73C\uBA74 \uBC31\uC5C5");
}
async function addTaskFromAPI(taskData) {
  try {
    const defaultValues = getDefaultValues();
    if (!taskData.name || !taskData.name.trim()) {
      return { success: false, message: "\uC791\uC5C5 \uC774\uB984\uC740 \uD544\uC218\uC785\uB2C8\uB2E4" };
    }
    const newTask = {
      id: taskData.id || generateUniqueId2(),
      name: taskData.name.trim(),
      isGroup: taskData.isGroup || false,
      parentId: taskData.parentId || null,
      color: taskData.color || (taskData.isGroup ? defaultValues.groupColor : defaultValues.taskColor),
      description: taskData.description || "",
      tags: taskData.tags || []
    };
    if (!newTask.isGroup) {
      if (taskData.start && taskData.end) {
        newTask.start = taskData.start;
        newTask.end = taskData.end;
      } else {
        const startDate2 = defaultValues.useCurrentDateAsDefault ? /* @__PURE__ */ new Date() : new Date(defaultValues.defaultStartDate || /* @__PURE__ */ new Date());
        const endDate2 = new Date(startDate2);
        endDate2.setDate(endDate2.getDate() + (defaultValues.taskDuration - 1));
        newTask.start = formatDate(startDate2);
        newTask.end = formatDate(endDate2);
      }
      const startDate = new Date(newTask.start);
      const endDate = new Date(newTask.end);
      if (startDate > endDate) {
        return { success: false, message: "\uC885\uB8CC\uC77C\uC740 \uC2DC\uC791\uC77C \uC774\uD6C4\uC5EC\uC57C \uD569\uB2C8\uB2E4" };
      }
    } else {
      newTask.isCollapsed = taskData.isCollapsed !== void 0 ? taskData.isCollapsed : false;
    }
    if (newTask.parentId) {
      const parent = state.tasks.find((t) => t.id === newTask.parentId);
      if (!parent) {
        return { success: false, message: `ID '${newTask.parentId}'\uC778 \uBD80\uBAA8 \uC791\uC5C5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC74C` };
      }
      if (!parent.isGroup) {
        return { success: false, message: "\uBD80\uBAA8\uB294 \uADF8\uB8F9\uC774\uC5B4\uC57C \uD569\uB2C8\uB2E4" };
      }
    }
    if (state.tasks.find((t) => t.id === newTask.id)) {
      return { success: false, message: `ID '${newTask.id}'\uC778 \uC791\uC5C5\uC774 \uC774\uBBF8 \uC874\uC7AC\uD569\uB2C8\uB2E4` };
    }
    state.tasks.push(newTask);
    searchEngine.updateTask(newTask);
    await createTaskOnServer(newTask, state.tasks.length - 1);
    markDirtyReorder();
    renderGantt();
    return {
      success: true,
      message: `${newTask.isGroup ? "\uADF8\uB8F9" : "\uC791\uC5C5"} '${newTask.name}' \uCD94\uAC00 \uC131\uACF5`,
      taskId: newTask.id
    };
  } catch (error) {
    console.error("API\uB97C \uD1B5\uD55C \uC791\uC5C5 \uCD94\uAC00 \uC624\uB958:", error);
    return {
      success: false,
      message: `\uC791\uC5C5 \uCD94\uAC00 \uC624\uB958: ${error.message}`
    };
  }
}
async function addMultipleTasksFromAPI(tasksData) {
  const results = [];
  let successCount = 0;
  for (const taskData of tasksData) {
    const result = await addTaskFromAPI(taskData);
    results.push(result);
    if (result.success) successCount++;
  }
  return {
    success: successCount === tasksData.length,
    message: `${successCount}/${tasksData.length}\uAC1C \uC791\uC5C5 \uCD94\uAC00 \uC131\uACF5`,
    results
  };
}
async function loadTagWeights() {
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) return;
  try {
    const response = await fetch(`${apiUrl}/tag-weights`);
    if (response.ok) {
      const data = await response.json();
      if (data.encrypted && isE2EEnabled() && isInitialized()) {
        state.tagWeights = await decryptTagWeights(data.encrypted);
      } else if (Array.isArray(data)) {
        state.tagWeights = {};
        for (const w of data) {
          state.tagWeights[w.tagPath] = w.weight;
        }
      } else {
        state.tagWeights = {};
      }
      recomputeGlobalPriorities();
    }
  } catch (error) {
    console.error("Failed to load tag weights:", error);
  }
}
function saveTagWeightsDebounced() {
  if (tagWeightSaveTimer) clearTimeout(tagWeightSaveTimer);
  tagWeightSaveTimer = setTimeout(async () => {
    const apiUrl = getApiBaseUrl();
    if (!apiUrl) return;
    const e2e = isE2EEnabled() && isInitialized();
    try {
      if (e2e) {
        const encrypted = await encryptTagWeights(state.tagWeights);
        await fetch(`${apiUrl}/tag-weights`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ encrypted })
        });
      } else {
        const payload = Object.entries(state.tagWeights).map(([tagPath, weight]) => ({
          tagPath,
          weight
        }));
        await fetch(`${apiUrl}/tag-weights`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      }
    } catch (error) {
      console.error("Failed to save tag weights:", error);
    }
  }, TAG_WEIGHT_SAVE_DEBOUNCE_MS);
}
async function saveTagGroupReorder(tagPath, orderedTaskIds) {
  orderedTaskIds.forEach((taskId, index) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (task) {
      if (!task.tagPriorities) task.tagPriorities = {};
      task.tagPriorities[tagPath] = index;
    }
  });
  recomputeGlobalPriorities();
  if (isE2EEnabled() && isInitialized()) {
    orderedTaskIds.forEach((taskId) => markDirtyTask(taskId));
    return;
  }
  const apiUrl = getApiBaseUrl();
  if (!apiUrl) return;
  try {
    await fetch(`${apiUrl}/items/reorder-tag-group`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tagPath, orderedTaskIds })
    });
  } catch (error) {
    console.error("Tag group reorder failed:", error);
  }
}
var searchEngine, dirtyTasks, dirtyReorder, saveTaskTimer, reorderTimer, previousOrder, recallUpdateTimer, pendingRecallUpdates, recentlySavedTaskIds, SELF_ECHO_GUARD_MS, reorderEchoGuardUntil, initialDefaultValues, tagWeightSaveTimer;
var init_data = __esm({
  "ts/data.ts"() {
    init_config();
    init_utils();
    init_render();
    init_postgresApi();
    init_validation();
    init_searchEngine();
    init_constants();
    init_priority();
    init_contextRecall();
    init_crypto();
    searchEngine = new TaskSearchEngine();
    window.__searchEngine = searchEngine;
    dirtyTasks = /* @__PURE__ */ new Set();
    dirtyReorder = false;
    saveTaskTimer = null;
    reorderTimer = null;
    previousOrder = /* @__PURE__ */ new Map();
    recallUpdateTimer = null;
    pendingRecallUpdates = /* @__PURE__ */ new Set();
    recentlySavedTaskIds = /* @__PURE__ */ new Map();
    SELF_ECHO_GUARD_MS = 3e3;
    reorderEchoGuardUntil = 0;
    initialDefaultValues = {
      taskDuration: 1,
      // 기본 작업 기간 (1일)
      taskColor: "#C7C7C7",
      // 작업 기본 색상 (녹색)
      groupColor: "#2196F3",
      // 그룹 기본 색상 (파란색)
      useCurrentDateAsDefault: true,
      // 오늘 날짜를 기본값으로 사용
      dayWidth: 40
      // 타임라인 날짜 칸 너비 (픽셀)
    };
    if (!localStorage.getItem(LS_KEY_DEFAULT_VALUES)) {
      setDefaultValues(initialDefaultValues);
    }
    window.addEventListener("beforeunload", () => {
      flushDirtyOnUnload();
      if (shouldCreateBackup()) {
        const projectId = postgresApi?.getCurrentProject();
        if (projectId && navigator.sendBeacon) {
          navigator.sendBeacon(
            `/api/projects/${projectId}/backups`,
            new Blob([JSON.stringify(state.tasks)], { type: "application/json" })
          );
        }
      }
    });
    if (typeof window !== "undefined") {
      window.ganttAPI = {
        addTask: addTaskFromAPI,
        addMultipleTasks: addMultipleTasksFromAPI,
        getTasks: () => state.tasks,
        getTask: (id) => state.tasks.find((t) => t.id === id),
        refresh: () => renderGantt()
      };
    }
    tagWeightSaveTimer = null;
    if (typeof window !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startAutoBackup);
      } else {
        startAutoBackup();
      }
    }
  }
});

// ts/mobileEditor.ts
function updateMobileBackBar() {
  const bar = document.getElementById("mobileRecallBackBar");
  const label = document.getElementById("mobileRecallBackLabel");
  if (!bar) return;
  if (recallNavStack2.length > 0) {
    bar.style.display = "";
    const prevId = recallNavStack2[recallNavStack2.length - 1];
    const prevTask = state.tasks.find((t) => t.id === prevId);
    if (label) label.textContent = prevTask ? prevTask.name : "\uC774\uC804 \uC791\uC5C5";
  } else {
    bar.style.display = "none";
  }
}
function isMobile() {
  return window.innerWidth <= MOBILE_BREAKPOINT;
}
function closeSidebar() {
  const sidebar = document.getElementById("mobileSidebar");
  const backdrop = document.getElementById("mobileSidebarBackdrop");
  sidebar?.classList.remove("open");
  backdrop?.classList.remove("active");
  isSidebarOpen = false;
}
function renderSidebarList() {
  const listContainer = document.getElementById("mobileSidebarList");
  if (!listContainer) return;
  listContainer.innerHTML = "";
  updateMobileSelectHeader();
  if (mobileSearchQuery) {
    const engine = getSearchEngine();
    const colorFilter = mobileColorFilter.size > 0 ? mobileColorFilter : void 0;
    const results = engine.search(mobileSearchQuery, colorFilter);
    if (mobilePrioritySortActive) {
      results.sort((a, b) => b.score - a.score);
    }
    results.forEach((result) => {
      const task = result.task;
      const isSelected = isMobileSelectMode ? state.selectedTaskIds.has(task.id) : task.id === currentEditingTaskId;
      const item = document.createElement("div");
      item.className = `mobile-sidebar-item${task.isGroup ? " is-group" : ""}${isSelected ? " selected" : ""}`;
      item.dataset.taskId = task.id;
      item.style.paddingLeft = "12px";
      const dot = document.createElement("span");
      dot.className = "item-color-dot";
      dot.style.backgroundColor = task.color || "#ccc";
      item.appendChild(dot);
      const content = document.createElement("div");
      content.className = "mobile-sidebar-item-content";
      const nameEl = document.createElement("span");
      nameEl.className = "item-name";
      nameEl.innerHTML = highlightMatch(task.name, mobileSearchQuery);
      content.appendChild(nameEl);
      if (task.description && task.description.toLowerCase().includes(mobileSearchQuery.toLowerCase())) {
        const snippetEl = document.createElement("div");
        snippetEl.className = "search-match-snippet";
        snippetEl.innerHTML = getDescriptionSnippet(task.description, mobileSearchQuery);
        content.appendChild(snippetEl);
      }
      item.appendChild(content);
      item.addEventListener("click", () => {
        if (isMobileSelectMode) {
          toggleMobileSelection(task.id);
        } else {
          handleSidebarItemClick(task.id);
        }
      });
      listContainer.appendChild(item);
    });
    return;
  }
  if (mobilePrioritySortActive && !mobileSearchQuery) {
    recomputeGlobalPriorities();
    let filtered = state.tasks.filter((t) => !t.isGroup);
    if (mobileTagFilter) {
      filtered = filtered.filter(
        (t) => t.tags?.some((tag) => tag === mobileTagFilter || tag.startsWith(mobileTagFilter + "/"))
      );
    }
    if (mobileColorFilter.size > 0) {
      filtered = filtered.filter((t) => mobileColorFilter.has((t.color || "").toUpperCase()));
    }
    filtered.sort((a, b) => {
      const sa = state.globalPriorityCache.get(a.id) ?? 0;
      const sb = state.globalPriorityCache.get(b.id) ?? 0;
      return sb - sa;
    });
    for (const task of filtered) {
      const isSelected = isMobileSelectMode ? state.selectedTaskIds.has(task.id) : task.id === currentEditingTaskId;
      const item = document.createElement("div");
      item.className = `mobile-sidebar-item${isSelected ? " selected" : ""}`;
      item.dataset.taskId = task.id;
      item.style.paddingLeft = "12px";
      const dot = document.createElement("span");
      dot.className = "item-color-dot";
      dot.style.backgroundColor = task.color || "#ccc";
      item.appendChild(dot);
      const content = document.createElement("div");
      content.className = "mobile-sidebar-item-content";
      const nameEl = document.createElement("span");
      nameEl.className = "item-name";
      nameEl.textContent = task.name;
      content.appendChild(nameEl);
      const score = state.globalPriorityCache.get(task.id);
      if (score !== void 0 && score > 0) {
        const badge = document.createElement("span");
        badge.className = "mobile-priority-badge";
        badge.textContent = `\u2605${score.toFixed(1)}`;
        content.appendChild(badge);
      }
      item.appendChild(content);
      item.addEventListener("click", () => {
        if (isMobileSelectMode) {
          toggleMobileSelection(task.id);
        } else {
          handleSidebarItemClick(task.id);
        }
      });
      listContainer.appendChild(item);
    }
    return;
  }
  if (mobileReorderMode && mobileReorderTag) {
    const tag = mobileReorderTag;
    const tagTasks = state.tasks.filter(
      (t) => !t.isGroup && t.tags?.some((tt) => tt === tag || tt.startsWith(tag + "/"))
    );
    tagTasks.sort((a, b) => {
      const rA = a.tagPriorities?.[tag] ?? Infinity;
      const rB = b.tagPriorities?.[tag] ?? Infinity;
      return rA - rB;
    });
    tagTasks.forEach((task, index) => {
      const item = document.createElement("div");
      item.className = "mobile-sidebar-item mobile-reorder-item";
      item.dataset.taskId = task.id;
      const grip = document.createElement("span");
      grip.className = "mobile-reorder-grip";
      grip.textContent = "\u2261";
      item.appendChild(grip);
      const rankEl = document.createElement("span");
      rankEl.className = "mobile-reorder-rank";
      rankEl.textContent = `#${index + 1}`;
      item.appendChild(rankEl);
      const dot = document.createElement("span");
      dot.className = "item-color-dot";
      dot.style.backgroundColor = task.color || "#ccc";
      item.appendChild(dot);
      const nameEl = document.createElement("span");
      nameEl.className = "item-name";
      nameEl.style.flex = "1";
      nameEl.textContent = task.name;
      item.appendChild(nameEl);
      if (index > 0) {
        const upBtn = document.createElement("button");
        upBtn.className = "mobile-reorder-arrow";
        upBtn.textContent = "\u25B2";
        upBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          swapReorderTasks(tag, tagTasks, index, index - 1);
        });
        item.appendChild(upBtn);
      }
      if (index < tagTasks.length - 1) {
        const downBtn = document.createElement("button");
        downBtn.className = "mobile-reorder-arrow";
        downBtn.textContent = "\u25BC";
        downBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          swapReorderTasks(tag, tagTasks, index, index + 1);
        });
        item.appendChild(downBtn);
      }
      item.addEventListener("click", () => handleSidebarItemClick(task.id));
      listContainer.appendChild(item);
    });
    return;
  }
  const orderedTasks = applyPinToTopWithChildren(reorderTasksForHierarchy(state.tasks));
  const tasksMap = new Map(state.tasks.map((t) => [t.id, t]));
  orderedTasks.forEach((task) => {
    if (!isTaskEffectivelyVisible(task.id, tasksMap)) return;
    if (mobileTagFilter) {
      if (task.isGroup) {
        const hasMatchingChild = state.tasks.some(
          (t) => t.parentId === task.id && t.tags?.some((tag) => tag === mobileTagFilter || tag.startsWith(mobileTagFilter + "/"))
        );
        if (!hasMatchingChild && !task.tags?.some(
          (tag) => tag === mobileTagFilter || tag.startsWith(mobileTagFilter + "/")
        )) return;
      } else {
        if (!task.tags?.some(
          (tag) => tag === mobileTagFilter || tag.startsWith(mobileTagFilter + "/")
        )) return;
      }
    }
    if (mobileColorFilter.size > 0) {
      const c = (task.color || "").toUpperCase();
      if (!mobileColorFilter.has(c)) {
        if (task.isGroup) {
          const hasMatchingChild = state.tasks.some(
            (t) => t.parentId === task.id && mobileColorFilter.has((t.color || "").toUpperCase())
          );
          if (!hasMatchingChild) return;
        } else {
          return;
        }
      }
    }
    const depth = getTaskDepth(task.id, tasksMap);
    const isSelected = isMobileSelectMode ? state.selectedTaskIds.has(task.id) : task.id === currentEditingTaskId;
    const item = document.createElement("div");
    item.className = `mobile-sidebar-item${task.isGroup ? " is-group" : ""}${isSelected ? " selected" : ""}`;
    item.dataset.taskId = task.id;
    item.style.paddingLeft = 12 + depth * 16 + "px";
    if (isMobileSelectMode) {
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "mobile-select-checkbox";
      checkbox.checked = state.selectedTaskIds.has(task.id);
      checkbox.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleMobileSelection(task.id);
      });
      item.appendChild(checkbox);
    }
    if (task.isGroup) {
      const toggle = document.createElement("span");
      toggle.className = "group-toggle";
      toggle.textContent = task.isCollapsed ? "\u25B6" : "\u25BC";
      toggle.addEventListener("click", async (e) => {
        e.stopPropagation();
        task.isCollapsed = !task.isCollapsed;
        markDirtyTask(task.id);
        renderSidebarList();
      });
      item.appendChild(toggle);
    }
    const dot = document.createElement("span");
    dot.className = "item-color-dot";
    dot.style.backgroundColor = task.color || "#ccc";
    item.appendChild(dot);
    const content = document.createElement("div");
    content.className = "mobile-sidebar-item-content";
    const nameEl = document.createElement("span");
    nameEl.className = "item-name";
    nameEl.textContent = task.name;
    content.appendChild(nameEl);
    if (task.tags && task.tags.length > 0) {
      const tagsRow = document.createElement("div");
      tagsRow.className = "mobile-sidebar-item-tags";
      const maxShow = 2;
      task.tags.slice(0, maxShow).forEach((tag) => {
        const chip = document.createElement("span");
        chip.className = "mobile-sidebar-tag-chip";
        chip.textContent = getTagLeafName(tag);
        chip.title = tag;
        if (!isMobileSelectMode) {
          let chipLPFired = false;
          let chipLPTimer = null;
          chip.addEventListener("click", (e) => {
            e.stopPropagation();
            if (chipLPFired) {
              chipLPFired = false;
              return;
            }
            setMobileTagFilter(tag);
          });
          chip.addEventListener("touchstart", (e) => {
            e.stopPropagation();
            chipLPFired = false;
            chipLPTimer = setTimeout(() => {
              chipLPTimer = null;
              chipLPFired = true;
              selectTasksByTagMobile(tag);
            }, 500);
          }, { passive: true });
          chip.addEventListener("touchend", (e) => {
            e.stopPropagation();
            if (chipLPTimer) {
              clearTimeout(chipLPTimer);
              chipLPTimer = null;
            }
          });
          chip.addEventListener("touchmove", () => {
            if (chipLPTimer) {
              clearTimeout(chipLPTimer);
              chipLPTimer = null;
            }
          });
        }
        tagsRow.appendChild(chip);
      });
      if (task.tags.length > maxShow) {
        const more = document.createElement("span");
        more.className = "mobile-sidebar-tag-more";
        more.textContent = `+${task.tags.length - maxShow}`;
        tagsRow.appendChild(more);
      }
      content.appendChild(tagsRow);
    }
    item.appendChild(content);
    if (isMobileSelectMode) {
      item.addEventListener("click", () => {
        toggleMobileSelection(task.id);
      });
    } else {
      item.addEventListener("click", () => {
        if (longPressFired) {
          longPressFired = false;
          return;
        }
        handleSidebarItemClick(task.id);
      });
      item.addEventListener("touchstart", () => {
        longPressFired = false;
        longPressTimer = setTimeout(() => {
          longPressTimer = null;
          longPressFired = true;
          enterMobileSelectMode(task.id);
        }, 500);
      }, { passive: true });
      item.addEventListener("touchend", () => {
        if (longPressTimer) {
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
      });
      item.addEventListener("touchmove", () => {
        if (longPressTimer) {
          clearTimeout(longPressTimer);
          longPressTimer = null;
        }
      });
    }
    listContainer.appendChild(item);
  });
}
function handleSidebarItemClick(taskId) {
  autoSaveCurrentTask();
  recallNavStack2.length = 0;
  loadTaskInEditor(taskId);
  updateMobileBackBar();
  closeSidebar();
}
function enterMobileSelectMode(firstTaskId) {
  if (isMobileSelectMode) return;
  isMobileSelectMode = true;
  state.selectedTaskIds.clear();
  state.selectedTaskIds.add(firstTaskId);
  if (navigator.vibrate) {
    navigator.vibrate(50);
  }
  renderSidebarList();
  updateBatchToolbarVisibility();
}
function exitMobileSelectMode() {
  if (!isMobileSelectMode) return;
  isMobileSelectMode = false;
  closeAllPopovers();
  state.selectedTaskIds.clear();
  state.lastSelectedTaskId = null;
  updateBatchToolbarVisibility();
  renderSidebarList();
}
function selectTasksByTagMobile(tag) {
  const tagTaskIds = getTaskIdsByTag(tag);
  if (tagTaskIds.length === 0) return;
  if (!isMobileSelectMode) {
    isMobileSelectMode = true;
    state.selectedTaskIds.clear();
  }
  tagTaskIds.forEach((id) => state.selectedTaskIds.add(id));
  if (navigator.vibrate) navigator.vibrate(50);
  updateBatchToolbarVisibility();
  renderSidebarList();
}
function toggleMobileSelection(taskId) {
  if (state.selectedTaskIds.has(taskId)) {
    state.selectedTaskIds.delete(taskId);
  } else {
    state.selectedTaskIds.add(taskId);
  }
  if (state.selectedTaskIds.size === 0) {
    exitMobileSelectMode();
    return;
  }
  updateBatchToolbarVisibility();
  document.querySelectorAll(".mobile-sidebar-item").forEach((el) => {
    const itemId = el.dataset.taskId;
    if (!itemId) return;
    const isSelected = state.selectedTaskIds.has(itemId);
    el.classList.toggle("selected", isSelected);
    const checkbox = el.querySelector(".mobile-select-checkbox");
    if (checkbox) checkbox.checked = isSelected;
  });
  updateMobileSelectHeader();
}
function updateMobileSelectHeader() {
  const header = document.querySelector(".mobile-sidebar-header");
  if (!header) return;
  if (isMobileSelectMode) {
    header.classList.add("select-mode");
    let selectInfo = header.querySelector(".mobile-select-header-info");
    if (!selectInfo) {
      const projectName = header.querySelector("#mobileSidebarProjectName");
      const switchBtn = header.querySelector("#mobileSidebarProjectSwitchBtn");
      if (projectName) projectName.style.display = "none";
      if (switchBtn) switchBtn.style.display = "none";
      selectInfo = document.createElement("div");
      selectInfo.className = "mobile-select-header-info";
      const countSpan = document.createElement("span");
      countSpan.className = "mobile-select-count";
      selectInfo.appendChild(countSpan);
      const cancelBtn = document.createElement("button");
      cancelBtn.className = "btn btn-secondary btn-sm mobile-select-cancel-btn";
      cancelBtn.textContent = "\uCDE8\uC18C";
      cancelBtn.addEventListener("click", () => exitMobileSelectMode());
      selectInfo.appendChild(cancelBtn);
      header.appendChild(selectInfo);
    }
    const countEl = selectInfo.querySelector(".mobile-select-count");
    if (countEl) {
      countEl.textContent = `${state.selectedTaskIds.size}\uAC1C \uC120\uD0DD\uB428`;
    }
  } else {
    header.classList.remove("select-mode");
    const selectInfo = header.querySelector(".mobile-select-header-info");
    if (selectInfo) selectInfo.remove();
    const projectName = header.querySelector("#mobileSidebarProjectName");
    const switchBtn = header.querySelector("#mobileSidebarProjectSwitchBtn");
    if (projectName) projectName.style.display = "";
    if (switchBtn) switchBtn.style.display = "";
  }
}
function formatDateChipText(start, end) {
  if (!start) return "\uB0A0\uC9DC \uC124\uC815";
  const fmt = (d) => {
    const parts = d.split("-");
    return `${parseInt(parts[1])}/${parseInt(parts[2])}`;
  };
  if (!end || start === end) return fmt(start);
  const days = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 864e5) + 1;
  return `${fmt(start)}~${fmt(end)} (${days}\uC77C)`;
}
function renderPropChips(task) {
  const isLocked = state.isEditLocked;
  const chipsContainer = document.getElementById("mobilePropChips");
  if (chipsContainer) {
    chipsContainer.classList.toggle("locked", isLocked);
  }
  const dateChip = document.getElementById("mobilePropDateChip");
  const dateText = document.getElementById("mobilePropDateText");
  if (dateChip && dateText) {
    dateChip.style.display = task.isGroup ? "none" : "";
    dateText.textContent = formatDateChipText(task.start, task.end);
    dateChip.classList.toggle("empty", !task.start);
  }
  const colorDot = document.getElementById("mobilePropColorDot");
  if (colorDot) {
    colorDot.style.backgroundColor = task.color || getDefaultValues().taskColor;
  }
  const pinTodayChip = document.getElementById("mobilePropPinTodayChip");
  const pinTopChip = document.getElementById("mobilePropPinTopChip");
  if (pinTodayChip) pinTodayChip.style.display = task.pinToToday ? "" : "none";
  if (pinTopChip) pinTopChip.style.display = task.pinToTop ? "" : "none";
  renderPropTagChips(task.tags || []);
}
function renderPropTagChips(tags) {
  const container = document.getElementById("mobilePropTags");
  if (!container) return;
  container.innerHTML = "";
  const maxShow = 3;
  tags.slice(0, maxShow).forEach((tag) => {
    const chip = document.createElement("span");
    chip.className = "mobile-prop-tag-chip";
    chip.textContent = getTagLeafName(tag);
    chip.title = tag;
    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.isEditLocked) return;
      openTagAddSheet();
    });
    container.appendChild(chip);
  });
  if (tags.length > maxShow) {
    const more = document.createElement("span");
    more.className = "mobile-prop-tag-chip";
    more.textContent = `+${tags.length - maxShow}`;
    more.addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.isEditLocked) return;
      openTagAddSheet();
    });
    container.appendChild(more);
  }
}
function syncPinCheckboxes() {
  const pinTodayCb = document.getElementById("mobilePropPinToday");
  const pinTopCb = document.getElementById("mobilePropPinTop");
  if (pinTodayCb) pinTodayCb.checked = mobileCurrentPinToday;
  if (pinTopCb) pinTopCb.checked = mobileCurrentPinTop;
}
function openTagAddSheet() {
  renderTagAddSheetChips();
  const mobileTagsInput = document.getElementById("mobileEditTagsInput");
  const mobileTagsAutocomplete = document.getElementById("mobileTagsAutocomplete");
  const chipContainer = document.getElementById("mobilePropTagCurrentChips");
  if (mobileTagsInput && mobileTagsAutocomplete && chipContainer) {
    mobileTagsInput.value = "";
    mobileTagsInput.disabled = false;
    initTagInput(
      mobileTagsInput,
      chipContainer,
      mobileTagsAutocomplete,
      () => mobileCurrentTags,
      (newTags) => {
        mobileCurrentTags = newTags;
        renderPropTagChips(mobileCurrentTags);
        renderTagAddSheetChips();
        scheduleAutoSave();
      }
    );
  }
  const sheet = document.getElementById("mobileTagAddSheet");
  const backdrop = document.getElementById("mobileTagAddSheetBackdrop");
  sheet?.classList.add("active");
  backdrop?.classList.add("active");
  setTimeout(() => mobileTagsInput?.focus(), 300);
}
function renderTagAddSheetChips() {
  const container = document.getElementById("mobilePropTagCurrentChips");
  if (!container) return;
  container.innerHTML = "";
  mobileCurrentTags.forEach((tag) => {
    const chip = document.createElement("span");
    chip.className = "mobile-prop-tag-current-chip";
    chip.innerHTML = `${getTagLeafName(tag)}<span class="remove-tag" title="${tag}">\u2715</span>`;
    chip.querySelector(".remove-tag")?.addEventListener("click", () => {
      mobileCurrentTags = mobileCurrentTags.filter((t) => t !== tag);
      renderPropTagChips(mobileCurrentTags);
      renderTagAddSheetChips();
      scheduleAutoSave();
    });
    container.appendChild(chip);
  });
}
function loadTaskInEditor(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  hideRecallCard();
  currentEditingTaskId = taskId;
  state.selectedTaskIds.clear();
  state.selectedTaskIds.add(taskId);
  state.lastSelectedTaskId = taskId;
  const emptyState = document.getElementById("mobileEditEmpty");
  const editForm = document.getElementById("mobileEditForm");
  if (emptyState) emptyState.style.display = "none";
  if (editForm) editForm.style.display = "";
  const taskIdInput = document.getElementById("mobileEditTaskId");
  const nameInput = document.getElementById("mobileEditTaskName");
  const descTextarea = document.getElementById("mobileEditTaskDescription");
  if (taskIdInput) taskIdInput.value = task.id;
  if (nameInput) nameInput.value = task.name;
  if (descTextarea) descTextarea.value = task.description || "";
  mobileCurrentColor = task.color || getDefaultValues().taskColor;
  mobileCurrentStart = task.start || "";
  mobileCurrentEnd = task.end || "";
  mobileCurrentPinToday = task.pinToToday || false;
  mobileCurrentPinTop = task.pinToTop || false;
  mobileCurrentTags = [...task.tags || []];
  mobileDateMode = !task.start || !task.end || task.start === task.end ? "single" : "range";
  const isLocked = state.isEditLocked;
  if (nameInput) nameInput.disabled = isLocked;
  if (descTextarea) descTextarea.disabled = isLocked;
  const editToolbarBtns = ["mobileImageUploadBtn", "mobileTagWrapBtn", "mobileMarkdownToggleBtn"];
  editToolbarBtns.forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.style.display = isLocked ? "none" : "";
  });
  renderPropChips(task);
  syncPinCheckboxes();
  const isGroupCb = document.getElementById("mobilePropIsGroup");
  if (isGroupCb) {
    isGroupCb.checked = task.isGroup || false;
    isGroupCb.disabled = state.isEditLocked;
  }
  if (isLocked) {
    activateMarkdownPreview();
  } else {
    resetMarkdownPreview();
  }
  updateSidebarSelection();
  if (!isImageUploadInit) {
    const imgBtn = document.getElementById("mobileImageUploadBtn");
    const imgInput = document.getElementById("mobileImageFileInput");
    const descArea = document.querySelector(".mobile-edit-description-area");
    if (imgBtn && imgInput && descArea && descTextarea) {
      initImageUpload(() => descTextarea, imgBtn, imgInput, descArea);
      isImageUploadInit = true;
    }
  }
}
function updateSidebarSelection() {
  document.querySelectorAll(".mobile-sidebar-item").forEach((el) => {
    el.classList.remove("selected");
    if (el.dataset.taskId === currentEditingTaskId) {
      el.classList.add("selected");
    }
  });
}
function scheduleAutoSave() {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(() => {
    autoSaveCurrentTask();
  }, 1e3);
}
async function autoSaveCurrentTask() {
  if (!currentEditingTaskId || state.isEditLocked) return;
  const task = state.tasks.find((t) => t.id === currentEditingTaskId);
  if (!task) return;
  const nameInput = document.getElementById("mobileEditTaskName");
  const descTextarea = document.getElementById("mobileEditTaskDescription");
  const newName = nameInput?.value?.trim();
  if (!newName) return;
  const isGroupCb = document.getElementById("mobilePropIsGroup");
  if (isGroupCb) {
    task.isGroup = isGroupCb.checked;
  }
  task.name = newName;
  task.description = descTextarea?.value || "";
  if (mobileCurrentColor) {
    task.color = mobileCurrentColor;
    colorManager.addColor(mobileCurrentColor);
  }
  task.pinToToday = mobileCurrentPinToday;
  task.pinToTop = mobileCurrentPinTop;
  task.tags = [...mobileCurrentTags];
  const inlineTags = extractInlineTags(task.description || "");
  if (inlineTags.length > 0) {
    task.tags = [.../* @__PURE__ */ new Set([...task.tags, ...inlineTags])];
  }
  if (!task.isGroup) {
    const newStart = mobileCurrentStart;
    let newEnd = mobileCurrentEnd;
    if (newStart && (!newEnd || mobileDateMode === "single")) {
      newEnd = newStart;
    }
    if (newStart && newEnd) {
      const startDate = new Date(newStart);
      const endDate = new Date(newEnd);
      if (startDate <= endDate) {
        task.start = newStart;
        task.end = newEnd;
      }
    }
  }
  try {
    markDirtyTask(currentEditingTaskId);
    getSearchEngine().updateTask(task);
    updateSidebarItemInfo(task.id, task.name, task.color);
  } catch (error) {
    console.error("[MobileEditor] Auto-save failed:", error);
  }
}
function updateSidebarItemInfo(taskId, name, color) {
  const item = document.querySelector(`.mobile-sidebar-item[data-task-id="${taskId}"]`);
  if (!item) return;
  const nameEl = item.querySelector(".item-name");
  if (nameEl) nameEl.textContent = name;
  const dotEl = item.querySelector(".item-color-dot");
  if (dotEl) dotEl.style.backgroundColor = color;
}
function resetMarkdownPreview() {
  isMarkdownPreviewActive = false;
  const descTextarea = document.getElementById("mobileEditTaskDescription");
  const preview = document.getElementById("mobileEditDescriptionPreview");
  const toggleBtn = document.getElementById("mobileMarkdownToggleBtn");
  if (descTextarea) descTextarea.style.display = "block";
  if (preview) preview.style.display = "none";
  toggleBtn?.classList.remove("active");
}
function activateMarkdownPreview() {
  const descTextarea = document.getElementById("mobileEditTaskDescription");
  const preview = document.getElementById("mobileEditDescriptionPreview");
  const toggleBtn = document.getElementById("mobileMarkdownToggleBtn");
  if (descTextarea && preview) {
    const rawContent = descTextarea.value || "";
    if (isMhtmlContent(rawContent)) {
      renderHtmlPreview(preview, parseMhtml(rawContent));
    } else if (isHtmlContent(rawContent)) {
      renderHtmlPreview(preview, rawContent);
    } else {
      let content = convertYouTubeLinks(rawContent);
      if (typeof marked !== "undefined") {
        preview.innerHTML = marked.parse(content);
        decryptRenderedImages(preview);
        renderMermaidBlocks(preview);
      } else {
        preview.textContent = rawContent;
      }
    }
    descTextarea.style.display = "none";
    preview.style.display = "block";
    isMarkdownPreviewActive = true;
    toggleBtn?.classList.add("active");
  }
}
function showEmptyState() {
  const emptyState = document.getElementById("mobileEditEmpty");
  const editForm = document.getElementById("mobileEditForm");
  if (emptyState) emptyState.style.display = "flex";
  if (editForm) editForm.style.display = "none";
}
function exitMobileReorderMode() {
  mobileReorderMode = false;
  mobileReorderTag = null;
  const btn = document.getElementById("mobileTagReorderBtn");
  if (btn) {
    btn.classList.remove("active");
    btn.textContent = "\u2261";
  }
}
function swapReorderTasks(tag, tasks, fromIdx, toIdx) {
  const temp = tasks[fromIdx];
  tasks[fromIdx] = tasks[toIdx];
  tasks[toIdx] = temp;
  const orderedIds = tasks.map((t) => t.id);
  saveTagGroupReorder(tag, orderedIds);
  renderSidebarList();
}
function setMobileTagFilter(tag) {
  if (mobileReorderMode) exitMobileReorderMode();
  mobileTagFilter = tag;
  const banner = document.getElementById("mobileTagFilterBanner");
  const label = document.getElementById("mobileTagFilterLabel");
  if (banner && label) {
    if (tag) {
      label.textContent = `\u{1F3F7}\uFE0F ${getTagLeafName(tag)}`;
      label.title = tag;
      banner.style.display = "flex";
    } else {
      banner.style.display = "none";
    }
  }
  const reorderBtn = document.getElementById("mobileTagReorderBtn");
  if (reorderBtn) reorderBtn.style.display = tag ? "" : "none";
  const btn = document.getElementById("mobileTagFilterBtn");
  if (btn) {
    btn.classList.toggle("active", !!tag);
  }
  renderSidebarList();
}
function refreshMobileEditor() {
  if (!isMobileMode) return;
  renderSidebarList();
  if (currentEditingTaskId) {
    const taskStillExists = state.tasks.find((t) => t.id === currentEditingTaskId);
    if (taskStillExists) {
      loadTaskInEditor(currentEditingTaskId);
    } else {
      currentEditingTaskId = null;
      showEmptyState();
    }
  } else if (state.tasks.length > 0) {
    const ordered = applyPinToTopWithChildren(reorderTasksForHierarchy(state.tasks));
    if (ordered.length > 0) {
      loadTaskInEditor(ordered[0].id);
    }
  }
}
var currentEditingTaskId, isSidebarOpen, isMobileMode, autoSaveTimer, isImageUploadInit, isMarkdownPreviewActive, mobileCurrentTags, mobileTagFilter, mobileSearchQuery, recallNavStack2, mobileColorFilter, mobilePrioritySortActive, mobileReorderMode, mobileReorderTag, mobileCurrentColor, mobileCurrentStart, mobileCurrentEnd, mobileCurrentPinToday, mobileCurrentPinTop, mobileDateMode, isMobileSelectMode, longPressTimer, longPressFired;
var init_mobileEditor = __esm({
  "ts/mobileEditor.ts"() {
    init_config();
    init_constants();
    init_data();
    init_tasks();
    init_utils();
    init_imageDecrypt();
    init_mermaidRenderer();
    init_htmlRenderer();
    init_imageUpload();
    init_tagInput();
    init_colorManager();
    init_tagSidebar();
    init_inlineTagSyntax();
    init_colorMarkdown();
    init_batchActions();
    init_searchEngine();
    init_priority();
    init_contextRecall();
    currentEditingTaskId = null;
    isSidebarOpen = false;
    isMobileMode = false;
    autoSaveTimer = null;
    isImageUploadInit = false;
    isMarkdownPreviewActive = false;
    mobileCurrentTags = [];
    mobileTagFilter = null;
    mobileSearchQuery = "";
    recallNavStack2 = [];
    mobileColorFilter = /* @__PURE__ */ new Set();
    mobilePrioritySortActive = false;
    mobileReorderMode = false;
    mobileReorderTag = null;
    mobileCurrentColor = "";
    mobileCurrentStart = "";
    mobileCurrentEnd = "";
    mobileCurrentPinToday = false;
    mobileCurrentPinTop = false;
    mobileDateMode = "single";
    isMobileSelectMode = false;
    longPressTimer = null;
    longPressFired = false;
  }
});

// ts/monacoAdapter.ts
function loadMonaco() {
  if (monacoReadyPromise) return monacoReadyPromise;
  monacoReadyPromise = new Promise((resolve, reject) => {
    const amdRequire = window.require;
    if (!amdRequire) {
      reject(new Error("Monaco loader not found. Check CDN script in root.html.heex"));
      return;
    }
    amdRequire.config({
      paths: { vs: "https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs" }
    });
    amdRequire(["vs/editor/editor.main"], () => {
      resolve(window.monaco);
    });
  });
  return monacoReadyPromise;
}
function shouldUseMonaco() {
  return !isMobile();
}
var monacoReadyPromise, MonacoEditorAdapter;
var init_monacoAdapter = __esm({
  "ts/monacoAdapter.ts"() {
    init_mobileEditor();
    monacoReadyPromise = null;
    MonacoEditorAdapter = class {
      constructor(container, hiddenTextarea) {
        this.editor = null;
        this._suppressSync = false;
        this.disabled = false;
        this.container = container;
        this.hiddenTextarea = hiddenTextarea;
      }
      /**
       * Monaco 에디터 인스턴스를 생성합니다.
       * openEditTaskModal() 등에서 loadMonaco() 완료 후 호출합니다.
       */
      async init(monacoLib2, initialValue) {
        this.editor = monacoLib2.editor.create(this.container, {
          value: initialValue,
          language: "markdown",
          theme: "vs",
          minimap: { enabled: false },
          wordWrap: "on",
          lineNumbers: "off",
          folding: false,
          scrollBeyondLastLine: false,
          renderLineHighlight: "none",
          overviewRulerLanes: 0,
          overviewRulerBorder: false,
          hideCursorInOverviewRuler: true,
          fontSize: 14,
          lineHeight: 22,
          fontFamily: "'Noto Sans KR', sans-serif",
          padding: { top: 12, bottom: 12 },
          automaticLayout: true,
          quickSuggestions: false,
          suggestOnTriggerCharacters: false,
          wordBasedSuggestions: "off",
          parameterHints: { enabled: false },
          scrollbar: {
            vertical: "auto",
            horizontal: "hidden",
            verticalScrollbarSize: 8
          }
        });
        const SURROUND_PAIRS = {
          "*": ["*", "*"],
          "~": ["~~", "~~"],
          "`": ["`", "`"],
          "$": ["$", "$"]
        };
        this.editor.onKeyDown((e) => {
          const selection = this.editor.getSelection();
          if (!selection || selection.isEmpty()) return;
          const key = e.browserEvent.key;
          const pair = SURROUND_PAIRS[key];
          if (!pair) return;
          e.preventDefault();
          e.stopPropagation();
          const model = this.editor.getModel();
          const selectedText = model.getValueInRange(selection);
          const [open, close] = pair;
          this.editor.executeEdits("surround", [{
            range: selection,
            text: open + selectedText + close,
            forceMoveMarkers: true
          }]);
        });
        this.container.addEventListener("paste", (e) => {
          const htmlData = e.clipboardData?.getData("text/html");
          if (!htmlData) return;
          if (!/<(html|head|body|style|div|table|section)/i.test(htmlData)) return;
          e.preventDefault();
          e.stopPropagation();
          this.editor.executeEdits("paste-html", [{
            range: this.editor.getSelection(),
            text: htmlData,
            forceMoveMarkers: true
          }]);
        }, true);
        this.editor.onDidChangeModelContent(() => {
          if (this._suppressSync) return;
          this.hiddenTextarea.value = this.editor.getValue();
          this.hiddenTextarea.dispatchEvent(new Event("input", { bubbles: true }));
        });
        this.editor.onDidScrollChange(() => {
          this.hiddenTextarea.dispatchEvent(new Event("scroll", { bubbles: false }));
        });
      }
      /* ===== textarea 호환 프로퍼티 ===== */
      get value() {
        return this.editor ? this.editor.getValue() : this.hiddenTextarea.value;
      }
      set value(newValue) {
        if (this.editor) {
          this._suppressSync = true;
          const model = this.editor.getModel();
          if (model) {
            const fullRange = model.getFullModelRange();
            this.editor.executeEdits("adapter", [{
              range: fullRange,
              text: newValue,
              forceMoveMarkers: true
            }]);
          }
          this._suppressSync = false;
        }
        this.hiddenTextarea.value = newValue;
      }
      get selectionStart() {
        if (!this.editor) return this.hiddenTextarea.selectionStart;
        const model = this.editor.getModel();
        const sel = this.editor.getSelection();
        if (!model || !sel) return 0;
        return model.getOffsetAt(sel.getStartPosition());
      }
      get selectionEnd() {
        if (!this.editor) return this.hiddenTextarea.selectionEnd;
        const model = this.editor.getModel();
        const sel = this.editor.getSelection();
        if (!model || !sel) return 0;
        return model.getOffsetAt(sel.getEndPosition());
      }
      /* ===== textarea 호환 메서드 ===== */
      setSelectionRange(start, end) {
        if (!this.editor) {
          this.hiddenTextarea.setSelectionRange(start, end);
          return;
        }
        const model = this.editor.getModel();
        if (!model) return;
        const startPos = model.getPositionAt(start);
        const endPos = model.getPositionAt(end);
        this.editor.setSelection({
          startLineNumber: startPos.lineNumber,
          startColumn: startPos.column,
          endLineNumber: endPos.lineNumber,
          endColumn: endPos.column
        });
      }
      setRangeText(text2, start, end) {
        if (!this.editor) {
          this.hiddenTextarea.setRangeText(text2, start, end);
          return;
        }
        const model = this.editor.getModel();
        if (!model) return;
        const startPos = model.getPositionAt(start);
        const endPos = model.getPositionAt(end);
        this.editor.executeEdits("adapter", [{
          range: {
            startLineNumber: startPos.lineNumber,
            startColumn: startPos.column,
            endLineNumber: endPos.lineNumber,
            endColumn: endPos.column
          },
          text: text2,
          forceMoveMarkers: true
        }]);
        this.hiddenTextarea.value = this.editor.getValue();
        this.hiddenTextarea.dispatchEvent(new Event("input", { bubbles: true }));
      }
      focus() {
        if (this.editor) {
          this.editor.focus();
        } else {
          this.hiddenTextarea.focus();
        }
      }
      /* ===== 스크롤 API (split 동기화용) ===== */
      get scrollTop() {
        return this.editor ? this.editor.getScrollTop() : this.hiddenTextarea.scrollTop;
      }
      set scrollTop(val) {
        if (this.editor) {
          this.editor.setScrollTop(val);
        } else {
          this.hiddenTextarea.scrollTop = val;
        }
      }
      get scrollHeight() {
        return this.editor ? this.editor.getScrollHeight() : this.hiddenTextarea.scrollHeight;
      }
      get clientHeight() {
        return this.editor ? this.editor.getLayoutInfo().height : this.hiddenTextarea.clientHeight;
      }
      /* ===== Monaco 전용 API ===== */
      /** Monaco 인스턴스 직접 접근 (paste 이벤트 등) */
      getMonacoEditor() {
        return this.editor;
      }
      /** 숨겨진 textarea 접근 */
      getTextarea() {
        return this.hiddenTextarea;
      }
      /** 컨테이너 요소 접근 */
      getContainer() {
        return this.container;
      }
      /** 에디터 표시/숨김 */
      setVisible(visible) {
        this.container.style.display = visible ? "block" : "none";
        if (visible && this.editor) {
          requestAnimationFrame(() => {
            this.editor?.layout();
          });
        }
      }
      /** 읽기 전용 모드 */
      setReadOnly(readOnly) {
        this.disabled = readOnly;
        this.editor?.updateOptions({ readOnly });
      }
      /** 레이아웃 갱신 */
      layout() {
        this.editor?.layout();
      }
      /** 메모리 해제 — 모달 닫을 때 반드시 호출 */
      dispose() {
        if (this.editor) {
          this.editor.dispose();
          this.editor = null;
        }
      }
    };
  }
});

// node_modules/dompurify/dist/purify.es.mjs
function unapply(func) {
  return function(thisArg) {
    if (thisArg instanceof RegExp) {
      thisArg.lastIndex = 0;
    }
    for (var _len3 = arguments.length, args = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) {
      args[_key3 - 1] = arguments[_key3];
    }
    return apply(func, thisArg, args);
  };
}
function unconstruct(Func) {
  return function() {
    for (var _len4 = arguments.length, args = new Array(_len4), _key4 = 0; _key4 < _len4; _key4++) {
      args[_key4] = arguments[_key4];
    }
    return construct(Func, args);
  };
}
function addToSet(set, array) {
  let transformCaseFunc = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : stringToLowerCase;
  if (setPrototypeOf) {
    setPrototypeOf(set, null);
  }
  let l = array.length;
  while (l--) {
    let element = array[l];
    if (typeof element === "string") {
      const lcElement = transformCaseFunc(element);
      if (lcElement !== element) {
        if (!isFrozen(array)) {
          array[l] = lcElement;
        }
        element = lcElement;
      }
    }
    set[element] = true;
  }
  return set;
}
function cleanArray(array) {
  for (let index = 0; index < array.length; index++) {
    const isPropertyExist = objectHasOwnProperty(array, index);
    if (!isPropertyExist) {
      array[index] = null;
    }
  }
  return array;
}
function clone(object) {
  const newObject = create(null);
  for (const [property, value] of entries(object)) {
    const isPropertyExist = objectHasOwnProperty(object, property);
    if (isPropertyExist) {
      if (Array.isArray(value)) {
        newObject[property] = cleanArray(value);
      } else if (value && typeof value === "object" && value.constructor === Object) {
        newObject[property] = clone(value);
      } else {
        newObject[property] = value;
      }
    }
  }
  return newObject;
}
function lookupGetter(object, prop) {
  while (object !== null) {
    const desc = getOwnPropertyDescriptor(object, prop);
    if (desc) {
      if (desc.get) {
        return unapply(desc.get);
      }
      if (typeof desc.value === "function") {
        return unapply(desc.value);
      }
    }
    object = getPrototypeOf(object);
  }
  function fallbackValue() {
    return null;
  }
  return fallbackValue;
}
function createDOMPurify() {
  let window2 = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : getGlobal();
  const DOMPurify = (root) => createDOMPurify(root);
  DOMPurify.version = "3.3.1";
  DOMPurify.removed = [];
  if (!window2 || !window2.document || window2.document.nodeType !== NODE_TYPE.document || !window2.Element) {
    DOMPurify.isSupported = false;
    return DOMPurify;
  }
  let {
    document: document2
  } = window2;
  const originalDocument = document2;
  const currentScript = originalDocument.currentScript;
  const {
    DocumentFragment,
    HTMLTemplateElement,
    Node,
    Element,
    NodeFilter,
    NamedNodeMap = window2.NamedNodeMap || window2.MozNamedAttrMap,
    HTMLFormElement,
    DOMParser,
    trustedTypes
  } = window2;
  const ElementPrototype = Element.prototype;
  const cloneNode = lookupGetter(ElementPrototype, "cloneNode");
  const remove = lookupGetter(ElementPrototype, "remove");
  const getNextSibling = lookupGetter(ElementPrototype, "nextSibling");
  const getChildNodes = lookupGetter(ElementPrototype, "childNodes");
  const getParentNode = lookupGetter(ElementPrototype, "parentNode");
  if (typeof HTMLTemplateElement === "function") {
    const template = document2.createElement("template");
    if (template.content && template.content.ownerDocument) {
      document2 = template.content.ownerDocument;
    }
  }
  let trustedTypesPolicy;
  let emptyHTML = "";
  const {
    implementation,
    createNodeIterator,
    createDocumentFragment,
    getElementsByTagName
  } = document2;
  const {
    importNode
  } = originalDocument;
  let hooks = _createHooksMap();
  DOMPurify.isSupported = typeof entries === "function" && typeof getParentNode === "function" && implementation && implementation.createHTMLDocument !== void 0;
  const {
    MUSTACHE_EXPR: MUSTACHE_EXPR2,
    ERB_EXPR: ERB_EXPR2,
    TMPLIT_EXPR: TMPLIT_EXPR2,
    DATA_ATTR: DATA_ATTR2,
    ARIA_ATTR: ARIA_ATTR2,
    IS_SCRIPT_OR_DATA: IS_SCRIPT_OR_DATA2,
    ATTR_WHITESPACE: ATTR_WHITESPACE2,
    CUSTOM_ELEMENT: CUSTOM_ELEMENT2
  } = EXPRESSIONS;
  let {
    IS_ALLOWED_URI: IS_ALLOWED_URI$1
  } = EXPRESSIONS;
  let ALLOWED_TAGS = null;
  const DEFAULT_ALLOWED_TAGS = addToSet({}, [...html$1, ...svg$1, ...svgFilters, ...mathMl$1, ...text]);
  let ALLOWED_ATTR = null;
  const DEFAULT_ALLOWED_ATTR = addToSet({}, [...html, ...svg, ...mathMl, ...xml]);
  let CUSTOM_ELEMENT_HANDLING = Object.seal(create(null, {
    tagNameCheck: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: null
    },
    attributeNameCheck: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: null
    },
    allowCustomizedBuiltInElements: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: false
    }
  }));
  let FORBID_TAGS = null;
  let FORBID_ATTR = null;
  const EXTRA_ELEMENT_HANDLING = Object.seal(create(null, {
    tagCheck: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: null
    },
    attributeCheck: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: null
    }
  }));
  let ALLOW_ARIA_ATTR = true;
  let ALLOW_DATA_ATTR = true;
  let ALLOW_UNKNOWN_PROTOCOLS = false;
  let ALLOW_SELF_CLOSE_IN_ATTR = true;
  let SAFE_FOR_TEMPLATES = false;
  let SAFE_FOR_XML = true;
  let WHOLE_DOCUMENT = false;
  let SET_CONFIG = false;
  let FORCE_BODY = false;
  let RETURN_DOM = false;
  let RETURN_DOM_FRAGMENT = false;
  let RETURN_TRUSTED_TYPE = false;
  let SANITIZE_DOM = true;
  let SANITIZE_NAMED_PROPS = false;
  const SANITIZE_NAMED_PROPS_PREFIX = "user-content-";
  let KEEP_CONTENT = true;
  let IN_PLACE = false;
  let USE_PROFILES = {};
  let FORBID_CONTENTS = null;
  const DEFAULT_FORBID_CONTENTS = addToSet({}, ["annotation-xml", "audio", "colgroup", "desc", "foreignobject", "head", "iframe", "math", "mi", "mn", "mo", "ms", "mtext", "noembed", "noframes", "noscript", "plaintext", "script", "style", "svg", "template", "thead", "title", "video", "xmp"]);
  let DATA_URI_TAGS = null;
  const DEFAULT_DATA_URI_TAGS = addToSet({}, ["audio", "video", "img", "source", "image", "track"]);
  let URI_SAFE_ATTRIBUTES = null;
  const DEFAULT_URI_SAFE_ATTRIBUTES = addToSet({}, ["alt", "class", "for", "id", "label", "name", "pattern", "placeholder", "role", "summary", "title", "value", "style", "xmlns"]);
  const MATHML_NAMESPACE = "http://www.w3.org/1998/Math/MathML";
  const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
  const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
  let NAMESPACE = HTML_NAMESPACE;
  let IS_EMPTY_INPUT = false;
  let ALLOWED_NAMESPACES = null;
  const DEFAULT_ALLOWED_NAMESPACES = addToSet({}, [MATHML_NAMESPACE, SVG_NAMESPACE, HTML_NAMESPACE], stringToString);
  let MATHML_TEXT_INTEGRATION_POINTS = addToSet({}, ["mi", "mo", "mn", "ms", "mtext"]);
  let HTML_INTEGRATION_POINTS = addToSet({}, ["annotation-xml"]);
  const COMMON_SVG_AND_HTML_ELEMENTS = addToSet({}, ["title", "style", "font", "a", "script"]);
  let PARSER_MEDIA_TYPE = null;
  const SUPPORTED_PARSER_MEDIA_TYPES = ["application/xhtml+xml", "text/html"];
  const DEFAULT_PARSER_MEDIA_TYPE = "text/html";
  let transformCaseFunc = null;
  let CONFIG = null;
  const formElement = document2.createElement("form");
  const isRegexOrFunction = function isRegexOrFunction2(testValue) {
    return testValue instanceof RegExp || testValue instanceof Function;
  };
  const _parseConfig = function _parseConfig2() {
    let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
    if (CONFIG && CONFIG === cfg) {
      return;
    }
    if (!cfg || typeof cfg !== "object") {
      cfg = {};
    }
    cfg = clone(cfg);
    PARSER_MEDIA_TYPE = // eslint-disable-next-line unicorn/prefer-includes
    SUPPORTED_PARSER_MEDIA_TYPES.indexOf(cfg.PARSER_MEDIA_TYPE) === -1 ? DEFAULT_PARSER_MEDIA_TYPE : cfg.PARSER_MEDIA_TYPE;
    transformCaseFunc = PARSER_MEDIA_TYPE === "application/xhtml+xml" ? stringToString : stringToLowerCase;
    ALLOWED_TAGS = objectHasOwnProperty(cfg, "ALLOWED_TAGS") ? addToSet({}, cfg.ALLOWED_TAGS, transformCaseFunc) : DEFAULT_ALLOWED_TAGS;
    ALLOWED_ATTR = objectHasOwnProperty(cfg, "ALLOWED_ATTR") ? addToSet({}, cfg.ALLOWED_ATTR, transformCaseFunc) : DEFAULT_ALLOWED_ATTR;
    ALLOWED_NAMESPACES = objectHasOwnProperty(cfg, "ALLOWED_NAMESPACES") ? addToSet({}, cfg.ALLOWED_NAMESPACES, stringToString) : DEFAULT_ALLOWED_NAMESPACES;
    URI_SAFE_ATTRIBUTES = objectHasOwnProperty(cfg, "ADD_URI_SAFE_ATTR") ? addToSet(clone(DEFAULT_URI_SAFE_ATTRIBUTES), cfg.ADD_URI_SAFE_ATTR, transformCaseFunc) : DEFAULT_URI_SAFE_ATTRIBUTES;
    DATA_URI_TAGS = objectHasOwnProperty(cfg, "ADD_DATA_URI_TAGS") ? addToSet(clone(DEFAULT_DATA_URI_TAGS), cfg.ADD_DATA_URI_TAGS, transformCaseFunc) : DEFAULT_DATA_URI_TAGS;
    FORBID_CONTENTS = objectHasOwnProperty(cfg, "FORBID_CONTENTS") ? addToSet({}, cfg.FORBID_CONTENTS, transformCaseFunc) : DEFAULT_FORBID_CONTENTS;
    FORBID_TAGS = objectHasOwnProperty(cfg, "FORBID_TAGS") ? addToSet({}, cfg.FORBID_TAGS, transformCaseFunc) : clone({});
    FORBID_ATTR = objectHasOwnProperty(cfg, "FORBID_ATTR") ? addToSet({}, cfg.FORBID_ATTR, transformCaseFunc) : clone({});
    USE_PROFILES = objectHasOwnProperty(cfg, "USE_PROFILES") ? cfg.USE_PROFILES : false;
    ALLOW_ARIA_ATTR = cfg.ALLOW_ARIA_ATTR !== false;
    ALLOW_DATA_ATTR = cfg.ALLOW_DATA_ATTR !== false;
    ALLOW_UNKNOWN_PROTOCOLS = cfg.ALLOW_UNKNOWN_PROTOCOLS || false;
    ALLOW_SELF_CLOSE_IN_ATTR = cfg.ALLOW_SELF_CLOSE_IN_ATTR !== false;
    SAFE_FOR_TEMPLATES = cfg.SAFE_FOR_TEMPLATES || false;
    SAFE_FOR_XML = cfg.SAFE_FOR_XML !== false;
    WHOLE_DOCUMENT = cfg.WHOLE_DOCUMENT || false;
    RETURN_DOM = cfg.RETURN_DOM || false;
    RETURN_DOM_FRAGMENT = cfg.RETURN_DOM_FRAGMENT || false;
    RETURN_TRUSTED_TYPE = cfg.RETURN_TRUSTED_TYPE || false;
    FORCE_BODY = cfg.FORCE_BODY || false;
    SANITIZE_DOM = cfg.SANITIZE_DOM !== false;
    SANITIZE_NAMED_PROPS = cfg.SANITIZE_NAMED_PROPS || false;
    KEEP_CONTENT = cfg.KEEP_CONTENT !== false;
    IN_PLACE = cfg.IN_PLACE || false;
    IS_ALLOWED_URI$1 = cfg.ALLOWED_URI_REGEXP || IS_ALLOWED_URI;
    NAMESPACE = cfg.NAMESPACE || HTML_NAMESPACE;
    MATHML_TEXT_INTEGRATION_POINTS = cfg.MATHML_TEXT_INTEGRATION_POINTS || MATHML_TEXT_INTEGRATION_POINTS;
    HTML_INTEGRATION_POINTS = cfg.HTML_INTEGRATION_POINTS || HTML_INTEGRATION_POINTS;
    CUSTOM_ELEMENT_HANDLING = cfg.CUSTOM_ELEMENT_HANDLING || {};
    if (cfg.CUSTOM_ELEMENT_HANDLING && isRegexOrFunction(cfg.CUSTOM_ELEMENT_HANDLING.tagNameCheck)) {
      CUSTOM_ELEMENT_HANDLING.tagNameCheck = cfg.CUSTOM_ELEMENT_HANDLING.tagNameCheck;
    }
    if (cfg.CUSTOM_ELEMENT_HANDLING && isRegexOrFunction(cfg.CUSTOM_ELEMENT_HANDLING.attributeNameCheck)) {
      CUSTOM_ELEMENT_HANDLING.attributeNameCheck = cfg.CUSTOM_ELEMENT_HANDLING.attributeNameCheck;
    }
    if (cfg.CUSTOM_ELEMENT_HANDLING && typeof cfg.CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements === "boolean") {
      CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements = cfg.CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements;
    }
    if (SAFE_FOR_TEMPLATES) {
      ALLOW_DATA_ATTR = false;
    }
    if (RETURN_DOM_FRAGMENT) {
      RETURN_DOM = true;
    }
    if (USE_PROFILES) {
      ALLOWED_TAGS = addToSet({}, text);
      ALLOWED_ATTR = [];
      if (USE_PROFILES.html === true) {
        addToSet(ALLOWED_TAGS, html$1);
        addToSet(ALLOWED_ATTR, html);
      }
      if (USE_PROFILES.svg === true) {
        addToSet(ALLOWED_TAGS, svg$1);
        addToSet(ALLOWED_ATTR, svg);
        addToSet(ALLOWED_ATTR, xml);
      }
      if (USE_PROFILES.svgFilters === true) {
        addToSet(ALLOWED_TAGS, svgFilters);
        addToSet(ALLOWED_ATTR, svg);
        addToSet(ALLOWED_ATTR, xml);
      }
      if (USE_PROFILES.mathMl === true) {
        addToSet(ALLOWED_TAGS, mathMl$1);
        addToSet(ALLOWED_ATTR, mathMl);
        addToSet(ALLOWED_ATTR, xml);
      }
    }
    if (cfg.ADD_TAGS) {
      if (typeof cfg.ADD_TAGS === "function") {
        EXTRA_ELEMENT_HANDLING.tagCheck = cfg.ADD_TAGS;
      } else {
        if (ALLOWED_TAGS === DEFAULT_ALLOWED_TAGS) {
          ALLOWED_TAGS = clone(ALLOWED_TAGS);
        }
        addToSet(ALLOWED_TAGS, cfg.ADD_TAGS, transformCaseFunc);
      }
    }
    if (cfg.ADD_ATTR) {
      if (typeof cfg.ADD_ATTR === "function") {
        EXTRA_ELEMENT_HANDLING.attributeCheck = cfg.ADD_ATTR;
      } else {
        if (ALLOWED_ATTR === DEFAULT_ALLOWED_ATTR) {
          ALLOWED_ATTR = clone(ALLOWED_ATTR);
        }
        addToSet(ALLOWED_ATTR, cfg.ADD_ATTR, transformCaseFunc);
      }
    }
    if (cfg.ADD_URI_SAFE_ATTR) {
      addToSet(URI_SAFE_ATTRIBUTES, cfg.ADD_URI_SAFE_ATTR, transformCaseFunc);
    }
    if (cfg.FORBID_CONTENTS) {
      if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) {
        FORBID_CONTENTS = clone(FORBID_CONTENTS);
      }
      addToSet(FORBID_CONTENTS, cfg.FORBID_CONTENTS, transformCaseFunc);
    }
    if (cfg.ADD_FORBID_CONTENTS) {
      if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) {
        FORBID_CONTENTS = clone(FORBID_CONTENTS);
      }
      addToSet(FORBID_CONTENTS, cfg.ADD_FORBID_CONTENTS, transformCaseFunc);
    }
    if (KEEP_CONTENT) {
      ALLOWED_TAGS["#text"] = true;
    }
    if (WHOLE_DOCUMENT) {
      addToSet(ALLOWED_TAGS, ["html", "head", "body"]);
    }
    if (ALLOWED_TAGS.table) {
      addToSet(ALLOWED_TAGS, ["tbody"]);
      delete FORBID_TAGS.tbody;
    }
    if (cfg.TRUSTED_TYPES_POLICY) {
      if (typeof cfg.TRUSTED_TYPES_POLICY.createHTML !== "function") {
        throw typeErrorCreate('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');
      }
      if (typeof cfg.TRUSTED_TYPES_POLICY.createScriptURL !== "function") {
        throw typeErrorCreate('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');
      }
      trustedTypesPolicy = cfg.TRUSTED_TYPES_POLICY;
      emptyHTML = trustedTypesPolicy.createHTML("");
    } else {
      if (trustedTypesPolicy === void 0) {
        trustedTypesPolicy = _createTrustedTypesPolicy(trustedTypes, currentScript);
      }
      if (trustedTypesPolicy !== null && typeof emptyHTML === "string") {
        emptyHTML = trustedTypesPolicy.createHTML("");
      }
    }
    if (freeze) {
      freeze(cfg);
    }
    CONFIG = cfg;
  };
  const ALL_SVG_TAGS = addToSet({}, [...svg$1, ...svgFilters, ...svgDisallowed]);
  const ALL_MATHML_TAGS = addToSet({}, [...mathMl$1, ...mathMlDisallowed]);
  const _checkValidNamespace = function _checkValidNamespace2(element) {
    let parent = getParentNode(element);
    if (!parent || !parent.tagName) {
      parent = {
        namespaceURI: NAMESPACE,
        tagName: "template"
      };
    }
    const tagName = stringToLowerCase(element.tagName);
    const parentTagName = stringToLowerCase(parent.tagName);
    if (!ALLOWED_NAMESPACES[element.namespaceURI]) {
      return false;
    }
    if (element.namespaceURI === SVG_NAMESPACE) {
      if (parent.namespaceURI === HTML_NAMESPACE) {
        return tagName === "svg";
      }
      if (parent.namespaceURI === MATHML_NAMESPACE) {
        return tagName === "svg" && (parentTagName === "annotation-xml" || MATHML_TEXT_INTEGRATION_POINTS[parentTagName]);
      }
      return Boolean(ALL_SVG_TAGS[tagName]);
    }
    if (element.namespaceURI === MATHML_NAMESPACE) {
      if (parent.namespaceURI === HTML_NAMESPACE) {
        return tagName === "math";
      }
      if (parent.namespaceURI === SVG_NAMESPACE) {
        return tagName === "math" && HTML_INTEGRATION_POINTS[parentTagName];
      }
      return Boolean(ALL_MATHML_TAGS[tagName]);
    }
    if (element.namespaceURI === HTML_NAMESPACE) {
      if (parent.namespaceURI === SVG_NAMESPACE && !HTML_INTEGRATION_POINTS[parentTagName]) {
        return false;
      }
      if (parent.namespaceURI === MATHML_NAMESPACE && !MATHML_TEXT_INTEGRATION_POINTS[parentTagName]) {
        return false;
      }
      return !ALL_MATHML_TAGS[tagName] && (COMMON_SVG_AND_HTML_ELEMENTS[tagName] || !ALL_SVG_TAGS[tagName]);
    }
    if (PARSER_MEDIA_TYPE === "application/xhtml+xml" && ALLOWED_NAMESPACES[element.namespaceURI]) {
      return true;
    }
    return false;
  };
  const _forceRemove = function _forceRemove2(node) {
    arrayPush(DOMPurify.removed, {
      element: node
    });
    try {
      getParentNode(node).removeChild(node);
    } catch (_) {
      remove(node);
    }
  };
  const _removeAttribute = function _removeAttribute2(name, element) {
    try {
      arrayPush(DOMPurify.removed, {
        attribute: element.getAttributeNode(name),
        from: element
      });
    } catch (_) {
      arrayPush(DOMPurify.removed, {
        attribute: null,
        from: element
      });
    }
    element.removeAttribute(name);
    if (name === "is") {
      if (RETURN_DOM || RETURN_DOM_FRAGMENT) {
        try {
          _forceRemove(element);
        } catch (_) {
        }
      } else {
        try {
          element.setAttribute(name, "");
        } catch (_) {
        }
      }
    }
  };
  const _initDocument = function _initDocument2(dirty) {
    let doc = null;
    let leadingWhitespace = null;
    if (FORCE_BODY) {
      dirty = "<remove></remove>" + dirty;
    } else {
      const matches = stringMatch(dirty, /^[\r\n\t ]+/);
      leadingWhitespace = matches && matches[0];
    }
    if (PARSER_MEDIA_TYPE === "application/xhtml+xml" && NAMESPACE === HTML_NAMESPACE) {
      dirty = '<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>' + dirty + "</body></html>";
    }
    const dirtyPayload = trustedTypesPolicy ? trustedTypesPolicy.createHTML(dirty) : dirty;
    if (NAMESPACE === HTML_NAMESPACE) {
      try {
        doc = new DOMParser().parseFromString(dirtyPayload, PARSER_MEDIA_TYPE);
      } catch (_) {
      }
    }
    if (!doc || !doc.documentElement) {
      doc = implementation.createDocument(NAMESPACE, "template", null);
      try {
        doc.documentElement.innerHTML = IS_EMPTY_INPUT ? emptyHTML : dirtyPayload;
      } catch (_) {
      }
    }
    const body = doc.body || doc.documentElement;
    if (dirty && leadingWhitespace) {
      body.insertBefore(document2.createTextNode(leadingWhitespace), body.childNodes[0] || null);
    }
    if (NAMESPACE === HTML_NAMESPACE) {
      return getElementsByTagName.call(doc, WHOLE_DOCUMENT ? "html" : "body")[0];
    }
    return WHOLE_DOCUMENT ? doc.documentElement : body;
  };
  const _createNodeIterator = function _createNodeIterator2(root) {
    return createNodeIterator.call(
      root.ownerDocument || root,
      root,
      // eslint-disable-next-line no-bitwise
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_PROCESSING_INSTRUCTION | NodeFilter.SHOW_CDATA_SECTION,
      null
    );
  };
  const _isClobbered = function _isClobbered2(element) {
    return element instanceof HTMLFormElement && (typeof element.nodeName !== "string" || typeof element.textContent !== "string" || typeof element.removeChild !== "function" || !(element.attributes instanceof NamedNodeMap) || typeof element.removeAttribute !== "function" || typeof element.setAttribute !== "function" || typeof element.namespaceURI !== "string" || typeof element.insertBefore !== "function" || typeof element.hasChildNodes !== "function");
  };
  const _isNode = function _isNode2(value) {
    return typeof Node === "function" && value instanceof Node;
  };
  function _executeHooks(hooks2, currentNode, data) {
    arrayForEach(hooks2, (hook) => {
      hook.call(DOMPurify, currentNode, data, CONFIG);
    });
  }
  const _sanitizeElements = function _sanitizeElements2(currentNode) {
    let content = null;
    _executeHooks(hooks.beforeSanitizeElements, currentNode, null);
    if (_isClobbered(currentNode)) {
      _forceRemove(currentNode);
      return true;
    }
    const tagName = transformCaseFunc(currentNode.nodeName);
    _executeHooks(hooks.uponSanitizeElement, currentNode, {
      tagName,
      allowedTags: ALLOWED_TAGS
    });
    if (SAFE_FOR_XML && currentNode.hasChildNodes() && !_isNode(currentNode.firstElementChild) && regExpTest(/<[/\w!]/g, currentNode.innerHTML) && regExpTest(/<[/\w!]/g, currentNode.textContent)) {
      _forceRemove(currentNode);
      return true;
    }
    if (currentNode.nodeType === NODE_TYPE.progressingInstruction) {
      _forceRemove(currentNode);
      return true;
    }
    if (SAFE_FOR_XML && currentNode.nodeType === NODE_TYPE.comment && regExpTest(/<[/\w]/g, currentNode.data)) {
      _forceRemove(currentNode);
      return true;
    }
    if (!(EXTRA_ELEMENT_HANDLING.tagCheck instanceof Function && EXTRA_ELEMENT_HANDLING.tagCheck(tagName)) && (!ALLOWED_TAGS[tagName] || FORBID_TAGS[tagName])) {
      if (!FORBID_TAGS[tagName] && _isBasicCustomElement(tagName)) {
        if (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, tagName)) {
          return false;
        }
        if (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(tagName)) {
          return false;
        }
      }
      if (KEEP_CONTENT && !FORBID_CONTENTS[tagName]) {
        const parentNode = getParentNode(currentNode) || currentNode.parentNode;
        const childNodes = getChildNodes(currentNode) || currentNode.childNodes;
        if (childNodes && parentNode) {
          const childCount = childNodes.length;
          for (let i = childCount - 1; i >= 0; --i) {
            const childClone = cloneNode(childNodes[i], true);
            childClone.__removalCount = (currentNode.__removalCount || 0) + 1;
            parentNode.insertBefore(childClone, getNextSibling(currentNode));
          }
        }
      }
      _forceRemove(currentNode);
      return true;
    }
    if (currentNode instanceof Element && !_checkValidNamespace(currentNode)) {
      _forceRemove(currentNode);
      return true;
    }
    if ((tagName === "noscript" || tagName === "noembed" || tagName === "noframes") && regExpTest(/<\/no(script|embed|frames)/i, currentNode.innerHTML)) {
      _forceRemove(currentNode);
      return true;
    }
    if (SAFE_FOR_TEMPLATES && currentNode.nodeType === NODE_TYPE.text) {
      content = currentNode.textContent;
      arrayForEach([MUSTACHE_EXPR2, ERB_EXPR2, TMPLIT_EXPR2], (expr) => {
        content = stringReplace(content, expr, " ");
      });
      if (currentNode.textContent !== content) {
        arrayPush(DOMPurify.removed, {
          element: currentNode.cloneNode()
        });
        currentNode.textContent = content;
      }
    }
    _executeHooks(hooks.afterSanitizeElements, currentNode, null);
    return false;
  };
  const _isValidAttribute = function _isValidAttribute2(lcTag, lcName, value) {
    if (SANITIZE_DOM && (lcName === "id" || lcName === "name") && (value in document2 || value in formElement)) {
      return false;
    }
    if (ALLOW_DATA_ATTR && !FORBID_ATTR[lcName] && regExpTest(DATA_ATTR2, lcName)) ;
    else if (ALLOW_ARIA_ATTR && regExpTest(ARIA_ATTR2, lcName)) ;
    else if (EXTRA_ELEMENT_HANDLING.attributeCheck instanceof Function && EXTRA_ELEMENT_HANDLING.attributeCheck(lcName, lcTag)) ;
    else if (!ALLOWED_ATTR[lcName] || FORBID_ATTR[lcName]) {
      if (
        // First condition does a very basic check if a) it's basically a valid custom element tagname AND
        // b) if the tagName passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.tagNameCheck
        // and c) if the attribute name passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.attributeNameCheck
        _isBasicCustomElement(lcTag) && (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, lcTag) || CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(lcTag)) && (CUSTOM_ELEMENT_HANDLING.attributeNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.attributeNameCheck, lcName) || CUSTOM_ELEMENT_HANDLING.attributeNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.attributeNameCheck(lcName, lcTag)) || // Alternative, second condition checks if it's an `is`-attribute, AND
        // the value passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.tagNameCheck
        lcName === "is" && CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements && (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, value) || CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(value))
      ) ;
      else {
        return false;
      }
    } else if (URI_SAFE_ATTRIBUTES[lcName]) ;
    else if (regExpTest(IS_ALLOWED_URI$1, stringReplace(value, ATTR_WHITESPACE2, ""))) ;
    else if ((lcName === "src" || lcName === "xlink:href" || lcName === "href") && lcTag !== "script" && stringIndexOf(value, "data:") === 0 && DATA_URI_TAGS[lcTag]) ;
    else if (ALLOW_UNKNOWN_PROTOCOLS && !regExpTest(IS_SCRIPT_OR_DATA2, stringReplace(value, ATTR_WHITESPACE2, ""))) ;
    else if (value) {
      return false;
    } else ;
    return true;
  };
  const _isBasicCustomElement = function _isBasicCustomElement2(tagName) {
    return tagName !== "annotation-xml" && stringMatch(tagName, CUSTOM_ELEMENT2);
  };
  const _sanitizeAttributes = function _sanitizeAttributes2(currentNode) {
    _executeHooks(hooks.beforeSanitizeAttributes, currentNode, null);
    const {
      attributes
    } = currentNode;
    if (!attributes || _isClobbered(currentNode)) {
      return;
    }
    const hookEvent = {
      attrName: "",
      attrValue: "",
      keepAttr: true,
      allowedAttributes: ALLOWED_ATTR,
      forceKeepAttr: void 0
    };
    let l = attributes.length;
    while (l--) {
      const attr = attributes[l];
      const {
        name,
        namespaceURI,
        value: attrValue
      } = attr;
      const lcName = transformCaseFunc(name);
      const initValue = attrValue;
      let value = name === "value" ? initValue : stringTrim(initValue);
      hookEvent.attrName = lcName;
      hookEvent.attrValue = value;
      hookEvent.keepAttr = true;
      hookEvent.forceKeepAttr = void 0;
      _executeHooks(hooks.uponSanitizeAttribute, currentNode, hookEvent);
      value = hookEvent.attrValue;
      if (SANITIZE_NAMED_PROPS && (lcName === "id" || lcName === "name")) {
        _removeAttribute(name, currentNode);
        value = SANITIZE_NAMED_PROPS_PREFIX + value;
      }
      if (SAFE_FOR_XML && regExpTest(/((--!?|])>)|<\/(style|title|textarea)/i, value)) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (lcName === "attributename" && stringMatch(value, "href")) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (hookEvent.forceKeepAttr) {
        continue;
      }
      if (!hookEvent.keepAttr) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (!ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(/\/>/i, value)) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (SAFE_FOR_TEMPLATES) {
        arrayForEach([MUSTACHE_EXPR2, ERB_EXPR2, TMPLIT_EXPR2], (expr) => {
          value = stringReplace(value, expr, " ");
        });
      }
      const lcTag = transformCaseFunc(currentNode.nodeName);
      if (!_isValidAttribute(lcTag, lcName, value)) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (trustedTypesPolicy && typeof trustedTypes === "object" && typeof trustedTypes.getAttributeType === "function") {
        if (namespaceURI) ;
        else {
          switch (trustedTypes.getAttributeType(lcTag, lcName)) {
            case "TrustedHTML": {
              value = trustedTypesPolicy.createHTML(value);
              break;
            }
            case "TrustedScriptURL": {
              value = trustedTypesPolicy.createScriptURL(value);
              break;
            }
          }
        }
      }
      if (value !== initValue) {
        try {
          if (namespaceURI) {
            currentNode.setAttributeNS(namespaceURI, name, value);
          } else {
            currentNode.setAttribute(name, value);
          }
          if (_isClobbered(currentNode)) {
            _forceRemove(currentNode);
          } else {
            arrayPop(DOMPurify.removed);
          }
        } catch (_) {
          _removeAttribute(name, currentNode);
        }
      }
    }
    _executeHooks(hooks.afterSanitizeAttributes, currentNode, null);
  };
  const _sanitizeShadowDOM = function _sanitizeShadowDOM2(fragment) {
    let shadowNode = null;
    const shadowIterator = _createNodeIterator(fragment);
    _executeHooks(hooks.beforeSanitizeShadowDOM, fragment, null);
    while (shadowNode = shadowIterator.nextNode()) {
      _executeHooks(hooks.uponSanitizeShadowNode, shadowNode, null);
      _sanitizeElements(shadowNode);
      _sanitizeAttributes(shadowNode);
      if (shadowNode.content instanceof DocumentFragment) {
        _sanitizeShadowDOM2(shadowNode.content);
      }
    }
    _executeHooks(hooks.afterSanitizeShadowDOM, fragment, null);
  };
  DOMPurify.sanitize = function(dirty) {
    let cfg = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
    let body = null;
    let importedNode = null;
    let currentNode = null;
    let returnNode = null;
    IS_EMPTY_INPUT = !dirty;
    if (IS_EMPTY_INPUT) {
      dirty = "<!-->";
    }
    if (typeof dirty !== "string" && !_isNode(dirty)) {
      if (typeof dirty.toString === "function") {
        dirty = dirty.toString();
        if (typeof dirty !== "string") {
          throw typeErrorCreate("dirty is not a string, aborting");
        }
      } else {
        throw typeErrorCreate("toString is not a function");
      }
    }
    if (!DOMPurify.isSupported) {
      return dirty;
    }
    if (!SET_CONFIG) {
      _parseConfig(cfg);
    }
    DOMPurify.removed = [];
    if (typeof dirty === "string") {
      IN_PLACE = false;
    }
    if (IN_PLACE) {
      if (dirty.nodeName) {
        const tagName = transformCaseFunc(dirty.nodeName);
        if (!ALLOWED_TAGS[tagName] || FORBID_TAGS[tagName]) {
          throw typeErrorCreate("root node is forbidden and cannot be sanitized in-place");
        }
      }
    } else if (dirty instanceof Node) {
      body = _initDocument("<!---->");
      importedNode = body.ownerDocument.importNode(dirty, true);
      if (importedNode.nodeType === NODE_TYPE.element && importedNode.nodeName === "BODY") {
        body = importedNode;
      } else if (importedNode.nodeName === "HTML") {
        body = importedNode;
      } else {
        body.appendChild(importedNode);
      }
    } else {
      if (!RETURN_DOM && !SAFE_FOR_TEMPLATES && !WHOLE_DOCUMENT && // eslint-disable-next-line unicorn/prefer-includes
      dirty.indexOf("<") === -1) {
        return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? trustedTypesPolicy.createHTML(dirty) : dirty;
      }
      body = _initDocument(dirty);
      if (!body) {
        return RETURN_DOM ? null : RETURN_TRUSTED_TYPE ? emptyHTML : "";
      }
    }
    if (body && FORCE_BODY) {
      _forceRemove(body.firstChild);
    }
    const nodeIterator = _createNodeIterator(IN_PLACE ? dirty : body);
    while (currentNode = nodeIterator.nextNode()) {
      _sanitizeElements(currentNode);
      _sanitizeAttributes(currentNode);
      if (currentNode.content instanceof DocumentFragment) {
        _sanitizeShadowDOM(currentNode.content);
      }
    }
    if (IN_PLACE) {
      return dirty;
    }
    if (RETURN_DOM) {
      if (RETURN_DOM_FRAGMENT) {
        returnNode = createDocumentFragment.call(body.ownerDocument);
        while (body.firstChild) {
          returnNode.appendChild(body.firstChild);
        }
      } else {
        returnNode = body;
      }
      if (ALLOWED_ATTR.shadowroot || ALLOWED_ATTR.shadowrootmode) {
        returnNode = importNode.call(originalDocument, returnNode, true);
      }
      return returnNode;
    }
    let serializedHTML = WHOLE_DOCUMENT ? body.outerHTML : body.innerHTML;
    if (WHOLE_DOCUMENT && ALLOWED_TAGS["!doctype"] && body.ownerDocument && body.ownerDocument.doctype && body.ownerDocument.doctype.name && regExpTest(DOCTYPE_NAME, body.ownerDocument.doctype.name)) {
      serializedHTML = "<!DOCTYPE " + body.ownerDocument.doctype.name + ">\n" + serializedHTML;
    }
    if (SAFE_FOR_TEMPLATES) {
      arrayForEach([MUSTACHE_EXPR2, ERB_EXPR2, TMPLIT_EXPR2], (expr) => {
        serializedHTML = stringReplace(serializedHTML, expr, " ");
      });
    }
    return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? trustedTypesPolicy.createHTML(serializedHTML) : serializedHTML;
  };
  DOMPurify.setConfig = function() {
    let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
    _parseConfig(cfg);
    SET_CONFIG = true;
  };
  DOMPurify.clearConfig = function() {
    CONFIG = null;
    SET_CONFIG = false;
  };
  DOMPurify.isValidAttribute = function(tag, attr, value) {
    if (!CONFIG) {
      _parseConfig({});
    }
    const lcTag = transformCaseFunc(tag);
    const lcName = transformCaseFunc(attr);
    return _isValidAttribute(lcTag, lcName, value);
  };
  DOMPurify.addHook = function(entryPoint, hookFunction) {
    if (typeof hookFunction !== "function") {
      return;
    }
    arrayPush(hooks[entryPoint], hookFunction);
  };
  DOMPurify.removeHook = function(entryPoint, hookFunction) {
    if (hookFunction !== void 0) {
      const index = arrayLastIndexOf(hooks[entryPoint], hookFunction);
      return index === -1 ? void 0 : arraySplice(hooks[entryPoint], index, 1)[0];
    }
    return arrayPop(hooks[entryPoint]);
  };
  DOMPurify.removeHooks = function(entryPoint) {
    hooks[entryPoint] = [];
  };
  DOMPurify.removeAllHooks = function() {
    hooks = _createHooksMap();
  };
  return DOMPurify;
}
var entries, setPrototypeOf, isFrozen, getPrototypeOf, getOwnPropertyDescriptor, freeze, seal, create, apply, construct, arrayForEach, arrayLastIndexOf, arrayPop, arrayPush, arraySplice, stringToLowerCase, stringToString, stringMatch, stringReplace, stringIndexOf, stringTrim, objectHasOwnProperty, regExpTest, typeErrorCreate, html$1, svg$1, svgFilters, svgDisallowed, mathMl$1, mathMlDisallowed, text, html, svg, mathMl, xml, MUSTACHE_EXPR, ERB_EXPR, TMPLIT_EXPR, DATA_ATTR, ARIA_ATTR, IS_ALLOWED_URI, IS_SCRIPT_OR_DATA, ATTR_WHITESPACE, DOCTYPE_NAME, CUSTOM_ELEMENT, EXPRESSIONS, NODE_TYPE, getGlobal, _createTrustedTypesPolicy, _createHooksMap, purify;
var init_purify_es = __esm({
  "node_modules/dompurify/dist/purify.es.mjs"() {
    ({
      entries,
      setPrototypeOf,
      isFrozen,
      getPrototypeOf,
      getOwnPropertyDescriptor
    } = Object);
    ({
      freeze,
      seal,
      create
    } = Object);
    ({
      apply,
      construct
    } = typeof Reflect !== "undefined" && Reflect);
    if (!freeze) {
      freeze = function freeze2(x) {
        return x;
      };
    }
    if (!seal) {
      seal = function seal2(x) {
        return x;
      };
    }
    if (!apply) {
      apply = function apply2(func, thisArg) {
        for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) {
          args[_key - 2] = arguments[_key];
        }
        return func.apply(thisArg, args);
      };
    }
    if (!construct) {
      construct = function construct2(Func) {
        for (var _len2 = arguments.length, args = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
          args[_key2 - 1] = arguments[_key2];
        }
        return new Func(...args);
      };
    }
    arrayForEach = unapply(Array.prototype.forEach);
    arrayLastIndexOf = unapply(Array.prototype.lastIndexOf);
    arrayPop = unapply(Array.prototype.pop);
    arrayPush = unapply(Array.prototype.push);
    arraySplice = unapply(Array.prototype.splice);
    stringToLowerCase = unapply(String.prototype.toLowerCase);
    stringToString = unapply(String.prototype.toString);
    stringMatch = unapply(String.prototype.match);
    stringReplace = unapply(String.prototype.replace);
    stringIndexOf = unapply(String.prototype.indexOf);
    stringTrim = unapply(String.prototype.trim);
    objectHasOwnProperty = unapply(Object.prototype.hasOwnProperty);
    regExpTest = unapply(RegExp.prototype.test);
    typeErrorCreate = unconstruct(TypeError);
    html$1 = freeze(["a", "abbr", "acronym", "address", "area", "article", "aside", "audio", "b", "bdi", "bdo", "big", "blink", "blockquote", "body", "br", "button", "canvas", "caption", "center", "cite", "code", "col", "colgroup", "content", "data", "datalist", "dd", "decorator", "del", "details", "dfn", "dialog", "dir", "div", "dl", "dt", "element", "em", "fieldset", "figcaption", "figure", "font", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hgroup", "hr", "html", "i", "img", "input", "ins", "kbd", "label", "legend", "li", "main", "map", "mark", "marquee", "menu", "menuitem", "meter", "nav", "nobr", "ol", "optgroup", "option", "output", "p", "picture", "pre", "progress", "q", "rp", "rt", "ruby", "s", "samp", "search", "section", "select", "shadow", "slot", "small", "source", "spacer", "span", "strike", "strong", "style", "sub", "summary", "sup", "table", "tbody", "td", "template", "textarea", "tfoot", "th", "thead", "time", "tr", "track", "tt", "u", "ul", "var", "video", "wbr"]);
    svg$1 = freeze(["svg", "a", "altglyph", "altglyphdef", "altglyphitem", "animatecolor", "animatemotion", "animatetransform", "circle", "clippath", "defs", "desc", "ellipse", "enterkeyhint", "exportparts", "filter", "font", "g", "glyph", "glyphref", "hkern", "image", "inputmode", "line", "lineargradient", "marker", "mask", "metadata", "mpath", "part", "path", "pattern", "polygon", "polyline", "radialgradient", "rect", "stop", "style", "switch", "symbol", "text", "textpath", "title", "tref", "tspan", "view", "vkern"]);
    svgFilters = freeze(["feBlend", "feColorMatrix", "feComponentTransfer", "feComposite", "feConvolveMatrix", "feDiffuseLighting", "feDisplacementMap", "feDistantLight", "feDropShadow", "feFlood", "feFuncA", "feFuncB", "feFuncG", "feFuncR", "feGaussianBlur", "feImage", "feMerge", "feMergeNode", "feMorphology", "feOffset", "fePointLight", "feSpecularLighting", "feSpotLight", "feTile", "feTurbulence"]);
    svgDisallowed = freeze(["animate", "color-profile", "cursor", "discard", "font-face", "font-face-format", "font-face-name", "font-face-src", "font-face-uri", "foreignobject", "hatch", "hatchpath", "mesh", "meshgradient", "meshpatch", "meshrow", "missing-glyph", "script", "set", "solidcolor", "unknown", "use"]);
    mathMl$1 = freeze(["math", "menclose", "merror", "mfenced", "mfrac", "mglyph", "mi", "mlabeledtr", "mmultiscripts", "mn", "mo", "mover", "mpadded", "mphantom", "mroot", "mrow", "ms", "mspace", "msqrt", "mstyle", "msub", "msup", "msubsup", "mtable", "mtd", "mtext", "mtr", "munder", "munderover", "mprescripts"]);
    mathMlDisallowed = freeze(["maction", "maligngroup", "malignmark", "mlongdiv", "mscarries", "mscarry", "msgroup", "mstack", "msline", "msrow", "semantics", "annotation", "annotation-xml", "mprescripts", "none"]);
    text = freeze(["#text"]);
    html = freeze(["accept", "action", "align", "alt", "autocapitalize", "autocomplete", "autopictureinpicture", "autoplay", "background", "bgcolor", "border", "capture", "cellpadding", "cellspacing", "checked", "cite", "class", "clear", "color", "cols", "colspan", "controls", "controlslist", "coords", "crossorigin", "datetime", "decoding", "default", "dir", "disabled", "disablepictureinpicture", "disableremoteplayback", "download", "draggable", "enctype", "enterkeyhint", "exportparts", "face", "for", "headers", "height", "hidden", "high", "href", "hreflang", "id", "inert", "inputmode", "integrity", "ismap", "kind", "label", "lang", "list", "loading", "loop", "low", "max", "maxlength", "media", "method", "min", "minlength", "multiple", "muted", "name", "nonce", "noshade", "novalidate", "nowrap", "open", "optimum", "part", "pattern", "placeholder", "playsinline", "popover", "popovertarget", "popovertargetaction", "poster", "preload", "pubdate", "radiogroup", "readonly", "rel", "required", "rev", "reversed", "role", "rows", "rowspan", "spellcheck", "scope", "selected", "shape", "size", "sizes", "slot", "span", "srclang", "start", "src", "srcset", "step", "style", "summary", "tabindex", "title", "translate", "type", "usemap", "valign", "value", "width", "wrap", "xmlns", "slot"]);
    svg = freeze(["accent-height", "accumulate", "additive", "alignment-baseline", "amplitude", "ascent", "attributename", "attributetype", "azimuth", "basefrequency", "baseline-shift", "begin", "bias", "by", "class", "clip", "clippathunits", "clip-path", "clip-rule", "color", "color-interpolation", "color-interpolation-filters", "color-profile", "color-rendering", "cx", "cy", "d", "dx", "dy", "diffuseconstant", "direction", "display", "divisor", "dur", "edgemode", "elevation", "end", "exponent", "fill", "fill-opacity", "fill-rule", "filter", "filterunits", "flood-color", "flood-opacity", "font-family", "font-size", "font-size-adjust", "font-stretch", "font-style", "font-variant", "font-weight", "fx", "fy", "g1", "g2", "glyph-name", "glyphref", "gradientunits", "gradienttransform", "height", "href", "id", "image-rendering", "in", "in2", "intercept", "k", "k1", "k2", "k3", "k4", "kerning", "keypoints", "keysplines", "keytimes", "lang", "lengthadjust", "letter-spacing", "kernelmatrix", "kernelunitlength", "lighting-color", "local", "marker-end", "marker-mid", "marker-start", "markerheight", "markerunits", "markerwidth", "maskcontentunits", "maskunits", "max", "mask", "mask-type", "media", "method", "mode", "min", "name", "numoctaves", "offset", "operator", "opacity", "order", "orient", "orientation", "origin", "overflow", "paint-order", "path", "pathlength", "patterncontentunits", "patterntransform", "patternunits", "points", "preservealpha", "preserveaspectratio", "primitiveunits", "r", "rx", "ry", "radius", "refx", "refy", "repeatcount", "repeatdur", "restart", "result", "rotate", "scale", "seed", "shape-rendering", "slope", "specularconstant", "specularexponent", "spreadmethod", "startoffset", "stddeviation", "stitchtiles", "stop-color", "stop-opacity", "stroke-dasharray", "stroke-dashoffset", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "stroke-opacity", "stroke", "stroke-width", "style", "surfacescale", "systemlanguage", "tabindex", "tablevalues", "targetx", "targety", "transform", "transform-origin", "text-anchor", "text-decoration", "text-rendering", "textlength", "type", "u1", "u2", "unicode", "values", "viewbox", "visibility", "version", "vert-adv-y", "vert-origin-x", "vert-origin-y", "width", "word-spacing", "wrap", "writing-mode", "xchannelselector", "ychannelselector", "x", "x1", "x2", "xmlns", "y", "y1", "y2", "z", "zoomandpan"]);
    mathMl = freeze(["accent", "accentunder", "align", "bevelled", "close", "columnsalign", "columnlines", "columnspan", "denomalign", "depth", "dir", "display", "displaystyle", "encoding", "fence", "frame", "height", "href", "id", "largeop", "length", "linethickness", "lspace", "lquote", "mathbackground", "mathcolor", "mathsize", "mathvariant", "maxsize", "minsize", "movablelimits", "notation", "numalign", "open", "rowalign", "rowlines", "rowspacing", "rowspan", "rspace", "rquote", "scriptlevel", "scriptminsize", "scriptsizemultiplier", "selection", "separator", "separators", "stretchy", "subscriptshift", "supscriptshift", "symmetric", "voffset", "width", "xmlns"]);
    xml = freeze(["xlink:href", "xml:id", "xlink:title", "xml:space", "xmlns:xlink"]);
    MUSTACHE_EXPR = seal(/\{\{[\w\W]*|[\w\W]*\}\}/gm);
    ERB_EXPR = seal(/<%[\w\W]*|[\w\W]*%>/gm);
    TMPLIT_EXPR = seal(/\$\{[\w\W]*/gm);
    DATA_ATTR = seal(/^data-[\-\w.\u00B7-\uFFFF]+$/);
    ARIA_ATTR = seal(/^aria-[\-\w]+$/);
    IS_ALLOWED_URI = seal(
      /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i
      // eslint-disable-line no-useless-escape
    );
    IS_SCRIPT_OR_DATA = seal(/^(?:\w+script|data):/i);
    ATTR_WHITESPACE = seal(
      /[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g
      // eslint-disable-line no-control-regex
    );
    DOCTYPE_NAME = seal(/^html$/i);
    CUSTOM_ELEMENT = seal(/^[a-z][.\w]*(-[.\w]+)+$/i);
    EXPRESSIONS = /* @__PURE__ */ Object.freeze({
      __proto__: null,
      ARIA_ATTR,
      ATTR_WHITESPACE,
      CUSTOM_ELEMENT,
      DATA_ATTR,
      DOCTYPE_NAME,
      ERB_EXPR,
      IS_ALLOWED_URI,
      IS_SCRIPT_OR_DATA,
      MUSTACHE_EXPR,
      TMPLIT_EXPR
    });
    NODE_TYPE = {
      element: 1,
      attribute: 2,
      text: 3,
      cdataSection: 4,
      entityReference: 5,
      // Deprecated
      entityNode: 6,
      // Deprecated
      progressingInstruction: 7,
      comment: 8,
      document: 9,
      documentType: 10,
      documentFragment: 11,
      notation: 12
      // Deprecated
    };
    getGlobal = function getGlobal2() {
      return typeof window === "undefined" ? null : window;
    };
    _createTrustedTypesPolicy = function _createTrustedTypesPolicy2(trustedTypes, purifyHostElement) {
      if (typeof trustedTypes !== "object" || typeof trustedTypes.createPolicy !== "function") {
        return null;
      }
      let suffix = null;
      const ATTR_NAME = "data-tt-policy-suffix";
      if (purifyHostElement && purifyHostElement.hasAttribute(ATTR_NAME)) {
        suffix = purifyHostElement.getAttribute(ATTR_NAME);
      }
      const policyName = "dompurify" + (suffix ? "#" + suffix : "");
      try {
        return trustedTypes.createPolicy(policyName, {
          createHTML(html2) {
            return html2;
          },
          createScriptURL(scriptUrl) {
            return scriptUrl;
          }
        });
      } catch (_) {
        console.warn("TrustedTypes policy " + policyName + " could not be created.");
        return null;
      }
    };
    _createHooksMap = function _createHooksMap2() {
      return {
        afterSanitizeAttributes: [],
        afterSanitizeElements: [],
        afterSanitizeShadowDOM: [],
        beforeSanitizeAttributes: [],
        beforeSanitizeElements: [],
        beforeSanitizeShadowDOM: [],
        uponSanitizeAttribute: [],
        uponSanitizeElement: [],
        uponSanitizeShadowNode: []
      };
    };
    purify = createDOMPurify();
  }
});

// ts/ollamaClient.ts
function getOllamaUrl() {
  return localStorage.getItem(OLLAMA_URL_KEY)?.trim() || DEFAULT_OLLAMA_URL;
}
function setOllamaUrl(url) {
  const trimmed = url.trim();
  if (trimmed && trimmed !== DEFAULT_OLLAMA_URL) {
    localStorage.setItem(OLLAMA_URL_KEY, trimmed);
  } else {
    localStorage.removeItem(OLLAMA_URL_KEY);
  }
  ollamaAvailable = false;
  cachedModels = [];
}
async function checkOllamaConnection() {
  try {
    const url = getOllamaUrl();
    const res = await fetch(`${url}/api/tags`, {
      method: "GET",
      signal: AbortSignal.timeout(3e3)
    });
    if (!res.ok) {
      ollamaAvailable = false;
      cachedModels = [];
      return false;
    }
    const data = await res.json();
    ollamaAvailable = true;
    cachedModels = parseModels(data);
    return true;
  } catch {
    ollamaAvailable = false;
    cachedModels = [];
    return false;
  }
}
function isOllamaAvailable() {
  return ollamaAvailable;
}
function parseModels(data) {
  const models = data?.models;
  if (!Array.isArray(models)) return [];
  return models.map((m) => {
    const name = m.name || "";
    const displayName = name.replace(/:latest$/, "");
    return {
      id: name,
      label: displayName,
      short: displayName
    };
  });
}
async function fetchOllamaModels() {
  if (cachedModels.length > 0) return cachedModels;
  await checkOllamaConnection();
  return cachedModels;
}
function detectOS() {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("win")) return "windows";
  if (ua.includes("mac")) return "mac";
  return "linux";
}
function getOllamaDownloadUrl() {
  const os = detectOS();
  switch (os) {
    case "windows":
      return "https://ollama.com/download/OllamaSetup.exe";
    case "mac":
      return "https://ollama.com/download/Ollama-darwin.zip";
    case "linux":
      return "https://ollama.com/download/ollama-linux-amd64.tgz";
  }
}
function downloadOllamaInstaller() {
  window.open(getOllamaDownloadUrl(), "_blank");
}
function detectClientSpecs() {
  const sysRamGB = navigator.deviceMemory || 0;
  const cpuCores = navigator.hardwareConcurrency || 0;
  let gpuName = "";
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (gl) {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      if (ext) {
        gpuName = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "";
      }
    }
  } catch {
  }
  let vramGB = 0;
  let hasGpu = false;
  if (gpuName) {
    const isIntegrated = /Intel|UHD|Iris|HD Graphics/i.test(gpuName) && !/Arc/i.test(gpuName);
    hasGpu = !isIntegrated;
    for (const [pattern, vram] of GPU_VRAM_MAP) {
      if (pattern.test(gpuName)) {
        vramGB = vram;
        break;
      }
    }
    if (/Apple\s*M/i.test(gpuName) && vramGB === 0) {
      vramGB = 8;
      hasGpu = true;
    }
  }
  return { sysRamGB, cpuCores, gpuName, vramGB, hasGpu };
}
function getRecommendedModels(specs) {
  const recommended = /* @__PURE__ */ new Set();
  let availableGB;
  if (specs.vramGB > 0) {
    availableGB = specs.vramGB;
  } else if (specs.sysRamGB > 0) {
    availableGB = Math.floor(specs.sysRamGB * 0.6);
  } else {
    availableGB = specs.cpuCores >= 8 ? 8 : 4;
  }
  const runnable = OLLAMA_CATALOG.filter((m) => m.vramGB <= availableGB);
  const bestKorean = runnable.filter((m) => m.koreanSupport).sort((a, b) => b.vramGB - a.vramGB)[0];
  if (bestKorean) recommended.add(bestKorean.name);
  const bestGeneral = runnable.filter((m) => m.category === "\uBC94\uC6A9" && !m.koreanSupport).sort((a, b) => b.vramGB - a.vramGB)[0];
  if (bestGeneral) recommended.add(bestGeneral.name);
  const bestCoding = runnable.filter((m) => m.category === "\uCF54\uB529").sort((a, b) => b.vramGB - a.vramGB)[0];
  if (bestCoding) recommended.add(bestCoding.name);
  if (recommended.size === 0 && OLLAMA_CATALOG.length > 0) {
    const smallest = [...OLLAMA_CATALOG].sort((a, b) => a.vramGB - b.vramGB)[0];
    recommended.add(smallest.name);
  }
  return recommended;
}
async function pullOllamaModel(modelName, onProgress, onDone, onError) {
  const url = getOllamaUrl();
  try {
    const res = await fetch(`${url}/api/pull`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: modelName, stream: true })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `HTTP ${res.status}`);
    }
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No response body");
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed);
          const status = parsed.status || "";
          let percent = 0;
          if (parsed.total && parsed.completed) {
            percent = Math.round(parsed.completed / parsed.total * 100);
          }
          if (status === "success") {
            await checkOllamaConnection();
            onDone();
            return;
          }
          onProgress(status, percent);
        } catch {
        }
      }
    }
    if (buffer.trim()) {
      try {
        const parsed = JSON.parse(buffer.trim());
        if (parsed.status === "success") {
          await checkOllamaConnection();
          onDone();
          return;
        }
        const percent = parsed.total && parsed.completed ? Math.round(parsed.completed / parsed.total * 100) : 0;
        onProgress(parsed.status || "", percent);
      } catch {
      }
    }
    await checkOllamaConnection();
    onDone();
  } catch (err) {
    onError(err instanceof Error ? err : new Error(String(err)));
  }
}
async function streamOllamaChat(model, messages, systemPrompt, onChunk, onDone, onError, onThinking, signal) {
  const url = getOllamaUrl();
  const ollamaMessages = [
    { role: "system", content: systemPrompt },
    ...messages.map((m) => ({
      role: m.role,
      content: m.content
    }))
  ];
  try {
    const res = await fetch(`${url}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: ollamaMessages,
        stream: true
      }),
      signal
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `Ollama HTTP ${res.status}`);
    }
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No response body");
    const decoder = new TextDecoder();
    let buffer = "";
    let inThinking = false;
    const processContent = (content) => {
      if (!content) return;
      if (content.includes("<think>")) inThinking = true;
      if (inThinking && onThinking) {
        const cleaned = content.replace(/<\/?think>/g, "");
        if (cleaned) onThinking(cleaned);
        if (content.includes("</think>")) inThinking = false;
      } else {
        onChunk(content);
      }
    };
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed);
          processContent(parsed.message?.content || "");
          if (parsed.done === true) {
            onDone();
            return;
          }
        } catch {
        }
      }
    }
    if (buffer.trim()) {
      try {
        const parsed = JSON.parse(buffer.trim());
        processContent(parsed.message?.content || "");
      } catch {
      }
    }
    onDone();
  } catch (err) {
    onError(err instanceof Error ? err : new Error(String(err)));
  }
}
function setOnModelsChanged(cb) {
  onModelsChanged = cb;
}
function showOllamaInstallGuide() {
  if (guideOverlay) return;
  guideOverlay = document.createElement("div");
  guideOverlay.className = "ai-ollama-install-guide";
  const content = document.createElement("div");
  content.className = "ai-ollama-install-content";
  guideOverlay.appendChild(content);
  guideOverlay.addEventListener("click", (e) => {
    if (e.target === guideOverlay) closeGuide();
  });
  document.body.appendChild(guideOverlay);
  renderCatalog(content);
}
function closeGuide() {
  if (guideOverlay) {
    guideOverlay.remove();
    guideOverlay = null;
  }
}
function renderCatalog(container) {
  const categories = ["\uC804\uCCB4", "\uCD94\uCC9C", "\uBC94\uC6A9", "\uCF54\uB529", "\uBA40\uD2F0\uBAA8\uB2EC", "\uCD94\uB860"];
  const installedNames = new Set(cachedModels.map((m) => m.id));
  const specs = detectClientSpecs();
  const recommendedNames = getRecommendedModels(specs);
  let specsHtml = "";
  if (specs.gpuName) {
    const gpuShort = specs.gpuName.substring(0, 45);
    specsHtml += `GPU: ${gpuShort}`;
    if (specs.vramGB > 0) specsHtml += ` (VRAM ${specs.vramGB} GB)`;
  } else {
    specsHtml += "GPU \uAC10\uC9C0 \uBD88\uAC00";
  }
  if (!specs.hasGpu) specsHtml += " \xB7 CPU \uBAA8\uB4DC\uB85C \uC2E4\uD589 (\uB290\uB9BC)";
  const ollamaStatusHtml = ollamaAvailable ? '<span class="ai-key-dot set"></span><span>Ollama \uC5F0\uACB0\uB428</span>' : '<span class="ai-key-dot unset"></span><span>Ollama \uBBF8\uC124\uCE58 \u2014 \uBAA8\uB378 \uC120\uD0DD \uC2DC \uC790\uB3D9 \uC124\uCE58\uB429\uB2C8\uB2E4</span>';
  container.innerHTML = `
        <div class="ai-ollama-install-header">
            <div>
                <h3>\uB85C\uCEEC AI \uBAA8\uB378</h3>
            </div>
            <button class="ai-ollama-install-close" type="button">&times;</button>
        </div>
        <div class="ai-ollama-status-bar">${ollamaStatusHtml}</div>
        <div class="ai-ollama-specs-bar">
            <span class="ai-ollama-specs-label">\uB0B4 PC:</span>
            <span class="ai-ollama-specs-value">${specsHtml}</span>
        </div>
        <div class="ai-ollama-catalog-tabs"></div>
        <div class="ai-ollama-catalog-list"></div>
        <div class="ai-ollama-catalog-hint">
            GPU VRAM\uC774 \uBD80\uC871\uD574\uB3C4 \uC2DC\uC2A4\uD15C RAM\uC73C\uB85C \uC2E4\uD589 \uAC00\uB2A5\uD569\uB2C8\uB2E4 (\uC18D\uB3C4 \uC800\uD558)<br>
            \uC124\uCE58 \uC644\uB8CC \uD6C4 AI \uCC44\uD305 \uB4DC\uB86D\uB2E4\uC6B4\uC5D0\uC11C \uBAA8\uB378\uC744 \uC120\uD0DD\uD558\uC138\uC694
        </div>
    `;
  container.querySelector(".ai-ollama-install-close")?.addEventListener("click", closeGuide);
  const tabsEl = container.querySelector(".ai-ollama-catalog-tabs");
  const listEl = container.querySelector(".ai-ollama-catalog-list");
  let activeCategory = "\uC804\uCCB4";
  function renderTabs() {
    tabsEl.innerHTML = "";
    for (const cat of categories) {
      const tab = document.createElement("button");
      tab.className = "ai-ollama-catalog-tab" + (cat === activeCategory ? " active" : "");
      tab.textContent = cat;
      tab.addEventListener("click", () => {
        activeCategory = cat;
        renderTabs();
        renderModelList();
      });
      tabsEl.appendChild(tab);
    }
  }
  function renderModelList() {
    listEl.innerHTML = "";
    let filtered;
    if (activeCategory === "\uC804\uCCB4") {
      filtered = OLLAMA_CATALOG;
    } else if (activeCategory === "\uCD94\uCC9C") {
      filtered = OLLAMA_CATALOG.filter((m) => recommendedNames.has(m.name));
    } else {
      filtered = OLLAMA_CATALOG.filter((m) => m.category === activeCategory);
    }
    for (const model of filtered) {
      const isInstalled = installedNames.has(model.name) || installedNames.has(model.name.replace(/:latest$/, ""));
      const isRecommended = recommendedNames.has(model.name);
      const availableVram = specs.vramGB > 0 ? specs.vramGB : specs.sysRamGB > 0 ? Math.floor(specs.sysRamGB * 0.6) : 999;
      const tooHeavy = model.vramGB > availableVram;
      const card = document.createElement("div");
      card.className = "ai-ollama-model-card" + (tooHeavy ? " too-heavy" : "");
      let tagsHtml = "";
      if (isRecommended) {
        tagsHtml += '<span class="ai-ollama-model-tag recommended">\uCD94\uCC9C</span>';
      }
      tagsHtml += model.features.map(
        (f) => `<span class="ai-ollama-model-tag">${f}</span>`
      ).join("");
      if (model.koreanSupport) {
        tagsHtml += '<span class="ai-ollama-model-tag korean">\uD55C\uAD6D\uC5B4</span>';
      }
      if (tooHeavy) {
        tagsHtml += '<span class="ai-ollama-model-tag warning">\uC0AC\uC591 \uBD80\uC871</span>';
      }
      card.innerHTML = `
                <div class="ai-ollama-model-info">
                    <div class="ai-ollama-model-name">${model.label} <span class="ai-ollama-model-params">${model.params}</span></div>
                    <div class="ai-ollama-model-specs">${model.size} \uB2E4\uC6B4\uB85C\uB4DC \xB7 GPU VRAM ${model.vramRequired} \uAD8C\uC7A5${tooHeavy ? " (\uB0B4 GPU: " + (specs.vramGB > 0 ? specs.vramGB + " GB" : "\uAC10\uC9C0 \uBD88\uAC00") + ")" : ""}</div>
                    <div class="ai-ollama-model-tags">${tagsHtml}</div>
                </div>
                <div class="ai-ollama-model-action">
                    ${isInstalled ? '<span class="ai-ollama-model-installed">\uC124\uCE58\uB428</span>' : '<button class="ai-ollama-model-install-btn" type="button">\uC124\uCE58</button>'}
                    <div class="ai-ollama-model-progress" style="display:none">
                        <div class="ai-ollama-model-progress-bar"><div class="ai-ollama-model-progress-fill"></div></div>
                        <span class="ai-ollama-model-progress-text">0%</span>
                    </div>
                </div>
            `;
      if (!isInstalled) {
        const installBtn = card.querySelector(".ai-ollama-model-install-btn");
        const progressEl = card.querySelector(".ai-ollama-model-progress");
        const progressFill = card.querySelector(".ai-ollama-model-progress-fill");
        const progressText = card.querySelector(".ai-ollama-model-progress-text");
        let waitingForOllama = false;
        installBtn.addEventListener("click", async () => {
          if (!ollamaAvailable) {
            installBtn.textContent = "\uC5F0\uACB0 \uD655\uC778 \uC911...";
            installBtn.disabled = true;
            const connected = await checkOllamaConnection();
            installBtn.disabled = false;
            if (connected) {
              installBtn.classList.remove("waiting");
              const statusBar = container.querySelector(".ai-ollama-status-bar");
              if (statusBar) statusBar.innerHTML = '<span class="ai-key-dot set"></span><span>Ollama \uC5F0\uACB0\uB428</span>';
              if (onModelsChanged) onModelsChanged(cachedModels);
            } else {
              if (!waitingForOllama) {
                downloadOllamaInstaller();
                waitingForOllama = true;
              }
              installBtn.textContent = "Ollama \uC124\uCE58 \uD6C4 \uB2E4\uC2DC \uD074\uB9AD";
              installBtn.classList.add("waiting");
              return;
            }
          }
          installBtn.style.display = "none";
          progressEl.style.display = "flex";
          await pullOllamaModel(
            model.name,
            (status, percent) => {
              progressFill.style.width = percent + "%";
              if (status.startsWith("pulling")) {
                progressText.textContent = `\uB2E4\uC6B4\uB85C\uB4DC ${percent}%`;
              } else if (status === "verifying sha256 digest") {
                progressText.textContent = "\uAC80\uC99D \uC911...";
              } else if (status.startsWith("writing")) {
                progressText.textContent = "\uC124\uCE58 \uC911...";
              } else {
                progressText.textContent = percent + "%";
              }
            },
            () => {
              installedNames.add(model.name);
              progressEl.style.display = "none";
              const actionEl = card.querySelector(".ai-ollama-model-action");
              actionEl.innerHTML = '<span class="ai-ollama-model-installed">\uC124\uCE58\uB428</span>';
              if (onModelsChanged) onModelsChanged(cachedModels);
            },
            (err) => {
              progressEl.style.display = "none";
              installBtn.style.display = "";
              installBtn.textContent = "\uC7AC\uC2DC\uB3C4";
              alert(`\uBAA8\uB378 \uC124\uCE58 \uC2E4\uD328: ${err.message}`);
            }
          );
        });
      }
      listEl.appendChild(card);
    }
  }
  renderTabs();
  renderModelList();
}
var OLLAMA_CATALOG, OLLAMA_URL_KEY, DEFAULT_OLLAMA_URL, ollamaAvailable, cachedModels, GPU_VRAM_MAP, guideOverlay, onModelsChanged;
var init_ollamaClient = __esm({
  "ts/ollamaClient.ts"() {
    OLLAMA_CATALOG = [
      // 범용 — 경량
      { name: "gemma3:4b", label: "Gemma 3", params: "4B", size: "2.5 GB", vramRequired: "4 GB", vramGB: 4, category: "\uBC94\uC6A9", features: ["\uBA40\uD2F0\uBAA8\uB2EC", "128K \uCEE8\uD14D\uC2A4\uD2B8", "140\uAC1C \uC5B8\uC5B4"], koreanSupport: true },
      { name: "llama3.2:3b", label: "Llama 3.2", params: "3B", size: "1.9 GB", vramRequired: "4 GB", vramGB: 4, category: "\uBC94\uC6A9", features: ["\uCD08\uACBD\uB7C9", "Meta"], koreanSupport: false },
      { name: "llama3.1:8b", label: "Llama 3.1", params: "8B", size: "4.7 GB", vramRequired: "6 GB", vramGB: 6, category: "\uBC94\uC6A9", features: ["\uBC94\uC6A9", "Meta"], koreanSupport: false },
      { name: "mistral:7b", label: "Mistral", params: "7B", size: "4.1 GB", vramRequired: "6 GB", vramGB: 6, category: "\uBC94\uC6A9", features: ["\uBE60\uB984", "Mistral AI"], koreanSupport: false },
      { name: "phi4:14b", label: "Phi 4", params: "14B", size: "8.4 GB", vramRequired: "10 GB", vramGB: 10, category: "\uBC94\uC6A9", features: ["\uCD94\uB860 \uD2B9\uD654", "Microsoft"], koreanSupport: false },
      { name: "llama3.1:70b", label: "Llama 3.1", params: "70B", size: "40 GB", vramRequired: "48 GB", vramGB: 48, category: "\uBC94\uC6A9", features: ["\uACE0\uC131\uB2A5", "Meta"], koreanSupport: false },
      // 한국어 우수
      { name: "qwen3.5:4b", label: "Qwen 3.5", params: "4B", size: "2.6 GB", vramRequired: "4 GB", vramGB: 4, category: "\uBC94\uC6A9", features: ["\uD55C\uAD6D\uC5B4 \uC6B0\uC218", "Alibaba"], koreanSupport: true },
      { name: "qwen3.5:9b", label: "Qwen 3.5", params: "9B", size: "5.5 GB", vramRequired: "8 GB", vramGB: 8, category: "\uBC94\uC6A9", features: ["\uD55C\uAD6D\uC5B4 \uC6B0\uC218", "Alibaba"], koreanSupport: true },
      // 추론
      { name: "deepseek-r1:7b", label: "DeepSeek R1", params: "7B", size: "4.7 GB", vramRequired: "6 GB", vramGB: 6, category: "\uCD94\uB860", features: ["\uCCB4\uC778\uC624\uBE0C\uC53D\uD0B9", "\uC218\uD559/\uB17C\uB9AC"], koreanSupport: false },
      { name: "deepseek-r1:14b", label: "DeepSeek R1", params: "14B", size: "9.0 GB", vramRequired: "10 GB", vramGB: 10, category: "\uCD94\uB860", features: ["\uCCB4\uC778\uC624\uBE0C\uC53D\uD0B9", "\uC218\uD559/\uB17C\uB9AC"], koreanSupport: false },
      // 코딩
      { name: "qwen2.5-coder:7b", label: "Qwen Coder", params: "7B", size: "4.7 GB", vramRequired: "6 GB", vramGB: 6, category: "\uCF54\uB529", features: ["\uCF54\uB4DC \uC0DD\uC131", "Alibaba"], koreanSupport: false },
      // 멀티모달
      { name: "gemma3:12b", label: "Gemma 3", params: "12B", size: "7.6 GB", vramRequired: "10 GB", vramGB: 10, category: "\uBA40\uD2F0\uBAA8\uB2EC", features: ["\uC774\uBBF8\uC9C0+\uD14D\uC2A4\uD2B8", "128K", "Google"], koreanSupport: true },
      { name: "gemma3:27b", label: "Gemma 3", params: "27B", size: "16.9 GB", vramRequired: "20 GB", vramGB: 20, category: "\uBA40\uD2F0\uBAA8\uB2EC", features: ["\uC774\uBBF8\uC9C0+\uD14D\uC2A4\uD2B8", "128K", "Google"], koreanSupport: true }
    ];
    OLLAMA_URL_KEY = "gantt_ollama_url";
    DEFAULT_OLLAMA_URL = "http://localhost:11434";
    ollamaAvailable = false;
    cachedModels = [];
    GPU_VRAM_MAP = [
      // NVIDIA — 최신순
      [/RTX\s*50\s*90/i, 32],
      [/RTX\s*50\s*80/i, 16],
      [/RTX\s*50\s*70\s*Ti/i, 16],
      [/RTX\s*50\s*70/i, 12],
      [/RTX\s*50\s*60\s*Ti/i, 16],
      [/RTX\s*50\s*60/i, 8],
      [/RTX\s*40\s*90/i, 24],
      [/RTX\s*40\s*80/i, 16],
      [/RTX\s*40\s*70\s*Ti\s*S/i, 16],
      [/RTX\s*40\s*70\s*Ti/i, 12],
      [/RTX\s*40\s*70\s*S/i, 12],
      [/RTX\s*40\s*70/i, 12],
      [/RTX\s*40\s*60\s*Ti/i, 8],
      [/RTX\s*40\s*60/i, 8],
      [/RTX\s*30\s*90/i, 24],
      [/RTX\s*30\s*80\s*Ti/i, 12],
      [/RTX\s*30\s*80/i, 10],
      [/RTX\s*30\s*70\s*Ti/i, 8],
      [/RTX\s*30\s*70/i, 8],
      [/RTX\s*30\s*60\s*Ti/i, 8],
      [/RTX\s*30\s*60/i, 12],
      [/RTX\s*20\s*80\s*Ti/i, 11],
      [/RTX\s*20\s*80/i, 8],
      [/RTX\s*20\s*70/i, 8],
      [/RTX\s*20\s*60/i, 6],
      [/GTX\s*16\s*80/i, 6],
      [/GTX\s*16\s*60/i, 6],
      [/GTX\s*16\s*50/i, 4],
      [/GTX\s*10\s*80/i, 8],
      [/GTX\s*10\s*70/i, 8],
      [/GTX\s*10\s*60/i, 6],
      // Apple Silicon
      [/Apple\s*M4\s*Ultra/i, 192],
      [/Apple\s*M4\s*Max/i, 64],
      [/Apple\s*M4\s*Pro/i, 24],
      [/Apple\s*M4/i, 16],
      [/Apple\s*M3\s*Ultra/i, 192],
      [/Apple\s*M3\s*Max/i, 64],
      [/Apple\s*M3\s*Pro/i, 18],
      [/Apple\s*M3/i, 16],
      [/Apple\s*M2\s*Ultra/i, 192],
      [/Apple\s*M2\s*Max/i, 64],
      [/Apple\s*M2\s*Pro/i, 16],
      [/Apple\s*M2/i, 8],
      [/Apple\s*M1\s*Ultra/i, 128],
      [/Apple\s*M1\s*Max/i, 64],
      [/Apple\s*M1\s*Pro/i, 16],
      [/Apple\s*M1/i, 8],
      // AMD
      [/RX\s*7900\s*XT/i, 20],
      [/RX\s*7900/i, 24],
      [/RX\s*7800/i, 16],
      [/RX\s*7700/i, 12],
      [/RX\s*7600/i, 8],
      [/RX\s*6900/i, 16],
      [/RX\s*6800/i, 16],
      [/RX\s*6700/i, 12],
      [/RX\s*6600/i, 8]
    ];
    guideOverlay = null;
    onModelsChanged = null;
  }
});

// ts/aiChat.ts
function getProviderForModel(modelId) {
  for (const group of MODEL_GROUPS) {
    if (group.models.some((m) => m.id === modelId)) return group.providerKey;
  }
  return "anthropic";
}
function getModelInfo(modelId) {
  for (const group of MODEL_GROUPS) {
    const found = group.models.find((m) => m.id === modelId);
    if (found) return found;
  }
  return void 0;
}
function updateOllamaModels(models) {
  MODEL_GROUPS = MODEL_GROUPS.filter((g) => g.providerKey !== "ollama");
  if (models.length > 0) {
    MODEL_GROUPS.unshift({
      provider: "Ollama (\uB85C\uCEEC)",
      providerKey: "ollama",
      models
    });
  }
}
function buildSystemPrompt(context) {
  const parts = [
    "\uB2F9\uC2E0\uC740 \uD504\uB85C\uC81D\uD2B8 \uAD00\uB9AC AI \uC5B4\uC2DC\uC2A4\uD134\uD2B8\uC785\uB2C8\uB2E4.",
    "\uC0AC\uC6A9\uC790\uC758 \uAC04\uD2B8 \uCC28\uD2B8 \uD504\uB85C\uC81D\uD2B8\uC5D0 \uB300\uD574 \uB3C4\uC6C0\uC744 \uC90D\uB2C8\uB2E4.",
    "\uB9C8\uD06C\uB2E4\uC6B4 \uD615\uC2DD\uC73C\uB85C \uB2F5\uBCC0\uD558\uC138\uC694."
  ];
  const currentTask = context.currentTask;
  if (currentTask && currentTask.name) {
    let taskInfo = `\uD604\uC7AC \uD3B8\uC9D1 \uC911\uC778 \uD0DC\uC2A4\uD06C: "${currentTask.name}"`;
    if (currentTask.description) taskInfo += `
\uC124\uBA85: ${currentTask.description}`;
    if (currentTask.tags && currentTask.tags.length > 0) taskInfo += `
\uD0DC\uADF8: ${currentTask.tags.join(", ")}`;
    parts.push(taskInfo);
  }
  if (context.editorSelection) {
    parts.push(`\uC5D0\uB514\uD130\uC5D0\uC11C \uC120\uD0DD\uB41C \uD14D\uC2A4\uD2B8: "${context.editorSelection}"`);
  }
  if (context.taskSummary && context.taskSummary.length > 0) {
    const summary = context.taskSummary.slice(0, 20).map((t) => `- ${t.name}`).join("\n");
    parts.push(`\uD504\uB85C\uC81D\uD2B8\uC758 \uD0DC\uC2A4\uD06C \uBAA9\uB85D:
${summary}`);
  }
  return parts.join("\n\n");
}
function getApiKey(providerKey) {
  const val = localStorage.getItem(`gantt_ai_key_${providerKey}`);
  return val && val.trim() ? val.trim() : null;
}
function setApiKey(providerKey, key) {
  const trimmed = key.trim();
  if (trimmed) {
    localStorage.setItem(`gantt_ai_key_${providerKey}`, trimmed);
  } else {
    localStorage.removeItem(`gantt_ai_key_${providerKey}`);
  }
}
function clearApiKey(providerKey) {
  localStorage.removeItem(`gantt_ai_key_${providerKey}`);
}
function renderMarkdown(text2) {
  let html2 = text2.replace(/```(\w*)\n([\s\S]*?)```/g, (_m, lang, code) => `<pre><code class="lang-${lang}">${escapeHtml4(code)}</code></pre>`).replace(/`([^`]+)`/g, (_m, code) => `<code>${escapeHtml4(code)}</code>`).replace(/^### (.+)$/gm, "<h3>$1</h3>").replace(/^## (.+)$/gm, "<h2>$1</h2>").replace(/^# (.+)$/gm, "<h1>$1</h1>").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/^> (.+)$/gm, "<blockquote>$1</blockquote>").replace(/^[*-] (.+)$/gm, "<li>$1</li>").replace(/((?:<li>.*<\/li>\n?)+)/g, "<ul>$1</ul>").replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br>");
  if (!html2.startsWith("<")) html2 = "<p>" + html2 + "</p>";
  return purify.sanitize(html2);
}
function escapeHtml4(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function createModelDropdown() {
  const trigger = document.getElementById("aiModelDropdownTrigger");
  if (!trigger) return;
  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleDropdown();
  });
}
function toggleDropdown() {
  if (dropdownEl) {
    closeDropdown();
    return;
  }
  const trigger = document.getElementById("aiModelDropdownTrigger");
  trigger?.classList.add("open");
  dropdownEl = document.createElement("div");
  dropdownEl.className = "ai-model-dropdown";
  const ollamaGroup = MODEL_GROUPS.find((g) => g.providerKey === "ollama");
  if (!isOllamaAvailable() || !ollamaGroup) {
    const header = document.createElement("div");
    header.className = "ai-dropdown-ollama-header";
    const notice = document.createElement("div");
    notice.className = "ai-model-api-notice safe";
    notice.textContent = "\u{1F512} \uB0B4 \uCEF4\uD4E8\uD130\uC5D0\uC11C \uC2E4\uD589 \u2014 \uB370\uC774\uD130\uAC00 \uC678\uBD80\uB85C \uC804\uC1A1\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4";
    header.appendChild(notice);
    const installBtn = document.createElement("div");
    installBtn.className = "ai-dropdown-footer";
    installBtn.textContent = "Ollama \uB85C\uCEEC AI \uC124\uCE58\uD558\uAE30 \u2192";
    installBtn.addEventListener("click", () => {
      closeDropdown();
      showOllamaInstallGuide();
    });
    header.appendChild(installBtn);
    dropdownEl.appendChild(header);
  }
  let apiNoticeShown = false;
  let localNoticeShown = false;
  for (const group of MODEL_GROUPS) {
    const label = document.createElement("div");
    label.className = "ai-model-group-label";
    label.textContent = group.provider;
    dropdownEl.appendChild(label);
    if (group.providerKey === "ollama" && !localNoticeShown) {
      localNoticeShown = true;
      const notice = document.createElement("div");
      notice.className = "ai-model-api-notice safe";
      notice.textContent = "\u{1F512} \uB0B4 \uCEF4\uD4E8\uD130\uC5D0\uC11C \uC2E4\uD589 \u2014 \uB370\uC774\uD130\uAC00 \uC678\uBD80\uB85C \uC804\uC1A1\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4";
      dropdownEl.appendChild(notice);
    } else if (group.providerKey !== "ollama" && !apiNoticeShown) {
      apiNoticeShown = true;
      const notice = document.createElement("div");
      notice.className = "ai-model-api-notice";
      notice.textContent = "\u26A0 \uD074\uB77C\uC6B0\uB4DC API \u2014 \uB300\uD654 \uB0B4\uC6A9\uC774 \uC678\uBD80 \uC11C\uBC84\uB85C \uC804\uC1A1\uB429\uB2C8\uB2E4";
      dropdownEl.appendChild(notice);
    }
    for (const model of group.models) {
      const item = document.createElement("div");
      item.className = "ai-model-item" + (model.id === selectedModel ? " selected" : "");
      item.textContent = model.label;
      item.addEventListener("click", () => {
        selectedModel = model.id;
        localStorage.setItem("ai-selected-model", model.id);
        localStorage.setItem("ai-selected-model-label", model.short);
        const labelEl = document.getElementById("aiModelLabel");
        if (labelEl) labelEl.textContent = model.short;
        closeDropdown();
      });
      dropdownEl.appendChild(item);
    }
  }
  if (isOllamaAvailable()) {
    const footer = document.createElement("div");
    footer.className = "ai-dropdown-footer";
    footer.textContent = ollamaGroup && ollamaGroup.models.length > 0 ? "\uB85C\uCEEC \uBAA8\uB378 \uCD94\uAC00 \uC124\uCE58 \u2192" : "\uB85C\uCEEC AI \uBAA8\uB378 \uC124\uCE58\uD558\uAE30 \u2192";
    footer.addEventListener("click", () => {
      closeDropdown();
      showOllamaInstallGuide();
    });
    dropdownEl.appendChild(footer);
  }
  document.body.appendChild(dropdownEl);
  const triggerEl = document.getElementById("aiModelDropdownTrigger");
  if (triggerEl) {
    const rect = triggerEl.getBoundingClientRect();
    dropdownEl.style.top = rect.bottom + 4 + "px";
    dropdownEl.style.right = window.innerWidth - rect.right + "px";
  }
  setTimeout(() => {
    document.addEventListener("click", onClickOutsideDropdown);
    document.addEventListener("keydown", onEscapeDropdown);
  }, 0);
}
function closeDropdown() {
  if (dropdownEl) {
    dropdownEl.remove();
    dropdownEl = null;
  }
  const trigger = document.getElementById("aiModelDropdownTrigger");
  trigger?.classList.remove("open");
  document.removeEventListener("click", onClickOutsideDropdown);
  document.removeEventListener("keydown", onEscapeDropdown);
}
function onClickOutsideDropdown(e) {
  if (dropdownEl && !dropdownEl.contains(e.target)) {
    closeDropdown();
  }
}
function onEscapeDropdown(e) {
  if (e.key === "Escape") closeDropdown();
}
function createSettingsButton() {
  const btn = document.getElementById("aiSettingsBtn");
  if (!btn) return;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeDropdown();
    toggleSettingsPopover();
  });
}
function toggleSettingsPopover() {
  if (settingsEl) {
    closeSettingsPopover();
    return;
  }
  settingsEl = document.createElement("div");
  settingsEl.className = "ai-settings-popover";
  const title = document.createElement("div");
  title.className = "ai-settings-title";
  title.textContent = "API \uD0A4 \uC124\uC815";
  settingsEl.appendChild(title);
  const providers = [
    { key: "anthropic", label: "Anthropic", placeholder: "sk-ant-..." },
    { key: "openai", label: "OpenAI", placeholder: "sk-..." },
    { key: "google", label: "Google", placeholder: "AIza..." }
  ];
  for (const prov of providers) {
    const section = document.createElement("div");
    section.className = "ai-settings-provider";
    const label = document.createElement("div");
    label.className = "ai-settings-provider-label";
    label.textContent = prov.label;
    section.appendChild(label);
    const row = document.createElement("div");
    row.className = "ai-settings-input-row";
    const input = document.createElement("input");
    input.type = "password";
    input.className = "ai-settings-input";
    input.placeholder = prov.placeholder;
    const existingKey = getApiKey(prov.key);
    if (existingKey) input.value = existingKey;
    input.addEventListener("blur", () => {
      setApiKey(prov.key, input.value);
      updateKeyStatus(status, prov.key);
    });
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "ai-settings-clear-btn";
    clearBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    clearBtn.addEventListener("click", () => {
      clearApiKey(prov.key);
      input.value = "";
      updateKeyStatus(status, prov.key);
    });
    row.appendChild(input);
    row.appendChild(clearBtn);
    section.appendChild(row);
    const status = document.createElement("div");
    status.className = "ai-key-status";
    updateKeyStatus(status, prov.key);
    section.appendChild(status);
    settingsEl.appendChild(section);
  }
  const ollamaDivider = document.createElement("div");
  ollamaDivider.className = "ai-settings-divider";
  settingsEl.appendChild(ollamaDivider);
  const ollamaSection = document.createElement("div");
  ollamaSection.className = "ai-ollama-section";
  const ollamaLabel = document.createElement("div");
  ollamaLabel.className = "ai-settings-provider-label";
  ollamaLabel.textContent = "Ollama (\uB85C\uCEEC AI)";
  ollamaSection.appendChild(ollamaLabel);
  const ollamaRow = document.createElement("div");
  ollamaRow.className = "ai-ollama-url-row";
  const ollamaInput = document.createElement("input");
  ollamaInput.type = "text";
  ollamaInput.className = "ai-settings-input";
  ollamaInput.placeholder = "http://localhost:11434";
  ollamaInput.value = getOllamaUrl();
  ollamaInput.addEventListener("blur", () => {
    setOllamaUrl(ollamaInput.value);
  });
  const testBtn = document.createElement("button");
  testBtn.type = "button";
  testBtn.className = "ai-ollama-test-btn";
  testBtn.textContent = "\uC5F0\uACB0 \uD14C\uC2A4\uD2B8";
  ollamaRow.appendChild(ollamaInput);
  ollamaRow.appendChild(testBtn);
  ollamaSection.appendChild(ollamaRow);
  const ollamaStatus = document.createElement("div");
  ollamaStatus.className = "ai-ollama-status";
  updateOllamaStatus(ollamaStatus);
  ollamaSection.appendChild(ollamaStatus);
  testBtn.addEventListener("click", async () => {
    testBtn.textContent = "\uD655\uC778 \uC911...";
    testBtn.disabled = true;
    setOllamaUrl(ollamaInput.value);
    const ok = await checkOllamaConnection();
    if (ok) {
      const models = await fetchOllamaModels();
      updateOllamaModels(models);
    }
    updateOllamaStatus(ollamaStatus);
    testBtn.textContent = "\uC5F0\uACB0 \uD14C\uC2A4\uD2B8";
    testBtn.disabled = false;
  });
  if (!isOllamaAvailable()) {
    const installLink = document.createElement("div");
    installLink.className = "ai-ollama-install-link";
    installLink.textContent = "\uC124\uCE58 \uC548\uB0B4 \uBCF4\uAE30";
    installLink.addEventListener("click", () => {
      closeSettingsPopover();
      showOllamaInstallGuide();
    });
    ollamaSection.appendChild(installLink);
  }
  settingsEl.appendChild(ollamaSection);
  const hint = document.createElement("div");
  hint.className = "ai-settings-hint";
  hint.textContent = "\uD0A4\uB294 \uC774 \uBE0C\uB77C\uC6B0\uC800\uC5D0\uB9CC \uC800\uC7A5\uB418\uBA70 \uC11C\uBC84\uC5D0 \uC800\uC7A5\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.";
  settingsEl.appendChild(hint);
  document.body.appendChild(settingsEl);
  const settingsBtn = document.getElementById("aiSettingsBtn");
  if (settingsBtn) {
    const rect = settingsBtn.getBoundingClientRect();
    settingsEl.style.top = rect.bottom + 4 + "px";
    settingsEl.style.right = window.innerWidth - rect.right + "px";
  }
  setTimeout(() => {
    document.addEventListener("click", onClickOutsideSettings);
    document.addEventListener("keydown", onEscapeSettings);
  }, 0);
}
function updateKeyStatus(el, providerKey) {
  const hasKey = !!getApiKey(providerKey);
  el.innerHTML = `<span class="ai-key-dot ${hasKey ? "set" : "unset"}"></span><span>${hasKey ? "\uC124\uC815\uB428" : "\uBBF8\uC124\uC815"}</span>`;
}
function updateOllamaStatus(el) {
  const available = isOllamaAvailable();
  el.innerHTML = `<span class="ai-key-dot ${available ? "set" : "unset"}"></span><span>${available ? "\uC5F0\uACB0\uB428" : "\uC5F0\uACB0 \uC2E4\uD328"}</span>`;
}
function closeSettingsPopover() {
  if (settingsEl) {
    settingsEl.remove();
    settingsEl = null;
  }
  document.removeEventListener("click", onClickOutsideSettings);
  document.removeEventListener("keydown", onEscapeSettings);
}
function onClickOutsideSettings(e) {
  if (settingsEl && !settingsEl.contains(e.target)) {
    closeSettingsPopover();
  }
}
function onEscapeSettings(e) {
  if (e.key === "Escape") closeSettingsPopover();
}
function showWelcomeState() {
  const container = document.getElementById("aiChatMessages");
  if (!container || container.children.length > 0) return;
  const welcome = document.createElement("div");
  welcome.className = "ai-welcome";
  welcome.innerHTML = `
        <div class="ai-welcome-icon">\u2728</div>
        <div class="ai-welcome-title">AI \uC5B4\uC2DC\uC2A4\uD134\uD2B8</div>
        <div class="ai-welcome-subtitle">\uD0DC\uC2A4\uD06C \uC124\uBA85 \uC791\uC131, \uC77C\uC815 \uC870\uC728, \uC544\uC774\uB514\uC5B4 \uC815\uB9AC \uB4F1<br>\uBB34\uC5C7\uC774\uB4E0 \uB3C4\uC640\uB4DC\uB9B4\uAC8C\uC694</div>
        <div class="ai-welcome-prompts">
            <button class="ai-welcome-prompt" data-prompt="\uC774 \uD0DC\uC2A4\uD06C\uC758 \uC124\uBA85\uC744 \uC791\uC131\uD574\uC8FC\uC138\uC694">\u{1F4DD} \uD0DC\uC2A4\uD06C \uC124\uBA85 \uC791\uC131</button>
            <button class="ai-welcome-prompt" data-prompt="\uC774 \uD0DC\uC2A4\uD06C\uB97C \uD558\uC704 \uC791\uC5C5\uC73C\uB85C \uBD84\uB958\uD574\uC8FC\uC138\uC694">\u{1F4CB} \uD558\uC704 \uC791\uC5C5 \uBD84\uB958</button>
            <button class="ai-welcome-prompt" data-prompt="\uC77C\uC815\uC744 \uCD94\uC815\uD574\uC8FC\uC138\uC694">\u23F0 \uC77C\uC815 \uCD94\uC815</button>
        </div>
    `;
  welcome.querySelectorAll(".ai-welcome-prompt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prompt2 = btn.dataset.prompt || "";
      const input = document.getElementById("aiChatInput");
      if (input) {
        input.value = prompt2;
        input.focus();
      }
    });
  });
  container.appendChild(welcome);
}
function initAIChat() {
  const sendBtn = document.getElementById("aiSendBtn");
  const input = document.getElementById("aiChatInput");
  if (sendBtn) {
    sendBtn.addEventListener("click", () => handleSend());
  }
  if (input) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    });
    input.addEventListener("input", () => {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 120) + "px";
    });
  }
  createModelDropdown();
  createSettingsButton();
  showWelcomeState();
  const savedModel = getModelInfo(selectedModel);
  if (savedModel) {
    const labelEl = document.getElementById("aiModelLabel");
    if (labelEl) labelEl.textContent = savedModel.short;
  }
  setOnModelsChanged((models) => {
    updateOllamaModels(models);
    const info = getModelInfo(selectedModel);
    if (info) {
      const lbl = document.getElementById("aiModelLabel");
      if (lbl) lbl.textContent = info.short;
    }
  });
  checkOllamaConnection().then((available) => {
    if (available) {
      fetchOllamaModels().then((models) => updateOllamaModels(models));
    }
  });
}
async function handleSend() {
  const input = document.getElementById("aiChatInput");
  if (!input || isStreaming) return;
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  input.style.height = "auto";
  chatHistory.push({ role: "user", content: message });
  appendMessage("user", message);
  await requestAIResponse(message);
}
function setSendBtnStop(sendBtn) {
  sendBtn.innerHTML = STOP_ICON_SVG;
  sendBtn.classList.add("stop");
  sendBtn.title = "\uC911\uC9C0";
  sendBtn.disabled = false;
  sendBtn.onclick = () => currentAbortController?.abort();
}
function setSendBtnNormal(sendBtn) {
  sendBtn.innerHTML = SEND_ICON_SVG;
  sendBtn.classList.remove("stop");
  sendBtn.title = "\uC804\uC1A1 (Enter)";
  sendBtn.onclick = null;
  sendBtn.disabled = false;
}
async function requestAIResponse(_userMessage) {
  const model = selectedModel;
  const sendBtn = document.getElementById("aiSendBtn");
  isStreaming = true;
  currentAbortController = new AbortController();
  if (sendBtn) setSendBtnStop(sendBtn);
  const typingEl = showTypingIndicator();
  const context = buildContext();
  let thinkingEl = null;
  const providerKey = getProviderForModel(model);
  if (providerKey === "ollama") {
    const systemPrompt = buildSystemPrompt(context);
    const msgEl = appendMessage("assistant", "");
    let fullResponse = "";
    typingEl.remove();
    try {
      await streamOllamaChat(
        model,
        chatHistory,
        systemPrompt,
        (chunk) => {
          if (thinkingEl) {
            finalizeThinking(thinkingEl);
            thinkingEl = null;
          }
          fullResponse += chunk;
          updateMessageContent(msgEl, fullResponse);
        },
        () => {
          if (thinkingEl) {
            finalizeThinking(thinkingEl);
            thinkingEl = null;
          }
          chatHistory.push({ role: "assistant", content: fullResponse });
          addActionButtons(msgEl, fullResponse);
        },
        (err) => {
          if (thinkingEl) {
            finalizeThinking(thinkingEl);
            thinkingEl = null;
          }
          if (err.name === "AbortError") {
            if (fullResponse) {
              chatHistory.push({ role: "assistant", content: fullResponse });
              addActionButtons(msgEl, fullResponse);
            }
            return;
          }
          if (fullResponse) {
            chatHistory.push({ role: "assistant", content: fullResponse });
            addActionButtons(msgEl, fullResponse);
          }
          appendMessage("assistant", `\uC624\uB958: ${err.message}`);
        },
        (thinking) => {
          if (!thinkingEl) thinkingEl = showThinkingBlock();
          updateThinkingContent(thinkingEl, thinking);
        },
        currentAbortController.signal
      );
    } catch (error) {
      if (error.name !== "AbortError") {
        appendMessage("assistant", `\uC624\uB958: ${error.message}`);
      }
    } finally {
      isStreaming = false;
      currentAbortController = null;
      if (sendBtn) setSendBtnNormal(sendBtn);
    }
    return;
  }
  const userApiKey = getApiKey(providerKey);
  try {
    const projectId = postgresApi.getCurrentProject();
    const body = {
      project_id: projectId,
      model,
      messages: chatHistory,
      context
    };
    if (userApiKey) body.api_key = userApiKey;
    const response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: currentAbortController.signal
    });
    typingEl.remove();
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(errText || `HTTP ${response.status}`);
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");
    const decoder = new TextDecoder();
    let fullResponse = "";
    const msgEl = appendMessage("assistant", "");
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\n");
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.thinking) {
              if (!thinkingEl) thinkingEl = showThinkingBlock();
              updateThinkingContent(thinkingEl, parsed.thinking);
              continue;
            }
            const text2 = parsed.content || parsed.delta?.content || "";
            if (text2) {
              if (thinkingEl) {
                finalizeThinking(thinkingEl);
                thinkingEl = null;
              }
              fullResponse += text2;
              updateMessageContent(msgEl, fullResponse);
            }
          } catch {
            fullResponse += data;
            updateMessageContent(msgEl, fullResponse);
          }
        }
      }
    }
    if (thinkingEl) {
      finalizeThinking(thinkingEl);
      thinkingEl = null;
    }
    chatHistory.push({ role: "assistant", content: fullResponse });
    addActionButtons(msgEl, fullResponse);
  } catch (error) {
    typingEl.remove();
    if (thinkingEl) {
      finalizeThinking(thinkingEl);
      thinkingEl = null;
    }
    if (error.name === "AbortError") {
    } else {
      appendMessage("assistant", `\uC624\uB958: ${error.message}`);
    }
  } finally {
    isStreaming = false;
    currentAbortController = null;
    if (sendBtn) setSendBtnNormal(sendBtn);
  }
}
function buildContext() {
  const context = {};
  const taskId = getCurrentEditorTaskId();
  if (taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (task) {
      context.currentTask = {
        name: task.name,
        description: task.description || "",
        tags: task.tags || [],
        startDate: task.startDate,
        endDate: task.endDate,
        assignee: task.assignee,
        progress: task.progress
      };
    }
  }
  const selection = getEditorSelection();
  if (selection) {
    context.editorSelection = selection;
  }
  context.taskSummary = state.tasks.filter((t) => !t.isGroup).slice(0, 50).map((t) => ({
    name: t.name,
    tags: t.tags || [],
    startDate: t.startDate,
    endDate: t.endDate,
    progress: t.progress
  }));
  return context;
}
function appendMessage(role, content) {
  const container = document.getElementById("aiChatMessages");
  if (!container) return document.createElement("div");
  const welcome = container.querySelector(".ai-welcome");
  if (welcome) welcome.remove();
  const msgEl = document.createElement("div");
  msgEl.className = `ai-message ${role}`;
  if (role === "assistant" && content) {
    const mdDiv = document.createElement("div");
    mdDiv.className = "md-content";
    mdDiv.innerHTML = renderMarkdown(content);
    msgEl.appendChild(mdDiv);
  } else {
    msgEl.textContent = content;
  }
  container.appendChild(msgEl);
  container.scrollTop = container.scrollHeight;
  return msgEl;
}
function updateMessageContent(el, content) {
  let mdDiv = el.querySelector(".md-content");
  if (!mdDiv) {
    mdDiv = document.createElement("div");
    mdDiv.className = "md-content";
    el.appendChild(mdDiv);
  }
  mdDiv.innerHTML = renderMarkdown(content);
  const container = document.getElementById("aiChatMessages");
  if (container) container.scrollTop = container.scrollHeight;
}
function addActionButtons(msgEl, content) {
  const actions = document.createElement("div");
  actions.className = "ai-message-actions";
  const insertBtn = document.createElement("button");
  insertBtn.textContent = "\uC5D0\uB514\uD130\uC5D0 \uC0BD\uC785";
  insertBtn.addEventListener("click", () => {
    insertTextAtCursor2(content);
  });
  const copyBtn = document.createElement("button");
  copyBtn.textContent = "\uBCF5\uC0AC";
  copyBtn.addEventListener("click", async () => {
    await navigator.clipboard.writeText(content);
    copyBtn.textContent = "\uBCF5\uC0AC\uB428!";
    setTimeout(() => {
      copyBtn.textContent = "\uBCF5\uC0AC";
    }, 2e3);
  });
  actions.appendChild(insertBtn);
  actions.appendChild(copyBtn);
  msgEl.appendChild(actions);
}
function showTypingIndicator() {
  const container = document.getElementById("aiChatMessages");
  const el = document.createElement("div");
  el.className = "ai-typing-indicator";
  el.innerHTML = '<span></span><span></span><span></span><span class="ai-typing-text">\uC0DD\uAC01\uD558\uB294 \uC911...</span>';
  container?.appendChild(el);
  if (container) container.scrollTop = container.scrollHeight;
  return el;
}
function showThinkingBlock() {
  const container = document.getElementById("aiChatMessages");
  const el = document.createElement("details");
  el.className = "ai-thinking-block";
  el.setAttribute("open", "");
  el.innerHTML = `
        <summary class="ai-thinking-summary">
            <span class="ai-thinking-spinner"></span>
            <span>\uC0DD\uAC01\uD558\uB294 \uC911...</span>
        </summary>
        <div class="ai-thinking-content"></div>
    `;
  container?.appendChild(el);
  if (container) container.scrollTop = container.scrollHeight;
  return el;
}
function updateThinkingContent(el, text2) {
  const contentEl = el.querySelector(".ai-thinking-content");
  if (contentEl) contentEl.textContent += text2;
  const container = document.getElementById("aiChatMessages");
  if (container) container.scrollTop = container.scrollHeight;
}
function finalizeThinking(el) {
  const summary = el.querySelector(".ai-thinking-summary");
  if (summary) {
    const spinner = summary.querySelector(".ai-thinking-spinner");
    if (spinner) spinner.remove();
    const textSpan = summary.querySelector("span");
    if (textSpan) textSpan.textContent = "\uC0DD\uAC01 \uACFC\uC815 \uBCF4\uAE30";
  }
  el.removeAttribute("open");
}
var MODEL_GROUPS, chatHistory, isStreaming, selectedModel, currentAbortController, dropdownEl, settingsEl, SEND_ICON_SVG, STOP_ICON_SVG;
var init_aiChat = __esm({
  "ts/aiChat.ts"() {
    init_config();
    init_postgresApi();
    init_editorMode();
    init_purify_es();
    init_ollamaClient();
    MODEL_GROUPS = [
      {
        provider: "Anthropic",
        providerKey: "anthropic",
        models: [
          { id: "claude-opus-4-6-20260204", label: "Claude Opus 4.6", short: "Opus 4.6" },
          { id: "claude-sonnet-4-6-20260204", label: "Claude Sonnet 4.6", short: "Sonnet 4.6" },
          { id: "claude-haiku-4-5-20251001", label: "Claude Haiku 4.5", short: "Haiku 4.5" }
        ]
      },
      {
        provider: "OpenAI",
        providerKey: "openai",
        models: [
          { id: "gpt-4.1", label: "GPT-4.1", short: "GPT-4.1" },
          { id: "gpt-4.1-mini", label: "GPT-4.1 Mini", short: "4.1 Mini" },
          { id: "gpt-4.1-nano", label: "GPT-4.1 Nano", short: "4.1 Nano" },
          { id: "o3", label: "o3", short: "o3" },
          { id: "o4-mini", label: "o4 Mini", short: "o4 Mini" }
        ]
      },
      {
        provider: "Google",
        providerKey: "google",
        models: [
          { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", short: "2.5 Pro" },
          { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", short: "2.5 Flash" }
        ]
      }
    ];
    chatHistory = [];
    isStreaming = false;
    selectedModel = localStorage.getItem("ai-selected-model") || "claude-sonnet-4-6-20260204";
    currentAbortController = null;
    dropdownEl = null;
    settingsEl = null;
    SEND_ICON_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>';
    STOP_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>';
  }
});

// ts/youtubeTranscript.ts
function detectAndProcessYouTubeUrl(text2) {
  const videoId = parseYouTubeUrl(text2.trim());
  if (!videoId) return false;
  if (!canCreateTask()) return false;
  if (activeToast) return true;
  showDetectionToast(videoId, text2.trim());
  return true;
}
function showDetectionToast(videoId, url) {
  const toast = document.createElement("div");
  toast.className = "yt-detect-toast";
  toast.innerHTML = `
        <div class="yt-detect-toast-content">
            <img class="yt-detect-toast-thumb" src="https://img.youtube.com/vi/${videoId}/default.jpg" alt="">
            <div class="yt-detect-toast-text">
                <strong>YouTube \uC601\uC0C1 \uAC10\uC9C0</strong>
                <span>\uC791\uC5C5\uC744 \uC0DD\uC131\uD558\uACE0 \uC2A4\uD06C\uB9BD\uD2B8\uB97C \uCD94\uCD9C\uD560\uAE4C\uC694?</span>
            </div>
        </div>
        <div class="yt-detect-toast-actions">
            <button class="yt-detect-toast-btn yt-detect-toast-btn-create">\uC0DD\uC131</button>
            <button class="yt-detect-toast-btn yt-detect-toast-btn-cancel">\uCDE8\uC18C</button>
        </div>
    `;
  const createBtn = toast.querySelector(".yt-detect-toast-btn-create");
  const cancelBtn = toast.querySelector(".yt-detect-toast-btn-cancel");
  createBtn.addEventListener("click", () => {
    dismissToast(toast);
    createTaskWithTranscript(videoId, url);
  });
  cancelBtn.addEventListener("click", () => {
    dismissToast(toast);
  });
  document.body.appendChild(toast);
  activeToast = toast;
  setTimeout(() => dismissToast(toast), 8e3);
}
function dismissToast(toast) {
  if (toast.parentNode) {
    toast.classList.add("yt-detect-toast-exit");
    setTimeout(() => {
      toast.remove();
      if (activeToast === toast) activeToast = null;
    }, 300);
  }
}
async function createTaskWithTranscript(videoId, url) {
  try {
    const loadingToast = showLoadingToast();
    const result = await fetchTranscript(videoId);
    dismissToast(loadingToast);
    if (!result) {
      showErrorToast("\uC2A4\uD06C\uB9BD\uD2B8 \uCD94\uCD9C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.");
      return;
    }
    const description = formatTranscriptDescription(result, url);
    const { addTaskFromAPI: addTaskFromAPI2 } = await Promise.resolve().then(() => (init_data(), data_exports));
    const taskResult = await addTaskFromAPI2({
      name: result.title || `YouTube: ${videoId}`,
      description
    });
    if (taskResult.success) {
      showSuccessToast("\uC791\uC5C5\uC774 \uC0DD\uC131\uB418\uACE0 \uC2A4\uD06C\uB9BD\uD2B8\uAC00 \uCD94\uCD9C\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
      if (taskResult.taskId && state.viewMode === "editor") {
        const { loadTaskInEditor: loadTaskInEditor3 } = await Promise.resolve().then(() => (init_editorMode(), editorMode_exports));
        state.selectedTaskIds.clear();
        state.selectedTaskIds.add(taskResult.taskId);
        loadTaskInEditor3(taskResult.taskId);
      }
    } else {
      showErrorToast(`\uC791\uC5C5 \uC0DD\uC131 \uC2E4\uD328: ${taskResult.message}`);
    }
  } catch (err) {
    console.error("[YT] \uC2A4\uD06C\uB9BD\uD2B8 \uCD94\uCD9C \uC624\uB958:", err);
    showErrorToast("\uC2A4\uD06C\uB9BD\uD2B8 \uCD94\uCD9C \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4.");
  }
}
async function fetchTranscript(videoId) {
  try {
    const resp = await fetch("/api/ai/youtube-transcript", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_id: videoId })
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      console.error("[YT] API \uC624\uB958:", err);
      return null;
    }
    return await resp.json();
  } catch (err) {
    console.error("[YT] fetch \uC624\uB958:", err);
    return null;
  }
}
function formatTranscriptDescription(result, url) {
  const duration = formatDuration(result.duration_seconds);
  const parts = [];
  parts.push(`## [${result.title}](${url})`);
  parts.push("");
  parts.push(`**\uCC44\uB110**: ${result.channel} | **\uAE38\uC774**: ${duration}`);
  parts.push("");
  if (result.transcript && result.transcript.length > 0) {
    parts.push("---");
    parts.push("");
    parts.push("### \uC2A4\uD06C\uB9BD\uD2B8");
    parts.push("");
    for (const seg of result.transcript) {
      parts.push(`[${seg.time}] ${seg.text}`);
    }
  } else {
    parts.push("---");
    parts.push("");
    parts.push("*\uC774 \uC601\uC0C1\uC5D0\uC11C \uC790\uB9C9\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.*");
  }
  return parts.join("\n");
}
function formatDuration(seconds) {
  if (!seconds) return "\uC54C \uC218 \uC5C6\uC74C";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds % 3600 / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}
function showLoadingToast() {
  const toast = document.createElement("div");
  toast.className = "yt-detect-toast yt-loading-toast";
  toast.innerHTML = `
        <div class="yt-detect-toast-content">
            <div class="yt-loading-spinner"></div>
            <div class="yt-detect-toast-text">
                <strong>\uC2A4\uD06C\uB9BD\uD2B8 \uCD94\uCD9C \uC911...</strong>
                <span>\uC7A0\uC2DC\uB9CC \uAE30\uB2E4\uB824\uC8FC\uC138\uC694</span>
            </div>
        </div>
    `;
  document.body.appendChild(toast);
  return toast;
}
function showSuccessToast(message) {
  showSimpleToast(message, "success");
}
function showErrorToast(message) {
  showSimpleToast(message, "error");
}
function showSimpleToast(message, type) {
  const toast = document.createElement("div");
  toast.className = `yt-detect-toast yt-simple-toast yt-toast-${type}`;
  toast.innerHTML = `
        <div class="yt-detect-toast-content">
            <span>${type === "success" ? "&#10003;" : "&#10007;"}</span>
            <span>${message}</span>
        </div>
    `;
  document.body.appendChild(toast);
  setTimeout(() => dismissToast(toast), 4e3);
}
var activeToast;
var init_youtubeTranscript = __esm({
  "ts/youtubeTranscript.ts"() {
    init_utils();
    init_config();
    init_permissions();
    activeToast = null;
  }
});

// ts/editorMode.ts
var editorMode_exports = {};
__export(editorMode_exports, {
  getCurrentEditorTaskId: () => getCurrentEditorTaskId,
  getEditorSelection: () => getEditorSelection,
  insertTextAtCursor: () => insertTextAtCursor2,
  loadTaskInEditor: () => loadTaskInEditor2,
  onEditorModeEnter: () => onEditorModeEnter
});
function getMonacoOffset(editor, position) {
  const model = editor.getModel();
  if (!model) return 0;
  return model.getOffsetAt(position);
}
function getMonacoPositionFromOffset(editor, offset) {
  const model = editor.getModel();
  if (!model) return { lineNumber: 1, column: 1 };
  return model.getPositionAt(offset);
}
function createEditorLikeAdapter() {
  const editor = editorInstance;
  return {
    get value() {
      return editor.getValue();
    },
    set value(v) {
      editor.setValue(v);
    },
    get selectionStart() {
      const sel = editor.getSelection();
      if (!sel) return 0;
      return getMonacoOffset(editor, sel.getStartPosition());
    },
    get selectionEnd() {
      const sel = editor.getSelection();
      if (!sel) return 0;
      return getMonacoOffset(editor, sel.getEndPosition());
    },
    setRangeText(text2, start, end) {
      const model = editor.getModel();
      if (!model) return;
      const startPos = model.getPositionAt(start);
      const endPos = model.getPositionAt(end);
      editor.executeEdits("adapter", [{
        range: {
          startLineNumber: startPos.lineNumber,
          startColumn: startPos.column,
          endLineNumber: endPos.lineNumber,
          endColumn: endPos.column
        },
        text: text2,
        forceMoveMarkers: true
      }]);
    },
    setSelectionRange(start, end) {
      const startPos = getMonacoPositionFromOffset(editor, start);
      const endPos = getMonacoPositionFromOffset(editor, end);
      editor.setSelection({
        startLineNumber: startPos.lineNumber,
        startColumn: startPos.column,
        endLineNumber: endPos.lineNumber,
        endColumn: endPos.column
      });
    },
    focus() {
      editor.focus();
    }
  };
}
function createTagEditorLikeAdapter() {
  const adapter = createEditorLikeAdapter();
  return {
    get value() {
      return adapter.value;
    },
    set value(v) {
      adapter.value = v;
    },
    get selectionStart() {
      return adapter.selectionStart;
    },
    get selectionEnd() {
      return adapter.selectionEnd;
    },
    setRangeText: adapter.setRangeText,
    setSelectionRange: adapter.setSelectionRange,
    focus: adapter.focus
  };
}
async function onEditorModeEnter() {
  if (!initialized2) {
    await initEditorMode();
    initAIChat();
    initialized2 = true;
  }
  if (state.selectedTaskIds.size > 0) {
    const taskId = Array.from(state.selectedTaskIds)[0];
    loadTaskInEditor2(taskId);
  }
}
async function initEditorMode() {
  const container = document.getElementById("editorContainer");
  if (!container || editorInstance) return;
  try {
    monacoLib = await loadMonaco();
  } catch (err) {
    console.error("[EditorMode] Monaco load failed:", err);
    return;
  }
  initMarkedOptions();
  const placeholder = document.getElementById("editorPlaceholder");
  const editorWrap = document.createElement("div");
  editorWrap.className = "editor-wrap";
  container.insertBefore(editorWrap, container.firstChild);
  editorInstance = monacoLib.editor.create(editorWrap, {
    value: "",
    language: "markdown",
    theme: "vs",
    minimap: { enabled: false },
    wordWrap: "on",
    lineNumbers: "off",
    folding: false,
    scrollBeyondLastLine: false,
    renderLineHighlight: "none",
    overviewRulerLanes: 0,
    overviewRulerBorder: false,
    hideCursorInOverviewRuler: true,
    fontSize: 14,
    lineHeight: 22,
    fontFamily: "'Noto Sans KR', sans-serif",
    padding: { top: 12, bottom: 12 },
    automaticLayout: true,
    quickSuggestions: false,
    suggestOnTriggerCharacters: false,
    wordBasedSuggestions: "off",
    parameterHints: { enabled: false },
    scrollbar: {
      vertical: "auto",
      horizontal: "hidden",
      verticalScrollbarSize: 8
    },
    readOnly: state.isEditLocked
  });
  if (placeholder) placeholder.style.display = "none";
  editorInstance.onDidChangeModelContent(() => {
    if (!currentTaskId) return;
    scheduleSave();
    if (isSplitMode2) {
      updateSplitPreview2();
    }
  });
  editorInstance.onDidScrollChange(() => {
    if (!isScrollSynced2 || !isSplitMode2 || isSyncingScroll2) return;
    isSyncingScroll2 = true;
    const preview = document.getElementById("editorPreview");
    if (preview && editorInstance) {
      const scrollTop = editorInstance.getScrollTop();
      const scrollHeight = editorInstance.getScrollHeight();
      const clientHeight = editorInstance.getLayoutInfo().height;
      const maxScroll = scrollHeight - clientHeight;
      const ratio = maxScroll > 0 ? scrollTop / maxScroll : 0;
      const targetMax = preview.scrollHeight - preview.clientHeight;
      preview.scrollTop = ratio * targetMax;
    }
    isSyncingScroll2 = false;
  });
  const previewEl = document.getElementById("editorPreview");
  if (previewEl) {
    previewEl.addEventListener("scroll", () => {
      if (!isScrollSynced2 || !isSplitMode2 || isSyncingScroll2) return;
      isSyncingScroll2 = true;
      if (editorInstance) {
        const maxScroll = previewEl.scrollHeight - previewEl.clientHeight;
        const ratio = maxScroll > 0 ? previewEl.scrollTop / maxScroll : 0;
        const scrollHeight = editorInstance.getScrollHeight();
        const clientHeight = editorInstance.getLayoutInfo().height;
        const targetMax = scrollHeight - clientHeight;
        editorInstance.setScrollTop(ratio * targetMax);
      }
      isSyncingScroll2 = false;
    });
  }
  const syncBtn = document.getElementById("editorScrollSyncBtn");
  if (syncBtn) {
    syncBtn.addEventListener("click", () => toggleEditorScrollSync());
  }
  const nameInput = document.getElementById("editorTaskName");
  if (nameInput) {
    nameInput.addEventListener("input", () => {
      if (!currentTaskId) return;
      scheduleSave();
    });
  }
  setupToolbar();
  setupMetaSection();
  setupImageUpload();
  setupYouTubePasteDetection();
  setupKeyboardShortcuts();
}
function setupImageUpload() {
  const uploadBtn = document.getElementById("editorImageBtn");
  const fileInput = document.getElementById("editorImageFileInput");
  const container = document.getElementById("editorContainer");
  if (!uploadBtn || !fileInput || !container) return;
  initImageUpload(
    () => createEditorLikeAdapter(),
    uploadBtn,
    fileInput,
    container
  );
}
function setupYouTubePasteDetection() {
  const container = document.getElementById("editorContainer");
  if (!container) return;
  container.addEventListener("paste", (e) => {
    const clipboardEvent = e;
    const text2 = clipboardEvent.clipboardData?.getData("text/plain");
    if (!text2) return;
    if (detectAndProcessYouTubeUrl(text2)) {
    }
  }, { capture: false });
  const aiInput = document.getElementById("aiChatInput");
  if (aiInput) {
    aiInput.addEventListener("paste", (e) => {
      const clipboardEvent = e;
      const text2 = clipboardEvent.clipboardData?.getData("text/plain");
      if (!text2) return;
      detectAndProcessYouTubeUrl(text2);
    });
  }
}
function setupMetaSection() {
  const toggle = document.getElementById("editorMetaToggle");
  const body = document.getElementById("editorMetaBody");
  if (toggle && body) {
    toggle.addEventListener("click", () => {
      isMetaExpanded = !isMetaExpanded;
      body.style.display = isMetaExpanded ? "block" : "none";
      toggle.classList.toggle("expanded", isMetaExpanded);
    });
  }
  const dateRangeBtn = document.getElementById("editorDateRangeToggle");
  const endInput = document.getElementById("editorTaskEnd");
  const presetsRow = document.getElementById("editorDatePresets");
  if (dateRangeBtn && endInput) {
    dateRangeBtn.addEventListener("click", () => {
      isDateRangeExpanded2 = !isDateRangeExpanded2;
      endInput.classList.toggle("editor-date-end-collapsed", !isDateRangeExpanded2);
      if (presetsRow) presetsRow.style.display = isDateRangeExpanded2 ? "" : "none";
      updateDuration();
    });
  }
  const presetBtns = document.querySelectorAll("#editorDatePresets button[data-preset]");
  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.dataset.preset;
      if (!preset) return;
      applyDatePreset(preset);
    });
  });
  const startInput = document.getElementById("editorTaskStart");
  const endDateInput = document.getElementById("editorTaskEnd");
  [startInput, endDateInput].forEach((el) => {
    el?.addEventListener("change", () => {
      updateDuration();
      scheduleSave();
    });
  });
  const colorInput = document.getElementById("editorTaskColor");
  const colorHex = document.getElementById("editorColorHex");
  if (colorInput) {
    colorInput.addEventListener("input", () => {
      if (colorHex) colorHex.textContent = colorInput.value;
      scheduleSave();
    });
  }
  const assigneeSelect = document.getElementById("editorAssignee");
  assigneeSelect?.addEventListener("change", () => scheduleSave());
  ["editorPinToToday", "editorPinToTop", "editorIsGroup"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", () => scheduleSave());
  });
}
function applyDatePreset(preset) {
  const startInput = document.getElementById("editorTaskStart");
  const endInput = document.getElementById("editorTaskEnd");
  if (!startInput || !endInput) return;
  const today = /* @__PURE__ */ new Date();
  const fmt = (d) => d.toISOString().slice(0, 10);
  startInput.value = fmt(today);
  const end = new Date(today);
  switch (preset) {
    case "today":
      break;
    case "1w":
      end.setDate(end.getDate() + 7);
      break;
    case "2w":
      end.setDate(end.getDate() + 14);
      break;
    case "1m":
      end.setMonth(end.getMonth() + 1);
      break;
    case "3m":
      end.setMonth(end.getMonth() + 3);
      break;
  }
  endInput.value = fmt(end);
  if (!isDateRangeExpanded2 && preset !== "today") {
    isDateRangeExpanded2 = true;
    endInput.classList.remove("editor-date-end-collapsed");
    const presetsRow = document.getElementById("editorDatePresets");
    if (presetsRow) presetsRow.style.display = "";
  }
  updateDuration();
  scheduleSave();
}
function updateDuration() {
  const startInput = document.getElementById("editorTaskStart");
  const endInput = document.getElementById("editorTaskEnd");
  const durationEl = document.getElementById("editorTaskDuration");
  if (!startInput || !endInput || !durationEl) return;
  if (startInput.value && endInput.value) {
    const days = Math.round((new Date(endInput.value).getTime() - new Date(startInput.value).getTime()) / 864e5);
    durationEl.textContent = days > 0 ? `${days}\uC77C` : "";
  } else {
    durationEl.textContent = "";
  }
}
function updateMetaSummary() {
  const summary = document.getElementById("editorMetaSummary");
  if (!summary || !currentTaskId) return;
  const task = state.tasks.find((t) => t.id === currentTaskId);
  if (!task) {
    summary.textContent = "\uC18D\uC131";
    return;
  }
  const parts = [];
  if (task.start) parts.push(task.start);
  if (task.tags && task.tags.length > 0) parts.push(`\uD0DC\uADF8 ${task.tags.length}`);
  summary.textContent = parts.length > 0 ? parts.join(" \xB7 ") : "\uC18D\uC131";
}
function loadTaskInEditor2(taskId) {
  if (state.viewMode !== "editor") return;
  if (currentTaskId && currentTaskId !== taskId) {
    flushSave();
  }
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  currentTaskId = taskId;
  if (isPreviewMode) togglePreview();
  if (isSplitMode2) toggleSplit();
  const nameInput = document.getElementById("editorTaskName");
  if (nameInput) {
    nameInput.value = task.name || "";
    nameInput.disabled = state.isEditLocked;
  }
  loadMetaFields(task);
  if (editorInstance) {
    editorInstance.setValue(task.description || "");
    editorInstance.updateOptions({ readOnly: state.isEditLocked });
  }
  const placeholder = document.getElementById("editorPlaceholder");
  if (placeholder) placeholder.style.display = "none";
  const editorWrap = document.querySelector("#editorContainer .editor-wrap");
  if (editorWrap) editorWrap.style.display = "";
  updateMetaSummary();
}
function loadMetaFields(task) {
  const startInput = document.getElementById("editorTaskStart");
  const endInput = document.getElementById("editorTaskEnd");
  if (startInput) startInput.value = task.start || "";
  if (endInput) endInput.value = task.end || "";
  if (task.start && task.end && task.start !== task.end) {
    isDateRangeExpanded2 = true;
    endInput?.classList.remove("editor-date-end-collapsed");
    const presetsRow = document.getElementById("editorDatePresets");
    if (presetsRow) presetsRow.style.display = "";
  } else {
    isDateRangeExpanded2 = false;
    endInput?.classList.add("editor-date-end-collapsed");
    const presetsRow = document.getElementById("editorDatePresets");
    if (presetsRow) presetsRow.style.display = "none";
  }
  updateDuration();
  const colorInput = document.getElementById("editorTaskColor");
  const colorHex = document.getElementById("editorColorHex");
  if (colorInput) colorInput.value = task.color || "#C7C7C7";
  if (colorHex) colorHex.textContent = task.color || "#C7C7C7";
  editorTags = [...task.tags || []];
  const chipsContainer = document.getElementById("editorTagsChips");
  const tagsInput = document.getElementById("editorTagsInput");
  const autocompleteEl = document.getElementById("editorTagsAutocomplete");
  if (chipsContainer && tagsInput && autocompleteEl) {
    initTagInput(
      tagsInput,
      chipsContainer,
      autocompleteEl,
      () => editorTags,
      (tags) => {
        editorTags = tags;
        scheduleSave();
      }
    );
    renderTagChips(chipsContainer, editorTags, state.isEditLocked ? null : (tag) => {
      editorTags = editorTags.filter((t) => t !== tag);
      renderTagChips(chipsContainer, editorTags, null);
      scheduleSave();
    });
  }
  const assigneeGroup = document.getElementById("editorAssigneeGroup");
  const assigneeSelect = document.getElementById("editorAssignee");
  if (assigneeGroup && assigneeSelect) {
    if (state.projectMembers && state.projectMembers.length > 0) {
      assigneeGroup.style.display = "";
      assigneeSelect.innerHTML = '<option value="">\uC5C6\uC74C</option>' + state.projectMembers.map(
        (m) => `<option value="${m.id}" ${task.assigneeMemberId === m.id ? "selected" : ""}>${m.name}</option>`
      ).join("");
    } else {
      assigneeGroup.style.display = "none";
    }
  }
  const pinToToday = document.getElementById("editorPinToToday");
  const pinToTop = document.getElementById("editorPinToTop");
  const isGroup = document.getElementById("editorIsGroup");
  if (pinToToday) pinToToday.checked = !!task.pinToToday;
  if (pinToTop) pinToTop.checked = !!task.pinToTop;
  if (isGroup) isGroup.checked = !!task.isGroup;
}
function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => flushSave(), AUTOSAVE_DELAY);
}
function flushSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (!currentTaskId) return;
  const task = state.tasks.find((t) => t.id === currentTaskId);
  if (!task) return;
  let changed = false;
  const nameInput = document.getElementById("editorTaskName");
  const newName = nameInput?.value?.trim() || task.name;
  if (task.name !== newName) {
    task.name = newName;
    changed = true;
  }
  const newDescription = editorInstance?.getValue() ?? task.description;
  if (task.description !== newDescription) {
    task.description = newDescription;
    changed = true;
  }
  const startInput = document.getElementById("editorTaskStart");
  const endInput = document.getElementById("editorTaskEnd");
  const newStart = startInput?.value || void 0;
  const newEnd = endInput?.value || void 0;
  if (task.start !== newStart) {
    task.start = newStart;
    changed = true;
  }
  if (task.end !== newEnd) {
    task.end = newEnd;
    changed = true;
  }
  const colorInput = document.getElementById("editorTaskColor");
  const newColor = colorInput?.value || task.color;
  if (task.color !== newColor) {
    task.color = newColor;
    changed = true;
  }
  const tagsStr = JSON.stringify(editorTags);
  const oldTagsStr = JSON.stringify(task.tags || []);
  if (tagsStr !== oldTagsStr) {
    task.tags = [...editorTags];
    changed = true;
  }
  const assigneeSelect = document.getElementById("editorAssignee");
  if (assigneeSelect) {
    const newAssignee = assigneeSelect.value ? parseInt(assigneeSelect.value, 10) : null;
    if (task.assigneeMemberId !== newAssignee) {
      task.assigneeMemberId = newAssignee;
      changed = true;
    }
  }
  const pinToToday = document.getElementById("editorPinToToday");
  const pinToTop = document.getElementById("editorPinToTop");
  const isGroupEl = document.getElementById("editorIsGroup");
  if (pinToToday && !!task.pinToToday !== pinToToday.checked) {
    task.pinToToday = pinToToday.checked;
    changed = true;
  }
  if (pinToTop && !!task.pinToTop !== pinToTop.checked) {
    task.pinToTop = pinToTop.checked;
    changed = true;
  }
  if (isGroupEl && task.isGroup !== isGroupEl.checked) {
    task.isGroup = isGroupEl.checked;
    changed = true;
  }
  if (changed) {
    Promise.resolve().then(() => (init_data(), data_exports)).then(({ saveBulk: saveBulk2 }) => saveBulk2());
    updateMetaSummary();
    renderGantt();
  }
}
function togglePreview() {
  const container = document.getElementById("editorContainer");
  const preview = document.getElementById("editorPreview");
  const previewWrap = document.getElementById("editorPreviewWrap");
  const monacoEl = container?.querySelector(".editor-wrap");
  if (!container || !preview || !previewWrap) return;
  if (isSplitMode2) {
    isSplitMode2 = false;
    container.classList.remove("split-mode");
    document.getElementById("editorSplitBtn")?.classList.remove("active");
    const syncBtn = document.getElementById("editorScrollSyncBtn");
    if (syncBtn) syncBtn.style.display = "none";
  }
  isPreviewMode = !isPreviewMode;
  if (isPreviewMode) {
    renderMarkdownPreview(preview, editorInstance?.getValue() || "");
    if (monacoEl) monacoEl.style.display = "none";
    previewWrap.style.display = "block";
    const ph = document.getElementById("editorPlaceholder");
    if (ph) ph.style.display = "none";
    document.getElementById("editorPreviewBtn")?.classList.add("active");
  } else {
    if (monacoEl) monacoEl.style.display = "";
    previewWrap.style.display = "none";
    document.getElementById("editorPreviewBtn")?.classList.remove("active");
    editorInstance?.focus();
    setTimeout(() => editorInstance?.layout(), 50);
  }
}
function toggleSplit() {
  const container = document.getElementById("editorContainer");
  const preview = document.getElementById("editorPreview");
  const previewWrap = document.getElementById("editorPreviewWrap");
  const monacoEl = container?.querySelector(".editor-wrap");
  if (!container || !preview || !previewWrap) return;
  if (isPreviewMode) {
    isPreviewMode = false;
    document.getElementById("editorPreviewBtn")?.classList.remove("active");
  }
  isSplitMode2 = !isSplitMode2;
  const syncBtn = document.getElementById("editorScrollSyncBtn");
  if (isSplitMode2) {
    container.classList.add("split-mode");
    if (monacoEl) monacoEl.style.display = "";
    previewWrap.style.display = "flex";
    updateSplitPreview2();
    document.getElementById("editorSplitBtn")?.classList.add("active");
    if (syncBtn) syncBtn.style.display = "";
    setTimeout(() => editorInstance?.layout(), 50);
  } else {
    container.classList.remove("split-mode");
    if (monacoEl) monacoEl.style.display = "";
    previewWrap.style.display = "none";
    document.getElementById("editorSplitBtn")?.classList.remove("active");
    if (syncBtn) syncBtn.style.display = "none";
    editorInstance?.focus();
    setTimeout(() => editorInstance?.layout(), 50);
  }
}
function toggleEditorScrollSync() {
  isScrollSynced2 = !isScrollSynced2;
  const btn = document.getElementById("editorScrollSyncBtn");
  if (btn) {
    btn.classList.toggle("active", isScrollSynced2);
    btn.title = isScrollSynced2 ? "\uC2A4\uD06C\uB864 \uB3D9\uAE30\uD654 \uD574\uC81C" : "\uC2A4\uD06C\uB864 \uB3D9\uAE30\uD654";
  }
}
function updateSplitPreview2() {
  const preview = document.getElementById("editorPreview");
  if (!preview) return;
  renderMarkdownPreview(preview, editorInstance?.getValue() || "");
}
function toggleFullscreen() {
  const panel = document.getElementById("editorPanel");
  if (!panel) return;
  panel.classList.toggle("editor-fullscreen");
  document.getElementById("editorFullscreenBtn")?.classList.toggle("active", panel.classList.contains("editor-fullscreen"));
  setTimeout(() => editorInstance?.layout(), 100);
}
function setupToolbar() {
  const toolbar = document.getElementById("editorToolbar");
  if (!toolbar) return;
  toolbar.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const action = btn.dataset.action;
    switch (action) {
      case "image":
        document.getElementById("editorImageFileInput")?.click();
        return;
      case "inlineTag":
        if (editorInstance) {
          toggleTagSyntax(createTagEditorLikeAdapter());
          scheduleSave();
        }
        return;
      case "split":
        toggleSplit();
        return;
      case "preview":
        togglePreview();
        return;
      case "fullscreen":
        toggleFullscreen();
        return;
      case "markdownHelp":
        toggleMarkdownHelp(btn);
        return;
    }
    if (!editorInstance) return;
    const selection = editorInstance.getSelection();
    if (!selection) return;
    const model = editorInstance.getModel();
    if (!model) return;
    const selectedText = model.getValueInRange(selection);
    let replacement = "";
    switch (action) {
      case "bold":
        replacement = `**${selectedText || "\uAD75\uC740 \uD14D\uC2A4\uD2B8"}**`;
        break;
      case "italic":
        replacement = `*${selectedText || "\uAE30\uC6B8\uC784 \uD14D\uC2A4\uD2B8"}*`;
        break;
      case "link":
        replacement = `[${selectedText || "\uB9C1\uD06C \uD14D\uC2A4\uD2B8"}](url)`;
        break;
      case "code":
        replacement = selectedText.includes("\n") ? `\`\`\`
${selectedText}
\`\`\`` : `\`${selectedText || "\uCF54\uB4DC"}\``;
        break;
      case "list":
        replacement = selectedText ? selectedText.split("\n").map((l) => `- ${l}`).join("\n") : "- \uD56D\uBAA9";
        break;
      case "heading":
        replacement = `## ${selectedText || "\uC81C\uBAA9"}`;
        break;
      default:
        return;
    }
    editorInstance.executeEdits("toolbar", [{
      range: selection,
      text: replacement,
      forceMoveMarkers: true
    }]);
    editorInstance.focus();
    scheduleSave();
  });
}
function setupKeyboardShortcuts() {
  const panel = document.getElementById("editorPanel");
  if (!panel) return;
  panel.addEventListener("keydown", (e) => {
    if (e.ctrlKey && !e.altKey && e.key === "e") {
      e.preventDefault();
      togglePreview();
      return;
    }
    if (e.ctrlKey && e.altKey && e.key === "s") {
      e.preventDefault();
      toggleSplit();
      return;
    }
    if (e.altKey && !e.ctrlKey && e.key === "t") {
      e.preventDefault();
      if (editorInstance) {
        toggleTagSyntax(createTagEditorLikeAdapter());
        scheduleSave();
      }
      return;
    }
    if (e.altKey && !e.ctrlKey && e.key === "i") {
      e.preventDefault();
      document.getElementById("editorImageFileInput")?.click();
      return;
    }
  });
}
function insertTextAtCursor2(text2) {
  if (!editorInstance) return;
  const selection = editorInstance.getSelection();
  if (selection) {
    editorInstance.executeEdits("ai-insert", [{
      range: selection,
      text: text2,
      forceMoveMarkers: true
    }]);
  }
  editorInstance.focus();
  scheduleSave();
}
function getEditorSelection() {
  if (!editorInstance) return "";
  const selection = editorInstance.getSelection();
  if (!selection) return "";
  return editorInstance.getModel()?.getValueInRange(selection) || "";
}
function getCurrentEditorTaskId() {
  return currentTaskId;
}
var editorInstance, monacoLib, currentTaskId, saveTimer, initialized2, isPreviewMode, isSplitMode2, isScrollSynced2, isSyncingScroll2, editorTags, isDateRangeExpanded2, isMetaExpanded, AUTOSAVE_DELAY;
var init_editorMode = __esm({
  "ts/editorMode.ts"() {
    init_config();
    init_monacoAdapter();
    init_aiChat();
    init_imageUpload();
    init_youtubeTranscript();
    init_inlineTagSyntax();
    init_tagInput();
    init_editorShared();
    init_modal();
    init_render();
    editorInstance = null;
    monacoLib = null;
    currentTaskId = null;
    saveTimer = null;
    initialized2 = false;
    isPreviewMode = false;
    isSplitMode2 = false;
    isScrollSynced2 = false;
    isSyncingScroll2 = false;
    editorTags = [];
    isDateRangeExpanded2 = false;
    isMetaExpanded = false;
    AUTOSAVE_DELAY = 1500;
  }
});
init_editorMode();
export {
  getCurrentEditorTaskId,
  getEditorSelection,
  insertTextAtCursor2 as insertTextAtCursor,
  loadTaskInEditor2 as loadTaskInEditor,
  onEditorModeEnter
};
/*! Bundled license information:

dompurify/dist/purify.es.mjs:
  (*! @license DOMPurify 3.3.1 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.3.1/LICENSE *)
*/
