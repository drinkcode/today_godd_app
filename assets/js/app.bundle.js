(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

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
        tagSortMode: "alpha"
      };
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
          const chip2 = document.createElement("div");
          chip2.className = "color-chip";
          chip2.style.backgroundColor = color;
          chip2.title = color;
          if (count && count > 1) {
            const countEl = document.createElement("span");
            countEl.className = "color-chip-count";
            countEl.textContent = count.toString();
            chip2.appendChild(countEl);
          }
          chip2.addEventListener("click", () => {
            const colorInput = document.getElementById("editTaskColor");
            const colorPreview = document.getElementById("colorPreview");
            if (colorInput && colorPreview) {
              colorInput.value = color;
              colorPreview.style.backgroundColor = color;
              const event = new Event("input", { bubbles: true });
              colorInput.dispatchEvent(event);
            }
            document.querySelectorAll(".color-chip").forEach((c) => c.classList.remove("selected"));
            chip2.classList.add("selected");
          });
          return chip2;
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
                const chip2 = createColorChip(color);
                recentColorsEl.appendChild(chip2);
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
                const chip2 = createColorChip(usage.color, usage.count);
                frequentColorsEl.appendChild(chip2);
              });
            }
          }
        };
      };
      colorManager = createColorManager();
    }
  });

  // ts/constants.ts
  var SAVE_DEBOUNCE_MS, FRAME_THROTTLE_MS, DOUBLE_TAP_DELAY_MS, KEEP_ALIVE_INTERVAL_MS, BACKUP_INTERVAL_MS, BACKUP_CHECK_INTERVAL_MS, SESSION_CHECK_INTERVAL_MS, MS_PER_DAY, MOBILE_BREAKPOINT, MAX_FILE_SIZE, MAX_VIDEO_FILE_SIZE, MIN_DRAG_DISTANCE, HEADER_HEIGHT_BASELINE, LS_KEY_DEFAULT_VALUES, LS_KEY_TASK_LIST_WIDTH, lsKeyTimelineStart, lsKeyTimelineEnd, lsKeyEditUnlocked, getProjectToken, LS_KEY_TAG_SIDEBAR_OPEN, LS_KEY_TAG_GROUPING_ACTIVE, LS_KEY_SELECTED_TAG_PATH, LS_KEY_TAG_TREE_COLLAPSED, LS_KEY_PRIORITY_SORT_MODE, LS_KEY_TAG_SORT_MODE, TAG_WEIGHT_SAVE_DEBOUNCE_MS, API_FILES_TEMPLATE, API_POSTGRES_BASE;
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
      lsKeyEditUnlocked = (pid) => `ganttEditUnlocked_${pid}`;
      getProjectToken = (pid) => localStorage.getItem(`project_token_${pid}`) || void 0;
      LS_KEY_TAG_SIDEBAR_OPEN = "ganttTagSidebarOpen";
      LS_KEY_TAG_GROUPING_ACTIVE = "ganttTagGroupingActive";
      LS_KEY_SELECTED_TAG_PATH = "ganttSelectedTagPath";
      LS_KEY_TAG_TREE_COLLAPSED = "ganttTagTreeCollapsed";
      LS_KEY_PRIORITY_SORT_MODE = "ganttPrioritySortMode";
      LS_KEY_TAG_SORT_MODE = "ganttTagSortMode";
      TAG_WEIGHT_SAVE_DEBOUNCE_MS = 500;
      API_FILES_TEMPLATE = "/api/files/{projectId}";
      API_POSTGRES_BASE = "/api/postgres";
    }
  });

  // ts/crypto.ts
  var crypto_exports = {};
  __export(crypto_exports, {
    clearDEKFromSession: () => clearDEKFromSession,
    clearKeys: () => clearKeys,
    decryptImageFile: () => decryptImageFile,
    decryptTagWeights: () => decryptTagWeights,
    decryptTask: () => decryptTask,
    decryptTasks: () => decryptTasks,
    encryptImageFile: () => encryptImageFile,
    encryptPatchPayload: () => encryptPatchPayload,
    encryptTagWeights: () => encryptTagWeights,
    encryptTask: () => encryptTask,
    fetchEncryptionMeta: () => fetchEncryptionMeta,
    generateE2EKeys: () => generateE2EKeys,
    initializeEncryption: () => initializeEncryption,
    isE2EEnabled: () => isE2EEnabled,
    isInitialized: () => isInitialized,
    markE2EDisabled: () => markE2EDisabled,
    persistDEKToSession: () => persistDEKToSession,
    restoreDEKFromSession: () => restoreDEKFromSession,
    rewrapDEKForPasswordChange: () => rewrapDEKForPasswordChange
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
      pinToTop: task.pinToTop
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
      tagPriorities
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
  function persistDEKToSession(projectId) {
    if (!currentKeys) return;
    sessionStorage.setItem(`e2e_dek_${projectId}`, arrayBufferToBase64(currentKeys.rawDek));
    console.log("[Crypto] DEK sessionStorage\uC5D0 \uC800\uC7A5\uB428");
  }
  async function restoreDEKFromSession(projectId, meta) {
    const stored = sessionStorage.getItem(`e2e_dek_${projectId}`);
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
      console.log("[Crypto] DEK sessionStorage\uC5D0\uC11C \uBCF5\uC6D0\uB428");
      return true;
    } catch (e) {
      console.warn("[Crypto] DEK sessionStorage \uBCF5\uC6D0 \uC2E4\uD328:", e);
      sessionStorage.removeItem(`e2e_dek_${projectId}`);
      return false;
    }
  }
  function clearDEKFromSession(projectId) {
    sessionStorage.removeItem(`e2e_dek_${projectId}`);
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
  var currentKeys, currentMeta;
  var init_crypto = __esm({
    "ts/crypto.ts"() {
      currentKeys = null;
      currentMeta = null;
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

  // ts/imageUpload.ts
  function insertTextAtCursor(editor, text) {
    const startPos = editor.selectionStart;
    const endPos = editor.selectionEnd;
    const beforeText = editor.value.substring(0, startPos);
    const afterText = editor.value.substring(endPos);
    editor.value = beforeText + text + afterText;
    editor.setSelectionRange(startPos + text.length, startPos + text.length);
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
      if (e2e) {
        const arrayBuffer = await file.arrayBuffer();
        const { encrypted, key } = await encryptImageFile(arrayBuffer);
        const encryptedFile = new File(
          [encrypted],
          `enc_${Date.now()}.bin`,
          { type: "application/octet-stream" }
        );
        const response = await imageUploader.uploadImage(encryptedFile);
        if (!response.success) throw new Error("\uC5C5\uB85C\uB4DC \uC2E4\uD328");
        mediaUrl = `${imageUploader.getImageUrl(response.file_id)}#enckey=${key}`;
      } else {
        const response = await imageUploader.uploadImage(file);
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
          uploadImage: async (file) => {
            const formData = new FormData();
            formData.append("file", file);
            const response = await fetch(uploadUrl, {
              method: "POST",
              body: formData
            });
            if (!response.ok) {
              throw new Error(`\uC5C5\uB85C\uB4DC \uC2E4\uD328: ${response.statusText}`);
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
  function openDefaultValueModal() {
    const defaultValues = getDefaultValues();
    defaultTaskDurationInput.value = defaultValues.taskDuration.toString();
    defaultTaskColorInput.value = defaultValues.taskColor;
    defaultTaskColorPreview.style.backgroundColor = defaultValues.taskColor;
    defaultGroupColorInput.value = defaultValues.groupColor;
    defaultGroupColorPreview.style.backgroundColor = defaultValues.groupColor;
    useTodayDateRadio.checked = defaultValues.useCurrentDateAsDefault;
    useCustomDateRadio.checked = !defaultValues.useCurrentDateAsDefault;
    if (defaultValues.defaultStartDate) {
      defaultStartDateInput.value = defaultValues.defaultStartDate;
    } else {
      defaultStartDateInput.value = formatDate(/* @__PURE__ */ new Date());
    }
    defaultDayWidthInput.value = (defaultValues.dayWidth || 40).toString();
    customStartDateGroup.style.display = defaultValues.useCurrentDateAsDefault ? "none" : "block";
    defaultValueModal.style.display = "flex";
  }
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
      const chip2 = document.createElement("span");
      chip2.className = "tag-chip";
      chip2.title = tag;
      const label = document.createElement("span");
      label.className = "tag-chip-label";
      label.textContent = tag;
      chip2.appendChild(label);
      if (onRemove) {
        const removeBtn = document.createElement("span");
        removeBtn.className = "tag-chip-remove";
        removeBtn.textContent = "\xD7";
        removeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          onRemove(tag);
        });
        chip2.appendChild(removeBtn);
      }
      container.appendChild(chip2);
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
      const isOpen2 = items.length > 0 && autocompleteContainer.style.display !== "none";
      if (ke.key === "ArrowDown" && isOpen2) {
        ke.preventDefault();
        activeIndex = activeIndex < items.length - 1 ? activeIndex + 1 : 0;
        updateActiveItem();
      } else if (ke.key === "ArrowUp" && isOpen2) {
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
    let html = displayed.map((tag) => `<span class="task-item-tag-mini" title="${tag}">${getTagLeafName(tag)}</span>`).join("");
    if (remaining > 0) {
      html += `<span class="task-item-tag-mini tag-more">+${remaining}</span>`;
    }
    return html;
  }
  var handlerMap;
  var init_tagInput = __esm({
    "ts/tagInput.ts"() {
      init_config();
      handlerMap = /* @__PURE__ */ new WeakMap();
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
  function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function highlightMatch(text, query) {
    if (!query) return escapeHtml(text);
    const lower = text.toLowerCase();
    const qLower = query.toLowerCase();
    const idx = lower.indexOf(qLower);
    if (idx < 0) return escapeHtml(text);
    return escapeHtml(text.slice(0, idx)) + '<mark class="search-highlight">' + escapeHtml(text.slice(idx, idx + query.length)) + "</mark>" + escapeHtml(text.slice(idx + query.length));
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
  function escapeHtml2(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function highlightTagMatch(text, query) {
    const lower = text.toLowerCase();
    const q = query.toLowerCase().trim();
    const idx = lower.indexOf(q);
    if (idx >= 0) {
      return escapeHtml2(text.slice(0, idx)) + '<span class="tag-search-highlight">' + escapeHtml2(text.slice(idx, idx + q.length)) + "</span>" + escapeHtml2(text.slice(idx + q.length));
    }
    return '<span class="tag-search-highlight">' + escapeHtml2(text) + "</span>";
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
                  const text = src.substring(1, pos);
                  if (!text) return void 0;
                  const token = {
                    type: "inlineTag",
                    raw: src.substring(0, pos + 1 + tagMatch[0].length),
                    text,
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

  // ts/batchActions.ts
  function initBatchActionToolbar() {
    if (toolbarEl) return;
    toolbarEl = document.createElement("div");
    toolbarEl.id = "batchActionToolbar";
    toolbarEl.className = "batch-action-toolbar";
    toolbarEl.setAttribute("role", "toolbar");
    toolbarEl.setAttribute("aria-label", "\uC77C\uAD04 \uC791\uC5C5 \uB3C4\uAD6C\uBAA8\uC74C");
    toolbarEl.innerHTML = `
        <span class="batch-action-count" aria-live="polite">
            <strong id="batchSelectedCount">0</strong>\uAC1C \uC120\uD0DD\uB428
        </span>
        <div class="batch-action-divider"></div>
        <button id="batchTagAddBtn" class="batch-action-btn" title="\uD0DC\uADF8 \uCD94\uAC00 (T)">
            <span class="batch-action-icon">\u{1F3F7}\uFE0F</span>
            <span class="batch-action-label">\uD0DC\uADF8 \uCD94\uAC00</span>
        </button>
        <button id="batchTagRemoveBtn" class="batch-action-btn batch-action-btn--danger" title="\uD0DC\uADF8 \uC81C\uAC70">
            <span class="batch-action-icon">\u2715</span>
            <span class="batch-action-label">\uD0DC\uADF8 \uC81C\uAC70</span>
        </button>
        <div class="batch-action-divider"></div>
        <button id="batchColorBtn" class="batch-action-btn" title="\uC0C9\uC0C1 \uBCC0\uACBD">
            <span class="batch-action-icon">\u{1F3A8}</span>
            <span class="batch-action-label">\uC0C9\uC0C1</span>
        </button>
        <button id="batchDeleteBtn" class="batch-action-btn batch-action-btn--danger" title="\uC0AD\uC81C (Delete)">
            <span class="batch-action-icon">\u{1F5D1}\uFE0F</span>
            <span class="batch-action-label">\uC0AD\uC81C</span>
        </button>
        <div class="batch-action-divider"></div>
        <button id="batchClearSelectionBtn" class="batch-action-btn batch-action-btn--ghost" title="\uC120\uD0DD \uD574\uC81C (Esc)">
            \u2715
        </button>
    `;
    document.body.appendChild(toolbarEl);
    toolbarEl.querySelector("#batchTagAddBtn").addEventListener("click", () => {
      if (state.isEditLocked) {
        alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
        return;
      }
      openBatchTagPopover("add");
    });
    toolbarEl.querySelector("#batchTagRemoveBtn").addEventListener("click", () => {
      if (state.isEditLocked) {
        alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
        return;
      }
      openBatchTagPopover("remove");
    });
    toolbarEl.querySelector("#batchColorBtn").addEventListener("click", () => {
      if (state.isEditLocked) {
        alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
        return;
      }
      openBatchColorPopover();
    });
    toolbarEl.querySelector("#batchDeleteBtn").addEventListener("click", async () => {
      if (state.isEditLocked) {
        alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
        return;
      }
      const count = getRealSelectedIds().length;
      if (count === 0) return;
      await deleteSelectedTasks();
      if (isMobile()) exitMobileSelectMode();
    });
    toolbarEl.querySelector("#batchClearSelectionBtn").addEventListener("click", () => {
      if (isMobile()) {
        exitMobileSelectMode();
      } else {
        clearSelection();
      }
    });
  }
  function updateBatchToolbarVisibility() {
    if (!toolbarEl) return;
    const count = state.selectedTaskIds.size;
    const countEl = toolbarEl.querySelector("#batchSelectedCount");
    if (countEl) countEl.textContent = String(count);
    const actionBtns = toolbarEl.querySelectorAll("#batchTagAddBtn, #batchTagRemoveBtn, #batchColorBtn, #batchDeleteBtn");
    actionBtns.forEach((btn) => {
      btn.disabled = state.isEditLocked;
    });
    if (count >= 2) {
      toolbarEl.classList.add("visible");
    } else {
      toolbarEl.classList.remove("visible");
      closeAllPopovers();
    }
  }
  function openBatchTagPopover(mode) {
    closeAllPopovers();
    popoverMode = mode;
    checkedTags.clear();
    if (!popoverEl) {
      popoverEl = document.createElement("div");
      popoverEl.className = "batch-tag-popover";
      document.body.appendChild(popoverEl);
    }
    const selectedIds = getRealSelectedIds();
    const selectedCount = selectedIds.length;
    const tagCounts = computeTagCounts(selectedIds);
    const isAdd = mode === "add";
    const title = isAdd ? `\u{1F3F7}\uFE0F \uD0DC\uADF8 \uCD94\uAC00 (${selectedCount}\uAC1C \uC791\uC5C5)` : `\u2715 \uD0DC\uADF8 \uC81C\uAC70 (${selectedCount}\uAC1C \uC791\uC5C5)`;
    let displayTags;
    if (isAdd) {
      displayTags = getAllProjectTags();
    } else {
      displayTags = Array.from(tagCounts.keys()).sort();
    }
    popoverEl.innerHTML = `
        <div class="batch-popover-header">
            <span class="batch-popover-title">${title}</span>
            <button class="batch-popover-close" title="\uB2EB\uAE30">\u2715</button>
        </div>
        <div class="batch-popover-search">
            <input type="text" placeholder="\uD0DC\uADF8 \uAC80\uC0C9..." id="batchTagSearchInput" />
        </div>
        <div class="batch-tag-list" id="batchTagList"></div>
        <div class="batch-popover-footer">
            <button class="batch-popover-apply ${isAdd ? "" : "batch-popover-apply--danger"}" id="batchTagApplyBtn" disabled>
                ${isAdd ? "\uC801\uC6A9" : "\uC81C\uAC70"}
            </button>
        </div>
    `;
    renderTagList(displayTags, tagCounts, selectedCount);
    positionPopover(popoverEl, isAdd ? "#batchTagAddBtn" : "#batchTagRemoveBtn");
    showBackdrop(() => closeAllPopovers());
    popoverEl.classList.add("active");
    isPopoverOpen = true;
    const triggerBtn = toolbarEl?.querySelector(isAdd ? "#batchTagAddBtn" : "#batchTagRemoveBtn");
    triggerBtn?.classList.add("active");
    const searchInput = popoverEl.querySelector("#batchTagSearchInput");
    const applyBtn = popoverEl.querySelector("#batchTagApplyBtn");
    const closeBtn = popoverEl.querySelector(".batch-popover-close");
    searchInput.focus();
    searchInput.addEventListener("input", () => {
      const filter = searchInput.value.trim().toLowerCase();
      const filtered = filter ? displayTags.filter((tag) => tag.toLowerCase().includes(filter)) : displayTags;
      renderTagList(filtered, tagCounts, selectedCount);
      const listEl = popoverEl.querySelector("#batchTagList");
      const existingCreate = listEl.querySelector(".batch-tag-create");
      if (existingCreate) existingCreate.remove();
      if (isAdd && filter && !displayTags.some((t) => t.toLowerCase() === filter)) {
        const createEl = document.createElement("div");
        createEl.className = "batch-tag-create";
        createEl.innerHTML = `+ \uC0C8 \uD0DC\uADF8: "<strong>${escapeHtml3(searchInput.value.trim())}</strong>" \uB9CC\uB4E4\uAE30`;
        createEl.addEventListener("click", () => {
          const newTag = searchInput.value.trim();
          if (newTag) {
            checkedTags.add(newTag);
            searchInput.value = "";
            if (!displayTags.includes(newTag)) {
              displayTags.push(newTag);
              displayTags.sort();
            }
            renderTagList(displayTags, tagCounts, selectedCount);
            updateApplyButton();
          }
        });
        listEl.appendChild(createEl);
      }
    });
    applyBtn.addEventListener("click", () => {
      if (isAdd) {
        applyBatchTagAdd(selectedIds);
      } else {
        applyBatchTagRemove(selectedIds);
      }
    });
    closeBtn.addEventListener("click", () => closeAllPopovers());
  }
  function renderTagList(tags, tagCounts, totalSelected) {
    const listEl = popoverEl?.querySelector("#batchTagList");
    if (!listEl) return;
    if (tags.length === 0) {
      listEl.innerHTML = `<div class="batch-tag-empty">
            ${popoverMode === "add" ? "\uC544\uC9C1 \uD0DC\uADF8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4. \uC0C8 \uD0DC\uADF8\uB97C \uC785\uB825\uD558\uC138\uC694." : "\uC120\uD0DD\uB41C \uC791\uC5C5\uC5D0 \uD0DC\uADF8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4."}
        </div>`;
      return;
    }
    listEl.innerHTML = "";
    tags.forEach((tag) => {
      const count = tagCounts.get(tag) || 0;
      const item = document.createElement("label");
      item.className = "batch-tag-item";
      item.dataset.tag = tag;
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = checkedTags.has(tag);
      if (popoverMode === "add" && count > 0 && count < totalSelected) {
        checkbox.indeterminate = true;
      }
      const labelSpan = document.createElement("span");
      labelSpan.className = "batch-tag-item-label";
      labelSpan.textContent = tag;
      const countSpan = document.createElement("span");
      countSpan.className = "batch-tag-item-count";
      countSpan.textContent = `(${count}/${totalSelected})`;
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          checkedTags.add(tag);
        } else {
          checkedTags.delete(tag);
        }
        checkbox.indeterminate = false;
        updateApplyButton();
      });
      item.appendChild(checkbox);
      item.appendChild(labelSpan);
      item.appendChild(countSpan);
      listEl.appendChild(item);
    });
  }
  function updateApplyButton() {
    const applyBtn = popoverEl?.querySelector("#batchTagApplyBtn");
    if (!applyBtn) return;
    const count = checkedTags.size;
    applyBtn.disabled = count === 0;
    if (popoverMode === "add") {
      applyBtn.textContent = count > 0 ? `\uC801\uC6A9 (${count}\uAC1C \uD0DC\uADF8)` : "\uC801\uC6A9";
    } else {
      applyBtn.textContent = count > 0 ? `\uC81C\uAC70 (${count}\uAC1C \uD0DC\uADF8)` : "\uC81C\uAC70";
    }
  }
  function applyBatchTagAdd(selectedIds) {
    if (checkedTags.size === 0) return;
    const tagsToAdd = Array.from(checkedTags);
    let modifiedCount = 0;
    for (const id of selectedIds) {
      const task = state.tasks.find((t) => t.id === id);
      if (!task) continue;
      const existing = new Set(task.tags || []);
      let changed = false;
      for (const tag of tagsToAdd) {
        if (!existing.has(tag)) {
          existing.add(tag);
          changed = true;
        }
      }
      if (changed) {
        task.tags = Array.from(existing);
        modifiedCount++;
      }
    }
    if (modifiedCount > 0) {
      persistBatchChanges(selectedIds);
      showBatchToast(`${modifiedCount}\uAC1C \uC791\uC5C5\uC5D0 \uD0DC\uADF8 ${tagsToAdd.length}\uAC1C \uCD94\uAC00\uB428`, "success");
    }
    closeAllPopovers();
  }
  function applyBatchTagRemove(selectedIds) {
    if (checkedTags.size === 0) return;
    const tagsToRemove = Array.from(checkedTags);
    let modifiedCount = 0;
    for (const id of selectedIds) {
      const task = state.tasks.find((t) => t.id === id);
      if (!task || !task.tags) continue;
      const before = task.tags.length;
      task.tags = task.tags.filter((t) => !tagsToRemove.includes(t));
      if (task.tags.length !== before) {
        modifiedCount++;
      }
    }
    if (modifiedCount > 0) {
      persistBatchChanges(selectedIds);
      showBatchToast(`${modifiedCount}\uAC1C \uC791\uC5C5\uC5D0\uC11C \uD0DC\uADF8 ${tagsToRemove.length}\uAC1C \uC81C\uAC70\uB428`, "success");
    }
    closeAllPopovers();
  }
  function openBatchColorPopover() {
    closeAllPopovers();
    if (!colorPopoverEl) {
      colorPopoverEl = document.createElement("div");
      colorPopoverEl.className = "batch-color-popover";
      document.body.appendChild(colorPopoverEl);
    }
    const recentColors = colorManager.getRecentColors();
    let recentHtml = "";
    if (recentColors.length > 0) {
      recentHtml = `
            <div class="batch-popover-header">
                <span class="batch-popover-title">\uCD5C\uADFC \uC0AC\uC6A9</span>
            </div>
            <div class="batch-color-grid">
                ${recentColors.slice(0, 12).map(
        (c) => `<button class="batch-color-swatch" data-color="${c}" style="background-color: ${c}" title="${c}"></button>`
      ).join("")}
            </div>
        `;
    }
    colorPopoverEl.innerHTML = `
        <div class="batch-popover-header">
            <span class="batch-popover-title">\u{1F3A8} \uC0C9\uC0C1 \uBCC0\uACBD</span>
            <button class="batch-popover-close" title="\uB2EB\uAE30">\u2715</button>
        </div>
        <div class="batch-color-grid">
            ${PRESET_COLORS.map(
      (c) => `<button class="batch-color-swatch" data-color="${c}" style="background-color: ${c}" title="${c}"></button>`
    ).join("")}
        </div>
        ${recentHtml}
        <div class="batch-color-custom">
            <label>\uCEE4\uC2A4\uD140:</label>
            <input type="color" id="batchCustomColor" value="#5cb85c" />
        </div>
    `;
    positionPopover(colorPopoverEl, "#batchColorBtn");
    showBackdrop(() => closeAllPopovers());
    colorPopoverEl.classList.add("active");
    isColorPopoverOpen = true;
    toolbarEl?.querySelector("#batchColorBtn")?.classList.add("active");
    colorPopoverEl.querySelectorAll(".batch-color-swatch").forEach((swatch) => {
      swatch.addEventListener("click", () => {
        const color = swatch.dataset.color;
        applyBatchColorChange(color);
      });
    });
    const customInput = colorPopoverEl.querySelector("#batchCustomColor");
    customInput.addEventListener("change", () => {
      applyBatchColorChange(customInput.value);
    });
    colorPopoverEl.querySelector(".batch-popover-close").addEventListener("click", () => closeAllPopovers());
  }
  function applyBatchColorChange(color) {
    const selectedIds = getRealSelectedIds();
    let modifiedCount = 0;
    for (const id of selectedIds) {
      const task = state.tasks.find((t) => t.id === id);
      if (!task) continue;
      if (task.color !== color) {
        task.color = color;
        modifiedCount++;
      }
    }
    if (modifiedCount > 0) {
      colorManager.addColor(color);
      persistBatchChanges(selectedIds);
      showBatchToast(`${modifiedCount}\uAC1C \uC791\uC5C5 \uC0C9\uC0C1 \uBCC0\uACBD\uB428`, "success");
    }
    closeAllPopovers();
  }
  function getRealSelectedIds() {
    return getSelectedTaskIds().filter((id) => !isVirtualTagGroup(id));
  }
  function computeTagCounts(selectedIds) {
    const counts = /* @__PURE__ */ new Map();
    for (const id of selectedIds) {
      const task = state.tasks.find((t) => t.id === id);
      if (!task?.tags) continue;
      for (const tag of task.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return counts;
  }
  function persistBatchChanges(taskIds) {
    if (taskIds.length <= 10) {
      taskIds.forEach((id) => markDirtyTask(id));
    } else {
      saveBulk();
    }
    renderGantt();
    if (isMobile()) {
      exitMobileSelectMode();
      renderSidebarList();
    }
  }
  function positionPopover(el, triggerSelector) {
    const trigger = toolbarEl?.querySelector(triggerSelector);
    if (!trigger) return;
    const triggerRect = trigger.getBoundingClientRect();
    const isMobile2 = window.innerWidth <= 768;
    if (isMobile2) {
      el.style.removeProperty("left");
      el.style.removeProperty("bottom");
    } else {
      const elWidth = el === colorPopoverEl ? 280 : 320;
      let left = triggerRect.left + triggerRect.width / 2 - elWidth / 2;
      if (left < 8) left = 8;
      if (left + elWidth > window.innerWidth - 8) left = window.innerWidth - elWidth - 8;
      const bottom = window.innerHeight - triggerRect.top + 8;
      el.style.left = `${left}px`;
      el.style.bottom = `${bottom}px`;
    }
  }
  function showBackdrop(onClose) {
    if (backdropEl) backdropEl.remove();
    backdropEl = document.createElement("div");
    backdropEl.className = "batch-popover-backdrop";
    backdropEl.addEventListener("click", onClose);
    document.body.appendChild(backdropEl);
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
  function isBatchPopoverOpen() {
    return isPopoverOpen || isColorPopoverOpen;
  }
  function showBatchToast(message, type) {
    const existing = document.querySelector(".batch-toast");
    if (existing) existing.remove();
    if (toastTimer) clearTimeout(toastTimer);
    const toast = document.createElement("div");
    toast.className = `batch-toast batch-toast--${type}`;
    toast.textContent = message;
    toast.setAttribute("role", "alert");
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.add("visible");
    });
    toastTimer = setTimeout(() => {
      toast.classList.remove("visible");
      setTimeout(() => toast.remove(), 300);
    }, 3e3);
  }
  function escapeHtml3(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }
  var toolbarEl, popoverEl, colorPopoverEl, backdropEl, popoverMode, isPopoverOpen, isColorPopoverOpen, checkedTags, toastTimer, PRESET_COLORS;
  var init_batchActions = __esm({
    "ts/batchActions.ts"() {
      init_config();
      init_data();
      init_render();
      init_tasks();
      init_tagInput();
      init_tagSidebar();
      init_colorManager();
      init_mobileEditor();
      toolbarEl = null;
      popoverEl = null;
      colorPopoverEl = null;
      backdropEl = null;
      popoverMode = "add";
      isPopoverOpen = false;
      isColorPopoverOpen = false;
      checkedTags = /* @__PURE__ */ new Set();
      toastTimer = null;
      PRESET_COLORS = [
        "#5cb85c",
        "#4a90d9",
        "#f0ad4e",
        "#d9534f",
        "#5bc0de",
        "#9b59b6",
        "#e74c3c",
        "#3498db",
        "#2ecc71",
        "#f39c12",
        "#1abc9c",
        "#e67e22",
        "#8e44ad",
        "#2c3e50",
        "#16a085",
        "#c0392b",
        "#7f8c8d",
        "#34495e"
      ];
    }
  });

  // ts/mobileEditor.ts
  function escapeHtmlMobile(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function isMobile() {
    return window.innerWidth <= MOBILE_BREAKPOINT;
  }
  function initMobileEditor() {
    if (!isMobile()) return;
    isMobileMode = true;
    registerInlineTagExtension();
    registerColorExtensions();
    setupSidebarToggle();
    setupSidebarActions();
    setupInlineEditorEvents();
    setupMobileTopBarActions();
    setupMobileActionSheet();
    setupMobileTagFilter();
    setupMobileSearchAndColorFilter();
    setupMobilePrioritySort();
    setupMarkdownToggle();
    setupPropChipEvents();
    setupDateSheet();
    setupColorSheet();
    setupTagAddSheet();
    renderSidebarList();
    syncProjectName();
    updateMobileLockIcon();
    if (state.tasks.length > 0) {
      const ordered = reorderTasksForHierarchy(state.tasks);
      if (ordered.length > 0) {
        loadTaskInEditor(ordered[0].id);
      }
    }
  }
  function setupSidebarToggle() {
    const hamburgerBtn = document.getElementById("mobileHamburgerBtn");
    const backdrop = document.getElementById("mobileSidebarBackdrop");
    hamburgerBtn?.addEventListener("click", toggleSidebar);
    backdrop?.addEventListener("click", closeSidebar);
  }
  function toggleSidebar() {
    isSidebarOpen ? closeSidebar() : openSidebar();
  }
  function openSidebar() {
    const sidebar = document.getElementById("mobileSidebar");
    const backdrop = document.getElementById("mobileSidebarBackdrop");
    sidebar?.classList.add("open");
    backdrop?.classList.add("active");
    isSidebarOpen = true;
    renderSidebarList();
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
    const orderedTasks = reorderTasksForHierarchy(state.tasks);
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
          const chip2 = document.createElement("span");
          chip2.className = "mobile-sidebar-tag-chip";
          chip2.textContent = getTagLeafName(tag);
          chip2.title = tag;
          if (!isMobileSelectMode) {
            let chipLPFired = false;
            let chipLPTimer = null;
            chip2.addEventListener("click", (e) => {
              e.stopPropagation();
              if (chipLPFired) {
                chipLPFired = false;
                return;
              }
              setMobileTagFilter(tag);
            });
            chip2.addEventListener("touchstart", (e) => {
              e.stopPropagation();
              chipLPFired = false;
              chipLPTimer = setTimeout(() => {
                chipLPTimer = null;
                chipLPFired = true;
                selectTasksByTagMobile(tag);
              }, 500);
            }, { passive: true });
            chip2.addEventListener("touchend", (e) => {
              e.stopPropagation();
              if (chipLPTimer) {
                clearTimeout(chipLPTimer);
                chipLPTimer = null;
              }
            });
            chip2.addEventListener("touchmove", () => {
              if (chipLPTimer) {
                clearTimeout(chipLPTimer);
                chipLPTimer = null;
              }
            });
          }
          tagsRow.appendChild(chip2);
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
    loadTaskInEditor(taskId);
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
  function mobileDateISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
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
      const chip2 = document.createElement("span");
      chip2.className = "mobile-prop-tag-chip";
      chip2.textContent = getTagLeafName(tag);
      chip2.title = tag;
      chip2.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.isEditLocked) return;
        openTagAddSheet();
      });
      container.appendChild(chip2);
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
  function setupPropChipEvents() {
    document.getElementById("mobilePropDateChip")?.addEventListener("click", () => {
      if (state.isEditLocked) return;
      openDateSheet();
    });
    document.getElementById("mobilePropColorChip")?.addEventListener("click", () => {
      if (state.isEditLocked) return;
      openColorSheet();
    });
    document.getElementById("mobilePropAddTagBtn")?.addEventListener("click", () => {
      if (state.isEditLocked) return;
      openTagAddSheet();
    });
    document.getElementById("mobilePropPinTodayChip")?.addEventListener("click", () => {
      if (state.isEditLocked) return;
      mobileCurrentPinToday = false;
      updatePinChipUI();
      syncPinCheckboxes();
      scheduleAutoSave();
    });
    document.getElementById("mobilePropPinTopChip")?.addEventListener("click", () => {
      if (state.isEditLocked) return;
      mobileCurrentPinTop = false;
      updatePinChipUI();
      syncPinCheckboxes();
      scheduleAutoSave();
    });
  }
  function updatePinChipUI() {
    const pinTodayChip = document.getElementById("mobilePropPinTodayChip");
    const pinTopChip = document.getElementById("mobilePropPinTopChip");
    if (pinTodayChip) pinTodayChip.style.display = mobileCurrentPinToday ? "" : "none";
    if (pinTopChip) pinTopChip.style.display = mobileCurrentPinTop ? "" : "none";
  }
  function syncPinCheckboxes() {
    const pinTodayCb = document.getElementById("mobilePropPinToday");
    const pinTopCb = document.getElementById("mobilePropPinTop");
    if (pinTodayCb) pinTodayCb.checked = mobileCurrentPinToday;
    if (pinTopCb) pinTopCb.checked = mobileCurrentPinTop;
  }
  function setupDateSheet() {
    document.getElementById("mobileDateSheetBackdrop")?.addEventListener("click", closeDateSheet);
    document.querySelectorAll("#mobileDateSheet .mobile-prop-date-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode;
        mobileDateMode = mode;
        updateDateModeUI();
        if (mode === "single") {
          mobileCurrentEnd = mobileCurrentStart;
        }
        updateDateChipFromSheet();
        scheduleAutoSave();
      });
    });
    document.getElementById("mobilePropDateStart")?.addEventListener("change", () => {
      const startInput2 = document.getElementById("mobilePropDateStart");
      mobileCurrentStart = startInput2?.value || "";
      if (mobileDateMode === "single") {
        mobileCurrentEnd = mobileCurrentStart;
      }
      updateDateSheetDuration();
      updateDateChipFromSheet();
      scheduleAutoSave();
    });
    document.getElementById("mobilePropDateEnd")?.addEventListener("change", () => {
      const endInput2 = document.getElementById("mobilePropDateEnd");
      mobileCurrentEnd = endInput2?.value || "";
      updateDateSheetDuration();
      updateDateChipFromSheet();
      scheduleAutoSave();
    });
    document.querySelectorAll("#mobileDateSheet .task-date-preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.dataset.preset;
        if (preset === "today") {
          const today = mobileDateISO(/* @__PURE__ */ new Date());
          mobileCurrentStart = today;
          mobileCurrentEnd = today;
          mobileDateMode = "single";
        } else {
          const days = parseInt(btn.dataset.days || "0", 10);
          if (days > 0) {
            const startDate = /* @__PURE__ */ new Date();
            const endDate = /* @__PURE__ */ new Date();
            endDate.setDate(endDate.getDate() + days - 1);
            if (!mobileCurrentStart) mobileCurrentStart = mobileDateISO(startDate);
            mobileCurrentEnd = mobileDateISO(endDate);
            mobileDateMode = "range";
          }
        }
        fillDateSheetInputs();
        updateDateModeUI();
        updateDateSheetDuration();
        updateDateChipFromSheet();
        scheduleAutoSave();
        setTimeout(closeDateSheet, 300);
      });
    });
    document.getElementById("mobilePropDateClear")?.addEventListener("click", () => {
      mobileCurrentStart = "";
      mobileCurrentEnd = "";
      mobileDateMode = "single";
      fillDateSheetInputs();
      updateDateModeUI();
      updateDateSheetDuration();
      updateDateChipFromSheet();
      scheduleAutoSave();
      setTimeout(closeDateSheet, 300);
    });
  }
  function openDateSheet() {
    fillDateSheetInputs();
    updateDateModeUI();
    updateDateSheetDuration();
    const sheet = document.getElementById("mobileDateSheet");
    const backdrop = document.getElementById("mobileDateSheetBackdrop");
    sheet?.classList.add("active");
    backdrop?.classList.add("active");
  }
  function closeDateSheet() {
    const sheet = document.getElementById("mobileDateSheet");
    const backdrop = document.getElementById("mobileDateSheetBackdrop");
    sheet?.classList.remove("active");
    backdrop?.classList.remove("active");
  }
  function fillDateSheetInputs() {
    const startInput2 = document.getElementById("mobilePropDateStart");
    const endInput2 = document.getElementById("mobilePropDateEnd");
    if (startInput2) startInput2.value = mobileCurrentStart;
    if (endInput2) endInput2.value = mobileCurrentEnd;
  }
  function updateDateModeUI() {
    document.querySelectorAll("#mobileDateSheet .mobile-prop-date-mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === mobileDateMode);
    });
    const endRow = document.getElementById("mobilePropDateEndRow");
    if (endRow) endRow.style.display = mobileDateMode === "range" ? "" : "none";
  }
  function updateDateSheetDuration() {
    const el = document.getElementById("mobilePropDateDuration");
    if (!el) return;
    if (!mobileCurrentStart || !mobileCurrentEnd || mobileCurrentStart === mobileCurrentEnd) {
      el.textContent = "";
      return;
    }
    const days = Math.round((new Date(mobileCurrentEnd).getTime() - new Date(mobileCurrentStart).getTime()) / 864e5) + 1;
    el.textContent = days > 0 ? `${days}\uC77C\uAC04` : "";
  }
  function updateDateChipFromSheet() {
    const dateText = document.getElementById("mobilePropDateText");
    const dateChip = document.getElementById("mobilePropDateChip");
    if (dateText) dateText.textContent = formatDateChipText(mobileCurrentStart, mobileCurrentEnd);
    if (dateChip) dateChip.classList.toggle("empty", !mobileCurrentStart);
  }
  function setupColorSheet() {
    document.getElementById("mobilePropColorSheetBackdrop")?.addEventListener("click", closeColorSheet);
    document.querySelectorAll("#mobilePropColorGrid .mobile-prop-color-swatch").forEach((swatch) => {
      swatch.addEventListener("click", () => {
        const color = swatch.dataset.color;
        if (color) {
          mobileCurrentColor = color;
          updateColorSwatchSelection();
          updateColorChipUI();
          scheduleAutoSave();
          setTimeout(closeColorSheet, 200);
        }
      });
    });
    document.getElementById("mobilePropColorCustom")?.addEventListener("input", () => {
      const input = document.getElementById("mobilePropColorCustom");
      if (input) {
        mobileCurrentColor = input.value;
        updateColorSwatchSelection();
        updateColorChipUI();
        scheduleAutoSave();
      }
    });
  }
  function openColorSheet() {
    const customInput = document.getElementById("mobilePropColorCustom");
    if (customInput) customInput.value = mobileCurrentColor;
    updateColorSwatchSelection();
    renderMobileColorHistory();
    const sheet = document.getElementById("mobilePropColorSheet");
    const backdrop = document.getElementById("mobilePropColorSheetBackdrop");
    sheet?.classList.add("active");
    backdrop?.classList.add("active");
  }
  function renderMobileColorHistory() {
    const recentContainer = document.getElementById("mobilePropColorRecent");
    const frequentContainer = document.getElementById("mobilePropColorFrequent");
    const historyContainer = document.getElementById("mobilePropColorHistory");
    if (!recentContainer || !frequentContainer) return;
    const recent = colorManager.getRecentColors();
    const frequent = colorManager.getFrequentColors();
    if (recent.length === 0 && frequent.length === 0) {
      if (historyContainer) historyContainer.style.display = "none";
      return;
    }
    if (historyContainer) historyContainer.style.display = "";
    recentContainer.innerHTML = "";
    if (recent.length === 0) {
      recentContainer.innerHTML = '<span class="mobile-prop-color-empty">\uC544\uC9C1 \uC5C6\uC74C</span>';
    } else {
      recent.forEach((color) => {
        recentContainer.appendChild(createMobileColorHistorySwatch(color));
      });
    }
    frequentContainer.innerHTML = "";
    if (frequent.length === 0) {
      frequentContainer.innerHTML = '<span class="mobile-prop-color-empty">\uC544\uC9C1 \uC5C6\uC74C</span>';
    } else {
      frequent.forEach((usage) => {
        frequentContainer.appendChild(createMobileColorHistorySwatch(usage.color, usage.count));
      });
    }
  }
  function createMobileColorHistorySwatch(color, count) {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "mobile-prop-color-swatch-sm";
    swatch.style.backgroundColor = color;
    swatch.title = color;
    if (color.toUpperCase() === mobileCurrentColor.toUpperCase()) {
      swatch.classList.add("selected");
    }
    if (count && count > 1) {
      const badge = document.createElement("span");
      badge.className = "mobile-prop-color-count";
      badge.textContent = String(count);
      swatch.appendChild(badge);
    }
    swatch.addEventListener("click", () => {
      mobileCurrentColor = color;
      updateColorSwatchSelection();
      updateColorChipUI();
      scheduleAutoSave();
      setTimeout(closeColorSheet, 200);
    });
    return swatch;
  }
  function closeColorSheet() {
    const sheet = document.getElementById("mobilePropColorSheet");
    const backdrop = document.getElementById("mobilePropColorSheetBackdrop");
    sheet?.classList.remove("active");
    backdrop?.classList.remove("active");
  }
  function updateColorSwatchSelection() {
    document.querySelectorAll("#mobilePropColorGrid .mobile-prop-color-swatch").forEach((swatch) => {
      const isMatch = swatch.dataset.color?.toLowerCase() === mobileCurrentColor.toLowerCase();
      swatch.classList.toggle("selected", isMatch);
    });
  }
  function updateColorChipUI() {
    const colorDot = document.getElementById("mobilePropColorDot");
    if (colorDot) colorDot.style.backgroundColor = mobileCurrentColor;
  }
  function setupTagAddSheet() {
    document.getElementById("mobileTagAddSheetBackdrop")?.addEventListener("click", closeTagAddSheet);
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
  function closeTagAddSheet() {
    const sheet = document.getElementById("mobileTagAddSheet");
    const backdrop = document.getElementById("mobileTagAddSheetBackdrop");
    sheet?.classList.remove("active");
    backdrop?.classList.remove("active");
  }
  function renderTagAddSheetChips() {
    const container = document.getElementById("mobilePropTagCurrentChips");
    if (!container) return;
    container.innerHTML = "";
    mobileCurrentTags.forEach((tag) => {
      const chip2 = document.createElement("span");
      chip2.className = "mobile-prop-tag-current-chip";
      chip2.innerHTML = `${getTagLeafName(tag)}<span class="remove-tag" title="${tag}">\u2715</span>`;
      chip2.querySelector(".remove-tag")?.addEventListener("click", () => {
        mobileCurrentTags = mobileCurrentTags.filter((t) => t !== tag);
        renderPropTagChips(mobileCurrentTags);
        renderTagAddSheetChips();
        scheduleAutoSave();
      });
      container.appendChild(chip2);
    });
  }
  function loadTaskInEditor(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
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
  function setupInlineEditorEvents() {
    const fieldsToWatch = ["mobileEditTaskName", "mobileEditTaskDescription"];
    fieldsToWatch.forEach((id) => {
      const el = document.getElementById(id);
      el?.addEventListener("input", () => scheduleAutoSave());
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
  function setupMarkdownToggle() {
    const toggleBtn = document.getElementById("mobileMarkdownToggleBtn");
    toggleBtn?.addEventListener("click", () => {
      isMarkdownPreviewActive = !isMarkdownPreviewActive;
      const descTextarea = document.getElementById("mobileEditTaskDescription");
      const preview2 = document.getElementById("mobileEditDescriptionPreview");
      if (isMarkdownPreviewActive && descTextarea && preview2) {
        let content = descTextarea.value || "";
        content = convertYouTubeLinks(content);
        if (typeof marked !== "undefined") {
          preview2.innerHTML = marked.parse(content);
          decryptRenderedImages(preview2);
        } else {
          preview2.textContent = content;
        }
        descTextarea.style.display = "none";
        preview2.style.display = "block";
        toggleBtn?.classList.add("active");
      } else if (descTextarea && preview2) {
        descTextarea.style.display = "block";
        preview2.style.display = "none";
        toggleBtn?.classList.remove("active");
      }
    });
    const mobileTagWrapBtn = document.getElementById("mobileTagWrapBtn");
    mobileTagWrapBtn?.addEventListener("click", () => {
      const descTextarea = document.getElementById("mobileEditTaskDescription");
      if (!descTextarea || descTextarea.style.display === "none") return;
      toggleTagSyntax(descTextarea);
      scheduleAutoSave();
    });
    const mobileHelpBtn = document.getElementById("mobileMarkdownHelpBtn");
    mobileHelpBtn?.addEventListener("click", () => {
      Promise.resolve().then(() => (init_modal(), modal_exports)).then((m) => m.toggleMarkdownHelp(mobileHelpBtn));
    });
    const preview = document.getElementById("mobileEditDescriptionPreview");
    preview?.addEventListener("click", (e) => {
      const chip2 = e.target.closest(".inline-tag-chip");
      if (chip2) {
        const tag = chip2.dataset.tag;
        if (tag) setMobileTagFilter(tag);
      }
    });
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
      let content = descTextarea.value || "";
      content = convertYouTubeLinks(content);
      if (typeof marked !== "undefined") {
        preview.innerHTML = marked.parse(content);
        decryptRenderedImages(preview);
      } else {
        preview.textContent = content;
      }
      descTextarea.style.display = "none";
      preview.style.display = "block";
      isMarkdownPreviewActive = true;
      toggleBtn?.classList.add("active");
    }
  }
  function setupMobileTopBarActions() {
    const lockBtn = document.getElementById("mobileLockBtn");
    lockBtn?.addEventListener("click", () => {
      const desktopLockBtn = document.getElementById("editLockToggleButton");
      desktopLockBtn?.click();
    });
    const moreBtn = document.getElementById("mobileMoreBtn");
    moreBtn?.addEventListener("click", openMobileActionSheet);
  }
  function updateMobileLockIcon() {
    const lockBtn = document.getElementById("mobileLockBtn");
    if (!lockBtn) return;
    const icon = lockBtn.querySelector(".lock-icon");
    if (icon) icon.textContent = state.isEditLocked ? "\u{1F512}" : "\u{1F513}";
  }
  function setupMobileActionSheet() {
    const backdrop = document.getElementById("mobileActionSheetBackdrop");
    const cancelBtn = document.getElementById("mobileActionCancel");
    backdrop?.addEventListener("click", closeMobileActionSheet);
    cancelBtn?.addEventListener("click", closeMobileActionSheet);
    document.getElementById("mobileActionDelete")?.addEventListener("click", async () => {
      closeMobileActionSheet();
      if (state.isEditLocked || !currentEditingTaskId) return;
      state.selectedTaskIds.clear();
      state.selectedTaskIds.add(currentEditingTaskId);
      await deleteSelectedTasks();
      renderSidebarList();
      currentEditingTaskId = null;
      if (state.tasks.length > 0) {
        const ordered = reorderTasksForHierarchy(state.tasks);
        loadTaskInEditor(ordered[0].id);
      } else {
        showEmptyState();
      }
    });
    document.getElementById("mobileActionSetDefaults")?.addEventListener("click", () => {
      closeMobileActionSheet();
      const defaultValueModal2 = document.getElementById("defaultValueModal");
      if (defaultValueModal2) {
        defaultValueModal2.style.display = "flex";
      }
    });
    document.getElementById("mobileActionProjectSwitch")?.addEventListener("click", () => {
      closeMobileActionSheet();
      document.getElementById("project-switch-btn-mobile")?.click();
    });
    const pinTodayCb = document.getElementById("mobilePropPinToday");
    const pinTopCb = document.getElementById("mobilePropPinTop");
    pinTodayCb?.addEventListener("change", () => {
      mobileCurrentPinToday = pinTodayCb.checked;
      updatePinChipUI();
      scheduleAutoSave();
    });
    pinTopCb?.addEventListener("change", () => {
      mobileCurrentPinTop = pinTopCb.checked;
      updatePinChipUI();
      scheduleAutoSave();
    });
    const isGroupCb = document.getElementById("mobilePropIsGroup");
    isGroupCb?.addEventListener("change", () => {
      const dateChip = document.getElementById("mobilePropDateChip");
      if (dateChip) dateChip.style.display = isGroupCb.checked ? "none" : "";
      scheduleAutoSave();
    });
  }
  function openMobileActionSheet() {
    syncPinCheckboxes();
    const sheet = document.getElementById("mobileActionSheet");
    const backdrop = document.getElementById("mobileActionSheetBackdrop");
    sheet?.classList.add("active");
    backdrop?.classList.add("active");
  }
  function closeMobileActionSheet() {
    const sheet = document.getElementById("mobileActionSheet");
    const backdrop = document.getElementById("mobileActionSheetBackdrop");
    sheet?.classList.remove("active");
    backdrop?.classList.remove("active");
  }
  function setupSidebarActions() {
    document.getElementById("mobileFabAdd")?.addEventListener("click", async () => {
      if (state.isEditLocked) return;
      const newTaskId = await addTask(null, "task");
      if (newTaskId) {
        loadTaskInEditor(newTaskId);
      }
    });
    document.getElementById("mobileSidebarProjectSwitchBtn")?.addEventListener("click", () => {
      closeSidebar();
      document.getElementById("project-switch-btn-mobile")?.click();
    });
    updateMobileSidebarButtonStates();
  }
  function showEmptyState() {
    const emptyState = document.getElementById("mobileEditEmpty");
    const editForm = document.getElementById("mobileEditForm");
    if (emptyState) emptyState.style.display = "flex";
    if (editForm) editForm.style.display = "none";
  }
  function updateMobileSidebarButtonStates() {
    const addBtn = document.getElementById("mobileFabAdd");
    if (addBtn) {
      addBtn.disabled = state.isEditLocked;
      addBtn.style.opacity = state.isEditLocked ? "0.5" : "1";
    }
  }
  function syncProjectName() {
    const mobileProjectName = document.getElementById("mobileSidebarProjectName");
    const desktopProjectDisplay = document.getElementById("current-project-display-mobile");
    if (mobileProjectName && desktopProjectDisplay) {
      mobileProjectName.textContent = desktopProjectDisplay.textContent || "\uD504\uB85C\uC81D\uD2B8";
      const observer = new MutationObserver(() => {
        mobileProjectName.textContent = desktopProjectDisplay.textContent || "\uD504\uB85C\uC81D\uD2B8";
      });
      observer.observe(desktopProjectDisplay, { childList: true, characterData: true, subtree: true });
    }
  }
  function setupMobileTagFilter() {
    document.getElementById("mobileTagFilterBtn")?.addEventListener("click", openMobileTagSheet);
    document.getElementById("mobileTagSheetBackdrop")?.addEventListener("click", closeMobileTagSheet);
    document.getElementById("mobileTagFilterClear")?.addEventListener("click", () => {
      setMobileTagFilter(null);
    });
    document.getElementById("mobileTagReorderBtn")?.addEventListener("click", () => {
      if (state.isEditLocked || !mobileTagFilter) return;
      toggleMobileReorderMode();
    });
    const tagSearchInput = document.getElementById("mobileTagSearchInput");
    tagSearchInput?.addEventListener("input", () => {
      if (mobileTagSearchDebounceTimer) clearTimeout(mobileTagSearchDebounceTimer);
      mobileTagSearchDebounceTimer = setTimeout(() => {
        mobileTagSearchQuery = tagSearchInput.value.trim();
        renderMobileTagSheetList();
      }, 100);
    });
    const tagSortBtn = document.getElementById("mobileTagSortToggleBtn");
    if (tagSortBtn) {
      updateMobileTagSortBtn();
      tagSortBtn.addEventListener("click", () => {
        state.tagSortMode = state.tagSortMode === "alpha" ? "weight" : "alpha";
        localStorage.setItem(LS_KEY_TAG_SORT_MODE, state.tagSortMode);
        updateMobileTagSortBtn();
        renderMobileTagSheetList();
      });
    }
  }
  function setupMobileSearchAndColorFilter() {
    const searchInput = document.getElementById("mobileSearchInput");
    searchInput?.addEventListener("input", () => {
      if (mobileSearchDebounceTimer) clearTimeout(mobileSearchDebounceTimer);
      mobileSearchDebounceTimer = setTimeout(() => {
        mobileSearchQuery = searchInput.value.trim();
        renderSidebarList();
      }, 150);
    });
    document.getElementById("mobileColorFilterBtn")?.addEventListener("click", openMobileColorSheet);
    document.getElementById("mobileColorSheetBackdrop")?.addEventListener("click", closeMobileColorSheet);
    document.getElementById("mobileColorSheetClear")?.addEventListener("click", () => {
      mobileColorFilter.clear();
      updateMobileColorFilterBanner();
      renderSidebarList();
      renderMobileColorSheetList();
    });
    document.getElementById("mobileColorFilterClear")?.addEventListener("click", () => {
      mobileColorFilter.clear();
      updateMobileColorFilterBanner();
      renderSidebarList();
    });
  }
  function setupMobilePrioritySort() {
    const btn = document.getElementById("mobilePrioritySortBtn");
    btn?.addEventListener("click", () => {
      mobilePrioritySortActive = !mobilePrioritySortActive;
      if (mobilePrioritySortActive) recomputeGlobalPriorities();
      updateMobilePrioritySortBtn();
      renderSidebarList();
    });
  }
  function updateMobilePrioritySortBtn() {
    const btn = document.getElementById("mobilePrioritySortBtn");
    if (!btn) return;
    btn.classList.toggle("active", mobilePrioritySortActive);
    btn.textContent = mobilePrioritySortActive ? "\u26A1\u2713" : "\u26A1";
  }
  function toggleMobileReorderMode() {
    mobileReorderMode = !mobileReorderMode;
    mobileReorderTag = mobileReorderMode ? mobileTagFilter : null;
    const btn = document.getElementById("mobileTagReorderBtn");
    if (btn) {
      btn.classList.toggle("active", mobileReorderMode);
      btn.textContent = mobileReorderMode ? "\u2713" : "\u2261";
    }
    renderSidebarList();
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
  function openMobileColorSheet() {
    const sheet = document.getElementById("mobileColorSheet");
    const backdrop = document.getElementById("mobileColorSheetBackdrop");
    sheet?.classList.add("active");
    backdrop?.classList.add("active");
    renderMobileColorSheetList();
  }
  function closeMobileColorSheet() {
    const sheet = document.getElementById("mobileColorSheet");
    const backdrop = document.getElementById("mobileColorSheetBackdrop");
    sheet?.classList.remove("active");
    backdrop?.classList.remove("active");
  }
  function renderMobileColorSheetList() {
    const listContainer = document.getElementById("mobileColorSheetList");
    if (!listContainer) return;
    listContainer.innerHTML = "";
    const engine = getSearchEngine();
    const usedColors = engine.getUsedColors();
    const sorted = [...usedColors.entries()].sort((a, b) => b[1] - a[1]);
    for (const [color, count] of sorted) {
      const wrapper = document.createElement("div");
      wrapper.style.textAlign = "center";
      const swatch = document.createElement("div");
      swatch.className = "mobile-color-sheet-swatch" + (mobileColorFilter.has(color) ? " selected" : "");
      swatch.style.backgroundColor = color;
      swatch.addEventListener("click", () => {
        if (mobileColorFilter.has(color)) {
          mobileColorFilter.delete(color);
        } else {
          mobileColorFilter.add(color);
        }
        updateMobileColorFilterBanner();
        renderSidebarList();
        renderMobileColorSheetList();
      });
      const countLabel = document.createElement("div");
      countLabel.className = "mobile-color-sheet-swatch-count";
      countLabel.textContent = String(count);
      wrapper.appendChild(swatch);
      wrapper.appendChild(countLabel);
      listContainer.appendChild(wrapper);
    }
  }
  function updateMobileColorFilterBanner() {
    const banner = document.getElementById("mobileColorFilterBanner");
    const label = document.getElementById("mobileColorFilterLabel");
    const btn = document.getElementById("mobileColorFilterBtn");
    if (!banner || !label) return;
    if (mobileColorFilter.size > 0) {
      banner.style.display = "flex";
      label.textContent = `\u{1F3A8} ${mobileColorFilter.size}\uAC1C \uC0C9\uC0C1 \uC120\uD0DD\uB428`;
      btn?.classList.add("active");
    } else {
      banner.style.display = "none";
      btn?.classList.remove("active");
    }
  }
  function updateMobileTagSortBtn() {
    const btn = document.getElementById("mobileTagSortToggleBtn");
    if (!btn) return;
    if (state.tagSortMode === "weight") {
      btn.textContent = "W\u2193";
      btn.title = "\uAC00\uC911\uCE58\uC21C (\uD0ED: \uC54C\uD30C\uBCB3\uC21C)";
      btn.classList.add("active");
    } else {
      btn.textContent = "A\u2192Z";
      btn.title = "\uC54C\uD30C\uBCB3\uC21C (\uD0ED: \uAC00\uC911\uCE58\uC21C)";
      btn.classList.remove("active");
    }
  }
  function openMobileTagSheet() {
    const sheet = document.getElementById("mobileTagSheet");
    const backdrop = document.getElementById("mobileTagSheetBackdrop");
    sheet?.classList.add("active");
    backdrop?.classList.add("active");
    const tagSearchInput = document.getElementById("mobileTagSearchInput");
    if (tagSearchInput) tagSearchInput.value = "";
    mobileTagSearchQuery = "";
    renderMobileTagSheetList();
  }
  function closeMobileTagSheet() {
    const sheet = document.getElementById("mobileTagSheet");
    const backdrop = document.getElementById("mobileTagSheetBackdrop");
    sheet?.classList.remove("active");
    backdrop?.classList.remove("active");
  }
  function renderMobileTagSheetList() {
    const listContainer = document.getElementById("mobileTagSheetList");
    if (!listContainer) return;
    listContainer.innerHTML = "";
    let tree = buildTagTree(state.tasks);
    let matchPaths = null;
    let ancestorPaths = null;
    if (mobileTagSearchQuery) {
      const result = filterTagTree(tree, mobileTagSearchQuery);
      tree = result.filteredTree;
      matchPaths = result.matchPaths;
      ancestorPaths = result.ancestorPaths;
      if (result.matchCount === 0) {
        listContainer.innerHTML = '<div style="padding:16px;text-align:center;color:#999;font-size:13px;">\uC77C\uCE58\uD558\uB294 \uD0DC\uADF8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.</div>';
        return;
      }
    }
    if (!mobileTagSearchQuery) {
      const allItem = document.createElement("div");
      allItem.className = `mobile-tag-tree-item${!mobileTagFilter ? " selected" : ""}`;
      allItem.innerHTML = `
            <span class="mobile-tag-tree-toggle"></span>
            <span class="mobile-tag-tree-icon">\u{1F4CB}</span>
            <span class="mobile-tag-tree-label">\uC804\uCCB4 \uBCF4\uAE30</span>
            <span class="mobile-tag-tree-count">${state.tasks.filter((t) => !t.isGroup).length}</span>
        `;
      allItem.addEventListener("click", () => {
        setMobileTagFilter(null);
        closeMobileTagSheet();
      });
      listContainer.appendChild(allItem);
    }
    if (tree.length === 0) return;
    renderMobileTagTreeNodes(listContainer, tree, 0, mobileTagSearchQuery, matchPaths, ancestorPaths);
  }
  function renderMobileTagTreeNodes(container, nodes, depth, searchQuery, matchPaths, ancestorPaths) {
    for (const node of nodes) {
      const nodeEl = document.createElement("div");
      nodeEl.className = "mobile-tag-tree-node";
      const contentEl = document.createElement("div");
      contentEl.className = "mobile-tag-tree-item";
      contentEl.style.paddingLeft = 16 + depth * 20 + "px";
      if (mobileTagFilter === node.fullPath) {
        contentEl.classList.add("selected");
      }
      if (matchPaths && matchPaths.has(node.fullPath)) {
        contentEl.classList.add("search-match");
      } else if (ancestorPaths && ancestorPaths.has(node.fullPath)) {
        contentEl.classList.add("search-ancestor");
      }
      const isCollapsed = searchQuery ? false : mobileTagTreeCollapsed[node.fullPath] ?? false;
      const toggleEl = document.createElement("span");
      toggleEl.className = "mobile-tag-tree-toggle";
      if (node.children.length > 0) {
        toggleEl.textContent = isCollapsed ? "\u25B6" : "\u25BC";
        toggleEl.addEventListener("click", (e) => {
          e.stopPropagation();
          mobileTagTreeCollapsed[node.fullPath] = !isCollapsed;
          renderMobileTagSheetList();
        });
      }
      contentEl.appendChild(toggleEl);
      const iconEl = document.createElement("span");
      iconEl.className = "mobile-tag-tree-icon";
      iconEl.textContent = node.children.length > 0 ? "\u{1F4C1}" : "\u{1F3F7}\uFE0F";
      contentEl.appendChild(iconEl);
      const labelEl = document.createElement("span");
      labelEl.className = "mobile-tag-tree-label";
      if (searchQuery && matchPaths?.has(node.fullPath)) {
        const q = searchQuery.toLowerCase();
        const lower = node.name.toLowerCase();
        const idx = lower.indexOf(q);
        if (idx >= 0) {
          labelEl.innerHTML = escapeHtmlMobile(node.name.slice(0, idx)) + '<span class="tag-search-highlight">' + escapeHtmlMobile(node.name.slice(idx, idx + searchQuery.length)) + "</span>" + escapeHtmlMobile(node.name.slice(idx + searchQuery.length));
        } else {
          labelEl.innerHTML = '<span class="tag-search-highlight">' + escapeHtmlMobile(node.name) + "</span>";
        }
      } else {
        labelEl.textContent = node.name;
      }
      contentEl.appendChild(labelEl);
      const countEl = document.createElement("span");
      countEl.className = "mobile-tag-tree-count";
      countEl.textContent = String(node.taskCount);
      contentEl.appendChild(countEl);
      const weightVal = state.tagWeights[node.fullPath] ?? 1;
      const weightEl = document.createElement("span");
      weightEl.className = "mobile-tag-tree-weight";
      weightEl.textContent = `W${weightVal}`;
      if (weightVal > 1) weightEl.classList.add("mobile-tag-tree-weight-high");
      weightEl.addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.isEditLocked) return;
        const input = document.createElement("input");
        input.type = "number";
        input.inputMode = "numeric";
        input.min = "0";
        input.max = "100";
        input.value = String(weightVal);
        input.className = "mobile-tag-weight-input";
        weightEl.replaceWith(input);
        input.focus();
        input.select();
        const commit = () => {
          const nw = Math.max(0, Math.min(100, parseInt(input.value) || 1));
          state.tagWeights[node.fullPath] = nw;
          saveTagWeightsDebounced();
          recomputeGlobalPriorities();
          renderMobileTagSheetList();
        };
        input.addEventListener("blur", commit);
        input.addEventListener("keydown", (ke) => {
          if (ke.key === "Enter") {
            ke.preventDefault();
            input.blur();
          }
          if (ke.key === "Escape") {
            ke.preventDefault();
            renderMobileTagSheetList();
          }
        });
      });
      contentEl.appendChild(weightEl);
      let treeLPFired = false;
      let treeLPTimer = null;
      contentEl.addEventListener("click", () => {
        if (treeLPFired) {
          treeLPFired = false;
          return;
        }
        setMobileTagFilter(node.fullPath);
        closeMobileTagSheet();
      });
      contentEl.addEventListener("touchstart", () => {
        treeLPFired = false;
        treeLPTimer = setTimeout(() => {
          treeLPTimer = null;
          treeLPFired = true;
          closeMobileTagSheet();
          selectTasksByTagMobile(node.fullPath);
        }, 500);
      }, { passive: true });
      contentEl.addEventListener("touchend", () => {
        if (treeLPTimer) {
          clearTimeout(treeLPTimer);
          treeLPTimer = null;
        }
      });
      contentEl.addEventListener("touchmove", () => {
        if (treeLPTimer) {
          clearTimeout(treeLPTimer);
          treeLPTimer = null;
        }
      });
      nodeEl.appendChild(contentEl);
      if (node.children.length > 0 && !isCollapsed) {
        const childrenEl = document.createElement("div");
        childrenEl.className = "mobile-tag-tree-children";
        renderMobileTagTreeNodes(childrenEl, node.children, depth + 1, searchQuery, matchPaths, ancestorPaths);
        nodeEl.appendChild(childrenEl);
      }
      container.appendChild(nodeEl);
    }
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
      const ordered = reorderTasksForHierarchy(state.tasks);
      if (ordered.length > 0) {
        loadTaskInEditor(ordered[0].id);
      }
    }
  }
  var currentEditingTaskId, isSidebarOpen, isMobileMode, autoSaveTimer, isImageUploadInit, isMarkdownPreviewActive, mobileCurrentTags, mobileTagFilter, mobileTagTreeCollapsed, mobileSearchQuery, mobileColorFilter, mobileSearchDebounceTimer, mobileTagSearchQuery, mobileTagSearchDebounceTimer, mobilePrioritySortActive, mobileReorderMode, mobileReorderTag, mobileCurrentColor, mobileCurrentStart, mobileCurrentEnd, mobileCurrentPinToday, mobileCurrentPinTop, mobileDateMode, isMobileSelectMode, longPressTimer, longPressFired;
  var init_mobileEditor = __esm({
    "ts/mobileEditor.ts"() {
      init_config();
      init_constants();
      init_data();
      init_tasks();
      init_utils();
      init_imageDecrypt();
      init_imageUpload();
      init_tagInput();
      init_colorManager();
      init_tagSidebar();
      init_inlineTagSyntax();
      init_colorMarkdown();
      init_batchActions();
      init_searchEngine();
      init_priority();
      currentEditingTaskId = null;
      isSidebarOpen = false;
      isMobileMode = false;
      autoSaveTimer = null;
      isImageUploadInit = false;
      isMarkdownPreviewActive = false;
      mobileCurrentTags = [];
      mobileTagFilter = null;
      mobileTagTreeCollapsed = {};
      mobileSearchQuery = "";
      mobileColorFilter = /* @__PURE__ */ new Set();
      mobileSearchDebounceTimer = null;
      mobileTagSearchQuery = "";
      mobileTagSearchDebounceTimer = null;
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
        async init(monacoLib, initialValue) {
          this.editor = monacoLib.editor.create(this.container, {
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
            const selection2 = this.editor.getSelection();
            if (!selection2 || selection2.isEmpty()) return;
            const key = e.browserEvent.key;
            const pair = SURROUND_PAIRS[key];
            if (!pair) return;
            e.preventDefault();
            e.stopPropagation();
            const model = this.editor.getModel();
            const selectedText = model.getValueInRange(selection2);
            const [open, close] = pair;
            this.editor.executeEdits("surround", [{
              range: selection2,
              text: open + selectedText + close,
              forceMoveMarkers: true
            }]);
          });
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
        setRangeText(text, start, end) {
          if (!this.editor) {
            this.hiddenTextarea.setRangeText(text, start, end);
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
            text,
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

  // ts/modal.ts
  var modal_exports = {};
  __export(modal_exports, {
    closeMarkdownHelp: () => closeMarkdownHelp,
    openDefaultValueModal: () => openDefaultValueModal,
    openEditTaskModal: () => openEditTaskModal,
    refreshEditTaskModal: () => refreshEditTaskModal,
    toggleMarkdownHelp: () => toggleMarkdownHelp
  });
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
    const endInput2 = document.getElementById(`${prefix}TaskEnd`);
    const toggleBtn = document.getElementById(`${prefix}DateRangeToggle`);
    if (!endInput2 || !toggleBtn) return;
    if (expand) {
      endInput2.classList.remove("task-date-end-collapsed");
      endInput2.classList.add("task-date-end-expanded");
      toggleBtn.classList.add("expanded");
    } else {
      endInput2.classList.add("task-date-end-collapsed");
      endInput2.classList.remove("task-date-end-expanded");
      toggleBtn.classList.remove("expanded");
      const startInput2 = document.getElementById(`${prefix}TaskStart`);
      if (startInput2?.value) endInput2.value = startInput2.value;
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
    if (state.isEditLocked && !readOnly) {
      readOnly = true;
    }
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) {
      console.error("\uD3B8\uC9D1\uD560 \uC791\uC5C5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. ID:", taskId);
      return;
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
    if (readOnly) {
      modalTitle.textContent = task.isGroup ? "\uADF8\uB8F9 \uBCF4\uAE30" : "\uC791\uC5C5 \uBCF4\uAE30";
      taskNameInput.disabled = true;
      taskStartDateInput.disabled = true;
      taskEndDateInput.disabled = true;
      taskDescriptionTextarea.disabled = true;
      taskColorInput.disabled = true;
      pinToTodayCheckbox.disabled = true;
      pinToTopCheckbox.disabled = true;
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
    taskColorInput.oninput = function() {
      colorPreviewElement.style.backgroundColor = this.value;
      if (!readOnly) scheduleDesktopAutoSave();
    };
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
    if (!readOnly) {
      taskNameInput.addEventListener("input", () => scheduleDesktopAutoSave());
      taskDescriptionTextarea.addEventListener("input", () => scheduleDesktopAutoSave());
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
        loadMonaco().then(async (monacoLib) => {
          if (!currentDesktopAdapter) return;
          await currentDesktopAdapter.init(monacoLib, task.description || "");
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
        const chip2 = e.target.closest(".inline-tag-chip");
        if (chip2) {
          const tag = chip2.dataset.tag;
          if (tag) {
            Promise.resolve().then(() => (init_tagSidebar(), tagSidebar_exports)).then((m) => m.selectTag(tag));
          }
        }
      });
    }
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
  function renderMarkdownPreview(element, rawContent) {
    let content = convertYouTubeLinks(rawContent);
    content = content.replace(/\n\n(\n+)/g, (match) => {
      const extra = match.length - 2;
      let result = "\n\n";
      for (let i = 0; i < extra; i++) result += "&nbsp;\n\n";
      return result;
    });
    element.innerHTML = marked ? marked.parse(content) : content;
    decryptRenderedImages(element);
    if (typeof hljs !== "undefined") {
      element.querySelectorAll("pre code").forEach((block) => {
        hljs.highlightElement(block);
      });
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
    const startInput2 = document.getElementById("editTaskStart");
    if (startInput2 && focused !== startInput2) startInput2.value = task.start || "";
    const endInput2 = document.getElementById("editTaskEnd");
    if (endInput2 && focused !== endInput2) endInput2.value = task.end || "";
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
    if (marked) {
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
    }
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
        loadMonaco().then(async (monacoLib) => {
          if (!currentFullscreenAdapter) return;
          await currentFullscreenAdapter.init(monacoLib, sourceValue);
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
    const popover2 = document.getElementById("markdownHelpPopover");
    if (!popover2) return;
    if (popover2.classList.contains("active")) {
      popover2.classList.remove("active");
      return;
    }
    const rect = btn.getBoundingClientRect();
    popover2.style.top = "auto";
    popover2.style.bottom = window.innerHeight - rect.top + 6 + "px";
    popover2.style.left = Math.max(8, rect.left - 160) + "px";
    popover2.classList.add("active");
  }
  function closeMarkdownHelp() {
    const popover2 = document.getElementById("markdownHelpPopover");
    if (popover2) popover2.classList.remove("active");
  }
  var isDateRangeExpanded, isMarkdownMode, isSplitMode, isScrollSynced, isSyncingScroll, isFullscreenMode, isImageUploadInitialized, isFullscreenImageUploadInitialized, currentMarkdownToggle, splitPreviewTimer, currentDesktopAdapter, currentFullscreenAdapter, desktopAutoSaveTimer;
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
      init_tagInput();
      init_inlineTagSyntax();
      init_tagSidebar();
      init_colorMarkdown();
      init_monacoAdapter();
      init_imageDecrypt();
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
      document.addEventListener("DOMContentLoaded", () => {
        initModalEventListeners();
        initDefaultValueModalEventListeners();
        const helpCloseBtn = document.getElementById("markdownHelpClose");
        if (helpCloseBtn) helpCloseBtn.onclick = closeMarkdownHelp;
        document.addEventListener("click", (e) => {
          const popover2 = document.getElementById("markdownHelpPopover");
          if (!popover2 || !popover2.classList.contains("active")) return;
          const target = e.target;
          if (!popover2.contains(target) && !target.closest(".markdown-help-btn")) {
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
  function isTaskSelected(taskId) {
    return state.selectedTaskIds.has(taskId);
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
  function setAllGroupsCollapsed(collapsed) {
    const hasChanges = state.tasks.some((task) => task.isGroup && task.isCollapsed !== collapsed);
    if (!hasChanges) return;
    state.tasks.forEach((task) => {
      if (task.isGroup) task.isCollapsed = collapsed;
    });
    updateBaselineAfterGroupToggle(state.tasks);
    renderGantt();
  }
  async function deleteSelectedTasks() {
    if (state.isEditLocked) {
      alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
      return;
    }
    if (state.selectedTaskIds.size === 0) return;
    const selectedIds = Array.from(state.selectedTaskIds);
    const tasksToDelete = state.tasks.filter((t) => selectedIds.includes(t.id));
    if (tasksToDelete.length === 0) return;
    let totalItemsToDelete = 0;
    const itemsWithChildren = /* @__PURE__ */ new Map();
    tasksToDelete.forEach((task) => {
      totalItemsToDelete++;
      if (task.isGroup) {
        const childCount = countAllDescendants(task.id);
        totalItemsToDelete += childCount;
        if (childCount > 0) {
          itemsWithChildren.set(task.id, childCount);
        }
      }
    });
    let confirmMessage = "";
    if (selectedIds.length === 1) {
      const task = tasksToDelete[0];
      const childCount = itemsWithChildren.get(task.id) || 0;
      if (childCount > 0) {
        confirmMessage = `"${task.name}" \uADF8\uB8F9\uACFC \uD558\uC704 \uD56D\uBAA9 ${childCount}\uAC1C\uAC00 \uBAA8\uB450 \uC0AD\uC81C\uB429\uB2C8\uB2E4. \uACC4\uC18D\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`;
      } else {
        confirmMessage = `"${task.name}" ${task.isGroup ? "\uADF8\uB8F9" : "\uC791\uC5C5"}\uC744(\uB97C) \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`;
      }
    } else {
      confirmMessage = `${selectedIds.length}\uAC1C\uC758 \uD56D\uBAA9\uC744 \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`;
      if (totalItemsToDelete > selectedIds.length) {
        confirmMessage += `
(\uD558\uC704 \uD56D\uBAA9 \uD3EC\uD568 \uCD1D ${totalItemsToDelete}\uAC1C \uC0AD\uC81C)`;
      }
    }
    if (!confirm(confirmMessage)) return;
    try {
      const independentIds = filterIndependentItems(selectedIds);
      console.log(`Total selected: ${selectedIds.length}, Independent items to delete: ${independentIds.length}`);
      for (const taskId of independentIds) {
        const apiUrl = getApiBaseUrl();
        const response = await fetch(`${apiUrl}/items/${taskId}`, {
          method: "DELETE"
        });
        if (!response.ok) {
          const errorText = await response.text();
          console.error(`Failed to delete item ${taskId}: ${response.status} ${errorText}`);
        }
      }
      alert(`${totalItemsToDelete}\uAC1C\uC758 \uD56D\uBAA9\uC774 \uC0AD\uC81C\uB418\uC5C8\uC2B5\uB2C8\uB2E4.`);
      await loadTasksOrder();
      clearSelection();
      renderGantt();
    } catch (error) {
      console.error("Delete error:", error);
      alert(`\uC0AD\uC81C \uC2E4\uD328: ${error.message}`);
      await loadTasksOrder();
      renderGantt();
    }
  }
  function countAllDescendants(parentId) {
    return state.tasks.filter((task) => task.parentId === parentId).reduce(
      (count, child) => count + 1 + (child.isGroup ? countAllDescendants(child.id) : 0),
      0
    );
  }
  function isDescendantOf(childId, parentId) {
    const child = state.tasks.find((t) => t.id === childId);
    if (!child || !child.parentId) return false;
    if (child.parentId === parentId) return true;
    return isDescendantOf(child.parentId, parentId);
  }
  function filterIndependentItems(selectedIds) {
    return selectedIds.filter((id) => {
      return !selectedIds.some((otherId) => {
        return otherId !== id && isDescendantOf(id, otherId);
      });
    });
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
  async function addTask(parentId = null, type = "task", name = null) {
    if (state.isEditLocked) {
      alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
      return;
    }
    const defaultValues = getDefaultValues();
    let startDate;
    if (defaultValues.useCurrentDateAsDefault) {
      startDate = /* @__PURE__ */ new Date();
    } else if (defaultValues.defaultStartDate) {
      startDate = new Date(defaultValues.defaultStartDate);
    } else {
      startDate = /* @__PURE__ */ new Date();
    }
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + (defaultValues.taskDuration || 1) - 1);
    const taskName = name || (type === "task" ? "\uC0C8 \uC791\uC5C5" : "\uC0C8 \uADF8\uB8F9");
    const newTask = {
      id: generateUniqueId2(),
      name: taskName,
      isGroup: type === "group",
      parentId,
      description: "",
      color: type === "task" ? defaultValues.taskColor : defaultValues.groupColor
    };
    newTask.start = formatDate(startDate);
    newTask.end = formatDate(endDate);
    if (type === "group") {
      newTask.isCollapsed = false;
    }
    if (parentId) {
      const parentIndex = state.tasks.findIndex((t) => t.id === parentId);
      if (parentIndex !== -1) {
        let insertAtIndex = parentIndex + 1;
        state.tasks.splice(insertAtIndex, 0, newTask);
      } else {
        state.tasks.unshift(newTask);
      }
    } else {
      if (state.baselineTaskId !== null || state.baselinePosition !== null && state.baselinePosition >= 0) {
        if (state.baselineTaskId) {
          const baselineTaskIndex = state.tasks.findIndex((t) => t.id === state.baselineTaskId);
          if (baselineTaskIndex !== -1) {
            state.tasks.splice(baselineTaskIndex, 0, newTask);
          } else {
            state.tasks.push(newTask);
          }
        } else {
          state.tasks.push(newTask);
        }
      } else {
        state.tasks.unshift(newTask);
      }
    }
    await createTaskOnServer(newTask, state.tasks.indexOf(newTask));
    markDirtyReorder();
    renderGantt();
    return newTask.id;
  }
  async function addSubTask(parentId, subTaskName = "\uC0C8 \uD558\uC704 \uC791\uC5C5") {
    if (!parentId) {
      console.error("Parent ID is required to add a subtask.");
      return;
    }
    const parentTask = state.tasks.find((t) => t.id === parentId);
    if (!parentTask) {
      console.error("Parent task/group not found for adding subtask.");
      alert("\uBD80\uBAA8 \uC791\uC5C5 \uB610\uB294 \uADF8\uB8F9\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
      return;
    }
    const defaultValues = getDefaultValues();
    let startDate;
    if (parentTask.isGroup || !parentTask.start) {
      startDate = /* @__PURE__ */ new Date();
    } else {
      startDate = new Date(parentTask.start);
    }
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + (defaultValues.taskDuration || 1) - 1);
    const newSubTask = {
      id: generateUniqueId2(),
      name: subTaskName,
      start: formatDate(startDate),
      end: formatDate(endDate),
      isGroup: false,
      description: "",
      color: defaultValues.taskColor,
      parentId
    };
    const parentIndex = state.tasks.findIndex((t) => t.id === parentId);
    if (parentIndex !== -1) {
      let insertAtIndex = parentIndex + 1;
      state.tasks.splice(insertAtIndex, 0, newSubTask);
      await createTaskOnServer(newSubTask, insertAtIndex);
      markDirtyReorder();
      renderGantt();
    } else {
      console.error("Parent task not found for adding subtask (should not happen if first check passed).");
    }
  }
  function toggleGroupColorMode() {
    state.useGroupColorForChildTasks = !state.useGroupColorForChildTasks;
    renderVisibleTasks();
  }
  var collapseAllGroups, expandAllGroups, lastTapTime, lastTapTaskId, _taskSelectionDelegationInitialized;
  var init_tasks = __esm({
    "ts/tasks.ts"() {
      init_config();
      init_utils();
      init_data();
      init_render();
      init_modal();
      init_constants();
      init_batchActions();
      collapseAllGroups = () => setAllGroupsCollapsed(true);
      expandAllGroups = () => setAllGroupsCollapsed(false);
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
        if (state.isEditLocked) {
          return;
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
      if (state.isEditLocked) {
        return;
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
      if (state.isEditLocked) return;
      const taskId = this.dataset.taskId || "";
      if (!taskId) return;
      const task = state.visibleTasksCache.find((t) => t.id === taskId);
      if (!task || task.isGroup) return;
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
        if (!originalTaskDataRef || originalTaskDataRef.isGroup) return;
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
      init_render();
      init_constants();
    }
  });

  // ts/render.ts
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
        state.allTasksReordered = reorderTasksForHierarchy(state.tasks);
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
      if (state.viewMode === "calendar") {
        timelineGrid.innerHTML = "";
        taskListPanel.style.display = "none";
        timelinePanel.style.width = "100%";
        renderCalendarView();
      } else {
        if (taskListPanel.style.display === "none") {
          taskListPanel.style.display = "flex";
          timelinePanel.style.width = "";
        }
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
          state.selectedTaskIds.has(task.id) ? "selected" : ""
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
      const actionsDiv = el.querySelector(".task-item-actions");
      if (actionsDiv) {
        actionsDiv.insertAdjacentHTML("beforebegin", `${toggleHtml}${nameHtml}${tagsHtml}${priorityHtml}`);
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
      const containerConfig = {
        tag: "div",
        className: "task-bar-container",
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
    return createElement({
      tag: "div",
      className: `calendar-task-card ${task.isGroup ? "group-card" : "task-card"} ${isSelected ? "selected" : ""}`,
      dataset: { taskId: task.id },
      style: cardStyle,
      text: task.name,
      attrs: { title: task.name + (task.description ? "\n\n" + task.description : "") }
    });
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
    const taskMap = new Map(
      taskArray.map((task) => [task.id, { ...task, children: [] }])
    );
    const roots = [];
    for (const node of taskMap.values()) {
      if (node.parentId && taskMap.has(node.parentId)) {
        const parentNode = taskMap.get(node.parentId);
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
    const pinnedTasks = [];
    const unpinnedTasks = [];
    for (const task of uniqueList) {
      if (task.pinToTop) {
        pinnedTasks.push(task);
      } else {
        unpinnedTasks.push(task);
      }
    }
    return [...pinnedTasks, ...unpinnedTasks];
  }
  function getBlockToMove4(draggedItem, allTasks) {
    const tasksMap = new Map(allTasks.map((task) => [task.id, task]));
    const block = [];
    const queue = [draggedItem.id];
    const visited = /* @__PURE__ */ new Set();
    while (queue.length > 0) {
      const currentId = queue.shift();
      if (!currentId || visited.has(currentId)) continue;
      visited.add(currentId);
      const currentTask = tasksMap.get(currentId);
      if (currentTask) {
        block.push(currentTask);
        if (currentTask.isGroup) {
          allTasks.forEach((child) => {
            if (child.parentId === currentId) {
              queue.push(child.id);
            }
          });
        }
      }
    }
    return block;
  }
  function getTaskMovementBoundaries2(taskToConstrain, allTasks) {
    if (!taskToConstrain.parentId || taskToConstrain.isGroup) {
      return { minDropIndex: 0, maxDropIndex: allTasks.length };
    }
    const tasksMap = new Map(allTasks.map((task, index) => [task.id, { task, index }]));
    const parentId = taskToConstrain.parentId;
    const parentEntry = tasksMap.get(parentId);
    if (!parentEntry || !parentEntry.task.isGroup) {
      console.warn("Task's parent for boundary check not found or not a group:", taskToConstrain);
      return { minDropIndex: 0, maxDropIndex: allTasks.length };
    }
    const minDropIndex = parentEntry.index + 1;
    const parentBlock = getBlockToMove4(parentEntry.task, allTasks);
    let maxDropIndex;
    if (parentBlock.length > 0) {
      const lastElementOfParentBlock = parentBlock[parentBlock.length - 1];
      const lastElementEntry = tasksMap.get(lastElementOfParentBlock.id);
      if (lastElementEntry) {
        maxDropIndex = lastElementEntry.index + 1;
      } else {
        maxDropIndex = minDropIndex;
      }
    } else {
      maxDropIndex = minDropIndex;
    }
    return { minDropIndex, maxDropIndex };
  }
  function getActualIndexInTasksArray2(visualDropIndex, currentTasks, tasksMap) {
    let countOfVisibleItemsSoFar = 0;
    for (let i = 0; i < currentTasks.length; i++) {
      if (isTaskEffectivelyVisible(currentTasks[i].id, tasksMap)) {
        if (countOfVisibleItemsSoFar === visualDropIndex) {
          return i;
        }
        countOfVisibleItemsSoFar++;
      }
    }
    if (visualDropIndex === countOfVisibleItemsSoFar) {
      if (countOfVisibleItemsSoFar === 0) return 0;
      let lastVisibleTaskActualIndex = -1;
      for (let i = 0; i < currentTasks.length; i++) {
        if (isTaskEffectivelyVisible(currentTasks[i].id, tasksMap)) {
          lastVisibleTaskActualIndex = i;
        }
      }
      if (lastVisibleTaskActualIndex !== -1) {
        return lastVisibleTaskActualIndex + 1;
      } else {
        return 0;
      }
    }
    return currentTasks.length;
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
  function loadBaselinePosition() {
    const saved = localStorage.getItem("ganttBaselineData");
    if (saved) {
      try {
        const baselineData = JSON.parse(saved);
        state.baselinePosition = baselineData.position;
        state.baselineTaskId = baselineData.taskId || null;
      } catch (e) {
        const oldSaved = localStorage.getItem("ganttBaselinePosition");
        if (oldSaved !== null) {
          state.baselinePosition = parseInt(oldSaved, 10);
          state.baselineTaskId = null;
        }
      }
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
  function removeBaseline() {
    if (state.baselinePosition !== null || state.baselineTaskId !== null) {
      if (confirm("\uAE30\uC900\uC120\uC744 \uC81C\uAC70\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?")) {
        state.baselineTaskId = null;
        setBaselinePosition(null);
      }
    } else {
      alert("\uC124\uC815\uB41C \uAE30\uC900\uC120\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
    }
  }
  function calculateBaselineVisualPosition(allTasks) {
    if (!state.baselineTaskId && (state.baselinePosition === null || state.baselinePosition < 0)) {
      return null;
    }
    const reorderedTasks = reorderTasksForHierarchy(allTasks);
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
  function convertYouTubeLinks(text) {
    const lines = text.split("\n");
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

  // ts/postgresApi.ts
  var createPostgresApiService, postgresApi;
  var init_postgresApi = __esm({
    "ts/postgresApi.ts"() {
      init_constants();
      init_crypto();
      createPostgresApiService = () => {
        let currentProjectId = null;
        const config = {
          host: "192.168.0.4",
          port: 30432,
          database: "gantt",
          user: "drinkcode",
          password: "Q!t7mXp^Lw29#Ks@@@"
        };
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
                body: JSON.stringify({ password })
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
          updateProject: async (projectId, name, description, isPublic, requirePasswordForAccess, password) => {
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
          }
        };
      };
      postgresApi = createPostgresApiService();
    }
  });

  // ts/validation.ts
  function applyValidationRules(tasksArray, rules) {
    const taskMap = new Map(tasksArray.map((t) => [t.id, t]));
    return tasksArray.reduce((result, task) => {
      let current = task;
      let rejected = false;
      for (const rule of rules) {
        if (!rule.test(current, taskMap)) {
          if (rule.severity === "error") {
            console.warn(`[${rule.name}] ${rule.message}:`, current);
            rejected = true;
            break;
          }
          if (rule.fix) {
            current = rule.fix(current, taskMap);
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
  function markDirtyTask(taskId) {
    dirtyTasks.add(taskId);
    if (saveTaskTimer) clearTimeout(saveTaskTimer);
    saveTaskTimer = setTimeout(() => {
      flushDirtyTasks();
    }, SAVE_DEBOUNCE_MS);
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
          tagPriorities: task.tagPriorities || {}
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
    try {
      const response = await fetch(`${apiUrl}/items/reorder`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changedItems)
      });
      if (response.ok) {
        snapshotOrder();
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
        sortOrder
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
      const apiUrl = getApiBaseUrl();
      if (!apiUrl) {
        console.warn("No project selected. Cannot load tasks.");
        state.tasks = [];
        return;
      }
      const response = await fetch(`${apiUrl}/items`, { cache: "no-store" });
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
    loadTagWeights();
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
  var searchEngine, dirtyTasks, dirtyReorder, saveTaskTimer, reorderTimer, previousOrder, recentlySavedTaskIds, SELF_ECHO_GUARD_MS, initialDefaultValues, tagWeightSaveTimer;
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
      init_crypto();
      searchEngine = new TaskSearchEngine();
      window.__searchEngine = searchEngine;
      dirtyTasks = /* @__PURE__ */ new Set();
      dirtyReorder = false;
      saveTaskTimer = null;
      reorderTimer = null;
      previousOrder = /* @__PURE__ */ new Map();
      recentlySavedTaskIds = /* @__PURE__ */ new Map();
      SELF_ECHO_GUARD_MS = 3e3;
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

  // node_modules/html2canvas/dist/html2canvas.js
  var require_html2canvas = __commonJS({
    "node_modules/html2canvas/dist/html2canvas.js"(exports, module) {
      (function(global, factory) {
        typeof exports === "object" && typeof module !== "undefined" ? module.exports = factory() : typeof define === "function" && define.amd ? define(factory) : (global = typeof globalThis !== "undefined" ? globalThis : global || self, global.html2canvas = factory());
      })(exports, (function() {
        "use strict";
        var extendStatics = function(d, b) {
          extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
            d2.__proto__ = b2;
          } || function(d2, b2) {
            for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
          };
          return extendStatics(d, b);
        };
        function __extends(d, b) {
          if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
          extendStatics(d, b);
          function __() {
            this.constructor = d;
          }
          d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
        }
        var __assign = function() {
          __assign = Object.assign || function __assign2(t) {
            for (var s, i2 = 1, n = arguments.length; i2 < n; i2++) {
              s = arguments[i2];
              for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
            }
            return t;
          };
          return __assign.apply(this, arguments);
        };
        function __awaiter(thisArg, _arguments, P, generator) {
          function adopt(value) {
            return value instanceof P ? value : new P(function(resolve) {
              resolve(value);
            });
          }
          return new (P || (P = Promise))(function(resolve, reject) {
            function fulfilled(value) {
              try {
                step(generator.next(value));
              } catch (e2) {
                reject(e2);
              }
            }
            function rejected(value) {
              try {
                step(generator["throw"](value));
              } catch (e2) {
                reject(e2);
              }
            }
            function step(result) {
              result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
            }
            step((generator = generator.apply(thisArg, _arguments || [])).next());
          });
        }
        function __generator(thisArg, body) {
          var _ = { label: 0, sent: function() {
            if (t[0] & 1) throw t[1];
            return t[1];
          }, trys: [], ops: [] }, f2, y, t, g;
          return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() {
            return this;
          }), g;
          function verb(n) {
            return function(v) {
              return step([n, v]);
            };
          }
          function step(op) {
            if (f2) throw new TypeError("Generator is already executing.");
            while (_) try {
              if (f2 = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
              if (y = 0, t) op = [op[0] & 2, t.value];
              switch (op[0]) {
                case 0:
                case 1:
                  t = op;
                  break;
                case 4:
                  _.label++;
                  return { value: op[1], done: false };
                case 5:
                  _.label++;
                  y = op[1];
                  op = [0];
                  continue;
                case 7:
                  op = _.ops.pop();
                  _.trys.pop();
                  continue;
                default:
                  if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
                    _ = 0;
                    continue;
                  }
                  if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
                    _.label = op[1];
                    break;
                  }
                  if (op[0] === 6 && _.label < t[1]) {
                    _.label = t[1];
                    t = op;
                    break;
                  }
                  if (t && _.label < t[2]) {
                    _.label = t[2];
                    _.ops.push(op);
                    break;
                  }
                  if (t[2]) _.ops.pop();
                  _.trys.pop();
                  continue;
              }
              op = body.call(thisArg, _);
            } catch (e2) {
              op = [6, e2];
              y = 0;
            } finally {
              f2 = t = 0;
            }
            if (op[0] & 5) throw op[1];
            return { value: op[0] ? op[1] : void 0, done: true };
          }
        }
        function __spreadArray(to, from, pack2) {
          if (pack2 || arguments.length === 2) for (var i2 = 0, l = from.length, ar; i2 < l; i2++) {
            if (ar || !(i2 in from)) {
              if (!ar) ar = Array.prototype.slice.call(from, 0, i2);
              ar[i2] = from[i2];
            }
          }
          return to.concat(ar || from);
        }
        var Bounds = (
          /** @class */
          (function() {
            function Bounds2(left, top, width, height) {
              this.left = left;
              this.top = top;
              this.width = width;
              this.height = height;
            }
            Bounds2.prototype.add = function(x, y, w, h) {
              return new Bounds2(this.left + x, this.top + y, this.width + w, this.height + h);
            };
            Bounds2.fromClientRect = function(context, clientRect) {
              return new Bounds2(clientRect.left + context.windowBounds.left, clientRect.top + context.windowBounds.top, clientRect.width, clientRect.height);
            };
            Bounds2.fromDOMRectList = function(context, domRectList) {
              var domRect = Array.from(domRectList).find(function(rect) {
                return rect.width !== 0;
              });
              return domRect ? new Bounds2(domRect.left + context.windowBounds.left, domRect.top + context.windowBounds.top, domRect.width, domRect.height) : Bounds2.EMPTY;
            };
            Bounds2.EMPTY = new Bounds2(0, 0, 0, 0);
            return Bounds2;
          })()
        );
        var parseBounds = function(context, node) {
          return Bounds.fromClientRect(context, node.getBoundingClientRect());
        };
        var parseDocumentSize = function(document2) {
          var body = document2.body;
          var documentElement = document2.documentElement;
          if (!body || !documentElement) {
            throw new Error("Unable to get document size");
          }
          var width = Math.max(Math.max(body.scrollWidth, documentElement.scrollWidth), Math.max(body.offsetWidth, documentElement.offsetWidth), Math.max(body.clientWidth, documentElement.clientWidth));
          var height = Math.max(Math.max(body.scrollHeight, documentElement.scrollHeight), Math.max(body.offsetHeight, documentElement.offsetHeight), Math.max(body.clientHeight, documentElement.clientHeight));
          return new Bounds(0, 0, width, height);
        };
        var toCodePoints$1 = function(str) {
          var codePoints = [];
          var i2 = 0;
          var length = str.length;
          while (i2 < length) {
            var value = str.charCodeAt(i2++);
            if (value >= 55296 && value <= 56319 && i2 < length) {
              var extra = str.charCodeAt(i2++);
              if ((extra & 64512) === 56320) {
                codePoints.push(((value & 1023) << 10) + (extra & 1023) + 65536);
              } else {
                codePoints.push(value);
                i2--;
              }
            } else {
              codePoints.push(value);
            }
          }
          return codePoints;
        };
        var fromCodePoint$1 = function() {
          var codePoints = [];
          for (var _i = 0; _i < arguments.length; _i++) {
            codePoints[_i] = arguments[_i];
          }
          if (String.fromCodePoint) {
            return String.fromCodePoint.apply(String, codePoints);
          }
          var length = codePoints.length;
          if (!length) {
            return "";
          }
          var codeUnits = [];
          var index = -1;
          var result = "";
          while (++index < length) {
            var codePoint = codePoints[index];
            if (codePoint <= 65535) {
              codeUnits.push(codePoint);
            } else {
              codePoint -= 65536;
              codeUnits.push((codePoint >> 10) + 55296, codePoint % 1024 + 56320);
            }
            if (index + 1 === length || codeUnits.length > 16384) {
              result += String.fromCharCode.apply(String, codeUnits);
              codeUnits.length = 0;
            }
          }
          return result;
        };
        var chars$2 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        var lookup$2 = typeof Uint8Array === "undefined" ? [] : new Uint8Array(256);
        for (var i$2 = 0; i$2 < chars$2.length; i$2++) {
          lookup$2[chars$2.charCodeAt(i$2)] = i$2;
        }
        var chars$1$1 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        var lookup$1$1 = typeof Uint8Array === "undefined" ? [] : new Uint8Array(256);
        for (var i$1$1 = 0; i$1$1 < chars$1$1.length; i$1$1++) {
          lookup$1$1[chars$1$1.charCodeAt(i$1$1)] = i$1$1;
        }
        var decode$1 = function(base642) {
          var bufferLength = base642.length * 0.75, len = base642.length, i2, p = 0, encoded1, encoded2, encoded3, encoded4;
          if (base642[base642.length - 1] === "=") {
            bufferLength--;
            if (base642[base642.length - 2] === "=") {
              bufferLength--;
            }
          }
          var buffer = typeof ArrayBuffer !== "undefined" && typeof Uint8Array !== "undefined" && typeof Uint8Array.prototype.slice !== "undefined" ? new ArrayBuffer(bufferLength) : new Array(bufferLength);
          var bytes = Array.isArray(buffer) ? buffer : new Uint8Array(buffer);
          for (i2 = 0; i2 < len; i2 += 4) {
            encoded1 = lookup$1$1[base642.charCodeAt(i2)];
            encoded2 = lookup$1$1[base642.charCodeAt(i2 + 1)];
            encoded3 = lookup$1$1[base642.charCodeAt(i2 + 2)];
            encoded4 = lookup$1$1[base642.charCodeAt(i2 + 3)];
            bytes[p++] = encoded1 << 2 | encoded2 >> 4;
            bytes[p++] = (encoded2 & 15) << 4 | encoded3 >> 2;
            bytes[p++] = (encoded3 & 3) << 6 | encoded4 & 63;
          }
          return buffer;
        };
        var polyUint16Array$1 = function(buffer) {
          var length = buffer.length;
          var bytes = [];
          for (var i2 = 0; i2 < length; i2 += 2) {
            bytes.push(buffer[i2 + 1] << 8 | buffer[i2]);
          }
          return bytes;
        };
        var polyUint32Array$1 = function(buffer) {
          var length = buffer.length;
          var bytes = [];
          for (var i2 = 0; i2 < length; i2 += 4) {
            bytes.push(buffer[i2 + 3] << 24 | buffer[i2 + 2] << 16 | buffer[i2 + 1] << 8 | buffer[i2]);
          }
          return bytes;
        };
        var UTRIE2_SHIFT_2$1 = 5;
        var UTRIE2_SHIFT_1$1 = 6 + 5;
        var UTRIE2_INDEX_SHIFT$1 = 2;
        var UTRIE2_SHIFT_1_2$1 = UTRIE2_SHIFT_1$1 - UTRIE2_SHIFT_2$1;
        var UTRIE2_LSCP_INDEX_2_OFFSET$1 = 65536 >> UTRIE2_SHIFT_2$1;
        var UTRIE2_DATA_BLOCK_LENGTH$1 = 1 << UTRIE2_SHIFT_2$1;
        var UTRIE2_DATA_MASK$1 = UTRIE2_DATA_BLOCK_LENGTH$1 - 1;
        var UTRIE2_LSCP_INDEX_2_LENGTH$1 = 1024 >> UTRIE2_SHIFT_2$1;
        var UTRIE2_INDEX_2_BMP_LENGTH$1 = UTRIE2_LSCP_INDEX_2_OFFSET$1 + UTRIE2_LSCP_INDEX_2_LENGTH$1;
        var UTRIE2_UTF8_2B_INDEX_2_OFFSET$1 = UTRIE2_INDEX_2_BMP_LENGTH$1;
        var UTRIE2_UTF8_2B_INDEX_2_LENGTH$1 = 2048 >> 6;
        var UTRIE2_INDEX_1_OFFSET$1 = UTRIE2_UTF8_2B_INDEX_2_OFFSET$1 + UTRIE2_UTF8_2B_INDEX_2_LENGTH$1;
        var UTRIE2_OMITTED_BMP_INDEX_1_LENGTH$1 = 65536 >> UTRIE2_SHIFT_1$1;
        var UTRIE2_INDEX_2_BLOCK_LENGTH$1 = 1 << UTRIE2_SHIFT_1_2$1;
        var UTRIE2_INDEX_2_MASK$1 = UTRIE2_INDEX_2_BLOCK_LENGTH$1 - 1;
        var slice16$1 = function(view, start, end) {
          if (view.slice) {
            return view.slice(start, end);
          }
          return new Uint16Array(Array.prototype.slice.call(view, start, end));
        };
        var slice32$1 = function(view, start, end) {
          if (view.slice) {
            return view.slice(start, end);
          }
          return new Uint32Array(Array.prototype.slice.call(view, start, end));
        };
        var createTrieFromBase64$1 = function(base642, _byteLength) {
          var buffer = decode$1(base642);
          var view32 = Array.isArray(buffer) ? polyUint32Array$1(buffer) : new Uint32Array(buffer);
          var view16 = Array.isArray(buffer) ? polyUint16Array$1(buffer) : new Uint16Array(buffer);
          var headerLength = 24;
          var index = slice16$1(view16, headerLength / 2, view32[4] / 2);
          var data = view32[5] === 2 ? slice16$1(view16, (headerLength + view32[4]) / 2) : slice32$1(view32, Math.ceil((headerLength + view32[4]) / 4));
          return new Trie$1(view32[0], view32[1], view32[2], view32[3], index, data);
        };
        var Trie$1 = (
          /** @class */
          (function() {
            function Trie2(initialValue, errorValue, highStart, highValueIndex, index, data) {
              this.initialValue = initialValue;
              this.errorValue = errorValue;
              this.highStart = highStart;
              this.highValueIndex = highValueIndex;
              this.index = index;
              this.data = data;
            }
            Trie2.prototype.get = function(codePoint) {
              var ix;
              if (codePoint >= 0) {
                if (codePoint < 55296 || codePoint > 56319 && codePoint <= 65535) {
                  ix = this.index[codePoint >> UTRIE2_SHIFT_2$1];
                  ix = (ix << UTRIE2_INDEX_SHIFT$1) + (codePoint & UTRIE2_DATA_MASK$1);
                  return this.data[ix];
                }
                if (codePoint <= 65535) {
                  ix = this.index[UTRIE2_LSCP_INDEX_2_OFFSET$1 + (codePoint - 55296 >> UTRIE2_SHIFT_2$1)];
                  ix = (ix << UTRIE2_INDEX_SHIFT$1) + (codePoint & UTRIE2_DATA_MASK$1);
                  return this.data[ix];
                }
                if (codePoint < this.highStart) {
                  ix = UTRIE2_INDEX_1_OFFSET$1 - UTRIE2_OMITTED_BMP_INDEX_1_LENGTH$1 + (codePoint >> UTRIE2_SHIFT_1$1);
                  ix = this.index[ix];
                  ix += codePoint >> UTRIE2_SHIFT_2$1 & UTRIE2_INDEX_2_MASK$1;
                  ix = this.index[ix];
                  ix = (ix << UTRIE2_INDEX_SHIFT$1) + (codePoint & UTRIE2_DATA_MASK$1);
                  return this.data[ix];
                }
                if (codePoint <= 1114111) {
                  return this.data[this.highValueIndex];
                }
              }
              return this.errorValue;
            };
            return Trie2;
          })()
        );
        var chars$3 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        var lookup$3 = typeof Uint8Array === "undefined" ? [] : new Uint8Array(256);
        for (var i$3 = 0; i$3 < chars$3.length; i$3++) {
          lookup$3[chars$3.charCodeAt(i$3)] = i$3;
        }
        var base64$1 = "KwAAAAAAAAAACA4AUD0AADAgAAACAAAAAAAIABAAGABAAEgAUABYAGAAaABgAGgAYgBqAF8AZwBgAGgAcQB5AHUAfQCFAI0AlQCdAKIAqgCyALoAYABoAGAAaABgAGgAwgDKAGAAaADGAM4A0wDbAOEA6QDxAPkAAQEJAQ8BFwF1AH0AHAEkASwBNAE6AUIBQQFJAVEBWQFhAWgBcAF4ATAAgAGGAY4BlQGXAZ8BpwGvAbUBvQHFAc0B0wHbAeMB6wHxAfkBAQIJAvEBEQIZAiECKQIxAjgCQAJGAk4CVgJeAmQCbAJ0AnwCgQKJApECmQKgAqgCsAK4ArwCxAIwAMwC0wLbAjAA4wLrAvMC+AIAAwcDDwMwABcDHQMlAy0DNQN1AD0DQQNJA0kDSQNRA1EDVwNZA1kDdQB1AGEDdQBpA20DdQN1AHsDdQCBA4kDkQN1AHUAmQOhA3UAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AKYDrgN1AHUAtgO+A8YDzgPWAxcD3gPjA+sD8wN1AHUA+wMDBAkEdQANBBUEHQQlBCoEFwMyBDgEYABABBcDSARQBFgEYARoBDAAcAQzAXgEgASIBJAEdQCXBHUAnwSnBK4EtgS6BMIEyAR1AHUAdQB1AHUAdQCVANAEYABgAGAAYABgAGAAYABgANgEYADcBOQEYADsBPQE/AQEBQwFFAUcBSQFLAU0BWQEPAVEBUsFUwVbBWAAYgVgAGoFcgV6BYIFigWRBWAAmQWfBaYFYABgAGAAYABgAKoFYACxBbAFuQW6BcEFwQXHBcEFwQXPBdMF2wXjBeoF8gX6BQIGCgYSBhoGIgYqBjIGOgZgAD4GRgZMBmAAUwZaBmAAYABgAGAAYABgAGAAYABgAGAAYABgAGIGYABpBnAGYABgAGAAYABgAGAAYABgAGAAYAB4Bn8GhQZgAGAAYAB1AHcDFQSLBmAAYABgAJMGdQA9A3UAmwajBqsGqwaVALMGuwbDBjAAywbSBtIG1QbSBtIG0gbSBtIG0gbdBuMG6wbzBvsGAwcLBxMHAwcbByMHJwcsBywHMQcsB9IGOAdAB0gHTgfSBkgHVgfSBtIG0gbSBtIG0gbSBtIG0gbSBiwHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAdgAGAALAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAdbB2MHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsB2kH0gZwB64EdQB1AHUAdQB1AHUAdQB1AHUHfQdgAIUHjQd1AHUAlQedB2AAYAClB6sHYACzB7YHvgfGB3UAzgfWBzMB3gfmB1EB7gf1B/0HlQENAQUIDQh1ABUIHQglCBcDLQg1CD0IRQhNCEEDUwh1AHUAdQBbCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIaQhjCGQIZQhmCGcIaAhpCGMIZAhlCGYIZwhoCGkIYwhkCGUIZghnCGgIcAh3CHoIMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwAIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIgggwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAALAcsBywHLAcsBywHLAcsBywHLAcsB4oILAcsB44I0gaWCJ4Ipgh1AHUAqgiyCHUAdQB1AHUAdQB1AHUAdQB1AHUAtwh8AXUAvwh1AMUIyQjRCNkI4AjoCHUAdQB1AO4I9gj+CAYJDgkTCS0HGwkjCYIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiCCIIIggiAAIAAAAFAAYABgAGIAXwBgAHEAdQBFAJUAogCyAKAAYABgAEIA4ABGANMA4QDxAMEBDwE1AFwBLAE6AQEBUQF4QkhCmEKoQrhCgAHIQsAB0MLAAcABwAHAAeDC6ABoAHDCwMMAAcABwAHAAdDDGMMAAcAB6MM4wwjDWMNow3jDaABoAGgAaABoAGgAaABoAGgAaABoAGgAaABoAGgAaABoAGgAaABoAEjDqABWw6bDqABpg6gAaABoAHcDvwOPA+gAaABfA/8DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DvwO/A78DpcPAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcAB9cPKwkyCToJMAB1AHUAdQBCCUoJTQl1AFUJXAljCWcJawkwADAAMAAwAHMJdQB2CX4JdQCECYoJjgmWCXUAngkwAGAAYABxAHUApgn3A64JtAl1ALkJdQDACTAAMAAwADAAdQB1AHUAdQB1AHUAdQB1AHUAowYNBMUIMAAwADAAMADICcsJ0wnZCRUE4QkwAOkJ8An4CTAAMAB1AAAKvwh1AAgKDwoXCh8KdQAwACcKLgp1ADYKqAmICT4KRgowADAAdQB1AE4KMAB1AFYKdQBeCnUAZQowADAAMAAwADAAMAAwADAAMAAVBHUAbQowADAAdQC5CXUKMAAwAHwBxAijBogEMgF9CoQKiASMCpQKmgqIBKIKqgquCogEDQG2Cr4KxgrLCjAAMADTCtsKCgHjCusK8Qr5CgELMAAwADAAMAB1AIsECQsRC3UANAEZCzAAMAAwADAAMAB1ACELKQswAHUANAExCzkLdQBBC0kLMABRC1kLMAAwADAAMAAwADAAdQBhCzAAMAAwAGAAYABpC3ELdwt/CzAAMACHC4sLkwubC58Lpwt1AK4Ltgt1APsDMAAwADAAMAAwADAAMAAwAL4LwwvLC9IL1wvdCzAAMADlC+kL8Qv5C/8LSQswADAAMAAwADAAMAAwADAAMAAHDDAAMAAwADAAMAAODBYMHgx1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1ACYMMAAwADAAdQB1AHUALgx1AHUAdQB1AHUAdQA2DDAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwAHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AD4MdQBGDHUAdQB1AHUAdQB1AEkMdQB1AHUAdQB1AFAMMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwAHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQBYDHUAdQB1AF8MMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUA+wMVBGcMMAAwAHwBbwx1AHcMfwyHDI8MMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAYABgAJcMMAAwADAAdQB1AJ8MlQClDDAAMACtDCwHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsB7UMLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHdQB1AHUAdQB1AHUAdQB1AHUAdQB1AHUAdQB1AA0EMAC9DDAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAsBywHLAcsBywHLAcsBywHLQcwAMEMyAwsBywHLAcsBywHLAcsBywHLAcsBywHzAwwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwAHUAdQB1ANQM2QzhDDAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMABgAGAAYABgAGAAYABgAOkMYADxDGAA+AwADQYNYABhCWAAYAAODTAAMAAwADAAFg1gAGAAHg37AzAAMAAwADAAYABgACYNYAAsDTQNPA1gAEMNPg1LDWAAYABgAGAAYABgAGAAYABgAGAAUg1aDYsGVglhDV0NcQBnDW0NdQ15DWAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAlQCBDZUAiA2PDZcNMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAnw2nDTAAMAAwADAAMAAwAHUArw23DTAAMAAwADAAMAAwADAAMAAwADAAMAB1AL8NMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAB1AHUAdQB1AHUAdQDHDTAAYABgAM8NMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAA1w11ANwNMAAwAD0B5A0wADAAMAAwADAAMADsDfQN/A0EDgwOFA4wABsOMAAwADAAMAAwADAAMAAwANIG0gbSBtIG0gbSBtIG0gYjDigOwQUuDsEFMw7SBjoO0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIGQg5KDlIOVg7SBtIGXg5lDm0OdQ7SBtIGfQ6EDooOjQ6UDtIGmg6hDtIG0gaoDqwO0ga0DrwO0gZgAGAAYADEDmAAYAAkBtIGzA5gANIOYADaDokO0gbSBt8O5w7SBu8O0gb1DvwO0gZgAGAAxA7SBtIG0gbSBtIGYABgAGAAYAAED2AAsAUMD9IG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIGFA8sBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAccD9IGLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHJA8sBywHLAcsBywHLAccDywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywPLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAc0D9IG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIGLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAccD9IG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIGFA8sBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHLAcsBywHPA/SBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gbSBtIG0gYUD0QPlQCVAJUAMAAwADAAMACVAJUAlQCVAJUAlQCVAEwPMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAA//8EAAQABAAEAAQABAAEAAQABAANAAMAAQABAAIABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQACgATABcAHgAbABoAHgAXABYAEgAeABsAGAAPABgAHABLAEsASwBLAEsASwBLAEsASwBLABgAGAAeAB4AHgATAB4AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQABYAGwASAB4AHgAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAWAA0AEQAeAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAAQABAAEAAQABAAFAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAJABYAGgAbABsAGwAeAB0AHQAeAE8AFwAeAA0AHgAeABoAGwBPAE8ADgBQAB0AHQAdAE8ATwAXAE8ATwBPABYAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAFAAUABQAFAAUABQAFAAUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAeAB4AHgAeAFAATwBAAE8ATwBPAEAATwBQAFAATwBQAB4AHgAeAB4AHgAeAB0AHQAdAB0AHgAdAB4ADgBQAFAAUABQAFAAHgAeAB4AHgAeAB4AHgBQAB4AUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAJAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAkACQAJAAkACQAJAAkABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAeAB4AHgAeAFAAHgAeAB4AKwArAFAAUABQAFAAGABQACsAKwArACsAHgAeAFAAHgBQAFAAUAArAFAAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQABAAEAAQABAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAUAAeAB4AHgAeAB4AHgBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAYAA0AKwArAB4AHgAbACsABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQADQAEAB4ABAAEAB4ABAAEABMABAArACsAKwArACsAKwArACsAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAKwArACsAKwBWAFYAVgBWAB4AHgArACsAKwArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AGgAaABoAGAAYAB4AHgAEAAQABAAEAAQABAAEAAQABAAEAAQAEwAEACsAEwATAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABABLAEsASwBLAEsASwBLAEsASwBLABoAGQAZAB4AUABQAAQAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQABMAUAAEAAQABAAEAAQABAAEAB4AHgAEAAQABAAEAAQABABQAFAABAAEAB4ABAAEAAQABABQAFAASwBLAEsASwBLAEsASwBLAEsASwBQAFAAUAAeAB4AUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwAeAFAABABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAFAAKwArACsAKwArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQAUABQAB4AHgAYABMAUAArACsABAAbABsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAFAABAAEAAQABAAEAFAABAAEAAQAUAAEAAQABAAEAAQAKwArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAArACsAHgArAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArACsAKwArACsAKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAB4ABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAUAAEAAQABAAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQAFAABAAEAA0ADQBLAEsASwBLAEsASwBLAEsASwBLAB4AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAArAFAAUABQAFAAUABQAFAAUAArACsAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUAArACsAKwBQAFAAUABQACsAKwAEAFAABAAEAAQABAAEAAQABAArACsABAAEACsAKwAEAAQABABQACsAKwArACsAKwArACsAKwAEACsAKwArACsAUABQACsAUABQAFAABAAEACsAKwBLAEsASwBLAEsASwBLAEsASwBLAFAAUAAaABoAUABQAFAAUABQAEwAHgAbAFAAHgAEACsAKwAEAAQABAArAFAAUABQAFAAUABQACsAKwArACsAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQACsAUABQACsAUABQACsAKwAEACsABAAEAAQABAAEACsAKwArACsABAAEACsAKwAEAAQABAArACsAKwAEACsAKwArACsAKwArACsAUABQAFAAUAArAFAAKwArACsAKwArACsAKwBLAEsASwBLAEsASwBLAEsASwBLAAQABABQAFAAUAAEAB4AKwArACsAKwArACsAKwArACsAKwAEAAQABAArAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQACsAUABQAFAAUABQACsAKwAEAFAABAAEAAQABAAEAAQABAAEACsABAAEAAQAKwAEAAQABAArACsAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAABAAEACsAKwBLAEsASwBLAEsASwBLAEsASwBLAB4AGwArACsAKwArACsAKwArAFAABAAEAAQABAAEAAQAKwAEAAQABAArAFAAUABQAFAAUABQAFAAUAArACsAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAArACsABAAEACsAKwAEAAQABAArACsAKwArACsAKwArAAQABAAEACsAKwArACsAUABQACsAUABQAFAABAAEACsAKwBLAEsASwBLAEsASwBLAEsASwBLAB4AUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArAAQAUAArAFAAUABQAFAAUABQACsAKwArAFAAUABQACsAUABQAFAAUAArACsAKwBQAFAAKwBQACsAUABQACsAKwArAFAAUAArACsAKwBQAFAAUAArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArAAQABAAEAAQABAArACsAKwAEAAQABAArAAQABAAEAAQAKwArAFAAKwArACsAKwArACsABAArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAUABQAFAAHgAeAB4AHgAeAB4AGwAeACsAKwArACsAKwAEAAQABAAEAAQAUABQAFAAUABQAFAAUABQACsAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAUAAEAAQABAAEAAQABAAEACsABAAEAAQAKwAEAAQABAAEACsAKwArACsAKwArACsABAAEACsAUABQAFAAKwArACsAKwArAFAAUAAEAAQAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAKwAOAFAAUABQAFAAUABQAFAAHgBQAAQABAAEAA4AUABQAFAAUABQAFAAUABQACsAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAKwArAAQAUAAEAAQABAAEAAQABAAEACsABAAEAAQAKwAEAAQABAAEACsAKwArACsAKwArACsABAAEACsAKwArACsAKwArACsAUAArAFAAUAAEAAQAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwBQAFAAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAFAABAAEAAQABAAEAAQABAArAAQABAAEACsABAAEAAQABABQAB4AKwArACsAKwBQAFAAUAAEAFAAUABQAFAAUABQAFAAUABQAFAABAAEACsAKwBLAEsASwBLAEsASwBLAEsASwBLAFAAUABQAFAAUABQAFAAUABQABoAUABQAFAAUABQAFAAKwAEAAQABAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQACsAUAArACsAUABQAFAAUABQAFAAUAArACsAKwAEACsAKwArACsABAAEAAQABAAEAAQAKwAEACsABAAEAAQABAAEAAQABAAEACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArAAQABAAeACsAKwArACsAKwArACsAKwArACsAKwArAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXAAqAFwAXAAqACoAKgAqACoAKgAqACsAKwArACsAGwBcAFwAXABcAFwAXABcACoAKgAqACoAKgAqACoAKgAeAEsASwBLAEsASwBLAEsASwBLAEsADQANACsAKwArACsAKwBcAFwAKwBcACsAXABcAFwAXABcACsAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACsAXAArAFwAXABcAFwAXABcAFwAXABcAFwAKgBcAFwAKgAqACoAKgAqACoAKgAqACoAXAArACsAXABcAFwAXABcACsAXAArACoAKgAqACoAKgAqACsAKwBLAEsASwBLAEsASwBLAEsASwBLACsAKwBcAFwAXABcAFAADgAOAA4ADgAeAA4ADgAJAA4ADgANAAkAEwATABMAEwATAAkAHgATAB4AHgAeAAQABAAeAB4AHgAeAB4AHgBLAEsASwBLAEsASwBLAEsASwBLAFAAUABQAFAAUABQAFAAUABQAFAADQAEAB4ABAAeAAQAFgARABYAEQAEAAQAUABQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQADQAEAAQABAAEAAQADQAEAAQAUABQAFAAUABQAAQABAAEAAQABAAEAAQABAAEAAQABAArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAArAA0ADQAeAB4AHgAeAB4AHgAEAB4AHgAeAB4AHgAeACsAHgAeAA4ADgANAA4AHgAeAB4AHgAeAAkACQArACsAKwArACsAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgBcAEsASwBLAEsASwBLAEsASwBLAEsADQANAB4AHgAeAB4AXABcAFwAXABcAFwAKgAqACoAKgBcAFwAXABcACoAKgAqAFwAKgAqACoAXABcACoAKgAqACoAKgAqACoAXABcAFwAKgAqACoAKgBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACoAKgAqACoAKgAqACoAKgAqACoAKgAqAFwAKgBLAEsASwBLAEsASwBLAEsASwBLACoAKgAqACoAKgAqAFAAUABQAFAAUABQACsAUAArACsAKwArACsAUAArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgBQAFAAUABQAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAUAArACsAUABQAFAAUABQAFAAUAArAFAAKwBQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAKwArAFAAUABQAFAAUABQAFAAKwBQACsAUABQAFAAUAArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsABAAEAAQAHgANAB4AHgAeAB4AHgAeAB4AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUAArACsADQBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAANAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAWABEAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAA0ADQANAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAAQABAAEACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAANAA0AKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUAArAAQABAArACsAKwArACsAKwArACsAKwArACsAKwBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqAA0ADQAVAFwADQAeAA0AGwBcACoAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwAeAB4AEwATAA0ADQAOAB4AEwATAB4ABAAEAAQACQArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUAAEAAQAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQAUAArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAArACsAKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArACsAHgArACsAKwATABMASwBLAEsASwBLAEsASwBLAEsASwBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXAArACsAXABcAFwAXABcACsAKwArACsAKwArACsAKwArACsAKwBcAFwAXABcAFwAXABcAFwAXABcAFwAXAArACsAKwArAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAXAArACsAKwAqACoAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAArACsAHgAeAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcACoAKgAqACoAKgAqACoAKgAqACoAKwAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKwArAAQASwBLAEsASwBLAEsASwBLAEsASwArACsAKwArACsAKwBLAEsASwBLAEsASwBLAEsASwBLACsAKwArACsAKwArACoAKgAqACoAKgAqACoAXAAqACoAKgAqACoAKgArACsABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsABAAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABABQAFAAUABQAFAAUABQACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwANAA0AHgANAA0ADQANAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQABAAEAAQABAAEAAQAHgAeAB4AHgAeAB4AHgAeAB4AKwArACsABAAEAAQAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABABQAFAASwBLAEsASwBLAEsASwBLAEsASwBQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwAeAB4AHgAeAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArAA0ADQANAA0ADQBLAEsASwBLAEsASwBLAEsASwBLACsAKwArAFAAUABQAEsASwBLAEsASwBLAEsASwBLAEsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAA0ADQBQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUAAeAB4AHgAeAB4AHgAeAB4AKwArACsAKwArACsAKwArAAQABAAEAB4ABAAEAAQABAAEAAQABAAEAAQABAAEAAQABABQAFAAUABQAAQAUABQAFAAUABQAFAABABQAFAABAAEAAQAUAArACsAKwArACsABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsABAAEAAQABAAEAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwArAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAKwBQACsAUAArAFAAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACsAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArAB4AHgAeAB4AHgAeAB4AHgBQAB4AHgAeAFAAUABQACsAHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAUABQACsAKwAeAB4AHgAeAB4AHgArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwArAFAAUABQACsAHgAeAB4AHgAeAB4AHgAOAB4AKwANAA0ADQANAA0ADQANAAkADQANAA0ACAAEAAsABAAEAA0ACQANAA0ADAAdAB0AHgAXABcAFgAXABcAFwAWABcAHQAdAB4AHgAUABQAFAANAAEAAQAEAAQABAAEAAQACQAaABoAGgAaABoAGgAaABoAHgAXABcAHQAVABUAHgAeAB4AHgAeAB4AGAAWABEAFQAVABUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ADQAeAA0ADQANAA0AHgANAA0ADQAHAB4AHgAeAB4AKwAEAAQABAAEAAQABAAEAAQABAAEAFAAUAArACsATwBQAFAAUABQAFAAHgAeAB4AFgARAE8AUABPAE8ATwBPAFAAUABQAFAAUAAeAB4AHgAWABEAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArABsAGwAbABsAGwAbABsAGgAbABsAGwAbABsAGwAbABsAGwAbABsAGwAbABsAGgAbABsAGwAbABoAGwAbABoAGwAbABsAGwAbABsAGwAbABsAGwAbABsAGwAbABsAGwAbAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAHgAeAFAAGgAeAB0AHgBQAB4AGgAeAB4AHgAeAB4AHgAeAB4AHgBPAB4AUAAbAB4AHgBQAFAAUABQAFAAHgAeAB4AHQAdAB4AUAAeAFAAHgBQAB4AUABPAFAAUAAeAB4AHgAeAB4AHgAeAFAAUABQAFAAUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAFAAHgBQAFAAUABQAE8ATwBQAFAAUABQAFAATwBQAFAATwBQAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAFAAUABQAFAATwBPAE8ATwBPAE8ATwBPAE8ATwBQAFAAUABQAFAAUABQAFAAUAAeAB4AUABQAFAAUABPAB4AHgArACsAKwArAB0AHQAdAB0AHQAdAB0AHQAdAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHgAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB4AHQAdAB4AHgAeAB0AHQAeAB4AHQAeAB4AHgAdAB4AHQAbABsAHgAdAB4AHgAeAB4AHQAeAB4AHQAdAB0AHQAeAB4AHQAeAB0AHgAdAB0AHQAdAB0AHQAeAB0AHgAeAB4AHgAeAB0AHQAdAB0AHgAeAB4AHgAdAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB4AHgAeAB0AHgAeAB4AHgAeAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB0AHgAeAB0AHQAdAB0AHgAeAB0AHQAeAB4AHQAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHQAeAB4AHQAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHQAeAB4AHgAdAB4AHgAeAB4AHgAeAB4AHQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AFAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeABYAEQAWABEAHgAeAB4AHgAeAB4AHQAeAB4AHgAeAB4AHgAeACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAWABEAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAFAAHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHgAeAB4AHgAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAeAB4AHQAdAB0AHQAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHQAeAB0AHQAdAB0AHQAdAB0AHgAeAB4AHgAeAB4AHgAeAB0AHQAeAB4AHQAdAB4AHgAeAB4AHQAdAB4AHgAeAB4AHQAdAB0AHgAeAB0AHgAeAB0AHQAdAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB0AHQAdAB4AHgAeAB4AHgAeAB4AHgAeAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAlAB4AHQAdAB4AHgAdAB4AHgAeAB4AHQAdAB4AHgAeAB4AJQAlAB0AHQAlAB4AJQAlACUAIAAlACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAeAB4AHgAeAB0AHgAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB0AHgAdAB0AHQAeAB0AJQAdAB0AHgAdAB0AHgAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHQAdAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAlACUAJQAlACUAJQAlACUAJQAdAB0AHQAdACUAHgAlACUAJQAdACUAJQAdAB0AHQAlACUAHQAdACUAHQAdACUAJQAlAB4AHQAeAB4AHgAeAB0AHQAlAB0AHQAdAB0AHQAdACUAJQAlACUAJQAdACUAJQAgACUAHQAdACUAJQAlACUAJQAlACUAJQAeAB4AHgAlACUAIAAgACAAIAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB0AHgAeAB4AFwAXABcAFwAXABcAHgATABMAJQAeAB4AHgAWABEAFgARABYAEQAWABEAFgARABYAEQAWABEATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeABYAEQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAWABEAFgARABYAEQAWABEAFgARAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AFgARABYAEQAWABEAFgARABYAEQAWABEAFgARABYAEQAWABEAFgARABYAEQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAWABEAFgARAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AFgARAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAdAB0AHQAdAB0AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AUABQAFAAUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAEAAQABAAeAB4AKwArACsAKwArABMADQANAA0AUAATAA0AUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAUAANACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXAA0ADQANAA0ADQANAA0ADQAeAA0AFgANAB4AHgAXABcAHgAeABcAFwAWABEAFgARABYAEQAWABEADQANAA0ADQATAFAADQANAB4ADQANAB4AHgAeAB4AHgAMAAwADQANAA0AHgANAA0AFgANAA0ADQANAA0ADQANAA0AHgANAB4ADQANAB4AHgAeACsAKwArACsAKwArACsAKwArACsAKwArACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAKwArACsAKwArACsAKwArACsAKwArACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAlACUAJQAlACUAJQAlACUAJQAlACUAJQArACsAKwArAA0AEQARACUAJQBHAFcAVwAWABEAFgARABYAEQAWABEAFgARACUAJQAWABEAFgARABYAEQAWABEAFQAWABEAEQAlAFcAVwBXAFcAVwBXAFcAVwBXAAQABAAEAAQABAAEACUAVwBXAFcAVwA2ACUAJQBXAFcAVwBHAEcAJQAlACUAKwBRAFcAUQBXAFEAVwBRAFcAUQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFEAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBRAFcAUQBXAFEAVwBXAFcAVwBXAFcAUQBXAFcAVwBXAFcAVwBRAFEAKwArAAQABAAVABUARwBHAFcAFQBRAFcAUQBXAFEAVwBRAFcAUQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFEAVwBRAFcAUQBXAFcAVwBXAFcAVwBRAFcAVwBXAFcAVwBXAFEAUQBXAFcAVwBXABUAUQBHAEcAVwArACsAKwArACsAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAKwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAKwAlACUAVwBXAFcAVwAlACUAJQAlACUAJQAlACUAJQAlACsAKwArACsAKwArACsAKwArACsAKwArAFEAUQBRAFEAUQBRAFEAUQBRAFEAUQBRAFEAUQBRAFEAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQArAFcAVwBXAFcAVwBXAFcAVwBXAFcAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQBPAE8ATwBPAE8ATwBPAE8AJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACUAJQAlAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAEcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAKwArACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAADQATAA0AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABLAEsASwBLAEsASwBLAEsASwBLAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAFAABAAEAAQABAAeAAQABAAEAAQABAAEAAQABAAEAAQAHgBQAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AUABQAAQABABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAeAA0ADQANAA0ADQArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AUAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAB4AHgAeAB4AHgAeAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAHgAeAB4AHgAeAB4AHgAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAeAB4AUABQAFAAUABQAFAAUABQAFAAUABQAAQAUABQAFAABABQAFAAUABQAAQAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAAeAB4AHgAeAAQAKwArACsAUABQAFAAUABQAFAAHgAeABoAHgArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAADgAOABMAEwArACsAKwArACsAKwArACsABAAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwANAA0ASwBLAEsASwBLAEsASwBLAEsASwArACsAKwArACsAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABABQAFAAUABQAFAAUAAeAB4AHgBQAA4AUABQAAQAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAA0ADQBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArACsAKwArACsAKwArACsAKwArAB4AWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYAFgAWABYACsAKwArAAQAHgAeAB4AHgAeAB4ADQANAA0AHgAeAB4AHgArAFAASwBLAEsASwBLAEsASwBLAEsASwArACsAKwArAB4AHgBcAFwAXABcAFwAKgBcAFwAXABcAFwAXABcAFwAXABcAEsASwBLAEsASwBLAEsASwBLAEsAXABcAFwAXABcACsAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwArAFAAUABQAAQAUABQAFAAUABQAFAAUABQAAQABAArACsASwBLAEsASwBLAEsASwBLAEsASwArACsAHgANAA0ADQBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAKgAqACoAXAAqACoAKgBcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXAAqAFwAKgAqACoAXABcACoAKgBcAFwAXABcAFwAKgAqAFwAKgBcACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFwAXABcACoAKgBQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAA0ADQBQAFAAUAAEAAQAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUAArACsAUABQAFAAUABQAFAAKwArAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQADQAEAAQAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAVABVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBUAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVAFUAVQBVACsAKwArACsAKwArACsAKwArACsAKwArAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAWQBZAFkAKwArACsAKwBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAWgBaAFoAKwArACsAKwAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYABgAGAAYAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACUAJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAJQAlACUAJQAlACUAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAKwArACsAKwArAFYABABWAFYAVgBWAFYAVgBWAFYAVgBWAB4AVgBWAFYAVgBWAFYAVgBWAFYAVgBWAFYAVgArAFYAVgBWAFYAVgArAFYAKwBWAFYAKwBWAFYAKwBWAFYAVgBWAFYAVgBWAFYAVgBWAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAEQAWAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUAAaAB4AKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAGAARABEAGAAYABMAEwAWABEAFAArACsAKwArACsAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACUAJQAlACUAJQAWABEAFgARABYAEQAWABEAFgARABYAEQAlACUAFgARACUAJQAlACUAJQAlACUAEQAlABEAKwAVABUAEwATACUAFgARABYAEQAWABEAJQAlACUAJQAlACUAJQAlACsAJQAbABoAJQArACsAKwArAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAAcAKwATACUAJQAbABoAJQAlABYAEQAlACUAEQAlABEAJQBXAFcAVwBXAFcAVwBXAFcAVwBXABUAFQAlACUAJQATACUAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXABYAJQARACUAJQAlAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwAWACUAEQAlABYAEQARABYAEQARABUAVwBRAFEAUQBRAFEAUQBRAFEAUQBRAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAEcARwArACsAVwBXAFcAVwBXAFcAKwArAFcAVwBXAFcAVwBXACsAKwBXAFcAVwBXAFcAVwArACsAVwBXAFcAKwArACsAGgAbACUAJQAlABsAGwArAB4AHgAeAB4AHgAeAB4AKwArACsAKwArACsAKwArACsAKwAEAAQABAAQAB0AKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsADQANAA0AKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArAB4AHgAeAB4AHgAeAB4AHgAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAHgAeAB4AKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAAQAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAA0AUABQAFAAUAArACsAKwArAFAAUABQAFAAUABQAFAAUAANAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwAeACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAKwArAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUAArACsAKwBQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwANAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAeAB4AUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUAArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArAA0AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAUABQAFAAUABQAAQABAAEACsABAAEACsAKwArACsAKwAEAAQABAAEAFAAUABQAFAAKwBQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAAQABAAEACsAKwArACsABABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAA0ADQANAA0ADQANAA0ADQAeACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAeAFAAUABQAFAAUABQAFAAUAAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAArACsAKwArAFAAUABQAFAAUAANAA0ADQANAA0ADQAUACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsADQANAA0ADQANAA0ADQBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAB4AHgAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAAQABAAEAAQAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUAArAAQABAANACsAKwBQAFAAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAAQABAAEAAQABAAEAAQABAAEAAQABABQAFAAUABQAB4AHgAeAB4AHgArACsAKwArACsAKwAEAAQABAAEAAQABAAEAA0ADQAeAB4AHgAeAB4AKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsABABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAQABAAEAAQABAAEAAQABAAEAAQABAAeAB4AHgANAA0ADQANACsAKwArACsAKwArACsAKwArACsAKwAeACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArACsAKwBLAEsASwBLAEsASwBLAEsASwBLACsAKwArACsAKwArAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEACsASwBLAEsASwBLAEsASwBLAEsASwANAA0ADQANAFAABAAEAFAAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAeAA4AUAArACsAKwArACsAKwArACsAKwAEAFAAUABQAFAADQANAB4ADQAEAAQABAAEAB4ABAAEAEsASwBLAEsASwBLAEsASwBLAEsAUAAOAFAADQANAA0AKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAANAA0AHgANAA0AHgAEACsAUABQAFAAUABQAFAAUAArAFAAKwBQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAA0AKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsABAAEAAQABAArAFAAUABQAFAAUABQAFAAUAArACsAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQACsAUABQAFAAUABQACsABAAEAFAABAAEAAQABAAEAAQABAArACsABAAEACsAKwAEAAQABAArACsAUAArACsAKwArACsAKwAEACsAKwArACsAKwBQAFAAUABQAFAABAAEACsAKwAEAAQABAAEAAQABAAEACsAKwArAAQABAAEAAQABAArACsAKwArACsAKwArACsAKwArACsABAAEAAQABAAEAAQABABQAFAAUABQAA0ADQANAA0AHgBLAEsASwBLAEsASwBLAEsASwBLAA0ADQArAB4ABABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAAQABAAEAFAAUAAeAFAAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAArACsABAAEAAQABAAEAAQABAAEAAQADgANAA0AEwATAB4AHgAeAA0ADQANAA0ADQANAA0ADQANAA0ADQANAA0ADQANAFAAUABQAFAABAAEACsAKwAEAA0ADQAeAFAAKwArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAFAAKwArACsAKwArACsAKwBLAEsASwBLAEsASwBLAEsASwBLACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAXABcAFwAKwArACoAKgAqACoAKgAqACoAKgAqACoAKgAqACoAKgAqACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwBcAFwADQANAA0AKgBQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAeACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwBQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAKwArAFAAKwArAFAAUABQAFAAUABQAFAAUAArAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQAKwAEAAQAKwArAAQABAAEAAQAUAAEAFAABAAEAA0ADQANACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAArACsABAAEAAQABAAEAAQABABQAA4AUAAEACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAABAAEAAQABAAEAAQABAAEAAQABABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAFAABAAEAAQABAAOAB4ADQANAA0ADQAOAB4ABAArACsAKwArACsAKwArACsAUAAEAAQABAAEAAQABAAEAAQABAAEAAQAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAA0ADQANAFAADgAOAA4ADQANACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAEAAQABAAEACsABAAEAAQABAAEAAQABAAEAFAADQANAA0ADQANACsAKwArACsAKwArACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwAOABMAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQACsAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAArACsAKwAEACsABAAEACsABAAEAAQABAAEAAQABABQAAQAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAUABQAFAAUABQAFAAKwBQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQAKwAEAAQAKwAEAAQABAAEAAQAUAArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAABAAEAAQABAAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAaABoAGgAaAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwArACsAKwArAA0AUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsADQANAA0ADQANACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAASABIAEgAQwBDAEMAUABQAFAAUABDAFAAUABQAEgAQwBIAEMAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAASABDAEMAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwAJAAkACQAJAAkACQAJABYAEQArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABIAEMAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwANAA0AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArAAQABAAEAAQABAANACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEAA0ADQANAB4AHgAeAB4AHgAeAFAAUABQAFAADQAeACsAKwArACsAKwArACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwArAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAANAA0AHgAeACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwAEAFAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArACsAKwArACsAKwAEAAQABAAEAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAARwBHABUARwAJACsAKwArACsAKwArACsAKwArACsAKwAEAAQAKwArACsAKwArACsAKwArACsAKwArACsAKwArAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACsAKwArACsAKwArACsAKwBXAFcAVwBXAFcAVwBXAFcAVwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUQBRAFEAKwArACsAKwArACsAKwArACsAKwArACsAKwBRAFEAUQBRACsAKwArACsAKwArACsAKwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUAArACsAHgAEAAQADQAEAAQABAAEACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwArAB4AHgAeAB4AHgAeAB4AKwArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAAQABAAEAAQABAAeAB4AHgAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAB4AHgAEAAQABAAEAAQABAAEAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQABAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4ABAAEAAQAHgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwArACsAKwArACsAKwArACsAKwArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwBQAFAAKwArAFAAKwArAFAAUAArACsAUABQAFAAUAArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACsAUAArAFAAUABQAFAAUABQAFAAKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwBQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAHgAeAFAAUABQAFAAUAArAFAAKwArACsAUABQAFAAUABQAFAAUAArAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAHgBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAUABQAFAAUABQAFAAUABQAFAAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAB4AHgAeAB4AHgAeAB4AHgAeACsAKwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAEsASwBLAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAeAB4AHgAeAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAeAB4AHgAeAB4AHgAeAB4ABAAeAB4AHgAeAB4AHgAeAB4AHgAeAAQAHgAeAA0ADQANAA0AHgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAEAAQABAAEAAQAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAAQABAAEAAQABAAEAAQAKwAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArAAQABAAEAAQABAAEAAQAKwAEAAQAKwAEAAQABAAEAAQAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwAEAAQABAAEAAQABAAEAFAAUABQAFAAUABQAFAAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwBQAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArABsAUABQAFAAUABQACsAKwBQAFAAUABQAFAAUABQAFAAUAAEAAQABAAEAAQABAAEACsAKwArACsAKwArACsAKwArAB4AHgAeAB4ABAAEAAQABAAEAAQABABQACsAKwArACsASwBLAEsASwBLAEsASwBLAEsASwArACsAKwArABYAFgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAGgBQAFAAUAAaAFAAUABQAFAAKwArACsAKwArACsAKwArACsAKwArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAeAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQACsAKwBQAFAAUABQACsAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwBQAFAAKwBQACsAKwBQACsAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAKwBQACsAUAArACsAKwArACsAKwBQACsAKwArACsAUAArAFAAKwBQACsAUABQAFAAKwBQAFAAKwBQACsAKwBQACsAUAArAFAAKwBQACsAUAArAFAAUAArAFAAKwArAFAAUABQAFAAKwBQAFAAUABQAFAAUABQACsAUABQAFAAUAArAFAAUABQAFAAKwBQACsAUABQAFAAUABQAFAAUABQAFAAUAArAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAArACsAKwArACsAUABQAFAAKwBQAFAAUABQAFAAKwBQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwAeAB4AKwArACsAKwArACsAKwArACsAKwArACsAKwArAE8ATwBPAE8ATwBPAE8ATwBPAE8ATwBPAE8AJQAlACUAHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHgAeAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB4AHgAeACUAJQAlAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAdAB0AHQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQApACkAKQApACkAKQApACkAKQApACkAKQApACkAKQApACkAKQApACkAKQApACkAKQApACkAJQAlACUAJQAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAeAB4AJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlAB4AHgAlACUAJQAlACUAHgAlACUAJQAlACUAIAAgACAAJQAlACAAJQAlACAAIAAgACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACEAIQAhACEAIQAlACUAIAAgACUAJQAgACAAIAAgACAAIAAgACAAIAAgACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAJQAlACUAIAAlACUAJQAlACAAIAAgACUAIAAgACAAJQAlACUAJQAlACUAJQAgACUAIAAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAHgAlAB4AJQAeACUAJQAlACUAJQAgACUAJQAlACUAHgAlAB4AHgAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlAB4AHgAeAB4AHgAeAB4AJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAIAAlACUAJQAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAJQAlACUAJQAgACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAHgAeAB4AHgAeAB4AHgAeACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAeAB4AHgAeAB4AHgAlACUAJQAlACUAJQAlACAAIAAgACUAJQAlACAAIAAgACAAIAAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeABcAFwAXABUAFQAVAB4AHgAeAB4AJQAlACUAIAAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAIAAgACUAJQAlACUAJQAlACUAJQAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AJQAlACUAJQAlACUAJQAlACUAJQAlACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeACUAJQAlACUAJQAlACUAJQAeAB4AHgAeAB4AHgAeAB4AHgAeACUAJQAlACUAJQAlAB4AHgAeAB4AHgAeAB4AHgAlACUAJQAlACUAJQAlACUAHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAgACUAJQAgACUAJQAlACUAJQAlACUAJQAgACAAIAAgACAAIAAgACAAJQAlACUAJQAlACUAIAAlACUAJQAlACUAJQAlACUAJQAgACAAIAAgACAAIAAgACAAIAAgACUAJQAgACAAIAAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAgACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACAAIAAlACAAIAAlACAAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAgACAAIAAlACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAJQAlAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AKwAeAB4AHgAeAB4AHgAeAB4AHgAeAB4AHgArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAEsASwBLAEsASwBLAEsASwBLAEsAKwArACsAKwArACsAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAKwArAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXACUAJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwAlACUAJQAlACUAJQAlACUAJQAlACUAVwBXACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQBXAFcAVwBXAFcAVwBXAFcAVwBXAFcAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAJQAlACUAKwAEACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArACsAKwArAA==";
        var LETTER_NUMBER_MODIFIER = 50;
        var BK = 1;
        var CR$1 = 2;
        var LF$1 = 3;
        var CM = 4;
        var NL = 5;
        var WJ = 7;
        var ZW = 8;
        var GL = 9;
        var SP = 10;
        var ZWJ$1 = 11;
        var B2 = 12;
        var BA = 13;
        var BB = 14;
        var HY = 15;
        var CB = 16;
        var CL = 17;
        var CP = 18;
        var EX = 19;
        var IN = 20;
        var NS = 21;
        var OP = 22;
        var QU = 23;
        var IS = 24;
        var NU = 25;
        var PO = 26;
        var PR = 27;
        var SY = 28;
        var AI = 29;
        var AL = 30;
        var CJ = 31;
        var EB = 32;
        var EM = 33;
        var H2 = 34;
        var H3 = 35;
        var HL = 36;
        var ID = 37;
        var JL = 38;
        var JV = 39;
        var JT = 40;
        var RI$1 = 41;
        var SA = 42;
        var XX = 43;
        var ea_OP = [9001, 65288];
        var BREAK_MANDATORY = "!";
        var BREAK_NOT_ALLOWED$1 = "\xD7";
        var BREAK_ALLOWED$1 = "\xF7";
        var UnicodeTrie$1 = createTrieFromBase64$1(base64$1);
        var ALPHABETICS = [AL, HL];
        var HARD_LINE_BREAKS = [BK, CR$1, LF$1, NL];
        var SPACE$1 = [SP, ZW];
        var PREFIX_POSTFIX = [PR, PO];
        var LINE_BREAKS = HARD_LINE_BREAKS.concat(SPACE$1);
        var KOREAN_SYLLABLE_BLOCK = [JL, JV, JT, H2, H3];
        var HYPHEN = [HY, BA];
        var codePointsToCharacterClasses = function(codePoints, lineBreak2) {
          if (lineBreak2 === void 0) {
            lineBreak2 = "strict";
          }
          var types = [];
          var indices = [];
          var categories = [];
          codePoints.forEach(function(codePoint, index) {
            var classType = UnicodeTrie$1.get(codePoint);
            if (classType > LETTER_NUMBER_MODIFIER) {
              categories.push(true);
              classType -= LETTER_NUMBER_MODIFIER;
            } else {
              categories.push(false);
            }
            if (["normal", "auto", "loose"].indexOf(lineBreak2) !== -1) {
              if ([8208, 8211, 12316, 12448].indexOf(codePoint) !== -1) {
                indices.push(index);
                return types.push(CB);
              }
            }
            if (classType === CM || classType === ZWJ$1) {
              if (index === 0) {
                indices.push(index);
                return types.push(AL);
              }
              var prev = types[index - 1];
              if (LINE_BREAKS.indexOf(prev) === -1) {
                indices.push(indices[index - 1]);
                return types.push(prev);
              }
              indices.push(index);
              return types.push(AL);
            }
            indices.push(index);
            if (classType === CJ) {
              return types.push(lineBreak2 === "strict" ? NS : ID);
            }
            if (classType === SA) {
              return types.push(AL);
            }
            if (classType === AI) {
              return types.push(AL);
            }
            if (classType === XX) {
              if (codePoint >= 131072 && codePoint <= 196605 || codePoint >= 196608 && codePoint <= 262141) {
                return types.push(ID);
              } else {
                return types.push(AL);
              }
            }
            types.push(classType);
          });
          return [indices, types, categories];
        };
        var isAdjacentWithSpaceIgnored = function(a2, b, currentIndex, classTypes) {
          var current = classTypes[currentIndex];
          if (Array.isArray(a2) ? a2.indexOf(current) !== -1 : a2 === current) {
            var i2 = currentIndex;
            while (i2 <= classTypes.length) {
              i2++;
              var next = classTypes[i2];
              if (next === b) {
                return true;
              }
              if (next !== SP) {
                break;
              }
            }
          }
          if (current === SP) {
            var i2 = currentIndex;
            while (i2 > 0) {
              i2--;
              var prev = classTypes[i2];
              if (Array.isArray(a2) ? a2.indexOf(prev) !== -1 : a2 === prev) {
                var n = currentIndex;
                while (n <= classTypes.length) {
                  n++;
                  var next = classTypes[n];
                  if (next === b) {
                    return true;
                  }
                  if (next !== SP) {
                    break;
                  }
                }
              }
              if (prev !== SP) {
                break;
              }
            }
          }
          return false;
        };
        var previousNonSpaceClassType = function(currentIndex, classTypes) {
          var i2 = currentIndex;
          while (i2 >= 0) {
            var type = classTypes[i2];
            if (type === SP) {
              i2--;
            } else {
              return type;
            }
          }
          return 0;
        };
        var _lineBreakAtIndex = function(codePoints, classTypes, indicies, index, forbiddenBreaks) {
          if (indicies[index] === 0) {
            return BREAK_NOT_ALLOWED$1;
          }
          var currentIndex = index - 1;
          if (Array.isArray(forbiddenBreaks) && forbiddenBreaks[currentIndex] === true) {
            return BREAK_NOT_ALLOWED$1;
          }
          var beforeIndex = currentIndex - 1;
          var afterIndex = currentIndex + 1;
          var current = classTypes[currentIndex];
          var before = beforeIndex >= 0 ? classTypes[beforeIndex] : 0;
          var next = classTypes[afterIndex];
          if (current === CR$1 && next === LF$1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (HARD_LINE_BREAKS.indexOf(current) !== -1) {
            return BREAK_MANDATORY;
          }
          if (HARD_LINE_BREAKS.indexOf(next) !== -1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (SPACE$1.indexOf(next) !== -1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (previousNonSpaceClassType(currentIndex, classTypes) === ZW) {
            return BREAK_ALLOWED$1;
          }
          if (UnicodeTrie$1.get(codePoints[currentIndex]) === ZWJ$1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if ((current === EB || current === EM) && UnicodeTrie$1.get(codePoints[afterIndex]) === ZWJ$1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (current === WJ || next === WJ) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (current === GL) {
            return BREAK_NOT_ALLOWED$1;
          }
          if ([SP, BA, HY].indexOf(current) === -1 && next === GL) {
            return BREAK_NOT_ALLOWED$1;
          }
          if ([CL, CP, EX, IS, SY].indexOf(next) !== -1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (previousNonSpaceClassType(currentIndex, classTypes) === OP) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (isAdjacentWithSpaceIgnored(QU, OP, currentIndex, classTypes)) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (isAdjacentWithSpaceIgnored([CL, CP], NS, currentIndex, classTypes)) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (isAdjacentWithSpaceIgnored(B2, B2, currentIndex, classTypes)) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (current === SP) {
            return BREAK_ALLOWED$1;
          }
          if (current === QU || next === QU) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (next === CB || current === CB) {
            return BREAK_ALLOWED$1;
          }
          if ([BA, HY, NS].indexOf(next) !== -1 || current === BB) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (before === HL && HYPHEN.indexOf(current) !== -1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (current === SY && next === HL) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (next === IN) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (ALPHABETICS.indexOf(next) !== -1 && current === NU || ALPHABETICS.indexOf(current) !== -1 && next === NU) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (current === PR && [ID, EB, EM].indexOf(next) !== -1 || [ID, EB, EM].indexOf(current) !== -1 && next === PO) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (ALPHABETICS.indexOf(current) !== -1 && PREFIX_POSTFIX.indexOf(next) !== -1 || PREFIX_POSTFIX.indexOf(current) !== -1 && ALPHABETICS.indexOf(next) !== -1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (
            // (PR | PO) × ( OP | HY )? NU
            [PR, PO].indexOf(current) !== -1 && (next === NU || [OP, HY].indexOf(next) !== -1 && classTypes[afterIndex + 1] === NU) || // ( OP | HY ) × NU
            [OP, HY].indexOf(current) !== -1 && next === NU || // NU ×	(NU | SY | IS)
            current === NU && [NU, SY, IS].indexOf(next) !== -1
          ) {
            return BREAK_NOT_ALLOWED$1;
          }
          if ([NU, SY, IS, CL, CP].indexOf(next) !== -1) {
            var prevIndex = currentIndex;
            while (prevIndex >= 0) {
              var type = classTypes[prevIndex];
              if (type === NU) {
                return BREAK_NOT_ALLOWED$1;
              } else if ([SY, IS].indexOf(type) !== -1) {
                prevIndex--;
              } else {
                break;
              }
            }
          }
          if ([PR, PO].indexOf(next) !== -1) {
            var prevIndex = [CL, CP].indexOf(current) !== -1 ? beforeIndex : currentIndex;
            while (prevIndex >= 0) {
              var type = classTypes[prevIndex];
              if (type === NU) {
                return BREAK_NOT_ALLOWED$1;
              } else if ([SY, IS].indexOf(type) !== -1) {
                prevIndex--;
              } else {
                break;
              }
            }
          }
          if (JL === current && [JL, JV, H2, H3].indexOf(next) !== -1 || [JV, H2].indexOf(current) !== -1 && [JV, JT].indexOf(next) !== -1 || [JT, H3].indexOf(current) !== -1 && next === JT) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (KOREAN_SYLLABLE_BLOCK.indexOf(current) !== -1 && [IN, PO].indexOf(next) !== -1 || KOREAN_SYLLABLE_BLOCK.indexOf(next) !== -1 && current === PR) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (ALPHABETICS.indexOf(current) !== -1 && ALPHABETICS.indexOf(next) !== -1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (current === IS && ALPHABETICS.indexOf(next) !== -1) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (ALPHABETICS.concat(NU).indexOf(current) !== -1 && next === OP && ea_OP.indexOf(codePoints[afterIndex]) === -1 || ALPHABETICS.concat(NU).indexOf(next) !== -1 && current === CP) {
            return BREAK_NOT_ALLOWED$1;
          }
          if (current === RI$1 && next === RI$1) {
            var i2 = indicies[currentIndex];
            var count = 1;
            while (i2 > 0) {
              i2--;
              if (classTypes[i2] === RI$1) {
                count++;
              } else {
                break;
              }
            }
            if (count % 2 !== 0) {
              return BREAK_NOT_ALLOWED$1;
            }
          }
          if (current === EB && next === EM) {
            return BREAK_NOT_ALLOWED$1;
          }
          return BREAK_ALLOWED$1;
        };
        var cssFormattedClasses = function(codePoints, options) {
          if (!options) {
            options = { lineBreak: "normal", wordBreak: "normal" };
          }
          var _a = codePointsToCharacterClasses(codePoints, options.lineBreak), indicies = _a[0], classTypes = _a[1], isLetterNumber = _a[2];
          if (options.wordBreak === "break-all" || options.wordBreak === "break-word") {
            classTypes = classTypes.map(function(type) {
              return [NU, AL, SA].indexOf(type) !== -1 ? ID : type;
            });
          }
          var forbiddenBreakpoints = options.wordBreak === "keep-all" ? isLetterNumber.map(function(letterNumber, i2) {
            return letterNumber && codePoints[i2] >= 19968 && codePoints[i2] <= 40959;
          }) : void 0;
          return [indicies, classTypes, forbiddenBreakpoints];
        };
        var Break = (
          /** @class */
          (function() {
            function Break2(codePoints, lineBreak2, start, end) {
              this.codePoints = codePoints;
              this.required = lineBreak2 === BREAK_MANDATORY;
              this.start = start;
              this.end = end;
            }
            Break2.prototype.slice = function() {
              return fromCodePoint$1.apply(void 0, this.codePoints.slice(this.start, this.end));
            };
            return Break2;
          })()
        );
        var LineBreaker = function(str, options) {
          var codePoints = toCodePoints$1(str);
          var _a = cssFormattedClasses(codePoints, options), indicies = _a[0], classTypes = _a[1], forbiddenBreakpoints = _a[2];
          var length = codePoints.length;
          var lastEnd = 0;
          var nextIndex = 0;
          return {
            next: function() {
              if (nextIndex >= length) {
                return { done: true, value: null };
              }
              var lineBreak2 = BREAK_NOT_ALLOWED$1;
              while (nextIndex < length && (lineBreak2 = _lineBreakAtIndex(codePoints, classTypes, indicies, ++nextIndex, forbiddenBreakpoints)) === BREAK_NOT_ALLOWED$1) {
              }
              if (lineBreak2 !== BREAK_NOT_ALLOWED$1 || nextIndex === length) {
                var value = new Break(codePoints, lineBreak2, lastEnd, nextIndex);
                lastEnd = nextIndex;
                return { value, done: false };
              }
              return { done: true, value: null };
            }
          };
        };
        var FLAG_UNRESTRICTED = 1 << 0;
        var FLAG_ID = 1 << 1;
        var FLAG_INTEGER = 1 << 2;
        var FLAG_NUMBER = 1 << 3;
        var LINE_FEED = 10;
        var SOLIDUS = 47;
        var REVERSE_SOLIDUS = 92;
        var CHARACTER_TABULATION = 9;
        var SPACE = 32;
        var QUOTATION_MARK = 34;
        var EQUALS_SIGN = 61;
        var NUMBER_SIGN = 35;
        var DOLLAR_SIGN = 36;
        var PERCENTAGE_SIGN = 37;
        var APOSTROPHE = 39;
        var LEFT_PARENTHESIS = 40;
        var RIGHT_PARENTHESIS = 41;
        var LOW_LINE = 95;
        var HYPHEN_MINUS = 45;
        var EXCLAMATION_MARK = 33;
        var LESS_THAN_SIGN = 60;
        var GREATER_THAN_SIGN = 62;
        var COMMERCIAL_AT = 64;
        var LEFT_SQUARE_BRACKET = 91;
        var RIGHT_SQUARE_BRACKET = 93;
        var CIRCUMFLEX_ACCENT = 61;
        var LEFT_CURLY_BRACKET = 123;
        var QUESTION_MARK = 63;
        var RIGHT_CURLY_BRACKET = 125;
        var VERTICAL_LINE = 124;
        var TILDE = 126;
        var CONTROL = 128;
        var REPLACEMENT_CHARACTER = 65533;
        var ASTERISK = 42;
        var PLUS_SIGN = 43;
        var COMMA = 44;
        var COLON = 58;
        var SEMICOLON = 59;
        var FULL_STOP = 46;
        var NULL = 0;
        var BACKSPACE = 8;
        var LINE_TABULATION = 11;
        var SHIFT_OUT = 14;
        var INFORMATION_SEPARATOR_ONE = 31;
        var DELETE = 127;
        var EOF = -1;
        var ZERO = 48;
        var a = 97;
        var e = 101;
        var f = 102;
        var u = 117;
        var z = 122;
        var A = 65;
        var E = 69;
        var F = 70;
        var U = 85;
        var Z = 90;
        var isDigit = function(codePoint) {
          return codePoint >= ZERO && codePoint <= 57;
        };
        var isSurrogateCodePoint = function(codePoint) {
          return codePoint >= 55296 && codePoint <= 57343;
        };
        var isHex = function(codePoint) {
          return isDigit(codePoint) || codePoint >= A && codePoint <= F || codePoint >= a && codePoint <= f;
        };
        var isLowerCaseLetter = function(codePoint) {
          return codePoint >= a && codePoint <= z;
        };
        var isUpperCaseLetter = function(codePoint) {
          return codePoint >= A && codePoint <= Z;
        };
        var isLetter = function(codePoint) {
          return isLowerCaseLetter(codePoint) || isUpperCaseLetter(codePoint);
        };
        var isNonASCIICodePoint = function(codePoint) {
          return codePoint >= CONTROL;
        };
        var isWhiteSpace = function(codePoint) {
          return codePoint === LINE_FEED || codePoint === CHARACTER_TABULATION || codePoint === SPACE;
        };
        var isNameStartCodePoint = function(codePoint) {
          return isLetter(codePoint) || isNonASCIICodePoint(codePoint) || codePoint === LOW_LINE;
        };
        var isNameCodePoint = function(codePoint) {
          return isNameStartCodePoint(codePoint) || isDigit(codePoint) || codePoint === HYPHEN_MINUS;
        };
        var isNonPrintableCodePoint = function(codePoint) {
          return codePoint >= NULL && codePoint <= BACKSPACE || codePoint === LINE_TABULATION || codePoint >= SHIFT_OUT && codePoint <= INFORMATION_SEPARATOR_ONE || codePoint === DELETE;
        };
        var isValidEscape = function(c1, c2) {
          if (c1 !== REVERSE_SOLIDUS) {
            return false;
          }
          return c2 !== LINE_FEED;
        };
        var isIdentifierStart = function(c1, c2, c3) {
          if (c1 === HYPHEN_MINUS) {
            return isNameStartCodePoint(c2) || isValidEscape(c2, c3);
          } else if (isNameStartCodePoint(c1)) {
            return true;
          } else if (c1 === REVERSE_SOLIDUS && isValidEscape(c1, c2)) {
            return true;
          }
          return false;
        };
        var isNumberStart = function(c1, c2, c3) {
          if (c1 === PLUS_SIGN || c1 === HYPHEN_MINUS) {
            if (isDigit(c2)) {
              return true;
            }
            return c2 === FULL_STOP && isDigit(c3);
          }
          if (c1 === FULL_STOP) {
            return isDigit(c2);
          }
          return isDigit(c1);
        };
        var stringToNumber = function(codePoints) {
          var c = 0;
          var sign = 1;
          if (codePoints[c] === PLUS_SIGN || codePoints[c] === HYPHEN_MINUS) {
            if (codePoints[c] === HYPHEN_MINUS) {
              sign = -1;
            }
            c++;
          }
          var integers = [];
          while (isDigit(codePoints[c])) {
            integers.push(codePoints[c++]);
          }
          var int = integers.length ? parseInt(fromCodePoint$1.apply(void 0, integers), 10) : 0;
          if (codePoints[c] === FULL_STOP) {
            c++;
          }
          var fraction = [];
          while (isDigit(codePoints[c])) {
            fraction.push(codePoints[c++]);
          }
          var fracd = fraction.length;
          var frac = fracd ? parseInt(fromCodePoint$1.apply(void 0, fraction), 10) : 0;
          if (codePoints[c] === E || codePoints[c] === e) {
            c++;
          }
          var expsign = 1;
          if (codePoints[c] === PLUS_SIGN || codePoints[c] === HYPHEN_MINUS) {
            if (codePoints[c] === HYPHEN_MINUS) {
              expsign = -1;
            }
            c++;
          }
          var exponent = [];
          while (isDigit(codePoints[c])) {
            exponent.push(codePoints[c++]);
          }
          var exp = exponent.length ? parseInt(fromCodePoint$1.apply(void 0, exponent), 10) : 0;
          return sign * (int + frac * Math.pow(10, -fracd)) * Math.pow(10, expsign * exp);
        };
        var LEFT_PARENTHESIS_TOKEN = {
          type: 2
          /* LEFT_PARENTHESIS_TOKEN */
        };
        var RIGHT_PARENTHESIS_TOKEN = {
          type: 3
          /* RIGHT_PARENTHESIS_TOKEN */
        };
        var COMMA_TOKEN = {
          type: 4
          /* COMMA_TOKEN */
        };
        var SUFFIX_MATCH_TOKEN = {
          type: 13
          /* SUFFIX_MATCH_TOKEN */
        };
        var PREFIX_MATCH_TOKEN = {
          type: 8
          /* PREFIX_MATCH_TOKEN */
        };
        var COLUMN_TOKEN = {
          type: 21
          /* COLUMN_TOKEN */
        };
        var DASH_MATCH_TOKEN = {
          type: 9
          /* DASH_MATCH_TOKEN */
        };
        var INCLUDE_MATCH_TOKEN = {
          type: 10
          /* INCLUDE_MATCH_TOKEN */
        };
        var LEFT_CURLY_BRACKET_TOKEN = {
          type: 11
          /* LEFT_CURLY_BRACKET_TOKEN */
        };
        var RIGHT_CURLY_BRACKET_TOKEN = {
          type: 12
          /* RIGHT_CURLY_BRACKET_TOKEN */
        };
        var SUBSTRING_MATCH_TOKEN = {
          type: 14
          /* SUBSTRING_MATCH_TOKEN */
        };
        var BAD_URL_TOKEN = {
          type: 23
          /* BAD_URL_TOKEN */
        };
        var BAD_STRING_TOKEN = {
          type: 1
          /* BAD_STRING_TOKEN */
        };
        var CDO_TOKEN = {
          type: 25
          /* CDO_TOKEN */
        };
        var CDC_TOKEN = {
          type: 24
          /* CDC_TOKEN */
        };
        var COLON_TOKEN = {
          type: 26
          /* COLON_TOKEN */
        };
        var SEMICOLON_TOKEN = {
          type: 27
          /* SEMICOLON_TOKEN */
        };
        var LEFT_SQUARE_BRACKET_TOKEN = {
          type: 28
          /* LEFT_SQUARE_BRACKET_TOKEN */
        };
        var RIGHT_SQUARE_BRACKET_TOKEN = {
          type: 29
          /* RIGHT_SQUARE_BRACKET_TOKEN */
        };
        var WHITESPACE_TOKEN = {
          type: 31
          /* WHITESPACE_TOKEN */
        };
        var EOF_TOKEN = {
          type: 32
          /* EOF_TOKEN */
        };
        var Tokenizer = (
          /** @class */
          (function() {
            function Tokenizer2() {
              this._value = [];
            }
            Tokenizer2.prototype.write = function(chunk) {
              this._value = this._value.concat(toCodePoints$1(chunk));
            };
            Tokenizer2.prototype.read = function() {
              var tokens = [];
              var token = this.consumeToken();
              while (token !== EOF_TOKEN) {
                tokens.push(token);
                token = this.consumeToken();
              }
              return tokens;
            };
            Tokenizer2.prototype.consumeToken = function() {
              var codePoint = this.consumeCodePoint();
              switch (codePoint) {
                case QUOTATION_MARK:
                  return this.consumeStringToken(QUOTATION_MARK);
                case NUMBER_SIGN:
                  var c1 = this.peekCodePoint(0);
                  var c2 = this.peekCodePoint(1);
                  var c3 = this.peekCodePoint(2);
                  if (isNameCodePoint(c1) || isValidEscape(c2, c3)) {
                    var flags = isIdentifierStart(c1, c2, c3) ? FLAG_ID : FLAG_UNRESTRICTED;
                    var value = this.consumeName();
                    return { type: 5, value, flags };
                  }
                  break;
                case DOLLAR_SIGN:
                  if (this.peekCodePoint(0) === EQUALS_SIGN) {
                    this.consumeCodePoint();
                    return SUFFIX_MATCH_TOKEN;
                  }
                  break;
                case APOSTROPHE:
                  return this.consumeStringToken(APOSTROPHE);
                case LEFT_PARENTHESIS:
                  return LEFT_PARENTHESIS_TOKEN;
                case RIGHT_PARENTHESIS:
                  return RIGHT_PARENTHESIS_TOKEN;
                case ASTERISK:
                  if (this.peekCodePoint(0) === EQUALS_SIGN) {
                    this.consumeCodePoint();
                    return SUBSTRING_MATCH_TOKEN;
                  }
                  break;
                case PLUS_SIGN:
                  if (isNumberStart(codePoint, this.peekCodePoint(0), this.peekCodePoint(1))) {
                    this.reconsumeCodePoint(codePoint);
                    return this.consumeNumericToken();
                  }
                  break;
                case COMMA:
                  return COMMA_TOKEN;
                case HYPHEN_MINUS:
                  var e1 = codePoint;
                  var e2 = this.peekCodePoint(0);
                  var e3 = this.peekCodePoint(1);
                  if (isNumberStart(e1, e2, e3)) {
                    this.reconsumeCodePoint(codePoint);
                    return this.consumeNumericToken();
                  }
                  if (isIdentifierStart(e1, e2, e3)) {
                    this.reconsumeCodePoint(codePoint);
                    return this.consumeIdentLikeToken();
                  }
                  if (e2 === HYPHEN_MINUS && e3 === GREATER_THAN_SIGN) {
                    this.consumeCodePoint();
                    this.consumeCodePoint();
                    return CDC_TOKEN;
                  }
                  break;
                case FULL_STOP:
                  if (isNumberStart(codePoint, this.peekCodePoint(0), this.peekCodePoint(1))) {
                    this.reconsumeCodePoint(codePoint);
                    return this.consumeNumericToken();
                  }
                  break;
                case SOLIDUS:
                  if (this.peekCodePoint(0) === ASTERISK) {
                    this.consumeCodePoint();
                    while (true) {
                      var c = this.consumeCodePoint();
                      if (c === ASTERISK) {
                        c = this.consumeCodePoint();
                        if (c === SOLIDUS) {
                          return this.consumeToken();
                        }
                      }
                      if (c === EOF) {
                        return this.consumeToken();
                      }
                    }
                  }
                  break;
                case COLON:
                  return COLON_TOKEN;
                case SEMICOLON:
                  return SEMICOLON_TOKEN;
                case LESS_THAN_SIGN:
                  if (this.peekCodePoint(0) === EXCLAMATION_MARK && this.peekCodePoint(1) === HYPHEN_MINUS && this.peekCodePoint(2) === HYPHEN_MINUS) {
                    this.consumeCodePoint();
                    this.consumeCodePoint();
                    return CDO_TOKEN;
                  }
                  break;
                case COMMERCIAL_AT:
                  var a1 = this.peekCodePoint(0);
                  var a2 = this.peekCodePoint(1);
                  var a3 = this.peekCodePoint(2);
                  if (isIdentifierStart(a1, a2, a3)) {
                    var value = this.consumeName();
                    return { type: 7, value };
                  }
                  break;
                case LEFT_SQUARE_BRACKET:
                  return LEFT_SQUARE_BRACKET_TOKEN;
                case REVERSE_SOLIDUS:
                  if (isValidEscape(codePoint, this.peekCodePoint(0))) {
                    this.reconsumeCodePoint(codePoint);
                    return this.consumeIdentLikeToken();
                  }
                  break;
                case RIGHT_SQUARE_BRACKET:
                  return RIGHT_SQUARE_BRACKET_TOKEN;
                case CIRCUMFLEX_ACCENT:
                  if (this.peekCodePoint(0) === EQUALS_SIGN) {
                    this.consumeCodePoint();
                    return PREFIX_MATCH_TOKEN;
                  }
                  break;
                case LEFT_CURLY_BRACKET:
                  return LEFT_CURLY_BRACKET_TOKEN;
                case RIGHT_CURLY_BRACKET:
                  return RIGHT_CURLY_BRACKET_TOKEN;
                case u:
                case U:
                  var u1 = this.peekCodePoint(0);
                  var u2 = this.peekCodePoint(1);
                  if (u1 === PLUS_SIGN && (isHex(u2) || u2 === QUESTION_MARK)) {
                    this.consumeCodePoint();
                    this.consumeUnicodeRangeToken();
                  }
                  this.reconsumeCodePoint(codePoint);
                  return this.consumeIdentLikeToken();
                case VERTICAL_LINE:
                  if (this.peekCodePoint(0) === EQUALS_SIGN) {
                    this.consumeCodePoint();
                    return DASH_MATCH_TOKEN;
                  }
                  if (this.peekCodePoint(0) === VERTICAL_LINE) {
                    this.consumeCodePoint();
                    return COLUMN_TOKEN;
                  }
                  break;
                case TILDE:
                  if (this.peekCodePoint(0) === EQUALS_SIGN) {
                    this.consumeCodePoint();
                    return INCLUDE_MATCH_TOKEN;
                  }
                  break;
                case EOF:
                  return EOF_TOKEN;
              }
              if (isWhiteSpace(codePoint)) {
                this.consumeWhiteSpace();
                return WHITESPACE_TOKEN;
              }
              if (isDigit(codePoint)) {
                this.reconsumeCodePoint(codePoint);
                return this.consumeNumericToken();
              }
              if (isNameStartCodePoint(codePoint)) {
                this.reconsumeCodePoint(codePoint);
                return this.consumeIdentLikeToken();
              }
              return { type: 6, value: fromCodePoint$1(codePoint) };
            };
            Tokenizer2.prototype.consumeCodePoint = function() {
              var value = this._value.shift();
              return typeof value === "undefined" ? -1 : value;
            };
            Tokenizer2.prototype.reconsumeCodePoint = function(codePoint) {
              this._value.unshift(codePoint);
            };
            Tokenizer2.prototype.peekCodePoint = function(delta) {
              if (delta >= this._value.length) {
                return -1;
              }
              return this._value[delta];
            };
            Tokenizer2.prototype.consumeUnicodeRangeToken = function() {
              var digits = [];
              var codePoint = this.consumeCodePoint();
              while (isHex(codePoint) && digits.length < 6) {
                digits.push(codePoint);
                codePoint = this.consumeCodePoint();
              }
              var questionMarks = false;
              while (codePoint === QUESTION_MARK && digits.length < 6) {
                digits.push(codePoint);
                codePoint = this.consumeCodePoint();
                questionMarks = true;
              }
              if (questionMarks) {
                var start_1 = parseInt(fromCodePoint$1.apply(void 0, digits.map(function(digit) {
                  return digit === QUESTION_MARK ? ZERO : digit;
                })), 16);
                var end = parseInt(fromCodePoint$1.apply(void 0, digits.map(function(digit) {
                  return digit === QUESTION_MARK ? F : digit;
                })), 16);
                return { type: 30, start: start_1, end };
              }
              var start = parseInt(fromCodePoint$1.apply(void 0, digits), 16);
              if (this.peekCodePoint(0) === HYPHEN_MINUS && isHex(this.peekCodePoint(1))) {
                this.consumeCodePoint();
                codePoint = this.consumeCodePoint();
                var endDigits = [];
                while (isHex(codePoint) && endDigits.length < 6) {
                  endDigits.push(codePoint);
                  codePoint = this.consumeCodePoint();
                }
                var end = parseInt(fromCodePoint$1.apply(void 0, endDigits), 16);
                return { type: 30, start, end };
              } else {
                return { type: 30, start, end: start };
              }
            };
            Tokenizer2.prototype.consumeIdentLikeToken = function() {
              var value = this.consumeName();
              if (value.toLowerCase() === "url" && this.peekCodePoint(0) === LEFT_PARENTHESIS) {
                this.consumeCodePoint();
                return this.consumeUrlToken();
              } else if (this.peekCodePoint(0) === LEFT_PARENTHESIS) {
                this.consumeCodePoint();
                return { type: 19, value };
              }
              return { type: 20, value };
            };
            Tokenizer2.prototype.consumeUrlToken = function() {
              var value = [];
              this.consumeWhiteSpace();
              if (this.peekCodePoint(0) === EOF) {
                return { type: 22, value: "" };
              }
              var next = this.peekCodePoint(0);
              if (next === APOSTROPHE || next === QUOTATION_MARK) {
                var stringToken = this.consumeStringToken(this.consumeCodePoint());
                if (stringToken.type === 0) {
                  this.consumeWhiteSpace();
                  if (this.peekCodePoint(0) === EOF || this.peekCodePoint(0) === RIGHT_PARENTHESIS) {
                    this.consumeCodePoint();
                    return { type: 22, value: stringToken.value };
                  }
                }
                this.consumeBadUrlRemnants();
                return BAD_URL_TOKEN;
              }
              while (true) {
                var codePoint = this.consumeCodePoint();
                if (codePoint === EOF || codePoint === RIGHT_PARENTHESIS) {
                  return { type: 22, value: fromCodePoint$1.apply(void 0, value) };
                } else if (isWhiteSpace(codePoint)) {
                  this.consumeWhiteSpace();
                  if (this.peekCodePoint(0) === EOF || this.peekCodePoint(0) === RIGHT_PARENTHESIS) {
                    this.consumeCodePoint();
                    return { type: 22, value: fromCodePoint$1.apply(void 0, value) };
                  }
                  this.consumeBadUrlRemnants();
                  return BAD_URL_TOKEN;
                } else if (codePoint === QUOTATION_MARK || codePoint === APOSTROPHE || codePoint === LEFT_PARENTHESIS || isNonPrintableCodePoint(codePoint)) {
                  this.consumeBadUrlRemnants();
                  return BAD_URL_TOKEN;
                } else if (codePoint === REVERSE_SOLIDUS) {
                  if (isValidEscape(codePoint, this.peekCodePoint(0))) {
                    value.push(this.consumeEscapedCodePoint());
                  } else {
                    this.consumeBadUrlRemnants();
                    return BAD_URL_TOKEN;
                  }
                } else {
                  value.push(codePoint);
                }
              }
            };
            Tokenizer2.prototype.consumeWhiteSpace = function() {
              while (isWhiteSpace(this.peekCodePoint(0))) {
                this.consumeCodePoint();
              }
            };
            Tokenizer2.prototype.consumeBadUrlRemnants = function() {
              while (true) {
                var codePoint = this.consumeCodePoint();
                if (codePoint === RIGHT_PARENTHESIS || codePoint === EOF) {
                  return;
                }
                if (isValidEscape(codePoint, this.peekCodePoint(0))) {
                  this.consumeEscapedCodePoint();
                }
              }
            };
            Tokenizer2.prototype.consumeStringSlice = function(count) {
              var SLICE_STACK_SIZE = 5e4;
              var value = "";
              while (count > 0) {
                var amount = Math.min(SLICE_STACK_SIZE, count);
                value += fromCodePoint$1.apply(void 0, this._value.splice(0, amount));
                count -= amount;
              }
              this._value.shift();
              return value;
            };
            Tokenizer2.prototype.consumeStringToken = function(endingCodePoint) {
              var value = "";
              var i2 = 0;
              do {
                var codePoint = this._value[i2];
                if (codePoint === EOF || codePoint === void 0 || codePoint === endingCodePoint) {
                  value += this.consumeStringSlice(i2);
                  return { type: 0, value };
                }
                if (codePoint === LINE_FEED) {
                  this._value.splice(0, i2);
                  return BAD_STRING_TOKEN;
                }
                if (codePoint === REVERSE_SOLIDUS) {
                  var next = this._value[i2 + 1];
                  if (next !== EOF && next !== void 0) {
                    if (next === LINE_FEED) {
                      value += this.consumeStringSlice(i2);
                      i2 = -1;
                      this._value.shift();
                    } else if (isValidEscape(codePoint, next)) {
                      value += this.consumeStringSlice(i2);
                      value += fromCodePoint$1(this.consumeEscapedCodePoint());
                      i2 = -1;
                    }
                  }
                }
                i2++;
              } while (true);
            };
            Tokenizer2.prototype.consumeNumber = function() {
              var repr = [];
              var type = FLAG_INTEGER;
              var c1 = this.peekCodePoint(0);
              if (c1 === PLUS_SIGN || c1 === HYPHEN_MINUS) {
                repr.push(this.consumeCodePoint());
              }
              while (isDigit(this.peekCodePoint(0))) {
                repr.push(this.consumeCodePoint());
              }
              c1 = this.peekCodePoint(0);
              var c2 = this.peekCodePoint(1);
              if (c1 === FULL_STOP && isDigit(c2)) {
                repr.push(this.consumeCodePoint(), this.consumeCodePoint());
                type = FLAG_NUMBER;
                while (isDigit(this.peekCodePoint(0))) {
                  repr.push(this.consumeCodePoint());
                }
              }
              c1 = this.peekCodePoint(0);
              c2 = this.peekCodePoint(1);
              var c3 = this.peekCodePoint(2);
              if ((c1 === E || c1 === e) && ((c2 === PLUS_SIGN || c2 === HYPHEN_MINUS) && isDigit(c3) || isDigit(c2))) {
                repr.push(this.consumeCodePoint(), this.consumeCodePoint());
                type = FLAG_NUMBER;
                while (isDigit(this.peekCodePoint(0))) {
                  repr.push(this.consumeCodePoint());
                }
              }
              return [stringToNumber(repr), type];
            };
            Tokenizer2.prototype.consumeNumericToken = function() {
              var _a = this.consumeNumber(), number = _a[0], flags = _a[1];
              var c1 = this.peekCodePoint(0);
              var c2 = this.peekCodePoint(1);
              var c3 = this.peekCodePoint(2);
              if (isIdentifierStart(c1, c2, c3)) {
                var unit = this.consumeName();
                return { type: 15, number, flags, unit };
              }
              if (c1 === PERCENTAGE_SIGN) {
                this.consumeCodePoint();
                return { type: 16, number, flags };
              }
              return { type: 17, number, flags };
            };
            Tokenizer2.prototype.consumeEscapedCodePoint = function() {
              var codePoint = this.consumeCodePoint();
              if (isHex(codePoint)) {
                var hex = fromCodePoint$1(codePoint);
                while (isHex(this.peekCodePoint(0)) && hex.length < 6) {
                  hex += fromCodePoint$1(this.consumeCodePoint());
                }
                if (isWhiteSpace(this.peekCodePoint(0))) {
                  this.consumeCodePoint();
                }
                var hexCodePoint = parseInt(hex, 16);
                if (hexCodePoint === 0 || isSurrogateCodePoint(hexCodePoint) || hexCodePoint > 1114111) {
                  return REPLACEMENT_CHARACTER;
                }
                return hexCodePoint;
              }
              if (codePoint === EOF) {
                return REPLACEMENT_CHARACTER;
              }
              return codePoint;
            };
            Tokenizer2.prototype.consumeName = function() {
              var result = "";
              while (true) {
                var codePoint = this.consumeCodePoint();
                if (isNameCodePoint(codePoint)) {
                  result += fromCodePoint$1(codePoint);
                } else if (isValidEscape(codePoint, this.peekCodePoint(0))) {
                  result += fromCodePoint$1(this.consumeEscapedCodePoint());
                } else {
                  this.reconsumeCodePoint(codePoint);
                  return result;
                }
              }
            };
            return Tokenizer2;
          })()
        );
        var Parser = (
          /** @class */
          (function() {
            function Parser2(tokens) {
              this._tokens = tokens;
            }
            Parser2.create = function(value) {
              var tokenizer = new Tokenizer();
              tokenizer.write(value);
              return new Parser2(tokenizer.read());
            };
            Parser2.parseValue = function(value) {
              return Parser2.create(value).parseComponentValue();
            };
            Parser2.parseValues = function(value) {
              return Parser2.create(value).parseComponentValues();
            };
            Parser2.prototype.parseComponentValue = function() {
              var token = this.consumeToken();
              while (token.type === 31) {
                token = this.consumeToken();
              }
              if (token.type === 32) {
                throw new SyntaxError("Error parsing CSS component value, unexpected EOF");
              }
              this.reconsumeToken(token);
              var value = this.consumeComponentValue();
              do {
                token = this.consumeToken();
              } while (token.type === 31);
              if (token.type === 32) {
                return value;
              }
              throw new SyntaxError("Error parsing CSS component value, multiple values found when expecting only one");
            };
            Parser2.prototype.parseComponentValues = function() {
              var values = [];
              while (true) {
                var value = this.consumeComponentValue();
                if (value.type === 32) {
                  return values;
                }
                values.push(value);
                values.push();
              }
            };
            Parser2.prototype.consumeComponentValue = function() {
              var token = this.consumeToken();
              switch (token.type) {
                case 11:
                case 28:
                case 2:
                  return this.consumeSimpleBlock(token.type);
                case 19:
                  return this.consumeFunction(token);
              }
              return token;
            };
            Parser2.prototype.consumeSimpleBlock = function(type) {
              var block = { type, values: [] };
              var token = this.consumeToken();
              while (true) {
                if (token.type === 32 || isEndingTokenFor(token, type)) {
                  return block;
                }
                this.reconsumeToken(token);
                block.values.push(this.consumeComponentValue());
                token = this.consumeToken();
              }
            };
            Parser2.prototype.consumeFunction = function(functionToken) {
              var cssFunction = {
                name: functionToken.value,
                values: [],
                type: 18
                /* FUNCTION */
              };
              while (true) {
                var token = this.consumeToken();
                if (token.type === 32 || token.type === 3) {
                  return cssFunction;
                }
                this.reconsumeToken(token);
                cssFunction.values.push(this.consumeComponentValue());
              }
            };
            Parser2.prototype.consumeToken = function() {
              var token = this._tokens.shift();
              return typeof token === "undefined" ? EOF_TOKEN : token;
            };
            Parser2.prototype.reconsumeToken = function(token) {
              this._tokens.unshift(token);
            };
            return Parser2;
          })()
        );
        var isDimensionToken = function(token) {
          return token.type === 15;
        };
        var isNumberToken = function(token) {
          return token.type === 17;
        };
        var isIdentToken = function(token) {
          return token.type === 20;
        };
        var isStringToken = function(token) {
          return token.type === 0;
        };
        var isIdentWithValue = function(token, value) {
          return isIdentToken(token) && token.value === value;
        };
        var nonWhiteSpace = function(token) {
          return token.type !== 31;
        };
        var nonFunctionArgSeparator = function(token) {
          return token.type !== 31 && token.type !== 4;
        };
        var parseFunctionArgs = function(tokens) {
          var args = [];
          var arg = [];
          tokens.forEach(function(token) {
            if (token.type === 4) {
              if (arg.length === 0) {
                throw new Error("Error parsing function args, zero tokens for arg");
              }
              args.push(arg);
              arg = [];
              return;
            }
            if (token.type !== 31) {
              arg.push(token);
            }
          });
          if (arg.length) {
            args.push(arg);
          }
          return args;
        };
        var isEndingTokenFor = function(token, type) {
          if (type === 11 && token.type === 12) {
            return true;
          }
          if (type === 28 && token.type === 29) {
            return true;
          }
          return type === 2 && token.type === 3;
        };
        var isLength = function(token) {
          return token.type === 17 || token.type === 15;
        };
        var isLengthPercentage = function(token) {
          return token.type === 16 || isLength(token);
        };
        var parseLengthPercentageTuple = function(tokens) {
          return tokens.length > 1 ? [tokens[0], tokens[1]] : [tokens[0]];
        };
        var ZERO_LENGTH = {
          type: 17,
          number: 0,
          flags: FLAG_INTEGER
        };
        var FIFTY_PERCENT = {
          type: 16,
          number: 50,
          flags: FLAG_INTEGER
        };
        var HUNDRED_PERCENT = {
          type: 16,
          number: 100,
          flags: FLAG_INTEGER
        };
        var getAbsoluteValueForTuple = function(tuple, width, height) {
          var x = tuple[0], y = tuple[1];
          return [getAbsoluteValue(x, width), getAbsoluteValue(typeof y !== "undefined" ? y : x, height)];
        };
        var getAbsoluteValue = function(token, parent) {
          if (token.type === 16) {
            return token.number / 100 * parent;
          }
          if (isDimensionToken(token)) {
            switch (token.unit) {
              case "rem":
              case "em":
                return 16 * token.number;
              // TODO use correct font-size
              case "px":
              default:
                return token.number;
            }
          }
          return token.number;
        };
        var DEG = "deg";
        var GRAD = "grad";
        var RAD = "rad";
        var TURN = "turn";
        var angle = {
          name: "angle",
          parse: function(_context, value) {
            if (value.type === 15) {
              switch (value.unit) {
                case DEG:
                  return Math.PI * value.number / 180;
                case GRAD:
                  return Math.PI / 200 * value.number;
                case RAD:
                  return value.number;
                case TURN:
                  return Math.PI * 2 * value.number;
              }
            }
            throw new Error("Unsupported angle type");
          }
        };
        var isAngle = function(value) {
          if (value.type === 15) {
            if (value.unit === DEG || value.unit === GRAD || value.unit === RAD || value.unit === TURN) {
              return true;
            }
          }
          return false;
        };
        var parseNamedSide = function(tokens) {
          var sideOrCorner = tokens.filter(isIdentToken).map(function(ident) {
            return ident.value;
          }).join(" ");
          switch (sideOrCorner) {
            case "to bottom right":
            case "to right bottom":
            case "left top":
            case "top left":
              return [ZERO_LENGTH, ZERO_LENGTH];
            case "to top":
            case "bottom":
              return deg(0);
            case "to bottom left":
            case "to left bottom":
            case "right top":
            case "top right":
              return [ZERO_LENGTH, HUNDRED_PERCENT];
            case "to right":
            case "left":
              return deg(90);
            case "to top left":
            case "to left top":
            case "right bottom":
            case "bottom right":
              return [HUNDRED_PERCENT, HUNDRED_PERCENT];
            case "to bottom":
            case "top":
              return deg(180);
            case "to top right":
            case "to right top":
            case "left bottom":
            case "bottom left":
              return [HUNDRED_PERCENT, ZERO_LENGTH];
            case "to left":
            case "right":
              return deg(270);
          }
          return 0;
        };
        var deg = function(deg2) {
          return Math.PI * deg2 / 180;
        };
        var color$1 = {
          name: "color",
          parse: function(context, value) {
            if (value.type === 18) {
              var colorFunction = SUPPORTED_COLOR_FUNCTIONS[value.name];
              if (typeof colorFunction === "undefined") {
                throw new Error('Attempting to parse an unsupported color function "' + value.name + '"');
              }
              return colorFunction(context, value.values);
            }
            if (value.type === 5) {
              if (value.value.length === 3) {
                var r = value.value.substring(0, 1);
                var g = value.value.substring(1, 2);
                var b = value.value.substring(2, 3);
                return pack(parseInt(r + r, 16), parseInt(g + g, 16), parseInt(b + b, 16), 1);
              }
              if (value.value.length === 4) {
                var r = value.value.substring(0, 1);
                var g = value.value.substring(1, 2);
                var b = value.value.substring(2, 3);
                var a2 = value.value.substring(3, 4);
                return pack(parseInt(r + r, 16), parseInt(g + g, 16), parseInt(b + b, 16), parseInt(a2 + a2, 16) / 255);
              }
              if (value.value.length === 6) {
                var r = value.value.substring(0, 2);
                var g = value.value.substring(2, 4);
                var b = value.value.substring(4, 6);
                return pack(parseInt(r, 16), parseInt(g, 16), parseInt(b, 16), 1);
              }
              if (value.value.length === 8) {
                var r = value.value.substring(0, 2);
                var g = value.value.substring(2, 4);
                var b = value.value.substring(4, 6);
                var a2 = value.value.substring(6, 8);
                return pack(parseInt(r, 16), parseInt(g, 16), parseInt(b, 16), parseInt(a2, 16) / 255);
              }
            }
            if (value.type === 20) {
              var namedColor = COLORS[value.value.toUpperCase()];
              if (typeof namedColor !== "undefined") {
                return namedColor;
              }
            }
            return COLORS.TRANSPARENT;
          }
        };
        var isTransparent = function(color2) {
          return (255 & color2) === 0;
        };
        var asString = function(color2) {
          var alpha = 255 & color2;
          var blue = 255 & color2 >> 8;
          var green = 255 & color2 >> 16;
          var red = 255 & color2 >> 24;
          return alpha < 255 ? "rgba(" + red + "," + green + "," + blue + "," + alpha / 255 + ")" : "rgb(" + red + "," + green + "," + blue + ")";
        };
        var pack = function(r, g, b, a2) {
          return (r << 24 | g << 16 | b << 8 | Math.round(a2 * 255) << 0) >>> 0;
        };
        var getTokenColorValue = function(token, i2) {
          if (token.type === 17) {
            return token.number;
          }
          if (token.type === 16) {
            var max = i2 === 3 ? 1 : 255;
            return i2 === 3 ? token.number / 100 * max : Math.round(token.number / 100 * max);
          }
          return 0;
        };
        var rgb = function(_context, args) {
          var tokens = args.filter(nonFunctionArgSeparator);
          if (tokens.length === 3) {
            var _a = tokens.map(getTokenColorValue), r = _a[0], g = _a[1], b = _a[2];
            return pack(r, g, b, 1);
          }
          if (tokens.length === 4) {
            var _b = tokens.map(getTokenColorValue), r = _b[0], g = _b[1], b = _b[2], a2 = _b[3];
            return pack(r, g, b, a2);
          }
          return 0;
        };
        function hue2rgb(t1, t2, hue) {
          if (hue < 0) {
            hue += 1;
          }
          if (hue >= 1) {
            hue -= 1;
          }
          if (hue < 1 / 6) {
            return (t2 - t1) * hue * 6 + t1;
          } else if (hue < 1 / 2) {
            return t2;
          } else if (hue < 2 / 3) {
            return (t2 - t1) * 6 * (2 / 3 - hue) + t1;
          } else {
            return t1;
          }
        }
        var hsl = function(context, args) {
          var tokens = args.filter(nonFunctionArgSeparator);
          var hue = tokens[0], saturation = tokens[1], lightness = tokens[2], alpha = tokens[3];
          var h = (hue.type === 17 ? deg(hue.number) : angle.parse(context, hue)) / (Math.PI * 2);
          var s = isLengthPercentage(saturation) ? saturation.number / 100 : 0;
          var l = isLengthPercentage(lightness) ? lightness.number / 100 : 0;
          var a2 = typeof alpha !== "undefined" && isLengthPercentage(alpha) ? getAbsoluteValue(alpha, 1) : 1;
          if (s === 0) {
            return pack(l * 255, l * 255, l * 255, 1);
          }
          var t2 = l <= 0.5 ? l * (s + 1) : l + s - l * s;
          var t1 = l * 2 - t2;
          var r = hue2rgb(t1, t2, h + 1 / 3);
          var g = hue2rgb(t1, t2, h);
          var b = hue2rgb(t1, t2, h - 1 / 3);
          return pack(r * 255, g * 255, b * 255, a2);
        };
        var SUPPORTED_COLOR_FUNCTIONS = {
          hsl,
          hsla: hsl,
          rgb,
          rgba: rgb
        };
        var parseColor = function(context, value) {
          return color$1.parse(context, Parser.create(value).parseComponentValue());
        };
        var COLORS = {
          ALICEBLUE: 4042850303,
          ANTIQUEWHITE: 4209760255,
          AQUA: 16777215,
          AQUAMARINE: 2147472639,
          AZURE: 4043309055,
          BEIGE: 4126530815,
          BISQUE: 4293182719,
          BLACK: 255,
          BLANCHEDALMOND: 4293643775,
          BLUE: 65535,
          BLUEVIOLET: 2318131967,
          BROWN: 2771004159,
          BURLYWOOD: 3736635391,
          CADETBLUE: 1604231423,
          CHARTREUSE: 2147418367,
          CHOCOLATE: 3530104575,
          CORAL: 4286533887,
          CORNFLOWERBLUE: 1687547391,
          CORNSILK: 4294499583,
          CRIMSON: 3692313855,
          CYAN: 16777215,
          DARKBLUE: 35839,
          DARKCYAN: 9145343,
          DARKGOLDENROD: 3095837695,
          DARKGRAY: 2846468607,
          DARKGREEN: 6553855,
          DARKGREY: 2846468607,
          DARKKHAKI: 3182914559,
          DARKMAGENTA: 2332068863,
          DARKOLIVEGREEN: 1433087999,
          DARKORANGE: 4287365375,
          DARKORCHID: 2570243327,
          DARKRED: 2332033279,
          DARKSALMON: 3918953215,
          DARKSEAGREEN: 2411499519,
          DARKSLATEBLUE: 1211993087,
          DARKSLATEGRAY: 793726975,
          DARKSLATEGREY: 793726975,
          DARKTURQUOISE: 13554175,
          DARKVIOLET: 2483082239,
          DEEPPINK: 4279538687,
          DEEPSKYBLUE: 12582911,
          DIMGRAY: 1768516095,
          DIMGREY: 1768516095,
          DODGERBLUE: 512819199,
          FIREBRICK: 2988581631,
          FLORALWHITE: 4294635775,
          FORESTGREEN: 579543807,
          FUCHSIA: 4278255615,
          GAINSBORO: 3705462015,
          GHOSTWHITE: 4177068031,
          GOLD: 4292280575,
          GOLDENROD: 3668254975,
          GRAY: 2155905279,
          GREEN: 8388863,
          GREENYELLOW: 2919182335,
          GREY: 2155905279,
          HONEYDEW: 4043305215,
          HOTPINK: 4285117695,
          INDIANRED: 3445382399,
          INDIGO: 1258324735,
          IVORY: 4294963455,
          KHAKI: 4041641215,
          LAVENDER: 3873897215,
          LAVENDERBLUSH: 4293981695,
          LAWNGREEN: 2096890111,
          LEMONCHIFFON: 4294626815,
          LIGHTBLUE: 2916673279,
          LIGHTCORAL: 4034953471,
          LIGHTCYAN: 3774873599,
          LIGHTGOLDENRODYELLOW: 4210742015,
          LIGHTGRAY: 3553874943,
          LIGHTGREEN: 2431553791,
          LIGHTGREY: 3553874943,
          LIGHTPINK: 4290167295,
          LIGHTSALMON: 4288707327,
          LIGHTSEAGREEN: 548580095,
          LIGHTSKYBLUE: 2278488831,
          LIGHTSLATEGRAY: 2005441023,
          LIGHTSLATEGREY: 2005441023,
          LIGHTSTEELBLUE: 2965692159,
          LIGHTYELLOW: 4294959359,
          LIME: 16711935,
          LIMEGREEN: 852308735,
          LINEN: 4210091775,
          MAGENTA: 4278255615,
          MAROON: 2147483903,
          MEDIUMAQUAMARINE: 1724754687,
          MEDIUMBLUE: 52735,
          MEDIUMORCHID: 3126187007,
          MEDIUMPURPLE: 2473647103,
          MEDIUMSEAGREEN: 1018393087,
          MEDIUMSLATEBLUE: 2070474495,
          MEDIUMSPRINGGREEN: 16423679,
          MEDIUMTURQUOISE: 1221709055,
          MEDIUMVIOLETRED: 3340076543,
          MIDNIGHTBLUE: 421097727,
          MINTCREAM: 4127193855,
          MISTYROSE: 4293190143,
          MOCCASIN: 4293178879,
          NAVAJOWHITE: 4292783615,
          NAVY: 33023,
          OLDLACE: 4260751103,
          OLIVE: 2155872511,
          OLIVEDRAB: 1804477439,
          ORANGE: 4289003775,
          ORANGERED: 4282712319,
          ORCHID: 3664828159,
          PALEGOLDENROD: 4008225535,
          PALEGREEN: 2566625535,
          PALETURQUOISE: 2951671551,
          PALEVIOLETRED: 3681588223,
          PAPAYAWHIP: 4293907967,
          PEACHPUFF: 4292524543,
          PERU: 3448061951,
          PINK: 4290825215,
          PLUM: 3718307327,
          POWDERBLUE: 2967529215,
          PURPLE: 2147516671,
          REBECCAPURPLE: 1714657791,
          RED: 4278190335,
          ROSYBROWN: 3163525119,
          ROYALBLUE: 1097458175,
          SADDLEBROWN: 2336560127,
          SALMON: 4202722047,
          SANDYBROWN: 4104413439,
          SEAGREEN: 780883967,
          SEASHELL: 4294307583,
          SIENNA: 2689740287,
          SILVER: 3233857791,
          SKYBLUE: 2278484991,
          SLATEBLUE: 1784335871,
          SLATEGRAY: 1887473919,
          SLATEGREY: 1887473919,
          SNOW: 4294638335,
          SPRINGGREEN: 16744447,
          STEELBLUE: 1182971135,
          TAN: 3535047935,
          TEAL: 8421631,
          THISTLE: 3636451583,
          TOMATO: 4284696575,
          TRANSPARENT: 0,
          TURQUOISE: 1088475391,
          VIOLET: 4001558271,
          WHEAT: 4125012991,
          WHITE: 4294967295,
          WHITESMOKE: 4126537215,
          YELLOW: 4294902015,
          YELLOWGREEN: 2597139199
        };
        var backgroundClip = {
          name: "background-clip",
          initialValue: "border-box",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            return tokens.map(function(token) {
              if (isIdentToken(token)) {
                switch (token.value) {
                  case "padding-box":
                    return 1;
                  case "content-box":
                    return 2;
                }
              }
              return 0;
            });
          }
        };
        var backgroundColor = {
          name: "background-color",
          initialValue: "transparent",
          prefix: false,
          type: 3,
          format: "color"
        };
        var parseColorStop = function(context, args) {
          var color2 = color$1.parse(context, args[0]);
          var stop = args[1];
          return stop && isLengthPercentage(stop) ? { color: color2, stop } : { color: color2, stop: null };
        };
        var processColorStops = function(stops, lineLength) {
          var first = stops[0];
          var last = stops[stops.length - 1];
          if (first.stop === null) {
            first.stop = ZERO_LENGTH;
          }
          if (last.stop === null) {
            last.stop = HUNDRED_PERCENT;
          }
          var processStops = [];
          var previous = 0;
          for (var i2 = 0; i2 < stops.length; i2++) {
            var stop_1 = stops[i2].stop;
            if (stop_1 !== null) {
              var absoluteValue = getAbsoluteValue(stop_1, lineLength);
              if (absoluteValue > previous) {
                processStops.push(absoluteValue);
              } else {
                processStops.push(previous);
              }
              previous = absoluteValue;
            } else {
              processStops.push(null);
            }
          }
          var gapBegin = null;
          for (var i2 = 0; i2 < processStops.length; i2++) {
            var stop_2 = processStops[i2];
            if (stop_2 === null) {
              if (gapBegin === null) {
                gapBegin = i2;
              }
            } else if (gapBegin !== null) {
              var gapLength = i2 - gapBegin;
              var beforeGap = processStops[gapBegin - 1];
              var gapValue = (stop_2 - beforeGap) / (gapLength + 1);
              for (var g = 1; g <= gapLength; g++) {
                processStops[gapBegin + g - 1] = gapValue * g;
              }
              gapBegin = null;
            }
          }
          return stops.map(function(_a, i3) {
            var color2 = _a.color;
            return { color: color2, stop: Math.max(Math.min(1, processStops[i3] / lineLength), 0) };
          });
        };
        var getAngleFromCorner = function(corner, width, height) {
          var centerX = width / 2;
          var centerY = height / 2;
          var x = getAbsoluteValue(corner[0], width) - centerX;
          var y = centerY - getAbsoluteValue(corner[1], height);
          return (Math.atan2(y, x) + Math.PI * 2) % (Math.PI * 2);
        };
        var calculateGradientDirection = function(angle2, width, height) {
          var radian = typeof angle2 === "number" ? angle2 : getAngleFromCorner(angle2, width, height);
          var lineLength = Math.abs(width * Math.sin(radian)) + Math.abs(height * Math.cos(radian));
          var halfWidth = width / 2;
          var halfHeight = height / 2;
          var halfLineLength = lineLength / 2;
          var yDiff = Math.sin(radian - Math.PI / 2) * halfLineLength;
          var xDiff = Math.cos(radian - Math.PI / 2) * halfLineLength;
          return [lineLength, halfWidth - xDiff, halfWidth + xDiff, halfHeight - yDiff, halfHeight + yDiff];
        };
        var distance = function(a2, b) {
          return Math.sqrt(a2 * a2 + b * b);
        };
        var findCorner = function(width, height, x, y, closest) {
          var corners = [
            [0, 0],
            [0, height],
            [width, 0],
            [width, height]
          ];
          return corners.reduce(function(stat, corner) {
            var cx = corner[0], cy = corner[1];
            var d = distance(x - cx, y - cy);
            if (closest ? d < stat.optimumDistance : d > stat.optimumDistance) {
              return {
                optimumCorner: corner,
                optimumDistance: d
              };
            }
            return stat;
          }, {
            optimumDistance: closest ? Infinity : -Infinity,
            optimumCorner: null
          }).optimumCorner;
        };
        var calculateRadius = function(gradient, x, y, width, height) {
          var rx = 0;
          var ry = 0;
          switch (gradient.size) {
            case 0:
              if (gradient.shape === 0) {
                rx = ry = Math.min(Math.abs(x), Math.abs(x - width), Math.abs(y), Math.abs(y - height));
              } else if (gradient.shape === 1) {
                rx = Math.min(Math.abs(x), Math.abs(x - width));
                ry = Math.min(Math.abs(y), Math.abs(y - height));
              }
              break;
            case 2:
              if (gradient.shape === 0) {
                rx = ry = Math.min(distance(x, y), distance(x, y - height), distance(x - width, y), distance(x - width, y - height));
              } else if (gradient.shape === 1) {
                var c = Math.min(Math.abs(y), Math.abs(y - height)) / Math.min(Math.abs(x), Math.abs(x - width));
                var _a = findCorner(width, height, x, y, true), cx = _a[0], cy = _a[1];
                rx = distance(cx - x, (cy - y) / c);
                ry = c * rx;
              }
              break;
            case 1:
              if (gradient.shape === 0) {
                rx = ry = Math.max(Math.abs(x), Math.abs(x - width), Math.abs(y), Math.abs(y - height));
              } else if (gradient.shape === 1) {
                rx = Math.max(Math.abs(x), Math.abs(x - width));
                ry = Math.max(Math.abs(y), Math.abs(y - height));
              }
              break;
            case 3:
              if (gradient.shape === 0) {
                rx = ry = Math.max(distance(x, y), distance(x, y - height), distance(x - width, y), distance(x - width, y - height));
              } else if (gradient.shape === 1) {
                var c = Math.max(Math.abs(y), Math.abs(y - height)) / Math.max(Math.abs(x), Math.abs(x - width));
                var _b = findCorner(width, height, x, y, false), cx = _b[0], cy = _b[1];
                rx = distance(cx - x, (cy - y) / c);
                ry = c * rx;
              }
              break;
          }
          if (Array.isArray(gradient.size)) {
            rx = getAbsoluteValue(gradient.size[0], width);
            ry = gradient.size.length === 2 ? getAbsoluteValue(gradient.size[1], height) : rx;
          }
          return [rx, ry];
        };
        var linearGradient = function(context, tokens) {
          var angle$1 = deg(180);
          var stops = [];
          parseFunctionArgs(tokens).forEach(function(arg, i2) {
            if (i2 === 0) {
              var firstToken = arg[0];
              if (firstToken.type === 20 && firstToken.value === "to") {
                angle$1 = parseNamedSide(arg);
                return;
              } else if (isAngle(firstToken)) {
                angle$1 = angle.parse(context, firstToken);
                return;
              }
            }
            var colorStop = parseColorStop(context, arg);
            stops.push(colorStop);
          });
          return {
            angle: angle$1,
            stops,
            type: 1
            /* LINEAR_GRADIENT */
          };
        };
        var prefixLinearGradient = function(context, tokens) {
          var angle$1 = deg(180);
          var stops = [];
          parseFunctionArgs(tokens).forEach(function(arg, i2) {
            if (i2 === 0) {
              var firstToken = arg[0];
              if (firstToken.type === 20 && ["top", "left", "right", "bottom"].indexOf(firstToken.value) !== -1) {
                angle$1 = parseNamedSide(arg);
                return;
              } else if (isAngle(firstToken)) {
                angle$1 = (angle.parse(context, firstToken) + deg(270)) % deg(360);
                return;
              }
            }
            var colorStop = parseColorStop(context, arg);
            stops.push(colorStop);
          });
          return {
            angle: angle$1,
            stops,
            type: 1
            /* LINEAR_GRADIENT */
          };
        };
        var webkitGradient = function(context, tokens) {
          var angle2 = deg(180);
          var stops = [];
          var type = 1;
          var shape = 0;
          var size = 3;
          var position2 = [];
          parseFunctionArgs(tokens).forEach(function(arg, i2) {
            var firstToken = arg[0];
            if (i2 === 0) {
              if (isIdentToken(firstToken) && firstToken.value === "linear") {
                type = 1;
                return;
              } else if (isIdentToken(firstToken) && firstToken.value === "radial") {
                type = 2;
                return;
              }
            }
            if (firstToken.type === 18) {
              if (firstToken.name === "from") {
                var color2 = color$1.parse(context, firstToken.values[0]);
                stops.push({ stop: ZERO_LENGTH, color: color2 });
              } else if (firstToken.name === "to") {
                var color2 = color$1.parse(context, firstToken.values[0]);
                stops.push({ stop: HUNDRED_PERCENT, color: color2 });
              } else if (firstToken.name === "color-stop") {
                var values = firstToken.values.filter(nonFunctionArgSeparator);
                if (values.length === 2) {
                  var color2 = color$1.parse(context, values[1]);
                  var stop_1 = values[0];
                  if (isNumberToken(stop_1)) {
                    stops.push({
                      stop: { type: 16, number: stop_1.number * 100, flags: stop_1.flags },
                      color: color2
                    });
                  }
                }
              }
            }
          });
          return type === 1 ? {
            angle: (angle2 + deg(180)) % deg(360),
            stops,
            type
          } : { size, shape, stops, position: position2, type };
        };
        var CLOSEST_SIDE = "closest-side";
        var FARTHEST_SIDE = "farthest-side";
        var CLOSEST_CORNER = "closest-corner";
        var FARTHEST_CORNER = "farthest-corner";
        var CIRCLE = "circle";
        var ELLIPSE = "ellipse";
        var COVER = "cover";
        var CONTAIN = "contain";
        var radialGradient = function(context, tokens) {
          var shape = 0;
          var size = 3;
          var stops = [];
          var position2 = [];
          parseFunctionArgs(tokens).forEach(function(arg, i2) {
            var isColorStop = true;
            if (i2 === 0) {
              var isAtPosition_1 = false;
              isColorStop = arg.reduce(function(acc, token) {
                if (isAtPosition_1) {
                  if (isIdentToken(token)) {
                    switch (token.value) {
                      case "center":
                        position2.push(FIFTY_PERCENT);
                        return acc;
                      case "top":
                      case "left":
                        position2.push(ZERO_LENGTH);
                        return acc;
                      case "right":
                      case "bottom":
                        position2.push(HUNDRED_PERCENT);
                        return acc;
                    }
                  } else if (isLengthPercentage(token) || isLength(token)) {
                    position2.push(token);
                  }
                } else if (isIdentToken(token)) {
                  switch (token.value) {
                    case CIRCLE:
                      shape = 0;
                      return false;
                    case ELLIPSE:
                      shape = 1;
                      return false;
                    case "at":
                      isAtPosition_1 = true;
                      return false;
                    case CLOSEST_SIDE:
                      size = 0;
                      return false;
                    case COVER:
                    case FARTHEST_SIDE:
                      size = 1;
                      return false;
                    case CONTAIN:
                    case CLOSEST_CORNER:
                      size = 2;
                      return false;
                    case FARTHEST_CORNER:
                      size = 3;
                      return false;
                  }
                } else if (isLength(token) || isLengthPercentage(token)) {
                  if (!Array.isArray(size)) {
                    size = [];
                  }
                  size.push(token);
                  return false;
                }
                return acc;
              }, isColorStop);
            }
            if (isColorStop) {
              var colorStop = parseColorStop(context, arg);
              stops.push(colorStop);
            }
          });
          return {
            size,
            shape,
            stops,
            position: position2,
            type: 2
            /* RADIAL_GRADIENT */
          };
        };
        var prefixRadialGradient = function(context, tokens) {
          var shape = 0;
          var size = 3;
          var stops = [];
          var position2 = [];
          parseFunctionArgs(tokens).forEach(function(arg, i2) {
            var isColorStop = true;
            if (i2 === 0) {
              isColorStop = arg.reduce(function(acc, token) {
                if (isIdentToken(token)) {
                  switch (token.value) {
                    case "center":
                      position2.push(FIFTY_PERCENT);
                      return false;
                    case "top":
                    case "left":
                      position2.push(ZERO_LENGTH);
                      return false;
                    case "right":
                    case "bottom":
                      position2.push(HUNDRED_PERCENT);
                      return false;
                  }
                } else if (isLengthPercentage(token) || isLength(token)) {
                  position2.push(token);
                  return false;
                }
                return acc;
              }, isColorStop);
            } else if (i2 === 1) {
              isColorStop = arg.reduce(function(acc, token) {
                if (isIdentToken(token)) {
                  switch (token.value) {
                    case CIRCLE:
                      shape = 0;
                      return false;
                    case ELLIPSE:
                      shape = 1;
                      return false;
                    case CONTAIN:
                    case CLOSEST_SIDE:
                      size = 0;
                      return false;
                    case FARTHEST_SIDE:
                      size = 1;
                      return false;
                    case CLOSEST_CORNER:
                      size = 2;
                      return false;
                    case COVER:
                    case FARTHEST_CORNER:
                      size = 3;
                      return false;
                  }
                } else if (isLength(token) || isLengthPercentage(token)) {
                  if (!Array.isArray(size)) {
                    size = [];
                  }
                  size.push(token);
                  return false;
                }
                return acc;
              }, isColorStop);
            }
            if (isColorStop) {
              var colorStop = parseColorStop(context, arg);
              stops.push(colorStop);
            }
          });
          return {
            size,
            shape,
            stops,
            position: position2,
            type: 2
            /* RADIAL_GRADIENT */
          };
        };
        var isLinearGradient = function(background) {
          return background.type === 1;
        };
        var isRadialGradient = function(background) {
          return background.type === 2;
        };
        var image = {
          name: "image",
          parse: function(context, value) {
            if (value.type === 22) {
              var image_1 = {
                url: value.value,
                type: 0
                /* URL */
              };
              context.cache.addImage(value.value);
              return image_1;
            }
            if (value.type === 18) {
              var imageFunction = SUPPORTED_IMAGE_FUNCTIONS[value.name];
              if (typeof imageFunction === "undefined") {
                throw new Error('Attempting to parse an unsupported image function "' + value.name + '"');
              }
              return imageFunction(context, value.values);
            }
            throw new Error("Unsupported image type " + value.type);
          }
        };
        function isSupportedImage(value) {
          return !(value.type === 20 && value.value === "none") && (value.type !== 18 || !!SUPPORTED_IMAGE_FUNCTIONS[value.name]);
        }
        var SUPPORTED_IMAGE_FUNCTIONS = {
          "linear-gradient": linearGradient,
          "-moz-linear-gradient": prefixLinearGradient,
          "-ms-linear-gradient": prefixLinearGradient,
          "-o-linear-gradient": prefixLinearGradient,
          "-webkit-linear-gradient": prefixLinearGradient,
          "radial-gradient": radialGradient,
          "-moz-radial-gradient": prefixRadialGradient,
          "-ms-radial-gradient": prefixRadialGradient,
          "-o-radial-gradient": prefixRadialGradient,
          "-webkit-radial-gradient": prefixRadialGradient,
          "-webkit-gradient": webkitGradient
        };
        var backgroundImage = {
          name: "background-image",
          initialValue: "none",
          type: 1,
          prefix: false,
          parse: function(context, tokens) {
            if (tokens.length === 0) {
              return [];
            }
            var first = tokens[0];
            if (first.type === 20 && first.value === "none") {
              return [];
            }
            return tokens.filter(function(value) {
              return nonFunctionArgSeparator(value) && isSupportedImage(value);
            }).map(function(value) {
              return image.parse(context, value);
            });
          }
        };
        var backgroundOrigin = {
          name: "background-origin",
          initialValue: "border-box",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            return tokens.map(function(token) {
              if (isIdentToken(token)) {
                switch (token.value) {
                  case "padding-box":
                    return 1;
                  case "content-box":
                    return 2;
                }
              }
              return 0;
            });
          }
        };
        var backgroundPosition = {
          name: "background-position",
          initialValue: "0% 0%",
          type: 1,
          prefix: false,
          parse: function(_context, tokens) {
            return parseFunctionArgs(tokens).map(function(values) {
              return values.filter(isLengthPercentage);
            }).map(parseLengthPercentageTuple);
          }
        };
        var backgroundRepeat = {
          name: "background-repeat",
          initialValue: "repeat",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            return parseFunctionArgs(tokens).map(function(values) {
              return values.filter(isIdentToken).map(function(token) {
                return token.value;
              }).join(" ");
            }).map(parseBackgroundRepeat);
          }
        };
        var parseBackgroundRepeat = function(value) {
          switch (value) {
            case "no-repeat":
              return 1;
            case "repeat-x":
            case "repeat no-repeat":
              return 2;
            case "repeat-y":
            case "no-repeat repeat":
              return 3;
            case "repeat":
            default:
              return 0;
          }
        };
        var BACKGROUND_SIZE;
        (function(BACKGROUND_SIZE2) {
          BACKGROUND_SIZE2["AUTO"] = "auto";
          BACKGROUND_SIZE2["CONTAIN"] = "contain";
          BACKGROUND_SIZE2["COVER"] = "cover";
        })(BACKGROUND_SIZE || (BACKGROUND_SIZE = {}));
        var backgroundSize = {
          name: "background-size",
          initialValue: "0",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            return parseFunctionArgs(tokens).map(function(values) {
              return values.filter(isBackgroundSizeInfoToken);
            });
          }
        };
        var isBackgroundSizeInfoToken = function(value) {
          return isIdentToken(value) || isLengthPercentage(value);
        };
        var borderColorForSide = function(side) {
          return {
            name: "border-" + side + "-color",
            initialValue: "transparent",
            prefix: false,
            type: 3,
            format: "color"
          };
        };
        var borderTopColor = borderColorForSide("top");
        var borderRightColor = borderColorForSide("right");
        var borderBottomColor = borderColorForSide("bottom");
        var borderLeftColor = borderColorForSide("left");
        var borderRadiusForSide = function(side) {
          return {
            name: "border-radius-" + side,
            initialValue: "0 0",
            prefix: false,
            type: 1,
            parse: function(_context, tokens) {
              return parseLengthPercentageTuple(tokens.filter(isLengthPercentage));
            }
          };
        };
        var borderTopLeftRadius = borderRadiusForSide("top-left");
        var borderTopRightRadius = borderRadiusForSide("top-right");
        var borderBottomRightRadius = borderRadiusForSide("bottom-right");
        var borderBottomLeftRadius = borderRadiusForSide("bottom-left");
        var borderStyleForSide = function(side) {
          return {
            name: "border-" + side + "-style",
            initialValue: "solid",
            prefix: false,
            type: 2,
            parse: function(_context, style) {
              switch (style) {
                case "none":
                  return 0;
                case "dashed":
                  return 2;
                case "dotted":
                  return 3;
                case "double":
                  return 4;
              }
              return 1;
            }
          };
        };
        var borderTopStyle = borderStyleForSide("top");
        var borderRightStyle = borderStyleForSide("right");
        var borderBottomStyle = borderStyleForSide("bottom");
        var borderLeftStyle = borderStyleForSide("left");
        var borderWidthForSide = function(side) {
          return {
            name: "border-" + side + "-width",
            initialValue: "0",
            type: 0,
            prefix: false,
            parse: function(_context, token) {
              if (isDimensionToken(token)) {
                return token.number;
              }
              return 0;
            }
          };
        };
        var borderTopWidth = borderWidthForSide("top");
        var borderRightWidth = borderWidthForSide("right");
        var borderBottomWidth = borderWidthForSide("bottom");
        var borderLeftWidth = borderWidthForSide("left");
        var color = {
          name: "color",
          initialValue: "transparent",
          prefix: false,
          type: 3,
          format: "color"
        };
        var direction = {
          name: "direction",
          initialValue: "ltr",
          prefix: false,
          type: 2,
          parse: function(_context, direction2) {
            switch (direction2) {
              case "rtl":
                return 1;
              case "ltr":
              default:
                return 0;
            }
          }
        };
        var display = {
          name: "display",
          initialValue: "inline-block",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            return tokens.filter(isIdentToken).reduce(
              function(bit, token) {
                return bit | parseDisplayValue(token.value);
              },
              0
              /* NONE */
            );
          }
        };
        var parseDisplayValue = function(display2) {
          switch (display2) {
            case "block":
            case "-webkit-box":
              return 2;
            case "inline":
              return 4;
            case "run-in":
              return 8;
            case "flow":
              return 16;
            case "flow-root":
              return 32;
            case "table":
              return 64;
            case "flex":
            case "-webkit-flex":
              return 128;
            case "grid":
            case "-ms-grid":
              return 256;
            case "ruby":
              return 512;
            case "subgrid":
              return 1024;
            case "list-item":
              return 2048;
            case "table-row-group":
              return 4096;
            case "table-header-group":
              return 8192;
            case "table-footer-group":
              return 16384;
            case "table-row":
              return 32768;
            case "table-cell":
              return 65536;
            case "table-column-group":
              return 131072;
            case "table-column":
              return 262144;
            case "table-caption":
              return 524288;
            case "ruby-base":
              return 1048576;
            case "ruby-text":
              return 2097152;
            case "ruby-base-container":
              return 4194304;
            case "ruby-text-container":
              return 8388608;
            case "contents":
              return 16777216;
            case "inline-block":
              return 33554432;
            case "inline-list-item":
              return 67108864;
            case "inline-table":
              return 134217728;
            case "inline-flex":
              return 268435456;
            case "inline-grid":
              return 536870912;
          }
          return 0;
        };
        var float = {
          name: "float",
          initialValue: "none",
          prefix: false,
          type: 2,
          parse: function(_context, float2) {
            switch (float2) {
              case "left":
                return 1;
              case "right":
                return 2;
              case "inline-start":
                return 3;
              case "inline-end":
                return 4;
            }
            return 0;
          }
        };
        var letterSpacing = {
          name: "letter-spacing",
          initialValue: "0",
          prefix: false,
          type: 0,
          parse: function(_context, token) {
            if (token.type === 20 && token.value === "normal") {
              return 0;
            }
            if (token.type === 17) {
              return token.number;
            }
            if (token.type === 15) {
              return token.number;
            }
            return 0;
          }
        };
        var LINE_BREAK;
        (function(LINE_BREAK2) {
          LINE_BREAK2["NORMAL"] = "normal";
          LINE_BREAK2["STRICT"] = "strict";
        })(LINE_BREAK || (LINE_BREAK = {}));
        var lineBreak = {
          name: "line-break",
          initialValue: "normal",
          prefix: false,
          type: 2,
          parse: function(_context, lineBreak2) {
            switch (lineBreak2) {
              case "strict":
                return LINE_BREAK.STRICT;
              case "normal":
              default:
                return LINE_BREAK.NORMAL;
            }
          }
        };
        var lineHeight = {
          name: "line-height",
          initialValue: "normal",
          prefix: false,
          type: 4
          /* TOKEN_VALUE */
        };
        var computeLineHeight = function(token, fontSize2) {
          if (isIdentToken(token) && token.value === "normal") {
            return 1.2 * fontSize2;
          } else if (token.type === 17) {
            return fontSize2 * token.number;
          } else if (isLengthPercentage(token)) {
            return getAbsoluteValue(token, fontSize2);
          }
          return fontSize2;
        };
        var listStyleImage = {
          name: "list-style-image",
          initialValue: "none",
          type: 0,
          prefix: false,
          parse: function(context, token) {
            if (token.type === 20 && token.value === "none") {
              return null;
            }
            return image.parse(context, token);
          }
        };
        var listStylePosition = {
          name: "list-style-position",
          initialValue: "outside",
          prefix: false,
          type: 2,
          parse: function(_context, position2) {
            switch (position2) {
              case "inside":
                return 0;
              case "outside":
              default:
                return 1;
            }
          }
        };
        var listStyleType = {
          name: "list-style-type",
          initialValue: "none",
          prefix: false,
          type: 2,
          parse: function(_context, type) {
            switch (type) {
              case "disc":
                return 0;
              case "circle":
                return 1;
              case "square":
                return 2;
              case "decimal":
                return 3;
              case "cjk-decimal":
                return 4;
              case "decimal-leading-zero":
                return 5;
              case "lower-roman":
                return 6;
              case "upper-roman":
                return 7;
              case "lower-greek":
                return 8;
              case "lower-alpha":
                return 9;
              case "upper-alpha":
                return 10;
              case "arabic-indic":
                return 11;
              case "armenian":
                return 12;
              case "bengali":
                return 13;
              case "cambodian":
                return 14;
              case "cjk-earthly-branch":
                return 15;
              case "cjk-heavenly-stem":
                return 16;
              case "cjk-ideographic":
                return 17;
              case "devanagari":
                return 18;
              case "ethiopic-numeric":
                return 19;
              case "georgian":
                return 20;
              case "gujarati":
                return 21;
              case "gurmukhi":
                return 22;
              case "hebrew":
                return 22;
              case "hiragana":
                return 23;
              case "hiragana-iroha":
                return 24;
              case "japanese-formal":
                return 25;
              case "japanese-informal":
                return 26;
              case "kannada":
                return 27;
              case "katakana":
                return 28;
              case "katakana-iroha":
                return 29;
              case "khmer":
                return 30;
              case "korean-hangul-formal":
                return 31;
              case "korean-hanja-formal":
                return 32;
              case "korean-hanja-informal":
                return 33;
              case "lao":
                return 34;
              case "lower-armenian":
                return 35;
              case "malayalam":
                return 36;
              case "mongolian":
                return 37;
              case "myanmar":
                return 38;
              case "oriya":
                return 39;
              case "persian":
                return 40;
              case "simp-chinese-formal":
                return 41;
              case "simp-chinese-informal":
                return 42;
              case "tamil":
                return 43;
              case "telugu":
                return 44;
              case "thai":
                return 45;
              case "tibetan":
                return 46;
              case "trad-chinese-formal":
                return 47;
              case "trad-chinese-informal":
                return 48;
              case "upper-armenian":
                return 49;
              case "disclosure-open":
                return 50;
              case "disclosure-closed":
                return 51;
              case "none":
              default:
                return -1;
            }
          }
        };
        var marginForSide = function(side) {
          return {
            name: "margin-" + side,
            initialValue: "0",
            prefix: false,
            type: 4
            /* TOKEN_VALUE */
          };
        };
        var marginTop = marginForSide("top");
        var marginRight = marginForSide("right");
        var marginBottom = marginForSide("bottom");
        var marginLeft = marginForSide("left");
        var overflow = {
          name: "overflow",
          initialValue: "visible",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            return tokens.filter(isIdentToken).map(function(overflow2) {
              switch (overflow2.value) {
                case "hidden":
                  return 1;
                case "scroll":
                  return 2;
                case "clip":
                  return 3;
                case "auto":
                  return 4;
                case "visible":
                default:
                  return 0;
              }
            });
          }
        };
        var overflowWrap = {
          name: "overflow-wrap",
          initialValue: "normal",
          prefix: false,
          type: 2,
          parse: function(_context, overflow2) {
            switch (overflow2) {
              case "break-word":
                return "break-word";
              case "normal":
              default:
                return "normal";
            }
          }
        };
        var paddingForSide = function(side) {
          return {
            name: "padding-" + side,
            initialValue: "0",
            prefix: false,
            type: 3,
            format: "length-percentage"
          };
        };
        var paddingTop = paddingForSide("top");
        var paddingRight = paddingForSide("right");
        var paddingBottom = paddingForSide("bottom");
        var paddingLeft = paddingForSide("left");
        var textAlign = {
          name: "text-align",
          initialValue: "left",
          prefix: false,
          type: 2,
          parse: function(_context, textAlign2) {
            switch (textAlign2) {
              case "right":
                return 2;
              case "center":
              case "justify":
                return 1;
              case "left":
              default:
                return 0;
            }
          }
        };
        var position = {
          name: "position",
          initialValue: "static",
          prefix: false,
          type: 2,
          parse: function(_context, position2) {
            switch (position2) {
              case "relative":
                return 1;
              case "absolute":
                return 2;
              case "fixed":
                return 3;
              case "sticky":
                return 4;
            }
            return 0;
          }
        };
        var textShadow = {
          name: "text-shadow",
          initialValue: "none",
          type: 1,
          prefix: false,
          parse: function(context, tokens) {
            if (tokens.length === 1 && isIdentWithValue(tokens[0], "none")) {
              return [];
            }
            return parseFunctionArgs(tokens).map(function(values) {
              var shadow = {
                color: COLORS.TRANSPARENT,
                offsetX: ZERO_LENGTH,
                offsetY: ZERO_LENGTH,
                blur: ZERO_LENGTH
              };
              var c = 0;
              for (var i2 = 0; i2 < values.length; i2++) {
                var token = values[i2];
                if (isLength(token)) {
                  if (c === 0) {
                    shadow.offsetX = token;
                  } else if (c === 1) {
                    shadow.offsetY = token;
                  } else {
                    shadow.blur = token;
                  }
                  c++;
                } else {
                  shadow.color = color$1.parse(context, token);
                }
              }
              return shadow;
            });
          }
        };
        var textTransform = {
          name: "text-transform",
          initialValue: "none",
          prefix: false,
          type: 2,
          parse: function(_context, textTransform2) {
            switch (textTransform2) {
              case "uppercase":
                return 2;
              case "lowercase":
                return 1;
              case "capitalize":
                return 3;
            }
            return 0;
          }
        };
        var transform$1 = {
          name: "transform",
          initialValue: "none",
          prefix: true,
          type: 0,
          parse: function(_context, token) {
            if (token.type === 20 && token.value === "none") {
              return null;
            }
            if (token.type === 18) {
              var transformFunction = SUPPORTED_TRANSFORM_FUNCTIONS[token.name];
              if (typeof transformFunction === "undefined") {
                throw new Error('Attempting to parse an unsupported transform function "' + token.name + '"');
              }
              return transformFunction(token.values);
            }
            return null;
          }
        };
        var matrix = function(args) {
          var values = args.filter(function(arg) {
            return arg.type === 17;
          }).map(function(arg) {
            return arg.number;
          });
          return values.length === 6 ? values : null;
        };
        var matrix3d = function(args) {
          var values = args.filter(function(arg) {
            return arg.type === 17;
          }).map(function(arg) {
            return arg.number;
          });
          var a1 = values[0], b1 = values[1];
          values[2];
          values[3];
          var a2 = values[4], b2 = values[5];
          values[6];
          values[7];
          values[8];
          values[9];
          values[10];
          values[11];
          var a4 = values[12], b4 = values[13];
          values[14];
          values[15];
          return values.length === 16 ? [a1, b1, a2, b2, a4, b4] : null;
        };
        var SUPPORTED_TRANSFORM_FUNCTIONS = {
          matrix,
          matrix3d
        };
        var DEFAULT_VALUE = {
          type: 16,
          number: 50,
          flags: FLAG_INTEGER
        };
        var DEFAULT = [DEFAULT_VALUE, DEFAULT_VALUE];
        var transformOrigin = {
          name: "transform-origin",
          initialValue: "50% 50%",
          prefix: true,
          type: 1,
          parse: function(_context, tokens) {
            var origins = tokens.filter(isLengthPercentage);
            if (origins.length !== 2) {
              return DEFAULT;
            }
            return [origins[0], origins[1]];
          }
        };
        var visibility = {
          name: "visible",
          initialValue: "none",
          prefix: false,
          type: 2,
          parse: function(_context, visibility2) {
            switch (visibility2) {
              case "hidden":
                return 1;
              case "collapse":
                return 2;
              case "visible":
              default:
                return 0;
            }
          }
        };
        var WORD_BREAK;
        (function(WORD_BREAK2) {
          WORD_BREAK2["NORMAL"] = "normal";
          WORD_BREAK2["BREAK_ALL"] = "break-all";
          WORD_BREAK2["KEEP_ALL"] = "keep-all";
        })(WORD_BREAK || (WORD_BREAK = {}));
        var wordBreak = {
          name: "word-break",
          initialValue: "normal",
          prefix: false,
          type: 2,
          parse: function(_context, wordBreak2) {
            switch (wordBreak2) {
              case "break-all":
                return WORD_BREAK.BREAK_ALL;
              case "keep-all":
                return WORD_BREAK.KEEP_ALL;
              case "normal":
              default:
                return WORD_BREAK.NORMAL;
            }
          }
        };
        var zIndex = {
          name: "z-index",
          initialValue: "auto",
          prefix: false,
          type: 0,
          parse: function(_context, token) {
            if (token.type === 20) {
              return { auto: true, order: 0 };
            }
            if (isNumberToken(token)) {
              return { auto: false, order: token.number };
            }
            throw new Error("Invalid z-index number parsed");
          }
        };
        var time = {
          name: "time",
          parse: function(_context, value) {
            if (value.type === 15) {
              switch (value.unit.toLowerCase()) {
                case "s":
                  return 1e3 * value.number;
                case "ms":
                  return value.number;
              }
            }
            throw new Error("Unsupported time type");
          }
        };
        var opacity = {
          name: "opacity",
          initialValue: "1",
          type: 0,
          prefix: false,
          parse: function(_context, token) {
            if (isNumberToken(token)) {
              return token.number;
            }
            return 1;
          }
        };
        var textDecorationColor = {
          name: "text-decoration-color",
          initialValue: "transparent",
          prefix: false,
          type: 3,
          format: "color"
        };
        var textDecorationLine = {
          name: "text-decoration-line",
          initialValue: "none",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            return tokens.filter(isIdentToken).map(function(token) {
              switch (token.value) {
                case "underline":
                  return 1;
                case "overline":
                  return 2;
                case "line-through":
                  return 3;
                case "none":
                  return 4;
              }
              return 0;
            }).filter(function(line) {
              return line !== 0;
            });
          }
        };
        var fontFamily = {
          name: "font-family",
          initialValue: "",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            var accumulator = [];
            var results = [];
            tokens.forEach(function(token) {
              switch (token.type) {
                case 20:
                case 0:
                  accumulator.push(token.value);
                  break;
                case 17:
                  accumulator.push(token.number.toString());
                  break;
                case 4:
                  results.push(accumulator.join(" "));
                  accumulator.length = 0;
                  break;
              }
            });
            if (accumulator.length) {
              results.push(accumulator.join(" "));
            }
            return results.map(function(result) {
              return result.indexOf(" ") === -1 ? result : "'" + result + "'";
            });
          }
        };
        var fontSize = {
          name: "font-size",
          initialValue: "0",
          prefix: false,
          type: 3,
          format: "length"
        };
        var fontWeight = {
          name: "font-weight",
          initialValue: "normal",
          type: 0,
          prefix: false,
          parse: function(_context, token) {
            if (isNumberToken(token)) {
              return token.number;
            }
            if (isIdentToken(token)) {
              switch (token.value) {
                case "bold":
                  return 700;
                case "normal":
                default:
                  return 400;
              }
            }
            return 400;
          }
        };
        var fontVariant = {
          name: "font-variant",
          initialValue: "none",
          type: 1,
          prefix: false,
          parse: function(_context, tokens) {
            return tokens.filter(isIdentToken).map(function(token) {
              return token.value;
            });
          }
        };
        var fontStyle = {
          name: "font-style",
          initialValue: "normal",
          prefix: false,
          type: 2,
          parse: function(_context, overflow2) {
            switch (overflow2) {
              case "oblique":
                return "oblique";
              case "italic":
                return "italic";
              case "normal":
              default:
                return "normal";
            }
          }
        };
        var contains = function(bit, value) {
          return (bit & value) !== 0;
        };
        var content = {
          name: "content",
          initialValue: "none",
          type: 1,
          prefix: false,
          parse: function(_context, tokens) {
            if (tokens.length === 0) {
              return [];
            }
            var first = tokens[0];
            if (first.type === 20 && first.value === "none") {
              return [];
            }
            return tokens;
          }
        };
        var counterIncrement = {
          name: "counter-increment",
          initialValue: "none",
          prefix: true,
          type: 1,
          parse: function(_context, tokens) {
            if (tokens.length === 0) {
              return null;
            }
            var first = tokens[0];
            if (first.type === 20 && first.value === "none") {
              return null;
            }
            var increments = [];
            var filtered = tokens.filter(nonWhiteSpace);
            for (var i2 = 0; i2 < filtered.length; i2++) {
              var counter = filtered[i2];
              var next = filtered[i2 + 1];
              if (counter.type === 20) {
                var increment = next && isNumberToken(next) ? next.number : 1;
                increments.push({ counter: counter.value, increment });
              }
            }
            return increments;
          }
        };
        var counterReset = {
          name: "counter-reset",
          initialValue: "none",
          prefix: true,
          type: 1,
          parse: function(_context, tokens) {
            if (tokens.length === 0) {
              return [];
            }
            var resets = [];
            var filtered = tokens.filter(nonWhiteSpace);
            for (var i2 = 0; i2 < filtered.length; i2++) {
              var counter = filtered[i2];
              var next = filtered[i2 + 1];
              if (isIdentToken(counter) && counter.value !== "none") {
                var reset = next && isNumberToken(next) ? next.number : 0;
                resets.push({ counter: counter.value, reset });
              }
            }
            return resets;
          }
        };
        var duration = {
          name: "duration",
          initialValue: "0s",
          prefix: false,
          type: 1,
          parse: function(context, tokens) {
            return tokens.filter(isDimensionToken).map(function(token) {
              return time.parse(context, token);
            });
          }
        };
        var quotes = {
          name: "quotes",
          initialValue: "none",
          prefix: true,
          type: 1,
          parse: function(_context, tokens) {
            if (tokens.length === 0) {
              return null;
            }
            var first = tokens[0];
            if (first.type === 20 && first.value === "none") {
              return null;
            }
            var quotes2 = [];
            var filtered = tokens.filter(isStringToken);
            if (filtered.length % 2 !== 0) {
              return null;
            }
            for (var i2 = 0; i2 < filtered.length; i2 += 2) {
              var open_1 = filtered[i2].value;
              var close_1 = filtered[i2 + 1].value;
              quotes2.push({ open: open_1, close: close_1 });
            }
            return quotes2;
          }
        };
        var getQuote = function(quotes2, depth, open) {
          if (!quotes2) {
            return "";
          }
          var quote = quotes2[Math.min(depth, quotes2.length - 1)];
          if (!quote) {
            return "";
          }
          return open ? quote.open : quote.close;
        };
        var boxShadow = {
          name: "box-shadow",
          initialValue: "none",
          type: 1,
          prefix: false,
          parse: function(context, tokens) {
            if (tokens.length === 1 && isIdentWithValue(tokens[0], "none")) {
              return [];
            }
            return parseFunctionArgs(tokens).map(function(values) {
              var shadow = {
                color: 255,
                offsetX: ZERO_LENGTH,
                offsetY: ZERO_LENGTH,
                blur: ZERO_LENGTH,
                spread: ZERO_LENGTH,
                inset: false
              };
              var c = 0;
              for (var i2 = 0; i2 < values.length; i2++) {
                var token = values[i2];
                if (isIdentWithValue(token, "inset")) {
                  shadow.inset = true;
                } else if (isLength(token)) {
                  if (c === 0) {
                    shadow.offsetX = token;
                  } else if (c === 1) {
                    shadow.offsetY = token;
                  } else if (c === 2) {
                    shadow.blur = token;
                  } else {
                    shadow.spread = token;
                  }
                  c++;
                } else {
                  shadow.color = color$1.parse(context, token);
                }
              }
              return shadow;
            });
          }
        };
        var paintOrder = {
          name: "paint-order",
          initialValue: "normal",
          prefix: false,
          type: 1,
          parse: function(_context, tokens) {
            var DEFAULT_VALUE2 = [
              0,
              1,
              2
              /* MARKERS */
            ];
            var layers = [];
            tokens.filter(isIdentToken).forEach(function(token) {
              switch (token.value) {
                case "stroke":
                  layers.push(
                    1
                    /* STROKE */
                  );
                  break;
                case "fill":
                  layers.push(
                    0
                    /* FILL */
                  );
                  break;
                case "markers":
                  layers.push(
                    2
                    /* MARKERS */
                  );
                  break;
              }
            });
            DEFAULT_VALUE2.forEach(function(value) {
              if (layers.indexOf(value) === -1) {
                layers.push(value);
              }
            });
            return layers;
          }
        };
        var webkitTextStrokeColor = {
          name: "-webkit-text-stroke-color",
          initialValue: "currentcolor",
          prefix: false,
          type: 3,
          format: "color"
        };
        var webkitTextStrokeWidth = {
          name: "-webkit-text-stroke-width",
          initialValue: "0",
          type: 0,
          prefix: false,
          parse: function(_context, token) {
            if (isDimensionToken(token)) {
              return token.number;
            }
            return 0;
          }
        };
        var CSSParsedDeclaration = (
          /** @class */
          (function() {
            function CSSParsedDeclaration2(context, declaration) {
              var _a, _b;
              this.animationDuration = parse(context, duration, declaration.animationDuration);
              this.backgroundClip = parse(context, backgroundClip, declaration.backgroundClip);
              this.backgroundColor = parse(context, backgroundColor, declaration.backgroundColor);
              this.backgroundImage = parse(context, backgroundImage, declaration.backgroundImage);
              this.backgroundOrigin = parse(context, backgroundOrigin, declaration.backgroundOrigin);
              this.backgroundPosition = parse(context, backgroundPosition, declaration.backgroundPosition);
              this.backgroundRepeat = parse(context, backgroundRepeat, declaration.backgroundRepeat);
              this.backgroundSize = parse(context, backgroundSize, declaration.backgroundSize);
              this.borderTopColor = parse(context, borderTopColor, declaration.borderTopColor);
              this.borderRightColor = parse(context, borderRightColor, declaration.borderRightColor);
              this.borderBottomColor = parse(context, borderBottomColor, declaration.borderBottomColor);
              this.borderLeftColor = parse(context, borderLeftColor, declaration.borderLeftColor);
              this.borderTopLeftRadius = parse(context, borderTopLeftRadius, declaration.borderTopLeftRadius);
              this.borderTopRightRadius = parse(context, borderTopRightRadius, declaration.borderTopRightRadius);
              this.borderBottomRightRadius = parse(context, borderBottomRightRadius, declaration.borderBottomRightRadius);
              this.borderBottomLeftRadius = parse(context, borderBottomLeftRadius, declaration.borderBottomLeftRadius);
              this.borderTopStyle = parse(context, borderTopStyle, declaration.borderTopStyle);
              this.borderRightStyle = parse(context, borderRightStyle, declaration.borderRightStyle);
              this.borderBottomStyle = parse(context, borderBottomStyle, declaration.borderBottomStyle);
              this.borderLeftStyle = parse(context, borderLeftStyle, declaration.borderLeftStyle);
              this.borderTopWidth = parse(context, borderTopWidth, declaration.borderTopWidth);
              this.borderRightWidth = parse(context, borderRightWidth, declaration.borderRightWidth);
              this.borderBottomWidth = parse(context, borderBottomWidth, declaration.borderBottomWidth);
              this.borderLeftWidth = parse(context, borderLeftWidth, declaration.borderLeftWidth);
              this.boxShadow = parse(context, boxShadow, declaration.boxShadow);
              this.color = parse(context, color, declaration.color);
              this.direction = parse(context, direction, declaration.direction);
              this.display = parse(context, display, declaration.display);
              this.float = parse(context, float, declaration.cssFloat);
              this.fontFamily = parse(context, fontFamily, declaration.fontFamily);
              this.fontSize = parse(context, fontSize, declaration.fontSize);
              this.fontStyle = parse(context, fontStyle, declaration.fontStyle);
              this.fontVariant = parse(context, fontVariant, declaration.fontVariant);
              this.fontWeight = parse(context, fontWeight, declaration.fontWeight);
              this.letterSpacing = parse(context, letterSpacing, declaration.letterSpacing);
              this.lineBreak = parse(context, lineBreak, declaration.lineBreak);
              this.lineHeight = parse(context, lineHeight, declaration.lineHeight);
              this.listStyleImage = parse(context, listStyleImage, declaration.listStyleImage);
              this.listStylePosition = parse(context, listStylePosition, declaration.listStylePosition);
              this.listStyleType = parse(context, listStyleType, declaration.listStyleType);
              this.marginTop = parse(context, marginTop, declaration.marginTop);
              this.marginRight = parse(context, marginRight, declaration.marginRight);
              this.marginBottom = parse(context, marginBottom, declaration.marginBottom);
              this.marginLeft = parse(context, marginLeft, declaration.marginLeft);
              this.opacity = parse(context, opacity, declaration.opacity);
              var overflowTuple = parse(context, overflow, declaration.overflow);
              this.overflowX = overflowTuple[0];
              this.overflowY = overflowTuple[overflowTuple.length > 1 ? 1 : 0];
              this.overflowWrap = parse(context, overflowWrap, declaration.overflowWrap);
              this.paddingTop = parse(context, paddingTop, declaration.paddingTop);
              this.paddingRight = parse(context, paddingRight, declaration.paddingRight);
              this.paddingBottom = parse(context, paddingBottom, declaration.paddingBottom);
              this.paddingLeft = parse(context, paddingLeft, declaration.paddingLeft);
              this.paintOrder = parse(context, paintOrder, declaration.paintOrder);
              this.position = parse(context, position, declaration.position);
              this.textAlign = parse(context, textAlign, declaration.textAlign);
              this.textDecorationColor = parse(context, textDecorationColor, (_a = declaration.textDecorationColor) !== null && _a !== void 0 ? _a : declaration.color);
              this.textDecorationLine = parse(context, textDecorationLine, (_b = declaration.textDecorationLine) !== null && _b !== void 0 ? _b : declaration.textDecoration);
              this.textShadow = parse(context, textShadow, declaration.textShadow);
              this.textTransform = parse(context, textTransform, declaration.textTransform);
              this.transform = parse(context, transform$1, declaration.transform);
              this.transformOrigin = parse(context, transformOrigin, declaration.transformOrigin);
              this.visibility = parse(context, visibility, declaration.visibility);
              this.webkitTextStrokeColor = parse(context, webkitTextStrokeColor, declaration.webkitTextStrokeColor);
              this.webkitTextStrokeWidth = parse(context, webkitTextStrokeWidth, declaration.webkitTextStrokeWidth);
              this.wordBreak = parse(context, wordBreak, declaration.wordBreak);
              this.zIndex = parse(context, zIndex, declaration.zIndex);
            }
            CSSParsedDeclaration2.prototype.isVisible = function() {
              return this.display > 0 && this.opacity > 0 && this.visibility === 0;
            };
            CSSParsedDeclaration2.prototype.isTransparent = function() {
              return isTransparent(this.backgroundColor);
            };
            CSSParsedDeclaration2.prototype.isTransformed = function() {
              return this.transform !== null;
            };
            CSSParsedDeclaration2.prototype.isPositioned = function() {
              return this.position !== 0;
            };
            CSSParsedDeclaration2.prototype.isPositionedWithZIndex = function() {
              return this.isPositioned() && !this.zIndex.auto;
            };
            CSSParsedDeclaration2.prototype.isFloating = function() {
              return this.float !== 0;
            };
            CSSParsedDeclaration2.prototype.isInlineLevel = function() {
              return contains(
                this.display,
                4
                /* INLINE */
              ) || contains(
                this.display,
                33554432
                /* INLINE_BLOCK */
              ) || contains(
                this.display,
                268435456
                /* INLINE_FLEX */
              ) || contains(
                this.display,
                536870912
                /* INLINE_GRID */
              ) || contains(
                this.display,
                67108864
                /* INLINE_LIST_ITEM */
              ) || contains(
                this.display,
                134217728
                /* INLINE_TABLE */
              );
            };
            return CSSParsedDeclaration2;
          })()
        );
        var CSSParsedPseudoDeclaration = (
          /** @class */
          /* @__PURE__ */ (function() {
            function CSSParsedPseudoDeclaration2(context, declaration) {
              this.content = parse(context, content, declaration.content);
              this.quotes = parse(context, quotes, declaration.quotes);
            }
            return CSSParsedPseudoDeclaration2;
          })()
        );
        var CSSParsedCounterDeclaration = (
          /** @class */
          /* @__PURE__ */ (function() {
            function CSSParsedCounterDeclaration2(context, declaration) {
              this.counterIncrement = parse(context, counterIncrement, declaration.counterIncrement);
              this.counterReset = parse(context, counterReset, declaration.counterReset);
            }
            return CSSParsedCounterDeclaration2;
          })()
        );
        var parse = function(context, descriptor, style) {
          var tokenizer = new Tokenizer();
          var value = style !== null && typeof style !== "undefined" ? style.toString() : descriptor.initialValue;
          tokenizer.write(value);
          var parser = new Parser(tokenizer.read());
          switch (descriptor.type) {
            case 2:
              var token = parser.parseComponentValue();
              return descriptor.parse(context, isIdentToken(token) ? token.value : descriptor.initialValue);
            case 0:
              return descriptor.parse(context, parser.parseComponentValue());
            case 1:
              return descriptor.parse(context, parser.parseComponentValues());
            case 4:
              return parser.parseComponentValue();
            case 3:
              switch (descriptor.format) {
                case "angle":
                  return angle.parse(context, parser.parseComponentValue());
                case "color":
                  return color$1.parse(context, parser.parseComponentValue());
                case "image":
                  return image.parse(context, parser.parseComponentValue());
                case "length":
                  var length_1 = parser.parseComponentValue();
                  return isLength(length_1) ? length_1 : ZERO_LENGTH;
                case "length-percentage":
                  var value_1 = parser.parseComponentValue();
                  return isLengthPercentage(value_1) ? value_1 : ZERO_LENGTH;
                case "time":
                  return time.parse(context, parser.parseComponentValue());
              }
              break;
          }
        };
        var elementDebuggerAttribute = "data-html2canvas-debug";
        var getElementDebugType = function(element) {
          var attribute = element.getAttribute(elementDebuggerAttribute);
          switch (attribute) {
            case "all":
              return 1;
            case "clone":
              return 2;
            case "parse":
              return 3;
            case "render":
              return 4;
            default:
              return 0;
          }
        };
        var isDebugging = function(element, type) {
          var elementType = getElementDebugType(element);
          return elementType === 1 || type === elementType;
        };
        var ElementContainer = (
          /** @class */
          /* @__PURE__ */ (function() {
            function ElementContainer2(context, element) {
              this.context = context;
              this.textNodes = [];
              this.elements = [];
              this.flags = 0;
              if (isDebugging(
                element,
                3
                /* PARSE */
              )) {
                debugger;
              }
              this.styles = new CSSParsedDeclaration(context, window.getComputedStyle(element, null));
              if (isHTMLElementNode(element)) {
                if (this.styles.animationDuration.some(function(duration2) {
                  return duration2 > 0;
                })) {
                  element.style.animationDuration = "0s";
                }
                if (this.styles.transform !== null) {
                  element.style.transform = "none";
                }
              }
              this.bounds = parseBounds(this.context, element);
              if (isDebugging(
                element,
                4
                /* RENDER */
              )) {
                this.flags |= 16;
              }
            }
            return ElementContainer2;
          })()
        );
        var base64 = "AAAAAAAAAAAAEA4AGBkAAFAaAAACAAAAAAAIABAAGAAwADgACAAQAAgAEAAIABAACAAQAAgAEAAIABAACAAQAAgAEAAIABAAQABIAEQATAAIABAACAAQAAgAEAAIABAAVABcAAgAEAAIABAACAAQAGAAaABwAHgAgACIAI4AlgAIABAAmwCjAKgAsAC2AL4AvQDFAMoA0gBPAVYBWgEIAAgACACMANoAYgFkAWwBdAF8AX0BhQGNAZUBlgGeAaMBlQGWAasBswF8AbsBwwF0AcsBYwHTAQgA2wG/AOMBdAF8AekB8QF0AfkB+wHiAHQBfAEIAAMC5gQIAAsCEgIIAAgAFgIeAggAIgIpAggAMQI5AkACygEIAAgASAJQAlgCYAIIAAgACAAKBQoFCgUTBRMFGQUrBSsFCAAIAAgACAAIAAgACAAIAAgACABdAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABoAmgCrwGvAQgAbgJ2AggAHgEIAAgACADnAXsCCAAIAAgAgwIIAAgACAAIAAgACACKAggAkQKZAggAPADJAAgAoQKkAqwCsgK6AsICCADJAggA0AIIAAgACAAIANYC3gIIAAgACAAIAAgACABAAOYCCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAkASoB+QIEAAgACAA8AEMCCABCBQgACABJBVAFCAAIAAgACAAIAAgACAAIAAgACABTBVoFCAAIAFoFCABfBWUFCAAIAAgACAAIAAgAbQUIAAgACAAIAAgACABzBXsFfQWFBYoFigWKBZEFigWKBYoFmAWfBaYFrgWxBbkFCAAIAAgACAAIAAgACAAIAAgACAAIAMEFCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAMgFCADQBQgACAAIAAgACAAIAAgACAAIAAgACAAIAO4CCAAIAAgAiQAIAAgACABAAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAD0AggACAD8AggACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIANYFCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAMDvwAIAAgAJAIIAAgACAAIAAgACAAIAAgACwMTAwgACAB9BOsEGwMjAwgAKwMyAwsFYgE3A/MEPwMIAEUDTQNRAwgAWQOsAGEDCAAIAAgACAAIAAgACABpAzQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFOgU0BTUFNgU3BTgFOQU6BTQFNQU2BTcFOAU5BToFNAU1BTYFNwU4BTkFIQUoBSwFCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABtAwgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABMAEwACAAIAAgACAAIABgACAAIAAgACAC/AAgACAAyAQgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACACAAIAAwAAgACAAIAAgACAAIAAgACAAIAAAARABIAAgACAAIABQASAAIAAgAIABwAEAAjgCIABsAqAC2AL0AigDQAtwC+IJIQqVAZUBWQqVAZUBlQGVAZUBlQGrC5UBlQGVAZUBlQGVAZUBlQGVAXsKlQGVAbAK6wsrDGUMpQzlDJUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAZUBlQGVAfAKAAuZA64AtwCJALoC6ADwAAgAuACgA/oEpgO6AqsD+AAIAAgAswMIAAgACAAIAIkAuwP5AfsBwwPLAwgACAAIAAgACADRA9kDCAAIAOED6QMIAAgACAAIAAgACADuA/YDCAAIAP4DyQAIAAgABgQIAAgAXQAOBAgACAAIAAgACAAIABMECAAIAAgACAAIAAgACAD8AAQBCAAIAAgAGgQiBCoECAExBAgAEAEIAAgACAAIAAgACAAIAAgACAAIAAgACAA4BAgACABABEYECAAIAAgATAQYAQgAVAQIAAgACAAIAAgACAAIAAgACAAIAFoECAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAOQEIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAB+BAcACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAEABhgSMBAgACAAIAAgAlAQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAwAEAAQABAADAAMAAwADAAQABAAEAAQABAAEAAQABHATAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAdQMIAAgACAAIAAgACAAIAMkACAAIAAgAfQMIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACACFA4kDCAAIAAgACAAIAOcBCAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAIcDCAAIAAgACAAIAAgACAAIAAgACAAIAJEDCAAIAAgACADFAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABgBAgAZgQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAbAQCBXIECAAIAHkECAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACABAAJwEQACjBKoEsgQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAC6BMIECAAIAAgACAAIAAgACABmBAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAxwQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAGYECAAIAAgAzgQIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgAigWKBYoFigWKBYoFigWKBd0FXwUIAOIF6gXxBYoF3gT5BQAGCAaKBYoFigWKBYoFigWKBYoFigWKBYoFigXWBIoFigWKBYoFigWKBYoFigWKBYsFEAaKBYoFigWKBYoFigWKBRQGCACKBYoFigWKBQgACAAIANEECAAIABgGigUgBggAJgYIAC4GMwaKBYoF0wQ3Bj4GigWKBYoFigWKBYoFigWKBYoFigWKBYoFigUIAAgACAAIAAgACAAIAAgAigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWKBYoFigWLBf///////wQABAAEAAQABAAEAAQABAAEAAQAAwAEAAQAAgAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAQADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAUAAAAFAAUAAAAFAAUAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUAAQAAAAUABQAFAAUABQAFAAAAAAAFAAUAAAAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAFAAUAAQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABwAFAAUABQAFAAAABwAHAAcAAAAHAAcABwAFAAEAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAFAAcABwAFAAUAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAQABAAAAAAAAAAAAAAAFAAUABQAFAAAABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAHAAcABwAHAAcAAAAHAAcAAAAAAAUABQAHAAUAAQAHAAEABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABwABAAUABQAFAAUAAAAAAAAAAAAAAAEAAQABAAEAAQABAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABwAFAAUAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUAAQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQABQANAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEAAQABAAEAAQABAAEAAQABAAEAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAABQAHAAUABQAFAAAAAAAAAAcABQAFAAUABQAFAAQABAAEAAQABAAEAAQABAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUAAAAFAAUABQAFAAUAAAAFAAUABQAAAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAAAAAAAAAAAAUABQAFAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAHAAUAAAAHAAcABwAFAAUABQAFAAUABQAFAAUABwAHAAcABwAFAAcABwAAAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABwAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAUABwAHAAUABQAFAAUAAAAAAAcABwAAAAAABwAHAAUAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAABQAFAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAABwAHAAcABQAFAAAAAAAAAAAABQAFAAAAAAAFAAUABQAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAFAAUABQAFAAUAAAAFAAUABwAAAAcABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAFAAUABwAFAAUABQAFAAAAAAAHAAcAAAAAAAcABwAFAAAAAAAAAAAAAAAAAAAABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAcABwAAAAAAAAAHAAcABwAAAAcABwAHAAUAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAABQAHAAcABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABwAHAAcABwAAAAUABQAFAAAABQAFAAUABQAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAcABQAHAAcABQAHAAcAAAAFAAcABwAAAAcABwAFAAUAAAAAAAAAAAAAAAAAAAAFAAUAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAUABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAFAAcABwAFAAUABQAAAAUAAAAHAAcABwAHAAcABwAHAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAHAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAABwAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAUAAAAFAAAAAAAAAAAABwAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABwAFAAUABQAFAAUAAAAFAAUAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABwAFAAUABQAFAAUABQAAAAUABQAHAAcABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABQAFAAAAAAAAAAAABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAcABQAFAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAHAAUABQAFAAUABQAFAAUABwAHAAcABwAHAAcABwAHAAUABwAHAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABwAHAAcABwAFAAUABwAHAAcAAAAAAAAAAAAHAAcABQAHAAcABwAHAAcABwAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAcABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABQAHAAUABQAFAAUABQAFAAUAAAAFAAAABQAAAAAABQAFAAUABQAFAAUABQAFAAcABwAHAAcABwAHAAUABQAFAAUABQAFAAUABQAFAAUAAAAAAAUABQAFAAUABQAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABwAFAAcABwAHAAcABwAFAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAUABQAFAAUABwAHAAUABQAHAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAcABQAFAAcABwAHAAUABwAFAAUABQAHAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAcABwAHAAcABwAHAAUABQAFAAUABQAFAAUABQAHAAcABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAcABQAFAAUABQAFAAUABQAAAAAAAAAAAAUAAAAAAAAAAAAAAAAABQAAAAAABwAFAAUAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUAAAAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAABQAAAAAAAAAFAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAUABQAHAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAHAAcABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAUABQAFAAUABQAHAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAcABwAFAAUABQAFAAcABwAFAAUABwAHAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAFAAcABwAFAAUABwAHAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAFAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAFAAUABQAAAAAABQAFAAAAAAAAAAAAAAAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABQAFAAcABwAAAAAAAAAAAAAABwAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAFAAcABwAFAAcABwAAAAcABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAAAAAAAAAAAAAAAAAFAAUABQAAAAUABQAAAAAAAAAAAAAABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABQAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABwAFAAUABQAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAcABQAFAAUABQAFAAUABQAFAAUABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAHAAcABQAHAAUABQAAAAAAAAAAAAAAAAAFAAAABwAHAAcABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABwAHAAcABwAAAAAABwAHAAAAAAAHAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAAAAAAFAAUABQAFAAUABQAFAAAAAAAAAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAFAAUABQAFAAUABwAHAAUABQAFAAcABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAHAAcABQAFAAUABQAFAAUABwAFAAcABwAFAAcABQAFAAcABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAHAAcABQAFAAUABQAAAAAABwAHAAcABwAFAAUABwAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAHAAUABQAFAAUABQAFAAUABQAHAAcABQAHAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABwAFAAcABwAFAAUABQAFAAUABQAHAAUAAAAAAAAAAAAAAAAAAAAAAAcABwAFAAUABQAFAAcABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAFAAUABQAFAAUABQAHAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAFAAUABQAFAAAAAAAFAAUABwAHAAcABwAFAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABwAHAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABQAFAAUABQAFAAUABQAAAAUABQAFAAUABQAFAAcABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUAAAAHAAUABQAFAAUABQAFAAUABwAFAAUABwAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUAAAAAAAAABQAAAAUABQAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAcABwAHAAcAAAAFAAUAAAAHAAcABQAHAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABwAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAAAAAAAAAAAAAAAAAAABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAAAAUABQAFAAAAAAAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUABQAFAAUABQAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAAAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAFAAUABQAAAAAABQAFAAUABQAFAAUABQAAAAUABQAAAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAUABQAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAFAAUABQAFAAUABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAFAAUABQAFAAUADgAOAA4ADgAOAA4ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAA8ADwAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAcABwAHAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAgACAAIAAAAAAAAAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAMAAwADAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkAAAAAAAAAAAAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAKAAoACgAAAAAAAAAAAAsADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwACwAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAMAAwADAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAADgAOAA4AAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAAAA4ADgAOAA4ADgAOAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAAAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAAAA4AAAAOAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAADgAAAAAAAAAAAA4AAAAOAAAAAAAAAAAADgAOAA4AAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAAAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAA4ADgAOAA4ADgAOAA4ADgAOAAAADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4ADgAOAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAOAA4ADgAOAA4AAAAAAAAAAAAAAAAAAAAAAA4ADgAOAA4ADgAOAA4ADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAOAA4ADgAOAA4ADgAAAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4ADgAOAA4AAAAAAAAAAAA=";
        var chars$1 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        var lookup$1 = typeof Uint8Array === "undefined" ? [] : new Uint8Array(256);
        for (var i$1 = 0; i$1 < chars$1.length; i$1++) {
          lookup$1[chars$1.charCodeAt(i$1)] = i$1;
        }
        var decode = function(base642) {
          var bufferLength = base642.length * 0.75, len = base642.length, i2, p = 0, encoded1, encoded2, encoded3, encoded4;
          if (base642[base642.length - 1] === "=") {
            bufferLength--;
            if (base642[base642.length - 2] === "=") {
              bufferLength--;
            }
          }
          var buffer = typeof ArrayBuffer !== "undefined" && typeof Uint8Array !== "undefined" && typeof Uint8Array.prototype.slice !== "undefined" ? new ArrayBuffer(bufferLength) : new Array(bufferLength);
          var bytes = Array.isArray(buffer) ? buffer : new Uint8Array(buffer);
          for (i2 = 0; i2 < len; i2 += 4) {
            encoded1 = lookup$1[base642.charCodeAt(i2)];
            encoded2 = lookup$1[base642.charCodeAt(i2 + 1)];
            encoded3 = lookup$1[base642.charCodeAt(i2 + 2)];
            encoded4 = lookup$1[base642.charCodeAt(i2 + 3)];
            bytes[p++] = encoded1 << 2 | encoded2 >> 4;
            bytes[p++] = (encoded2 & 15) << 4 | encoded3 >> 2;
            bytes[p++] = (encoded3 & 3) << 6 | encoded4 & 63;
          }
          return buffer;
        };
        var polyUint16Array = function(buffer) {
          var length = buffer.length;
          var bytes = [];
          for (var i2 = 0; i2 < length; i2 += 2) {
            bytes.push(buffer[i2 + 1] << 8 | buffer[i2]);
          }
          return bytes;
        };
        var polyUint32Array = function(buffer) {
          var length = buffer.length;
          var bytes = [];
          for (var i2 = 0; i2 < length; i2 += 4) {
            bytes.push(buffer[i2 + 3] << 24 | buffer[i2 + 2] << 16 | buffer[i2 + 1] << 8 | buffer[i2]);
          }
          return bytes;
        };
        var UTRIE2_SHIFT_2 = 5;
        var UTRIE2_SHIFT_1 = 6 + 5;
        var UTRIE2_INDEX_SHIFT = 2;
        var UTRIE2_SHIFT_1_2 = UTRIE2_SHIFT_1 - UTRIE2_SHIFT_2;
        var UTRIE2_LSCP_INDEX_2_OFFSET = 65536 >> UTRIE2_SHIFT_2;
        var UTRIE2_DATA_BLOCK_LENGTH = 1 << UTRIE2_SHIFT_2;
        var UTRIE2_DATA_MASK = UTRIE2_DATA_BLOCK_LENGTH - 1;
        var UTRIE2_LSCP_INDEX_2_LENGTH = 1024 >> UTRIE2_SHIFT_2;
        var UTRIE2_INDEX_2_BMP_LENGTH = UTRIE2_LSCP_INDEX_2_OFFSET + UTRIE2_LSCP_INDEX_2_LENGTH;
        var UTRIE2_UTF8_2B_INDEX_2_OFFSET = UTRIE2_INDEX_2_BMP_LENGTH;
        var UTRIE2_UTF8_2B_INDEX_2_LENGTH = 2048 >> 6;
        var UTRIE2_INDEX_1_OFFSET = UTRIE2_UTF8_2B_INDEX_2_OFFSET + UTRIE2_UTF8_2B_INDEX_2_LENGTH;
        var UTRIE2_OMITTED_BMP_INDEX_1_LENGTH = 65536 >> UTRIE2_SHIFT_1;
        var UTRIE2_INDEX_2_BLOCK_LENGTH = 1 << UTRIE2_SHIFT_1_2;
        var UTRIE2_INDEX_2_MASK = UTRIE2_INDEX_2_BLOCK_LENGTH - 1;
        var slice16 = function(view, start, end) {
          if (view.slice) {
            return view.slice(start, end);
          }
          return new Uint16Array(Array.prototype.slice.call(view, start, end));
        };
        var slice32 = function(view, start, end) {
          if (view.slice) {
            return view.slice(start, end);
          }
          return new Uint32Array(Array.prototype.slice.call(view, start, end));
        };
        var createTrieFromBase64 = function(base642, _byteLength) {
          var buffer = decode(base642);
          var view32 = Array.isArray(buffer) ? polyUint32Array(buffer) : new Uint32Array(buffer);
          var view16 = Array.isArray(buffer) ? polyUint16Array(buffer) : new Uint16Array(buffer);
          var headerLength = 24;
          var index = slice16(view16, headerLength / 2, view32[4] / 2);
          var data = view32[5] === 2 ? slice16(view16, (headerLength + view32[4]) / 2) : slice32(view32, Math.ceil((headerLength + view32[4]) / 4));
          return new Trie(view32[0], view32[1], view32[2], view32[3], index, data);
        };
        var Trie = (
          /** @class */
          (function() {
            function Trie2(initialValue, errorValue, highStart, highValueIndex, index, data) {
              this.initialValue = initialValue;
              this.errorValue = errorValue;
              this.highStart = highStart;
              this.highValueIndex = highValueIndex;
              this.index = index;
              this.data = data;
            }
            Trie2.prototype.get = function(codePoint) {
              var ix;
              if (codePoint >= 0) {
                if (codePoint < 55296 || codePoint > 56319 && codePoint <= 65535) {
                  ix = this.index[codePoint >> UTRIE2_SHIFT_2];
                  ix = (ix << UTRIE2_INDEX_SHIFT) + (codePoint & UTRIE2_DATA_MASK);
                  return this.data[ix];
                }
                if (codePoint <= 65535) {
                  ix = this.index[UTRIE2_LSCP_INDEX_2_OFFSET + (codePoint - 55296 >> UTRIE2_SHIFT_2)];
                  ix = (ix << UTRIE2_INDEX_SHIFT) + (codePoint & UTRIE2_DATA_MASK);
                  return this.data[ix];
                }
                if (codePoint < this.highStart) {
                  ix = UTRIE2_INDEX_1_OFFSET - UTRIE2_OMITTED_BMP_INDEX_1_LENGTH + (codePoint >> UTRIE2_SHIFT_1);
                  ix = this.index[ix];
                  ix += codePoint >> UTRIE2_SHIFT_2 & UTRIE2_INDEX_2_MASK;
                  ix = this.index[ix];
                  ix = (ix << UTRIE2_INDEX_SHIFT) + (codePoint & UTRIE2_DATA_MASK);
                  return this.data[ix];
                }
                if (codePoint <= 1114111) {
                  return this.data[this.highValueIndex];
                }
              }
              return this.errorValue;
            };
            return Trie2;
          })()
        );
        var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        var lookup = typeof Uint8Array === "undefined" ? [] : new Uint8Array(256);
        for (var i = 0; i < chars.length; i++) {
          lookup[chars.charCodeAt(i)] = i;
        }
        var Prepend = 1;
        var CR = 2;
        var LF = 3;
        var Control = 4;
        var Extend = 5;
        var SpacingMark = 7;
        var L = 8;
        var V = 9;
        var T = 10;
        var LV = 11;
        var LVT = 12;
        var ZWJ = 13;
        var Extended_Pictographic = 14;
        var RI = 15;
        var toCodePoints = function(str) {
          var codePoints = [];
          var i2 = 0;
          var length = str.length;
          while (i2 < length) {
            var value = str.charCodeAt(i2++);
            if (value >= 55296 && value <= 56319 && i2 < length) {
              var extra = str.charCodeAt(i2++);
              if ((extra & 64512) === 56320) {
                codePoints.push(((value & 1023) << 10) + (extra & 1023) + 65536);
              } else {
                codePoints.push(value);
                i2--;
              }
            } else {
              codePoints.push(value);
            }
          }
          return codePoints;
        };
        var fromCodePoint = function() {
          var codePoints = [];
          for (var _i = 0; _i < arguments.length; _i++) {
            codePoints[_i] = arguments[_i];
          }
          if (String.fromCodePoint) {
            return String.fromCodePoint.apply(String, codePoints);
          }
          var length = codePoints.length;
          if (!length) {
            return "";
          }
          var codeUnits = [];
          var index = -1;
          var result = "";
          while (++index < length) {
            var codePoint = codePoints[index];
            if (codePoint <= 65535) {
              codeUnits.push(codePoint);
            } else {
              codePoint -= 65536;
              codeUnits.push((codePoint >> 10) + 55296, codePoint % 1024 + 56320);
            }
            if (index + 1 === length || codeUnits.length > 16384) {
              result += String.fromCharCode.apply(String, codeUnits);
              codeUnits.length = 0;
            }
          }
          return result;
        };
        var UnicodeTrie = createTrieFromBase64(base64);
        var BREAK_NOT_ALLOWED = "\xD7";
        var BREAK_ALLOWED = "\xF7";
        var codePointToClass = function(codePoint) {
          return UnicodeTrie.get(codePoint);
        };
        var _graphemeBreakAtIndex = function(_codePoints, classTypes, index) {
          var prevIndex = index - 2;
          var prev = classTypes[prevIndex];
          var current = classTypes[index - 1];
          var next = classTypes[index];
          if (current === CR && next === LF) {
            return BREAK_NOT_ALLOWED;
          }
          if (current === CR || current === LF || current === Control) {
            return BREAK_ALLOWED;
          }
          if (next === CR || next === LF || next === Control) {
            return BREAK_ALLOWED;
          }
          if (current === L && [L, V, LV, LVT].indexOf(next) !== -1) {
            return BREAK_NOT_ALLOWED;
          }
          if ((current === LV || current === V) && (next === V || next === T)) {
            return BREAK_NOT_ALLOWED;
          }
          if ((current === LVT || current === T) && next === T) {
            return BREAK_NOT_ALLOWED;
          }
          if (next === ZWJ || next === Extend) {
            return BREAK_NOT_ALLOWED;
          }
          if (next === SpacingMark) {
            return BREAK_NOT_ALLOWED;
          }
          if (current === Prepend) {
            return BREAK_NOT_ALLOWED;
          }
          if (current === ZWJ && next === Extended_Pictographic) {
            while (prev === Extend) {
              prev = classTypes[--prevIndex];
            }
            if (prev === Extended_Pictographic) {
              return BREAK_NOT_ALLOWED;
            }
          }
          if (current === RI && next === RI) {
            var countRI = 0;
            while (prev === RI) {
              countRI++;
              prev = classTypes[--prevIndex];
            }
            if (countRI % 2 === 0) {
              return BREAK_NOT_ALLOWED;
            }
          }
          return BREAK_ALLOWED;
        };
        var GraphemeBreaker = function(str) {
          var codePoints = toCodePoints(str);
          var length = codePoints.length;
          var index = 0;
          var lastEnd = 0;
          var classTypes = codePoints.map(codePointToClass);
          return {
            next: function() {
              if (index >= length) {
                return { done: true, value: null };
              }
              var graphemeBreak = BREAK_NOT_ALLOWED;
              while (index < length && (graphemeBreak = _graphemeBreakAtIndex(codePoints, classTypes, ++index)) === BREAK_NOT_ALLOWED) {
              }
              if (graphemeBreak !== BREAK_NOT_ALLOWED || index === length) {
                var value = fromCodePoint.apply(null, codePoints.slice(lastEnd, index));
                lastEnd = index;
                return { value, done: false };
              }
              return { done: true, value: null };
            }
          };
        };
        var splitGraphemes = function(str) {
          var breaker = GraphemeBreaker(str);
          var graphemes = [];
          var bk;
          while (!(bk = breaker.next()).done) {
            if (bk.value) {
              graphemes.push(bk.value.slice());
            }
          }
          return graphemes;
        };
        var testRangeBounds = function(document2) {
          var TEST_HEIGHT = 123;
          if (document2.createRange) {
            var range = document2.createRange();
            if (range.getBoundingClientRect) {
              var testElement = document2.createElement("boundtest");
              testElement.style.height = TEST_HEIGHT + "px";
              testElement.style.display = "block";
              document2.body.appendChild(testElement);
              range.selectNode(testElement);
              var rangeBounds = range.getBoundingClientRect();
              var rangeHeight = Math.round(rangeBounds.height);
              document2.body.removeChild(testElement);
              if (rangeHeight === TEST_HEIGHT) {
                return true;
              }
            }
          }
          return false;
        };
        var testIOSLineBreak = function(document2) {
          var testElement = document2.createElement("boundtest");
          testElement.style.width = "50px";
          testElement.style.display = "block";
          testElement.style.fontSize = "12px";
          testElement.style.letterSpacing = "0px";
          testElement.style.wordSpacing = "0px";
          document2.body.appendChild(testElement);
          var range = document2.createRange();
          testElement.innerHTML = typeof "".repeat === "function" ? "&#128104;".repeat(10) : "";
          var node = testElement.firstChild;
          var textList = toCodePoints$1(node.data).map(function(i2) {
            return fromCodePoint$1(i2);
          });
          var offset = 0;
          var prev = {};
          var supports = textList.every(function(text, i2) {
            range.setStart(node, offset);
            range.setEnd(node, offset + text.length);
            var rect = range.getBoundingClientRect();
            offset += text.length;
            var boundAhead = rect.x > prev.x || rect.y > prev.y;
            prev = rect;
            if (i2 === 0) {
              return true;
            }
            return boundAhead;
          });
          document2.body.removeChild(testElement);
          return supports;
        };
        var testCORS = function() {
          return typeof new Image().crossOrigin !== "undefined";
        };
        var testResponseType = function() {
          return typeof new XMLHttpRequest().responseType === "string";
        };
        var testSVG = function(document2) {
          var img = new Image();
          var canvas = document2.createElement("canvas");
          var ctx = canvas.getContext("2d");
          if (!ctx) {
            return false;
          }
          img.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'></svg>";
          try {
            ctx.drawImage(img, 0, 0);
            canvas.toDataURL();
          } catch (e2) {
            return false;
          }
          return true;
        };
        var isGreenPixel = function(data) {
          return data[0] === 0 && data[1] === 255 && data[2] === 0 && data[3] === 255;
        };
        var testForeignObject = function(document2) {
          var canvas = document2.createElement("canvas");
          var size = 100;
          canvas.width = size;
          canvas.height = size;
          var ctx = canvas.getContext("2d");
          if (!ctx) {
            return Promise.reject(false);
          }
          ctx.fillStyle = "rgb(0, 255, 0)";
          ctx.fillRect(0, 0, size, size);
          var img = new Image();
          var greenImageSrc = canvas.toDataURL();
          img.src = greenImageSrc;
          var svg = createForeignObjectSVG(size, size, 0, 0, img);
          ctx.fillStyle = "red";
          ctx.fillRect(0, 0, size, size);
          return loadSerializedSVG$1(svg).then(function(img2) {
            ctx.drawImage(img2, 0, 0);
            var data = ctx.getImageData(0, 0, size, size).data;
            ctx.fillStyle = "red";
            ctx.fillRect(0, 0, size, size);
            var node = document2.createElement("div");
            node.style.backgroundImage = "url(" + greenImageSrc + ")";
            node.style.height = size + "px";
            return isGreenPixel(data) ? loadSerializedSVG$1(createForeignObjectSVG(size, size, 0, 0, node)) : Promise.reject(false);
          }).then(function(img2) {
            ctx.drawImage(img2, 0, 0);
            return isGreenPixel(ctx.getImageData(0, 0, size, size).data);
          }).catch(function() {
            return false;
          });
        };
        var createForeignObjectSVG = function(width, height, x, y, node) {
          var xmlns = "http://www.w3.org/2000/svg";
          var svg = document.createElementNS(xmlns, "svg");
          var foreignObject = document.createElementNS(xmlns, "foreignObject");
          svg.setAttributeNS(null, "width", width.toString());
          svg.setAttributeNS(null, "height", height.toString());
          foreignObject.setAttributeNS(null, "width", "100%");
          foreignObject.setAttributeNS(null, "height", "100%");
          foreignObject.setAttributeNS(null, "x", x.toString());
          foreignObject.setAttributeNS(null, "y", y.toString());
          foreignObject.setAttributeNS(null, "externalResourcesRequired", "true");
          svg.appendChild(foreignObject);
          foreignObject.appendChild(node);
          return svg;
        };
        var loadSerializedSVG$1 = function(svg) {
          return new Promise(function(resolve, reject) {
            var img = new Image();
            img.onload = function() {
              return resolve(img);
            };
            img.onerror = reject;
            img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
          });
        };
        var FEATURES = {
          get SUPPORT_RANGE_BOUNDS() {
            var value = testRangeBounds(document);
            Object.defineProperty(FEATURES, "SUPPORT_RANGE_BOUNDS", { value });
            return value;
          },
          get SUPPORT_WORD_BREAKING() {
            var value = FEATURES.SUPPORT_RANGE_BOUNDS && testIOSLineBreak(document);
            Object.defineProperty(FEATURES, "SUPPORT_WORD_BREAKING", { value });
            return value;
          },
          get SUPPORT_SVG_DRAWING() {
            var value = testSVG(document);
            Object.defineProperty(FEATURES, "SUPPORT_SVG_DRAWING", { value });
            return value;
          },
          get SUPPORT_FOREIGNOBJECT_DRAWING() {
            var value = typeof Array.from === "function" && typeof window.fetch === "function" ? testForeignObject(document) : Promise.resolve(false);
            Object.defineProperty(FEATURES, "SUPPORT_FOREIGNOBJECT_DRAWING", { value });
            return value;
          },
          get SUPPORT_CORS_IMAGES() {
            var value = testCORS();
            Object.defineProperty(FEATURES, "SUPPORT_CORS_IMAGES", { value });
            return value;
          },
          get SUPPORT_RESPONSE_TYPE() {
            var value = testResponseType();
            Object.defineProperty(FEATURES, "SUPPORT_RESPONSE_TYPE", { value });
            return value;
          },
          get SUPPORT_CORS_XHR() {
            var value = "withCredentials" in new XMLHttpRequest();
            Object.defineProperty(FEATURES, "SUPPORT_CORS_XHR", { value });
            return value;
          },
          get SUPPORT_NATIVE_TEXT_SEGMENTATION() {
            var value = !!(typeof Intl !== "undefined" && Intl.Segmenter);
            Object.defineProperty(FEATURES, "SUPPORT_NATIVE_TEXT_SEGMENTATION", { value });
            return value;
          }
        };
        var TextBounds = (
          /** @class */
          /* @__PURE__ */ (function() {
            function TextBounds2(text, bounds) {
              this.text = text;
              this.bounds = bounds;
            }
            return TextBounds2;
          })()
        );
        var parseTextBounds = function(context, value, styles, node) {
          var textList = breakText(value, styles);
          var textBounds = [];
          var offset = 0;
          textList.forEach(function(text) {
            if (styles.textDecorationLine.length || text.trim().length > 0) {
              if (FEATURES.SUPPORT_RANGE_BOUNDS) {
                var clientRects = createRange(node, offset, text.length).getClientRects();
                if (clientRects.length > 1) {
                  var subSegments = segmentGraphemes(text);
                  var subOffset_1 = 0;
                  subSegments.forEach(function(subSegment) {
                    textBounds.push(new TextBounds(subSegment, Bounds.fromDOMRectList(context, createRange(node, subOffset_1 + offset, subSegment.length).getClientRects())));
                    subOffset_1 += subSegment.length;
                  });
                } else {
                  textBounds.push(new TextBounds(text, Bounds.fromDOMRectList(context, clientRects)));
                }
              } else {
                var replacementNode = node.splitText(text.length);
                textBounds.push(new TextBounds(text, getWrapperBounds(context, node)));
                node = replacementNode;
              }
            } else if (!FEATURES.SUPPORT_RANGE_BOUNDS) {
              node = node.splitText(text.length);
            }
            offset += text.length;
          });
          return textBounds;
        };
        var getWrapperBounds = function(context, node) {
          var ownerDocument = node.ownerDocument;
          if (ownerDocument) {
            var wrapper = ownerDocument.createElement("html2canvaswrapper");
            wrapper.appendChild(node.cloneNode(true));
            var parentNode = node.parentNode;
            if (parentNode) {
              parentNode.replaceChild(wrapper, node);
              var bounds = parseBounds(context, wrapper);
              if (wrapper.firstChild) {
                parentNode.replaceChild(wrapper.firstChild, wrapper);
              }
              return bounds;
            }
          }
          return Bounds.EMPTY;
        };
        var createRange = function(node, offset, length) {
          var ownerDocument = node.ownerDocument;
          if (!ownerDocument) {
            throw new Error("Node has no owner document");
          }
          var range = ownerDocument.createRange();
          range.setStart(node, offset);
          range.setEnd(node, offset + length);
          return range;
        };
        var segmentGraphemes = function(value) {
          if (FEATURES.SUPPORT_NATIVE_TEXT_SEGMENTATION) {
            var segmenter = new Intl.Segmenter(void 0, { granularity: "grapheme" });
            return Array.from(segmenter.segment(value)).map(function(segment) {
              return segment.segment;
            });
          }
          return splitGraphemes(value);
        };
        var segmentWords = function(value, styles) {
          if (FEATURES.SUPPORT_NATIVE_TEXT_SEGMENTATION) {
            var segmenter = new Intl.Segmenter(void 0, {
              granularity: "word"
            });
            return Array.from(segmenter.segment(value)).map(function(segment) {
              return segment.segment;
            });
          }
          return breakWords(value, styles);
        };
        var breakText = function(value, styles) {
          return styles.letterSpacing !== 0 ? segmentGraphemes(value) : segmentWords(value, styles);
        };
        var wordSeparators = [32, 160, 4961, 65792, 65793, 4153, 4241];
        var breakWords = function(str, styles) {
          var breaker = LineBreaker(str, {
            lineBreak: styles.lineBreak,
            wordBreak: styles.overflowWrap === "break-word" ? "break-word" : styles.wordBreak
          });
          var words = [];
          var bk;
          var _loop_1 = function() {
            if (bk.value) {
              var value = bk.value.slice();
              var codePoints = toCodePoints$1(value);
              var word_1 = "";
              codePoints.forEach(function(codePoint) {
                if (wordSeparators.indexOf(codePoint) === -1) {
                  word_1 += fromCodePoint$1(codePoint);
                } else {
                  if (word_1.length) {
                    words.push(word_1);
                  }
                  words.push(fromCodePoint$1(codePoint));
                  word_1 = "";
                }
              });
              if (word_1.length) {
                words.push(word_1);
              }
            }
          };
          while (!(bk = breaker.next()).done) {
            _loop_1();
          }
          return words;
        };
        var TextContainer = (
          /** @class */
          /* @__PURE__ */ (function() {
            function TextContainer2(context, node, styles) {
              this.text = transform(node.data, styles.textTransform);
              this.textBounds = parseTextBounds(context, this.text, styles, node);
            }
            return TextContainer2;
          })()
        );
        var transform = function(text, transform2) {
          switch (transform2) {
            case 1:
              return text.toLowerCase();
            case 3:
              return text.replace(CAPITALIZE, capitalize);
            case 2:
              return text.toUpperCase();
            default:
              return text;
          }
        };
        var CAPITALIZE = /(^|\s|:|-|\(|\))([a-z])/g;
        var capitalize = function(m, p1, p2) {
          if (m.length > 0) {
            return p1 + p2.toUpperCase();
          }
          return m;
        };
        var ImageElementContainer = (
          /** @class */
          (function(_super) {
            __extends(ImageElementContainer2, _super);
            function ImageElementContainer2(context, img) {
              var _this = _super.call(this, context, img) || this;
              _this.src = img.currentSrc || img.src;
              _this.intrinsicWidth = img.naturalWidth;
              _this.intrinsicHeight = img.naturalHeight;
              _this.context.cache.addImage(_this.src);
              return _this;
            }
            return ImageElementContainer2;
          })(ElementContainer)
        );
        var CanvasElementContainer = (
          /** @class */
          (function(_super) {
            __extends(CanvasElementContainer2, _super);
            function CanvasElementContainer2(context, canvas) {
              var _this = _super.call(this, context, canvas) || this;
              _this.canvas = canvas;
              _this.intrinsicWidth = canvas.width;
              _this.intrinsicHeight = canvas.height;
              return _this;
            }
            return CanvasElementContainer2;
          })(ElementContainer)
        );
        var SVGElementContainer = (
          /** @class */
          (function(_super) {
            __extends(SVGElementContainer2, _super);
            function SVGElementContainer2(context, img) {
              var _this = _super.call(this, context, img) || this;
              var s = new XMLSerializer();
              var bounds = parseBounds(context, img);
              img.setAttribute("width", bounds.width + "px");
              img.setAttribute("height", bounds.height + "px");
              _this.svg = "data:image/svg+xml," + encodeURIComponent(s.serializeToString(img));
              _this.intrinsicWidth = img.width.baseVal.value;
              _this.intrinsicHeight = img.height.baseVal.value;
              _this.context.cache.addImage(_this.svg);
              return _this;
            }
            return SVGElementContainer2;
          })(ElementContainer)
        );
        var LIElementContainer = (
          /** @class */
          (function(_super) {
            __extends(LIElementContainer2, _super);
            function LIElementContainer2(context, element) {
              var _this = _super.call(this, context, element) || this;
              _this.value = element.value;
              return _this;
            }
            return LIElementContainer2;
          })(ElementContainer)
        );
        var OLElementContainer = (
          /** @class */
          (function(_super) {
            __extends(OLElementContainer2, _super);
            function OLElementContainer2(context, element) {
              var _this = _super.call(this, context, element) || this;
              _this.start = element.start;
              _this.reversed = typeof element.reversed === "boolean" && element.reversed === true;
              return _this;
            }
            return OLElementContainer2;
          })(ElementContainer)
        );
        var CHECKBOX_BORDER_RADIUS = [
          {
            type: 15,
            flags: 0,
            unit: "px",
            number: 3
          }
        ];
        var RADIO_BORDER_RADIUS = [
          {
            type: 16,
            flags: 0,
            number: 50
          }
        ];
        var reformatInputBounds = function(bounds) {
          if (bounds.width > bounds.height) {
            return new Bounds(bounds.left + (bounds.width - bounds.height) / 2, bounds.top, bounds.height, bounds.height);
          } else if (bounds.width < bounds.height) {
            return new Bounds(bounds.left, bounds.top + (bounds.height - bounds.width) / 2, bounds.width, bounds.width);
          }
          return bounds;
        };
        var getInputValue = function(node) {
          var value = node.type === PASSWORD ? new Array(node.value.length + 1).join("\u2022") : node.value;
          return value.length === 0 ? node.placeholder || "" : value;
        };
        var CHECKBOX = "checkbox";
        var RADIO = "radio";
        var PASSWORD = "password";
        var INPUT_COLOR = 707406591;
        var InputElementContainer = (
          /** @class */
          (function(_super) {
            __extends(InputElementContainer2, _super);
            function InputElementContainer2(context, input) {
              var _this = _super.call(this, context, input) || this;
              _this.type = input.type.toLowerCase();
              _this.checked = input.checked;
              _this.value = getInputValue(input);
              if (_this.type === CHECKBOX || _this.type === RADIO) {
                _this.styles.backgroundColor = 3739148031;
                _this.styles.borderTopColor = _this.styles.borderRightColor = _this.styles.borderBottomColor = _this.styles.borderLeftColor = 2779096575;
                _this.styles.borderTopWidth = _this.styles.borderRightWidth = _this.styles.borderBottomWidth = _this.styles.borderLeftWidth = 1;
                _this.styles.borderTopStyle = _this.styles.borderRightStyle = _this.styles.borderBottomStyle = _this.styles.borderLeftStyle = 1;
                _this.styles.backgroundClip = [
                  0
                  /* BORDER_BOX */
                ];
                _this.styles.backgroundOrigin = [
                  0
                  /* BORDER_BOX */
                ];
                _this.bounds = reformatInputBounds(_this.bounds);
              }
              switch (_this.type) {
                case CHECKBOX:
                  _this.styles.borderTopRightRadius = _this.styles.borderTopLeftRadius = _this.styles.borderBottomRightRadius = _this.styles.borderBottomLeftRadius = CHECKBOX_BORDER_RADIUS;
                  break;
                case RADIO:
                  _this.styles.borderTopRightRadius = _this.styles.borderTopLeftRadius = _this.styles.borderBottomRightRadius = _this.styles.borderBottomLeftRadius = RADIO_BORDER_RADIUS;
                  break;
              }
              return _this;
            }
            return InputElementContainer2;
          })(ElementContainer)
        );
        var SelectElementContainer = (
          /** @class */
          (function(_super) {
            __extends(SelectElementContainer2, _super);
            function SelectElementContainer2(context, element) {
              var _this = _super.call(this, context, element) || this;
              var option = element.options[element.selectedIndex || 0];
              _this.value = option ? option.text || "" : "";
              return _this;
            }
            return SelectElementContainer2;
          })(ElementContainer)
        );
        var TextareaElementContainer = (
          /** @class */
          (function(_super) {
            __extends(TextareaElementContainer2, _super);
            function TextareaElementContainer2(context, element) {
              var _this = _super.call(this, context, element) || this;
              _this.value = element.value;
              return _this;
            }
            return TextareaElementContainer2;
          })(ElementContainer)
        );
        var IFrameElementContainer = (
          /** @class */
          (function(_super) {
            __extends(IFrameElementContainer2, _super);
            function IFrameElementContainer2(context, iframe) {
              var _this = _super.call(this, context, iframe) || this;
              _this.src = iframe.src;
              _this.width = parseInt(iframe.width, 10) || 0;
              _this.height = parseInt(iframe.height, 10) || 0;
              _this.backgroundColor = _this.styles.backgroundColor;
              try {
                if (iframe.contentWindow && iframe.contentWindow.document && iframe.contentWindow.document.documentElement) {
                  _this.tree = parseTree(context, iframe.contentWindow.document.documentElement);
                  var documentBackgroundColor = iframe.contentWindow.document.documentElement ? parseColor(context, getComputedStyle(iframe.contentWindow.document.documentElement).backgroundColor) : COLORS.TRANSPARENT;
                  var bodyBackgroundColor = iframe.contentWindow.document.body ? parseColor(context, getComputedStyle(iframe.contentWindow.document.body).backgroundColor) : COLORS.TRANSPARENT;
                  _this.backgroundColor = isTransparent(documentBackgroundColor) ? isTransparent(bodyBackgroundColor) ? _this.styles.backgroundColor : bodyBackgroundColor : documentBackgroundColor;
                }
              } catch (e2) {
              }
              return _this;
            }
            return IFrameElementContainer2;
          })(ElementContainer)
        );
        var LIST_OWNERS = ["OL", "UL", "MENU"];
        var parseNodeTree = function(context, node, parent, root) {
          for (var childNode = node.firstChild, nextNode = void 0; childNode; childNode = nextNode) {
            nextNode = childNode.nextSibling;
            if (isTextNode(childNode) && childNode.data.trim().length > 0) {
              parent.textNodes.push(new TextContainer(context, childNode, parent.styles));
            } else if (isElementNode(childNode)) {
              if (isSlotElement(childNode) && childNode.assignedNodes) {
                childNode.assignedNodes().forEach(function(childNode2) {
                  return parseNodeTree(context, childNode2, parent, root);
                });
              } else {
                var container = createContainer(context, childNode);
                if (container.styles.isVisible()) {
                  if (createsRealStackingContext(childNode, container, root)) {
                    container.flags |= 4;
                  } else if (createsStackingContext(container.styles)) {
                    container.flags |= 2;
                  }
                  if (LIST_OWNERS.indexOf(childNode.tagName) !== -1) {
                    container.flags |= 8;
                  }
                  parent.elements.push(container);
                  childNode.slot;
                  if (childNode.shadowRoot) {
                    parseNodeTree(context, childNode.shadowRoot, container, root);
                  } else if (!isTextareaElement(childNode) && !isSVGElement(childNode) && !isSelectElement(childNode)) {
                    parseNodeTree(context, childNode, container, root);
                  }
                }
              }
            }
          }
        };
        var createContainer = function(context, element) {
          if (isImageElement(element)) {
            return new ImageElementContainer(context, element);
          }
          if (isCanvasElement(element)) {
            return new CanvasElementContainer(context, element);
          }
          if (isSVGElement(element)) {
            return new SVGElementContainer(context, element);
          }
          if (isLIElement(element)) {
            return new LIElementContainer(context, element);
          }
          if (isOLElement(element)) {
            return new OLElementContainer(context, element);
          }
          if (isInputElement(element)) {
            return new InputElementContainer(context, element);
          }
          if (isSelectElement(element)) {
            return new SelectElementContainer(context, element);
          }
          if (isTextareaElement(element)) {
            return new TextareaElementContainer(context, element);
          }
          if (isIFrameElement(element)) {
            return new IFrameElementContainer(context, element);
          }
          return new ElementContainer(context, element);
        };
        var parseTree = function(context, element) {
          var container = createContainer(context, element);
          container.flags |= 4;
          parseNodeTree(context, element, container, container);
          return container;
        };
        var createsRealStackingContext = function(node, container, root) {
          return container.styles.isPositionedWithZIndex() || container.styles.opacity < 1 || container.styles.isTransformed() || isBodyElement(node) && root.styles.isTransparent();
        };
        var createsStackingContext = function(styles) {
          return styles.isPositioned() || styles.isFloating();
        };
        var isTextNode = function(node) {
          return node.nodeType === Node.TEXT_NODE;
        };
        var isElementNode = function(node) {
          return node.nodeType === Node.ELEMENT_NODE;
        };
        var isHTMLElementNode = function(node) {
          return isElementNode(node) && typeof node.style !== "undefined" && !isSVGElementNode(node);
        };
        var isSVGElementNode = function(element) {
          return typeof element.className === "object";
        };
        var isLIElement = function(node) {
          return node.tagName === "LI";
        };
        var isOLElement = function(node) {
          return node.tagName === "OL";
        };
        var isInputElement = function(node) {
          return node.tagName === "INPUT";
        };
        var isHTMLElement = function(node) {
          return node.tagName === "HTML";
        };
        var isSVGElement = function(node) {
          return node.tagName === "svg";
        };
        var isBodyElement = function(node) {
          return node.tagName === "BODY";
        };
        var isCanvasElement = function(node) {
          return node.tagName === "CANVAS";
        };
        var isVideoElement = function(node) {
          return node.tagName === "VIDEO";
        };
        var isImageElement = function(node) {
          return node.tagName === "IMG";
        };
        var isIFrameElement = function(node) {
          return node.tagName === "IFRAME";
        };
        var isStyleElement = function(node) {
          return node.tagName === "STYLE";
        };
        var isScriptElement = function(node) {
          return node.tagName === "SCRIPT";
        };
        var isTextareaElement = function(node) {
          return node.tagName === "TEXTAREA";
        };
        var isSelectElement = function(node) {
          return node.tagName === "SELECT";
        };
        var isSlotElement = function(node) {
          return node.tagName === "SLOT";
        };
        var isCustomElement = function(node) {
          return node.tagName.indexOf("-") > 0;
        };
        var CounterState = (
          /** @class */
          (function() {
            function CounterState2() {
              this.counters = {};
            }
            CounterState2.prototype.getCounterValue = function(name) {
              var counter = this.counters[name];
              if (counter && counter.length) {
                return counter[counter.length - 1];
              }
              return 1;
            };
            CounterState2.prototype.getCounterValues = function(name) {
              var counter = this.counters[name];
              return counter ? counter : [];
            };
            CounterState2.prototype.pop = function(counters) {
              var _this = this;
              counters.forEach(function(counter) {
                return _this.counters[counter].pop();
              });
            };
            CounterState2.prototype.parse = function(style) {
              var _this = this;
              var counterIncrement2 = style.counterIncrement;
              var counterReset2 = style.counterReset;
              var canReset = true;
              if (counterIncrement2 !== null) {
                counterIncrement2.forEach(function(entry) {
                  var counter = _this.counters[entry.counter];
                  if (counter && entry.increment !== 0) {
                    canReset = false;
                    if (!counter.length) {
                      counter.push(1);
                    }
                    counter[Math.max(0, counter.length - 1)] += entry.increment;
                  }
                });
              }
              var counterNames = [];
              if (canReset) {
                counterReset2.forEach(function(entry) {
                  var counter = _this.counters[entry.counter];
                  counterNames.push(entry.counter);
                  if (!counter) {
                    counter = _this.counters[entry.counter] = [];
                  }
                  counter.push(entry.reset);
                });
              }
              return counterNames;
            };
            return CounterState2;
          })()
        );
        var ROMAN_UPPER = {
          integers: [1e3, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1],
          values: ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"]
        };
        var ARMENIAN = {
          integers: [
            9e3,
            8e3,
            7e3,
            6e3,
            5e3,
            4e3,
            3e3,
            2e3,
            1e3,
            900,
            800,
            700,
            600,
            500,
            400,
            300,
            200,
            100,
            90,
            80,
            70,
            60,
            50,
            40,
            30,
            20,
            10,
            9,
            8,
            7,
            6,
            5,
            4,
            3,
            2,
            1
          ],
          values: [
            "\u0554",
            "\u0553",
            "\u0552",
            "\u0551",
            "\u0550",
            "\u054F",
            "\u054E",
            "\u054D",
            "\u054C",
            "\u054B",
            "\u054A",
            "\u0549",
            "\u0548",
            "\u0547",
            "\u0546",
            "\u0545",
            "\u0544",
            "\u0543",
            "\u0542",
            "\u0541",
            "\u0540",
            "\u053F",
            "\u053E",
            "\u053D",
            "\u053C",
            "\u053B",
            "\u053A",
            "\u0539",
            "\u0538",
            "\u0537",
            "\u0536",
            "\u0535",
            "\u0534",
            "\u0533",
            "\u0532",
            "\u0531"
          ]
        };
        var HEBREW = {
          integers: [
            1e4,
            9e3,
            8e3,
            7e3,
            6e3,
            5e3,
            4e3,
            3e3,
            2e3,
            1e3,
            400,
            300,
            200,
            100,
            90,
            80,
            70,
            60,
            50,
            40,
            30,
            20,
            19,
            18,
            17,
            16,
            15,
            10,
            9,
            8,
            7,
            6,
            5,
            4,
            3,
            2,
            1
          ],
          values: [
            "\u05D9\u05F3",
            "\u05D8\u05F3",
            "\u05D7\u05F3",
            "\u05D6\u05F3",
            "\u05D5\u05F3",
            "\u05D4\u05F3",
            "\u05D3\u05F3",
            "\u05D2\u05F3",
            "\u05D1\u05F3",
            "\u05D0\u05F3",
            "\u05EA",
            "\u05E9",
            "\u05E8",
            "\u05E7",
            "\u05E6",
            "\u05E4",
            "\u05E2",
            "\u05E1",
            "\u05E0",
            "\u05DE",
            "\u05DC",
            "\u05DB",
            "\u05D9\u05D8",
            "\u05D9\u05D7",
            "\u05D9\u05D6",
            "\u05D8\u05D6",
            "\u05D8\u05D5",
            "\u05D9",
            "\u05D8",
            "\u05D7",
            "\u05D6",
            "\u05D5",
            "\u05D4",
            "\u05D3",
            "\u05D2",
            "\u05D1",
            "\u05D0"
          ]
        };
        var GEORGIAN = {
          integers: [
            1e4,
            9e3,
            8e3,
            7e3,
            6e3,
            5e3,
            4e3,
            3e3,
            2e3,
            1e3,
            900,
            800,
            700,
            600,
            500,
            400,
            300,
            200,
            100,
            90,
            80,
            70,
            60,
            50,
            40,
            30,
            20,
            10,
            9,
            8,
            7,
            6,
            5,
            4,
            3,
            2,
            1
          ],
          values: [
            "\u10F5",
            "\u10F0",
            "\u10EF",
            "\u10F4",
            "\u10EE",
            "\u10ED",
            "\u10EC",
            "\u10EB",
            "\u10EA",
            "\u10E9",
            "\u10E8",
            "\u10E7",
            "\u10E6",
            "\u10E5",
            "\u10E4",
            "\u10F3",
            "\u10E2",
            "\u10E1",
            "\u10E0",
            "\u10DF",
            "\u10DE",
            "\u10DD",
            "\u10F2",
            "\u10DC",
            "\u10DB",
            "\u10DA",
            "\u10D9",
            "\u10D8",
            "\u10D7",
            "\u10F1",
            "\u10D6",
            "\u10D5",
            "\u10D4",
            "\u10D3",
            "\u10D2",
            "\u10D1",
            "\u10D0"
          ]
        };
        var createAdditiveCounter = function(value, min, max, symbols, fallback, suffix) {
          if (value < min || value > max) {
            return createCounterText(value, fallback, suffix.length > 0);
          }
          return symbols.integers.reduce(function(string, integer, index) {
            while (value >= integer) {
              value -= integer;
              string += symbols.values[index];
            }
            return string;
          }, "") + suffix;
        };
        var createCounterStyleWithSymbolResolver = function(value, codePointRangeLength, isNumeric, resolver) {
          var string = "";
          do {
            if (!isNumeric) {
              value--;
            }
            string = resolver(value) + string;
            value /= codePointRangeLength;
          } while (value * codePointRangeLength >= codePointRangeLength);
          return string;
        };
        var createCounterStyleFromRange = function(value, codePointRangeStart, codePointRangeEnd, isNumeric, suffix) {
          var codePointRangeLength = codePointRangeEnd - codePointRangeStart + 1;
          return (value < 0 ? "-" : "") + (createCounterStyleWithSymbolResolver(Math.abs(value), codePointRangeLength, isNumeric, function(codePoint) {
            return fromCodePoint$1(Math.floor(codePoint % codePointRangeLength) + codePointRangeStart);
          }) + suffix);
        };
        var createCounterStyleFromSymbols = function(value, symbols, suffix) {
          if (suffix === void 0) {
            suffix = ". ";
          }
          var codePointRangeLength = symbols.length;
          return createCounterStyleWithSymbolResolver(Math.abs(value), codePointRangeLength, false, function(codePoint) {
            return symbols[Math.floor(codePoint % codePointRangeLength)];
          }) + suffix;
        };
        var CJK_ZEROS = 1 << 0;
        var CJK_TEN_COEFFICIENTS = 1 << 1;
        var CJK_TEN_HIGH_COEFFICIENTS = 1 << 2;
        var CJK_HUNDRED_COEFFICIENTS = 1 << 3;
        var createCJKCounter = function(value, numbers, multipliers, negativeSign, suffix, flags) {
          if (value < -9999 || value > 9999) {
            return createCounterText(value, 4, suffix.length > 0);
          }
          var tmp = Math.abs(value);
          var string = suffix;
          if (tmp === 0) {
            return numbers[0] + string;
          }
          for (var digit = 0; tmp > 0 && digit <= 4; digit++) {
            var coefficient = tmp % 10;
            if (coefficient === 0 && contains(flags, CJK_ZEROS) && string !== "") {
              string = numbers[coefficient] + string;
            } else if (coefficient > 1 || coefficient === 1 && digit === 0 || coefficient === 1 && digit === 1 && contains(flags, CJK_TEN_COEFFICIENTS) || coefficient === 1 && digit === 1 && contains(flags, CJK_TEN_HIGH_COEFFICIENTS) && value > 100 || coefficient === 1 && digit > 1 && contains(flags, CJK_HUNDRED_COEFFICIENTS)) {
              string = numbers[coefficient] + (digit > 0 ? multipliers[digit - 1] : "") + string;
            } else if (coefficient === 1 && digit > 0) {
              string = multipliers[digit - 1] + string;
            }
            tmp = Math.floor(tmp / 10);
          }
          return (value < 0 ? negativeSign : "") + string;
        };
        var CHINESE_INFORMAL_MULTIPLIERS = "\u5341\u767E\u5343\u842C";
        var CHINESE_FORMAL_MULTIPLIERS = "\u62FE\u4F70\u4EDF\u842C";
        var JAPANESE_NEGATIVE = "\u30DE\u30A4\u30CA\u30B9";
        var KOREAN_NEGATIVE = "\uB9C8\uC774\uB108\uC2A4";
        var createCounterText = function(value, type, appendSuffix) {
          var defaultSuffix = appendSuffix ? ". " : "";
          var cjkSuffix = appendSuffix ? "\u3001" : "";
          var koreanSuffix = appendSuffix ? ", " : "";
          var spaceSuffix = appendSuffix ? " " : "";
          switch (type) {
            case 0:
              return "\u2022" + spaceSuffix;
            case 1:
              return "\u25E6" + spaceSuffix;
            case 2:
              return "\u25FE" + spaceSuffix;
            case 5:
              var string = createCounterStyleFromRange(value, 48, 57, true, defaultSuffix);
              return string.length < 4 ? "0" + string : string;
            case 4:
              return createCounterStyleFromSymbols(value, "\u3007\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D", cjkSuffix);
            case 6:
              return createAdditiveCounter(value, 1, 3999, ROMAN_UPPER, 3, defaultSuffix).toLowerCase();
            case 7:
              return createAdditiveCounter(value, 1, 3999, ROMAN_UPPER, 3, defaultSuffix);
            case 8:
              return createCounterStyleFromRange(value, 945, 969, false, defaultSuffix);
            case 9:
              return createCounterStyleFromRange(value, 97, 122, false, defaultSuffix);
            case 10:
              return createCounterStyleFromRange(value, 65, 90, false, defaultSuffix);
            case 11:
              return createCounterStyleFromRange(value, 1632, 1641, true, defaultSuffix);
            case 12:
            case 49:
              return createAdditiveCounter(value, 1, 9999, ARMENIAN, 3, defaultSuffix);
            case 35:
              return createAdditiveCounter(value, 1, 9999, ARMENIAN, 3, defaultSuffix).toLowerCase();
            case 13:
              return createCounterStyleFromRange(value, 2534, 2543, true, defaultSuffix);
            case 14:
            case 30:
              return createCounterStyleFromRange(value, 6112, 6121, true, defaultSuffix);
            case 15:
              return createCounterStyleFromSymbols(value, "\u5B50\u4E11\u5BC5\u536F\u8FB0\u5DF3\u5348\u672A\u7533\u9149\u620C\u4EA5", cjkSuffix);
            case 16:
              return createCounterStyleFromSymbols(value, "\u7532\u4E59\u4E19\u4E01\u620A\u5DF1\u5E9A\u8F9B\u58EC\u7678", cjkSuffix);
            case 17:
            case 48:
              return createCJKCounter(value, "\u96F6\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D", CHINESE_INFORMAL_MULTIPLIERS, "\u8CA0", cjkSuffix, CJK_TEN_COEFFICIENTS | CJK_TEN_HIGH_COEFFICIENTS | CJK_HUNDRED_COEFFICIENTS);
            case 47:
              return createCJKCounter(value, "\u96F6\u58F9\u8CB3\u53C3\u8086\u4F0D\u9678\u67D2\u634C\u7396", CHINESE_FORMAL_MULTIPLIERS, "\u8CA0", cjkSuffix, CJK_ZEROS | CJK_TEN_COEFFICIENTS | CJK_TEN_HIGH_COEFFICIENTS | CJK_HUNDRED_COEFFICIENTS);
            case 42:
              return createCJKCounter(value, "\u96F6\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D", CHINESE_INFORMAL_MULTIPLIERS, "\u8D1F", cjkSuffix, CJK_TEN_COEFFICIENTS | CJK_TEN_HIGH_COEFFICIENTS | CJK_HUNDRED_COEFFICIENTS);
            case 41:
              return createCJKCounter(value, "\u96F6\u58F9\u8D30\u53C1\u8086\u4F0D\u9646\u67D2\u634C\u7396", CHINESE_FORMAL_MULTIPLIERS, "\u8D1F", cjkSuffix, CJK_ZEROS | CJK_TEN_COEFFICIENTS | CJK_TEN_HIGH_COEFFICIENTS | CJK_HUNDRED_COEFFICIENTS);
            case 26:
              return createCJKCounter(value, "\u3007\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D", "\u5341\u767E\u5343\u4E07", JAPANESE_NEGATIVE, cjkSuffix, 0);
            case 25:
              return createCJKCounter(value, "\u96F6\u58F1\u5F10\u53C2\u56DB\u4F0D\u516D\u4E03\u516B\u4E5D", "\u62FE\u767E\u5343\u4E07", JAPANESE_NEGATIVE, cjkSuffix, CJK_ZEROS | CJK_TEN_COEFFICIENTS | CJK_TEN_HIGH_COEFFICIENTS);
            case 31:
              return createCJKCounter(value, "\uC601\uC77C\uC774\uC0BC\uC0AC\uC624\uC721\uCE60\uD314\uAD6C", "\uC2ED\uBC31\uCC9C\uB9CC", KOREAN_NEGATIVE, koreanSuffix, CJK_ZEROS | CJK_TEN_COEFFICIENTS | CJK_TEN_HIGH_COEFFICIENTS);
            case 33:
              return createCJKCounter(value, "\u96F6\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D", "\u5341\u767E\u5343\u842C", KOREAN_NEGATIVE, koreanSuffix, 0);
            case 32:
              return createCJKCounter(value, "\u96F6\u58F9\u8CB3\u53C3\u56DB\u4E94\u516D\u4E03\u516B\u4E5D", "\u62FE\u767E\u5343", KOREAN_NEGATIVE, koreanSuffix, CJK_ZEROS | CJK_TEN_COEFFICIENTS | CJK_TEN_HIGH_COEFFICIENTS);
            case 18:
              return createCounterStyleFromRange(value, 2406, 2415, true, defaultSuffix);
            case 20:
              return createAdditiveCounter(value, 1, 19999, GEORGIAN, 3, defaultSuffix);
            case 21:
              return createCounterStyleFromRange(value, 2790, 2799, true, defaultSuffix);
            case 22:
              return createCounterStyleFromRange(value, 2662, 2671, true, defaultSuffix);
            case 22:
              return createAdditiveCounter(value, 1, 10999, HEBREW, 3, defaultSuffix);
            case 23:
              return createCounterStyleFromSymbols(value, "\u3042\u3044\u3046\u3048\u304A\u304B\u304D\u304F\u3051\u3053\u3055\u3057\u3059\u305B\u305D\u305F\u3061\u3064\u3066\u3068\u306A\u306B\u306C\u306D\u306E\u306F\u3072\u3075\u3078\u307B\u307E\u307F\u3080\u3081\u3082\u3084\u3086\u3088\u3089\u308A\u308B\u308C\u308D\u308F\u3090\u3091\u3092\u3093");
            case 24:
              return createCounterStyleFromSymbols(value, "\u3044\u308D\u306F\u306B\u307B\u3078\u3068\u3061\u308A\u306C\u308B\u3092\u308F\u304B\u3088\u305F\u308C\u305D\u3064\u306D\u306A\u3089\u3080\u3046\u3090\u306E\u304A\u304F\u3084\u307E\u3051\u3075\u3053\u3048\u3066\u3042\u3055\u304D\u3086\u3081\u307F\u3057\u3091\u3072\u3082\u305B\u3059");
            case 27:
              return createCounterStyleFromRange(value, 3302, 3311, true, defaultSuffix);
            case 28:
              return createCounterStyleFromSymbols(value, "\u30A2\u30A4\u30A6\u30A8\u30AA\u30AB\u30AD\u30AF\u30B1\u30B3\u30B5\u30B7\u30B9\u30BB\u30BD\u30BF\u30C1\u30C4\u30C6\u30C8\u30CA\u30CB\u30CC\u30CD\u30CE\u30CF\u30D2\u30D5\u30D8\u30DB\u30DE\u30DF\u30E0\u30E1\u30E2\u30E4\u30E6\u30E8\u30E9\u30EA\u30EB\u30EC\u30ED\u30EF\u30F0\u30F1\u30F2\u30F3", cjkSuffix);
            case 29:
              return createCounterStyleFromSymbols(value, "\u30A4\u30ED\u30CF\u30CB\u30DB\u30D8\u30C8\u30C1\u30EA\u30CC\u30EB\u30F2\u30EF\u30AB\u30E8\u30BF\u30EC\u30BD\u30C4\u30CD\u30CA\u30E9\u30E0\u30A6\u30F0\u30CE\u30AA\u30AF\u30E4\u30DE\u30B1\u30D5\u30B3\u30A8\u30C6\u30A2\u30B5\u30AD\u30E6\u30E1\u30DF\u30B7\u30F1\u30D2\u30E2\u30BB\u30B9", cjkSuffix);
            case 34:
              return createCounterStyleFromRange(value, 3792, 3801, true, defaultSuffix);
            case 37:
              return createCounterStyleFromRange(value, 6160, 6169, true, defaultSuffix);
            case 38:
              return createCounterStyleFromRange(value, 4160, 4169, true, defaultSuffix);
            case 39:
              return createCounterStyleFromRange(value, 2918, 2927, true, defaultSuffix);
            case 40:
              return createCounterStyleFromRange(value, 1776, 1785, true, defaultSuffix);
            case 43:
              return createCounterStyleFromRange(value, 3046, 3055, true, defaultSuffix);
            case 44:
              return createCounterStyleFromRange(value, 3174, 3183, true, defaultSuffix);
            case 45:
              return createCounterStyleFromRange(value, 3664, 3673, true, defaultSuffix);
            case 46:
              return createCounterStyleFromRange(value, 3872, 3881, true, defaultSuffix);
            case 3:
            default:
              return createCounterStyleFromRange(value, 48, 57, true, defaultSuffix);
          }
        };
        var IGNORE_ATTRIBUTE = "data-html2canvas-ignore";
        var DocumentCloner = (
          /** @class */
          (function() {
            function DocumentCloner2(context, element, options) {
              this.context = context;
              this.options = options;
              this.scrolledElements = [];
              this.referenceElement = element;
              this.counters = new CounterState();
              this.quoteDepth = 0;
              if (!element.ownerDocument) {
                throw new Error("Cloned element does not have an owner document");
              }
              this.documentElement = this.cloneNode(element.ownerDocument.documentElement, false);
            }
            DocumentCloner2.prototype.toIFrame = function(ownerDocument, windowSize) {
              var _this = this;
              var iframe = createIFrameContainer(ownerDocument, windowSize);
              if (!iframe.contentWindow) {
                return Promise.reject("Unable to find iframe window");
              }
              var scrollX = ownerDocument.defaultView.pageXOffset;
              var scrollY = ownerDocument.defaultView.pageYOffset;
              var cloneWindow = iframe.contentWindow;
              var documentClone = cloneWindow.document;
              var iframeLoad = iframeLoader(iframe).then(function() {
                return __awaiter(_this, void 0, void 0, function() {
                  var onclone, referenceElement;
                  return __generator(this, function(_a) {
                    switch (_a.label) {
                      case 0:
                        this.scrolledElements.forEach(restoreNodeScroll);
                        if (cloneWindow) {
                          cloneWindow.scrollTo(windowSize.left, windowSize.top);
                          if (/(iPad|iPhone|iPod)/g.test(navigator.userAgent) && (cloneWindow.scrollY !== windowSize.top || cloneWindow.scrollX !== windowSize.left)) {
                            this.context.logger.warn("Unable to restore scroll position for cloned document");
                            this.context.windowBounds = this.context.windowBounds.add(cloneWindow.scrollX - windowSize.left, cloneWindow.scrollY - windowSize.top, 0, 0);
                          }
                        }
                        onclone = this.options.onclone;
                        referenceElement = this.clonedReferenceElement;
                        if (typeof referenceElement === "undefined") {
                          return [2, Promise.reject("Error finding the " + this.referenceElement.nodeName + " in the cloned document")];
                        }
                        if (!(documentClone.fonts && documentClone.fonts.ready)) return [3, 2];
                        return [4, documentClone.fonts.ready];
                      case 1:
                        _a.sent();
                        _a.label = 2;
                      case 2:
                        if (!/(AppleWebKit)/g.test(navigator.userAgent)) return [3, 4];
                        return [4, imagesReady(documentClone)];
                      case 3:
                        _a.sent();
                        _a.label = 4;
                      case 4:
                        if (typeof onclone === "function") {
                          return [2, Promise.resolve().then(function() {
                            return onclone(documentClone, referenceElement);
                          }).then(function() {
                            return iframe;
                          })];
                        }
                        return [2, iframe];
                    }
                  });
                });
              });
              documentClone.open();
              documentClone.write(serializeDoctype(document.doctype) + "<html></html>");
              restoreOwnerScroll(this.referenceElement.ownerDocument, scrollX, scrollY);
              documentClone.replaceChild(documentClone.adoptNode(this.documentElement), documentClone.documentElement);
              documentClone.close();
              return iframeLoad;
            };
            DocumentCloner2.prototype.createElementClone = function(node) {
              if (isDebugging(
                node,
                2
                /* CLONE */
              )) {
                debugger;
              }
              if (isCanvasElement(node)) {
                return this.createCanvasClone(node);
              }
              if (isVideoElement(node)) {
                return this.createVideoClone(node);
              }
              if (isStyleElement(node)) {
                return this.createStyleClone(node);
              }
              var clone = node.cloneNode(false);
              if (isImageElement(clone)) {
                if (isImageElement(node) && node.currentSrc && node.currentSrc !== node.src) {
                  clone.src = node.currentSrc;
                  clone.srcset = "";
                }
                if (clone.loading === "lazy") {
                  clone.loading = "eager";
                }
              }
              if (isCustomElement(clone)) {
                return this.createCustomElementClone(clone);
              }
              return clone;
            };
            DocumentCloner2.prototype.createCustomElementClone = function(node) {
              var clone = document.createElement("html2canvascustomelement");
              copyCSSStyles(node.style, clone);
              return clone;
            };
            DocumentCloner2.prototype.createStyleClone = function(node) {
              try {
                var sheet = node.sheet;
                if (sheet && sheet.cssRules) {
                  var css = [].slice.call(sheet.cssRules, 0).reduce(function(css2, rule) {
                    if (rule && typeof rule.cssText === "string") {
                      return css2 + rule.cssText;
                    }
                    return css2;
                  }, "");
                  var style = node.cloneNode(false);
                  style.textContent = css;
                  return style;
                }
              } catch (e2) {
                this.context.logger.error("Unable to access cssRules property", e2);
                if (e2.name !== "SecurityError") {
                  throw e2;
                }
              }
              return node.cloneNode(false);
            };
            DocumentCloner2.prototype.createCanvasClone = function(canvas) {
              var _a;
              if (this.options.inlineImages && canvas.ownerDocument) {
                var img = canvas.ownerDocument.createElement("img");
                try {
                  img.src = canvas.toDataURL();
                  return img;
                } catch (e2) {
                  this.context.logger.info("Unable to inline canvas contents, canvas is tainted", canvas);
                }
              }
              var clonedCanvas = canvas.cloneNode(false);
              try {
                clonedCanvas.width = canvas.width;
                clonedCanvas.height = canvas.height;
                var ctx = canvas.getContext("2d");
                var clonedCtx = clonedCanvas.getContext("2d");
                if (clonedCtx) {
                  if (!this.options.allowTaint && ctx) {
                    clonedCtx.putImageData(ctx.getImageData(0, 0, canvas.width, canvas.height), 0, 0);
                  } else {
                    var gl = (_a = canvas.getContext("webgl2")) !== null && _a !== void 0 ? _a : canvas.getContext("webgl");
                    if (gl) {
                      var attribs = gl.getContextAttributes();
                      if ((attribs === null || attribs === void 0 ? void 0 : attribs.preserveDrawingBuffer) === false) {
                        this.context.logger.warn("Unable to clone WebGL context as it has preserveDrawingBuffer=false", canvas);
                      }
                    }
                    clonedCtx.drawImage(canvas, 0, 0);
                  }
                }
                return clonedCanvas;
              } catch (e2) {
                this.context.logger.info("Unable to clone canvas as it is tainted", canvas);
              }
              return clonedCanvas;
            };
            DocumentCloner2.prototype.createVideoClone = function(video) {
              var canvas = video.ownerDocument.createElement("canvas");
              canvas.width = video.offsetWidth;
              canvas.height = video.offsetHeight;
              var ctx = canvas.getContext("2d");
              try {
                if (ctx) {
                  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                  if (!this.options.allowTaint) {
                    ctx.getImageData(0, 0, canvas.width, canvas.height);
                  }
                }
                return canvas;
              } catch (e2) {
                this.context.logger.info("Unable to clone video as it is tainted", video);
              }
              var blankCanvas = video.ownerDocument.createElement("canvas");
              blankCanvas.width = video.offsetWidth;
              blankCanvas.height = video.offsetHeight;
              return blankCanvas;
            };
            DocumentCloner2.prototype.appendChildNode = function(clone, child, copyStyles) {
              if (!isElementNode(child) || !isScriptElement(child) && !child.hasAttribute(IGNORE_ATTRIBUTE) && (typeof this.options.ignoreElements !== "function" || !this.options.ignoreElements(child))) {
                if (!this.options.copyStyles || !isElementNode(child) || !isStyleElement(child)) {
                  clone.appendChild(this.cloneNode(child, copyStyles));
                }
              }
            };
            DocumentCloner2.prototype.cloneChildNodes = function(node, clone, copyStyles) {
              var _this = this;
              for (var child = node.shadowRoot ? node.shadowRoot.firstChild : node.firstChild; child; child = child.nextSibling) {
                if (isElementNode(child) && isSlotElement(child) && typeof child.assignedNodes === "function") {
                  var assignedNodes = child.assignedNodes();
                  if (assignedNodes.length) {
                    assignedNodes.forEach(function(assignedNode) {
                      return _this.appendChildNode(clone, assignedNode, copyStyles);
                    });
                  }
                } else {
                  this.appendChildNode(clone, child, copyStyles);
                }
              }
            };
            DocumentCloner2.prototype.cloneNode = function(node, copyStyles) {
              if (isTextNode(node)) {
                return document.createTextNode(node.data);
              }
              if (!node.ownerDocument) {
                return node.cloneNode(false);
              }
              var window2 = node.ownerDocument.defaultView;
              if (window2 && isElementNode(node) && (isHTMLElementNode(node) || isSVGElementNode(node))) {
                var clone = this.createElementClone(node);
                clone.style.transitionProperty = "none";
                var style = window2.getComputedStyle(node);
                var styleBefore = window2.getComputedStyle(node, ":before");
                var styleAfter = window2.getComputedStyle(node, ":after");
                if (this.referenceElement === node && isHTMLElementNode(clone)) {
                  this.clonedReferenceElement = clone;
                }
                if (isBodyElement(clone)) {
                  createPseudoHideStyles(clone);
                }
                var counters = this.counters.parse(new CSSParsedCounterDeclaration(this.context, style));
                var before = this.resolvePseudoContent(node, clone, styleBefore, PseudoElementType.BEFORE);
                if (isCustomElement(node)) {
                  copyStyles = true;
                }
                if (!isVideoElement(node)) {
                  this.cloneChildNodes(node, clone, copyStyles);
                }
                if (before) {
                  clone.insertBefore(before, clone.firstChild);
                }
                var after = this.resolvePseudoContent(node, clone, styleAfter, PseudoElementType.AFTER);
                if (after) {
                  clone.appendChild(after);
                }
                this.counters.pop(counters);
                if (style && (this.options.copyStyles || isSVGElementNode(node)) && !isIFrameElement(node) || copyStyles) {
                  copyCSSStyles(style, clone);
                }
                if (node.scrollTop !== 0 || node.scrollLeft !== 0) {
                  this.scrolledElements.push([clone, node.scrollLeft, node.scrollTop]);
                }
                if ((isTextareaElement(node) || isSelectElement(node)) && (isTextareaElement(clone) || isSelectElement(clone))) {
                  clone.value = node.value;
                }
                return clone;
              }
              return node.cloneNode(false);
            };
            DocumentCloner2.prototype.resolvePseudoContent = function(node, clone, style, pseudoElt) {
              var _this = this;
              if (!style) {
                return;
              }
              var value = style.content;
              var document2 = clone.ownerDocument;
              if (!document2 || !value || value === "none" || value === "-moz-alt-content" || style.display === "none") {
                return;
              }
              this.counters.parse(new CSSParsedCounterDeclaration(this.context, style));
              var declaration = new CSSParsedPseudoDeclaration(this.context, style);
              var anonymousReplacedElement = document2.createElement("html2canvaspseudoelement");
              copyCSSStyles(style, anonymousReplacedElement);
              declaration.content.forEach(function(token) {
                if (token.type === 0) {
                  anonymousReplacedElement.appendChild(document2.createTextNode(token.value));
                } else if (token.type === 22) {
                  var img = document2.createElement("img");
                  img.src = token.value;
                  img.style.opacity = "1";
                  anonymousReplacedElement.appendChild(img);
                } else if (token.type === 18) {
                  if (token.name === "attr") {
                    var attr = token.values.filter(isIdentToken);
                    if (attr.length) {
                      anonymousReplacedElement.appendChild(document2.createTextNode(node.getAttribute(attr[0].value) || ""));
                    }
                  } else if (token.name === "counter") {
                    var _a = token.values.filter(nonFunctionArgSeparator), counter = _a[0], counterStyle = _a[1];
                    if (counter && isIdentToken(counter)) {
                      var counterState = _this.counters.getCounterValue(counter.value);
                      var counterType = counterStyle && isIdentToken(counterStyle) ? listStyleType.parse(_this.context, counterStyle.value) : 3;
                      anonymousReplacedElement.appendChild(document2.createTextNode(createCounterText(counterState, counterType, false)));
                    }
                  } else if (token.name === "counters") {
                    var _b = token.values.filter(nonFunctionArgSeparator), counter = _b[0], delim = _b[1], counterStyle = _b[2];
                    if (counter && isIdentToken(counter)) {
                      var counterStates = _this.counters.getCounterValues(counter.value);
                      var counterType_1 = counterStyle && isIdentToken(counterStyle) ? listStyleType.parse(_this.context, counterStyle.value) : 3;
                      var separator = delim && delim.type === 0 ? delim.value : "";
                      var text = counterStates.map(function(value2) {
                        return createCounterText(value2, counterType_1, false);
                      }).join(separator);
                      anonymousReplacedElement.appendChild(document2.createTextNode(text));
                    }
                  } else ;
                } else if (token.type === 20) {
                  switch (token.value) {
                    case "open-quote":
                      anonymousReplacedElement.appendChild(document2.createTextNode(getQuote(declaration.quotes, _this.quoteDepth++, true)));
                      break;
                    case "close-quote":
                      anonymousReplacedElement.appendChild(document2.createTextNode(getQuote(declaration.quotes, --_this.quoteDepth, false)));
                      break;
                    default:
                      anonymousReplacedElement.appendChild(document2.createTextNode(token.value));
                  }
                }
              });
              anonymousReplacedElement.className = PSEUDO_HIDE_ELEMENT_CLASS_BEFORE + " " + PSEUDO_HIDE_ELEMENT_CLASS_AFTER;
              var newClassName = pseudoElt === PseudoElementType.BEFORE ? " " + PSEUDO_HIDE_ELEMENT_CLASS_BEFORE : " " + PSEUDO_HIDE_ELEMENT_CLASS_AFTER;
              if (isSVGElementNode(clone)) {
                clone.className.baseValue += newClassName;
              } else {
                clone.className += newClassName;
              }
              return anonymousReplacedElement;
            };
            DocumentCloner2.destroy = function(container) {
              if (container.parentNode) {
                container.parentNode.removeChild(container);
                return true;
              }
              return false;
            };
            return DocumentCloner2;
          })()
        );
        var PseudoElementType;
        (function(PseudoElementType2) {
          PseudoElementType2[PseudoElementType2["BEFORE"] = 0] = "BEFORE";
          PseudoElementType2[PseudoElementType2["AFTER"] = 1] = "AFTER";
        })(PseudoElementType || (PseudoElementType = {}));
        var createIFrameContainer = function(ownerDocument, bounds) {
          var cloneIframeContainer = ownerDocument.createElement("iframe");
          cloneIframeContainer.className = "html2canvas-container";
          cloneIframeContainer.style.visibility = "hidden";
          cloneIframeContainer.style.position = "fixed";
          cloneIframeContainer.style.left = "-10000px";
          cloneIframeContainer.style.top = "0px";
          cloneIframeContainer.style.border = "0";
          cloneIframeContainer.width = bounds.width.toString();
          cloneIframeContainer.height = bounds.height.toString();
          cloneIframeContainer.scrolling = "no";
          cloneIframeContainer.setAttribute(IGNORE_ATTRIBUTE, "true");
          ownerDocument.body.appendChild(cloneIframeContainer);
          return cloneIframeContainer;
        };
        var imageReady = function(img) {
          return new Promise(function(resolve) {
            if (img.complete) {
              resolve();
              return;
            }
            if (!img.src) {
              resolve();
              return;
            }
            img.onload = resolve;
            img.onerror = resolve;
          });
        };
        var imagesReady = function(document2) {
          return Promise.all([].slice.call(document2.images, 0).map(imageReady));
        };
        var iframeLoader = function(iframe) {
          return new Promise(function(resolve, reject) {
            var cloneWindow = iframe.contentWindow;
            if (!cloneWindow) {
              return reject("No window assigned for iframe");
            }
            var documentClone = cloneWindow.document;
            cloneWindow.onload = iframe.onload = function() {
              cloneWindow.onload = iframe.onload = null;
              var interval = setInterval(function() {
                if (documentClone.body.childNodes.length > 0 && documentClone.readyState === "complete") {
                  clearInterval(interval);
                  resolve(iframe);
                }
              }, 50);
            };
          });
        };
        var ignoredStyleProperties = [
          "all",
          "d",
          "content"
          // Safari shows pseudoelements if content is set
        ];
        var copyCSSStyles = function(style, target) {
          for (var i2 = style.length - 1; i2 >= 0; i2--) {
            var property = style.item(i2);
            if (ignoredStyleProperties.indexOf(property) === -1) {
              target.style.setProperty(property, style.getPropertyValue(property));
            }
          }
          return target;
        };
        var serializeDoctype = function(doctype) {
          var str = "";
          if (doctype) {
            str += "<!DOCTYPE ";
            if (doctype.name) {
              str += doctype.name;
            }
            if (doctype.internalSubset) {
              str += doctype.internalSubset;
            }
            if (doctype.publicId) {
              str += '"' + doctype.publicId + '"';
            }
            if (doctype.systemId) {
              str += '"' + doctype.systemId + '"';
            }
            str += ">";
          }
          return str;
        };
        var restoreOwnerScroll = function(ownerDocument, x, y) {
          if (ownerDocument && ownerDocument.defaultView && (x !== ownerDocument.defaultView.pageXOffset || y !== ownerDocument.defaultView.pageYOffset)) {
            ownerDocument.defaultView.scrollTo(x, y);
          }
        };
        var restoreNodeScroll = function(_a) {
          var element = _a[0], x = _a[1], y = _a[2];
          element.scrollLeft = x;
          element.scrollTop = y;
        };
        var PSEUDO_BEFORE = ":before";
        var PSEUDO_AFTER = ":after";
        var PSEUDO_HIDE_ELEMENT_CLASS_BEFORE = "___html2canvas___pseudoelement_before";
        var PSEUDO_HIDE_ELEMENT_CLASS_AFTER = "___html2canvas___pseudoelement_after";
        var PSEUDO_HIDE_ELEMENT_STYLE = '{\n    content: "" !important;\n    display: none !important;\n}';
        var createPseudoHideStyles = function(body) {
          createStyles(body, "." + PSEUDO_HIDE_ELEMENT_CLASS_BEFORE + PSEUDO_BEFORE + PSEUDO_HIDE_ELEMENT_STYLE + "\n         ." + PSEUDO_HIDE_ELEMENT_CLASS_AFTER + PSEUDO_AFTER + PSEUDO_HIDE_ELEMENT_STYLE);
        };
        var createStyles = function(body, styles) {
          var document2 = body.ownerDocument;
          if (document2) {
            var style = document2.createElement("style");
            style.textContent = styles;
            body.appendChild(style);
          }
        };
        var CacheStorage = (
          /** @class */
          (function() {
            function CacheStorage2() {
            }
            CacheStorage2.getOrigin = function(url) {
              var link = CacheStorage2._link;
              if (!link) {
                return "about:blank";
              }
              link.href = url;
              link.href = link.href;
              return link.protocol + link.hostname + link.port;
            };
            CacheStorage2.isSameOrigin = function(src) {
              return CacheStorage2.getOrigin(src) === CacheStorage2._origin;
            };
            CacheStorage2.setContext = function(window2) {
              CacheStorage2._link = window2.document.createElement("a");
              CacheStorage2._origin = CacheStorage2.getOrigin(window2.location.href);
            };
            CacheStorage2._origin = "about:blank";
            return CacheStorage2;
          })()
        );
        var Cache = (
          /** @class */
          (function() {
            function Cache2(context, _options) {
              this.context = context;
              this._options = _options;
              this._cache = {};
            }
            Cache2.prototype.addImage = function(src) {
              var result = Promise.resolve();
              if (this.has(src)) {
                return result;
              }
              if (isBlobImage(src) || isRenderable(src)) {
                (this._cache[src] = this.loadImage(src)).catch(function() {
                });
                return result;
              }
              return result;
            };
            Cache2.prototype.match = function(src) {
              return this._cache[src];
            };
            Cache2.prototype.loadImage = function(key) {
              return __awaiter(this, void 0, void 0, function() {
                var isSameOrigin, useCORS, useProxy, src;
                var _this = this;
                return __generator(this, function(_a) {
                  switch (_a.label) {
                    case 0:
                      isSameOrigin = CacheStorage.isSameOrigin(key);
                      useCORS = !isInlineImage(key) && this._options.useCORS === true && FEATURES.SUPPORT_CORS_IMAGES && !isSameOrigin;
                      useProxy = !isInlineImage(key) && !isSameOrigin && !isBlobImage(key) && typeof this._options.proxy === "string" && FEATURES.SUPPORT_CORS_XHR && !useCORS;
                      if (!isSameOrigin && this._options.allowTaint === false && !isInlineImage(key) && !isBlobImage(key) && !useProxy && !useCORS) {
                        return [
                          2
                          /*return*/
                        ];
                      }
                      src = key;
                      if (!useProxy) return [3, 2];
                      return [4, this.proxy(src)];
                    case 1:
                      src = _a.sent();
                      _a.label = 2;
                    case 2:
                      this.context.logger.debug("Added image " + key.substring(0, 256));
                      return [4, new Promise(function(resolve, reject) {
                        var img = new Image();
                        img.onload = function() {
                          return resolve(img);
                        };
                        img.onerror = reject;
                        if (isInlineBase64Image(src) || useCORS) {
                          img.crossOrigin = "anonymous";
                        }
                        img.src = src;
                        if (img.complete === true) {
                          setTimeout(function() {
                            return resolve(img);
                          }, 500);
                        }
                        if (_this._options.imageTimeout > 0) {
                          setTimeout(function() {
                            return reject("Timed out (" + _this._options.imageTimeout + "ms) loading image");
                          }, _this._options.imageTimeout);
                        }
                      })];
                    case 3:
                      return [2, _a.sent()];
                  }
                });
              });
            };
            Cache2.prototype.has = function(key) {
              return typeof this._cache[key] !== "undefined";
            };
            Cache2.prototype.keys = function() {
              return Promise.resolve(Object.keys(this._cache));
            };
            Cache2.prototype.proxy = function(src) {
              var _this = this;
              var proxy = this._options.proxy;
              if (!proxy) {
                throw new Error("No proxy defined");
              }
              var key = src.substring(0, 256);
              return new Promise(function(resolve, reject) {
                var responseType = FEATURES.SUPPORT_RESPONSE_TYPE ? "blob" : "text";
                var xhr = new XMLHttpRequest();
                xhr.onload = function() {
                  if (xhr.status === 200) {
                    if (responseType === "text") {
                      resolve(xhr.response);
                    } else {
                      var reader_1 = new FileReader();
                      reader_1.addEventListener("load", function() {
                        return resolve(reader_1.result);
                      }, false);
                      reader_1.addEventListener("error", function(e2) {
                        return reject(e2);
                      }, false);
                      reader_1.readAsDataURL(xhr.response);
                    }
                  } else {
                    reject("Failed to proxy resource " + key + " with status code " + xhr.status);
                  }
                };
                xhr.onerror = reject;
                var queryString = proxy.indexOf("?") > -1 ? "&" : "?";
                xhr.open("GET", "" + proxy + queryString + "url=" + encodeURIComponent(src) + "&responseType=" + responseType);
                if (responseType !== "text" && xhr instanceof XMLHttpRequest) {
                  xhr.responseType = responseType;
                }
                if (_this._options.imageTimeout) {
                  var timeout_1 = _this._options.imageTimeout;
                  xhr.timeout = timeout_1;
                  xhr.ontimeout = function() {
                    return reject("Timed out (" + timeout_1 + "ms) proxying " + key);
                  };
                }
                xhr.send();
              });
            };
            return Cache2;
          })()
        );
        var INLINE_SVG = /^data:image\/svg\+xml/i;
        var INLINE_BASE64 = /^data:image\/.*;base64,/i;
        var INLINE_IMG = /^data:image\/.*/i;
        var isRenderable = function(src) {
          return FEATURES.SUPPORT_SVG_DRAWING || !isSVG(src);
        };
        var isInlineImage = function(src) {
          return INLINE_IMG.test(src);
        };
        var isInlineBase64Image = function(src) {
          return INLINE_BASE64.test(src);
        };
        var isBlobImage = function(src) {
          return src.substr(0, 4) === "blob";
        };
        var isSVG = function(src) {
          return src.substr(-3).toLowerCase() === "svg" || INLINE_SVG.test(src);
        };
        var Vector = (
          /** @class */
          (function() {
            function Vector2(x, y) {
              this.type = 0;
              this.x = x;
              this.y = y;
            }
            Vector2.prototype.add = function(deltaX, deltaY) {
              return new Vector2(this.x + deltaX, this.y + deltaY);
            };
            return Vector2;
          })()
        );
        var lerp = function(a2, b, t) {
          return new Vector(a2.x + (b.x - a2.x) * t, a2.y + (b.y - a2.y) * t);
        };
        var BezierCurve = (
          /** @class */
          (function() {
            function BezierCurve2(start, startControl, endControl, end) {
              this.type = 1;
              this.start = start;
              this.startControl = startControl;
              this.endControl = endControl;
              this.end = end;
            }
            BezierCurve2.prototype.subdivide = function(t, firstHalf) {
              var ab = lerp(this.start, this.startControl, t);
              var bc = lerp(this.startControl, this.endControl, t);
              var cd = lerp(this.endControl, this.end, t);
              var abbc = lerp(ab, bc, t);
              var bccd = lerp(bc, cd, t);
              var dest = lerp(abbc, bccd, t);
              return firstHalf ? new BezierCurve2(this.start, ab, abbc, dest) : new BezierCurve2(dest, bccd, cd, this.end);
            };
            BezierCurve2.prototype.add = function(deltaX, deltaY) {
              return new BezierCurve2(this.start.add(deltaX, deltaY), this.startControl.add(deltaX, deltaY), this.endControl.add(deltaX, deltaY), this.end.add(deltaX, deltaY));
            };
            BezierCurve2.prototype.reverse = function() {
              return new BezierCurve2(this.end, this.endControl, this.startControl, this.start);
            };
            return BezierCurve2;
          })()
        );
        var isBezierCurve = function(path) {
          return path.type === 1;
        };
        var BoundCurves = (
          /** @class */
          /* @__PURE__ */ (function() {
            function BoundCurves2(element) {
              var styles = element.styles;
              var bounds = element.bounds;
              var _a = getAbsoluteValueForTuple(styles.borderTopLeftRadius, bounds.width, bounds.height), tlh = _a[0], tlv = _a[1];
              var _b = getAbsoluteValueForTuple(styles.borderTopRightRadius, bounds.width, bounds.height), trh = _b[0], trv = _b[1];
              var _c = getAbsoluteValueForTuple(styles.borderBottomRightRadius, bounds.width, bounds.height), brh = _c[0], brv = _c[1];
              var _d = getAbsoluteValueForTuple(styles.borderBottomLeftRadius, bounds.width, bounds.height), blh = _d[0], blv = _d[1];
              var factors = [];
              factors.push((tlh + trh) / bounds.width);
              factors.push((blh + brh) / bounds.width);
              factors.push((tlv + blv) / bounds.height);
              factors.push((trv + brv) / bounds.height);
              var maxFactor = Math.max.apply(Math, factors);
              if (maxFactor > 1) {
                tlh /= maxFactor;
                tlv /= maxFactor;
                trh /= maxFactor;
                trv /= maxFactor;
                brh /= maxFactor;
                brv /= maxFactor;
                blh /= maxFactor;
                blv /= maxFactor;
              }
              var topWidth = bounds.width - trh;
              var rightHeight = bounds.height - brv;
              var bottomWidth = bounds.width - brh;
              var leftHeight = bounds.height - blv;
              var borderTopWidth2 = styles.borderTopWidth;
              var borderRightWidth2 = styles.borderRightWidth;
              var borderBottomWidth2 = styles.borderBottomWidth;
              var borderLeftWidth2 = styles.borderLeftWidth;
              var paddingTop2 = getAbsoluteValue(styles.paddingTop, element.bounds.width);
              var paddingRight2 = getAbsoluteValue(styles.paddingRight, element.bounds.width);
              var paddingBottom2 = getAbsoluteValue(styles.paddingBottom, element.bounds.width);
              var paddingLeft2 = getAbsoluteValue(styles.paddingLeft, element.bounds.width);
              this.topLeftBorderDoubleOuterBox = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2 / 3, bounds.top + borderTopWidth2 / 3, tlh - borderLeftWidth2 / 3, tlv - borderTopWidth2 / 3, CORNER.TOP_LEFT) : new Vector(bounds.left + borderLeftWidth2 / 3, bounds.top + borderTopWidth2 / 3);
              this.topRightBorderDoubleOuterBox = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left + topWidth, bounds.top + borderTopWidth2 / 3, trh - borderRightWidth2 / 3, trv - borderTopWidth2 / 3, CORNER.TOP_RIGHT) : new Vector(bounds.left + bounds.width - borderRightWidth2 / 3, bounds.top + borderTopWidth2 / 3);
              this.bottomRightBorderDoubleOuterBox = brh > 0 || brv > 0 ? getCurvePoints(bounds.left + bottomWidth, bounds.top + rightHeight, brh - borderRightWidth2 / 3, brv - borderBottomWidth2 / 3, CORNER.BOTTOM_RIGHT) : new Vector(bounds.left + bounds.width - borderRightWidth2 / 3, bounds.top + bounds.height - borderBottomWidth2 / 3);
              this.bottomLeftBorderDoubleOuterBox = blh > 0 || blv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2 / 3, bounds.top + leftHeight, blh - borderLeftWidth2 / 3, blv - borderBottomWidth2 / 3, CORNER.BOTTOM_LEFT) : new Vector(bounds.left + borderLeftWidth2 / 3, bounds.top + bounds.height - borderBottomWidth2 / 3);
              this.topLeftBorderDoubleInnerBox = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2 * 2 / 3, bounds.top + borderTopWidth2 * 2 / 3, tlh - borderLeftWidth2 * 2 / 3, tlv - borderTopWidth2 * 2 / 3, CORNER.TOP_LEFT) : new Vector(bounds.left + borderLeftWidth2 * 2 / 3, bounds.top + borderTopWidth2 * 2 / 3);
              this.topRightBorderDoubleInnerBox = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left + topWidth, bounds.top + borderTopWidth2 * 2 / 3, trh - borderRightWidth2 * 2 / 3, trv - borderTopWidth2 * 2 / 3, CORNER.TOP_RIGHT) : new Vector(bounds.left + bounds.width - borderRightWidth2 * 2 / 3, bounds.top + borderTopWidth2 * 2 / 3);
              this.bottomRightBorderDoubleInnerBox = brh > 0 || brv > 0 ? getCurvePoints(bounds.left + bottomWidth, bounds.top + rightHeight, brh - borderRightWidth2 * 2 / 3, brv - borderBottomWidth2 * 2 / 3, CORNER.BOTTOM_RIGHT) : new Vector(bounds.left + bounds.width - borderRightWidth2 * 2 / 3, bounds.top + bounds.height - borderBottomWidth2 * 2 / 3);
              this.bottomLeftBorderDoubleInnerBox = blh > 0 || blv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2 * 2 / 3, bounds.top + leftHeight, blh - borderLeftWidth2 * 2 / 3, blv - borderBottomWidth2 * 2 / 3, CORNER.BOTTOM_LEFT) : new Vector(bounds.left + borderLeftWidth2 * 2 / 3, bounds.top + bounds.height - borderBottomWidth2 * 2 / 3);
              this.topLeftBorderStroke = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2 / 2, bounds.top + borderTopWidth2 / 2, tlh - borderLeftWidth2 / 2, tlv - borderTopWidth2 / 2, CORNER.TOP_LEFT) : new Vector(bounds.left + borderLeftWidth2 / 2, bounds.top + borderTopWidth2 / 2);
              this.topRightBorderStroke = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left + topWidth, bounds.top + borderTopWidth2 / 2, trh - borderRightWidth2 / 2, trv - borderTopWidth2 / 2, CORNER.TOP_RIGHT) : new Vector(bounds.left + bounds.width - borderRightWidth2 / 2, bounds.top + borderTopWidth2 / 2);
              this.bottomRightBorderStroke = brh > 0 || brv > 0 ? getCurvePoints(bounds.left + bottomWidth, bounds.top + rightHeight, brh - borderRightWidth2 / 2, brv - borderBottomWidth2 / 2, CORNER.BOTTOM_RIGHT) : new Vector(bounds.left + bounds.width - borderRightWidth2 / 2, bounds.top + bounds.height - borderBottomWidth2 / 2);
              this.bottomLeftBorderStroke = blh > 0 || blv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2 / 2, bounds.top + leftHeight, blh - borderLeftWidth2 / 2, blv - borderBottomWidth2 / 2, CORNER.BOTTOM_LEFT) : new Vector(bounds.left + borderLeftWidth2 / 2, bounds.top + bounds.height - borderBottomWidth2 / 2);
              this.topLeftBorderBox = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left, bounds.top, tlh, tlv, CORNER.TOP_LEFT) : new Vector(bounds.left, bounds.top);
              this.topRightBorderBox = trh > 0 || trv > 0 ? getCurvePoints(bounds.left + topWidth, bounds.top, trh, trv, CORNER.TOP_RIGHT) : new Vector(bounds.left + bounds.width, bounds.top);
              this.bottomRightBorderBox = brh > 0 || brv > 0 ? getCurvePoints(bounds.left + bottomWidth, bounds.top + rightHeight, brh, brv, CORNER.BOTTOM_RIGHT) : new Vector(bounds.left + bounds.width, bounds.top + bounds.height);
              this.bottomLeftBorderBox = blh > 0 || blv > 0 ? getCurvePoints(bounds.left, bounds.top + leftHeight, blh, blv, CORNER.BOTTOM_LEFT) : new Vector(bounds.left, bounds.top + bounds.height);
              this.topLeftPaddingBox = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2, bounds.top + borderTopWidth2, Math.max(0, tlh - borderLeftWidth2), Math.max(0, tlv - borderTopWidth2), CORNER.TOP_LEFT) : new Vector(bounds.left + borderLeftWidth2, bounds.top + borderTopWidth2);
              this.topRightPaddingBox = trh > 0 || trv > 0 ? getCurvePoints(bounds.left + Math.min(topWidth, bounds.width - borderRightWidth2), bounds.top + borderTopWidth2, topWidth > bounds.width + borderRightWidth2 ? 0 : Math.max(0, trh - borderRightWidth2), Math.max(0, trv - borderTopWidth2), CORNER.TOP_RIGHT) : new Vector(bounds.left + bounds.width - borderRightWidth2, bounds.top + borderTopWidth2);
              this.bottomRightPaddingBox = brh > 0 || brv > 0 ? getCurvePoints(bounds.left + Math.min(bottomWidth, bounds.width - borderLeftWidth2), bounds.top + Math.min(rightHeight, bounds.height - borderBottomWidth2), Math.max(0, brh - borderRightWidth2), Math.max(0, brv - borderBottomWidth2), CORNER.BOTTOM_RIGHT) : new Vector(bounds.left + bounds.width - borderRightWidth2, bounds.top + bounds.height - borderBottomWidth2);
              this.bottomLeftPaddingBox = blh > 0 || blv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2, bounds.top + Math.min(leftHeight, bounds.height - borderBottomWidth2), Math.max(0, blh - borderLeftWidth2), Math.max(0, blv - borderBottomWidth2), CORNER.BOTTOM_LEFT) : new Vector(bounds.left + borderLeftWidth2, bounds.top + bounds.height - borderBottomWidth2);
              this.topLeftContentBox = tlh > 0 || tlv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2 + paddingLeft2, bounds.top + borderTopWidth2 + paddingTop2, Math.max(0, tlh - (borderLeftWidth2 + paddingLeft2)), Math.max(0, tlv - (borderTopWidth2 + paddingTop2)), CORNER.TOP_LEFT) : new Vector(bounds.left + borderLeftWidth2 + paddingLeft2, bounds.top + borderTopWidth2 + paddingTop2);
              this.topRightContentBox = trh > 0 || trv > 0 ? getCurvePoints(bounds.left + Math.min(topWidth, bounds.width + borderLeftWidth2 + paddingLeft2), bounds.top + borderTopWidth2 + paddingTop2, topWidth > bounds.width + borderLeftWidth2 + paddingLeft2 ? 0 : trh - borderLeftWidth2 + paddingLeft2, trv - (borderTopWidth2 + paddingTop2), CORNER.TOP_RIGHT) : new Vector(bounds.left + bounds.width - (borderRightWidth2 + paddingRight2), bounds.top + borderTopWidth2 + paddingTop2);
              this.bottomRightContentBox = brh > 0 || brv > 0 ? getCurvePoints(bounds.left + Math.min(bottomWidth, bounds.width - (borderLeftWidth2 + paddingLeft2)), bounds.top + Math.min(rightHeight, bounds.height + borderTopWidth2 + paddingTop2), Math.max(0, brh - (borderRightWidth2 + paddingRight2)), brv - (borderBottomWidth2 + paddingBottom2), CORNER.BOTTOM_RIGHT) : new Vector(bounds.left + bounds.width - (borderRightWidth2 + paddingRight2), bounds.top + bounds.height - (borderBottomWidth2 + paddingBottom2));
              this.bottomLeftContentBox = blh > 0 || blv > 0 ? getCurvePoints(bounds.left + borderLeftWidth2 + paddingLeft2, bounds.top + leftHeight, Math.max(0, blh - (borderLeftWidth2 + paddingLeft2)), blv - (borderBottomWidth2 + paddingBottom2), CORNER.BOTTOM_LEFT) : new Vector(bounds.left + borderLeftWidth2 + paddingLeft2, bounds.top + bounds.height - (borderBottomWidth2 + paddingBottom2));
            }
            return BoundCurves2;
          })()
        );
        var CORNER;
        (function(CORNER2) {
          CORNER2[CORNER2["TOP_LEFT"] = 0] = "TOP_LEFT";
          CORNER2[CORNER2["TOP_RIGHT"] = 1] = "TOP_RIGHT";
          CORNER2[CORNER2["BOTTOM_RIGHT"] = 2] = "BOTTOM_RIGHT";
          CORNER2[CORNER2["BOTTOM_LEFT"] = 3] = "BOTTOM_LEFT";
        })(CORNER || (CORNER = {}));
        var getCurvePoints = function(x, y, r1, r2, position2) {
          var kappa = 4 * ((Math.sqrt(2) - 1) / 3);
          var ox = r1 * kappa;
          var oy = r2 * kappa;
          var xm = x + r1;
          var ym = y + r2;
          switch (position2) {
            case CORNER.TOP_LEFT:
              return new BezierCurve(new Vector(x, ym), new Vector(x, ym - oy), new Vector(xm - ox, y), new Vector(xm, y));
            case CORNER.TOP_RIGHT:
              return new BezierCurve(new Vector(x, y), new Vector(x + ox, y), new Vector(xm, ym - oy), new Vector(xm, ym));
            case CORNER.BOTTOM_RIGHT:
              return new BezierCurve(new Vector(xm, y), new Vector(xm, y + oy), new Vector(x + ox, ym), new Vector(x, ym));
            case CORNER.BOTTOM_LEFT:
            default:
              return new BezierCurve(new Vector(xm, ym), new Vector(xm - ox, ym), new Vector(x, y + oy), new Vector(x, y));
          }
        };
        var calculateBorderBoxPath = function(curves) {
          return [curves.topLeftBorderBox, curves.topRightBorderBox, curves.bottomRightBorderBox, curves.bottomLeftBorderBox];
        };
        var calculateContentBoxPath = function(curves) {
          return [
            curves.topLeftContentBox,
            curves.topRightContentBox,
            curves.bottomRightContentBox,
            curves.bottomLeftContentBox
          ];
        };
        var calculatePaddingBoxPath = function(curves) {
          return [
            curves.topLeftPaddingBox,
            curves.topRightPaddingBox,
            curves.bottomRightPaddingBox,
            curves.bottomLeftPaddingBox
          ];
        };
        var TransformEffect = (
          /** @class */
          /* @__PURE__ */ (function() {
            function TransformEffect2(offsetX, offsetY, matrix2) {
              this.offsetX = offsetX;
              this.offsetY = offsetY;
              this.matrix = matrix2;
              this.type = 0;
              this.target = 2 | 4;
            }
            return TransformEffect2;
          })()
        );
        var ClipEffect = (
          /** @class */
          /* @__PURE__ */ (function() {
            function ClipEffect2(path, target) {
              this.path = path;
              this.target = target;
              this.type = 1;
            }
            return ClipEffect2;
          })()
        );
        var OpacityEffect = (
          /** @class */
          /* @__PURE__ */ (function() {
            function OpacityEffect2(opacity2) {
              this.opacity = opacity2;
              this.type = 2;
              this.target = 2 | 4;
            }
            return OpacityEffect2;
          })()
        );
        var isTransformEffect = function(effect) {
          return effect.type === 0;
        };
        var isClipEffect = function(effect) {
          return effect.type === 1;
        };
        var isOpacityEffect = function(effect) {
          return effect.type === 2;
        };
        var equalPath = function(a2, b) {
          if (a2.length === b.length) {
            return a2.some(function(v, i2) {
              return v === b[i2];
            });
          }
          return false;
        };
        var transformPath = function(path, deltaX, deltaY, deltaW, deltaH) {
          return path.map(function(point, index) {
            switch (index) {
              case 0:
                return point.add(deltaX, deltaY);
              case 1:
                return point.add(deltaX + deltaW, deltaY);
              case 2:
                return point.add(deltaX + deltaW, deltaY + deltaH);
              case 3:
                return point.add(deltaX, deltaY + deltaH);
            }
            return point;
          });
        };
        var StackingContext = (
          /** @class */
          /* @__PURE__ */ (function() {
            function StackingContext2(container) {
              this.element = container;
              this.inlineLevel = [];
              this.nonInlineLevel = [];
              this.negativeZIndex = [];
              this.zeroOrAutoZIndexOrTransformedOrOpacity = [];
              this.positiveZIndex = [];
              this.nonPositionedFloats = [];
              this.nonPositionedInlineLevel = [];
            }
            return StackingContext2;
          })()
        );
        var ElementPaint = (
          /** @class */
          (function() {
            function ElementPaint2(container, parent) {
              this.container = container;
              this.parent = parent;
              this.effects = [];
              this.curves = new BoundCurves(this.container);
              if (this.container.styles.opacity < 1) {
                this.effects.push(new OpacityEffect(this.container.styles.opacity));
              }
              if (this.container.styles.transform !== null) {
                var offsetX = this.container.bounds.left + this.container.styles.transformOrigin[0].number;
                var offsetY = this.container.bounds.top + this.container.styles.transformOrigin[1].number;
                var matrix2 = this.container.styles.transform;
                this.effects.push(new TransformEffect(offsetX, offsetY, matrix2));
              }
              if (this.container.styles.overflowX !== 0) {
                var borderBox = calculateBorderBoxPath(this.curves);
                var paddingBox2 = calculatePaddingBoxPath(this.curves);
                if (equalPath(borderBox, paddingBox2)) {
                  this.effects.push(new ClipEffect(
                    borderBox,
                    2 | 4
                    /* CONTENT */
                  ));
                } else {
                  this.effects.push(new ClipEffect(
                    borderBox,
                    2
                    /* BACKGROUND_BORDERS */
                  ));
                  this.effects.push(new ClipEffect(
                    paddingBox2,
                    4
                    /* CONTENT */
                  ));
                }
              }
            }
            ElementPaint2.prototype.getEffects = function(target) {
              var inFlow = [
                2,
                3
                /* FIXED */
              ].indexOf(this.container.styles.position) === -1;
              var parent = this.parent;
              var effects = this.effects.slice(0);
              while (parent) {
                var croplessEffects = parent.effects.filter(function(effect) {
                  return !isClipEffect(effect);
                });
                if (inFlow || parent.container.styles.position !== 0 || !parent.parent) {
                  effects.unshift.apply(effects, croplessEffects);
                  inFlow = [
                    2,
                    3
                    /* FIXED */
                  ].indexOf(parent.container.styles.position) === -1;
                  if (parent.container.styles.overflowX !== 0) {
                    var borderBox = calculateBorderBoxPath(parent.curves);
                    var paddingBox2 = calculatePaddingBoxPath(parent.curves);
                    if (!equalPath(borderBox, paddingBox2)) {
                      effects.unshift(new ClipEffect(
                        paddingBox2,
                        2 | 4
                        /* CONTENT */
                      ));
                    }
                  }
                } else {
                  effects.unshift.apply(effects, croplessEffects);
                }
                parent = parent.parent;
              }
              return effects.filter(function(effect) {
                return contains(effect.target, target);
              });
            };
            return ElementPaint2;
          })()
        );
        var parseStackTree = function(parent, stackingContext, realStackingContext, listItems) {
          parent.container.elements.forEach(function(child) {
            var treatAsRealStackingContext = contains(
              child.flags,
              4
              /* CREATES_REAL_STACKING_CONTEXT */
            );
            var createsStackingContext2 = contains(
              child.flags,
              2
              /* CREATES_STACKING_CONTEXT */
            );
            var paintContainer = new ElementPaint(child, parent);
            if (contains(
              child.styles.display,
              2048
              /* LIST_ITEM */
            )) {
              listItems.push(paintContainer);
            }
            var listOwnerItems = contains(
              child.flags,
              8
              /* IS_LIST_OWNER */
            ) ? [] : listItems;
            if (treatAsRealStackingContext || createsStackingContext2) {
              var parentStack = treatAsRealStackingContext || child.styles.isPositioned() ? realStackingContext : stackingContext;
              var stack = new StackingContext(paintContainer);
              if (child.styles.isPositioned() || child.styles.opacity < 1 || child.styles.isTransformed()) {
                var order_1 = child.styles.zIndex.order;
                if (order_1 < 0) {
                  var index_1 = 0;
                  parentStack.negativeZIndex.some(function(current, i2) {
                    if (order_1 > current.element.container.styles.zIndex.order) {
                      index_1 = i2;
                      return false;
                    } else if (index_1 > 0) {
                      return true;
                    }
                    return false;
                  });
                  parentStack.negativeZIndex.splice(index_1, 0, stack);
                } else if (order_1 > 0) {
                  var index_2 = 0;
                  parentStack.positiveZIndex.some(function(current, i2) {
                    if (order_1 >= current.element.container.styles.zIndex.order) {
                      index_2 = i2 + 1;
                      return false;
                    } else if (index_2 > 0) {
                      return true;
                    }
                    return false;
                  });
                  parentStack.positiveZIndex.splice(index_2, 0, stack);
                } else {
                  parentStack.zeroOrAutoZIndexOrTransformedOrOpacity.push(stack);
                }
              } else {
                if (child.styles.isFloating()) {
                  parentStack.nonPositionedFloats.push(stack);
                } else {
                  parentStack.nonPositionedInlineLevel.push(stack);
                }
              }
              parseStackTree(paintContainer, stack, treatAsRealStackingContext ? stack : realStackingContext, listOwnerItems);
            } else {
              if (child.styles.isInlineLevel()) {
                stackingContext.inlineLevel.push(paintContainer);
              } else {
                stackingContext.nonInlineLevel.push(paintContainer);
              }
              parseStackTree(paintContainer, stackingContext, realStackingContext, listOwnerItems);
            }
            if (contains(
              child.flags,
              8
              /* IS_LIST_OWNER */
            )) {
              processListItems(child, listOwnerItems);
            }
          });
        };
        var processListItems = function(owner, elements) {
          var numbering = owner instanceof OLElementContainer ? owner.start : 1;
          var reversed = owner instanceof OLElementContainer ? owner.reversed : false;
          for (var i2 = 0; i2 < elements.length; i2++) {
            var item = elements[i2];
            if (item.container instanceof LIElementContainer && typeof item.container.value === "number" && item.container.value !== 0) {
              numbering = item.container.value;
            }
            item.listValue = createCounterText(numbering, item.container.styles.listStyleType, true);
            numbering += reversed ? -1 : 1;
          }
        };
        var parseStackingContexts = function(container) {
          var paintContainer = new ElementPaint(container, null);
          var root = new StackingContext(paintContainer);
          var listItems = [];
          parseStackTree(paintContainer, root, root, listItems);
          processListItems(paintContainer.container, listItems);
          return root;
        };
        var parsePathForBorder = function(curves, borderSide) {
          switch (borderSide) {
            case 0:
              return createPathFromCurves(curves.topLeftBorderBox, curves.topLeftPaddingBox, curves.topRightBorderBox, curves.topRightPaddingBox);
            case 1:
              return createPathFromCurves(curves.topRightBorderBox, curves.topRightPaddingBox, curves.bottomRightBorderBox, curves.bottomRightPaddingBox);
            case 2:
              return createPathFromCurves(curves.bottomRightBorderBox, curves.bottomRightPaddingBox, curves.bottomLeftBorderBox, curves.bottomLeftPaddingBox);
            case 3:
            default:
              return createPathFromCurves(curves.bottomLeftBorderBox, curves.bottomLeftPaddingBox, curves.topLeftBorderBox, curves.topLeftPaddingBox);
          }
        };
        var parsePathForBorderDoubleOuter = function(curves, borderSide) {
          switch (borderSide) {
            case 0:
              return createPathFromCurves(curves.topLeftBorderBox, curves.topLeftBorderDoubleOuterBox, curves.topRightBorderBox, curves.topRightBorderDoubleOuterBox);
            case 1:
              return createPathFromCurves(curves.topRightBorderBox, curves.topRightBorderDoubleOuterBox, curves.bottomRightBorderBox, curves.bottomRightBorderDoubleOuterBox);
            case 2:
              return createPathFromCurves(curves.bottomRightBorderBox, curves.bottomRightBorderDoubleOuterBox, curves.bottomLeftBorderBox, curves.bottomLeftBorderDoubleOuterBox);
            case 3:
            default:
              return createPathFromCurves(curves.bottomLeftBorderBox, curves.bottomLeftBorderDoubleOuterBox, curves.topLeftBorderBox, curves.topLeftBorderDoubleOuterBox);
          }
        };
        var parsePathForBorderDoubleInner = function(curves, borderSide) {
          switch (borderSide) {
            case 0:
              return createPathFromCurves(curves.topLeftBorderDoubleInnerBox, curves.topLeftPaddingBox, curves.topRightBorderDoubleInnerBox, curves.topRightPaddingBox);
            case 1:
              return createPathFromCurves(curves.topRightBorderDoubleInnerBox, curves.topRightPaddingBox, curves.bottomRightBorderDoubleInnerBox, curves.bottomRightPaddingBox);
            case 2:
              return createPathFromCurves(curves.bottomRightBorderDoubleInnerBox, curves.bottomRightPaddingBox, curves.bottomLeftBorderDoubleInnerBox, curves.bottomLeftPaddingBox);
            case 3:
            default:
              return createPathFromCurves(curves.bottomLeftBorderDoubleInnerBox, curves.bottomLeftPaddingBox, curves.topLeftBorderDoubleInnerBox, curves.topLeftPaddingBox);
          }
        };
        var parsePathForBorderStroke = function(curves, borderSide) {
          switch (borderSide) {
            case 0:
              return createStrokePathFromCurves(curves.topLeftBorderStroke, curves.topRightBorderStroke);
            case 1:
              return createStrokePathFromCurves(curves.topRightBorderStroke, curves.bottomRightBorderStroke);
            case 2:
              return createStrokePathFromCurves(curves.bottomRightBorderStroke, curves.bottomLeftBorderStroke);
            case 3:
            default:
              return createStrokePathFromCurves(curves.bottomLeftBorderStroke, curves.topLeftBorderStroke);
          }
        };
        var createStrokePathFromCurves = function(outer1, outer2) {
          var path = [];
          if (isBezierCurve(outer1)) {
            path.push(outer1.subdivide(0.5, false));
          } else {
            path.push(outer1);
          }
          if (isBezierCurve(outer2)) {
            path.push(outer2.subdivide(0.5, true));
          } else {
            path.push(outer2);
          }
          return path;
        };
        var createPathFromCurves = function(outer1, inner1, outer2, inner2) {
          var path = [];
          if (isBezierCurve(outer1)) {
            path.push(outer1.subdivide(0.5, false));
          } else {
            path.push(outer1);
          }
          if (isBezierCurve(outer2)) {
            path.push(outer2.subdivide(0.5, true));
          } else {
            path.push(outer2);
          }
          if (isBezierCurve(inner2)) {
            path.push(inner2.subdivide(0.5, true).reverse());
          } else {
            path.push(inner2);
          }
          if (isBezierCurve(inner1)) {
            path.push(inner1.subdivide(0.5, false).reverse());
          } else {
            path.push(inner1);
          }
          return path;
        };
        var paddingBox = function(element) {
          var bounds = element.bounds;
          var styles = element.styles;
          return bounds.add(styles.borderLeftWidth, styles.borderTopWidth, -(styles.borderRightWidth + styles.borderLeftWidth), -(styles.borderTopWidth + styles.borderBottomWidth));
        };
        var contentBox = function(element) {
          var styles = element.styles;
          var bounds = element.bounds;
          var paddingLeft2 = getAbsoluteValue(styles.paddingLeft, bounds.width);
          var paddingRight2 = getAbsoluteValue(styles.paddingRight, bounds.width);
          var paddingTop2 = getAbsoluteValue(styles.paddingTop, bounds.width);
          var paddingBottom2 = getAbsoluteValue(styles.paddingBottom, bounds.width);
          return bounds.add(paddingLeft2 + styles.borderLeftWidth, paddingTop2 + styles.borderTopWidth, -(styles.borderRightWidth + styles.borderLeftWidth + paddingLeft2 + paddingRight2), -(styles.borderTopWidth + styles.borderBottomWidth + paddingTop2 + paddingBottom2));
        };
        var calculateBackgroundPositioningArea = function(backgroundOrigin2, element) {
          if (backgroundOrigin2 === 0) {
            return element.bounds;
          }
          if (backgroundOrigin2 === 2) {
            return contentBox(element);
          }
          return paddingBox(element);
        };
        var calculateBackgroundPaintingArea = function(backgroundClip2, element) {
          if (backgroundClip2 === 0) {
            return element.bounds;
          }
          if (backgroundClip2 === 2) {
            return contentBox(element);
          }
          return paddingBox(element);
        };
        var calculateBackgroundRendering = function(container, index, intrinsicSize) {
          var backgroundPositioningArea = calculateBackgroundPositioningArea(getBackgroundValueForIndex(container.styles.backgroundOrigin, index), container);
          var backgroundPaintingArea = calculateBackgroundPaintingArea(getBackgroundValueForIndex(container.styles.backgroundClip, index), container);
          var backgroundImageSize = calculateBackgroundSize(getBackgroundValueForIndex(container.styles.backgroundSize, index), intrinsicSize, backgroundPositioningArea);
          var sizeWidth = backgroundImageSize[0], sizeHeight = backgroundImageSize[1];
          var position2 = getAbsoluteValueForTuple(getBackgroundValueForIndex(container.styles.backgroundPosition, index), backgroundPositioningArea.width - sizeWidth, backgroundPositioningArea.height - sizeHeight);
          var path = calculateBackgroundRepeatPath(getBackgroundValueForIndex(container.styles.backgroundRepeat, index), position2, backgroundImageSize, backgroundPositioningArea, backgroundPaintingArea);
          var offsetX = Math.round(backgroundPositioningArea.left + position2[0]);
          var offsetY = Math.round(backgroundPositioningArea.top + position2[1]);
          return [path, offsetX, offsetY, sizeWidth, sizeHeight];
        };
        var isAuto = function(token) {
          return isIdentToken(token) && token.value === BACKGROUND_SIZE.AUTO;
        };
        var hasIntrinsicValue = function(value) {
          return typeof value === "number";
        };
        var calculateBackgroundSize = function(size, _a, bounds) {
          var intrinsicWidth = _a[0], intrinsicHeight = _a[1], intrinsicProportion = _a[2];
          var first = size[0], second = size[1];
          if (!first) {
            return [0, 0];
          }
          if (isLengthPercentage(first) && second && isLengthPercentage(second)) {
            return [getAbsoluteValue(first, bounds.width), getAbsoluteValue(second, bounds.height)];
          }
          var hasIntrinsicProportion = hasIntrinsicValue(intrinsicProportion);
          if (isIdentToken(first) && (first.value === BACKGROUND_SIZE.CONTAIN || first.value === BACKGROUND_SIZE.COVER)) {
            if (hasIntrinsicValue(intrinsicProportion)) {
              var targetRatio = bounds.width / bounds.height;
              return targetRatio < intrinsicProportion !== (first.value === BACKGROUND_SIZE.COVER) ? [bounds.width, bounds.width / intrinsicProportion] : [bounds.height * intrinsicProportion, bounds.height];
            }
            return [bounds.width, bounds.height];
          }
          var hasIntrinsicWidth = hasIntrinsicValue(intrinsicWidth);
          var hasIntrinsicHeight = hasIntrinsicValue(intrinsicHeight);
          var hasIntrinsicDimensions = hasIntrinsicWidth || hasIntrinsicHeight;
          if (isAuto(first) && (!second || isAuto(second))) {
            if (hasIntrinsicWidth && hasIntrinsicHeight) {
              return [intrinsicWidth, intrinsicHeight];
            }
            if (!hasIntrinsicProportion && !hasIntrinsicDimensions) {
              return [bounds.width, bounds.height];
            }
            if (hasIntrinsicDimensions && hasIntrinsicProportion) {
              var width_1 = hasIntrinsicWidth ? intrinsicWidth : intrinsicHeight * intrinsicProportion;
              var height_1 = hasIntrinsicHeight ? intrinsicHeight : intrinsicWidth / intrinsicProportion;
              return [width_1, height_1];
            }
            var width_2 = hasIntrinsicWidth ? intrinsicWidth : bounds.width;
            var height_2 = hasIntrinsicHeight ? intrinsicHeight : bounds.height;
            return [width_2, height_2];
          }
          if (hasIntrinsicProportion) {
            var width_3 = 0;
            var height_3 = 0;
            if (isLengthPercentage(first)) {
              width_3 = getAbsoluteValue(first, bounds.width);
            } else if (isLengthPercentage(second)) {
              height_3 = getAbsoluteValue(second, bounds.height);
            }
            if (isAuto(first)) {
              width_3 = height_3 * intrinsicProportion;
            } else if (!second || isAuto(second)) {
              height_3 = width_3 / intrinsicProportion;
            }
            return [width_3, height_3];
          }
          var width = null;
          var height = null;
          if (isLengthPercentage(first)) {
            width = getAbsoluteValue(first, bounds.width);
          } else if (second && isLengthPercentage(second)) {
            height = getAbsoluteValue(second, bounds.height);
          }
          if (width !== null && (!second || isAuto(second))) {
            height = hasIntrinsicWidth && hasIntrinsicHeight ? width / intrinsicWidth * intrinsicHeight : bounds.height;
          }
          if (height !== null && isAuto(first)) {
            width = hasIntrinsicWidth && hasIntrinsicHeight ? height / intrinsicHeight * intrinsicWidth : bounds.width;
          }
          if (width !== null && height !== null) {
            return [width, height];
          }
          throw new Error("Unable to calculate background-size for element");
        };
        var getBackgroundValueForIndex = function(values, index) {
          var value = values[index];
          if (typeof value === "undefined") {
            return values[0];
          }
          return value;
        };
        var calculateBackgroundRepeatPath = function(repeat, _a, _b, backgroundPositioningArea, backgroundPaintingArea) {
          var x = _a[0], y = _a[1];
          var width = _b[0], height = _b[1];
          switch (repeat) {
            case 2:
              return [
                new Vector(Math.round(backgroundPositioningArea.left), Math.round(backgroundPositioningArea.top + y)),
                new Vector(Math.round(backgroundPositioningArea.left + backgroundPositioningArea.width), Math.round(backgroundPositioningArea.top + y)),
                new Vector(Math.round(backgroundPositioningArea.left + backgroundPositioningArea.width), Math.round(height + backgroundPositioningArea.top + y)),
                new Vector(Math.round(backgroundPositioningArea.left), Math.round(height + backgroundPositioningArea.top + y))
              ];
            case 3:
              return [
                new Vector(Math.round(backgroundPositioningArea.left + x), Math.round(backgroundPositioningArea.top)),
                new Vector(Math.round(backgroundPositioningArea.left + x + width), Math.round(backgroundPositioningArea.top)),
                new Vector(Math.round(backgroundPositioningArea.left + x + width), Math.round(backgroundPositioningArea.height + backgroundPositioningArea.top)),
                new Vector(Math.round(backgroundPositioningArea.left + x), Math.round(backgroundPositioningArea.height + backgroundPositioningArea.top))
              ];
            case 1:
              return [
                new Vector(Math.round(backgroundPositioningArea.left + x), Math.round(backgroundPositioningArea.top + y)),
                new Vector(Math.round(backgroundPositioningArea.left + x + width), Math.round(backgroundPositioningArea.top + y)),
                new Vector(Math.round(backgroundPositioningArea.left + x + width), Math.round(backgroundPositioningArea.top + y + height)),
                new Vector(Math.round(backgroundPositioningArea.left + x), Math.round(backgroundPositioningArea.top + y + height))
              ];
            default:
              return [
                new Vector(Math.round(backgroundPaintingArea.left), Math.round(backgroundPaintingArea.top)),
                new Vector(Math.round(backgroundPaintingArea.left + backgroundPaintingArea.width), Math.round(backgroundPaintingArea.top)),
                new Vector(Math.round(backgroundPaintingArea.left + backgroundPaintingArea.width), Math.round(backgroundPaintingArea.height + backgroundPaintingArea.top)),
                new Vector(Math.round(backgroundPaintingArea.left), Math.round(backgroundPaintingArea.height + backgroundPaintingArea.top))
              ];
          }
        };
        var SMALL_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
        var SAMPLE_TEXT = "Hidden Text";
        var FontMetrics = (
          /** @class */
          (function() {
            function FontMetrics2(document2) {
              this._data = {};
              this._document = document2;
            }
            FontMetrics2.prototype.parseMetrics = function(fontFamily2, fontSize2) {
              var container = this._document.createElement("div");
              var img = this._document.createElement("img");
              var span = this._document.createElement("span");
              var body = this._document.body;
              container.style.visibility = "hidden";
              container.style.fontFamily = fontFamily2;
              container.style.fontSize = fontSize2;
              container.style.margin = "0";
              container.style.padding = "0";
              container.style.whiteSpace = "nowrap";
              body.appendChild(container);
              img.src = SMALL_IMAGE;
              img.width = 1;
              img.height = 1;
              img.style.margin = "0";
              img.style.padding = "0";
              img.style.verticalAlign = "baseline";
              span.style.fontFamily = fontFamily2;
              span.style.fontSize = fontSize2;
              span.style.margin = "0";
              span.style.padding = "0";
              span.appendChild(this._document.createTextNode(SAMPLE_TEXT));
              container.appendChild(span);
              container.appendChild(img);
              var baseline2 = img.offsetTop - span.offsetTop + 2;
              container.removeChild(span);
              container.appendChild(this._document.createTextNode(SAMPLE_TEXT));
              container.style.lineHeight = "normal";
              img.style.verticalAlign = "super";
              var middle = img.offsetTop - container.offsetTop + 2;
              body.removeChild(container);
              return { baseline: baseline2, middle };
            };
            FontMetrics2.prototype.getMetrics = function(fontFamily2, fontSize2) {
              var key = fontFamily2 + " " + fontSize2;
              if (typeof this._data[key] === "undefined") {
                this._data[key] = this.parseMetrics(fontFamily2, fontSize2);
              }
              return this._data[key];
            };
            return FontMetrics2;
          })()
        );
        var Renderer = (
          /** @class */
          /* @__PURE__ */ (function() {
            function Renderer2(context, options) {
              this.context = context;
              this.options = options;
            }
            return Renderer2;
          })()
        );
        var MASK_OFFSET = 1e4;
        var CanvasRenderer = (
          /** @class */
          (function(_super) {
            __extends(CanvasRenderer2, _super);
            function CanvasRenderer2(context, options) {
              var _this = _super.call(this, context, options) || this;
              _this._activeEffects = [];
              _this.canvas = options.canvas ? options.canvas : document.createElement("canvas");
              _this.ctx = _this.canvas.getContext("2d");
              if (!options.canvas) {
                _this.canvas.width = Math.floor(options.width * options.scale);
                _this.canvas.height = Math.floor(options.height * options.scale);
                _this.canvas.style.width = options.width + "px";
                _this.canvas.style.height = options.height + "px";
              }
              _this.fontMetrics = new FontMetrics(document);
              _this.ctx.scale(_this.options.scale, _this.options.scale);
              _this.ctx.translate(-options.x, -options.y);
              _this.ctx.textBaseline = "bottom";
              _this._activeEffects = [];
              _this.context.logger.debug("Canvas renderer initialized (" + options.width + "x" + options.height + ") with scale " + options.scale);
              return _this;
            }
            CanvasRenderer2.prototype.applyEffects = function(effects) {
              var _this = this;
              while (this._activeEffects.length) {
                this.popEffect();
              }
              effects.forEach(function(effect) {
                return _this.applyEffect(effect);
              });
            };
            CanvasRenderer2.prototype.applyEffect = function(effect) {
              this.ctx.save();
              if (isOpacityEffect(effect)) {
                this.ctx.globalAlpha = effect.opacity;
              }
              if (isTransformEffect(effect)) {
                this.ctx.translate(effect.offsetX, effect.offsetY);
                this.ctx.transform(effect.matrix[0], effect.matrix[1], effect.matrix[2], effect.matrix[3], effect.matrix[4], effect.matrix[5]);
                this.ctx.translate(-effect.offsetX, -effect.offsetY);
              }
              if (isClipEffect(effect)) {
                this.path(effect.path);
                this.ctx.clip();
              }
              this._activeEffects.push(effect);
            };
            CanvasRenderer2.prototype.popEffect = function() {
              this._activeEffects.pop();
              this.ctx.restore();
            };
            CanvasRenderer2.prototype.renderStack = function(stack) {
              return __awaiter(this, void 0, void 0, function() {
                var styles;
                return __generator(this, function(_a) {
                  switch (_a.label) {
                    case 0:
                      styles = stack.element.container.styles;
                      if (!styles.isVisible()) return [3, 2];
                      return [4, this.renderStackContent(stack)];
                    case 1:
                      _a.sent();
                      _a.label = 2;
                    case 2:
                      return [
                        2
                        /*return*/
                      ];
                  }
                });
              });
            };
            CanvasRenderer2.prototype.renderNode = function(paint) {
              return __awaiter(this, void 0, void 0, function() {
                return __generator(this, function(_a) {
                  switch (_a.label) {
                    case 0:
                      if (contains(
                        paint.container.flags,
                        16
                        /* DEBUG_RENDER */
                      )) {
                        debugger;
                      }
                      if (!paint.container.styles.isVisible()) return [3, 3];
                      return [4, this.renderNodeBackgroundAndBorders(paint)];
                    case 1:
                      _a.sent();
                      return [4, this.renderNodeContent(paint)];
                    case 2:
                      _a.sent();
                      _a.label = 3;
                    case 3:
                      return [
                        2
                        /*return*/
                      ];
                  }
                });
              });
            };
            CanvasRenderer2.prototype.renderTextWithLetterSpacing = function(text, letterSpacing2, baseline2) {
              var _this = this;
              if (letterSpacing2 === 0) {
                this.ctx.fillText(text.text, text.bounds.left, text.bounds.top + baseline2);
              } else {
                var letters = segmentGraphemes(text.text);
                letters.reduce(function(left, letter) {
                  _this.ctx.fillText(letter, left, text.bounds.top + baseline2);
                  return left + _this.ctx.measureText(letter).width;
                }, text.bounds.left);
              }
            };
            CanvasRenderer2.prototype.createFontStyle = function(styles) {
              var fontVariant2 = styles.fontVariant.filter(function(variant) {
                return variant === "normal" || variant === "small-caps";
              }).join("");
              var fontFamily2 = fixIOSSystemFonts(styles.fontFamily).join(", ");
              var fontSize2 = isDimensionToken(styles.fontSize) ? "" + styles.fontSize.number + styles.fontSize.unit : styles.fontSize.number + "px";
              return [
                [styles.fontStyle, fontVariant2, styles.fontWeight, fontSize2, fontFamily2].join(" "),
                fontFamily2,
                fontSize2
              ];
            };
            CanvasRenderer2.prototype.renderTextNode = function(text, styles) {
              return __awaiter(this, void 0, void 0, function() {
                var _a, font, fontFamily2, fontSize2, _b, baseline2, middle, paintOrder2;
                var _this = this;
                return __generator(this, function(_c) {
                  _a = this.createFontStyle(styles), font = _a[0], fontFamily2 = _a[1], fontSize2 = _a[2];
                  this.ctx.font = font;
                  this.ctx.direction = styles.direction === 1 ? "rtl" : "ltr";
                  this.ctx.textAlign = "left";
                  this.ctx.textBaseline = "alphabetic";
                  _b = this.fontMetrics.getMetrics(fontFamily2, fontSize2), baseline2 = _b.baseline, middle = _b.middle;
                  paintOrder2 = styles.paintOrder;
                  text.textBounds.forEach(function(text2) {
                    paintOrder2.forEach(function(paintOrderLayer) {
                      switch (paintOrderLayer) {
                        case 0:
                          _this.ctx.fillStyle = asString(styles.color);
                          _this.renderTextWithLetterSpacing(text2, styles.letterSpacing, baseline2);
                          var textShadows = styles.textShadow;
                          if (textShadows.length && text2.text.trim().length) {
                            textShadows.slice(0).reverse().forEach(function(textShadow2) {
                              _this.ctx.shadowColor = asString(textShadow2.color);
                              _this.ctx.shadowOffsetX = textShadow2.offsetX.number * _this.options.scale;
                              _this.ctx.shadowOffsetY = textShadow2.offsetY.number * _this.options.scale;
                              _this.ctx.shadowBlur = textShadow2.blur.number;
                              _this.renderTextWithLetterSpacing(text2, styles.letterSpacing, baseline2);
                            });
                            _this.ctx.shadowColor = "";
                            _this.ctx.shadowOffsetX = 0;
                            _this.ctx.shadowOffsetY = 0;
                            _this.ctx.shadowBlur = 0;
                          }
                          if (styles.textDecorationLine.length) {
                            _this.ctx.fillStyle = asString(styles.textDecorationColor || styles.color);
                            styles.textDecorationLine.forEach(function(textDecorationLine2) {
                              switch (textDecorationLine2) {
                                case 1:
                                  _this.ctx.fillRect(text2.bounds.left, Math.round(text2.bounds.top + baseline2), text2.bounds.width, 1);
                                  break;
                                case 2:
                                  _this.ctx.fillRect(text2.bounds.left, Math.round(text2.bounds.top), text2.bounds.width, 1);
                                  break;
                                case 3:
                                  _this.ctx.fillRect(text2.bounds.left, Math.ceil(text2.bounds.top + middle), text2.bounds.width, 1);
                                  break;
                              }
                            });
                          }
                          break;
                        case 1:
                          if (styles.webkitTextStrokeWidth && text2.text.trim().length) {
                            _this.ctx.strokeStyle = asString(styles.webkitTextStrokeColor);
                            _this.ctx.lineWidth = styles.webkitTextStrokeWidth;
                            _this.ctx.lineJoin = !!window.chrome ? "miter" : "round";
                            _this.ctx.strokeText(text2.text, text2.bounds.left, text2.bounds.top + baseline2);
                          }
                          _this.ctx.strokeStyle = "";
                          _this.ctx.lineWidth = 0;
                          _this.ctx.lineJoin = "miter";
                          break;
                      }
                    });
                  });
                  return [
                    2
                    /*return*/
                  ];
                });
              });
            };
            CanvasRenderer2.prototype.renderReplacedElement = function(container, curves, image2) {
              if (image2 && container.intrinsicWidth > 0 && container.intrinsicHeight > 0) {
                var box = contentBox(container);
                var path = calculatePaddingBoxPath(curves);
                this.path(path);
                this.ctx.save();
                this.ctx.clip();
                this.ctx.drawImage(image2, 0, 0, container.intrinsicWidth, container.intrinsicHeight, box.left, box.top, box.width, box.height);
                this.ctx.restore();
              }
            };
            CanvasRenderer2.prototype.renderNodeContent = function(paint) {
              return __awaiter(this, void 0, void 0, function() {
                var container, curves, styles, _i, _a, child, image2, image2, iframeRenderer, canvas, size, _b, fontFamily2, fontSize2, baseline2, bounds, x, textBounds, img, image2, url, fontFamily2, bounds;
                return __generator(this, function(_c) {
                  switch (_c.label) {
                    case 0:
                      this.applyEffects(paint.getEffects(
                        4
                        /* CONTENT */
                      ));
                      container = paint.container;
                      curves = paint.curves;
                      styles = container.styles;
                      _i = 0, _a = container.textNodes;
                      _c.label = 1;
                    case 1:
                      if (!(_i < _a.length)) return [3, 4];
                      child = _a[_i];
                      return [4, this.renderTextNode(child, styles)];
                    case 2:
                      _c.sent();
                      _c.label = 3;
                    case 3:
                      _i++;
                      return [3, 1];
                    case 4:
                      if (!(container instanceof ImageElementContainer)) return [3, 8];
                      _c.label = 5;
                    case 5:
                      _c.trys.push([5, 7, , 8]);
                      return [4, this.context.cache.match(container.src)];
                    case 6:
                      image2 = _c.sent();
                      this.renderReplacedElement(container, curves, image2);
                      return [3, 8];
                    case 7:
                      _c.sent();
                      this.context.logger.error("Error loading image " + container.src);
                      return [3, 8];
                    case 8:
                      if (container instanceof CanvasElementContainer) {
                        this.renderReplacedElement(container, curves, container.canvas);
                      }
                      if (!(container instanceof SVGElementContainer)) return [3, 12];
                      _c.label = 9;
                    case 9:
                      _c.trys.push([9, 11, , 12]);
                      return [4, this.context.cache.match(container.svg)];
                    case 10:
                      image2 = _c.sent();
                      this.renderReplacedElement(container, curves, image2);
                      return [3, 12];
                    case 11:
                      _c.sent();
                      this.context.logger.error("Error loading svg " + container.svg.substring(0, 255));
                      return [3, 12];
                    case 12:
                      if (!(container instanceof IFrameElementContainer && container.tree)) return [3, 14];
                      iframeRenderer = new CanvasRenderer2(this.context, {
                        scale: this.options.scale,
                        backgroundColor: container.backgroundColor,
                        x: 0,
                        y: 0,
                        width: container.width,
                        height: container.height
                      });
                      return [4, iframeRenderer.render(container.tree)];
                    case 13:
                      canvas = _c.sent();
                      if (container.width && container.height) {
                        this.ctx.drawImage(canvas, 0, 0, container.width, container.height, container.bounds.left, container.bounds.top, container.bounds.width, container.bounds.height);
                      }
                      _c.label = 14;
                    case 14:
                      if (container instanceof InputElementContainer) {
                        size = Math.min(container.bounds.width, container.bounds.height);
                        if (container.type === CHECKBOX) {
                          if (container.checked) {
                            this.ctx.save();
                            this.path([
                              new Vector(container.bounds.left + size * 0.39363, container.bounds.top + size * 0.79),
                              new Vector(container.bounds.left + size * 0.16, container.bounds.top + size * 0.5549),
                              new Vector(container.bounds.left + size * 0.27347, container.bounds.top + size * 0.44071),
                              new Vector(container.bounds.left + size * 0.39694, container.bounds.top + size * 0.5649),
                              new Vector(container.bounds.left + size * 0.72983, container.bounds.top + size * 0.23),
                              new Vector(container.bounds.left + size * 0.84, container.bounds.top + size * 0.34085),
                              new Vector(container.bounds.left + size * 0.39363, container.bounds.top + size * 0.79)
                            ]);
                            this.ctx.fillStyle = asString(INPUT_COLOR);
                            this.ctx.fill();
                            this.ctx.restore();
                          }
                        } else if (container.type === RADIO) {
                          if (container.checked) {
                            this.ctx.save();
                            this.ctx.beginPath();
                            this.ctx.arc(container.bounds.left + size / 2, container.bounds.top + size / 2, size / 4, 0, Math.PI * 2, true);
                            this.ctx.fillStyle = asString(INPUT_COLOR);
                            this.ctx.fill();
                            this.ctx.restore();
                          }
                        }
                      }
                      if (isTextInputElement(container) && container.value.length) {
                        _b = this.createFontStyle(styles), fontFamily2 = _b[0], fontSize2 = _b[1];
                        baseline2 = this.fontMetrics.getMetrics(fontFamily2, fontSize2).baseline;
                        this.ctx.font = fontFamily2;
                        this.ctx.fillStyle = asString(styles.color);
                        this.ctx.textBaseline = "alphabetic";
                        this.ctx.textAlign = canvasTextAlign(container.styles.textAlign);
                        bounds = contentBox(container);
                        x = 0;
                        switch (container.styles.textAlign) {
                          case 1:
                            x += bounds.width / 2;
                            break;
                          case 2:
                            x += bounds.width;
                            break;
                        }
                        textBounds = bounds.add(x, 0, 0, -bounds.height / 2 + 1);
                        this.ctx.save();
                        this.path([
                          new Vector(bounds.left, bounds.top),
                          new Vector(bounds.left + bounds.width, bounds.top),
                          new Vector(bounds.left + bounds.width, bounds.top + bounds.height),
                          new Vector(bounds.left, bounds.top + bounds.height)
                        ]);
                        this.ctx.clip();
                        this.renderTextWithLetterSpacing(new TextBounds(container.value, textBounds), styles.letterSpacing, baseline2);
                        this.ctx.restore();
                        this.ctx.textBaseline = "alphabetic";
                        this.ctx.textAlign = "left";
                      }
                      if (!contains(
                        container.styles.display,
                        2048
                        /* LIST_ITEM */
                      )) return [3, 20];
                      if (!(container.styles.listStyleImage !== null)) return [3, 19];
                      img = container.styles.listStyleImage;
                      if (!(img.type === 0)) return [3, 18];
                      image2 = void 0;
                      url = img.url;
                      _c.label = 15;
                    case 15:
                      _c.trys.push([15, 17, , 18]);
                      return [4, this.context.cache.match(url)];
                    case 16:
                      image2 = _c.sent();
                      this.ctx.drawImage(image2, container.bounds.left - (image2.width + 10), container.bounds.top);
                      return [3, 18];
                    case 17:
                      _c.sent();
                      this.context.logger.error("Error loading list-style-image " + url);
                      return [3, 18];
                    case 18:
                      return [3, 20];
                    case 19:
                      if (paint.listValue && container.styles.listStyleType !== -1) {
                        fontFamily2 = this.createFontStyle(styles)[0];
                        this.ctx.font = fontFamily2;
                        this.ctx.fillStyle = asString(styles.color);
                        this.ctx.textBaseline = "middle";
                        this.ctx.textAlign = "right";
                        bounds = new Bounds(container.bounds.left, container.bounds.top + getAbsoluteValue(container.styles.paddingTop, container.bounds.width), container.bounds.width, computeLineHeight(styles.lineHeight, styles.fontSize.number) / 2 + 1);
                        this.renderTextWithLetterSpacing(new TextBounds(paint.listValue, bounds), styles.letterSpacing, computeLineHeight(styles.lineHeight, styles.fontSize.number) / 2 + 2);
                        this.ctx.textBaseline = "bottom";
                        this.ctx.textAlign = "left";
                      }
                      _c.label = 20;
                    case 20:
                      return [
                        2
                        /*return*/
                      ];
                  }
                });
              });
            };
            CanvasRenderer2.prototype.renderStackContent = function(stack) {
              return __awaiter(this, void 0, void 0, function() {
                var _i, _a, child, _b, _c, child, _d, _e, child, _f, _g, child, _h, _j, child, _k, _l, child, _m, _o, child;
                return __generator(this, function(_p) {
                  switch (_p.label) {
                    case 0:
                      if (contains(
                        stack.element.container.flags,
                        16
                        /* DEBUG_RENDER */
                      )) {
                        debugger;
                      }
                      return [4, this.renderNodeBackgroundAndBorders(stack.element)];
                    case 1:
                      _p.sent();
                      _i = 0, _a = stack.negativeZIndex;
                      _p.label = 2;
                    case 2:
                      if (!(_i < _a.length)) return [3, 5];
                      child = _a[_i];
                      return [4, this.renderStack(child)];
                    case 3:
                      _p.sent();
                      _p.label = 4;
                    case 4:
                      _i++;
                      return [3, 2];
                    case 5:
                      return [4, this.renderNodeContent(stack.element)];
                    case 6:
                      _p.sent();
                      _b = 0, _c = stack.nonInlineLevel;
                      _p.label = 7;
                    case 7:
                      if (!(_b < _c.length)) return [3, 10];
                      child = _c[_b];
                      return [4, this.renderNode(child)];
                    case 8:
                      _p.sent();
                      _p.label = 9;
                    case 9:
                      _b++;
                      return [3, 7];
                    case 10:
                      _d = 0, _e = stack.nonPositionedFloats;
                      _p.label = 11;
                    case 11:
                      if (!(_d < _e.length)) return [3, 14];
                      child = _e[_d];
                      return [4, this.renderStack(child)];
                    case 12:
                      _p.sent();
                      _p.label = 13;
                    case 13:
                      _d++;
                      return [3, 11];
                    case 14:
                      _f = 0, _g = stack.nonPositionedInlineLevel;
                      _p.label = 15;
                    case 15:
                      if (!(_f < _g.length)) return [3, 18];
                      child = _g[_f];
                      return [4, this.renderStack(child)];
                    case 16:
                      _p.sent();
                      _p.label = 17;
                    case 17:
                      _f++;
                      return [3, 15];
                    case 18:
                      _h = 0, _j = stack.inlineLevel;
                      _p.label = 19;
                    case 19:
                      if (!(_h < _j.length)) return [3, 22];
                      child = _j[_h];
                      return [4, this.renderNode(child)];
                    case 20:
                      _p.sent();
                      _p.label = 21;
                    case 21:
                      _h++;
                      return [3, 19];
                    case 22:
                      _k = 0, _l = stack.zeroOrAutoZIndexOrTransformedOrOpacity;
                      _p.label = 23;
                    case 23:
                      if (!(_k < _l.length)) return [3, 26];
                      child = _l[_k];
                      return [4, this.renderStack(child)];
                    case 24:
                      _p.sent();
                      _p.label = 25;
                    case 25:
                      _k++;
                      return [3, 23];
                    case 26:
                      _m = 0, _o = stack.positiveZIndex;
                      _p.label = 27;
                    case 27:
                      if (!(_m < _o.length)) return [3, 30];
                      child = _o[_m];
                      return [4, this.renderStack(child)];
                    case 28:
                      _p.sent();
                      _p.label = 29;
                    case 29:
                      _m++;
                      return [3, 27];
                    case 30:
                      return [
                        2
                        /*return*/
                      ];
                  }
                });
              });
            };
            CanvasRenderer2.prototype.mask = function(paths) {
              this.ctx.beginPath();
              this.ctx.moveTo(0, 0);
              this.ctx.lineTo(this.canvas.width, 0);
              this.ctx.lineTo(this.canvas.width, this.canvas.height);
              this.ctx.lineTo(0, this.canvas.height);
              this.ctx.lineTo(0, 0);
              this.formatPath(paths.slice(0).reverse());
              this.ctx.closePath();
            };
            CanvasRenderer2.prototype.path = function(paths) {
              this.ctx.beginPath();
              this.formatPath(paths);
              this.ctx.closePath();
            };
            CanvasRenderer2.prototype.formatPath = function(paths) {
              var _this = this;
              paths.forEach(function(point, index) {
                var start = isBezierCurve(point) ? point.start : point;
                if (index === 0) {
                  _this.ctx.moveTo(start.x, start.y);
                } else {
                  _this.ctx.lineTo(start.x, start.y);
                }
                if (isBezierCurve(point)) {
                  _this.ctx.bezierCurveTo(point.startControl.x, point.startControl.y, point.endControl.x, point.endControl.y, point.end.x, point.end.y);
                }
              });
            };
            CanvasRenderer2.prototype.renderRepeat = function(path, pattern, offsetX, offsetY) {
              this.path(path);
              this.ctx.fillStyle = pattern;
              this.ctx.translate(offsetX, offsetY);
              this.ctx.fill();
              this.ctx.translate(-offsetX, -offsetY);
            };
            CanvasRenderer2.prototype.resizeImage = function(image2, width, height) {
              var _a;
              if (image2.width === width && image2.height === height) {
                return image2;
              }
              var ownerDocument = (_a = this.canvas.ownerDocument) !== null && _a !== void 0 ? _a : document;
              var canvas = ownerDocument.createElement("canvas");
              canvas.width = Math.max(1, width);
              canvas.height = Math.max(1, height);
              var ctx = canvas.getContext("2d");
              ctx.drawImage(image2, 0, 0, image2.width, image2.height, 0, 0, width, height);
              return canvas;
            };
            CanvasRenderer2.prototype.renderBackgroundImage = function(container) {
              return __awaiter(this, void 0, void 0, function() {
                var index, _loop_1, this_1, _i, _a, backgroundImage2;
                return __generator(this, function(_b) {
                  switch (_b.label) {
                    case 0:
                      index = container.styles.backgroundImage.length - 1;
                      _loop_1 = function(backgroundImage3) {
                        var image2, url, _c, path, x, y, width, height, pattern, _d, path, x, y, width, height, _e, lineLength, x0, x1, y0, y1, canvas, ctx, gradient_1, pattern, _f, path, left, top_1, width, height, position2, x, y, _g, rx, ry, radialGradient_1, midX, midY, f2, invF;
                        return __generator(this, function(_h) {
                          switch (_h.label) {
                            case 0:
                              if (!(backgroundImage3.type === 0)) return [3, 5];
                              image2 = void 0;
                              url = backgroundImage3.url;
                              _h.label = 1;
                            case 1:
                              _h.trys.push([1, 3, , 4]);
                              return [4, this_1.context.cache.match(url)];
                            case 2:
                              image2 = _h.sent();
                              return [3, 4];
                            case 3:
                              _h.sent();
                              this_1.context.logger.error("Error loading background-image " + url);
                              return [3, 4];
                            case 4:
                              if (image2) {
                                _c = calculateBackgroundRendering(container, index, [
                                  image2.width,
                                  image2.height,
                                  image2.width / image2.height
                                ]), path = _c[0], x = _c[1], y = _c[2], width = _c[3], height = _c[4];
                                pattern = this_1.ctx.createPattern(this_1.resizeImage(image2, width, height), "repeat");
                                this_1.renderRepeat(path, pattern, x, y);
                              }
                              return [3, 6];
                            case 5:
                              if (isLinearGradient(backgroundImage3)) {
                                _d = calculateBackgroundRendering(container, index, [null, null, null]), path = _d[0], x = _d[1], y = _d[2], width = _d[3], height = _d[4];
                                _e = calculateGradientDirection(backgroundImage3.angle, width, height), lineLength = _e[0], x0 = _e[1], x1 = _e[2], y0 = _e[3], y1 = _e[4];
                                canvas = document.createElement("canvas");
                                canvas.width = width;
                                canvas.height = height;
                                ctx = canvas.getContext("2d");
                                gradient_1 = ctx.createLinearGradient(x0, y0, x1, y1);
                                processColorStops(backgroundImage3.stops, lineLength).forEach(function(colorStop) {
                                  return gradient_1.addColorStop(colorStop.stop, asString(colorStop.color));
                                });
                                ctx.fillStyle = gradient_1;
                                ctx.fillRect(0, 0, width, height);
                                if (width > 0 && height > 0) {
                                  pattern = this_1.ctx.createPattern(canvas, "repeat");
                                  this_1.renderRepeat(path, pattern, x, y);
                                }
                              } else if (isRadialGradient(backgroundImage3)) {
                                _f = calculateBackgroundRendering(container, index, [
                                  null,
                                  null,
                                  null
                                ]), path = _f[0], left = _f[1], top_1 = _f[2], width = _f[3], height = _f[4];
                                position2 = backgroundImage3.position.length === 0 ? [FIFTY_PERCENT] : backgroundImage3.position;
                                x = getAbsoluteValue(position2[0], width);
                                y = getAbsoluteValue(position2[position2.length - 1], height);
                                _g = calculateRadius(backgroundImage3, x, y, width, height), rx = _g[0], ry = _g[1];
                                if (rx > 0 && ry > 0) {
                                  radialGradient_1 = this_1.ctx.createRadialGradient(left + x, top_1 + y, 0, left + x, top_1 + y, rx);
                                  processColorStops(backgroundImage3.stops, rx * 2).forEach(function(colorStop) {
                                    return radialGradient_1.addColorStop(colorStop.stop, asString(colorStop.color));
                                  });
                                  this_1.path(path);
                                  this_1.ctx.fillStyle = radialGradient_1;
                                  if (rx !== ry) {
                                    midX = container.bounds.left + 0.5 * container.bounds.width;
                                    midY = container.bounds.top + 0.5 * container.bounds.height;
                                    f2 = ry / rx;
                                    invF = 1 / f2;
                                    this_1.ctx.save();
                                    this_1.ctx.translate(midX, midY);
                                    this_1.ctx.transform(1, 0, 0, f2, 0, 0);
                                    this_1.ctx.translate(-midX, -midY);
                                    this_1.ctx.fillRect(left, invF * (top_1 - midY) + midY, width, height * invF);
                                    this_1.ctx.restore();
                                  } else {
                                    this_1.ctx.fill();
                                  }
                                }
                              }
                              _h.label = 6;
                            case 6:
                              index--;
                              return [
                                2
                                /*return*/
                              ];
                          }
                        });
                      };
                      this_1 = this;
                      _i = 0, _a = container.styles.backgroundImage.slice(0).reverse();
                      _b.label = 1;
                    case 1:
                      if (!(_i < _a.length)) return [3, 4];
                      backgroundImage2 = _a[_i];
                      return [5, _loop_1(backgroundImage2)];
                    case 2:
                      _b.sent();
                      _b.label = 3;
                    case 3:
                      _i++;
                      return [3, 1];
                    case 4:
                      return [
                        2
                        /*return*/
                      ];
                  }
                });
              });
            };
            CanvasRenderer2.prototype.renderSolidBorder = function(color2, side, curvePoints) {
              return __awaiter(this, void 0, void 0, function() {
                return __generator(this, function(_a) {
                  this.path(parsePathForBorder(curvePoints, side));
                  this.ctx.fillStyle = asString(color2);
                  this.ctx.fill();
                  return [
                    2
                    /*return*/
                  ];
                });
              });
            };
            CanvasRenderer2.prototype.renderDoubleBorder = function(color2, width, side, curvePoints) {
              return __awaiter(this, void 0, void 0, function() {
                var outerPaths, innerPaths;
                return __generator(this, function(_a) {
                  switch (_a.label) {
                    case 0:
                      if (!(width < 3)) return [3, 2];
                      return [4, this.renderSolidBorder(color2, side, curvePoints)];
                    case 1:
                      _a.sent();
                      return [
                        2
                        /*return*/
                      ];
                    case 2:
                      outerPaths = parsePathForBorderDoubleOuter(curvePoints, side);
                      this.path(outerPaths);
                      this.ctx.fillStyle = asString(color2);
                      this.ctx.fill();
                      innerPaths = parsePathForBorderDoubleInner(curvePoints, side);
                      this.path(innerPaths);
                      this.ctx.fill();
                      return [
                        2
                        /*return*/
                      ];
                  }
                });
              });
            };
            CanvasRenderer2.prototype.renderNodeBackgroundAndBorders = function(paint) {
              return __awaiter(this, void 0, void 0, function() {
                var styles, hasBackground, borders, backgroundPaintingArea, side, _i, borders_1, border;
                var _this = this;
                return __generator(this, function(_a) {
                  switch (_a.label) {
                    case 0:
                      this.applyEffects(paint.getEffects(
                        2
                        /* BACKGROUND_BORDERS */
                      ));
                      styles = paint.container.styles;
                      hasBackground = !isTransparent(styles.backgroundColor) || styles.backgroundImage.length;
                      borders = [
                        { style: styles.borderTopStyle, color: styles.borderTopColor, width: styles.borderTopWidth },
                        { style: styles.borderRightStyle, color: styles.borderRightColor, width: styles.borderRightWidth },
                        { style: styles.borderBottomStyle, color: styles.borderBottomColor, width: styles.borderBottomWidth },
                        { style: styles.borderLeftStyle, color: styles.borderLeftColor, width: styles.borderLeftWidth }
                      ];
                      backgroundPaintingArea = calculateBackgroundCurvedPaintingArea(getBackgroundValueForIndex(styles.backgroundClip, 0), paint.curves);
                      if (!(hasBackground || styles.boxShadow.length)) return [3, 2];
                      this.ctx.save();
                      this.path(backgroundPaintingArea);
                      this.ctx.clip();
                      if (!isTransparent(styles.backgroundColor)) {
                        this.ctx.fillStyle = asString(styles.backgroundColor);
                        this.ctx.fill();
                      }
                      return [4, this.renderBackgroundImage(paint.container)];
                    case 1:
                      _a.sent();
                      this.ctx.restore();
                      styles.boxShadow.slice(0).reverse().forEach(function(shadow) {
                        _this.ctx.save();
                        var borderBoxArea = calculateBorderBoxPath(paint.curves);
                        var maskOffset = shadow.inset ? 0 : MASK_OFFSET;
                        var shadowPaintingArea = transformPath(borderBoxArea, -maskOffset + (shadow.inset ? 1 : -1) * shadow.spread.number, (shadow.inset ? 1 : -1) * shadow.spread.number, shadow.spread.number * (shadow.inset ? -2 : 2), shadow.spread.number * (shadow.inset ? -2 : 2));
                        if (shadow.inset) {
                          _this.path(borderBoxArea);
                          _this.ctx.clip();
                          _this.mask(shadowPaintingArea);
                        } else {
                          _this.mask(borderBoxArea);
                          _this.ctx.clip();
                          _this.path(shadowPaintingArea);
                        }
                        _this.ctx.shadowOffsetX = shadow.offsetX.number + maskOffset;
                        _this.ctx.shadowOffsetY = shadow.offsetY.number;
                        _this.ctx.shadowColor = asString(shadow.color);
                        _this.ctx.shadowBlur = shadow.blur.number;
                        _this.ctx.fillStyle = shadow.inset ? asString(shadow.color) : "rgba(0,0,0,1)";
                        _this.ctx.fill();
                        _this.ctx.restore();
                      });
                      _a.label = 2;
                    case 2:
                      side = 0;
                      _i = 0, borders_1 = borders;
                      _a.label = 3;
                    case 3:
                      if (!(_i < borders_1.length)) return [3, 13];
                      border = borders_1[_i];
                      if (!(border.style !== 0 && !isTransparent(border.color) && border.width > 0)) return [3, 11];
                      if (!(border.style === 2)) return [3, 5];
                      return [4, this.renderDashedDottedBorder(
                        border.color,
                        border.width,
                        side,
                        paint.curves,
                        2
                        /* DASHED */
                      )];
                    case 4:
                      _a.sent();
                      return [3, 11];
                    case 5:
                      if (!(border.style === 3)) return [3, 7];
                      return [4, this.renderDashedDottedBorder(
                        border.color,
                        border.width,
                        side,
                        paint.curves,
                        3
                        /* DOTTED */
                      )];
                    case 6:
                      _a.sent();
                      return [3, 11];
                    case 7:
                      if (!(border.style === 4)) return [3, 9];
                      return [4, this.renderDoubleBorder(border.color, border.width, side, paint.curves)];
                    case 8:
                      _a.sent();
                      return [3, 11];
                    case 9:
                      return [4, this.renderSolidBorder(border.color, side, paint.curves)];
                    case 10:
                      _a.sent();
                      _a.label = 11;
                    case 11:
                      side++;
                      _a.label = 12;
                    case 12:
                      _i++;
                      return [3, 3];
                    case 13:
                      return [
                        2
                        /*return*/
                      ];
                  }
                });
              });
            };
            CanvasRenderer2.prototype.renderDashedDottedBorder = function(color2, width, side, curvePoints, style) {
              return __awaiter(this, void 0, void 0, function() {
                var strokePaths, boxPaths, startX, startY, endX, endY, length, dashLength, spaceLength, useLineDash, multiplier, numberOfDashes, minSpace, maxSpace, path1, path2, path1, path2;
                return __generator(this, function(_a) {
                  this.ctx.save();
                  strokePaths = parsePathForBorderStroke(curvePoints, side);
                  boxPaths = parsePathForBorder(curvePoints, side);
                  if (style === 2) {
                    this.path(boxPaths);
                    this.ctx.clip();
                  }
                  if (isBezierCurve(boxPaths[0])) {
                    startX = boxPaths[0].start.x;
                    startY = boxPaths[0].start.y;
                  } else {
                    startX = boxPaths[0].x;
                    startY = boxPaths[0].y;
                  }
                  if (isBezierCurve(boxPaths[1])) {
                    endX = boxPaths[1].end.x;
                    endY = boxPaths[1].end.y;
                  } else {
                    endX = boxPaths[1].x;
                    endY = boxPaths[1].y;
                  }
                  if (side === 0 || side === 2) {
                    length = Math.abs(startX - endX);
                  } else {
                    length = Math.abs(startY - endY);
                  }
                  this.ctx.beginPath();
                  if (style === 3) {
                    this.formatPath(strokePaths);
                  } else {
                    this.formatPath(boxPaths.slice(0, 2));
                  }
                  dashLength = width < 3 ? width * 3 : width * 2;
                  spaceLength = width < 3 ? width * 2 : width;
                  if (style === 3) {
                    dashLength = width;
                    spaceLength = width;
                  }
                  useLineDash = true;
                  if (length <= dashLength * 2) {
                    useLineDash = false;
                  } else if (length <= dashLength * 2 + spaceLength) {
                    multiplier = length / (2 * dashLength + spaceLength);
                    dashLength *= multiplier;
                    spaceLength *= multiplier;
                  } else {
                    numberOfDashes = Math.floor((length + spaceLength) / (dashLength + spaceLength));
                    minSpace = (length - numberOfDashes * dashLength) / (numberOfDashes - 1);
                    maxSpace = (length - (numberOfDashes + 1) * dashLength) / numberOfDashes;
                    spaceLength = maxSpace <= 0 || Math.abs(spaceLength - minSpace) < Math.abs(spaceLength - maxSpace) ? minSpace : maxSpace;
                  }
                  if (useLineDash) {
                    if (style === 3) {
                      this.ctx.setLineDash([0, dashLength + spaceLength]);
                    } else {
                      this.ctx.setLineDash([dashLength, spaceLength]);
                    }
                  }
                  if (style === 3) {
                    this.ctx.lineCap = "round";
                    this.ctx.lineWidth = width;
                  } else {
                    this.ctx.lineWidth = width * 2 + 1.1;
                  }
                  this.ctx.strokeStyle = asString(color2);
                  this.ctx.stroke();
                  this.ctx.setLineDash([]);
                  if (style === 2) {
                    if (isBezierCurve(boxPaths[0])) {
                      path1 = boxPaths[3];
                      path2 = boxPaths[0];
                      this.ctx.beginPath();
                      this.formatPath([new Vector(path1.end.x, path1.end.y), new Vector(path2.start.x, path2.start.y)]);
                      this.ctx.stroke();
                    }
                    if (isBezierCurve(boxPaths[1])) {
                      path1 = boxPaths[1];
                      path2 = boxPaths[2];
                      this.ctx.beginPath();
                      this.formatPath([new Vector(path1.end.x, path1.end.y), new Vector(path2.start.x, path2.start.y)]);
                      this.ctx.stroke();
                    }
                  }
                  this.ctx.restore();
                  return [
                    2
                    /*return*/
                  ];
                });
              });
            };
            CanvasRenderer2.prototype.render = function(element) {
              return __awaiter(this, void 0, void 0, function() {
                var stack;
                return __generator(this, function(_a) {
                  switch (_a.label) {
                    case 0:
                      if (this.options.backgroundColor) {
                        this.ctx.fillStyle = asString(this.options.backgroundColor);
                        this.ctx.fillRect(this.options.x, this.options.y, this.options.width, this.options.height);
                      }
                      stack = parseStackingContexts(element);
                      return [4, this.renderStack(stack)];
                    case 1:
                      _a.sent();
                      this.applyEffects([]);
                      return [2, this.canvas];
                  }
                });
              });
            };
            return CanvasRenderer2;
          })(Renderer)
        );
        var isTextInputElement = function(container) {
          if (container instanceof TextareaElementContainer) {
            return true;
          } else if (container instanceof SelectElementContainer) {
            return true;
          } else if (container instanceof InputElementContainer && container.type !== RADIO && container.type !== CHECKBOX) {
            return true;
          }
          return false;
        };
        var calculateBackgroundCurvedPaintingArea = function(clip, curves) {
          switch (clip) {
            case 0:
              return calculateBorderBoxPath(curves);
            case 2:
              return calculateContentBoxPath(curves);
            case 1:
            default:
              return calculatePaddingBoxPath(curves);
          }
        };
        var canvasTextAlign = function(textAlign2) {
          switch (textAlign2) {
            case 1:
              return "center";
            case 2:
              return "right";
            case 0:
            default:
              return "left";
          }
        };
        var iOSBrokenFonts = ["-apple-system", "system-ui"];
        var fixIOSSystemFonts = function(fontFamilies) {
          return /iPhone OS 15_(0|1)/.test(window.navigator.userAgent) ? fontFamilies.filter(function(fontFamily2) {
            return iOSBrokenFonts.indexOf(fontFamily2) === -1;
          }) : fontFamilies;
        };
        var ForeignObjectRenderer = (
          /** @class */
          (function(_super) {
            __extends(ForeignObjectRenderer2, _super);
            function ForeignObjectRenderer2(context, options) {
              var _this = _super.call(this, context, options) || this;
              _this.canvas = options.canvas ? options.canvas : document.createElement("canvas");
              _this.ctx = _this.canvas.getContext("2d");
              _this.options = options;
              _this.canvas.width = Math.floor(options.width * options.scale);
              _this.canvas.height = Math.floor(options.height * options.scale);
              _this.canvas.style.width = options.width + "px";
              _this.canvas.style.height = options.height + "px";
              _this.ctx.scale(_this.options.scale, _this.options.scale);
              _this.ctx.translate(-options.x, -options.y);
              _this.context.logger.debug("EXPERIMENTAL ForeignObject renderer initialized (" + options.width + "x" + options.height + " at " + options.x + "," + options.y + ") with scale " + options.scale);
              return _this;
            }
            ForeignObjectRenderer2.prototype.render = function(element) {
              return __awaiter(this, void 0, void 0, function() {
                var svg, img;
                return __generator(this, function(_a) {
                  switch (_a.label) {
                    case 0:
                      svg = createForeignObjectSVG(this.options.width * this.options.scale, this.options.height * this.options.scale, this.options.scale, this.options.scale, element);
                      return [4, loadSerializedSVG(svg)];
                    case 1:
                      img = _a.sent();
                      if (this.options.backgroundColor) {
                        this.ctx.fillStyle = asString(this.options.backgroundColor);
                        this.ctx.fillRect(0, 0, this.options.width * this.options.scale, this.options.height * this.options.scale);
                      }
                      this.ctx.drawImage(img, -this.options.x * this.options.scale, -this.options.y * this.options.scale);
                      return [2, this.canvas];
                  }
                });
              });
            };
            return ForeignObjectRenderer2;
          })(Renderer)
        );
        var loadSerializedSVG = function(svg) {
          return new Promise(function(resolve, reject) {
            var img = new Image();
            img.onload = function() {
              resolve(img);
            };
            img.onerror = reject;
            img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
          });
        };
        var Logger = (
          /** @class */
          (function() {
            function Logger2(_a) {
              var id = _a.id, enabled = _a.enabled;
              this.id = id;
              this.enabled = enabled;
              this.start = Date.now();
            }
            Logger2.prototype.debug = function() {
              var args = [];
              for (var _i = 0; _i < arguments.length; _i++) {
                args[_i] = arguments[_i];
              }
              if (this.enabled) {
                if (typeof window !== "undefined" && window.console && typeof console.debug === "function") {
                  console.debug.apply(console, __spreadArray([this.id, this.getTime() + "ms"], args));
                } else {
                  this.info.apply(this, args);
                }
              }
            };
            Logger2.prototype.getTime = function() {
              return Date.now() - this.start;
            };
            Logger2.prototype.info = function() {
              var args = [];
              for (var _i = 0; _i < arguments.length; _i++) {
                args[_i] = arguments[_i];
              }
              if (this.enabled) {
                if (typeof window !== "undefined" && window.console && typeof console.info === "function") {
                  console.info.apply(console, __spreadArray([this.id, this.getTime() + "ms"], args));
                }
              }
            };
            Logger2.prototype.warn = function() {
              var args = [];
              for (var _i = 0; _i < arguments.length; _i++) {
                args[_i] = arguments[_i];
              }
              if (this.enabled) {
                if (typeof window !== "undefined" && window.console && typeof console.warn === "function") {
                  console.warn.apply(console, __spreadArray([this.id, this.getTime() + "ms"], args));
                } else {
                  this.info.apply(this, args);
                }
              }
            };
            Logger2.prototype.error = function() {
              var args = [];
              for (var _i = 0; _i < arguments.length; _i++) {
                args[_i] = arguments[_i];
              }
              if (this.enabled) {
                if (typeof window !== "undefined" && window.console && typeof console.error === "function") {
                  console.error.apply(console, __spreadArray([this.id, this.getTime() + "ms"], args));
                } else {
                  this.info.apply(this, args);
                }
              }
            };
            Logger2.instances = {};
            return Logger2;
          })()
        );
        var Context = (
          /** @class */
          (function() {
            function Context2(options, windowBounds) {
              var _a;
              this.windowBounds = windowBounds;
              this.instanceName = "#" + Context2.instanceCount++;
              this.logger = new Logger({ id: this.instanceName, enabled: options.logging });
              this.cache = (_a = options.cache) !== null && _a !== void 0 ? _a : new Cache(this, options);
            }
            Context2.instanceCount = 1;
            return Context2;
          })()
        );
        var html2canvas = function(element, options) {
          if (options === void 0) {
            options = {};
          }
          return renderElement(element, options);
        };
        if (typeof window !== "undefined") {
          CacheStorage.setContext(window);
        }
        var renderElement = function(element, opts) {
          return __awaiter(void 0, void 0, void 0, function() {
            var ownerDocument, defaultView, resourceOptions, contextOptions, windowOptions, windowBounds, context, foreignObjectRendering, cloneOptions, documentCloner, clonedElement, container, _a, width, height, left, top, backgroundColor2, renderOptions, canvas, renderer, root, renderer;
            var _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t;
            return __generator(this, function(_u) {
              switch (_u.label) {
                case 0:
                  if (!element || typeof element !== "object") {
                    return [2, Promise.reject("Invalid element provided as first argument")];
                  }
                  ownerDocument = element.ownerDocument;
                  if (!ownerDocument) {
                    throw new Error("Element is not attached to a Document");
                  }
                  defaultView = ownerDocument.defaultView;
                  if (!defaultView) {
                    throw new Error("Document is not attached to a Window");
                  }
                  resourceOptions = {
                    allowTaint: (_b = opts.allowTaint) !== null && _b !== void 0 ? _b : false,
                    imageTimeout: (_c = opts.imageTimeout) !== null && _c !== void 0 ? _c : 15e3,
                    proxy: opts.proxy,
                    useCORS: (_d = opts.useCORS) !== null && _d !== void 0 ? _d : false
                  };
                  contextOptions = __assign({ logging: (_e = opts.logging) !== null && _e !== void 0 ? _e : true, cache: opts.cache }, resourceOptions);
                  windowOptions = {
                    windowWidth: (_f = opts.windowWidth) !== null && _f !== void 0 ? _f : defaultView.innerWidth,
                    windowHeight: (_g = opts.windowHeight) !== null && _g !== void 0 ? _g : defaultView.innerHeight,
                    scrollX: (_h = opts.scrollX) !== null && _h !== void 0 ? _h : defaultView.pageXOffset,
                    scrollY: (_j = opts.scrollY) !== null && _j !== void 0 ? _j : defaultView.pageYOffset
                  };
                  windowBounds = new Bounds(windowOptions.scrollX, windowOptions.scrollY, windowOptions.windowWidth, windowOptions.windowHeight);
                  context = new Context(contextOptions, windowBounds);
                  foreignObjectRendering = (_k = opts.foreignObjectRendering) !== null && _k !== void 0 ? _k : false;
                  cloneOptions = {
                    allowTaint: (_l = opts.allowTaint) !== null && _l !== void 0 ? _l : false,
                    onclone: opts.onclone,
                    ignoreElements: opts.ignoreElements,
                    inlineImages: foreignObjectRendering,
                    copyStyles: foreignObjectRendering
                  };
                  context.logger.debug("Starting document clone with size " + windowBounds.width + "x" + windowBounds.height + " scrolled to " + -windowBounds.left + "," + -windowBounds.top);
                  documentCloner = new DocumentCloner(context, element, cloneOptions);
                  clonedElement = documentCloner.clonedReferenceElement;
                  if (!clonedElement) {
                    return [2, Promise.reject("Unable to find element in cloned iframe")];
                  }
                  return [4, documentCloner.toIFrame(ownerDocument, windowBounds)];
                case 1:
                  container = _u.sent();
                  _a = isBodyElement(clonedElement) || isHTMLElement(clonedElement) ? parseDocumentSize(clonedElement.ownerDocument) : parseBounds(context, clonedElement), width = _a.width, height = _a.height, left = _a.left, top = _a.top;
                  backgroundColor2 = parseBackgroundColor(context, clonedElement, opts.backgroundColor);
                  renderOptions = {
                    canvas: opts.canvas,
                    backgroundColor: backgroundColor2,
                    scale: (_o = (_m = opts.scale) !== null && _m !== void 0 ? _m : defaultView.devicePixelRatio) !== null && _o !== void 0 ? _o : 1,
                    x: ((_p = opts.x) !== null && _p !== void 0 ? _p : 0) + left,
                    y: ((_q = opts.y) !== null && _q !== void 0 ? _q : 0) + top,
                    width: (_r = opts.width) !== null && _r !== void 0 ? _r : Math.ceil(width),
                    height: (_s = opts.height) !== null && _s !== void 0 ? _s : Math.ceil(height)
                  };
                  if (!foreignObjectRendering) return [3, 3];
                  context.logger.debug("Document cloned, using foreign object rendering");
                  renderer = new ForeignObjectRenderer(context, renderOptions);
                  return [4, renderer.render(clonedElement)];
                case 2:
                  canvas = _u.sent();
                  return [3, 5];
                case 3:
                  context.logger.debug("Document cloned, element located at " + left + "," + top + " with size " + width + "x" + height + " using computed rendering");
                  context.logger.debug("Starting DOM parsing");
                  root = parseTree(context, clonedElement);
                  if (backgroundColor2 === root.styles.backgroundColor) {
                    root.styles.backgroundColor = COLORS.TRANSPARENT;
                  }
                  context.logger.debug("Starting renderer for element at " + renderOptions.x + "," + renderOptions.y + " with size " + renderOptions.width + "x" + renderOptions.height);
                  renderer = new CanvasRenderer(context, renderOptions);
                  return [4, renderer.render(root)];
                case 4:
                  canvas = _u.sent();
                  _u.label = 5;
                case 5:
                  if ((_t = opts.removeContainer) !== null && _t !== void 0 ? _t : true) {
                    if (!DocumentCloner.destroy(container)) {
                      context.logger.error("Cannot detach cloned iframe as it is not in the DOM anymore");
                    }
                  }
                  context.logger.debug("Finished rendering");
                  return [2, canvas];
              }
            });
          });
        };
        var parseBackgroundColor = function(context, element, backgroundColorOverride) {
          var ownerDocument = element.ownerDocument;
          var documentBackgroundColor = ownerDocument.documentElement ? parseColor(context, getComputedStyle(ownerDocument.documentElement).backgroundColor) : COLORS.TRANSPARENT;
          var bodyBackgroundColor = ownerDocument.body ? parseColor(context, getComputedStyle(ownerDocument.body).backgroundColor) : COLORS.TRANSPARENT;
          var defaultBackgroundColor = typeof backgroundColorOverride === "string" ? parseColor(context, backgroundColorOverride) : backgroundColorOverride === null ? COLORS.TRANSPARENT : 4294967295;
          return element === ownerDocument.documentElement ? isTransparent(documentBackgroundColor) ? isTransparent(bodyBackgroundColor) ? defaultBackgroundColor : bodyBackgroundColor : documentBackgroundColor : defaultBackgroundColor;
        };
        return html2canvas;
      }));
    }
  });

  // ts/main.ts
  init_config();
  init_data();
  init_validation();
  init_render();

  // ts/phoenix_socket.ts
  var createPhoenixSocketManager = () => {
    let socket = null;
    let channel = null;
    let projectId = null;
    let callbacks = {};
    let isConnecting = false;
    let hasJoinedBefore = false;
    const setupChannelListeners = () => {
      if (!channel) return;
      channel.on("task:created", (payload) => {
        console.log("[PhoenixSocket] Received task:created", payload);
        if (callbacks.onTaskCreated) {
          callbacks.onTaskCreated(payload);
        }
      });
      channel.on("task:updated", (payload) => {
        console.log("[PhoenixSocket] Received task:updated", payload);
        if (callbacks.onTaskUpdated) {
          callbacks.onTaskUpdated(payload);
        }
      });
      channel.on("task:deleted", (payload) => {
        console.log("[PhoenixSocket] Received task:deleted", payload);
        if (callbacks.onTaskDeleted) {
          callbacks.onTaskDeleted(payload);
        }
      });
      channel.on("tasks:reordered", (payload) => {
        console.log("[PhoenixSocket] Received tasks:reordered", payload);
        if (callbacks.onTasksReordered) {
          callbacks.onTasksReordered(payload);
        }
      });
      channel.on("sync:pong", (payload) => {
        console.log("[PhoenixSocket] sync:pong received!", payload);
      });
    };
    console.log("[PhoenixSocket] Manager initialized");
    return {
      /**
       * Initialize socket connection
       */
      connect: () => {
        if (socket && socket.isConnected()) {
          console.log("[PhoenixSocket] Already connected");
          return;
        }
        if (isConnecting) {
          console.log("[PhoenixSocket] Connection already in progress");
          return;
        }
        isConnecting = true;
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const host = window.location.host || "localhost:4000";
        const socketUrl = `${protocol}//${host}/socket`;
        console.log("[PhoenixSocket] Connecting to:", socketUrl);
        socket = new window.Phoenix.Socket(socketUrl, {
          params: {
            token: window.localStorage.getItem("userToken") || null
          },
          reconnectAfterMs: (tries) => {
            return Math.min(1e3 * Math.pow(2, tries - 1), 1e4);
          },
          heartbeatIntervalMs: 3e4,
          logger: (kind, msg, data) => {
            console.log(`[Phoenix ${kind}]`, msg, data);
          }
        });
        socket.connect();
        socket.onOpen(() => {
          console.log("[PhoenixSocket] Connection established");
          isConnecting = false;
        });
        socket.onClose(() => {
          console.log("[PhoenixSocket] Connection closed");
          isConnecting = false;
        });
        socket.onError((error) => {
          console.error("[PhoenixSocket] Connection error:", error);
          isConnecting = false;
        });
      },
      /**
       * Join a project channel
       */
      joinProject: (pId, cb, password, token) => {
        return new Promise((resolve, reject) => {
          if (!socket) {
            reject(new Error("Socket not connected"));
            return;
          }
          if (channel) {
            phoenixSocketInstance.leaveChannel();
          }
          projectId = pId;
          callbacks = cb || {};
          console.log(`[PhoenixSocket] Joining project channel: project:${pId}`);
          console.log(`[PhoenixSocket] Password for join:`, password ? "***" : "(empty)");
          const payload = {};
          if (password) payload.password = password;
          if (token) payload.token = token;
          console.log(`[PhoenixSocket] Join payload keys:`, Object.keys(payload));
          channel = socket.channel(`project:${pId}`, payload);
          setupChannelListeners();
          channel.join().receive("ok", (resp) => {
            console.log("[PhoenixSocket] Joined project channel successfully", resp);
            if (hasJoinedBefore && callbacks.onTasksReordered) {
              console.log("[PhoenixSocket] Rejoin detected, reloading data");
              callbacks.onTasksReordered({ reason: "rejoin" });
            }
            hasJoinedBefore = true;
            resolve();
          }).receive("error", (resp) => {
            console.log("Unable to join", resp);
            if (resp && (resp.reason === "unauthorized" || resp.reason === "not_found")) {
              console.log("[PhoenixSocket] Unauthorized or Not Found. Leaving channel to stop retries.");
              channel.leave();
              channel = null;
            }
            reject(new Error(resp.reason || "Join failed"));
          }).receive("timeout", () => {
            console.error("[PhoenixSocket] Timeout joining project channel");
            reject(new Error("Timeout joining channel"));
          });
        });
      },
      /**
       * Send an event to the channel
       */
      push: (event, payload) => {
        return new Promise((resolve, reject) => {
          if (!channel) {
            reject(new Error("Not connected to any channel"));
            return;
          }
          console.log(`[PhoenixSocket] Pushing event: ${event}`, payload);
          channel.push(event, payload).receive("ok", (resp) => {
            console.log(`[PhoenixSocket] Event ${event} acknowledged`, resp);
            resolve(resp);
          }).receive("error", (resp) => {
            console.error(`[PhoenixSocket] Event ${event} failed`, resp);
            reject(new Error(resp.reason || "Failed to send event"));
          }).receive("timeout", () => {
            console.error(`[PhoenixSocket] Event ${event} timeout`);
            reject(new Error("Event timeout"));
          });
        });
      },
      /**
       * Broadcast task created event
       */
      broadcastTaskCreated: (task) => {
        return phoenixSocketInstance.push("task:create", { task });
      },
      /**
       * Broadcast task updated event
       */
      broadcastTaskUpdated: (task) => {
        return phoenixSocketInstance.push("task:update", { task });
      },
      /**
       * Broadcast task deleted event
       */
      broadcastTaskDeleted: (taskId) => {
        return phoenixSocketInstance.push("task:delete", { taskId });
      },
      /**
       * Broadcast tasks reordered event
       */
      broadcastTasksReordered: (tasks) => {
        return phoenixSocketInstance.push("tasks:reorder", { tasks });
      },
      /**
       * Leave the current channel
       */
      leaveChannel: () => {
        if (channel) {
          console.log("[PhoenixSocket] Leaving channel");
          channel.leave();
          channel = null;
          projectId = null;
        }
      },
      /**
       * Disconnect the socket
       */
      disconnect: () => {
        phoenixSocketInstance.leaveChannel();
        if (socket) {
          console.log("[PhoenixSocket] Disconnecting socket");
          socket.disconnect();
          socket = null;
        }
        isConnecting = false;
      },
      /**
       * Check if connected to socket
       */
      isConnected: () => {
        return socket !== null && socket.isConnected();
      },
      /**
       * Check if joined to a project channel
       */
      isInChannel: () => {
        return channel !== null && channel.state === "joined";
      },
      /**
       * Get current project ID
       */
      getCurrentProjectId: () => {
        return projectId;
      },
      /**
       * Update callbacks
       */
      updateCallbacks: (cb) => {
        callbacks = { ...callbacks, ...cb };
      }
    };
  };
  var phoenixSocketInstance = createPhoenixSocketManager();
  var phoenixSocket = phoenixSocketInstance;
  window.__phoenixDebug = {
    ping: () => phoenixSocketInstance.push("sync:ping", {}),
    status: () => ({
      connected: phoenixSocketInstance.isConnected(),
      inChannel: phoenixSocketInstance.isInChannel(),
      projectId: phoenixSocketInstance.getCurrentProjectId()
    })
  };

  // ts/syncManager.ts
  init_data();
  init_render();
  init_config();
  init_crypto();
  var realtimeSyncEnabled = false;
  var reloadTimer = null;
  var RELOAD_DEBOUNCE_MS = 200;
  async function initRealtimeSync(projectId, password, token) {
    try {
      console.log("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uCD08\uAE30\uD654 \uC911...", projectId);
      console.log("[SyncManager] Password provided:", password ? "***" : "(empty)");
      if (!phoenixSocket) {
        throw new Error("PhoenixSocket not initialized");
      }
      phoenixSocket.connect();
      await phoenixSocket.joinProject(projectId, {
        // 작업 생성 이벤트 수신
        onTaskCreated: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC0DD\uC131 \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          if (payload.task) {
            applyTaskDelta("created", payload);
          } else {
            reloadTasksFromServer();
          }
        },
        // 작업 수정 이벤트 수신
        onTaskUpdated: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC218\uC815 \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          if (payload.task) {
            applyTaskDelta("updated", payload);
          } else {
            reloadTasksFromServer();
          }
        },
        // 작업 삭제 이벤트 수신
        onTaskDeleted: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC0AD\uC81C \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          if (payload.taskId) {
            applyTaskDelta("deleted", payload);
          } else {
            reloadTasksFromServer();
          }
        },
        // 작업 순서 변경 이벤트 수신 (전체 리로드 필요)
        onTasksReordered: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC21C\uC11C \uBCC0\uACBD \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          reloadTasksFromServer();
        }
      }, password, token);
      realtimeSyncEnabled = true;
      console.log("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uD65C\uC131\uD654\uB428");
    } catch (error) {
      if (error.message.includes("unauthorized")) {
        console.warn("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uC778\uC99D \uD544\uC694 (\uBE44\uBC00\uBC88\uD638 \uC785\uB825 \uB300\uAE30 \uC911)");
      } else {
        console.error("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uCD08\uAE30\uD654 \uC2E4\uD328:", error);
      }
      realtimeSyncEnabled = false;
      throw error;
    }
  }
  function reloadTasksFromServer() {
    if (reloadTimer) clearTimeout(reloadTimer);
    reloadTimer = setTimeout(async () => {
      reloadTimer = null;
      try {
        console.log("[SyncManager] \uC11C\uBC84\uC5D0\uC11C \uCD5C\uC2E0 \uB370\uC774\uD130 \uB85C\uB4DC \uC911...");
        await loadTasksOrder();
        console.log("[SyncManager] \uB370\uC774\uD130 \uB85C\uB4DC \uC644\uB8CC, tasks \uAC1C\uC218:", state.tasks?.length);
        renderGantt();
      } catch (error) {
        console.error("[SyncManager] \uC11C\uBC84 \uB370\uC774\uD130 \uB85C\uB4DC \uC2E4\uD328:", error);
      }
    }, RELOAD_DEBOUNCE_MS);
  }
  async function applyTaskDelta(type, payload) {
    if (!state.tasks) return;
    const e2e = isE2EEnabled() && isInitialized();
    switch (type) {
      case "created": {
        let task = payload.task;
        if (e2e && task.encryptedName) {
          task = await decryptTask(task);
        }
        if (!state.tasks.find((t) => t.id === task.id)) {
          state.tasks.push(task);
        }
        getSearchEngine().updateTask(task);
        break;
      }
      case "updated": {
        let task = payload.task;
        if (isRecentlySaved(task.id)) {
          console.log("[SyncManager] \uC790\uAE30 \uC5D0\uCF54 \uAC74\uB108\uB700:", task.id);
          return;
        }
        if (e2e && task.encryptedName) {
          task = await decryptTask(task);
        }
        const idx = state.tasks.findIndex((t) => t.id === task.id);
        if (idx !== -1) {
          state.tasks[idx] = { ...state.tasks[idx], ...task };
          getSearchEngine().updateTask(state.tasks[idx]);
        } else {
          state.tasks.push(task);
          getSearchEngine().updateTask(task);
        }
        break;
      }
      case "deleted": {
        const taskId = payload.taskId;
        state.tasks = state.tasks.filter((t) => t.id !== taskId);
        getSearchEngine().removeTask(taskId);
        break;
      }
    }
    console.log(`[SyncManager] Delta \uC801\uC6A9: ${type}, tasks \uAC1C\uC218:`, state.tasks.length);
    debouncedRender();
  }
  var renderTimer = null;
  var RENDER_DEBOUNCE_MS = 50;
  function debouncedRender() {
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      renderTimer = null;
      renderGantt();
    }, RENDER_DEBOUNCE_MS);
  }
  function initCrossTabSync() {
    window.addEventListener("storage", (e) => {
      if (e.key === "ganttTasks" && e.newValue) {
        console.log("[SyncManager] \uB2E4\uB978 \uD0ED\uC5D0\uC11C Gantt \uB370\uC774\uD130 \uBCC0\uACBD \uAC10\uC9C0");
        try {
          const savedData = localStorage.getItem("ganttTasks");
          if (savedData) {
            const tasksArray = state.tasks;
            if (tasksArray) {
              tasksArray.length = 0;
              tasksArray.push(...JSON.parse(savedData));
            }
          }
        } catch (error) {
          console.error("[SyncManager] \uC791\uC5C5 \uB370\uC774\uD130 \uB85C\uB4DC \uC2E4\uD328:", error);
        }
        renderGantt();
      }
    });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", () => {
      initCrossTabSync();
    });
  }

  // ts/main.ts
  init_postgresApi();

  // ts/auth.ts
  init_config();
  init_data();
  init_render();
  init_postgresApi();
  init_constants();
  init_mobileEditor();
  init_crypto();
  function showPasswordModal(title, label) {
    return new Promise((resolve) => {
      const modal = document.getElementById("passwordInputModal");
      const modalTitle = document.getElementById("passwordModalTitle");
      const modalLabel = document.getElementById("passwordModalLabel");
      const input = document.getElementById("passwordModalInput");
      const confirmBtn = document.getElementById("passwordModalConfirmBtn");
      const cancelBtn = document.getElementById("passwordModalCancelBtn");
      const closeBtn = document.getElementById("passwordModalCloseBtn");
      if (title) modalTitle.textContent = title;
      if (label) modalLabel.textContent = label;
      input.value = "";
      modal.style.display = "flex";
      setTimeout(() => input.focus(), 100);
      const handleConfirm = () => {
        const password = input.value.trim();
        if (password) {
          cleanup();
          resolve(password);
        } else {
          alert("\uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694.");
          input.focus();
        }
      };
      const handleCancel = () => {
        cleanup();
        resolve(null);
      };
      const handleKeyPress = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleConfirm();
        } else if (e.key === "Escape") {
          e.preventDefault();
          handleCancel();
        }
      };
      confirmBtn.addEventListener("click", handleConfirm);
      cancelBtn.addEventListener("click", handleCancel);
      closeBtn.addEventListener("click", handleCancel);
      input.addEventListener("keypress", handleKeyPress);
      function cleanup() {
        modal.style.display = "none";
        input.value = "";
        confirmBtn.removeEventListener("click", handleConfirm);
        cancelBtn.removeEventListener("click", handleCancel);
        closeBtn.removeEventListener("click", handleCancel);
        input.removeEventListener("keypress", handleKeyPress);
      }
    });
  }
  function updateEditButtonStates() {
    const editButtons = [
      document.getElementById("addRootTaskButton"),
      document.getElementById("deleteSelectedButton")
    ];
    editButtons.forEach((button) => {
      if (button) {
        if (state.isEditLocked) {
          button.setAttribute("disabled", "disabled");
          button.style.opacity = "0.5";
          button.style.cursor = "not-allowed";
        } else {
          button.removeAttribute("disabled");
          button.style.opacity = "1";
          button.style.cursor = "pointer";
        }
      }
    });
  }
  function updateLockButtonUI() {
    const lockButton = document.getElementById("editLockToggleButton");
    if (!lockButton) return;
    const lockIcon = lockButton.querySelector(".lock-icon");
    const lockText = lockButton.querySelector(".lock-text");
    if (state.isEditLocked) {
      lockButton.classList.add("locked");
      lockButton.classList.remove("unlocked");
      if (lockIcon) lockIcon.textContent = "\u{1F512}";
      if (lockText) lockText.textContent = "\uD3B8\uC9D1";
      lockButton.title = "\uD074\uB9AD\uD558\uC5EC \uD3B8\uC9D1 \uBAA8\uB4DC \uD65C\uC131\uD654";
    } else {
      lockButton.classList.remove("locked");
      lockButton.classList.add("unlocked");
      if (lockIcon) lockIcon.textContent = "\u{1F513}";
      if (lockText) lockText.textContent = "\uD574\uC81C\uB428";
      lockButton.title = "\uD074\uB9AD\uD558\uC5EC \uD3B8\uC9D1 \uBAA8\uB4DC \uBE44\uD65C\uC131\uD654";
    }
  }
  function lockEditing(removeFlag = true) {
    state.isEditLocked = true;
    if (removeFlag) {
      const projectId = postgresApi?.getCurrentProject();
      if (projectId) {
        localStorage.removeItem(lsKeyEditUnlocked(projectId));
      }
    }
    updateLockButtonUI();
    updateEditButtonStates();
    if (isMobile()) {
      updateMobileLockIcon();
      updateMobileSidebarButtonStates();
      refreshMobileEditor();
    }
  }
  function unlockEditing() {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) return;
    state.isEditLocked = false;
    localStorage.setItem(lsKeyEditUnlocked(projectId), "true");
    updateLockButtonUI();
    updateEditButtonStates();
    if (isMobile()) {
      updateMobileLockIcon();
      updateMobileSidebarButtonStates();
      refreshMobileEditor();
    }
  }
  async function attemptUnlock() {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) {
      alert("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
      return;
    }
    const password = await showPasswordModal("\uD3B8\uC9D1 \uC7A0\uAE08 \uD574\uC81C", "\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694:");
    if (!password) {
      return;
    }
    try {
      await postgresApi.authenticateProject(projectId, password);
      persistDEKToSession(projectId);
      state.isEditLocked = false;
      localStorage.setItem(lsKeyEditUnlocked(projectId), "true");
      updateLockButtonUI();
      updateEditButtonStates();
      if (isMobile()) {
        updateMobileLockIcon();
        updateMobileSidebarButtonStates();
        refreshMobileEditor();
      }
      const token = getProjectToken(projectId);
      console.log("[Main] Re-initializing realtime sync with password + token");
      initRealtimeSync(projectId, password, token).catch((error) => {
        console.error("[Main] Failed to re-initialize realtime sync:", error);
      });
      alert("\uD3B8\uC9D1 \uBAA8\uB4DC\uAC00 \uD65C\uC131\uD654\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
    } catch (error) {
      alert(`\uC7A0\uAE08 \uD574\uC81C \uC2E4\uD328: ${error.message}`);
    }
  }
  function initializeEditLockButton() {
    const lockButton = document.getElementById("editLockToggleButton");
    if (!lockButton) {
      console.warn("\uD3B8\uC9D1 \uC7A0\uAE08 \uBC84\uD2BC\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
      return;
    }
    lockButton.addEventListener("click", async () => {
      if (state.isEditLocked) {
        await attemptUnlock();
      } else {
        lockEditing();
      }
    });
    updateLockButtonUI();
    updateEditButtonStates();
  }
  async function tryRestoreUnlockState() {
    const projectId = postgresApi?.getCurrentProject();
    if (!projectId) return;
    const key = lsKeyEditUnlocked(projectId);
    if (localStorage.getItem(key) !== "true") return;
    try {
      await postgresApi.authenticateProject(projectId);
      state.isEditLocked = false;
      updateLockButtonUI();
      updateEditButtonStates();
      if (isMobile()) {
        updateMobileLockIcon();
        updateMobileSidebarButtonStates();
        refreshMobileEditor();
      }
      console.log("[Auth] \uC774\uC804 \uC7A0\uAE08\uD574\uC81C \uC0C1\uD0DC \uBCF5\uC6D0\uB428");
      try {
        const meta = await fetchEncryptionMeta(projectId);
        if (meta.e2eEnabled && !isInitialized()) {
          const restored = await restoreDEKFromSession(projectId, meta);
          if (restored) {
            console.log("[Auth] E2E DEK sessionStorage\uC5D0\uC11C \uBCF5\uC6D0\uB428");
            await loadTasksOrder();
            renderGantt();
          } else {
            console.log("[Auth] E2E \uD504\uB85C\uC81D\uD2B8 - crypto \uCD08\uAE30\uD654 \uD544\uC694");
            const password = await showPasswordModal(
              "\uB370\uC774\uD130 \uBCF5\uD638\uD654",
              "E2E \uC554\uD638\uD654\uB41C \uD504\uB85C\uC81D\uD2B8\uC785\uB2C8\uB2E4. \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694:"
            );
            if (password) {
              await postgresApi.authenticateProject(projectId, password);
              persistDEKToSession(projectId);
              await loadTasksOrder();
              renderGantt();
            }
          }
        }
      } catch (e) {
        console.warn("[Auth] E2E meta \uD655\uC778 \uC2E4\uD328:", e);
      }
      const token = getProjectToken(projectId);
      initRealtimeSync(projectId, void 0, token).catch((err) => {
        console.warn("[Auth] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uC7AC\uC5F0\uACB0 \uC2E4\uD328:", err);
      });
    } catch {
      localStorage.removeItem(key);
      console.log("[Auth] \uC138\uC158 \uB9CC\uB8CC\uB85C \uC7A0\uAE08\uD574\uC81C \uBCF5\uC6D0 \uC2E4\uD328");
    }
  }

  // ts/main.ts
  init_constants();
  init_tagSidebar();
  init_mobileEditor();

  // ts/dateRangePopover.ts
  init_config();
  init_data();
  init_render();

  // ts/eventHandlers.ts
  init_config();
  init_utils();
  init_data();
  init_render();
  init_tasks();
  init_modal();
  init_postgresApi();
  init_tagSidebar();
  init_constants();
  init_batchActions();
  document.addEventListener("DOMContentLoaded", function() {
    setupHorizontalScrollSync();
    initButtonBindings(buttonBindings);
  });
  function setupHorizontalScrollSync() {
    const timelineScrollable2 = document.getElementById("timelineScrollable");
    const timelineHeaderBottom2 = document.getElementById("timelineHeaderBottom");
    const timelineHeaderTop2 = document.getElementById("timelineHeaderTop");
    if (timelineScrollable2 && timelineHeaderBottom2 && timelineHeaderTop2) {
      timelineScrollable2.addEventListener("scroll", function() {
        const scrollLeft = this.scrollLeft;
        timelineHeaderBottom2.style.transform = `translateX(-${scrollLeft}px)`;
        timelineHeaderTop2.style.transform = `translateX(-${scrollLeft}px)`;
      });
    }
  }
  function isModalOpen() {
    const taskEditModal = document.getElementById("taskEditModal");
    const defaultValueModal2 = document.getElementById("defaultValueModal");
    const fullscreenModal = document.getElementById("fullscreenModal");
    return taskEditModal && taskEditModal.style.display === "flex" || defaultValueModal2 && defaultValueModal2.style.display === "flex" || fullscreenModal && fullscreenModal.style.display === "flex";
  }
  var keyboardShortcuts = [
    {
      key: "Delete",
      description: "\uC120\uD0DD\uB41C \uC791\uC5C5 \uC0AD\uC81C",
      when: () => state.selectedTaskIds.size > 0,
      handler: (e) => {
        if (state.isEditLocked) {
          alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
          return;
        }
        deleteSelectedTasks();
      }
    },
    {
      key: "[",
      ctrl: true,
      description: "\uBAA8\uB4E0 \uADF8\uB8F9 \uC811\uAE30",
      handler: (e) => {
        e.preventDefault();
        collapseAllGroups();
      }
    },
    {
      key: "]",
      ctrl: true,
      description: "\uBAA8\uB4E0 \uADF8\uB8F9 \uD3BC\uCE58\uAE30",
      handler: (e) => {
        e.preventDefault();
        expandAllGroups();
      }
    },
    {
      key: "C",
      shift: true,
      description: "\uADF8\uB8F9 \uC0C9\uC0C1 \uD45C\uC2DC \uBAA8\uB4DC \uD1A0\uAE00",
      handler: (e) => {
        e.preventDefault();
        toggleGroupColorMode();
      }
    },
    {
      key: "t",
      description: "\uC120\uD0DD\uB41C \uC791\uC5C5\uC5D0 \uD0DC\uADF8 \uC77C\uAD04 \uCD94\uAC00",
      when: () => state.selectedTaskIds.size >= 1 && !state.isEditLocked,
      handler: (e) => {
        e.preventDefault();
        openBatchTagPopover("add");
      }
    },
    {
      key: "Escape",
      description: "Popover \uB2EB\uAE30 / \uC120\uD0DD \uD574\uC81C",
      when: () => isBatchPopoverOpen(),
      handler: (e) => {
        e.preventDefault();
        closeAllPopovers();
      }
    }
  ];
  function setupKeyboardShortcuts(shortcuts) {
    document.addEventListener("keydown", (e) => {
      if (isModalOpen()) return;
      for (const shortcut of shortcuts) {
        const ctrlMatch = shortcut.ctrl ? e.ctrlKey || e.metaKey : !e.ctrlKey && !e.metaKey;
        const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey;
        const keyMatch = e.key === shortcut.key;
        if (keyMatch && ctrlMatch && shiftMatch) {
          if (shortcut.when && !shortcut.when()) continue;
          shortcut.handler(e);
          return;
        }
      }
    });
  }
  setupKeyboardShortcuts(keyboardShortcuts);
  function resetAllScrollPositions() {
    const taskListScrollable2 = document.getElementById("taskListScrollable");
    const timelineScrollable2 = document.getElementById("timelineScrollable");
    const timelineHeaderBottom2 = document.getElementById("timelineHeaderBottom");
    const timelineHeaderTop2 = document.getElementById("timelineHeaderTop");
    if (taskListScrollable2) taskListScrollable2.scrollTop = 0;
    if (timelineScrollable2) {
      timelineScrollable2.scrollTop = 0;
      timelineScrollable2.scrollLeft = 0;
    }
    if (timelineHeaderBottom2) timelineHeaderBottom2.style.transform = "";
    if (timelineHeaderTop2) timelineHeaderTop2.style.transform = "";
  }
  var captureDebounceTimer = null;
  async function captureThumbnail() {
    const ganttContainer = document.getElementById("ganttContainer");
    if (!ganttContainer) {
      console.warn("Gantt container not found for thumbnail capture");
      return;
    }
    try {
      const html2canvas = (await Promise.resolve().then(() => __toESM(require_html2canvas()))).default;
      console.log("[Capture] \uCEA1\uCC98 \uC2DC\uC791");
      const canvas = await html2canvas(ganttContainer, {
        width: 900,
        height: 480,
        scale: 1,
        logging: false,
        backgroundColor: "#ffffff"
      });
      const blob = await new Promise((resolve) => {
        canvas.toBlob((blob2) => {
          if (blob2) resolve(blob2);
        }, "image/png");
      });
      const formData = new FormData();
      formData.append("file", blob, "thumbnail.png");
      const uploadResponse = await fetch("https://fileupload.godd.app/api/upload", {
        method: "POST",
        body: formData
      });
      if (!uploadResponse.ok) throw new Error(`Upload failed: ${uploadResponse.statusText}`);
      const uploadResult = await uploadResponse.json();
      console.log("[Upload] Upload response:", uploadResult);
      const fileId = uploadResult.id || uploadResult.fileId || uploadResult.file_id;
      if (!fileId) {
        console.error("[Upload] No file ID in response:", uploadResult);
        throw new Error("No file ID in upload response");
      }
      const thumbnailUrl = `https://fileupload.godd.app/api/files/${fileId}/download`;
      console.log("[Upload] Generated thumbnail URL:", thumbnailUrl);
      const projectId = postgresApi?.getCurrentProject();
      if (projectId) {
        await updateProjectThumbnail(projectId, thumbnailUrl);
        console.log("\u2705 \uC378\uB124\uC77C \uC5C5\uB370\uC774\uD2B8 \uC644\uB8CC:", thumbnailUrl);
      } else {
        console.error("\u274C \uC378\uB124\uC77C \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328: projectId\uAC00 \uC5C6\uC74C");
      }
    } catch (error) {
      console.error("\uC378\uB124\uC77C \uCEA1\uCC98 \uC2E4\uD328:", error);
    }
  }
  var buttonBindings = [
    {
      elementId: "addRootTaskButton",
      event: "click",
      description: "\uB8E8\uD2B8 \uC791\uC5C5 \uCD94\uAC00",
      handler: async () => {
        await addTask(null, "task");
      }
    },
    {
      elementId: "deleteSelectedButton",
      event: "click",
      description: "\uC120\uD0DD \uD56D\uBAA9 \uC0AD\uC81C",
      handler: async () => {
        if (state.selectedTaskIds.size === 0) {
          alert("\uC0AD\uC81C\uD560 \uC791\uC5C5 \uB610\uB294 \uADF8\uB8F9\uC744 \uBA3C\uC800 \uC120\uD0DD\uD574\uC8FC\uC138\uC694.");
          return;
        }
        await deleteSelectedTasks();
      }
    },
    {
      elementId: "setDefaultValuesButton",
      event: "click",
      description: "\uAE30\uBCF8\uAC12 \uC124\uC815 \uBAA8\uB2EC \uC5F4\uAE30",
      handler: () => openDefaultValueModal()
    },
    {
      elementId: "todayButton",
      event: "click",
      description: "\uC624\uB298 \uB0A0\uC9DC\uB85C \uC2A4\uD06C\uB864",
      handler: () => {
        scrollToDate(getTodayDate());
        if (captureDebounceTimer) clearTimeout(captureDebounceTimer);
        captureDebounceTimer = setTimeout(async () => {
          console.log("[\uC624\uB298 \uBC84\uD2BC] \uCEA1\uCC98 \uC2DC\uC791 (debounced)");
          await captureThumbnail();
          captureDebounceTimer = null;
        }, 2e3);
      }
    },
    {
      elementId: "toggleTaskNameBtn",
      event: "click",
      description: "\uC791\uC5C5\uBA85 \uD45C\uC2DC \uC704\uCE58 \uD1A0\uAE00",
      handler: () => {
        state.taskNameOutsideBar = !state.taskNameOutsideBar;
        const btn = document.getElementById("toggleTaskNameBtn");
        if (btn) btn.textContent = state.taskNameOutsideBar ? "\uC791\uC5C5\uBA85 \uB0B4\uBD80\uB85C" : "\uC791\uC5C5\uBA85 \uC704\uCE58 \uBCC0\uACBD";
        renderVisibleTasks();
      }
    },
    {
      elementId: "toggleViewModeBtn",
      event: "click",
      description: "\uBDF0 \uBAA8\uB4DC \uC804\uD658 (\uD0C0\uC784\uB77C\uC778/\uCE98\uB9B0\uB354)",
      handler: () => {
        state.viewMode = state.viewMode === "timeline" ? "calendar" : "timeline";
        const btn = document.getElementById("toggleViewModeBtn");
        if (btn) {
          btn.textContent = state.viewMode === "timeline" ? "\u{1F4CA} \uD0C0\uC784\uB77C\uC778" : "\u{1F4C5} \uCE98\uB9B0\uB354";
        }
        localStorage.setItem("gantt_viewMode", state.viewMode);
        renderGantt();
      }
    },
    {
      elementId: "baselineToggleButton",
      event: "click",
      description: "\uAE30\uC900\uC120 \uC124\uC815 \uBAA8\uB4DC \uD1A0\uAE00",
      handler: () => toggleBaselineMode()
    },
    {
      elementId: "baselineRemoveButton",
      event: "click",
      description: "\uAE30\uC900\uC120 \uC81C\uAC70",
      handler: () => removeBaseline()
    },
    {
      elementId: "toggleTagSidebarBtn",
      event: "click",
      description: "\uD0DC\uADF8 \uC0AC\uC774\uB4DC\uBC14 \uD1A0\uAE00",
      handler: () => toggleTagSidebar()
    },
    {
      elementId: "togglePrioritySortBtn",
      event: "click",
      description: "\uC6B0\uC120\uC21C\uC704 \uC815\uB82C \uD1A0\uAE00",
      handler: () => {
        state.prioritySortMode = state.prioritySortMode === "priority" ? "default" : "priority";
        localStorage.setItem(LS_KEY_PRIORITY_SORT_MODE, state.prioritySortMode);
        const btn = document.getElementById("togglePrioritySortBtn");
        if (btn) {
          btn.textContent = state.prioritySortMode === "priority" ? "\u26A1 \uC6B0\uC120\uC21C\uC704 \u2713" : "\u26A1 \uC6B0\uC120\uC21C\uC704";
        }
        renderGantt();
      }
    }
  ];
  function initButtonBindings(bindings) {
    for (const binding of bindings) {
      const el = document.getElementById(binding.elementId);
      if (el) {
        el.addEventListener(binding.event, binding.handler);
      }
    }
  }
  loadBaselinePosition();
  function loadViewMode() {
    const savedViewMode = localStorage.getItem("gantt_viewMode");
    if (savedViewMode && (savedViewMode === "timeline" || savedViewMode === "calendar")) {
      state.viewMode = savedViewMode;
      setTimeout(() => {
        const btn = document.getElementById("toggleViewModeBtn");
        if (btn) {
          btn.textContent = state.viewMode === "timeline" ? "\u{1F4CA} \uD0C0\uC784\uB77C\uC778" : "\u{1F4C5} \uCE98\uB9B0\uB354";
        }
      }, 100);
    }
  }
  loadViewMode();

  // ts/dateRangePopover.ts
  init_utils();
  var chip = null;
  var chipText = null;
  var popover = null;
  var startInput = null;
  var endInput = null;
  var isOpen = false;
  var applyDebounceTimer = null;
  function initDateRangePopover() {
    chip = document.getElementById("dateRangeChip");
    chipText = document.getElementById("dateRangeChipText");
    popover = document.getElementById("dateRangePopover");
    startInput = document.getElementById("startDateInput");
    endInput = document.getElementById("endDateInput");
    if (!chip || !popover) return;
    chip.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePopover();
    });
    popover.addEventListener("click", (e) => {
      e.stopPropagation();
    });
    document.addEventListener("click", () => {
      if (isOpen) closePopover();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen) closePopover();
    });
    startInput?.addEventListener("change", () => debouncedApplyDates());
    endInput?.addEventListener("change", () => debouncedApplyDates());
    popover.querySelectorAll(".date-range-preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.dataset.preset;
        if (preset) applyPreset(preset);
      });
    });
    document.addEventListener("timeline-dates-restored", () => updateChipText());
    updateChipText();
  }
  function togglePopover() {
    if (isOpen) {
      closePopover();
    } else {
      openPopover();
    }
  }
  function openPopover() {
    if (!chip || !popover) return;
    isOpen = true;
    chip.classList.add("active");
    const rect = chip.getBoundingClientRect();
    popover.style.top = `${rect.bottom + 8}px`;
    popover.style.left = `${rect.left}px`;
    const popoverWidth = 340;
    if (rect.left + popoverWidth > window.innerWidth - 16) {
      popover.style.left = `${window.innerWidth - popoverWidth - 16}px`;
    }
    popover.classList.add("active");
    if (startInput) startInput.value = formatDateISO2(state.timelineStartDate);
    if (endInput) endInput.value = formatDateISO2(state.timelineEndDate);
  }
  function closePopover() {
    if (!chip || !popover) return;
    isOpen = false;
    chip.classList.remove("active");
    popover.classList.remove("active");
  }
  function debouncedApplyDates() {
    if (applyDebounceTimer) clearTimeout(applyDebounceTimer);
    applyDebounceTimer = setTimeout(() => applyDates(), 300);
  }
  async function applyDates() {
    if (!startInput || !endInput) return;
    const newStartStr = startInput.value;
    const newEndStr = endInput.value;
    if (!newStartStr || !newEndStr) return;
    const startDateObj = new Date(newStartStr);
    const endDateObj = new Date(newEndStr);
    if (isNaN(startDateObj.getTime()) || isNaN(endDateObj.getTime())) return;
    if (startDateObj > endDateObj) {
      startInput.value = newEndStr;
      endInput.value = newStartStr;
      state.timelineStartDate = endDateObj;
      state.timelineEndDate = startDateObj;
    } else {
      state.timelineStartDate = startDateObj;
      state.timelineEndDate = endDateObj;
    }
    updateChipText();
    flashChip();
    resetAllScrollPositions();
    await saveBulk();
    renderGantt();
  }
  function applyPreset(preset) {
    const today = /* @__PURE__ */ new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    let start;
    let end;
    switch (preset) {
      case "thisYear":
        start = new Date(year, 0, 1);
        end = new Date(year, 11, 31);
        break;
      case "nextYear":
        start = new Date(year + 1, 0, 1);
        end = new Date(year + 1, 11, 31);
        break;
      case "thisQuarter": {
        const quarterStart = Math.floor(month / 3) * 3;
        start = new Date(year, quarterStart, 1);
        end = new Date(year, quarterStart + 3, 0);
        break;
      }
      case "sixMonths":
        start = new Date(year, month, 1);
        end = new Date(year, month + 6, 0);
        break;
      case "autoFit": {
        const range = getTasksDateRange(state.tasks);
        if (range) {
          start = new Date(range.start);
          end = new Date(range.end);
          start.setDate(start.getDate() - 30);
          end.setDate(end.getDate() + 30);
        } else {
          start = new Date(year, 0, 1);
          end = new Date(year, 11, 31);
        }
        break;
      }
      default:
        return;
    }
    if (startInput) startInput.value = formatDateISO2(start);
    if (endInput) endInput.value = formatDateISO2(end);
    popover?.querySelectorAll(".date-range-preset-btn").forEach((btn) => {
      btn.classList.toggle("active-preset", btn.dataset.preset === preset);
    });
    applyDates();
  }
  function updateChipText() {
    if (!chipText) {
      chipText = document.getElementById("dateRangeChipText");
    }
    if (!chipText) return;
    const start = state.timelineStartDate;
    const end = state.timelineEndDate;
    const fmt = (d) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
    chipText.textContent = `${fmt(start)} ~ ${fmt(end)}`;
  }
  function flashChip() {
    if (!chip) return;
    chip.classList.remove("flash");
    void chip.offsetWidth;
    chip.classList.add("flash");
  }
  function formatDateISO2(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  // ts/main.ts
  init_batchActions();

  // ts/filterBar.ts
  init_config();
  init_render();
  init_data();
  var filterBar = document.getElementById("filterBar");
  var filterBarInput = document.getElementById("filterBarInput");
  var filterBarToggleBtn = document.getElementById("filterBarToggleBtn");
  var filterBarColorBtn = document.getElementById("filterBarColorBtn");
  var filterBarCloseBtn = document.getElementById("filterBarCloseBtn");
  var filterBarColorPalette = document.getElementById("filterBarColorPalette");
  var filterBarStatus = document.getElementById("filterBarStatus");
  var searchDebounceTimer = null;
  var SEARCH_DEBOUNCE_MS = 150;
  function openFilterBar() {
    if (!filterBar) return;
    state.isFilterBarOpen = true;
    filterBar.style.display = "block";
    filterBarInput.focus();
  }
  function closeFilterBar() {
    if (!filterBar) return;
    state.isFilterBarOpen = false;
    state.searchQuery = "";
    state.colorFilter.clear();
    filterBar.style.display = "none";
    filterBarInput.value = "";
    filterBarColorPalette.style.display = "none";
    filterBarStatus.style.display = "none";
    filterBarColorBtn.classList.remove("active");
    getSearchEngine().cancelDescriptionSearch();
    renderGantt();
  }
  function toggleFilterBar() {
    if (state.isFilterBarOpen) {
      closeFilterBar();
    } else {
      openFilterBar();
    }
  }
  function executeSearch() {
    const query = filterBarInput.value.trim();
    state.searchQuery = query;
    renderGantt();
    updateStatusDisplay();
    if (query) {
      const engine = getSearchEngine();
      const existingIds = new Set(
        engine.search(query, state.colorFilter.size > 0 ? state.colorFilter : void 0).map((r) => r.taskId)
      );
      engine.searchDescriptions(
        query,
        state.tasks,
        state.colorFilter.size > 0 ? state.colorFilter : null,
        existingIds,
        (_descResults) => {
          renderGantt();
          updateStatusDisplay();
        }
      );
    }
  }
  function updateStatusDisplay() {
    if (!filterBarStatus) return;
    const hasFilter = state.searchQuery || state.colorFilter.size > 0;
    if (!hasFilter) {
      filterBarStatus.style.display = "none";
      return;
    }
    const total = state.tasks.length;
    const visible = state.visibleTasksCache.length;
    filterBarStatus.style.display = "block";
    filterBarStatus.textContent = `${visible}\uAC74 / ${total}\uAC74`;
  }
  function toggleColorPalette() {
    const isVisible = filterBarColorPalette.style.display !== "none";
    if (isVisible) {
      filterBarColorPalette.style.display = "none";
      filterBarColorBtn.classList.remove("active");
    } else {
      renderColorPalette();
      filterBarColorPalette.style.display = "flex";
      filterBarColorBtn.classList.add("active");
    }
  }
  function renderColorPalette() {
    const engine = getSearchEngine();
    const usedColors = engine.getUsedColors();
    filterBarColorPalette.innerHTML = "";
    const sorted = [...usedColors.entries()].sort((a, b) => b[1] - a[1]);
    for (const [color, count] of sorted) {
      const wrapper = document.createElement("div");
      wrapper.style.textAlign = "center";
      const swatch = document.createElement("div");
      swatch.className = "color-swatch" + (state.colorFilter.has(color) ? " selected" : "");
      swatch.style.backgroundColor = color;
      swatch.title = `${color} (${count})`;
      swatch.addEventListener("click", () => {
        if (state.colorFilter.has(color)) {
          state.colorFilter.delete(color);
          swatch.classList.remove("selected");
        } else {
          state.colorFilter.add(color);
          swatch.classList.add("selected");
        }
        executeSearch();
      });
      const countLabel = document.createElement("div");
      countLabel.className = "color-swatch-count";
      countLabel.textContent = String(count);
      wrapper.appendChild(swatch);
      wrapper.appendChild(countLabel);
      filterBarColorPalette.appendChild(wrapper);
    }
    if (sorted.length > 0) {
      const clearBtn = document.createElement("button");
      clearBtn.className = "color-palette-clear";
      clearBtn.textContent = "\uD574\uC81C";
      clearBtn.addEventListener("click", () => {
        state.colorFilter.clear();
        renderColorPalette();
        executeSearch();
      });
      filterBarColorPalette.appendChild(clearBtn);
    }
  }
  function initFilterBar() {
    if (!filterBar || !filterBarInput) return;
    filterBarToggleBtn?.addEventListener("click", toggleFilterBar);
    filterBarInput.addEventListener("input", () => {
      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(executeSearch, SEARCH_DEBOUNCE_MS);
    });
    filterBarColorBtn?.addEventListener("click", toggleColorPalette);
    filterBarCloseBtn?.addEventListener("click", closeFilterBar);
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "f") {
        const modal = document.getElementById("editTaskModal");
        if (modal && modal.style.display !== "none") return;
        e.preventDefault();
        toggleFilterBar();
      }
      if (e.key === "Escape" && state.isFilterBarOpen) {
        if (filterBarColorPalette.style.display !== "none") {
          filterBarColorPalette.style.display = "none";
          filterBarColorBtn.classList.remove("active");
          return;
        }
        closeFilterBar();
      }
    });
  }

  // ts/main.ts
  init_tasks();

  // ts/registry.ts
  init_config();
  init_utils();
  init_tasks();
  init_render();
  init_data();
  init_validation();
  init_colorManager();
  init_postgresApi();
  var dateUtil = {
    formatDate,
    dateDiffInDays,
    addDaysToDate,
    getTodayDate,
    isDateInRange,
    getClosestDateInRange,
    getTasksDateRange
  };
  var hierarchy = {
    getTaskDepth,
    isTaskEffectivelyVisible,
    reorderTasksForHierarchy,
    collectDescendantIds: collectDescendantIds3,
    getBlockToMove: getBlockToMove4,
    getTaskMovementBoundaries: getTaskMovementBoundaries2,
    getActualIndexInTasksArray: getActualIndexInTasksArray2,
    calculateGroupDates,
    updateAllGroupDates,
    moveGroupAndChildren
  };
  var baseline = {
    save: saveBaselinePosition,
    load: loadBaselinePosition,
    setPosition: setBaselinePosition,
    toggleMode: toggleBaselineMode,
    remove: removeBaseline,
    calculateVisualPosition: calculateBaselineVisualPosition,
    updateAfterGroupToggle: updateBaselineAfterGroupToggle
  };
  var selection = {
    select: selectTask,
    selectRange: selectTaskRange,
    clear: clearSelection,
    isSelected: isTaskSelected,
    getSelectedIds: getSelectedTaskIds,
    updateUI: updateSelectionUI,
    getVisibleInOrder: getVisibleTasksInOrder
  };
  var taskOps = {
    add: addTask,
    addSub: addSubTask,
    deleteSelected: deleteSelectedTasks,
    countDescendants: countAllDescendants,
    isDescendantOf,
    filterIndependent: filterIndependentItems
  };
  var groupOps = {
    collapseAll: collapseAllGroups,
    expandAll: expandAllGroups,
    setAllCollapsed: setAllGroupsCollapsed,
    toggleColorMode: toggleGroupColorMode
  };
  var rendering = {
    renderGantt,
    renderVisibleTasks,
    scrollToDate
  };
  var dataApi = {
    load: loadTasksOrder,
    save: saveTasksOrder,
    validate: validateAndCleanupTasks,
    setDefaults: setDefaultTaskProperties,
    generateId: generateUniqueId2,
    getDefaultValues,
    setDefaultValues,
    getApiBaseUrl
  };
  var G = {
    state,
    dateUtil,
    hierarchy,
    baseline,
    selection,
    taskOps,
    groupOps,
    rendering,
    dataApi,
    colorManager,
    postgresApi,
    phoenixSocket
  };
  window.G = G;
  window.postgresApi = postgresApi;
  window.phoenixSocket = phoenixSocket;
  window.renderGantt = renderGantt;

  // ts/projectManager.ts
  init_postgresApi();
  init_data();
  init_render();
  init_config();
  init_crypto();
  var createProjectManager = () => {
    let modalElement = null;
    let passwordModalElement = null;
    let menuElement = null;
    let menuBackdropElement = null;
    let currentProjects = [];
    let currentProjectE2E = false;
    const selectProjectFromUrl = async (projectId) => {
      try {
        await selectProject(projectId, true);
      } catch (error) {
        console.error("URL \uD504\uB85C\uC81D\uD2B8 \uC811\uC18D \uC2E4\uD328:", error);
        await showProjectModal();
      }
    };
    const addProjectSwitchButton = () => {
      const header = document.querySelector("#ganttControlsPanel .controls-panel-left");
      if (!header) return;
      const projectButton = document.createElement("button");
      projectButton.id = "project-switch-btn";
      projectButton.className = "btn btn-secondary";
      projectButton.innerHTML = "\u{1F5C2}\uFE0F \uD504\uB85C\uC81D\uD2B8";
      projectButton.style.cssText = "margin-left: 8px;";
      projectButton.onclick = (e) => {
        e.stopPropagation();
        showProjectMenu(projectButton);
      };
      header.appendChild(projectButton);
      const projectDisplay = document.createElement("span");
      projectDisplay.id = "current-project-display";
      projectDisplay.style.cssText = "margin-left: 10px; font-weight: bold;";
      header.appendChild(projectDisplay);
      const mobileProjectBtn = document.getElementById("project-switch-btn-mobile");
      if (mobileProjectBtn) {
        mobileProjectBtn.onclick = (e) => {
          e.stopPropagation();
          showProjectMenu(mobileProjectBtn);
        };
      }
      updateProjectDisplay();
    };
    const updateProjectDisplay = () => {
      const display = document.getElementById("current-project-display");
      const mobileDisplay = document.getElementById("current-project-display-mobile");
      const currentProjectId = postgresApi.getCurrentProject();
      const projectName = currentProjectId ? currentProjects.find((p) => p.id === currentProjectId)?.name || "\uD504\uB85C\uC81D\uD2B8 \uBBF8\uC120\uD0DD" : "\uD504\uB85C\uC81D\uD2B8 \uBBF8\uC120\uD0DD";
      const projectText = currentProjectE2E ? `\u{1F510} ${projectName}` : projectName;
      if (display) {
        display.textContent = projectText;
      }
      if (mobileDisplay) {
        mobileDisplay.textContent = projectText;
      }
    };
    const handleOutsideMenuClick = (e) => {
      if (menuElement && !menuElement.contains(e.target)) {
        closeProjectMenu();
      }
    };
    const handleMenuEscape = (e) => {
      if (e.key === "Escape") {
        closeProjectMenu();
      }
    };
    const closeProjectMenu = () => {
      if (menuElement) {
        menuElement.remove();
        menuElement = null;
      }
      if (menuBackdropElement) {
        menuBackdropElement.remove();
        menuBackdropElement = null;
      }
      document.removeEventListener("click", handleOutsideMenuClick);
      document.removeEventListener("keydown", handleMenuEscape);
    };
    const showProjectMenu = (triggerElement) => {
      if (menuElement) {
        closeProjectMenu();
        return;
      }
      addStyles();
      const currentProjectId = postgresApi.getCurrentProject();
      const hasCurrentProject = !!currentProjectId;
      menuElement = document.createElement("div");
      menuElement.className = "project-menu";
      const items = [
        { label: "\uC0C8 \uD504\uB85C\uC81D\uD2B8", icon: "\u2795", action: () => {
          closeProjectMenu();
          showNewProjectModal();
        }, disabled: false },
        { label: "\uD504\uB85C\uC81D\uD2B8 \uC124\uC815", icon: "\u2699\uFE0F", action: () => {
          closeProjectMenu();
          showProjectSettingsModal();
        }, disabled: !hasCurrentProject },
        { label: "\uD504\uB85C\uC81D\uD2B8 \uC804\uCCB4\uBCF4\uAE30", icon: "\u{1F4CB}", action: () => {
          closeProjectMenu();
          window.location.href = "/projects";
        }, disabled: false }
      ];
      items.forEach((item) => {
        const menuItem = document.createElement("button");
        menuItem.className = "project-menu-item";
        if (item.disabled) menuItem.classList.add("disabled");
        menuItem.disabled = item.disabled;
        menuItem.innerHTML = `<span class="project-menu-icon">${item.icon}</span> ${item.label}`;
        if (!item.disabled) {
          menuItem.addEventListener("click", (e) => {
            e.stopPropagation();
            item.action();
          });
        }
        menuElement.appendChild(menuItem);
      });
      document.body.appendChild(menuElement);
      const isMobile2 = window.innerWidth <= 768;
      if (isMobile2) {
        menuBackdropElement = document.createElement("div");
        menuBackdropElement.className = "project-menu-backdrop";
        menuBackdropElement.addEventListener("click", closeProjectMenu);
        document.body.appendChild(menuBackdropElement);
        menuElement.classList.add("project-menu-mobile");
      } else {
        const trigger = triggerElement || document.getElementById("project-switch-btn");
        if (trigger) {
          const rect = trigger.getBoundingClientRect();
          menuElement.style.top = `${rect.bottom + 4}px`;
          menuElement.style.left = `${rect.left}px`;
          const menuWidth = 220;
          if (rect.left + menuWidth > window.innerWidth - 16) {
            menuElement.style.left = `${window.innerWidth - menuWidth - 16}px`;
          }
        }
      }
      setTimeout(() => {
        document.addEventListener("click", handleOutsideMenuClick);
        document.addEventListener("keydown", handleMenuEscape);
      }, 0);
    };
    const closeModal = () => {
      if (modalElement) {
        modalElement.remove();
        modalElement = null;
      }
    };
    const createModalOverlay = () => {
      const overlay = document.createElement("div");
      overlay.className = "modal project-modal";
      overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0, 0, 0, 0.7); display: flex;
            justify-content: center; align-items: center; z-index: 10000;
        `;
      return overlay;
    };
    const createModalContent = () => {
      const content = document.createElement("div");
      content.style.cssText = `
            background: white; border-radius: 8px; padding: 20px;
            width: 500px; max-height: 80vh; overflow-y: auto;
        `;
      return content;
    };
    const setupModalCloseHandlers = (overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal();
      });
      const escHandler = (e) => {
        if (e.key === "Escape") {
          closeModal();
          document.removeEventListener("keydown", escHandler);
        }
      };
      document.addEventListener("keydown", escHandler);
    };
    const setupOptionCardListeners = (container, visibilityRadioName, securityRadioName, publicSecurityId, privateSecurityId) => {
      const optionCards = container.querySelectorAll(".option-card");
      optionCards.forEach((card) => {
        card.addEventListener("click", () => {
          const radioName = card.getAttribute("data-radio");
          const radioValue = card.getAttribute("data-value");
          const sameGroupCards = container.querySelectorAll(`.option-card[data-radio="${radioName}"]`);
          sameGroupCards.forEach((c) => c.classList.remove("selected"));
          card.classList.add("selected");
          const radio = card.querySelector(`input[name="${radioName}"][value="${radioValue}"]`);
          if (radio) radio.checked = true;
          if (radioName === visibilityRadioName) {
            const publicSecurityOptions = container.querySelector(`#${publicSecurityId}`);
            const privateSecurityOptions = container.querySelector(`#${privateSecurityId}`);
            const isPublic = radioValue === "public";
            if (publicSecurityOptions && privateSecurityOptions) {
              publicSecurityOptions.style.display = isPublic ? "grid" : "none";
              privateSecurityOptions.style.display = isPublic ? "none" : "grid";
            }
            const securityCards = container.querySelectorAll(`.option-card[data-radio="${securityRadioName}"]`);
            securityCards.forEach((c) => c.classList.remove("selected"));
            if (isPublic) {
              const noPasswordCard = container.querySelector(`.option-card[data-value="no-password"][data-radio="${securityRadioName}"]`);
              const noPasswordRadio = container.querySelector(`input[name="${securityRadioName}"][value="no-password"]`);
              if (noPasswordCard && noPasswordRadio) {
                noPasswordCard.classList.add("selected");
                noPasswordRadio.checked = true;
              }
            } else {
              const linkOnlyCard = container.querySelector(`.option-card[data-value="link-only"][data-radio="${securityRadioName}"]`);
              const linkOnlyRadio = container.querySelector(`input[name="${securityRadioName}"][value="link-only"]`);
              if (linkOnlyCard && linkOnlyRadio) {
                linkOnlyCard.classList.add("selected");
                linkOnlyRadio.checked = true;
              }
            }
          }
        });
      });
    };
    const showNewProjectModal = async () => {
      closeModal();
      modalElement = createModalOverlay();
      const modalContent = createModalContent();
      modalContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">\uC0C8 \uD504\uB85C\uC81D\uD2B8</h2>
                <button class="project-modal-close" style="background:none;border:none;font-size:24px;cursor:pointer;color:#666;line-height:1;">&times;</button>
            </div>
            <form id="create-project-form">
                <div class="form-group">
                    <label for="project-name">\uD504\uB85C\uC81D\uD2B8 \uC774\uB984 *</label>
                    <input type="text" id="project-name" placeholder="\uC608: 2026\uB144 \uC0C1\uBC18\uAE30 \uD504\uB85C\uC81D\uD2B8" required>
                </div>
                <div class="form-group">
                    <label for="project-description">\uC124\uBA85</label>
                    <textarea id="project-description" rows="2" placeholder="\uD504\uB85C\uC81D\uD2B8\uC5D0 \uB300\uD55C \uAC04\uB2E8\uD55C \uC124\uBA85 (\uC120\uD0DD\uC0AC\uD56D)"></textarea>
                </div>

                <div class="form-group">
                    <label for="project-password">\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 *</label>
                    <small style="display: block; color: #666; margin-bottom: 5px;">\uD504\uB85C\uC81D\uD2B8 \uAD00\uB9AC \uBC0F \uD3B8\uC9D1\uC5D0 \uC0AC\uC6A9\uB429\uB2C8\uB2E4</small>
                    <div style="position: relative;">
                        <input type="password" id="project-password" placeholder="\uBE44\uBC00\uBC88\uD638 \uC785\uB825" required style="padding-right: 40px;">
                        <button type="button" id="toggle-password" style="
                            position: absolute;
                            right: 5px;
                            top: 50%;
                            transform: translateY(-50%);
                            background: none;
                            border: none;
                            cursor: pointer;
                            padding: 5px;
                            color: #666;
                        " title="\uBE44\uBC00\uBC88\uD638 \uD45C\uC2DC/\uC228\uAE30\uAE30">
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" id="password-eye-icon">
                                <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                                <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                                <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                            </svg>
                        </button>
                    </div>
                </div>

                <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 8px;">\uD504\uB85C\uC81D\uD2B8 \uC0DD\uC131</button>

                <!-- \uACE0\uAE09 \uC124\uC815 \uD1A0\uAE00 -->
                <div style="text-align: center; margin-top: 16px;">
                    <button type="button" id="toggle-advanced-settings" style="
                        background: none; border: none; cursor: pointer;
                        color: #999; font-size: 13px; padding: 4px 8px;
                    ">\uACE0\uAE09 \uC124\uC815 <span id="advanced-arrow">\u25BC</span></button>
                </div>
                <div id="advanced-settings" style="display: none; margin-top: 12px;">
                    <!-- \uACF5\uAC1C \uC5EC\uBD80 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uACF5\uAC1C \uC124\uC815</label>
                        <div class="option-cards-grid">
                            <div class="option-card selected" data-value="public" data-radio="project-visibility">
                                <input type="radio" name="project-visibility" value="public" checked style="display: none;">
                                <div class="card-icon">\u{1F310}</div>
                                <div class="card-title">\uACF5\uAC1C</div>
                                <div class="card-description">\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4</div>
                            </div>
                            <div class="option-card" data-value="private" data-radio="project-visibility">
                                <input type="radio" name="project-visibility" value="private" style="display: none;">
                                <div class="card-icon">\u{1F512}</div>
                                <div class="card-title">
                                    \uBE44\uACF5\uAC1C
                                    <span class="premium-badge-inline">Premium</span>
                                </div>
                                <div class="card-description">\uB9C1\uD06C\uB97C \uC544\uB294 \uC0AC\uB78C\uB9CC \uC811\uADFC\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                            </div>
                        </div>
                    </div>

                    <!-- \uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548 \uC124\uC815 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548</label>
                        <div id="security-options">
                            <div id="public-security-options" class="option-cards-grid">
                                <div class="option-card selected" data-value="no-password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="no-password" checked style="display: none;">
                                    <div class="card-icon">\u2713</div>
                                    <div class="card-title">\uBE44\uBC00\uBC88\uD638 \uC5C6\uC774 \uC811\uC18D</div>
                                    <div class="card-description">\uB204\uAD6C\uB098 \uC790\uC720\uB86D\uAC8C \uD504\uB85C\uC81D\uD2B8\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                                <div class="option-card" data-value="password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="password" style="display: none;">
                                    <div class="card-icon">\u{1F511}</div>
                                    <div class="card-title">
                                        \uBE44\uBC00\uBC88\uD638 \uD544\uC694
                                        <span class="premium-badge-inline">Premium</span>
                                    </div>
                                    <div class="card-description">\uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC57C \uD504\uB85C\uC81D\uD2B8\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                            </div>
                            <div id="private-security-options" class="option-cards-grid" style="display: none;">
                                <div class="option-card" data-value="link-only" data-radio="security-level">
                                    <input type="radio" name="security-level" value="link-only" style="display: none;">
                                    <div class="card-icon">\u{1F517}</div>
                                    <div class="card-title">\uB9C1\uD06C\uB9CC\uC73C\uB85C \uC811\uC18D</div>
                                    <div class="card-description">\uB9C1\uD06C\uAC00 \uC788\uC73C\uBA74 \uBE44\uBC00\uBC88\uD638 \uC5C6\uC774 \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                                <div class="option-card" data-value="link-password" data-radio="security-level">
                                    <input type="radio" name="security-level" value="link-password" style="display: none;">
                                    <div class="card-icon">\u{1F510}</div>
                                    <div class="card-title">\uB9C1\uD06C + \uBE44\uBC00\uBC88\uD638</div>
                                    <div class="card-description">\uB9C1\uD06C\uC640 \uBE44\uBC00\uBC88\uD638 \uBAA8\uB450 \uD544\uC694\uD569\uB2C8\uB2E4</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </form>

            <div style="text-align: center; margin-top: 16px; padding-top: 16px; border-top: 1px solid #eee;">
                <span style="color: #999; font-size: 13px;">\uC774\uBBF8 \uD504\uB85C\uC81D\uD2B8\uAC00 \uC788\uB098\uC694?</span>
                <button type="button" id="go-to-existing-projects" style="
                    background: none; border: none; cursor: pointer;
                    color: #4285f4; font-size: 13px; font-weight: 500;
                    text-decoration: underline; padding: 0 4px;
                ">\uAE30\uC874 \uD504\uB85C\uC81D\uD2B8 \uC5F4\uAE30</button>
            </div>
        `;
      modalElement.appendChild(modalContent);
      document.body.appendChild(modalElement);
      addStyles();
      setupModalCloseHandlers(modalElement);
      modalContent.querySelector(".project-modal-close")?.addEventListener("click", closeModal);
      setupCreateFormEventListeners();
    };
    const setupCreateFormEventListeners = () => {
      if (!modalElement) return;
      const createForm = modalElement.querySelector("#create-project-form");
      if (createForm) {
        createForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          await createProject();
        });
      }
      setupOptionCardListeners(modalElement, "project-visibility", "security-level", "public-security-options", "private-security-options");
      const togglePasswordBtn = modalElement.querySelector("#toggle-password");
      const passwordInput = modalElement.querySelector("#project-password");
      const eyeIcon = modalElement.querySelector("#password-eye-icon");
      if (togglePasswordBtn && passwordInput && eyeIcon) {
        togglePasswordBtn.addEventListener("click", () => {
          const isPassword = passwordInput.type === "password";
          passwordInput.type = isPassword ? "text" : "password";
          if (isPassword) {
            eyeIcon.innerHTML = `
                        <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                        <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                    `;
          } else {
            eyeIcon.innerHTML = `
                        <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                        <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                        <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    `;
          }
        });
      }
      const toggleAdvancedBtn = modalElement.querySelector("#toggle-advanced-settings");
      const advancedSettings = modalElement.querySelector("#advanced-settings");
      const advancedArrow = modalElement.querySelector("#advanced-arrow");
      if (toggleAdvancedBtn && advancedSettings && advancedArrow) {
        toggleAdvancedBtn.addEventListener("click", () => {
          const isHidden = advancedSettings.style.display === "none";
          advancedSettings.style.display = isHidden ? "block" : "none";
          advancedArrow.textContent = isHidden ? "\u25B2" : "\u25BC";
        });
      }
      const goToExistingBtn = modalElement.querySelector("#go-to-existing-projects");
      if (goToExistingBtn) {
        goToExistingBtn.addEventListener("click", () => {
          showProjectSelectionModal();
        });
      }
    };
    const showProjectSettingsModal = async () => {
      const currentProjectId = postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      closeModal();
      modalElement = createModalOverlay();
      const modalContent = createModalContent();
      modalContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">\uD504\uB85C\uC81D\uD2B8 \uC124\uC815</h2>
                <button class="project-modal-close" style="background:none;border:none;font-size:24px;cursor:pointer;color:#666;line-height:1;">&times;</button>
            </div>

            <!-- \uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4 \uD3B8\uC9D1 -->
            <div class="settings-section">
                <h4>\uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4</h4>
                <form id="update-project-info-form">
                    <div class="form-group">
                        <label for="settings-project-name">\uD504\uB85C\uC81D\uD2B8 \uC774\uB984 *</label>
                        <input type="text" id="settings-project-name" required>
                    </div>
                    <div class="form-group">
                        <label for="settings-project-description">\uC124\uBA85</label>
                        <textarea id="settings-project-description" rows="3"></textarea>
                    </div>

                    <!-- \uACF5\uAC1C \uC124\uC815 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uACF5\uAC1C \uC124\uC815</label>
                        <div class="option-cards-grid">
                            <div class="option-card" data-value="public" data-radio="settings-visibility">
                                <input type="radio" name="settings-visibility" value="public" style="display: none;">
                                <div class="card-icon">\u{1F310}</div>
                                <div class="card-title">\uACF5\uAC1C</div>
                                <div class="card-description">\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4</div>
                            </div>
                            <div class="option-card" data-value="private" data-radio="settings-visibility">
                                <input type="radio" name="settings-visibility" value="private" style="display: none;">
                                <div class="card-icon">\u{1F512}</div>
                                <div class="card-title">
                                    \uBE44\uACF5\uAC1C
                                    <span class="premium-badge-inline">Premium</span>
                                </div>
                                <div class="card-description">\uB9C1\uD06C\uB97C \uC544\uB294 \uC0AC\uB78C\uB9CC \uC811\uADFC\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                            </div>
                        </div>
                    </div>

                    <!-- \uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548</label>
                        <div id="settings-security-options">
                            <!-- \uACF5\uAC1C \uC120\uD0DD \uC2DC \uC635\uC158 -->
                            <div id="settings-public-security" class="option-cards-grid">
                                <div class="option-card" data-value="no-password" data-radio="settings-security">
                                    <input type="radio" name="settings-security" value="no-password" style="display: none;">
                                    <div class="card-icon">\u2713</div>
                                    <div class="card-title">\uBE44\uBC00\uBC88\uD638 \uC5C6\uC774 \uC811\uC18D</div>
                                    <div class="card-description">\uB204\uAD6C\uB098 \uC790\uC720\uB86D\uAC8C \uD504\uB85C\uC81D\uD2B8\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                                <div class="option-card" data-value="password" data-radio="settings-security">
                                    <input type="radio" name="settings-security" value="password" style="display: none;">
                                    <div class="card-icon">\u{1F511}</div>
                                    <div class="card-title">
                                        \uBE44\uBC00\uBC88\uD638 \uD544\uC694
                                        <span class="premium-badge-inline">Premium</span>
                                    </div>
                                    <div class="card-description">\uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC57C \uD504\uB85C\uC81D\uD2B8\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                            </div>

                            <!-- \uBE44\uACF5\uAC1C \uC120\uD0DD \uC2DC \uC635\uC158 -->
                            <div id="settings-private-security" class="option-cards-grid" style="display: none;">
                                <div class="option-card" data-value="link-only" data-radio="settings-security">
                                    <input type="radio" name="settings-security" value="link-only" style="display: none;">
                                    <div class="card-icon">\u{1F517}</div>
                                    <div class="card-title">\uB9C1\uD06C\uB9CC\uC73C\uB85C \uC811\uC18D</div>
                                    <div class="card-description">\uB9C1\uD06C\uAC00 \uC788\uC73C\uBA74 \uBE44\uBC00\uBC88\uD638 \uC5C6\uC774 \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4</div>
                                </div>
                                <div class="option-card" data-value="link-password" data-radio="settings-security">
                                    <input type="radio" name="settings-security" value="link-password" style="display: none;">
                                    <div class="card-icon">\u{1F510}</div>
                                    <div class="card-title">\uB9C1\uD06C + \uBE44\uBC00\uBC88\uD638</div>
                                    <div class="card-description">\uB9C1\uD06C\uC640 \uBE44\uBC00\uBC88\uD638 \uBAA8\uB450 \uD544\uC694\uD569\uB2C8\uB2E4</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- \uBE44\uBC00\uBC88\uD638 \uD655\uC778 -->
                    <div class="form-group">
                        <label for="settings-password">\uBE44\uBC00\uBC88\uD638 \uD655\uC778 *</label>
                        <input type="password" id="settings-password" placeholder="\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694" required>
                        <p style="color: #666; font-size: 12px; margin-top: 5px;">
                            \uC124\uC815\uC744 \uBCC0\uACBD\uD558\uB824\uBA74 \uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.
                        </p>
                    </div>

                    <button type="submit" class="btn btn-primary">\uC815\uBCF4 \uC5C5\uB370\uC774\uD2B8</button>
                </form>
            </div>

            <!-- \uBCF4\uC548 \uC124\uC815 -->
            <div class="settings-section">
                <h4>\uBCF4\uC548 \uC124\uC815</h4>
                <div id="password-management">
                    <!-- \uBE44\uBC00\uBC88\uD638 \uAD00\uB9AC UI\uAC00 \uB3D9\uC801\uC73C\uB85C \uB85C\uB4DC\uB428 -->
                </div>
            </div>

            <!-- E2E \uC554\uD638\uD654 \uC124\uC815 -->
            <div class="settings-section" id="e2e-section">
                <h4>E2E \uC554\uD638\uD654 <span class="premium-badge-inline">Premium</span></h4>
                <p style="color: #666; font-size: 13px; margin-bottom: 15px;">
                    \uD65C\uC131\uD654\uD558\uBA74 \uD0DC\uC2A4\uD06C \uC774\uB984\uACFC \uC124\uBA85\uC774 \uC554\uD638\uD654\uB418\uC5B4 \uC11C\uBC84\uC5D0\uC11C\uB3C4 \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.<br>
                    \uBE44\uBC00\uBC88\uD638\uB97C \uBD84\uC2E4\uD558\uBA74 \uB370\uC774\uD130\uB97C \uBCF5\uAD6C\uD560 \uC218 \uC5C6\uC73C\uBBC0\uB85C \uBCF5\uAD6C\uD0A4\uB97C \uBC18\uB4DC\uC2DC \uBCF4\uAD00\uD558\uC138\uC694.
                </p>
                <div id="e2e-status">
                    <!-- \uB3D9\uC801 \uB80C\uB354\uB9C1 -->
                </div>
            </div>

            <!-- \uC704\uD5D8 \uAD6C\uC5ED -->
            <div class="settings-section danger-zone">
                <h4>\uC704\uD5D8 \uAD6C\uC5ED</h4>
                <p style="color: #666; margin-bottom: 10px;">\uC774 \uC791\uC5C5\uC740 \uB418\uB3CC\uB9B4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.</p>
                <button type="button" id="delete-project-btn" class="btn btn-danger">\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C</button>
            </div>
        `;
      modalElement.appendChild(modalContent);
      document.body.appendChild(modalElement);
      addStyles();
      setupModalCloseHandlers(modalElement);
      modalContent.querySelector(".project-modal-close")?.addEventListener("click", closeModal);
      await loadProjectSettings();
    };
    const showProjectSelectionModal = async () => {
      closeModal();
      modalElement = createModalOverlay();
      const modalContent = createModalContent();
      modalContent.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">\uD504\uB85C\uC81D\uD2B8 \uC120\uD0DD</h2>
                <a href="/projects" style="
                    color: #FF4081;
                    text-decoration: none;
                    font-size: 14px;
                    font-weight: 500;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                ">
                    \uC804\uCCB4 \uBCF4\uAE30
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/>
                    </svg>
                </a>
            </div>
            <div id="project-list">
                <p>\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC744 \uBD88\uB7EC\uC624\uB294 \uC911...</p>
            </div>
            <div style="margin-top: 16px; text-align: center;">
                <button id="project-selection-create-btn" class="btn btn-primary" style="width: 100%;">
                    \u2795 \uC0C8 \uD504\uB85C\uC81D\uD2B8 \uB9CC\uB4E4\uAE30
                </button>
            </div>
        `;
      modalElement.appendChild(modalContent);
      document.body.appendChild(modalElement);
      addStyles();
      modalContent.querySelector("#project-selection-create-btn")?.addEventListener("click", () => {
        showNewProjectModal();
      });
      await loadProjectList();
    };
    const showProjectModal = showProjectSelectionModal;
    const loadProjectSettings = async () => {
      const currentProjectId = postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      try {
        const projectInfo = await postgresApi.getProjectInfo(currentProjectId);
        if (projectInfo) {
          const nameInput = document.getElementById("settings-project-name");
          const descInput = document.getElementById("settings-project-description");
          if (nameInput) nameInput.value = projectInfo.name;
          if (descInput) descInput.value = projectInfo.description || "";
          const isPublic = projectInfo.is_public;
          const requirePasswordForAccess = projectInfo.require_password_for_access || false;
          const visibilityCards = modalElement?.querySelectorAll('.option-card[data-radio="settings-visibility"]');
          visibilityCards?.forEach((card) => {
            const value = card.getAttribute("data-value");
            const radio = card.querySelector('input[type="radio"]');
            if (value === (isPublic ? "public" : "private")) {
              card.classList.add("selected");
              if (radio) radio.checked = true;
            } else {
              card.classList.remove("selected");
            }
          });
          const settingsPublicSecurity = modalElement?.querySelector("#settings-public-security");
          const settingsPrivateSecurity = modalElement?.querySelector("#settings-private-security");
          if (settingsPublicSecurity && settingsPrivateSecurity) {
            settingsPublicSecurity.style.display = isPublic ? "grid" : "none";
            settingsPrivateSecurity.style.display = isPublic ? "none" : "grid";
          }
          let securityValue = "";
          if (isPublic) {
            securityValue = requirePasswordForAccess ? "password" : "no-password";
          } else {
            securityValue = requirePasswordForAccess ? "link-password" : "link-only";
          }
          const securityCards = modalElement?.querySelectorAll('.option-card[data-radio="settings-security"]');
          securityCards?.forEach((card) => {
            const value = card.getAttribute("data-value");
            const radio = card.querySelector('input[type="radio"]');
            if (value === securityValue) {
              card.classList.add("selected");
              if (radio) radio.checked = true;
            } else {
              card.classList.remove("selected");
            }
          });
        }
        renderPasswordManagement();
        renderE2ESettings(projectInfo);
        setupSettingsEventListeners();
      } catch (error) {
        console.error("\uD504\uB85C\uC81D\uD2B8 \uC124\uC815 \uB85C\uB4DC \uC2E4\uD328:", error);
      }
    };
    const renderPasswordManagement = () => {
      const container = document.getElementById("password-management");
      if (!container) return;
      container.innerHTML = `
            <div class="password-section">
                <h5>\uBE44\uBC00\uBC88\uD638 \uBCC0\uACBD</h5>
                <p style="color: #666; font-size: 13px; margin-bottom: 10px;">
                    \uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC548\uC804\uD558\uAC8C \uBCC0\uACBD\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.
                </p>
                <form id="change-password-form">
                    <div class="form-group">
                        <label for="current-password">\uD604\uC7AC \uBE44\uBC00\uBC88\uD638</label>
                        <input type="password" id="current-password" required>
                    </div>
                    <div class="form-group">
                        <label for="new-password">\uC0C8 \uBE44\uBC00\uBC88\uD638</label>
                        <input type="password" id="new-password" required>
                    </div>
                    <button type="submit" class="btn btn-primary">\uBE44\uBC00\uBC88\uD638 \uBCC0\uACBD</button>
                </form>
            </div>
        `;
    };
    const renderE2ESettings = async (projectInfo) => {
      const container = document.getElementById("e2e-status");
      const section = document.getElementById("e2e-section");
      if (!container || !section) return;
      const currentProjectId = postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      const project = projectInfo || currentProjects.find((p) => p.id === currentProjectId);
      const isPublic = project?.is_public ?? true;
      const requirePassword = project?.require_password_for_access || false;
      const eligible = !isPublic || requirePassword;
      if (!eligible) {
        container.innerHTML = `
                <p style="color: #999; font-size: 13px;">
                    E2E \uC554\uD638\uD654\uB97C \uC0AC\uC6A9\uD558\uB824\uBA74 \uBE44\uACF5\uAC1C \uB610\uB294 \uBE44\uBC00\uBC88\uD638 \uD544\uC694 \uC124\uC815\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.
                </p>
            `;
        return;
      }
      try {
        const meta = await fetchEncryptionMeta(currentProjectId);
        if (meta.e2eEnabled) {
          container.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                        <span style="font-size: 24px;">\u{1F510}</span>
                        <div>
                            <strong style="color: #2e7d32;">E2E \uC554\uD638\uD654 \uD65C\uC131</strong>
                            <p style="color: #666; font-size: 12px; margin: 2px 0 0;">
                                \uD0DC\uC2A4\uD06C \uC774\uB984\uACFC \uC124\uBA85\uC774 \uC554\uD638\uD654\uB418\uC5B4 \uC800\uC7A5\uB429\uB2C8\uB2E4.
                            </p>
                        </div>
                    </div>
                    <button type="button" id="disable-e2e-btn" class="btn btn-danger" style="font-size: 13px;">
                        E2E \uC554\uD638\uD654 \uBE44\uD65C\uC131\uD654
                    </button>
                    <p style="color: #999; font-size: 11px; margin-top: 8px;">
                        \uBE44\uD65C\uC131\uD654 \uC2DC \uBAA8\uB4E0 \uB370\uC774\uD130\uAC00 \uD3C9\uBB38\uC73C\uB85C \uC804\uD658\uB429\uB2C8\uB2E4.
                    </p>
                `;
          document.getElementById("disable-e2e-btn")?.addEventListener("click", handleDisableE2E);
        } else {
          container.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                        <span style="font-size: 24px;">\u{1F513}</span>
                        <div>
                            <strong>E2E \uC554\uD638\uD654 \uBE44\uD65C\uC131</strong>
                            <p style="color: #666; font-size: 12px; margin: 2px 0 0;">
                                \uB370\uC774\uD130\uAC00 \uC11C\uBC84\uC5D0 \uD3C9\uBB38\uC73C\uB85C \uC800\uC7A5\uB429\uB2C8\uB2E4.
                            </p>
                        </div>
                    </div>
                    <button type="button" id="enable-e2e-btn" class="btn btn-primary" style="font-size: 13px;">
                        E2E \uC554\uD638\uD654 \uD65C\uC131\uD654
                    </button>
                `;
          document.getElementById("enable-e2e-btn")?.addEventListener("click", handleEnableE2E);
        }
      } catch (error) {
        container.innerHTML = '<p style="color: #999;">E2E \uC0C1\uD0DC\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.</p>';
      }
    };
    const handleEnableE2E = async () => {
      const currentProjectId = postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      const authResult = await showPasswordModal2(currentProjectId);
      if (!authResult) return;
      const password = authResult.password;
      const btn = document.getElementById("enable-e2e-btn");
      if (btn) {
        btn.disabled = true;
        btn.textContent = "\uD65C\uC131\uD654 \uC911...";
      }
      try {
        const result = await postgresApi.enableE2E(currentProjectId, password);
        if (result.recoveryKey) {
          await showRecoveryKeyModal(result.recoveryKey);
        }
        if (state.tasks.length > 0) {
          if (btn) btn.textContent = "\uB370\uC774\uD130 \uC554\uD638\uD654 \uC911...";
          await saveBulk();
        }
        saveTagWeightsDebounced();
        alert("E2E \uC554\uD638\uD654\uAC00 \uD65C\uC131\uD654\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
        currentProjectE2E = true;
        window.location.reload();
      } catch (error) {
        alert(`E2E \uD65C\uC131\uD654 \uC2E4\uD328: ${error.message}`);
        if (btn) {
          btn.disabled = false;
          btn.textContent = "E2E \uC554\uD638\uD654 \uD65C\uC131\uD654";
        }
      }
    };
    const handleDisableE2E = async () => {
      const currentProjectId = postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      if (!confirm("E2E \uC554\uD638\uD654\uB97C \uBE44\uD65C\uC131\uD654\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?\n\n\uBAA8\uB4E0 \uB370\uC774\uD130\uAC00 \uC11C\uBC84\uC5D0 \uD3C9\uBB38\uC73C\uB85C \uC800\uC7A5\uB429\uB2C8\uB2E4.")) {
        return;
      }
      const authResult = await showPasswordModal2(currentProjectId);
      if (!authResult) return;
      const password = authResult.password;
      const btn = document.getElementById("disable-e2e-btn");
      if (btn) {
        btn.disabled = true;
        btn.textContent = "\uBE44\uD65C\uC131\uD654 \uC911...";
      }
      try {
        const hasEncryptedNames = state.tasks.some(
          (t) => t.name === "[encrypted]" || t.name === "[\uBCF5\uD638\uD654 \uC2E4\uD328]"
        );
        if (hasEncryptedNames) {
          if (isInitialized()) {
            if (btn) btn.textContent = "\uB370\uC774\uD130 \uBCF5\uD638\uD654 \uC911...";
            await loadTasksOrder();
          }
          if (state.tasks.some((t) => t.name === "[encrypted]" || t.name === "[\uBCF5\uD638\uD654 \uC2E4\uD328]")) {
            throw new Error("\uD0DC\uC2A4\uD06C \uB370\uC774\uD130\uB97C \uBCF5\uD638\uD654\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uBE44\uBC00\uBC88\uD638\uB97C \uD655\uC778\uD558\uACE0 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.");
          }
        }
        await postgresApi.disableE2E(currentProjectId);
        markE2EDisabled();
        if (state.tasks.length > 0) {
          if (btn) btn.textContent = "\uB370\uC774\uD130 \uC800\uC7A5 \uC911...";
          await saveBulk();
        }
        saveTagWeightsDebounced();
        clearKeys();
        clearDEKFromSession(currentProjectId);
        alert("E2E \uC554\uD638\uD654\uAC00 \uBE44\uD65C\uC131\uD654\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
        currentProjectE2E = false;
        window.location.reload();
      } catch (error) {
        alert(`E2E \uBE44\uD65C\uC131\uD654 \uC2E4\uD328: ${error.message}`);
        if (btn) {
          btn.disabled = false;
          btn.textContent = "E2E \uC554\uD638\uD654 \uBE44\uD65C\uC131\uD654";
        }
      }
    };
    const showRecoveryKeyModal = (recoveryKey) => {
      return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0,0,0,0.8); display: flex; justify-content: center;
                align-items: center; z-index: 10002;
            `;
        const modal = document.createElement("div");
        modal.style.cssText = `
                background: white; border-radius: 8px; padding: 24px; width: 480px;
                max-width: 90%;
            `;
        modal.innerHTML = `
                <h3 style="margin-top: 0; color: #d32f2f;">\uBCF5\uAD6C\uD0A4\uB97C \uC548\uC804\uD558\uAC8C \uBCF4\uAD00\uD558\uC138\uC694</h3>
                <p style="color: #666; font-size: 13px; margin-bottom: 16px;">
                    \uBE44\uBC00\uBC88\uD638\uB97C \uBD84\uC2E4\uD55C \uACBD\uC6B0 \uC774 \uBCF5\uAD6C\uD0A4\uB85C\uB9CC \uB370\uC774\uD130\uB97C \uBCF5\uAD6C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.<br>
                    <strong style="color: #d32f2f;">\uC774 \uD0A4\uB294 \uB2E4\uC2DC \uD45C\uC2DC\uB418\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.</strong>
                </p>
                <div style="
                    background: #f5f5f5; border: 2px solid #e0e0e0; border-radius: 4px;
                    padding: 12px; font-family: monospace; font-size: 14px;
                    word-break: break-all; margin-bottom: 16px; user-select: all;
                " id="recovery-key-display">${recoveryKey}</div>
                <button type="button" id="copy-recovery-key" class="btn btn-primary" style="margin-bottom: 12px; width: 100%;">
                    \uD074\uB9BD\uBCF4\uB4DC\uC5D0 \uBCF5\uC0AC
                </button>
                <label style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px; cursor: pointer;">
                    <input type="checkbox" id="recovery-key-confirm">
                    <span style="font-size: 13px;">\uBCF5\uAD6C\uD0A4\uB97C \uC548\uC804\uD558\uAC8C \uBCF4\uAD00\uD588\uC2B5\uB2C8\uB2E4</span>
                </label>
                <button type="button" id="recovery-key-done" class="btn btn-primary" style="width: 100%;" disabled>
                    \uD655\uC778
                </button>
            `;
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
        document.getElementById("copy-recovery-key")?.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(recoveryKey);
            const btn = document.getElementById("copy-recovery-key");
            if (btn) btn.textContent = "\uBCF5\uC0AC\uB428!";
          } catch {
            prompt("\uBCF5\uAD6C\uD0A4\uB97C \uBCF5\uC0AC\uD558\uC138\uC694:", recoveryKey);
          }
        });
        const checkbox = document.getElementById("recovery-key-confirm");
        const doneBtn = document.getElementById("recovery-key-done");
        checkbox?.addEventListener("change", () => {
          if (doneBtn) doneBtn.disabled = !checkbox.checked;
        });
        doneBtn?.addEventListener("click", () => {
          overlay.remove();
          resolve();
        });
      });
    };
    const setupSettingsEventListeners = () => {
      if (!modalElement) return;
      setupOptionCardListeners(modalElement, "settings-visibility", "settings-security", "settings-public-security", "settings-private-security");
      const updateInfoForm = modalElement.querySelector("#update-project-info-form");
      if (updateInfoForm) {
        updateInfoForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          await updateProjectInfo();
        });
      }
      const changePasswordForm = modalElement.querySelector("#change-password-form");
      if (changePasswordForm) {
        changePasswordForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          await changePassword();
        });
      }
      const deleteBtn = modalElement.querySelector("#delete-project-btn");
      if (deleteBtn) {
        deleteBtn.addEventListener("click", async () => {
          await deleteProject();
        });
      }
    };
    const updateProjectInfo = async () => {
      const currentProjectId = postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      const nameInput = document.getElementById("settings-project-name");
      const descInput = document.getElementById("settings-project-description");
      const passwordInput = document.getElementById("settings-password");
      const visibilityRadio = document.querySelector('input[name="settings-visibility"]:checked');
      const securityRadio = document.querySelector('input[name="settings-security"]:checked');
      if (!nameInput.value.trim()) {
        alert("\uD504\uB85C\uC81D\uD2B8 \uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.");
        return;
      }
      if (!passwordInput.value) {
        alert("\uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694.");
        return;
      }
      const isPublic = visibilityRadio?.value === "public";
      const securityLevel = securityRadio?.value || "no-password";
      const requirePasswordForAccess = securityLevel === "password" || securityLevel === "link-password";
      try {
        await postgresApi.updateProject(
          currentProjectId,
          nameInput.value.trim(),
          descInput.value.trim() || void 0,
          isPublic,
          requirePasswordForAccess,
          passwordInput.value
        );
        alert("\uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4\uAC00 \uC5C5\uB370\uC774\uD2B8\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
        passwordInput.value = "";
        currentProjects = await postgresApi.getProjects();
        updateProjectDisplay();
      } catch (error) {
        alert(`\uC815\uBCF4 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328: ${error.message}`);
      }
    };
    const changePassword = async () => {
      const currentProjectId = postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      const currentPasswordInput = document.getElementById("current-password");
      const newPasswordInput = document.getElementById("new-password");
      if (!currentPasswordInput.value || !newPasswordInput.value) {
        alert("\uBAA8\uB4E0 \uD544\uB4DC\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694.");
        return;
      }
      try {
        await postgresApi.updateProjectPassword(
          currentProjectId,
          currentPasswordInput.value,
          newPasswordInput.value
        );
        alert("\uBE44\uBC00\uBC88\uD638\uAC00 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
        currentPasswordInput.value = "";
        newPasswordInput.value = "";
      } catch (error) {
        alert(`\uBE44\uBC00\uBC88\uD638 \uBCC0\uACBD \uC2E4\uD328: ${error.message}`);
      }
    };
    const deleteProject = async () => {
      const currentProjectId = postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      const project = currentProjects.find((p) => p.id === currentProjectId);
      const projectName = project?.name || "\uD604\uC7AC \uD504\uB85C\uC81D\uD2B8";
      const confirmation = prompt(
        `\uC815\uB9D0\uB85C \uC774 \uD504\uB85C\uC81D\uD2B8\uB97C \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?

\uC774 \uC791\uC5C5\uC740 \uB418\uB3CC\uB9B4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.
\uACC4\uC18D\uD558\uB824\uBA74 \uD504\uB85C\uC81D\uD2B8 \uC774\uB984 "${projectName}"\uC744 \uC785\uB825\uD558\uC138\uC694.`
      );
      if (confirmation !== projectName) {
        if (confirmation !== null) {
          alert("\uD504\uB85C\uC81D\uD2B8 \uC774\uB984\uC774 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
        }
        return;
      }
      const password = await showPasswordModal(
        "\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C",
        "\uD504\uB85C\uC81D\uD2B8\uB97C \uC0AD\uC81C\uD558\uB824\uBA74 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694:"
      );
      if (!password) {
        return;
      }
      try {
        await postgresApi.deleteProject(currentProjectId, password);
        alert("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC0AD\uC81C\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
        postgresApi.setCurrentProject(null);
        if (modalElement) {
          modalElement.remove();
          modalElement = null;
        }
        window.location.href = window.location.origin;
      } catch (error) {
        alert(`\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C \uC2E4\uD328: ${error.message}`);
      }
    };
    const loadProjectList = async () => {
      const listContainer = document.getElementById("project-list");
      if (!listContainer) return;
      try {
        const myProjects = await postgresApi.getMyProjects();
        currentProjects = myProjects;
        let recentProjects = JSON.parse(localStorage.getItem("recentProjectsWithNames") || "[]");
        if (recentProjects.length === 0) {
          const oldRecentIds = JSON.parse(localStorage.getItem("recentProjects") || "[]");
          if (oldRecentIds.length > 0) {
            recentProjects = oldRecentIds.map((id) => ({
              id,
              name: null,
              lastAccessed: null
            }));
          }
        }
        const myIds = new Set(myProjects.map((p) => p.id));
        const extraRecent = recentProjects.filter((p) => !myIds.has(p.id));
        if (myProjects.length === 0 && extraRecent.length === 0) {
          listContainer.innerHTML = '<p style="text-align:center; color:#888; padding:24px 0;">\uC544\uC9C1 \uD504\uB85C\uC81D\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4. \uC0C8 \uD504\uB85C\uC81D\uD2B8\uB97C \uB9CC\uB4E4\uC5B4\uBCF4\uC138\uC694.</p>';
          return;
        }
        let html = '<div class="project-list">';
        if (myProjects.length > 0) {
          html += "<h4>\uB0B4 \uD504\uB85C\uC81D\uD2B8</h4>";
          myProjects.forEach((project) => {
            html += `
                        <div class="project-item" data-project-id="${project.id}">
                            <div class="project-info">
                                <strong>${project.name}</strong>
                                ${project.description ? `<small>${project.description}</small>` : ""}
                            </div>
                            <button class="btn btn-sm btn-primary select-project-btn">\uC120\uD0DD</button>
                        </div>
                    `;
          });
        }
        if (extraRecent.length > 0) {
          html += "<h4>\uCD5C\uADFC \uC811\uC18D</h4>";
          extraRecent.forEach((project) => {
            const projectName = project.name || "\uC774\uB984 \uC5C6\uC74C";
            html += `
                        <div class="project-item" data-project-id="${project.id}">
                            <div class="project-info">
                                <strong>${projectName}</strong>
                                <small style="color: #999;">\uC138\uC158 \uB9CC\uB8CC\uB428</small>
                            </div>
                            <button class="btn btn-sm btn-primary select-project-btn">\uC120\uD0DD</button>
                        </div>
                    `;
          });
        }
        html += `<div style="text-align:center; margin-top:16px; padding-top:16px; border-top:1px solid var(--border-color, #eee);">
                <a href="/projects" style="color:#4285f4; font-size:13px; text-decoration:none;">\uACF5\uAC1C \uD504\uB85C\uC81D\uD2B8 \uB458\uB7EC\uBCF4\uAE30 \u2192</a>
            </div>`;
        html += "</div>";
        listContainer.innerHTML = html;
        listContainer.querySelectorAll(".select-project-btn").forEach((btn) => {
          btn.addEventListener("click", async (e) => {
            const projectItem = e.target.closest(".project-item");
            if (projectItem) {
              const projectId = projectItem.getAttribute("data-project-id");
              if (projectId) {
                await selectProject(projectId);
              }
            }
          });
        });
      } catch (error) {
        console.error("\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D \uB85C\uB4DC \uC2E4\uD328:", error);
        listContainer.innerHTML = "<p>\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC744 \uBD88\uB7EC\uC624\uB294\uB370 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.</p>";
      }
    };
    const ensureCryptoInitialized = async (projectId) => {
      try {
        const meta = await fetchEncryptionMeta(projectId);
        currentProjectE2E = meta.e2eEnabled;
        if (meta.e2eEnabled && !isInitialized()) {
          const restored = await restoreDEKFromSession(projectId, meta);
          if (restored) return true;
          const authResult = await showPasswordModal2(projectId);
          if (authResult) {
            persistDEKToSession(projectId);
            return true;
          } else {
            return false;
          }
        }
        return true;
      } catch (e) {
        console.warn("[ProjectManager] E2E meta \uD655\uC778 \uC2E4\uD328:", e);
        return true;
      }
    };
    const selectProject = async (projectId, skipUrlUpdate = false) => {
      clearKeys();
      try {
        const result = await postgresApi.authenticateProject(projectId);
        if (result.success) {
          const projectName = result.project?.name || currentProjects.find((p) => p.id === projectId)?.name || "\uC774\uB984 \uC5C6\uC74C";
          const existingIdx = currentProjects.findIndex((p) => p.id === projectId);
          if (existingIdx >= 0 && result.project) {
            Object.assign(currentProjects[existingIdx], {
              name: projectName,
              is_premium: result.project.is_premium || false,
              require_password_for_access: result.project.require_password_for_access || false,
              e2e_enabled: result.project.e2e_enabled || false
            });
          } else if (result.project) {
            currentProjects.push({
              id: projectId,
              name: projectName,
              description: result.project?.description || "",
              is_public: result.project?.is_public || false,
              is_premium: result.project?.is_premium || false,
              require_password_for_access: result.project?.require_password_for_access || false,
              e2e_enabled: result.project?.e2e_enabled || false,
              created_at: result.project?.created_at || (/* @__PURE__ */ new Date()).toISOString()
            });
          }
          let recentProjects = JSON.parse(localStorage.getItem("recentProjectsWithNames") || "[]");
          const projectInfo = {
            id: projectId,
            name: projectName,
            lastAccessed: (/* @__PURE__ */ new Date()).toISOString()
          };
          recentProjects = [projectInfo, ...recentProjects.filter((p) => p.id !== projectId)].slice(0, 5);
          localStorage.setItem("recentProjectsWithNames", JSON.stringify(recentProjects));
          let oldRecentProjects = JSON.parse(localStorage.getItem("recentProjects") || "[]");
          oldRecentProjects = [projectId, ...oldRecentProjects.filter((id) => id !== projectId)].slice(0, 5);
          localStorage.setItem("recentProjects", JSON.stringify(oldRecentProjects));
          if (modalElement) {
            modalElement.remove();
            modalElement = null;
          }
          updateProjectDisplay();
          if (!skipUrlUpdate) {
            const newUrl = `${window.location.origin}/project/${projectId}`;
            window.history.pushState({ projectId }, "", newUrl);
          }
          if (!await ensureCryptoInitialized(projectId)) {
            return;
          }
          await loadTasksOrder();
          lockEditing(false);
          await tryRestoreUnlockState();
          renderGantt();
        }
      } catch (error) {
        if (error.message.includes("\uBE44\uBC00\uBC88\uD638")) {
          const authResult = await showPasswordModal2(projectId);
          if (authResult) {
            const { result } = authResult;
            if (result.success) {
              const projectName = result.project?.name || currentProjects.find((p) => p.id === projectId)?.name || "\uC774\uB984 \uC5C6\uC74C";
              const existingIdx2 = currentProjects.findIndex((p) => p.id === projectId);
              if (existingIdx2 >= 0 && result.project) {
                Object.assign(currentProjects[existingIdx2], {
                  name: projectName,
                  is_premium: result.project.is_premium || false,
                  require_password_for_access: result.project.require_password_for_access || false,
                  e2e_enabled: result.project.e2e_enabled || false
                });
              } else if (result.project) {
                currentProjects.push({
                  id: projectId,
                  name: projectName,
                  description: result.project?.description || "",
                  is_public: result.project?.is_public || false,
                  is_premium: result.project?.is_premium || false,
                  require_password_for_access: result.project?.require_password_for_access || false,
                  e2e_enabled: result.project?.e2e_enabled || false,
                  created_at: result.project?.created_at || (/* @__PURE__ */ new Date()).toISOString()
                });
              }
              let recentProjects = JSON.parse(localStorage.getItem("recentProjectsWithNames") || "[]");
              const projectInfo = {
                id: projectId,
                name: projectName,
                lastAccessed: (/* @__PURE__ */ new Date()).toISOString()
              };
              recentProjects = [projectInfo, ...recentProjects.filter((p) => p.id !== projectId)].slice(0, 5);
              localStorage.setItem("recentProjectsWithNames", JSON.stringify(recentProjects));
              if (modalElement) {
                modalElement.remove();
                modalElement = null;
              }
              updateProjectDisplay();
              if (!skipUrlUpdate) {
                const newUrl = `${window.location.origin}/project/${projectId}`;
                window.history.pushState({ projectId }, "", newUrl);
              }
              currentProjectE2E = isE2EEnabled();
              await loadTasksOrder();
              unlockEditing();
              renderGantt();
            }
          }
        } else {
          alert(`\uD504\uB85C\uC81D\uD2B8 \uC120\uD0DD \uC2E4\uD328: ${error.message}`);
        }
      }
    };
    const createProject = async () => {
      const nameInput = document.getElementById("project-name");
      const descInput = document.getElementById("project-description");
      const passwordInput = document.getElementById("project-password");
      const visibilityRadio = document.querySelector('input[name="project-visibility"]:checked');
      const securityRadio = document.querySelector('input[name="security-level"]:checked');
      if (!nameInput.value.trim()) {
        alert("\uD504\uB85C\uC81D\uD2B8 \uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.");
        return;
      }
      if (!passwordInput.value || !passwordInput.value.trim()) {
        alert("\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694.");
        return;
      }
      const isPublic = visibilityRadio?.value === "public";
      const securityLevel = securityRadio?.value || "no-password";
      const requirePasswordForAccess = securityLevel === "password" || securityLevel === "link-password";
      const isPremium = !isPublic || requirePasswordForAccess;
      try {
        const result = await postgresApi.createProject(
          nameInput.value.trim(),
          descInput.value.trim() || void 0,
          passwordInput.value.trim(),
          isPublic,
          isPremium,
          requirePasswordForAccess
        );
        if (result.success) {
          const accessUrl = result.accessUrl || `${window.location.origin}/project/${result.project.id}`;
          const copyUrl = confirm(
            `\uD504\uB85C\uC81D\uD2B8\uAC00 \uC0DD\uC131\uB418\uC5C8\uC2B5\uB2C8\uB2E4!

\uC811\uC18D URL: ${accessUrl}

URL\uC744 \uD074\uB9BD\uBCF4\uB4DC\uC5D0 \uBCF5\uC0AC\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`
          );
          if (copyUrl) {
            try {
              await navigator.clipboard.writeText(accessUrl);
              alert("URL\uC774 \uD074\uB9BD\uBCF4\uB4DC\uC5D0 \uBCF5\uC0AC\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
            } catch (clipError) {
              prompt("\uC544\uB798 URL\uC744 \uBCF5\uC0AC\uD558\uC138\uC694:", accessUrl);
            }
          }
          if (modalElement) {
            modalElement.remove();
            modalElement = null;
          }
          updateProjectDisplay();
          window.location.href = accessUrl;
        }
      } catch (error) {
        alert(`\uD504\uB85C\uC81D\uD2B8 \uC0DD\uC131 \uC2E4\uD328: ${error.message}`);
      }
    };
    const showPasswordModal2 = async (projectId) => {
      return new Promise((resolve) => {
        if (passwordModalElement) {
          passwordModalElement.remove();
        }
        passwordModalElement = document.createElement("div");
        passwordModalElement.className = "modal password-prompt-modal";
        passwordModalElement.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10001;
            `;
        const modalContent = document.createElement("div");
        modalContent.style.cssText = `
                background: white;
                border-radius: 8px;
                padding: 20px;
                width: 400px;
                max-width: 90%;
            `;
        const project = currentProjects.find((p) => p.id === projectId);
        const projectName = project?.name || projectId;
        modalContent.innerHTML = `
                <h3 style="margin-top: 0;">\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 \uC785\uB825</h3>
                <p style="color: #666; margin-bottom: 20px;">
                    \uD504\uB85C\uC81D\uD2B8 "<strong>${projectName}</strong>"\uC5D0 \uC811\uADFC\uD558\uB824\uBA74 \uBE44\uBC00\uBC88\uD638\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.
                </p>
                <div style="position: relative; margin-bottom: 8px;">
                    <input type="password" id="password-input" placeholder="\uBE44\uBC00\uBC88\uD638 \uC785\uB825"
                        style="width: 100%; padding: 10px 40px 10px 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; box-sizing: border-box;"
                        autofocus>
                    <button type="button" id="toggle-password-visibility" style="
                        position: absolute;
                        right: 10px;
                        top: 50%;
                        transform: translateY(-50%);
                        background: none;
                        border: none;
                        cursor: pointer;
                        padding: 5px;
                        color: #666;
                    " title="\uBE44\uBC00\uBC88\uD638 \uD45C\uC2DC/\uC228\uAE30\uAE30">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" id="pwd-eye-icon">
                            <!-- \uB208 \uAC10\uAE34 \uC544\uC774\uCF58 (\uAE30\uBCF8) -->
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                            <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
                <div id="password-error" style="color: #d32f2f; margin-bottom: 12px; font-size: 13px; min-height: 20px;"></div>
                <div style="display: flex; gap: 10px; justify-content: flex-end;">
                    <button id="password-cancel-btn" style="
                        padding: 8px 16px;
                        border: 1px solid #ddd;
                        background: white;
                        border-radius: 4px;
                        cursor: pointer;
                    ">\uCDE8\uC18C</button>
                    <button id="password-confirm-btn" style="
                        padding: 8px 16px;
                        border: none;
                        background: #4285f4;
                        color: white;
                        border-radius: 4px;
                        cursor: pointer;
                    ">\uD655\uC778</button>
                </div>
            `;
        passwordModalElement.appendChild(modalContent);
        document.body.appendChild(passwordModalElement);
        const passwordInput = document.getElementById("password-input");
        const toggleBtn = document.getElementById("toggle-password-visibility");
        const eyeIcon = document.getElementById("pwd-eye-icon");
        const cancelBtn = document.getElementById("password-cancel-btn");
        const confirmBtn = document.getElementById("password-confirm-btn");
        const errorDiv = document.getElementById("password-error");
        let lockoutTimer = null;
        const startLockoutCountdown = (seconds) => {
          if (lockoutTimer) clearInterval(lockoutTimer);
          let remaining = seconds;
          passwordInput.disabled = true;
          confirmBtn.disabled = true;
          errorDiv.textContent = `\uB108\uBB34 \uB9CE\uC740 \uC2DC\uB3C4\uAC00 \uC788\uC5C8\uC2B5\uB2C8\uB2E4. (${remaining}\uCD08 \uD6C4 \uC7AC\uC2DC\uB3C4 \uAC00\uB2A5)`;
          lockoutTimer = setInterval(() => {
            remaining--;
            if (remaining <= 0) {
              clearInterval(lockoutTimer);
              lockoutTimer = null;
              errorDiv.textContent = "";
              passwordInput.disabled = false;
              confirmBtn.disabled = false;
              passwordInput.value = "";
              passwordInput.focus();
            } else {
              errorDiv.textContent = `\uB108\uBB34 \uB9CE\uC740 \uC2DC\uB3C4\uAC00 \uC788\uC5C8\uC2B5\uB2C8\uB2E4. (${remaining}\uCD08 \uD6C4 \uC7AC\uC2DC\uB3C4 \uAC00\uB2A5)`;
            }
          }, 1e3);
        };
        const attemptAuth = async () => {
          const password = passwordInput.value.trim();
          if (!password) return;
          confirmBtn.disabled = true;
          confirmBtn.textContent = "\uD655\uC778 \uC911...";
          errorDiv.textContent = "";
          try {
            const result = await postgresApi.authenticateProject(projectId, password);
            if (lockoutTimer) clearInterval(lockoutTimer);
            if (passwordModalElement) {
              passwordModalElement.remove();
              passwordModalElement = null;
            }
            resolve({ result, password });
          } catch (err) {
            confirmBtn.textContent = "\uD655\uC778";
            if (err.lockedUntilSeconds) {
              startLockoutCountdown(err.lockedUntilSeconds);
            } else if (err.attemptsRemaining !== void 0) {
              confirmBtn.disabled = false;
              errorDiv.textContent = `\uBE44\uBC00\uBC88\uD638\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. (\uB0A8\uC740 \uC2DC\uB3C4: ${err.attemptsRemaining}\uD68C)`;
              passwordInput.value = "";
              passwordInput.focus();
            } else {
              confirmBtn.disabled = false;
              errorDiv.textContent = err.message || "\uC778\uC99D\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.";
            }
          }
        };
        toggleBtn?.addEventListener("click", () => {
          const isPassword = passwordInput.type === "password";
          passwordInput.type = isPassword ? "text" : "password";
          if (eyeIcon) {
            if (isPassword) {
              eyeIcon.innerHTML = `
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                        `;
            } else {
              eyeIcon.innerHTML = `
                            <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                            <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                            <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        `;
            }
          }
        });
        cancelBtn?.addEventListener("click", () => {
          if (lockoutTimer) clearInterval(lockoutTimer);
          if (passwordModalElement) {
            passwordModalElement.remove();
            passwordModalElement = null;
          }
          resolve(null);
        });
        confirmBtn?.addEventListener("click", () => attemptAuth());
        passwordInput.addEventListener("keypress", (e) => {
          if (e.key === "Enter") attemptAuth();
        });
        passwordInput.focus();
      });
    };
    const addStyles = () => {
      if (document.getElementById("project-manager-styles")) return;
      const style = document.createElement("style");
      style.id = "project-manager-styles";
      style.textContent = `
            .project-modal .form-group {
                margin-bottom: 15px;
            }

            .project-modal .form-group label {
                display: block;
                margin-bottom: 5px;
                font-weight: bold;
            }

            .project-modal .form-group input[type="text"],
            .project-modal .form-group input[type="password"],
            .project-modal .form-group textarea {
                width: 100%;
                padding: 8px;
                border: 1px solid #ddd;
                border-radius: 4px;
                font-size: 14px;
            }

            .project-modal .form-group input[type="checkbox"] {
                margin-right: 8px;
            }

            .project-list .project-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px;
                margin-bottom: 10px;
                border: 1px solid #e0e0e0;
                border-radius: 4px;
                transition: background 0.2s;
            }

            .project-list .project-item:hover {
                background: #f5f5f5;
            }

            .project-list .project-info {
                flex: 1;
            }

            .project-list .project-info strong {
                display: block;
                margin-bottom: 4px;
            }

            .project-list .project-info small {
                display: block;
                color: #666;
            }

            .project-list h4 {
                margin: 20px 0 10px 0;
                color: #333;
            }

            .btn {
                padding: 8px 16px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
                transition: background 0.2s;
            }

            .btn-primary {
                background: #4285f4;
                color: white;
            }

            .btn-primary:hover {
                background: #357ae8;
            }

            .btn-secondary {
                background: #f0f0f0;
                color: #333;
            }

            .btn-secondary:hover {
                background: #e0e0e0;
            }

            .btn-sm {
                padding: 6px 12px;
                font-size: 12px;
            }

            .settings-section {
                margin-bottom: 30px;
                padding: 20px;
                border: 1px solid #e0e0e0;
                border-radius: 4px;
            }

            .settings-section h4 {
                margin-top: 0;
                margin-bottom: 15px;
                color: #333;
            }

            .settings-section.danger-zone {
                border-color: #ff4444;
                background: #fff5f5;
            }

            .btn-danger {
                background: #ff4444;
                color: white;
            }

            .btn-danger:hover {
                background: #cc0000;
            }

            .password-section {
                margin-bottom: 15px;
                padding: 15px;
                background: #f9f9f9;
                border-radius: 4px;
            }

            .password-section h5 {
                margin-top: 0;
                margin-bottom: 10px;
                font-size: 14px;
            }

            /* \uCE74\uB4DC \uADF8\uB9AC\uB4DC \uB808\uC774\uC544\uC6C3 */
            .option-cards-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 16px;
                margin-bottom: 10px;
            }

            /* \uC635\uC158 \uCE74\uB4DC \uC2A4\uD0C0\uC77C */
            .option-card {
                position: relative;
                padding: 24px 20px;
                border: 2px solid #e0e0e0;
                border-radius: 12px;
                cursor: pointer;
                transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                background: #ffffff;
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                text-align: center;
            }

            /* \uCE74\uB4DC \uD638\uBC84 \uD6A8\uACFC */
            .option-card:hover {
                transform: translateY(-2px) scale(1.02);
                box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
                border-color: #b0b0b0;
            }

            /* \uC120\uD0DD\uB41C \uCE74\uB4DC */
            .option-card.selected {
                border: 2px solid transparent;
                background: linear-gradient(white, white) padding-box,
                            linear-gradient(135deg, #667eea 0%, #764ba2 100%) border-box;
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.25);
            }

            /* \uC120\uD0DD\uB41C \uCE74\uB4DC \uD638\uBC84 */
            .option-card.selected:hover {
                transform: translateY(-2px) scale(1.02);
                box-shadow: 0 8px 20px rgba(102, 126, 234, 0.35);
            }

            /* \uCE74\uB4DC \uC544\uC774\uCF58 */
            .card-icon {
                font-size: 36px;
                margin-bottom: 12px;
                line-height: 1;
            }

            /* \uCE74\uB4DC \uC81C\uBAA9 */
            .card-title {
                font-size: 15px;
                font-weight: 600;
                color: #333;
                margin-bottom: 8px;
                line-height: 1.4;
            }

            /* \uCE74\uB4DC \uC124\uBA85 */
            .card-description {
                font-size: 13px;
                color: #666;
                line-height: 1.5;
            }

            /* Premium \uBC43\uC9C0 (\uC778\uB77C\uC778) */
            .premium-badge-inline {
                display: inline-block;
                margin-left: 6px;
                padding: 2px 8px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                font-size: 10px;
                font-weight: 600;
                border-radius: 10px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                vertical-align: middle;
            }

            /* \uBC18\uC751\uD615: \uBAA8\uBC14\uC77C\uC5D0\uC11C\uB294 1\uC5F4\uB85C */
            @media (max-width: 600px) {
                .option-cards-grid {
                    grid-template-columns: 1fr;
                }
            }

            /* \uD504\uB85C\uC81D\uD2B8 \uB4DC\uB86D\uB2E4\uC6B4 \uBA54\uB274 */
            .project-menu {
                position: fixed;
                background: white;
                border-radius: 8px;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
                border: 1px solid #e0e0e0;
                z-index: 10000;
                min-width: 200px;
                padding: 6px 0;
                animation: projectMenuFadeIn 0.15s ease-out;
            }
            @keyframes projectMenuFadeIn {
                from { opacity: 0; transform: translateY(-4px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .project-menu-item {
                display: flex;
                align-items: center;
                gap: 8px;
                width: 100%;
                padding: 10px 16px;
                border: none;
                background: none;
                cursor: pointer;
                font-size: 14px;
                text-align: left;
                color: #333;
                transition: background 0.15s;
            }
            .project-menu-item:hover:not(.disabled) {
                background: #f5f5f5;
            }
            .project-menu-item.disabled {
                color: #bbb;
                cursor: not-allowed;
            }
            .project-menu-icon {
                font-size: 16px;
                width: 20px;
                text-align: center;
            }
            .project-menu-backdrop {
                position: fixed;
                top: 0; left: 0; right: 0; bottom: 0;
                background: rgba(0, 0, 0, 0.3);
                z-index: 9999;
            }

            /* \uBAA8\uBC14\uC77C: \uD558\uB2E8 \uC2DC\uD2B8 \uC2A4\uD0C0\uC77C */
            .project-menu.project-menu-mobile {
                position: fixed !important;
                bottom: 0 !important;
                left: 0 !important;
                right: 0 !important;
                top: auto !important;
                border-radius: 12px 12px 0 0 !important;
                min-width: 100% !important;
                padding: 12px 0 env(safe-area-inset-bottom, 12px) !important;
                animation: projectMenuSlideUp 0.2s ease-out;
            }
            @keyframes projectMenuSlideUp {
                from { opacity: 0; transform: translateY(100%); }
                to { opacity: 1; transform: translateY(0); }
            }
            .project-menu-mobile .project-menu-item {
                padding: 14px 20px !important;
                font-size: 16px !important;
            }
        `;
      document.head.appendChild(style);
    };
    let initPromise = null;
    const init = () => {
      const ganttContainer = document.getElementById("ganttContainer");
      if (!ganttContainer) {
        return;
      }
      if (window.location.pathname === "/introduce" || window.location.pathname === "/projects") {
        return;
      }
      const pathMatch = window.location.pathname.match(/^\/project\/([^\/]+)$/);
      const projectIdFromUrl = pathMatch ? pathMatch[1] : null;
      if (projectIdFromUrl) {
        initPromise = selectProjectFromUrl(projectIdFromUrl);
      } else {
        showNewProjectModal();
      }
      addProjectSwitchButton();
      window.addEventListener("popstate", () => {
        const pathMatch2 = window.location.pathname.match(/^\/project\/([^\/]+)$/);
        const projectId = pathMatch2 ? pathMatch2[1] : null;
        if (projectId) {
          selectProjectFromUrl(projectId);
        } else {
          showNewProjectModal();
        }
      });
    };
    init();
    return {
      showProjectModal,
      showProjectMenu,
      showNewProjectModal,
      showProjectSettingsModal,
      getInitPromise: () => initPromise
    };
  };
  var projectManager = createProjectManager();

  // ts/main.ts
  async function initializeApp() {
    setDefaultTaskProperties();
    if (isMobile()) {
      initMobileEditor();
    }
    const initPromise = projectManager.getInitPromise?.();
    if (initPromise) {
      try {
        await initPromise;
      } catch (error) {
        console.error("[Main] Project init failed:", error);
      }
    }
    let password = "";
    if (state.tasks.length === 0) {
      try {
        await loadTasksOrder();
      } catch (error) {
        console.error("Initial load error:", error);
        if (error.message.includes("401") || error.message.includes("Unauthorized")) {
          console.log("[Main] Authentication required for initial load");
          password = await showPasswordModal("\uD504\uB85C\uC81D\uD2B8 \uC7A0\uAE08 \uD574\uC81C", "\uC774 \uD504\uB85C\uC81D\uD2B8\uB294 \uBE44\uBC00\uBC88\uD638\uB85C \uBCF4\uD638\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4.");
          if (password) {
            try {
              const projectId2 = postgresApi?.getCurrentProject();
              if (projectId2) {
                await postgresApi.authenticateProject(projectId2, password);
                await loadTasksOrder();
              }
            } catch (authError) {
              alert(`\uC778\uC99D \uC2E4\uD328: ${authError.message}`);
            }
          }
        }
      }
    }
    const savedTaskListWidth = localStorage.getItem(LS_KEY_TASK_LIST_WIDTH);
    if (savedTaskListWidth) {
      taskListPanel.style.width = savedTaskListWidth;
    }
    const projectId = postgresApi?.getCurrentProject();
    if (projectId) {
      console.log("[Main] Initializing realtime sync for project:", projectId);
      try {
        const token = getProjectToken(projectId);
        console.log("[Main] Calling initRealtimeSync with password:", password ? "***" : "(empty)", "token:", token ? "***" : "(none)");
        await initRealtimeSync(projectId, password || void 0, token);
      } catch (error) {
        console.error("[Main] Failed to initialize realtime sync:", error);
      }
    }
    initializeEditLockButton();
    initializeKeyboardShortcuts();
    startSessionKeepAlive();
    const defaultValues = getDefaultValues();
    if (defaultValues.dayWidth) {
      setDayWidth(defaultValues.dayWidth);
    }
    initDateRangePopover();
    renderGantt();
    if (state.tasks.length === 0 && postgresApi.getCurrentProject()) {
      showOnboardingOverlay();
    }
    loadTagSidebarState();
    initTagSidebar();
    const savedPriorityMode = localStorage.getItem(LS_KEY_PRIORITY_SORT_MODE);
    if (savedPriorityMode === "priority" || savedPriorityMode === "default") {
      state.prioritySortMode = savedPriorityMode;
    }
    const priorityBtn = document.getElementById("togglePrioritySortBtn");
    if (priorityBtn) {
      priorityBtn.textContent = state.prioritySortMode === "priority" ? "\u26A1 \uC6B0\uC120\uC21C\uC704 \u2713" : "\u26A1 \uC6B0\uC120\uC21C\uC704";
    }
    initFilterBar();
    initBatchActionToolbar();
  }
  function showOnboardingOverlay() {
    const container = document.getElementById("taskListScrollable");
    if (!container) return;
    const overlay = document.createElement("div");
    overlay.id = "onboarding-overlay";
    overlay.innerHTML = `
        <div class="onboarding-content">
            <div class="onboarding-icon">\u{1F389}</div>
            <h3>\uD504\uB85C\uC81D\uD2B8\uAC00 \uC0DD\uC131\uB418\uC5C8\uC5B4\uC694!</h3>
            <p>\uCCAB \uC791\uC5C5\uC744 \uCD94\uAC00\uD574\uC11C \uC2DC\uC791\uD574\uBCF4\uC138\uC694</p>
            <button class="btn btn-primary" id="onboarding-add-task">
                \u2795 \uCCAB \uC791\uC5C5 \uCD94\uAC00\uD558\uAE30
            </button>
            <button class="btn btn-secondary" id="onboarding-add-sample">
                \u{1F4CB} \uC0D8\uD50C \uC791\uC5C5\uC73C\uB85C \uC2DC\uC791\uD558\uAE30
            </button>
        </div>
    `;
    container.appendChild(overlay);
    document.getElementById("onboarding-add-task")?.addEventListener("click", async () => {
      overlay.remove();
      await addTask(null, "task");
    });
    document.getElementById("onboarding-add-sample")?.addEventListener("click", async () => {
      overlay.remove();
      await addSampleTasks();
    });
  }
  async function addSampleTasks() {
    const groupId = await addTask(null, "group", "\uC2DC\uC791 \uAC00\uC774\uB4DC");
    if (groupId) {
      await addTask(groupId, "task", "\uC791\uC5C5\uC744 \uB4DC\uB798\uADF8\uD558\uC5EC \uC77C\uC815 \uBCC0\uACBD\uD558\uAE30");
      await addTask(groupId, "task", "\uC791\uC5C5\uC744 \uD074\uB9AD\uD558\uC5EC \uC0C1\uC138 \uB0B4\uC6A9 \uD3B8\uC9D1\uD558\uAE30");
    }
    await addTask(null, "task", "\uB098\uC758 \uCCAB \uC791\uC5C5");
  }
  function initializeKeyboardShortcuts() {
    const shortcutsBtn = document.getElementById("keyboardShortcutsBtn");
    const shortcutsPanel = document.getElementById("keyboardShortcutsPanel");
    const closeBtn = document.getElementById("shortcutsCloseBtn");
    if (!shortcutsBtn || !shortcutsPanel || !closeBtn) {
      console.warn("\uD0A4\uBCF4\uB4DC \uB2E8\uCD95\uD0A4 \uB3C4\uC6C0\uB9D0 \uC694\uC18C\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
      return;
    }
    shortcutsBtn.addEventListener("click", () => {
      shortcutsPanel.classList.add("active");
    });
    closeBtn.addEventListener("click", () => {
      shortcutsPanel.classList.remove("active");
    });
    document.addEventListener("click", (e) => {
      const target = e.target;
      if (shortcutsPanel.classList.contains("active") && !shortcutsPanel.contains(target) && !shortcutsBtn.contains(target)) {
        shortcutsPanel.classList.remove("active");
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && shortcutsPanel.classList.contains("active")) {
        shortcutsPanel.classList.remove("active");
      }
    });
  }
  document.addEventListener("DOMContentLoaded", initializeApp);
})();
/*! Bundled license information:

html2canvas/dist/html2canvas.js:
  (*!
   * html2canvas 1.4.1 <https://html2canvas.hertzen.com>
   * Copyright (c) 2022 Niklas von Hertzen <https://hertzen.com>
   * Released under MIT License
   *)
  (*! *****************************************************************************
      Copyright (c) Microsoft Corporation.
  
      Permission to use, copy, modify, and/or distribute this software for any
      purpose with or without fee is hereby granted.
  
      THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
      REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
      AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
      INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
      LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
      OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
      PERFORMANCE OF THIS SOFTWARE.
      ***************************************************************************** *)
*/
//# sourceMappingURL=app.bundle.js.map
