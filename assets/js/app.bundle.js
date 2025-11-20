(() => {
  // ts/_bundle_entry.ts
  var DAY_WIDTH = 40;
  var ROW_HEIGHT = 40;
  var INDENT_WIDTH = 20;
  var renderGanttCallCount = 0;
  var isRenderingGantt = false;
  var getCurrentYearRange = () => {
    const today = /* @__PURE__ */ new Date();
    const currentYear = today.getFullYear();
    return {
      start: /* @__PURE__ */ new Date(`${currentYear}-01-01`),
      end: /* @__PURE__ */ new Date(`${currentYear + 1}-12-31`)
    };
  };
  var defaultDateRange = getCurrentYearRange();
  var currentTimelineStartDate = defaultDateRange.start;
  var currentTimelineEndDate = defaultDateRange.end;
  var selectedTaskIds = /* @__PURE__ */ new Set();
  var lastSelectedTaskId = null;
  Object.defineProperty(window, "selectedTaskId", {
    get: () => selectedTaskIds.size > 0 ? Array.from(selectedTaskIds)[0] : null,
    configurable: true
  });
  var datesInRange = [];
  var taskNameOutsideBar = true;
  var useGroupColorForChildTasks = true;
  var isBaselineMode = false;
  var baselinePosition = null;
  var baselineTaskId = null;
  var isEditLocked = true;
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
  function calculateGroupDates(groupId, allTasks) {
    const childTasks = allTasks.filter(
      (task) => task.parentId === groupId && !task.isGroup && task.start && task.end
    );
    if (childTasks.length === 0) {
      const group = allTasks.find((task) => task.id === groupId);
      if (group && group.start && group.end) {
        return {
          start: group.start,
          end: group.end
        };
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
      const endDate = addDaysToDate(startDate, (defaultValues.taskDuration || 1) - 1);
      return {
        start: formatDate(startDate),
        end: formatDate(endDate)
      };
    }
    let earliestStart = new Date(childTasks[0].start);
    let latestEnd = new Date(childTasks[0].end);
    childTasks.forEach((task) => {
      const startDate = new Date(task.start);
      const endDate = new Date(task.end);
      if (startDate < earliestStart) {
        earliestStart = startDate;
      }
      if (endDate > latestEnd) {
        latestEnd = endDate;
      }
    });
    const childGroups = allTasks.filter((task) => task.parentId === groupId && task.isGroup);
    childGroups.forEach((childGroup) => {
      const childGroupDates = calculateGroupDates(childGroup.id, allTasks);
      const childStart = new Date(childGroupDates.start);
      const childEnd = new Date(childGroupDates.end);
      if (childStart < earliestStart) {
        earliestStart = childStart;
      }
      if (childEnd > latestEnd) {
        latestEnd = childEnd;
      }
    });
    return {
      start: formatDate(earliestStart),
      end: formatDate(latestEnd)
    };
  }
  function updateAllGroupDates(tasks2) {
    const groups = tasks2.filter((task) => task.isGroup);
    groups.forEach((group) => {
      const dates = calculateGroupDates(group.id, tasks2);
      group.start = dates.start;
      group.end = dates.end;
    });
  }
  function moveGroupAndChildren(groupId, daysDelta, allTasks) {
    const tasksToMove = [];
    const queue = [groupId];
    const visited = /* @__PURE__ */ new Set();
    while (queue.length > 0) {
      const currentId = queue.shift();
      if (visited.has(currentId)) continue;
      visited.add(currentId);
      const currentTask = allTasks.find((t) => t.id === currentId);
      if (currentTask) {
        tasksToMove.push(currentTask);
        allTasks.forEach((task) => {
          if (task.parentId === currentId) {
            queue.push(task.id);
          }
        });
      }
    }
    tasksToMove.forEach((task) => {
      if (task.start && task.end) {
        const newStart = addDaysToDate(task.start, daysDelta);
        const newEnd = addDaysToDate(task.end, daysDelta);
        task.start = formatDate(newStart);
        task.end = formatDate(newEnd);
      }
    });
  }
  function saveBaselinePosition() {
    if (baselinePosition !== null || baselineTaskId !== null) {
      const baselineData = {
        position: baselinePosition,
        taskId: baselineTaskId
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
        baselinePosition = baselineData.position;
        baselineTaskId = baselineData.taskId || null;
      } catch (e) {
        const oldSaved = localStorage.getItem("ganttBaselinePosition");
        if (oldSaved !== null) {
          baselinePosition = parseInt(oldSaved, 10);
          baselineTaskId = null;
        }
      }
    }
  }
  function setBaselinePosition(position) {
    baselinePosition = position;
    saveBaselinePosition();
    renderGantt();
  }
  function toggleBaselineMode() {
    isBaselineMode = !isBaselineMode;
    const button = document.getElementById("baselineToggleButton");
    const timelineGrid2 = document.getElementById("timelineGrid");
    if (button) {
      if (isBaselineMode) {
        button.classList.add("baseline-mode-active");
        button.textContent = "\uAE30\uC900\uC120 \uC124\uC815 \uC911...";
      } else {
        button.classList.remove("baseline-mode-active");
        button.textContent = "\uAE30\uC900\uC120 \uC124\uC815";
      }
    }
    if (timelineGrid2) {
      if (isBaselineMode) {
        timelineGrid2.classList.add("baseline-mode");
      } else {
        timelineGrid2.classList.remove("baseline-mode");
      }
    }
  }
  function removeBaseline() {
    if (baselinePosition !== null || baselineTaskId !== null) {
      if (confirm("\uAE30\uC900\uC120\uC744 \uC81C\uAC70\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?")) {
        baselineTaskId = null;
        setBaselinePosition(null);
      }
    } else {
      alert("\uC124\uC815\uB41C \uAE30\uC900\uC120\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
    }
  }
  function calculateBaselineVisualPosition(allTasks) {
    if (!baselineTaskId && (baselinePosition === null || baselinePosition < 0)) {
      return null;
    }
    const reorderedTasks = reorderTasksForHierarchy(allTasks);
    const tasksMap = new Map(reorderedTasks.map((task) => [task.id, task]));
    const visibleTasks = reorderedTasks.filter(
      (task) => isTaskEffectivelyVisible(task.id, tasksMap)
    );
    if (baselineTaskId) {
      const baselineTaskIndex = visibleTasks.findIndex((task) => task.id === baselineTaskId);
      if (baselineTaskIndex !== -1) {
        return baselineTaskIndex;
      }
      const baselineTaskInAllTasks = reorderedTasks.find((task) => task.id === baselineTaskId);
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
      const storedPosition = baselinePosition || 0;
      return Math.min(storedPosition, visibleTasks.length);
    }
  }
  function updateBaselineAfterGroupToggle(allTasks) {
    if (baselineTaskId || baselinePosition !== null && baselinePosition >= 0) {
      const newPosition = calculateBaselineVisualPosition(allTasks);
      if (newPosition !== null) {
        baselinePosition = newPosition;
      } else {
        baselineTaskId = null;
        baselinePosition = null;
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
  function fixSelfReferencingTasks(tasks2) {
    const selfReferencingTasks = [];
    const normalTasks = [];
    let hasCircularReference = false;
    tasks2.forEach((task) => {
      if (task.parentId && task.parentId === task.id) {
        console.warn(`Task "${task.name}" (ID: ${task.id}) has self-reference. Removing parentId.`);
        task.parentId = null;
        hasCircularReference = true;
        selfReferencingTasks.push(task);
      } else {
        normalTasks.push(task);
      }
    });
    if (hasCircularReference) {
      console.log("Fixed self-referencing tasks and moved them to the top");
    }
    return [...selfReferencingTasks, ...normalTasks];
  }
  function scrollToDate(targetDate) {
    const timelineScrollable2 = document.getElementById("timelineScrollable");
    if (!timelineScrollable2) return;
    if (isDateInRange(targetDate, currentTimelineStartDate, currentTimelineEndDate)) {
      const daysFromStart = dateDiffInDays(currentTimelineStartDate, targetDate);
      const scrollPosition = daysFromStart * DAY_WIDTH;
      const timelinePanelWidth = document.getElementById("timelinePanel").clientWidth;
      const centeredScrollPosition = Math.max(0, scrollPosition - timelinePanelWidth / 2);
      timelineScrollable2.scrollLeft = centeredScrollPosition;
    } else {
      const closestDate = getClosestDateInRange(targetDate, currentTimelineStartDate, currentTimelineEndDate);
      const daysFromStart = dateDiffInDays(currentTimelineStartDate, closestDate);
      const scrollPosition = daysFromStart * DAY_WIDTH;
      const timelinePanelWidth = document.getElementById("timelinePanel").clientWidth;
      const centeredScrollPosition = Math.max(0, scrollPosition - timelinePanelWidth / 2);
      timelineScrollable2.scrollLeft = centeredScrollPosition;
    }
  }
  var API_BASE_URL_TEMPLATE = "https://json.godd.app/api/files/{projectId}";
  var tasks = [];
  function getApiBaseUrl() {
    const projectId = window.postgresApi?.getCurrentProject();
    if (!projectId) {
      console.warn("No project selected. API calls will fail.");
      return "";
    }
    return API_BASE_URL_TEMPLATE.replace("{projectId}", projectId);
  }
  async function saveTasksOrder() {
    try {
      const apiUrl = getApiBaseUrl();
      if (!apiUrl) {
        console.warn("No project selected. Cannot save tasks.");
        return;
      }
      const response = await fetch(`${apiUrl}/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(tasks)
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`API Error: ${response.status} ${response.statusText}. Server response: ${errorText}`);
        throw new Error(`Failed to save tasks: ${response.status} ${response.statusText}. Server: ${errorText}`);
      }
      const projectId = window.postgresApi?.getCurrentProject();
      if (!projectId) {
        console.warn("No project selected for timeline settings.");
        return;
      }
      localStorage.setItem(`ganttTimelineStart_${projectId}`, currentTimelineStartDate.toISOString().split("T")[0]);
      localStorage.setItem(`ganttTimelineEnd_${projectId}`, currentTimelineEndDate.toISOString().split("T")[0]);
      if (typeof broadcastTaskChange === "function") {
        broadcastTaskChange("reordered", tasks);
      }
    } catch (error) {
      console.error("Error saving tasks to API (in catch block):", error);
    }
  }
  function fixSelfReferencingTasks(tasks2) {
    return tasks2.map((task) => {
      if (task.id === task.parentId) {
        console.warn(`Self-referencing task found: ${task.id}. Removing parentId.`);
        return { ...task, parentId: null };
      }
      return task;
    });
  }
  function validateAndCleanupTasks(tasksArray) {
    const cleanedTasks = fixSelfReferencingTasks(tasksArray);
    const taskMap = new Map(cleanedTasks.map((task) => [task.id, task]));
    const validTasks = [];
    const orphanedTasks = [];
    console.log("=== \uB370\uC774\uD130 \uAC80\uC99D \uC2DC\uC791 ===");
    console.log(`\uB85C\uB4DC\uB41C \uC804\uCCB4 \uC791\uC5C5 \uC218: ${cleanedTasks.length}`);
    for (const task of cleanedTasks) {
      if (!task.id || !task.name) {
        console.warn("\uD544\uC218 \uD544\uB4DC(id \uB610\uB294 name)\uAC00 \uB204\uB77D\uB41C \uC791\uC5C5:", task);
        continue;
      }
      if (task.parentId) {
        const parent = taskMap.get(task.parentId);
        if (!parent) {
          console.error(`\uACE0\uC544 \uC791\uC5C5 \uBC1C\uACAC: \uC791\uC5C5 "${task.name}" (${task.id})\uC758 \uBD80\uBAA8 "${task.parentId}"\uAC00 \uC874\uC7AC\uD558\uC9C0 \uC54A\uC74C!`);
          orphanedTasks.push(task);
          task.parentId = null;
          console.log(`\uC218\uC815\uB428: \uACE0\uC544 \uC791\uC5C5 "${task.name}"\uC744 \uCD5C\uC0C1\uC704 \uB808\uBCA8\uB85C \uC774\uB3D9`);
        } else if (!parent.isGroup) {
          console.error(`\uC798\uBABB\uB41C \uBD80\uBAA8: \uC791\uC5C5 "${task.name}" (${task.id})\uC758 \uBD80\uBAA8 "${parent.name}" (${task.parentId})\uAC00 \uADF8\uB8F9\uC774 \uC544\uB2D8!`);
          task.parentId = null;
          console.log(`\uC218\uC815\uB428: \uC791\uC5C5 "${task.name}"\uC744 \uCD5C\uC0C1\uC704 \uB808\uBCA8\uB85C \uC774\uB3D9 (\uBD80\uBAA8\uAC00 \uADF8\uB8F9\uC774 \uC544\uB2D8)`);
        }
      }
      if (task.isGroup && typeof task.isCollapsed === "undefined") {
        task.isCollapsed = false;
      }
      if (typeof task.isGroup === "undefined") {
        task.isGroup = false;
      }
      if (typeof task.pinToTop === "undefined") {
        task.pinToTop = false;
      }
      if (typeof task.pinToToday === "undefined") {
        task.pinToToday = false;
      }
      validTasks.push(task);
    }
    if (orphanedTasks.length > 0) {
      console.error(`${orphanedTasks.length}\uAC1C\uC758 \uACE0\uC544 \uC791\uC5C5\uC774 \uBC1C\uACAC\uB418\uC5B4 \uC218\uC815\uB428:`);
      orphanedTasks.forEach((task) => {
        console.error(`- "${task.name}" (${task.id})\uC758 \uB204\uB77D\uB41C \uBD80\uBAA8: ${task.parentId}`);
      });
    }
    console.log(`\uC815\uB9AC \uD6C4 \uC720\uD6A8\uD55C \uC791\uC5C5 \uC218: ${validTasks.length}`);
    console.log("=== \uB370\uC774\uD130 \uAC80\uC99D \uC885\uB8CC ===");
    return validTasks;
  }
  async function loadTasksOrder() {
    try {
      const apiUrl = getApiBaseUrl();
      if (!apiUrl) {
        console.warn("No project selected. Cannot load tasks.");
        tasks = [];
        return;
      }
      const response = await fetch(`${apiUrl}/items`);
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to load tasks: ${response.status} ${response.statusText}. Server: ${errorText}`);
      }
      const loadedTasks = await response.json();
      if (Array.isArray(loadedTasks)) {
        const originalLength = loadedTasks.length;
        tasks = validateAndCleanupTasks(loadedTasks);
        if (tasks.length !== originalLength || tasks.some((task, index) => loadedTasks[index] && task.parentId !== loadedTasks[index].parentId)) {
          console.log("\uB370\uC774\uD130 \uC624\uB958\uAC00 \uAC10\uC9C0\uB418\uACE0 \uC218\uC815\uB428, \uC218\uC815\uB41C \uBC84\uC804 \uC800\uC7A5 \uC911...");
          setTimeout(() => saveTasksOrder(), 1e3);
        }
      } else {
        console.warn("\uB85C\uB4DC\uB41C \uB370\uC774\uD130\uAC00 \uBC30\uC5F4\uC774 \uC544\uB2D8. \uBE48 \uC791\uC5C5 \uBAA9\uB85D \uC0AC\uC6A9.", loadedTasks);
        tasks = [];
      }
    } catch (error) {
      console.error("API\uC5D0\uC11C \uC791\uC5C5 \uB85C\uB4DC \uC624\uB958:", error);
      if (error.message.includes("401") || error.message.includes("Unauthorized")) {
        throw error;
      }
      if (!error.message.includes("404")) {
        alert(`\uC791\uC5C5 \uB85C\uB4DC \uC624\uB958: ${error.message}
\uBE48 \uBAA9\uB85D \uB610\uB294 \uC774\uC804\uC5D0 \uB85C\uB4DC\uB41C \uB370\uC774\uD130(\uC788\uB294 \uACBD\uC6B0)\uB85C \uB300\uCCB4\uD569\uB2C8\uB2E4.`);
      }
      tasks = [];
    }
    const projectId = window.postgresApi?.getCurrentProject() || "gantt";
    const savedTimelineStart = localStorage.getItem(`ganttTimelineStart_${projectId}`);
    const savedTimelineEnd = localStorage.getItem(`ganttTimelineEnd_${projectId}`);
    if (savedTimelineStart) {
      currentTimelineStartDate = new Date(savedTimelineStart);
      const startDateInput = document.getElementById("startDateInput");
      if (startDateInput) {
        startDateInput.value = savedTimelineStart;
      }
    }
    if (savedTimelineEnd) {
      currentTimelineEndDate = new Date(savedTimelineEnd);
      const endDateInput = document.getElementById("endDateInput");
      if (endDateInput) {
        endDateInput.value = savedTimelineEnd;
      }
    }
  }
  function setDefaultTaskProperties() {
    tasks.forEach((task) => {
      if (task.isGroup && typeof task.isCollapsed === "undefined") {
        task.isCollapsed = false;
      }
      if (typeof task.isGroup === "undefined") {
        task.isGroup = !(task.start && task.end);
      }
    });
  }
  function generateUniqueId() {
    return "task_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
  }
  var DEFAULT_VALUES_KEY = "ganttDefaultValues";
  var initialDefaultValues = {
    taskDuration: 1,
    // 기본 작업 기간 (1일)
    taskColor: "#4CAF50",
    // 작업 기본 색상 (녹색)
    groupColor: "#2196F3",
    // 그룹 기본 색상 (파란색)
    useCurrentDateAsDefault: true
    // 오늘 날짜를 기본값으로 사용
  };
  function getDefaultValues() {
    const storedValues = localStorage.getItem(DEFAULT_VALUES_KEY);
    if (storedValues) {
      const parsed = JSON.parse(storedValues);
      return {
        taskDuration: parsed.taskDuration || 1,
        taskColor: parsed.taskColor || "#4CAF50",
        groupColor: parsed.groupColor || "#2196F3",
        useCurrentDateAsDefault: parsed.useCurrentDateAsDefault !== void 0 ? parsed.useCurrentDateAsDefault : true,
        defaultStartDate: parsed.defaultStartDate
      };
    }
    return initialDefaultValues;
  }
  function setDefaultValues(newValues) {
    localStorage.setItem(DEFAULT_VALUES_KEY, JSON.stringify(newValues));
  }
  if (!localStorage.getItem(DEFAULT_VALUES_KEY)) {
    setDefaultValues(initialDefaultValues);
  }
  function getBackupFilename() {
    const now = /* @__PURE__ */ new Date();
    const koreanTime = new Date(now.getTime() + 9 * 60 * 60 * 1e3);
    const year = koreanTime.getFullYear().toString().slice(-2);
    const month = String(koreanTime.getMonth() + 1).padStart(2, "0");
    const day = String(koreanTime.getDate()).padStart(2, "0");
    const hour = String(koreanTime.getHours()).padStart(2, "0");
    const minute = String(koreanTime.getMinutes()).padStart(2, "0");
    const second = String(koreanTime.getSeconds()).padStart(2, "0");
    const projectId = window.postgresApi?.getCurrentProject() || "gantt";
    return `${projectId}_${year}${month}${day}_${hour}${minute}${second}_backup`;
  }
  async function createBackup() {
    try {
      const backupFilename = getBackupFilename();
      const backupUrl = `https://json.godd.app/api/files/${backupFilename}/items`;
      const response = await fetch(backupUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(tasks)
      });
      if (!response.ok) {
        throw new Error(`Backup failed: ${response.status} ${response.statusText}`);
      }
      console.log(`\uBC31\uC5C5 \uC0DD\uC131 \uC131\uACF5: ${backupFilename}`);
      const projectId = window.postgresApi?.getCurrentProject() || "gantt";
      localStorage.setItem(`lastBackupTime_${projectId}`, (/* @__PURE__ */ new Date()).toISOString());
    } catch (error) {
      console.error("\uBC31\uC5C5 \uC0DD\uC131 \uC2E4\uD328:", error);
    }
  }
  function shouldCreateBackup() {
    const projectId = window.postgresApi?.getCurrentProject() || "gantt";
    const lastBackupTime = localStorage.getItem(`lastBackupTime_${projectId}`);
    if (!lastBackupTime) return true;
    const lastBackup = new Date(lastBackupTime);
    const now = /* @__PURE__ */ new Date();
    const eightHoursInMs = 8 * 60 * 60 * 1e3;
    return now.getTime() - lastBackup.getTime() >= eightHoursInMs;
  }
  function startAutoBackup() {
    if (shouldCreateBackup()) {
      createBackup();
    }
    const originalSaveTasksOrder = saveTasksOrder;
    window.saveTasksOrder = async function() {
      await originalSaveTasksOrder();
      if (shouldCreateBackup()) {
        createBackup();
      }
    };
    setInterval(() => {
      if (shouldCreateBackup()) {
        createBackup();
      }
    }, 30 * 60 * 1e3);
    console.log("\uC790\uB3D9 \uBC31\uC5C5 \uC2DC\uC2A4\uD15C \uC2DC\uC791 - 30\uBD84\uB9C8\uB2E4 \uD655\uC778\uD558\uACE0 8\uC2DC\uAC04\uC774 \uC9C0\uB0AC\uC73C\uBA74 \uBC31\uC5C5");
  }
  window.addEventListener("beforeunload", () => {
    if (shouldCreateBackup()) {
      navigator.sendBeacon && navigator.sendBeacon(
        `https://json.godd.app/api/files/${getBackupFilename()}/items`,
        JSON.stringify(tasks)
      );
    }
  });
  async function addTaskFromAPI(taskData) {
    try {
      const defaultValues = getDefaultValues();
      if (!taskData.name || !taskData.name.trim()) {
        return { success: false, message: "\uC791\uC5C5 \uC774\uB984\uC740 \uD544\uC218\uC785\uB2C8\uB2E4" };
      }
      const newTask = {
        id: taskData.id || generateUniqueId(),
        name: taskData.name.trim(),
        isGroup: taskData.isGroup || false,
        parentId: taskData.parentId || null,
        color: taskData.color || (taskData.isGroup ? defaultValues.groupColor : defaultValues.taskColor),
        description: taskData.description || ""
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
        const parent = tasks.find((t) => t.id === newTask.parentId);
        if (!parent) {
          return { success: false, message: `ID '${newTask.parentId}'\uC778 \uBD80\uBAA8 \uC791\uC5C5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC74C` };
        }
        if (!parent.isGroup) {
          return { success: false, message: "\uBD80\uBAA8\uB294 \uADF8\uB8F9\uC774\uC5B4\uC57C \uD569\uB2C8\uB2E4" };
        }
      }
      if (tasks.find((t) => t.id === newTask.id)) {
        return { success: false, message: `ID '${newTask.id}'\uC778 \uC791\uC5C5\uC774 \uC774\uBBF8 \uC874\uC7AC\uD569\uB2C8\uB2E4` };
      }
      tasks.push(newTask);
      await saveTasksOrder();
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
  if (typeof window !== "undefined") {
    window.ganttAPI = {
      addTask: addTaskFromAPI,
      addMultipleTasks: addMultipleTasksFromAPI,
      getTasks: () => tasks,
      getTask: (id) => tasks.find((t) => t.id === id),
      refresh: () => renderGantt()
    };
  }
  if (typeof window !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startAutoBackup);
    } else {
      startAutoBackup();
    }
    window.tasks = tasks;
    window.loadTasksOrder = loadTasksOrder;
    window.saveTasksOrder = saveTasksOrder;
  }
  function selectTask(taskId, event) {
    if (!taskId) {
      clearSelection();
      return;
    }
    const ctrlKey = event?.ctrlKey || event?.metaKey || false;
    const shiftKey = event?.shiftKey || false;
    if (shiftKey && lastSelectedTaskId) {
      selectTaskRange(lastSelectedTaskId, taskId);
    } else if (ctrlKey) {
      if (selectedTaskIds.has(taskId)) {
        selectedTaskIds.delete(taskId);
        if (lastSelectedTaskId === taskId) {
          lastSelectedTaskId = selectedTaskIds.size > 0 ? Array.from(selectedTaskIds)[0] : null;
        }
      } else {
        selectedTaskIds.add(taskId);
        lastSelectedTaskId = taskId;
      }
    } else {
      selectedTaskIds.clear();
      selectedTaskIds.add(taskId);
      lastSelectedTaskId = taskId;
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
      selectedTaskIds.add(visibleTasks[i].id);
    }
    lastSelectedTaskId = endTaskId;
  }
  function getVisibleTasksInOrder() {
    const visible = [];
    function addVisibleTasks(parentId) {
      tasks.forEach((task) => {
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
    selectedTaskIds.clear();
    lastSelectedTaskId = null;
    updateSelectionUI();
  }
  function updateSelectionUI() {
    document.querySelectorAll(".task-item.selected, .task-bar.selected").forEach((el) => {
      el.classList.remove("selected");
    });
    selectedTaskIds.forEach((taskId) => {
      const taskItem = document.querySelector(`.task-item[data-task-id="${taskId}"]`);
      const taskBar = document.querySelector(`.task-bar[data-task-id="${taskId}"]`);
      if (taskItem) taskItem.classList.add("selected");
      if (taskBar) taskBar.classList.add("selected");
    });
  }
  function collapseAllGroups() {
    let hasChanges = false;
    tasks.forEach((task) => {
      if (task.isGroup && !task.isCollapsed) {
        task.isCollapsed = true;
        hasChanges = true;
      }
    });
    if (hasChanges) {
      updateBaselineAfterGroupToggle(tasks);
      renderGantt();
    }
  }
  function expandAllGroups() {
    let hasChanges = false;
    tasks.forEach((task) => {
      if (task.isGroup && task.isCollapsed) {
        task.isCollapsed = false;
        hasChanges = true;
      }
    });
    if (hasChanges) {
      updateBaselineAfterGroupToggle(tasks);
      renderGantt();
    }
  }
  async function deleteSelectedTasks() {
    if (isEditLocked) {
      alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
      return;
    }
    if (selectedTaskIds.size === 0) return;
    const selectedIds = Array.from(selectedTaskIds);
    const tasksToDelete = tasks.filter((t) => selectedIds.includes(t.id));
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
    let count = 0;
    tasks.forEach((task) => {
      if (task.parentId === parentId) {
        count++;
        if (task.isGroup) {
          count += countAllDescendants(task.id);
        }
      }
    });
    return count;
  }
  function isDescendantOf(childId, parentId) {
    const child = tasks.find((t) => t.id === childId);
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
  var lastTapTime = 0;
  var lastTapTarget = null;
  var DOUBLE_TAP_DELAY = 300;
  function addDoubleTapHandler(element, callback) {
    element.addEventListener("touchend", function(e) {
      const touchEvent = e;
      const currentTime = (/* @__PURE__ */ new Date()).getTime();
      const tapInterval = currentTime - lastTapTime;
      if (tapInterval < DOUBLE_TAP_DELAY && tapInterval > 0 && lastTapTarget === element) {
        touchEvent.preventDefault();
        callback(touchEvent);
        lastTapTime = 0;
        lastTapTarget = null;
      } else {
        lastTapTime = currentTime;
        lastTapTarget = element;
      }
    });
  }
  function enableTaskSelection() {
    taskListPanel.querySelectorAll(".task-item:not(.task-group)").forEach((item) => {
      item.addEventListener("click", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("task-item-action-btn") && !mouseEvent.target.closest(".task-item-action-btn")) {
          const taskId = this.dataset.taskId || "";
          selectTask(taskId, mouseEvent);
          if (!mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
            const selectedTask = tasks.find((t) => t.id === taskId);
            if (selectedTask && selectedTask.start) {
              const taskStartDate = new Date(selectedTask.start);
              scrollToDate(taskStartDate);
            }
          }
        }
      });
      item.addEventListener("dblclick", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("task-item-action-btn") && !mouseEvent.target.closest(".task-item-action-btn")) {
          const taskId = this.dataset.taskId || "";
          selectedTaskIds.clear();
          selectedTaskIds.add(taskId);
          lastSelectedTaskId = taskId;
          updateSelectionUI();
          openEditTaskModal(taskId);
          mouseEvent.stopPropagation();
        }
      });
      addDoubleTapHandler(item, function(e) {
        const target = e.target;
        if (!target.classList.contains("task-item-action-btn") && !target.closest(".task-item-action-btn")) {
          const taskId = item.dataset.taskId || "";
          openEditTaskModal(taskId);
          e.stopPropagation();
        }
      });
    });
    timelineGrid.querySelectorAll(".task-bar").forEach((bar) => {
      bar.addEventListener("click", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("task-bar-resizer")) {
          const taskId = this.dataset.taskId || "";
          selectTask(taskId, mouseEvent);
          mouseEvent.stopPropagation();
        }
      });
      bar.addEventListener("dblclick", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("task-bar-resizer")) {
          const taskId = this.dataset.taskId || "";
          selectedTaskIds.clear();
          selectedTaskIds.add(taskId);
          lastSelectedTaskId = taskId;
          updateSelectionUI();
          openEditTaskModal(taskId);
          mouseEvent.stopPropagation();
        }
      });
      addDoubleTapHandler(bar, function(e) {
        const target = e.target;
        if (!target.classList.contains("task-bar-resizer")) {
          const taskId = bar.dataset.taskId || "";
          openEditTaskModal(taskId);
          e.stopPropagation();
        }
      });
    });
    taskListPanel.querySelectorAll(".task-item.task-group").forEach((groupItem) => {
      groupItem.addEventListener("dblclick", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("group-toggle") && !mouseEvent.target.closest(".group-toggle") && !mouseEvent.target.classList.contains("task-item-action-btn") && !mouseEvent.target.closest(".task-item-action-btn")) {
          const taskId = this.dataset.taskId || "";
          selectedTaskIds.clear();
          selectedTaskIds.add(taskId);
          lastSelectedTaskId = taskId;
          updateSelectionUI();
          openEditTaskModal(taskId);
          mouseEvent.stopPropagation();
        }
      });
      addDoubleTapHandler(groupItem, function(e) {
        const target = e.target;
        if (!target.classList.contains("group-toggle") && !target.closest(".group-toggle") && !target.classList.contains("task-item-action-btn") && !target.closest(".task-item-action-btn")) {
          const taskId = groupItem.dataset.taskId || "";
          openEditTaskModal(taskId);
          e.stopPropagation();
        }
      });
    });
    timelineGrid.addEventListener("click", function(e) {
      if (!isBaselineMode) return;
      e.stopPropagation();
      const headerHeight = 180;
      const clickY = e.clientY - headerHeight;
      const rowIndex = Math.floor(clickY / ROW_HEIGHT);
      const visibleTasks = reorderTasksForHierarchy(tasks).filter((task) => {
        const tasksMap = new Map(tasks.map((t) => [t.id, t]));
        return isTaskEffectivelyVisible(task.id, tasksMap);
      });
      const scrollTop = timelineScrollable.scrollTop;
      const scrolledRows = Math.floor(scrollTop / ROW_HEIGHT);
      const actualRowIndex = scrolledRows + rowIndex;
      const baselinePos = Math.min(Math.max(0, actualRowIndex), visibleTasks.length);
      if (baselinePos < visibleTasks.length) {
        baselineTaskId = visibleTasks[baselinePos].id;
      } else {
        baselineTaskId = null;
      }
      setBaselinePosition(baselinePos);
      toggleBaselineMode();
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
    const groupTask = tasks.find((t) => t.id === taskId);
    if (groupTask && groupTask.isGroup) {
      groupTask.isCollapsed = !groupTask.isCollapsed;
      updateBaselineAfterGroupToggle(tasks);
      await saveTasksOrder();
      renderGantt();
    }
  }
  async function groupItemClickHandler(e) {
    const mouseEvent = e;
    const taskId = this.dataset.taskId || "";
    selectTask(taskId, mouseEvent);
    if (!mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
      const selectedTask = tasks.find((t) => t.id === taskId);
      if (selectedTask && selectedTask.start) {
        const taskStartDate = new Date(selectedTask.start);
        scrollToDate(taskStartDate);
      }
    }
    const target = mouseEvent.target;
    if (target.classList.contains("group-toggle") || target.closest(".group-toggle") || target.classList.contains("task-item-action-btn") || target.closest(".task-item-action-btn")) {
      return;
    }
    const groupTask = tasks.find((t) => t.id === taskId);
    if (groupTask && groupTask.isGroup) {
      groupTask.isCollapsed = !groupTask.isCollapsed;
      updateBaselineAfterGroupToggle(tasks);
      await saveTasksOrder();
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
    const parentTask = tasks.find((t) => t.id === parentId);
    if (!parentTask) return;
    const newTaskName = prompt("\uC0C8 \uD558\uC704 \uC791\uC5C5\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:", "\uC0C8 \uD558\uC704 \uC791\uC5C5");
    if (newTaskName) {
      let startDate, endDate;
      const defaultValues = getDefaultValues();
      if (parentTask.isGroup) {
        const today = getTodayDate();
        if (isDateInRange(today, currentTimelineStartDate, currentTimelineEndDate)) {
          startDate = today;
        } else {
          startDate = getClosestDateInRange(today, currentTimelineStartDate, currentTimelineEndDate);
        }
        endDate = addDaysToDate(startDate, defaultValues.taskDuration - 1);
      } else {
        startDate = new Date(parentTask.start || "");
        endDate = new Date(parentTask.end || "");
      }
      const newTask = {
        id: generateUniqueId(),
        name: newTaskName,
        isGroup: false,
        parentId,
        start: formatDate(startDate),
        end: formatDate(endDate),
        color: defaultValues.taskColor,
        description: ""
      };
      const parentIndex = tasks.findIndex((t) => t.id === parentId);
      let insertAtIndex = parentIndex + 1;
      tasks.splice(insertAtIndex, 0, newTask);
      await saveTasksOrder();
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
        id: generateUniqueId(),
        name: newGroupName,
        isGroup: true,
        parentId,
        color: getDefaultValues().groupColor || "#e0e0e0",
        isCollapsed: false,
        description: ""
      };
      const parentIndex = tasks.findIndex((t) => t.id === parentId);
      let insertAtIndex = parentIndex + 1;
      tasks.splice(insertAtIndex, 0, newGroup);
      await saveTasksOrder();
      renderGantt();
    }
  }
  async function addTask(parentId = null, type = "task", name = null) {
    if (isEditLocked) {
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
      id: generateUniqueId(),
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
      const parentIndex = tasks.findIndex((t) => t.id === parentId);
      if (parentIndex !== -1) {
        let insertAtIndex = parentIndex + 1;
        tasks.splice(insertAtIndex, 0, newTask);
      } else {
        tasks.unshift(newTask);
      }
    } else {
      if (baselineTaskId !== null || baselinePosition !== null && baselinePosition >= 0) {
        if (baselineTaskId) {
          const baselineTaskIndex = tasks.findIndex((t) => t.id === baselineTaskId);
          if (baselineTaskIndex !== -1) {
            tasks.splice(baselineTaskIndex, 0, newTask);
          } else {
            tasks.push(newTask);
          }
        } else {
          tasks.push(newTask);
        }
      } else {
        tasks.unshift(newTask);
      }
    }
    await saveTasksOrder();
    renderGantt();
    if (typeof broadcastTaskChange === "function") {
      broadcastTaskChange("created", newTask);
    }
  }
  function toggleGroupColorMode() {
    useGroupColorForChildTasks = !useGroupColorForChildTasks;
    renderVisibleTasks();
  }
  var createColorManager = () => {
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
  var colorManager = createColorManager();
  var createImageUploader = () => {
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
  var imageUploader = createImageUploader();
  function insertTextAtCursor(textarea, text) {
    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const beforeText = textarea.value.substring(0, startPos);
    const afterText = textarea.value.substring(endPos);
    textarea.value = beforeText + text + afterText;
    textarea.setSelectionRange(startPos + text.length, startPos + text.length);
    textarea.focus();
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
  async function handleImageUpload(file, textarea, container) {
    if (!file.type.startsWith("image/")) {
      showUploadProgress(container, "\uC774\uBBF8\uC9C0 \uD30C\uC77C\uB9CC \uC5C5\uB85C\uB4DC \uAC00\uB2A5\uD569\uB2C8\uB2E4.", "error");
      return;
    }
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      showUploadProgress(container, "\uD30C\uC77C \uD06C\uAE30\uB294 10MB \uC774\uD558\uC5EC\uC57C \uD569\uB2C8\uB2E4.", "error");
      return;
    }
    const progress = showUploadProgress(container, "\uC774\uBBF8\uC9C0 \uC5C5\uB85C\uB4DC \uC911...", "loading");
    try {
      const response = await imageUploader.uploadImage(file);
      if (response.success) {
        const imageUrl = imageUploader.getImageUrl(response.file_id);
        const markdown = imageUploader.createMarkdownImage(response.filename, imageUrl);
        insertTextAtCursor(textarea, markdown);
        progress.remove();
        showUploadProgress(container, "\uC774\uBBF8\uC9C0 \uC5C5\uB85C\uB4DC \uC644\uB8CC!", "success");
        const preview = container.querySelector('.markdown-preview:not([style*="display: none"])');
        if (preview) {
          preview.innerHTML = window.marked.parse(textarea.value || "");
        }
      } else {
        throw new Error("\uC5C5\uB85C\uB4DC \uC2E4\uD328");
      }
    } catch (error) {
      progress.remove();
      showUploadProgress(container, "\uC774\uBBF8\uC9C0 \uC5C5\uB85C\uB4DC \uC2E4\uD328: " + error.message, "error");
    }
  }
  function initImageUpload(textarea, uploadBtn, fileInput, container) {
    uploadBtn.addEventListener("click", () => {
      fileInput.click();
    });
    fileInput.addEventListener("change", async (e) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        await handleImageUpload(files[0], textarea, container);
        fileInput.value = "";
      }
    });
    textarea.addEventListener("paste", async (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          const blob = item.getAsFile();
          if (blob) {
            const file = new File([blob], `clipboard-image-${Date.now()}.png`, {
              type: blob.type,
              lastModified: Date.now()
            });
            await handleImageUpload(file, textarea, container);
          }
          break;
        }
      }
    });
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
          if (files[i].type.startsWith("image/")) {
            await handleImageUpload(files[i], textarea, container);
          }
        }
      }
    });
  }
  if (typeof window.marked !== "undefined") {
    window.marked.setOptions({
      breaks: true,
      // 단일 \n으로 줄바꿈 활성화
      gfm: true,
      // GitHub Flavored Markdown 활성화
      sanitize: false,
      // HTML 태그 허용 (YouTube 임베드를 위해)
      highlight: function(code, lang) {
        const hljs = window.hljs;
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
  function openEditTaskModal(taskId, readOnly = false) {
    if (isEditLocked && !readOnly) {
      readOnly = true;
    }
    const task = tasks.find((t) => t.id === taskId);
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
    const taskEndGroupElement = document.getElementById("editTaskEndGroup");
    const pinToTodayCheckbox = document.getElementById("editPinToToday");
    const pinToTopCheckbox = document.getElementById("editPinToTop");
    const saveBtn = document.getElementById("modalSaveBtn");
    const cancelBtn = document.getElementById("modalCancelBtn");
    if (readOnly) {
      modalTitle.textContent = task.isGroup ? "\uADF8\uB8F9 \uBCF4\uAE30" : "\uC791\uC5C5 \uBCF4\uAE30";
      taskNameInput.disabled = true;
      taskStartDateInput.disabled = true;
      taskEndDateInput.disabled = true;
      taskDescriptionTextarea.disabled = true;
      taskColorInput.disabled = true;
      pinToTodayCheckbox.disabled = true;
      pinToTopCheckbox.disabled = true;
      if (saveBtn) saveBtn.style.display = "none";
      if (cancelBtn) cancelBtn.textContent = "\uB2EB\uAE30";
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
      if (saveBtn) saveBtn.style.display = "";
      if (cancelBtn) cancelBtn.textContent = "\uCDE8\uC18C";
      modal.removeAttribute("data-readonly");
    }
    taskIdInput.value = task.id;
    taskNameInput.value = task.name;
    if (task.isGroup) {
      taskDatesGroupElement.style.display = "none";
      taskEndGroupElement.style.display = "none";
    } else {
      taskDatesGroupElement.style.display = "block";
      taskEndGroupElement.style.display = "block";
      taskStartDateInput.value = task.start || "";
      taskEndDateInput.value = task.end || "";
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
    taskColorInput.oninput = function() {
      colorPreviewElement.style.backgroundColor = this.value;
    };
    modal.style.display = "flex";
    colorManager.renderColorPalette();
    const markdownToggleBtn = document.getElementById("markdownToggleBtn");
    const fullscreenToggleBtn = document.getElementById("fullscreenToggleBtn");
    const imageUploadBtn = document.getElementById("imageUploadBtn");
    const taskDescriptionPreview = document.getElementById("editTaskDescriptionPreview");
    if (readOnly) {
      if (imageUploadBtn) imageUploadBtn.style.display = "none";
      if (fullscreenToggleBtn) fullscreenToggleBtn.style.display = "none";
      if (markdownToggleBtn) markdownToggleBtn.style.display = "";
    } else {
      if (imageUploadBtn) imageUploadBtn.style.display = "";
      if (fullscreenToggleBtn) fullscreenToggleBtn.style.display = "";
      if (markdownToggleBtn) markdownToggleBtn.style.display = "";
    }
    if (markdownToggleBtn && taskDescriptionPreview && taskDescriptionTextarea) {
      initMarkdownToggle(taskDescriptionTextarea, taskDescriptionPreview, markdownToggleBtn);
      markdownToggleBtn.title = "\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)";
      const savedEditMode = localStorage.getItem("noteEditMode");
      if (savedEditMode === "preview" && currentMarkdownToggle) {
        currentMarkdownToggle();
      }
    }
    if (fullscreenToggleBtn && taskDescriptionTextarea && !readOnly) {
      initFullscreenToggle(taskDescriptionTextarea, fullscreenToggleBtn);
    }
    if (!isImageUploadInitialized && !readOnly) {
      const imageFileInput = document.getElementById("imageFileInput");
      const textareaWrapper = document.querySelector(".textarea-wrapper");
      if (imageUploadBtn && imageFileInput && textareaWrapper && taskDescriptionTextarea) {
        initImageUpload(taskDescriptionTextarea, imageUploadBtn, imageFileInput, textareaWrapper);
        isImageUploadInitialized = true;
      }
    }
  }
  async function closeEditTaskModal() {
    const modal = document.getElementById("taskEditModal");
    const isReadOnly = modal?.getAttribute("data-readonly") === "true";
    if (!isReadOnly) {
      await saveTaskChanges();
    }
    if (modal) modal.style.display = "none";
    isMarkdownMode = false;
    currentMarkdownToggle = null;
    const textarea = document.getElementById("editTaskDescription");
    const preview = document.getElementById("editTaskDescriptionPreview");
    if (textarea && preview) {
      textarea.style.display = "block";
      preview.style.display = "none";
    }
  }
  async function saveTaskChanges() {
    const taskId = document.getElementById("editTaskId").value;
    const taskName = document.getElementById("editTaskName").value;
    const taskStartDate = document.getElementById("editTaskStart").value;
    const taskEndDate = document.getElementById("editTaskEnd").value;
    const taskDescription = document.getElementById("editTaskDescription").value;
    const taskColor = document.getElementById("editTaskColor").value;
    const pinToTodayCheckbox = document.getElementById("editPinToToday");
    const pinToToday = pinToTodayCheckbox ? pinToTodayCheckbox.checked : false;
    const pinToTopCheckbox = document.getElementById("editPinToTop");
    const pinToTop = pinToTopCheckbox ? pinToTopCheckbox.checked : false;
    if (isFullscreenMode) {
      const fullscreenDescription = document.getElementById("fullscreenDescription");
      if (fullscreenDescription) {
        document.getElementById("editTaskDescription").value = fullscreenDescription.value;
      }
    }
    const taskIndex = tasks.findIndex((t) => t.id === taskId);
    if (taskIndex === -1) {
      showNotification("\uC218\uC815\uD560 \uC791\uC5C5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.", "error");
      return;
    }
    const taskToUpdate = tasks[taskIndex];
    if (!taskName.trim()) {
      showNotification("\uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.", "error");
      return;
    }
    if (!taskToUpdate.isGroup) {
      if (!taskStartDate) {
        showNotification("\uC2DC\uC791\uC77C\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.", "error");
        return;
      }
      if (!taskEndDate) {
        showNotification("\uC885\uB8CC\uC77C\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.", "error");
        return;
      }
      const startDate = new Date(taskStartDate);
      const endDate = new Date(taskEndDate);
      if (startDate > endDate) {
        showNotification("\uC885\uB8CC\uC77C\uC740 \uC2DC\uC791\uC77C\uBCF4\uB2E4 \uC774\uD6C4\uC5EC\uC57C \uD569\uB2C8\uB2E4.", "error");
        return;
      }
    }
    taskToUpdate.name = taskName;
    taskToUpdate.description = taskDescription;
    taskToUpdate.color = taskColor;
    taskToUpdate.pinToToday = pinToToday;
    taskToUpdate.pinToTop = pinToTop;
    if (!taskToUpdate.isGroup) {
      taskToUpdate.start = taskStartDate;
      taskToUpdate.end = taskEndDate;
    }
    await saveTasksOrder();
    renderGantt();
    colorManager.addColor(taskColor);
    showNotification("\uC800\uC7A5\uB418\uC5C8\uC2B5\uB2C8\uB2E4!", "success");
  }
  var isMarkdownMode = false;
  var isFullscreenMode = false;
  var isImageUploadInitialized = false;
  var isFullscreenImageUploadInitialized = false;
  var currentMarkdownToggle = null;
  function showNotification(message, type = "success") {
    const taskEditModal = document.getElementById("taskEditModal");
    const fullscreenModal = document.getElementById("fullscreenModal");
    const activeModal = fullscreenModal && fullscreenModal.style.display === "flex" ? fullscreenModal : taskEditModal;
    const container = activeModal?.querySelector(".modal-content, .fullscreen-modal-content");
    if (!container) return;
    const existingNotification = container.querySelector(".save-notification");
    if (existingNotification) {
      existingNotification.remove();
    }
    const notification = document.createElement("div");
    notification.className = `save-notification ${type}`;
    notification.innerHTML = `<span>${message}</span>`;
    notification.style.cssText = `
        position: absolute;
        bottom: 20px;
        right: 20px;
        background: white;
        border: 1px solid ${type === "success" ? "#28a745" : "#dc3545"};
        color: ${type === "success" ? "#28a745" : "#dc3545"};
        border-radius: 4px;
        padding: 10px 15px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        z-index: 200;
    `;
    container.appendChild(notification);
    setTimeout(() => notification.remove(), 3e3);
  }
  function initMarkdownToggle(textarea, preview, toggleBtn) {
    if (window.marked) {
      window.marked.setOptions({
        breaks: true,
        // 단일 \n으로 줄바꿈 활성화
        gfm: true,
        // GitHub Flavored Markdown 활성화
        sanitize: false,
        // HTML 태그 허용 (YouTube 임베드를 위해)
        highlight: function(code, lang) {
          const hljs = window.hljs;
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
    isMarkdownMode = false;
    textarea.style.display = "block";
    preview.style.display = "none";
    const toggleMarkdown = () => {
      isMarkdownMode = !isMarkdownMode;
      if (isMarkdownMode) {
        let contentWithYouTube = convertYouTubeLinks(textarea.value || "");
        contentWithYouTube = contentWithYouTube.replace(/\n\n(\n+)/g, function(match) {
          const extraNewlines = match.length - 2;
          let result = "\n\n";
          for (let i = 0; i < extraNewlines; i++) {
            result += "&nbsp;\n\n";
          }
          return result;
        });
        let markdownHtml = window.marked.parse(contentWithYouTube);
        preview.innerHTML = markdownHtml;
        const hljs = window.hljs;
        if (hljs) {
          preview.querySelectorAll("pre code").forEach((block) => {
            hljs.highlightElement(block);
          });
        }
        textarea.style.display = "none";
        preview.style.display = "block";
        toggleBtn.title = "\uD3B8\uC9D1 \uBAA8\uB4DC (Ctrl+E)";
        const computedStyle = window.getComputedStyle(textarea);
        preview.style.height = computedStyle.height;
        preview.style.minHeight = computedStyle.minHeight;
        preview.style.maxHeight = computedStyle.maxHeight;
        localStorage.setItem("noteEditMode", "preview");
      } else {
        textarea.style.display = "block";
        preview.style.display = "none";
        toggleBtn.title = "\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)";
        localStorage.setItem("noteEditMode", "edit");
      }
    };
    toggleBtn.onclick = toggleMarkdown;
    currentMarkdownToggle = toggleMarkdown;
    const handleKeydown = (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === "e") {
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
      fullscreenTextarea.value = textarea.value;
      fullscreenModal.style.display = "flex";
      isFullscreenMode = true;
      initMarkdownToggle(fullscreenTextarea, fullscreenPreview, fullscreenMarkdownBtn);
      fullscreenMarkdownBtn.title = "\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)";
      if (!isFullscreenImageUploadInitialized) {
        const fullscreenImageUploadBtn = document.getElementById("fullscreenImageUploadBtn");
        const fullscreenImageFileInput = document.getElementById("fullscreenImageFileInput");
        const fullscreenModalBody = document.querySelector(".fullscreen-modal-body");
        if (fullscreenImageUploadBtn && fullscreenImageFileInput && fullscreenModalBody) {
          initImageUpload(fullscreenTextarea, fullscreenImageUploadBtn, fullscreenImageFileInput, fullscreenModalBody);
          isFullscreenImageUploadInitialized = true;
        }
      }
      fullscreenCloseBtn.onclick = function() {
        textarea.value = fullscreenTextarea.value;
        fullscreenModal.style.display = "none";
        isFullscreenMode = false;
        const originalPreview = document.getElementById("editTaskDescriptionPreview");
        if (isMarkdownMode && originalPreview) {
          let contentWithYouTube = convertYouTubeLinks(textarea.value || "");
          contentWithYouTube = contentWithYouTube.replace(/\n\n(\n+)/g, function(match) {
            const extraNewlines = match.length - 2;
            let result = "\n\n";
            for (let i = 0; i < extraNewlines; i++) {
              result += "&nbsp;\n\n";
            }
            return result;
          });
          let markdownHtml = window.marked.parse(contentWithYouTube);
          originalPreview.innerHTML = markdownHtml;
          const hljs = window.hljs;
          if (hljs) {
            originalPreview.querySelectorAll("pre code").forEach((block) => {
              hljs.highlightElement(block);
            });
          }
          const computedStyle = window.getComputedStyle(textarea);
          originalPreview.style.height = computedStyle.height;
          originalPreview.style.minHeight = computedStyle.minHeight;
          originalPreview.style.maxHeight = computedStyle.maxHeight;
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
    const modalSaveBtn = document.getElementById("modalSaveBtn");
    const modalCancelBtn = document.getElementById("modalCancelBtn");
    const modalCloseBtn = document.getElementById("modalCloseBtn");
    if (modalSaveBtn) modalSaveBtn.onclick = saveTaskChanges;
    if (modalCancelBtn) modalCancelBtn.onclick = closeEditTaskModal;
    if (modalCloseBtn) modalCloseBtn.onclick = closeEditTaskModal;
  }
  var defaultValueModal = document.getElementById("defaultValueModal");
  var defaultValueModalCloseBtn = document.getElementById("defaultValueModalCloseBtn");
  var defaultValueModalSaveBtn = document.getElementById("defaultValueModalSaveBtn");
  var defaultValueModalCancelBtn = document.getElementById("defaultValueModalCancelBtn");
  var defaultTaskDurationInput = document.getElementById("defaultTaskDuration");
  var defaultTaskColorInput = document.getElementById("defaultTaskColor");
  var defaultTaskColorPreview = document.getElementById("defaultTaskColorPreview");
  var defaultGroupColorInput = document.getElementById("defaultGroupColor");
  var defaultGroupColorPreview = document.getElementById("defaultGroupColorPreview");
  var useTodayDateRadio = document.getElementById("useTodayDate");
  var useCustomDateRadio = document.getElementById("useCustomDate");
  var customStartDateGroup = document.getElementById("customStartDateGroup");
  var defaultStartDateInput = document.getElementById("defaultStartDate");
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
    customStartDateGroup.style.display = defaultValues.useCurrentDateAsDefault ? "none" : "block";
    defaultValueModal.style.display = "flex";
  }
  function closeDefaultValueModal() {
    const newDefaultValues = {
      taskDuration: parseInt(defaultTaskDurationInput.value, 10) || 1,
      taskColor: defaultTaskColorInput.value || "#4CAF50",
      groupColor: defaultGroupColorInput.value || "#2196F3",
      useCurrentDateAsDefault: useTodayDateRadio.checked,
      defaultStartDate: useTodayDateRadio.checked ? void 0 : defaultStartDateInput.value
    };
    setDefaultValues(newDefaultValues);
    defaultValueModal.style.display = "none";
    alert("\uCD08\uAE30\uAC12\uC774 \uC800\uC7A5\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
  }
  function saveDefaultValues() {
    const newDefaultValues = {
      taskDuration: parseInt(defaultTaskDurationInput.value, 10) || 1,
      taskColor: defaultTaskColorInput.value || "#4CAF50",
      groupColor: defaultGroupColorInput.value || "#2196F3",
      useCurrentDateAsDefault: useTodayDateRadio.checked,
      defaultStartDate: useTodayDateRadio.checked ? void 0 : defaultStartDateInput.value
    };
    setDefaultValues(newDefaultValues);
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
  document.addEventListener("DOMContentLoaded", () => {
    initModalEventListeners();
    initDefaultValueModalEventListeners();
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
      if (keyEvent.ctrlKey && keyEvent.key.toLowerCase() === "e") {
        keyEvent.preventDefault();
        keyEvent.stopPropagation();
        if (currentMarkdownToggle) {
          currentMarkdownToggle();
        }
      }
      if (keyEvent.ctrlKey && keyEvent.key.toLowerCase() === "s") {
        keyEvent.preventDefault();
        keyEvent.stopPropagation();
        if (isTaskEditModalOpen || isFullscreenModalOpen) {
          await saveTaskChanges();
        }
      }
    }, true);
  });
  var taskListPanel = document.getElementById("taskListPanel");
  var timelineHeaderTop = document.getElementById("timelineHeaderTop");
  var timelineHeaderBottom = document.getElementById("timelineHeaderBottom");
  var timelineGrid = document.getElementById("timelineGrid");
  var taskListScrollable = document.getElementById("taskListScrollable");
  var timelineScrollable = document.getElementById("timelineScrollable");
  var timelineContentWrapper = document.querySelector(".timeline-content-wrapper");
  var timelineGridBackground = null;
  var timelineGridLines = null;
  var visibleTasksStartIndex = 0;
  var visibleTasksEndIndex = 0;
  var BUFFER_SIZE = 20;
  var allTasksReordered = [];
  var visibleTasksCache = [];
  function renderGantt() {
    if (isRenderingGantt) {
      console.warn("renderGantt called while already rendering. Aborting to prevent loop. Call count:", renderGanttCallCount);
      return;
    }
    isRenderingGantt = true;
    renderGanttCallCount++;
    try {
      const today = formatDate(/* @__PURE__ */ new Date());
      tasks.forEach((task) => {
        if (task.pinToToday) {
          const defaultValues = getDefaultValues();
          const duration = defaultValues.taskDuration || 1;
          const endDate = addDaysToDate(/* @__PURE__ */ new Date(), duration - 1);
          task.start = today;
          task.end = formatDate(endDate);
        }
      });
      updateAllGroupDates(tasks);
      allTasksReordered = reorderTasksForHierarchy(tasks);
      const tasksMap = new Map(allTasksReordered.map((task) => [task.id, task]));
      datesInRange = [];
      const start = new Date(currentTimelineStartDate);
      const end = new Date(currentTimelineEndDate);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      let currentDateIterator = new Date(start);
      while (currentDateIterator <= end) {
        datesInRange.push(new Date(currentDateIterator));
        currentDateIterator.setDate(currentDateIterator.getDate() + 1);
      }
      const months = {};
      datesInRange.forEach((date) => {
        const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        if (!months[monthYear]) months[monthYear] = 0;
        months[monthYear]++;
      });
      let monthHtml = "";
      for (const month in months) {
        const monthWidth = months[month] * DAY_WIDTH;
        monthHtml += `<div class="timeline-month" style="min-width: ${monthWidth}px; width: ${monthWidth}px; border-right: 1px solid #ccc;">${month}</div>`;
      }
      timelineHeaderTop.innerHTML = monthHtml;
      let daysHtml = "";
      datesInRange.forEach((date) => {
        const dayOfWeek = date.getDay();
        const weekendClass = dayOfWeek === 0 || dayOfWeek === 6 ? " weekend" : "";
        daysHtml += `<div class="timeline-day${weekendClass}" style="min-width: ${DAY_WIDTH}px; width: ${DAY_WIDTH}px;">${date.getDate()}</div>`;
      });
      timelineHeaderBottom.innerHTML = daysHtml;
      const timelineWidth = datesInRange.length * DAY_WIDTH;
      timelineHeaderBottom.style.width = timelineWidth + "px";
      timelineHeaderTop.style.width = timelineWidth + "px";
      timelineContentWrapper.style.width = timelineWidth + "px";
      visibleTasksCache = allTasksReordered.filter((task) => isTaskEffectivelyVisible(task.id, tasksMap));
      const totalContentHeight = visibleTasksCache.length * ROW_HEIGHT;
      timelineContentWrapper.style.height = `${totalContentHeight}px`;
      timelineGrid.innerHTML = "";
      timelineGridBackground = document.createElement("div");
      timelineGridBackground.className = "timeline-grid-background";
      timelineGridBackground.style.position = "absolute";
      timelineGridBackground.style.top = "0";
      timelineGridBackground.style.left = "0";
      timelineGridBackground.style.width = "100%";
      timelineGridBackground.style.height = "100%";
      timelineGridBackground.style.zIndex = "-1";
      timelineGridLines = document.createElement("div");
      timelineGridLines.className = "timeline-grid-lines";
      timelineGridLines.style.position = "absolute";
      timelineGridLines.style.top = "0";
      timelineGridLines.style.left = "0";
      timelineGridLines.style.width = "100%";
      timelineGridLines.style.height = "100%";
      timelineGridLines.style.zIndex = "0";
      timelineGrid.appendChild(timelineGridBackground);
      timelineGrid.appendChild(timelineGridLines);
      renderGridLines(totalContentHeight);
      renderVisibleTasks();
      setupScrollListeners();
      const resizer = document.createElement("div");
      resizer.className = "task-list-resizer";
      taskListPanel.appendChild(resizer);
      enableTaskListResizing();
    } finally {
      isRenderingGantt = false;
    }
  }
  function renderGridLines(totalHeight) {
    if (!timelineGridBackground || !timelineGridLines) return;
    timelineGridBackground.innerHTML = "";
    timelineGridLines.innerHTML = "";
    datesInRange.forEach((date, index) => {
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
    datesInRange.forEach((date, index) => {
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
    const tasksMap = new Map(allTasksReordered.map((task) => [task.id, task]));
    const taskListScroll = taskListScrollable.scrollTop;
    const timelineScroll = timelineScrollable.scrollTop;
    const taskListHeight = taskListScrollable.clientHeight;
    const timelineHeight = timelineScrollable.clientHeight;
    const scrollTop = Math.max(taskListScroll, timelineScroll);
    const scrollHeight = Math.max(taskListHeight, timelineHeight);
    const startIndex = Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_SIZE;
    const endIndex = Math.ceil((scrollTop + scrollHeight) / ROW_HEIGHT) + BUFFER_SIZE;
    visibleTasksStartIndex = Math.max(0, startIndex);
    visibleTasksEndIndex = Math.min(visibleTasksCache.length - 1, endIndex);
    renderTaskListItems(visibleTasksCache, visibleTasksStartIndex, visibleTasksEndIndex, tasksMap);
    renderTaskBars(visibleTasksCache, visibleTasksStartIndex, visibleTasksEndIndex, tasksMap);
    addEventListenersToGroupItems();
    addEventListenersToTaskActions();
    addEventListenersToGroupToggleButtons();
    enableTimeLineDragAndDrop();
    enableTaskListDragAndDrop();
    enableTaskBarResizing();
    enableTaskSelection();
    updateSelectionUI();
  }
  function renderTaskListItems(visibleTasks, startIndex, endIndex, tasksMap) {
    taskListScrollable.innerHTML = "";
    for (let i = startIndex; i <= endIndex && i < visibleTasks.length; i++) {
      const task = visibleTasks[i];
      const depth = getTaskDepth(task.id, tasksMap);
      const taskItemClass = task.isGroup ? "task-item task-group" : "task-item";
      const itemBackgroundColor = task.isGroup ? task.color : "#fff";
      let groupToggleIndicator = "";
      if (task.isGroup) {
        groupToggleIndicator = `<span class="group-toggle">${task.isCollapsed ? "[+]" : "[-]"}</span>`;
      }
      const indentStyle = `padding-left: ${10 + depth * INDENT_WIDTH}px;`;
      const taskItemStyle = `background-color: ${itemBackgroundColor}; height: ${ROW_HEIGHT}px; line-height: ${ROW_HEIGHT}px; ${indentStyle}`;
      const selectedClass = task.id === selectedTaskId ? " selected" : "";
      let taskActionsHtml = '<div class="task-item-actions">';
      if (task.isGroup) {
        taskActionsHtml += `<button class="task-item-action-btn add-sub-group-btn" data-parent-id="${task.id}" title="Add Sub-Group">+G</button>`;
      }
      taskActionsHtml += `<button class="task-item-action-btn add-sub-task-btn" data-parent-id="${task.id}" title="Add Sub-Task">+T</button>`;
      taskActionsHtml += "</div>";
      const topPosition = i * ROW_HEIGHT;
      const taskItemElement = document.createElement("div");
      taskItemElement.className = `${taskItemClass}${selectedClass}`;
      taskItemElement.dataset.taskId = task.id;
      taskItemElement.dataset.taskIndex = i.toString();
      taskItemElement.style.cssText = `${taskItemStyle}; position: absolute; top: ${topPosition}px; width: 100%;`;
      taskItemElement.innerHTML = `${groupToggleIndicator}${task.name}${taskActionsHtml}`;
      taskListScrollable.appendChild(taskItemElement);
    }
  }
  function renderTaskBars(visibleTasks, startIndex, endIndex, tasksMap) {
    const taskBarContainers = timelineGrid.querySelectorAll(".task-bar-container");
    taskBarContainers.forEach((container) => container.remove());
    for (let i = startIndex; i <= endIndex && i < visibleTasks.length; i++) {
      const task = visibleTasks[i];
      const topPosition = i * ROW_HEIGHT;
      const taskBarContainer = document.createElement("div");
      taskBarContainer.className = "task-bar-container";
      taskBarContainer.style.top = `${topPosition}px`;
      taskBarContainer.style.height = ROW_HEIGHT + "px";
      taskBarContainer.dataset.taskId = task.id;
      taskBarContainer.dataset.taskIndex = i.toString();
      if (task.isGroup) {
        const groupDates = calculateGroupDates(task.id, tasks);
        task.start = groupDates.start;
        task.end = groupDates.end;
      }
      if (task.start && task.end) {
        const taskStart = new Date(task.start);
        const taskEnd = new Date(task.end);
        const visibleTaskStart = taskStart < currentTimelineStartDate ? currentTimelineStartDate : taskStart;
        const visibleTaskEnd = taskEnd > currentTimelineEndDate ? currentTimelineEndDate : taskEnd;
        if (visibleTaskStart <= visibleTaskEnd) {
          const offsetDays = dateDiffInDays(currentTimelineStartDate, visibleTaskStart);
          const durationDays = dateDiffInDays(visibleTaskStart, visibleTaskEnd) + 1;
          const bar = document.createElement("div");
          const selectedBarClass = task.id === selectedTaskId ? " selected" : "";
          bar.className = "task-bar" + selectedBarClass;
          bar.dataset.taskId = task.id;
          bar.dataset.taskIndex = i.toString();
          bar.style.left = offsetDays * DAY_WIDTH + "px";
          bar.style.width = durationDays * DAY_WIDTH - 2 + "px";
          if (task.isGroup) {
            bar.classList.add("task-bar-group");
            const groupColor = task.color || "#2196F3";
            const r = parseInt(groupColor.slice(1, 3), 16);
            const g = parseInt(groupColor.slice(3, 5), 16);
            const b = parseInt(groupColor.slice(5, 7), 16);
            bar.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.3)`;
            bar.style.borderColor = groupColor;
            const toggleButtonLeft = offsetDays * DAY_WIDTH - 25;
            const toggleButton = document.createElement("div");
            toggleButton.className = "group-toggle-button";
            toggleButton.textContent = task.isCollapsed ? "+" : "-";
            toggleButton.style.position = "absolute";
            toggleButton.style.left = toggleButtonLeft + "px";
            toggleButton.style.top = "50%";
            toggleButton.style.transform = "translateY(-50%)";
            toggleButton.style.width = "20px";
            toggleButton.style.height = "20px";
            toggleButton.style.backgroundColor = groupColor;
            toggleButton.style.color = "white";
            toggleButton.style.border = "none";
            toggleButton.style.borderRadius = "4px";
            toggleButton.style.fontSize = "12px";
            toggleButton.style.fontWeight = "bold";
            toggleButton.style.cursor = "pointer";
            toggleButton.style.display = "flex";
            toggleButton.style.alignItems = "center";
            toggleButton.style.justifyContent = "center";
            toggleButton.style.lineHeight = "1";
            toggleButton.style.zIndex = "10";
            toggleButton.dataset.taskId = task.id;
            taskBarContainer.appendChild(toggleButton);
          } else {
            if (task.parentId) {
              const parentTask = tasksMap.get(task.parentId);
              if (parentTask && parentTask.isGroup) {
                bar.classList.add("task-bar-child");
                const parentColor = parentTask.color || "#2196F3";
                const r = parseInt(parentColor.slice(1, 3), 16);
                const g = parseInt(parentColor.slice(3, 5), 16);
                const b = parseInt(parentColor.slice(5, 7), 16);
                if (useGroupColorForChildTasks) {
                  bar.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.1)`;
                } else {
                  bar.style.backgroundColor = task.color || "#5cb85c";
                }
                bar.style.borderLeft = `4px solid ${parentColor}`;
                bar.style.borderRight = "1px solid #ddd";
                bar.style.borderTop = "1px solid #ddd";
                bar.style.borderBottom = "1px solid #ddd";
              } else {
                bar.style.backgroundColor = task.color || "#5cb85c";
              }
            } else {
              bar.style.backgroundColor = task.color || "#5cb85c";
            }
          }
          if (taskNameOutsideBar) {
            bar.classList.add("name-outside");
            bar.innerHTML = "";
            const labelWidth = durationDays * DAY_WIDTH - 2;
            const labelLeft = offsetDays * DAY_WIDTH + labelWidth + 5;
            const label = document.createElement("div");
            label.className = "task-bar-label";
            label.textContent = task.name;
            label.style.position = "absolute";
            label.style.left = labelLeft + "px";
            label.style.top = "50%";
            taskBarContainer.appendChild(label);
          } else {
            bar.classList.remove("name-outside");
            bar.textContent = task.name;
          }
          if (!task.isGroup) {
            const leftResizer = document.createElement("div");
            leftResizer.className = "task-bar-resizer left";
            leftResizer.dataset.taskId = task.id;
            leftResizer.dataset.type = "left";
            bar.appendChild(leftResizer);
            const rightResizer = document.createElement("div");
            rightResizer.className = "task-bar-resizer right";
            rightResizer.dataset.taskId = task.id;
            rightResizer.dataset.type = "right";
            bar.appendChild(rightResizer);
          }
          taskBarContainer.appendChild(bar);
        }
      } else if (task.isGroup) {
        const toggleButton = document.createElement("button");
        toggleButton.className = "group-toggle-button";
        toggleButton.textContent = task.isCollapsed ? "+" : "-";
        const groupColor = task.color || "#2196F3";
        toggleButton.setAttribute("style", `
                position: absolute !important;
                left: 10px !important;
                top: 50% !important;
                transform: translateY(-50%) !important;
                width: 20px !important;
                height: 20px !important;
                background: ${groupColor} !important;
                color: white !important;
                border: none !important;
                border-radius: 4px !important;
                font-size: 12px !important;
                font-weight: bold !important;
                cursor: pointer !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                line-height: 1 !important;
                z-index: 1000 !important;
                margin: 0 !important;
                padding: 0 !important;
                box-sizing: border-box !important;
            `);
        toggleButton.dataset.taskId = task.id;
        taskBarContainer.appendChild(toggleButton);
      }
      timelineGrid.appendChild(taskBarContainer);
    }
    renderBaselineIfExists();
  }
  function renderBaselineIfExists() {
    if (baselineTaskId !== null || baselinePosition !== null && baselinePosition >= 0) {
      const actualBaselinePosition = calculateBaselineVisualPosition(tasks);
      if (actualBaselinePosition !== null && actualBaselinePosition >= 0) {
        const baseline = document.createElement("div");
        baseline.className = "baseline";
        baseline.style.top = `${actualBaselinePosition * ROW_HEIGHT}px`;
        timelineGrid.appendChild(baseline);
      }
    }
  }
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
      localStorage.setItem("ganttTaskListWidth", taskListPanel.style.width);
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
        originalTaskDataRef = tasks.find((t) => t.id === taskId) || null;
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
      if (newStartDate < currentTimelineStartDate) newStartDate = new Date(currentTimelineStartDate);
      if (newEndDate > currentTimelineEndDate) newEndDate = new Date(currentTimelineEndDate);
      if (newStartDate > newEndDate) {
        if (resizeType === "left") newStartDate = new Date(newEndDate);
        else newEndDate = new Date(newStartDate);
      }
      const visibleTaskStart = newStartDate < currentTimelineStartDate ? currentTimelineStartDate : newStartDate;
      const visibleTaskEnd = newEndDate > currentTimelineEndDate ? currentTimelineEndDate : newEndDate;
      if (visibleTaskStart <= visibleTaskEnd) {
        const offsetDays = dateDiffInDays(currentTimelineStartDate, visibleTaskStart);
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
      if (newStartDate < currentTimelineStartDate) newStartDate = new Date(currentTimelineStartDate);
      if (newEndDate > currentTimelineEndDate) newEndDate = new Date(currentTimelineEndDate);
      if (newStartDate > newEndDate) {
        if (resizeType === "left") newStartDate = new Date(newEndDate);
        else newEndDate = new Date(newStartDate);
      }
      const taskIndex = tasks.findIndex((t) => t.id === currentResizingTask);
      if (taskIndex !== -1) {
        tasks[taskIndex].start = formatDate(newStartDate);
        tasks[taskIndex].end = formatDate(newEndDate);
        saveTasksOrder();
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
    const groupTask = tasks.find((t) => t.id === taskId);
    if (groupTask && groupTask.isGroup) {
      groupTask.isCollapsed = !groupTask.isCollapsed;
      updateBaselineAfterGroupToggle(tasks);
      await saveTasksOrder();
      renderGantt();
    }
  }
  if (typeof window !== "undefined") {
    window.renderGantt = renderGantt;
  }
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
    const MIN_DRAG_DISTANCE = 5;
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
        originalTaskDataRef = tasks.find((t) => t.id === taskId) || null;
        if (!originalTaskDataRef) return;
        mouseEvent.preventDefault();
        if (!selectedTaskIds.has(taskId) && !mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
          selectTask(taskId, mouseEvent);
        }
        if (isEditLocked) {
          return;
        }
        if (!selectedTaskIds.has(taskId)) {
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
    const throttledTimeLineMouseMove = throttle(onTimeLineMouseMove, 16);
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
      const maxPossibleOffset = datesInRange.length > 0 ? datesInRange.length - Math.max(1, taskDurationDays) : 0;
      newDaysOffset = Math.max(0, Math.min(newDaysOffset, maxPossibleOffset));
      if (datesInRange.length === 0 && newDaysOffset > 0) newDaysOffset = 0;
      const newStartDate = addDaysToDate(new Date(currentTimelineStartDate), newDaysOffset);
      const newEndDate = addDaysToDate(new Date(newStartDate), Math.max(1, taskDurationDays) - 1);
      const taskIndex = tasks.findIndex((t) => t.id === originalTaskId);
      if (taskIndex !== -1) {
        const task = tasks[taskIndex];
        const oldStartDate = new Date(task.start || "");
        const daysDelta = dateDiffInDays(oldStartDate, newStartDate);
        const selectedIds = Array.from(selectedTaskIds);
        const movedTaskIds = /* @__PURE__ */ new Set();
        selectedIds.forEach((taskId) => {
          if (movedTaskIds.has(taskId)) return;
          const selectedTask = tasks.find((t) => t.id === taskId);
          if (!selectedTask || !selectedTask.start) return;
          if (selectedTask.isGroup) {
            moveGroupAndChildren(selectedTask.id, daysDelta, tasks);
            const addDescendants = (parentId) => {
              movedTaskIds.add(parentId);
              tasks.forEach((t) => {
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
        updateAllGroupDates(tasks);
        const mouseYRelativeToTaskList = mouseUpY - taskListScrollable.getBoundingClientRect().top + taskListScrollable.scrollTop;
        const newTaskIndex = Math.floor(mouseYRelativeToTaskList / ROW_HEIGHT);
        let positionChanged = false;
        if (newTaskIndex >= 0 && newTaskIndex < visibleTasksCache.length && Math.abs(newTaskIndex - parseInt(originalTaskElement.dataset.taskIndex || "0")) > 0) {
          const targetTask = visibleTasksCache[newTaskIndex];
          const movedTask = tasks.splice(taskIndex, 1)[0];
          if (targetTask.parentId === movedTask.id) {
            console.warn(`Cannot set task "${movedTask.name}" as parent of itself`);
            tasks.splice(taskIndex, 0, movedTask);
            cleanupTimeLineDrag();
            return;
          }
          if (movedTask.isGroup) {
            let currentParentId = targetTask.parentId;
            while (currentParentId) {
              if (currentParentId === movedTask.id) {
                console.warn(`Cannot move group "${movedTask.name}" into its own subtree`);
                tasks.splice(taskIndex, 0, movedTask);
                cleanupTimeLineDrag();
                return;
              }
              const parentTask = tasks.find((t) => t.id === currentParentId);
              currentParentId = parentTask?.parentId || null;
            }
          }
          movedTask.parentId = targetTask.parentId;
          const targetIndex = tasks.findIndex((t) => t.id === targetTask.id);
          tasks.splice(targetIndex, 0, movedTask);
          tasks = reorderTasksForHierarchy(tasks);
          positionChanged = true;
        }
        saveTasksOrder();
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
    const FRAME_THROTTLE = 1e3 / 60;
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
        tasks.forEach((task, index) => {
          tasksIdMap.set(task.id, index);
        });
      }
      const taskIndex = tasksIdMap.get(taskId);
      if (taskIndex === void 0) return;
      originalTaskDataRef = tasks[taskIndex];
      if (!originalTaskDataRef) return;
      mouseEvent.preventDefault();
      originalListItemElement = this;
      if (!selectedTaskIds.has(taskId) && !mouseEvent.ctrlKey && !mouseEvent.metaKey && !mouseEvent.shiftKey) {
        selectTask(taskId, mouseEvent);
      }
      if (isEditLocked) {
        return;
      }
      if (!selectedTaskIds.has(taskId)) {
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
      cachedVisibleTasks = [...visibleTasksCache];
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
      if (now - lastFrameTime >= FRAME_THROTTLE) {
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
        const selectedIds = Array.from(selectedTaskIds);
        if (selectedIds.includes(targetTaskId)) {
          cleanupTaskListDrag();
          return;
        }
        const targetIndex = tasksIdMap.get(targetTaskId);
        if (targetIndex === void 0) {
          cleanupTaskListDrag();
          return;
        }
        const targetTask = tasks[targetIndex];
        if (!targetTask) {
          cleanupTaskListDrag();
          return;
        }
        const movedTasks = [];
        const selectedIndices = selectedIds.map((id) => tasksIdMap.get(id)).filter((idx) => idx !== void 0).sort((a, b) => b - a);
        selectedIndices.forEach((idx) => {
          const task = tasks[idx];
          if (task) {
            movedTasks.unshift(task);
            tasks.splice(idx, 1);
          }
        });
        if (movedTasks.length === 0) {
          cleanupTaskListDrag();
          return;
        }
        let newTargetIndex = tasks.findIndex((t) => t.id === targetTaskId);
        if (newTargetIndex === -1) {
          tasks.push(...movedTasks);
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
        tasks.splice(insertIndex, 0, ...movedTasks);
        tasks = reorderTasksForHierarchy(tasks);
        tasksIdMap.clear();
        await saveTasksOrder();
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
  document.addEventListener("DOMContentLoaded", function() {
    setupHorizontalScrollSync();
    const addRootGroupButton = document.getElementById("addRootGroupButton");
    if (addRootGroupButton) {
      addRootGroupButton.onclick = async () => {
        const newGroupName = prompt("\uC0C8 \uADF8\uB8F9\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:", "\uC0C8 \uADF8\uB8F9");
        if (newGroupName) {
          await addTask(null, "group", newGroupName);
        }
      };
    }
    const deleteSelectedButton = document.getElementById("deleteSelectedButton");
    if (deleteSelectedButton) {
      deleteSelectedButton.onclick = async () => {
        if (selectedTaskIds.size === 0) {
          alert("\uC0AD\uC81C\uD560 \uC791\uC5C5 \uB610\uB294 \uADF8\uB8F9\uC744 \uBA3C\uC800 \uC120\uD0DD\uD574\uC8FC\uC138\uC694.");
          return;
        }
        await deleteSelectedTasks();
      };
    }
    const setDefaultValuesButton = document.getElementById("setDefaultValuesButton");
    if (setDefaultValuesButton) {
      setDefaultValuesButton.addEventListener("click", () => {
        openDefaultValueModal();
      });
    }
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
  document.addEventListener("keydown", async function(e) {
    if (isModalOpen()) {
      return;
    }
    if (e.key === "Delete" && selectedTaskIds.size > 0) {
      if (isEditLocked) {
        alert("\u{1F512} \uD3B8\uC9D1\uD558\uB824\uBA74 \uC7A0\uAE08\uC744 \uD574\uC81C\uD558\uC138\uC694");
        return;
      }
      await deleteSelectedTasks();
    }
    if (e.ctrlKey && e.key === "[") {
      e.preventDefault();
      collapseAllGroups();
    }
    if (e.ctrlKey && e.key === "]") {
      e.preventDefault();
      expandAllGroups();
    }
    if (e.shiftKey && e.key === "C") {
      e.preventDefault();
      toggleGroupColorMode();
    }
  });
  var applyDatesButton = document.getElementById("applyDatesButton");
  if (applyDatesButton) {
    applyDatesButton.onclick = async () => {
      const newStartStr = document.getElementById("startDateInput").value;
      const newEndStr = document.getElementById("endDateInput").value;
      if (newStartStr && newEndStr) {
        const startDateObj = new Date(newStartStr);
        const endDateObj = new Date(newEndStr);
        if (!isNaN(startDateObj.getTime()) && !isNaN(endDateObj.getTime()) && startDateObj <= endDateObj) {
          currentTimelineStartDate = startDateObj;
          currentTimelineEndDate = endDateObj;
          resetAllScrollPositions();
          await saveTasksOrder();
          renderGantt();
        } else {
          alert("\uC720\uD6A8\uD55C \uC2DC\uC791\uC77C\uACFC \uC885\uB8CC\uC77C\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694 (\uC2DC\uC791\uC77C <= \uC885\uB8CC\uC77C).");
        }
      } else {
        alert("\uC2DC\uC791\uC77C\uACFC \uC885\uB8CC\uC77C\uC744 \uBAA8\uB450 \uC785\uB825\uD574\uC8FC\uC138\uC694.");
      }
    };
  }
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
  var todayButton = document.getElementById("todayButton");
  if (todayButton) {
    todayButton.addEventListener("click", () => {
      const today = getTodayDate();
      scrollToDate(today);
    });
  }
  var addRootTaskButton = document.getElementById("addRootTaskButton");
  if (addRootTaskButton) {
    addRootTaskButton.onclick = async () => {
      const newTaskName = prompt("\uC0C8 \uC791\uC5C5\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:", "\uC0C8 \uC791\uC5C5");
      if (newTaskName) {
        await addTask(null, "task", newTaskName);
      }
    };
  }
  var rootGroupBtn = document.getElementById("addRootGroupButton");
  if (rootGroupBtn && !rootGroupBtn.onclick) {
    rootGroupBtn.onclick = async () => {
      const newGroupName = prompt("\uC0C8 \uADF8\uB8F9\uC758 \uC774\uB984\uC744 \uC785\uB825\uD558\uC138\uC694:", "\uC0C8 \uADF8\uB8F9");
      if (newGroupName) {
        await addTask(null, "group", newGroupName);
      }
    };
  }
  var toggleTaskNameBtn = document.getElementById("toggleTaskNameBtn");
  if (toggleTaskNameBtn) {
    toggleTaskNameBtn.addEventListener("click", () => {
      taskNameOutsideBar = !taskNameOutsideBar;
      const toggleBtn = document.getElementById("toggleTaskNameBtn");
      toggleBtn.textContent = taskNameOutsideBar ? "\uC791\uC5C5\uBA85 \uB0B4\uBD80\uB85C" : "\uC791\uC5C5\uBA85 \uC704\uCE58 \uBCC0\uACBD";
      renderVisibleTasks();
    });
  }
  var baselineToggleButton = document.getElementById("baselineToggleButton");
  if (baselineToggleButton) {
    baselineToggleButton.addEventListener("click", () => {
      toggleBaselineMode();
    });
  }
  var baselineRemoveButton = document.getElementById("baselineRemoveButton");
  if (baselineRemoveButton) {
    baselineRemoveButton.addEventListener("click", () => {
      removeBaseline();
    });
  }
  loadBaselinePosition();
  var createPostgresApiService = () => {
    let currentProjectId = null;
    const config = {
      host: "192.168.0.4",
      port: 30432,
      database: "gantt",
      user: "drinkcode",
      password: "Q!t7mXp^Lw29#Ks@@@"
    };
    const baseUrl = window.location.origin + "/api/postgres";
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
            const error = await response.json();
            throw new Error(error.error || `HTTP error! status: ${response.status}`);
          }
          const result = await response.json();
          if (result.success) {
            currentProjectId = projectId;
            localStorage.setItem("currentProjectId", projectId);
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
          return await response.json();
        } catch (error) {
          console.error("\uBE44\uBC00\uBC88\uD638 \uBCC0\uACBD \uC2E4\uD328:", error);
          throw error;
        }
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
  var postgresApi = createPostgresApiService();
  if (typeof window !== "undefined") {
    window.postgresApi = postgresApi;
  }
  var createProjectManager = () => {
    let modalElement = null;
    let passwordModalElement = null;
    let currentProjects = [];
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
      projectButton.style.cssText = "margin-left: auto;";
      projectButton.onclick = () => showProjectModal();
      header.appendChild(projectButton);
      const projectDisplay = document.createElement("span");
      projectDisplay.id = "current-project-display";
      projectDisplay.style.cssText = "margin-left: 10px; font-weight: bold;";
      header.appendChild(projectDisplay);
      const mobileProjectBtn = document.getElementById("project-switch-btn-mobile");
      if (mobileProjectBtn) {
        mobileProjectBtn.onclick = () => showProjectModal();
      }
      updateProjectDisplay();
    };
    const updateProjectDisplay = () => {
      const display = document.getElementById("current-project-display");
      const mobileDisplay = document.getElementById("current-project-display-mobile");
      const currentProjectId = window.postgresApi.getCurrentProject();
      const projectText = currentProjectId ? currentProjects.find((p) => p.id === currentProjectId)?.name || "\uD504\uB85C\uC81D\uD2B8 \uBBF8\uC120\uD0DD" : "\uD504\uB85C\uC81D\uD2B8 \uBBF8\uC120\uD0DD";
      if (display) {
        display.textContent = projectText;
      }
      if (mobileDisplay) {
        mobileDisplay.textContent = projectText;
      }
    };
    const showProjectModal = async () => {
      if (modalElement) {
        modalElement.remove();
      }
      modalElement = document.createElement("div");
      modalElement.className = "modal project-modal";
      modalElement.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        `;
      const modalContent = document.createElement("div");
      modalContent.style.cssText = `
            background: white;
            border-radius: 8px;
            padding: 20px;
            width: 500px;
            max-height: 80vh;
            overflow-y: auto;
        `;
      const currentProjectId = window.postgresApi.getCurrentProject();
      const hasCurrentProject = !!currentProjectId;
      modalContent.innerHTML = `
            <h2>\uD504\uB85C\uC81D\uD2B8 \uC120\uD0DD</h2>
            <div class="tabs">
                <button class="tab-btn active" data-tab="select">\uAE30\uC874 \uD504\uB85C\uC81D\uD2B8</button>
                <button class="tab-btn" data-tab="create">\uC0C8 \uD504\uB85C\uC81D\uD2B8</button>
                ${hasCurrentProject ? '<button class="tab-btn" data-tab="settings">\uD504\uB85C\uC81D\uD2B8 \uC124\uC815</button>' : ""}
            </div>

            <div class="tab-content" id="select-tab">
                <div id="project-list">
                    <p>\uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC744 \uBD88\uB7EC\uC624\uB294 \uC911...</p>
                </div>
            </div>

            <div class="tab-content" id="create-tab" style="display: none;">
                <form id="create-project-form">
                    <div class="form-group">
                        <label for="project-name">\uD504\uB85C\uC81D\uD2B8 \uC774\uB984 *</label>
                        <input type="text" id="project-name" required>
                    </div>
                    <div class="form-group">
                        <label for="project-description">\uC124\uBA85</label>
                        <textarea id="project-description" rows="3"></textarea>
                    </div>

                    <!-- \uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 (\uD56D\uC0C1 \uD544\uC218) -->
                    <div class="form-group">
                        <label for="project-password">\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 *</label>
                        <small style="display: block; color: #666; margin-bottom: 5px;">\uAD00\uB9AC/\uC0AD\uC81C \uBC0F \uC811\uC18D\uC5D0 \uC0AC\uC6A9\uB429\uB2C8\uB2E4</small>
                        <div style="position: relative;">
                            <input type="password" id="project-password" placeholder="\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638 \uC785\uB825" required style="padding-right: 40px;">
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

                    <!-- 1\uB2E8\uACC4: \uACF5\uAC1C \uC5EC\uBD80 -->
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

                    <!-- 2\uB2E8\uACC4: \uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548 \uC124\uC815 -->
                    <div class="form-group">
                        <label style="display: block; margin-bottom: 16px; font-weight: bold; font-size: 15px;">\uC678\uBD80\uC778 \uC811\uC18D \uBCF4\uC548</label>
                        <div id="security-options">
                            <!-- \uACF5\uAC1C \uC120\uD0DD \uC2DC \uC635\uC158 -->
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

                            <!-- \uBE44\uACF5\uAC1C \uC120\uD0DD \uC2DC \uC635\uC158 -->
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

                    <button type="submit" class="btn btn-primary">\uD504\uB85C\uC81D\uD2B8 \uC0DD\uC131</button>
                </form>
            </div>

            ${hasCurrentProject ? `
            <div class="tab-content" id="settings-tab" style="display: none;">
                <h3>\uD504\uB85C\uC81D\uD2B8 \uC124\uC815</h3>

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

                <!-- \uC704\uD5D8 \uAD6C\uC5ED -->
                <div class="settings-section danger-zone">
                    <h4>\uC704\uD5D8 \uAD6C\uC5ED</h4>
                    <p style="color: #666; margin-bottom: 10px;">\uC774 \uC791\uC5C5\uC740 \uB418\uB3CC\uB9B4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.</p>
                    <button type="button" id="delete-project-btn" class="btn btn-danger">\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C</button>
                </div>
            </div>
            ` : ""}
        `;
      modalElement.appendChild(modalContent);
      document.body.appendChild(modalElement);
      addStyles();
      setupModalEventListeners();
      await loadProjectList();
      if (hasCurrentProject) {
        await loadProjectSettings();
      }
    };
    const setupModalEventListeners = () => {
      if (!modalElement) return;
      const tabButtons = modalElement.querySelectorAll(".tab-btn");
      tabButtons.forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const target = e.target;
          const tabName = target.dataset.tab;
          tabButtons.forEach((b) => b.classList.remove("active"));
          modalElement.querySelectorAll(".tab-content").forEach((content) => {
            content.style.display = "none";
          });
          target.classList.add("active");
          const tabContent = modalElement.querySelector(`#${tabName}-tab`);
          if (tabContent) {
            tabContent.style.display = "block";
          }
        });
      });
      const createForm = modalElement.querySelector("#create-project-form");
      if (createForm) {
        createForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          await createProject();
        });
      }
      const optionCards = modalElement.querySelectorAll(".option-card");
      optionCards.forEach((card) => {
        card.addEventListener("click", () => {
          const radioName = card.getAttribute("data-radio");
          const radioValue = card.getAttribute("data-value");
          const sameGroupCards = modalElement.querySelectorAll(`.option-card[data-radio="${radioName}"]`);
          sameGroupCards.forEach((c) => c.classList.remove("selected"));
          card.classList.add("selected");
          const radio = card.querySelector(`input[name="${radioName}"][value="${radioValue}"]`);
          if (radio) radio.checked = true;
          if (radioName === "project-visibility") {
            const publicSecurityOptions = modalElement.querySelector("#public-security-options");
            const privateSecurityOptions = modalElement.querySelector("#private-security-options");
            const isPublic = radioValue === "public";
            if (publicSecurityOptions && privateSecurityOptions) {
              publicSecurityOptions.style.display = isPublic ? "grid" : "none";
              privateSecurityOptions.style.display = isPublic ? "none" : "grid";
            }
            if (isPublic) {
              const noPasswordCard = modalElement.querySelector('.option-card[data-value="no-password"]');
              const noPasswordRadio = modalElement.querySelector('input[name="security-level"][value="no-password"]');
              if (noPasswordCard && noPasswordRadio) {
                noPasswordCard.classList.add("selected");
                noPasswordRadio.checked = true;
              }
            } else {
              const linkOnlyCard = modalElement.querySelector('.option-card[data-value="link-only"]');
              const linkOnlyRadio = modalElement.querySelector('input[name="security-level"][value="link-only"]');
              if (linkOnlyCard && linkOnlyRadio) {
                linkOnlyCard.classList.add("selected");
                linkOnlyRadio.checked = true;
              }
            }
          }
        });
      });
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
    };
    const loadProjectSettings = async () => {
      const currentProjectId = window.postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      try {
        const project = currentProjects.find((p) => p.id === currentProjectId);
        const projectInfo = project || await window.postgresApi.getProjects().then((projects) => projects.find((p) => p.id === currentProjectId));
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
    const setupSettingsEventListeners = () => {
      const settingsCards = document.querySelectorAll("#settings-tab .option-card");
      settingsCards.forEach((card) => {
        card.addEventListener("click", () => {
          const radioName = card.getAttribute("data-radio");
          const radioValue = card.getAttribute("data-value");
          const sameGroupCards = document.querySelectorAll(`#settings-tab .option-card[data-radio="${radioName}"]`);
          sameGroupCards.forEach((c) => c.classList.remove("selected"));
          card.classList.add("selected");
          const radio = card.querySelector(`input[name="${radioName}"][value="${radioValue}"]`);
          if (radio) radio.checked = true;
          if (radioName === "settings-visibility") {
            const settingsPublicSecurity = document.querySelector("#settings-public-security");
            const settingsPrivateSecurity = document.querySelector("#settings-private-security");
            const isPublic = radioValue === "public";
            if (settingsPublicSecurity && settingsPrivateSecurity) {
              settingsPublicSecurity.style.display = isPublic ? "grid" : "none";
              settingsPrivateSecurity.style.display = isPublic ? "none" : "grid";
            }
            if (isPublic) {
              const noPasswordCard = document.querySelector('#settings-tab .option-card[data-value="no-password"]');
              const noPasswordRadio = document.querySelector('input[name="settings-security"][value="no-password"]');
              if (noPasswordCard && noPasswordRadio) {
                document.querySelectorAll('#settings-tab .option-card[data-radio="settings-security"]').forEach((c) => c.classList.remove("selected"));
                noPasswordCard.classList.add("selected");
                noPasswordRadio.checked = true;
              }
            } else {
              const linkOnlyCard = document.querySelector('#settings-tab .option-card[data-value="link-only"]');
              const linkOnlyRadio = document.querySelector('input[name="settings-security"][value="link-only"]');
              if (linkOnlyCard && linkOnlyRadio) {
                document.querySelectorAll('#settings-tab .option-card[data-radio="settings-security"]').forEach((c) => c.classList.remove("selected"));
                linkOnlyCard.classList.add("selected");
                linkOnlyRadio.checked = true;
              }
            }
          }
        });
      });
      const updateInfoForm = document.getElementById("update-project-info-form");
      if (updateInfoForm) {
        updateInfoForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          await updateProjectInfo();
        });
      }
      const changePasswordForm = document.getElementById("change-password-form");
      if (changePasswordForm) {
        changePasswordForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          await changePassword();
        });
      }
      const deleteBtn = document.getElementById("delete-project-btn");
      if (deleteBtn) {
        deleteBtn.addEventListener("click", async () => {
          await deleteProject();
        });
      }
    };
    const updateProjectInfo = async () => {
      const currentProjectId = window.postgresApi.getCurrentProject();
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
        await window.postgresApi.updateProject(
          currentProjectId,
          nameInput.value.trim(),
          descInput.value.trim() || void 0,
          isPublic,
          requirePasswordForAccess,
          passwordInput.value
        );
        alert("\uD504\uB85C\uC81D\uD2B8 \uC815\uBCF4\uAC00 \uC5C5\uB370\uC774\uD2B8\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
        passwordInput.value = "";
        currentProjects = await window.postgresApi.getProjects();
        updateProjectDisplay();
      } catch (error) {
        alert(`\uC815\uBCF4 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328: ${error.message}`);
      }
    };
    const changePassword = async () => {
      const currentProjectId = window.postgresApi.getCurrentProject();
      if (!currentProjectId) return;
      const currentPasswordInput = document.getElementById("current-password");
      const newPasswordInput = document.getElementById("new-password");
      if (!currentPasswordInput.value || !newPasswordInput.value) {
        alert("\uBAA8\uB4E0 \uD544\uB4DC\uB97C \uC785\uB825\uD574\uC8FC\uC138\uC694.");
        return;
      }
      try {
        await window.postgresApi.updateProjectPassword(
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
      const currentProjectId = window.postgresApi.getCurrentProject();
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
      const password = await window.showPasswordModal(
        "\uD504\uB85C\uC81D\uD2B8 \uC0AD\uC81C",
        "\uD504\uB85C\uC81D\uD2B8\uB97C \uC0AD\uC81C\uD558\uB824\uBA74 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694:"
      );
      if (!password) {
        return;
      }
      try {
        await window.postgresApi.deleteProject(currentProjectId, password);
        alert("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC0AD\uC81C\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
        window.postgresApi.setCurrentProject(null);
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
        currentProjects = await window.postgresApi.getProjects();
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
        if (currentProjects.length === 0 && recentProjects.length === 0) {
          listContainer.innerHTML = "<p>\uC0AC\uC6A9 \uAC00\uB2A5\uD55C \uD504\uB85C\uC81D\uD2B8\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4. \uC0C8 \uD504\uB85C\uC81D\uD2B8\uB97C \uC0DD\uC131\uD574\uC8FC\uC138\uC694.</p>";
          return;
        }
        let html = '<div class="project-list">';
        if (recentProjects.length > 0) {
          html += "<h4>\uCD5C\uADFC \uC0AC\uC6A9\uD55C \uD504\uB85C\uC81D\uD2B8</h4>";
          recentProjects.forEach((project) => {
            const publicProject = currentProjects.find((p) => p.id === project.id);
            const projectName = project.name || publicProject?.name || "\uC774\uB984 \uC5C6\uC74C";
            const isPrivate = !publicProject;
            html += `
                        <div class="project-item" data-project-id="${project.id}">
                            <div class="project-info">
                                <strong>${projectName}</strong>
                                ${isPrivate ? '<small style="color: #666;">\uBE44\uACF5\uAC1C \uD504\uB85C\uC81D\uD2B8</small>' : ""}
                            </div>
                            <button class="btn btn-sm btn-primary select-project-btn">\uC120\uD0DD</button>
                        </div>
                    `;
          });
        }
        if (currentProjects.length > 0) {
          html += "<h4>\uACF5\uAC1C \uD504\uB85C\uC81D\uD2B8</h4>";
          currentProjects.forEach((project) => {
            html += `
                        <div class="project-item" data-project-id="${project.id}">
                            <div class="project-info">
                                <strong>${project.name}</strong>
                                ${project.description ? `<small>${project.description}</small>` : ""}
                                <small>\uC0DD\uC131\uC77C: ${new Date(project.created_at).toLocaleDateString()}</small>
                            </div>
                            <button class="btn btn-sm btn-primary select-project-btn">\uC120\uD0DD</button>
                        </div>
                    `;
          });
        }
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
    const selectProject = async (projectId, skipUrlUpdate = false) => {
      try {
        const result = await window.postgresApi.authenticateProject(projectId);
        if (result.success) {
          const projectName = result.project?.name || currentProjects.find((p) => p.id === projectId)?.name || "\uC774\uB984 \uC5C6\uC74C";
          if (!currentProjects.find((p) => p.id === projectId) && result.project) {
            currentProjects.push({
              id: projectId,
              name: projectName,
              description: result.project?.description || "",
              is_public: result.project?.is_public || false,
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
          await loadTasksOrder();
          renderGantt();
        }
      } catch (error) {
        if (error.message.includes("\uBE44\uBC00\uBC88\uD638")) {
          const password = await showPasswordModal2(projectId);
          if (password) {
            try {
              const result = await window.postgresApi.authenticateProject(projectId, password);
              if (result.success) {
                const projectName = result.project?.name || currentProjects.find((p) => p.id === projectId)?.name || "\uC774\uB984 \uC5C6\uC74C";
                if (!currentProjects.find((p) => p.id === projectId)) {
                  currentProjects.push({
                    id: projectId,
                    name: projectName,
                    description: result.project?.description || "",
                    is_public: result.project?.is_public || false,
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
                await loadTasksOrder();
                renderGantt();
              }
            } catch (authError) {
              const attemptsRemaining = authError.attemptsRemaining;
              if (attemptsRemaining !== void 0) {
                alert(`\uBE44\uBC00\uBC88\uD638\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. (\uB0A8\uC740 \uC2DC\uB3C4: ${attemptsRemaining}\uD68C)`);
              } else if (authError.message && authError.message.includes("\uB108\uBB34 \uB9CE\uC740 \uC2DC\uB3C4")) {
                alert(authError.message);
              } else {
                alert("\uBE44\uBC00\uBC88\uD638\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
              }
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
        const result = await window.postgresApi.createProject(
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
                <div style="position: relative; margin-bottom: 20px;">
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
          if (passwordModalElement) {
            passwordModalElement.remove();
            passwordModalElement = null;
          }
          resolve(null);
        });
        confirmBtn?.addEventListener("click", () => {
          const password = passwordInput.value;
          if (passwordModalElement) {
            passwordModalElement.remove();
            passwordModalElement = null;
          }
          resolve(password);
        });
        passwordInput.addEventListener("keypress", (e) => {
          if (e.key === "Enter") {
            const password = passwordInput.value;
            if (passwordModalElement) {
              passwordModalElement.remove();
              passwordModalElement = null;
            }
            resolve(password);
          }
        });
        passwordInput.focus();
      });
    };
    const addStyles = () => {
      if (document.getElementById("project-manager-styles")) return;
      const style = document.createElement("style");
      style.id = "project-manager-styles";
      style.textContent = `
            .project-modal .tabs {
                display: flex;
                gap: 10px;
                margin: 20px 0;
                border-bottom: 2px solid #e0e0e0;
            }
            
            .project-modal .tab-btn {
                padding: 10px 20px;
                background: none;
                border: none;
                cursor: pointer;
                font-size: 16px;
                color: #666;
                transition: color 0.3s;
            }
            
            .project-modal .tab-btn.active {
                color: #4285f4;
                border-bottom: 3px solid #4285f4;
                margin-bottom: -2px;
            }
            
            .project-modal .tab-content {
                padding: 20px 0;
            }
            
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
        `;
      document.head.appendChild(style);
    };
    const init = () => {
      if (window.location.pathname === "/introduce") {
        return;
      }
      const pathMatch = window.location.pathname.match(/^\/project\/([^\/]+)$/);
      const projectIdFromUrl = pathMatch ? pathMatch[1] : null;
      if (projectIdFromUrl) {
        selectProjectFromUrl(projectIdFromUrl);
      } else {
        showProjectModal();
      }
      addProjectSwitchButton();
      window.addEventListener("popstate", () => {
        const pathMatch2 = window.location.pathname.match(/^\/project\/([^\/]+)$/);
        const projectId = pathMatch2 ? pathMatch2[1] : null;
        if (projectId) {
          selectProjectFromUrl(projectId);
        } else {
          showProjectModal();
        }
      });
    };
    init();
    return {
      showProjectModal
      // 필요한 경우 다른 public 메서드도 노출 가능
    };
  };
  var projectManager = createProjectManager();
  window.projectManager = projectManager;
  var createPhoenixSocketManager = () => {
    let socket = null;
    let channel = null;
    let projectId = null;
    let callbacks = {};
    let isConnecting = false;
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
      joinProject: (pId, cb, password) => {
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
          const payload = password ? { password } : {};
          console.log(`[PhoenixSocket] Join payload:`, payload);
          channel = socket.channel(`project:${pId}`, payload);
          setupChannelListeners();
          channel.join().receive("ok", (resp) => {
            console.log("[PhoenixSocket] Joined project channel successfully", resp);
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
      broadcastTasksReordered: (tasks2) => {
        return phoenixSocketInstance.push("tasks:reorder", { tasks: tasks2 });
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
  if (typeof window !== "undefined") {
    window.phoenixSocket = phoenixSocket;
  }
  var realtimeSyncEnabled = false;
  async function initRealtimeSync(projectId, password) {
    try {
      console.log("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uCD08\uAE30\uD654 \uC911...", projectId);
      console.log("[SyncManager] Password provided:", password ? "***" : "(empty)");
      const phoenixSocket2 = window.phoenixSocket;
      if (!phoenixSocket2) {
        throw new Error("PhoenixSocket not initialized");
      }
      phoenixSocket2.connect();
      await phoenixSocket2.joinProject(projectId, {
        // 작업 생성 이벤트 수신
        onTaskCreated: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC0DD\uC131 \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          await reloadTasksFromServer();
        },
        // 작업 수정 이벤트 수신
        onTaskUpdated: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC218\uC815 \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          await reloadTasksFromServer();
        },
        // 작업 삭제 이벤트 수신
        onTaskDeleted: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC0AD\uC81C \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          await reloadTasksFromServer();
        },
        // 작업 순서 변경 이벤트 수신
        onTasksReordered: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC21C\uC11C \uBCC0\uACBD \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          await reloadTasksFromServer();
        }
      }, password);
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
  async function reloadTasksFromServer() {
    try {
      console.log("[SyncManager] \uC11C\uBC84\uC5D0\uC11C \uCD5C\uC2E0 \uB370\uC774\uD130 \uB85C\uB4DC \uC911...");
      if (typeof loadTasksOrder === "function") {
        await loadTasksOrder();
        console.log("[SyncManager] \uB370\uC774\uD130 \uB85C\uB4DC \uC644\uB8CC, tasks \uAC1C\uC218:", window.tasks?.length);
        if (typeof renderGantt === "function") {
          console.log("[SyncManager] Gantt \uCC28\uD2B8 \uB80C\uB354\uB9C1 \uC911...");
          renderGantt();
        }
      }
    } catch (error) {
      console.error("[SyncManager] \uC11C\uBC84 \uB370\uC774\uD130 \uB85C\uB4DC \uC2E4\uD328:", error);
    }
  }
  function broadcastTaskChange(eventType, data) {
    const phoenixSocket2 = window.phoenixSocket;
    if (!realtimeSyncEnabled || !phoenixSocket2 || !phoenixSocket2.isInChannel()) {
      console.log("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uBE44\uD65C\uC131\uD654 \uB610\uB294 \uCC44\uB110 \uBBF8\uC5F0\uACB0 \uC0C1\uD0DC");
      return;
    }
    try {
      switch (eventType) {
        case "created":
          phoenixSocket2.broadcastTaskCreated(data);
          break;
        case "updated":
          phoenixSocket2.broadcastTaskUpdated(data);
          break;
        case "deleted":
          phoenixSocket2.broadcastTaskDeleted(data);
          break;
        case "reordered":
          phoenixSocket2.broadcastTasksReordered(data);
          break;
      }
    } catch (error) {
      console.error(`[SyncManager] ${eventType} \uC774\uBCA4\uD2B8 \uBE0C\uB85C\uB4DC\uCE90\uC2A4\uD2B8 \uC2E4\uD328:`, error);
    }
  }
  async function handleTaskDeletion(taskId) {
    try {
      console.log("[SyncManager] \uC791\uC5C5 \uC0AD\uC81C \uCC98\uB9AC:", taskId);
    } catch (error) {
      console.error("[SyncManager] \uC791\uC5C5 \uC0AD\uC81C \uCC98\uB9AC \uC2E4\uD328:", error);
    }
  }
  function initCrossTabSync() {
    window.addEventListener("storage", (e) => {
      if (e.key === "ganttTasks" && e.newValue) {
        console.log("[SyncManager] \uB2E4\uB978 \uD0ED\uC5D0\uC11C Gantt \uB370\uC774\uD130 \uBCC0\uACBD \uAC10\uC9C0");
        try {
          const savedData = localStorage.getItem("ganttTasks");
          if (savedData) {
            const tasksArray = window.tasks;
            if (tasksArray) {
              tasksArray.length = 0;
              tasksArray.push(...JSON.parse(savedData));
            }
          }
        } catch (error) {
          console.error("[SyncManager] \uC791\uC5C5 \uB370\uC774\uD130 \uB85C\uB4DC \uC2E4\uD328:", error);
        }
        if (typeof renderGantt === "function") {
          renderGantt();
        }
      }
    });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", () => {
      initCrossTabSync();
    });
  }
  if (typeof window !== "undefined") {
    window.initRealtimeSync = initRealtimeSync;
    window.broadcastTaskChange = broadcastTaskChange;
    window.handleTaskDeletion = handleTaskDeletion;
  }
  function initMobileViewToggle() {
    const taskListTab = document.getElementById("taskListTab");
    const timelineTab = document.getElementById("timelineTab");
    const taskListPanel2 = document.getElementById("taskListPanel");
    const timelinePanel = document.getElementById("timelinePanel");
    if (!taskListTab || !timelineTab || !taskListPanel2 || !timelinePanel) {
      console.warn("[MobileView] \uD544\uC218 \uC694\uC18C\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
      return;
    }
    taskListTab.addEventListener("click", () => {
      taskListTab.classList.add("active");
      timelineTab.classList.remove("active");
      taskListPanel2.classList.add("active");
      timelinePanel.classList.remove("active");
      console.log("[MobileView] \uC791\uC5C5 \uBAA9\uB85D \uBDF0 \uD65C\uC131\uD654");
    });
    timelineTab.addEventListener("click", () => {
      timelineTab.classList.add("active");
      taskListTab.classList.remove("active");
      timelinePanel.classList.add("active");
      taskListPanel2.classList.remove("active");
      console.log("[MobileView] \uD0C0\uC784\uB77C\uC778 \uBDF0 \uD65C\uC131\uD654");
    });
    console.log("[MobileView] \uBAA8\uBC14\uC77C \uBDF0 \uC804\uD658 \uCD08\uAE30\uD654 \uC644\uB8CC");
  }
  document.addEventListener("DOMContentLoaded", () => {
    initMobileViewToggle();
  });
  window.initMobileViewToggle = initMobileViewToggle;
  async function initializeApp() {
    if (typeof setDefaultTaskProperties === "function") {
      setDefaultTaskProperties();
    }
    let password = "";
    try {
      await loadTasksOrder();
    } catch (error) {
      console.error("Initial load error:", error);
      if (error.message.includes("401") || error.message.includes("Unauthorized")) {
        console.log("[Main] Authentication required for initial load");
        password = await showPasswordModal("\uD504\uB85C\uC81D\uD2B8 \uC7A0\uAE08 \uD574\uC81C", "\uC774 \uD504\uB85C\uC81D\uD2B8\uB294 \uBE44\uBC00\uBC88\uD638\uB85C \uBCF4\uD638\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4.");
        if (password) {
          try {
            const projectId2 = window.postgresApi?.getCurrentProject();
            if (projectId2) {
              await window.postgresApi.authenticateProject(projectId2, password);
              await loadTasksOrder();
            }
          } catch (authError) {
            alert(`\uC778\uC99D \uC2E4\uD328: ${authError.message}`);
          }
        }
      }
    }
    const savedTaskListWidth = localStorage.getItem("ganttTaskListWidth");
    if (savedTaskListWidth) {
      taskListPanel.style.width = savedTaskListWidth;
    }
    const projectId = window.postgresApi?.getCurrentProject();
    if (projectId && typeof initRealtimeSync === "function") {
      console.log("[Main] Initializing realtime sync for project:", projectId);
      try {
        console.log("[Main] Calling initRealtimeSync with password:", password ? "***" : "(empty)");
        await initRealtimeSync(projectId, password);
      } catch (error) {
        console.error("[Main] Failed to initialize realtime sync:", error);
      }
    }
    registerServiceWorker();
    initializeEditLockButton();
    initializeKeyboardShortcuts();
    window.showPasswordModal = showPasswordModal;
    renderGantt();
  }
  function updateEditButtonStates() {
    const editButtons = [
      document.getElementById("addRootTaskButton"),
      document.getElementById("addRootGroupButton"),
      document.getElementById("deleteSelectedButton")
    ];
    editButtons.forEach((button) => {
      if (button) {
        if (isEditLocked) {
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
  function initializeEditLockButton() {
    const lockButton = document.getElementById("editLockToggleButton");
    if (!lockButton) {
      console.warn("\uD3B8\uC9D1 \uC7A0\uAE08 \uBC84\uD2BC\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
      return;
    }
    lockButton.addEventListener("click", async () => {
      if (isEditLocked) {
        await attemptUnlock();
      } else {
        lockEditing();
      }
    });
    updateLockButtonUI();
    updateEditButtonStates();
  }
  async function attemptUnlock() {
    const projectId = window.postgresApi?.getCurrentProject();
    if (!projectId) {
      alert("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
      return;
    }
    const password = await showPasswordModal("\uD3B8\uC9D1 \uC7A0\uAE08 \uD574\uC81C", "\uD504\uB85C\uC81D\uD2B8 \uBE44\uBC00\uBC88\uD638\uB97C \uC785\uB825\uD558\uC138\uC694:");
    if (!password) {
      return;
    }
    try {
      await window.postgresApi.authenticateProject(projectId, password);
      isEditLocked = false;
      updateLockButtonUI();
      updateEditButtonStates();
      if (typeof initRealtimeSync === "function") {
        console.log("[Main] Re-initializing realtime sync with password");
        initRealtimeSync(projectId, password).catch((error) => {
          console.error("[Main] Failed to re-initialize realtime sync:", error);
        });
      }
      alert("\uD3B8\uC9D1 \uBAA8\uB4DC\uAC00 \uD65C\uC131\uD654\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
    } catch (error) {
      alert(`\uC7A0\uAE08 \uD574\uC81C \uC2E4\uD328: ${error.message}`);
    }
  }
  function lockEditing() {
    isEditLocked = true;
    updateLockButtonUI();
    updateEditButtonStates();
  }
  function updateLockButtonUI() {
    const lockButton = document.getElementById("editLockToggleButton");
    if (!lockButton) return;
    const lockIcon = lockButton.querySelector(".lock-icon");
    const lockText = lockButton.querySelector(".lock-text");
    if (isEditLocked) {
      lockButton.classList.add("locked");
      lockButton.classList.remove("unlocked");
      if (lockIcon) lockIcon.textContent = "\u{1F512}";
      if (lockText) lockText.textContent = "\uC7A0\uAE08";
      lockButton.title = "\uD074\uB9AD\uD558\uC5EC \uD3B8\uC9D1 \uBAA8\uB4DC \uD65C\uC131\uD654";
    } else {
      lockButton.classList.remove("locked");
      lockButton.classList.add("unlocked");
      if (lockIcon) lockIcon.textContent = "\u{1F513}";
      if (lockText) lockText.textContent = "\uD574\uC81C\uB428";
      lockButton.title = "\uD074\uB9AD\uD558\uC5EC \uD3B8\uC9D1 \uBAA8\uB4DC \uBE44\uD65C\uC131\uD654";
    }
  }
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
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      console.log("[PWA] Service Worker is not supported in this browser");
      return;
    }
    const isProduction = window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";
    if (!isProduction) {
      console.log("[PWA] Service Worker registration skipped in development mode");
      return;
    }
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").then((registration) => {
        console.log("[PWA] Service Worker registered successfully:", registration.scope);
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              console.log("[PWA] New version available! Please refresh the page.");
              if (confirm("\uC0C8\uB85C\uC6B4 \uBC84\uC804\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uD398\uC774\uC9C0\uB97C \uC0C8\uB85C\uACE0\uCE68\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?")) {
                window.location.reload();
              }
            }
          });
        });
        setInterval(() => {
          registration.update();
        }, 60 * 60 * 1e3);
      }).catch((error) => {
        console.error("[PWA] Service Worker registration failed:", error);
      });
      navigator.serviceWorker.addEventListener("message", (event) => {
        console.log("[PWA] Message from Service Worker:", event.data);
      });
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        console.log("[PWA] Service Worker controller changed");
      });
    });
  }
  document.addEventListener("DOMContentLoaded", initializeApp);
})();
//# sourceMappingURL=app.bundle.js.map
