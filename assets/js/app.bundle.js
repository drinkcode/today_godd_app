(() => {
  // ts/_bundle_entry.ts
  var DAY_WIDTH = 40;
  var ROW_HEIGHT = 40;
  var INDENT_WIDTH = 20;
  var renderGanttCallCount = 0;
  var isRenderingGantt = false;
  var currentTimelineStartDate = /* @__PURE__ */ new Date("2025-03-01");
  var currentTimelineEndDate = /* @__PURE__ */ new Date("2025-04-30");
  var selectedTaskId = null;
  var datesInRange = [];
  var taskNameOutsideBar = true;
  var useGroupColorForChildTasks = true;
  var isBaselineMode = false;
  var baselinePosition = null;
  var baselineTaskId = null;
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
    return flatList.filter((task) => {
      if (uniqueIds.has(task.id)) return false;
      uniqueIds.add(task.id);
      return true;
    });
  }
  function calculateGroupDates(groupId, allTasks) {
    const childTasks = allTasks.filter(
      (task) => task.parentId === groupId && !task.isGroup && task.start && task.end
    );
    if (childTasks.length === 0) {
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
  function selectTask(taskId) {
    document.querySelectorAll(".task-item.selected, .task-bar.selected").forEach((el) => {
      el.classList.remove("selected");
    });
    selectedTaskId = taskId;
    if (selectedTaskId) {
      const taskItem = document.querySelector(`.task-item[data-task-id="${selectedTaskId}"]`);
      const taskBar = document.querySelector(`.task-bar[data-task-id="${selectedTaskId}"]`);
      if (taskItem) taskItem.classList.add("selected");
      if (taskBar) taskBar.classList.add("selected");
    }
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
  async function deleteSelectedTask() {
    if (!selectedTaskId) return;
    const taskToDelete = tasks.find((t) => t.id === selectedTaskId);
    if (!taskToDelete) return;
    let confirmDelete = true;
    if (taskToDelete.isGroup) {
      const childTasksCount = tasks.filter((t) => t.parentId === selectedTaskId).length;
      if (childTasksCount > 0) {
        const confirmMessage = `"${taskToDelete.name}" \uADF8\uB8F9\uACFC \uD558\uC704 \uD56D\uBAA9 ${childTasksCount}\uAC1C\uAC00 \uBAA8\uB450 \uC0AD\uC81C\uB429\uB2C8\uB2E4. \uACC4\uC18D\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`;
        if (!confirm(confirmMessage)) {
          confirmDelete = false;
        }
      } else {
        if (!confirm(`"${taskToDelete.name}" \uADF8\uB8F9\uC744 \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`)) {
          confirmDelete = false;
        }
      }
    } else {
      if (!confirm(`"${taskToDelete.name}" \uC791\uC5C5\uC744 \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`)) {
        confirmDelete = false;
      }
    }
    if (!confirmDelete) return;
    try {
      const apiUrl = getApiBaseUrl();
      const response = await fetch(`${apiUrl}/items/${selectedTaskId}`, {
        method: "DELETE"
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete item: ${response.status} ${response.statusText}. Server: ${errorText}`);
      }
      const result = await response.json();
      alert(result.message || "Item deleted successfully.");
      if (typeof handleTaskDeletion === "function") {
        await handleTaskDeletion(selectedTaskId);
      }
      selectedTaskId = null;
      await loadTasksOrder();
      renderGantt();
      if (typeof broadcastTaskChange === "function") {
        broadcastTaskChange("deleted", taskToDelete.id);
      }
    } catch (error) {
      console.error("Error deleting item via API:", error);
      alert(`Error deleting item: ${error.message}`);
    }
  }
  function enableTaskSelection() {
    taskListPanel.querySelectorAll(".task-item:not(.task-group)").forEach((item) => {
      item.addEventListener("click", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("task-item-action-btn") && !mouseEvent.target.closest(".task-item-action-btn")) {
          const taskId = this.dataset.taskId || "";
          selectTask(taskId);
        }
      });
      item.addEventListener("dblclick", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("task-item-action-btn") && !mouseEvent.target.closest(".task-item-action-btn")) {
          const taskId = this.dataset.taskId || "";
          openEditTaskModal(taskId);
          mouseEvent.stopPropagation();
        }
      });
    });
    timelineGrid.querySelectorAll(".task-bar").forEach((bar) => {
      bar.addEventListener("click", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("task-bar-resizer")) {
          const taskId = this.dataset.taskId || "";
          selectTask(taskId);
          mouseEvent.stopPropagation();
        }
      });
      bar.addEventListener("dblclick", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("task-bar-resizer")) {
          const taskId = this.dataset.taskId || "";
          openEditTaskModal(taskId);
          mouseEvent.stopPropagation();
        }
      });
    });
    taskListPanel.querySelectorAll(".task-item.task-group").forEach((groupItem) => {
      groupItem.addEventListener("dblclick", function(e) {
        const mouseEvent = e;
        if (!mouseEvent.target || !mouseEvent.target.classList.contains("group-toggle") && !mouseEvent.target.closest(".group-toggle") && !mouseEvent.target.classList.contains("task-item-action-btn") && !mouseEvent.target.closest(".task-item-action-btn")) {
          const taskId = this.dataset.taskId || "";
          openEditTaskModal(taskId);
          mouseEvent.stopPropagation();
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
    selectTask(taskId);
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
      sanitize: false
      // HTML 태그 허용 (YouTube 임베드를 위해)
    });
  }
  function openEditTaskModal(taskId) {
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
    modalTitle.textContent = task.isGroup ? "\uADF8\uB8F9 \uD3B8\uC9D1" : "\uC791\uC5C5 \uD3B8\uC9D1";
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
    taskColorInput.oninput = function() {
      colorPreviewElement.style.backgroundColor = this.value;
    };
    modal.style.display = "flex";
    colorManager.renderColorPalette();
    const markdownToggleBtn = document.getElementById("markdownToggleBtn");
    const fullscreenToggleBtn = document.getElementById("fullscreenToggleBtn");
    const taskDescriptionPreview = document.getElementById("editTaskDescriptionPreview");
    if (markdownToggleBtn && taskDescriptionPreview && taskDescriptionTextarea) {
      initMarkdownToggle(taskDescriptionTextarea, taskDescriptionPreview, markdownToggleBtn);
      markdownToggleBtn.title = "\uB9C8\uD06C\uB2E4\uC6B4 \uBBF8\uB9AC\uBCF4\uAE30 (Ctrl+E)";
      const savedEditMode = localStorage.getItem("noteEditMode");
      if (savedEditMode === "preview" && currentMarkdownToggle) {
        currentMarkdownToggle();
      }
    }
    if (fullscreenToggleBtn && taskDescriptionTextarea) {
      initFullscreenToggle(taskDescriptionTextarea, fullscreenToggleBtn);
    }
    if (!isImageUploadInitialized) {
      const imageUploadBtn = document.getElementById("imageUploadBtn");
      const imageFileInput = document.getElementById("imageFileInput");
      const textareaWrapper = document.querySelector(".textarea-wrapper");
      if (imageUploadBtn && imageFileInput && textareaWrapper && taskDescriptionTextarea) {
        initImageUpload(taskDescriptionTextarea, imageUploadBtn, imageFileInput, textareaWrapper);
        isImageUploadInitialized = true;
      }
    }
  }
  async function closeEditTaskModal() {
    await saveTaskChanges();
    const modal = document.getElementById("taskEditModal");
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
    if (!taskToUpdate.isGroup) {
      taskToUpdate.start = taskStartDate;
      taskToUpdate.end = taskEndDate;
    }
    await saveTasksOrder();
    renderGantt();
    if (typeof syncTaskToCanvas === "function") {
      await syncTaskToCanvas(taskToUpdate);
    }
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
        sanitize: false
        // HTML 태그 허용 (YouTube 임베드를 위해)
      });
    }
    isMarkdownMode = false;
    textarea.style.display = "block";
    preview.style.display = "none";
    const toggleMarkdown = () => {
      isMarkdownMode = !isMarkdownMode;
      if (isMarkdownMode) {
        let contentWithYouTube = convertYouTubeLinks(textarea.value || "");
        let markdownHtml = window.marked.parse(contentWithYouTube);
        preview.innerHTML = markdownHtml;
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
          let markdownHtml = window.marked.parse(contentWithYouTube);
          originalPreview.innerHTML = markdownHtml;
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
    const scrollTop = timelineScrollable.scrollTop;
    const scrollHeight = timelineScrollable.clientHeight;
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
        selectTask(taskId);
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
        if (task.isGroup) {
          moveGroupAndChildren(task.id, daysDelta, tasks);
          updateAllGroupDates(tasks);
        } else {
          task.start = formatDate(newStartDate);
          task.end = formatDate(newEndDate);
          updateAllGroupDates(tasks);
        }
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
      selectTask(taskId);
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
      if (targetTaskId && targetPosition && targetTaskId !== originalTaskId) {
        const sourceIndex = tasksIdMap.get(originalTaskId);
        const targetIndex = tasksIdMap.get(targetTaskId);
        if (sourceIndex === void 0 || targetIndex === void 0) {
          cleanupTaskListDrag();
          return;
        }
        const movedTask = tasks.splice(sourceIndex, 1)[0];
        const targetTask = tasks[targetIndex];
        if (!targetTask) {
          tasks.splice(sourceIndex, 0, movedTask);
          cleanupTaskListDrag();
          return;
        }
        let insertIndex = targetIndex;
        if (targetPosition === "middle" && targetTask.isGroup) {
          movedTask.parentId = targetTaskId;
          insertIndex = targetIndex + 1;
        } else if (targetPosition === "top") {
          movedTask.parentId = targetTask.parentId;
          insertIndex = targetIndex;
        } else {
          movedTask.parentId = targetTask.parentId;
          insertIndex = targetIndex + 1;
        }
        tasks.splice(insertIndex, 0, movedTask);
        const startTime = performance.now();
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
    if (e.key === "Delete" && selectedTaskId) {
      await deleteSelectedTask();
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
      const timelineScrollable2 = document.getElementById("timelineScrollable");
      if (!timelineScrollable2) return;
      if (isDateInRange(today, currentTimelineStartDate, currentTimelineEndDate)) {
        const daysFromStart = dateDiffInDays(currentTimelineStartDate, today);
        const scrollPosition = daysFromStart * DAY_WIDTH;
        const timelinePanelWidth = document.getElementById("timelinePanel").clientWidth;
        const centeredScrollPosition = Math.max(0, scrollPosition - timelinePanelWidth / 2);
        timelineScrollable2.scrollLeft = centeredScrollPosition;
      } else {
        const closestDate = getClosestDateInRange(today, currentTimelineStartDate, currentTimelineEndDate);
        const daysFromStart = dateDiffInDays(currentTimelineStartDate, closestDate);
        const scrollPosition = daysFromStart * DAY_WIDTH;
        const timelinePanelWidth = document.getElementById("timelinePanel").clientWidth;
        const centeredScrollPosition = Math.max(0, scrollPosition - timelinePanelWidth / 2);
        timelineScrollable2.scrollLeft = centeredScrollPosition;
      }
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
    const convertFromDbNote = (dbNote) => {
      return {
        id: dbNote.id,
        taskId: dbNote.task_id,
        title: dbNote.title,
        content: dbNote.content,
        color: dbNote.color,
        bgColor: dbNote.bg_color,
        x: dbNote.x,
        y: dbNote.y,
        width: dbNote.width,
        height: dbNote.height,
        zIndex: dbNote.z_index,
        fontSize: dbNote.font_size,
        scrollOffset: dbNote.scroll_offset,
        isMarkdown: dbNote.is_markdown,
        tags: dbNote.tags || [],
        createdAt: dbNote.created_at,
        updatedAt: dbNote.updated_at
      };
    };
    const convertToDbNote = (note) => {
      return {
        id: note.id,
        task_id: note.taskId || note.id,
        title: note.title,
        content: note.content,
        color: note.color,
        bg_color: note.bgColor,
        x: note.x,
        y: note.y,
        width: note.width,
        height: note.height,
        z_index: note.zIndex,
        font_size: note.fontSize || 1,
        scroll_offset: note.scrollOffset || 0,
        is_markdown: note.isMarkdown || false,
        tags: note.tags || [],
        created_at: note.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      };
    };
    const convertFromDbElement = (dbElement) => {
      return {
        id: dbElement.id,
        type: dbElement.type,
        x: dbElement.x,
        y: dbElement.y,
        width: dbElement.width,
        height: dbElement.height,
        radius: dbElement.radius,
        text: dbElement.text,
        fontSize: dbElement.font_size,
        fontWeight: dbElement.font_weight,
        fontStyle: dbElement.font_style,
        textDecoration: dbElement.text_decoration,
        fill: dbElement.fill,
        stroke: dbElement.stroke,
        strokeWidth: dbElement.stroke_width,
        zIndex: dbElement.z_index,
        createdAt: dbElement.created_at,
        updatedAt: dbElement.updated_at
      };
    };
    const convertToDbElement = (element) => {
      return {
        id: element.id,
        type: element.type,
        x: element.x,
        y: element.y,
        width: element.width,
        height: element.height,
        radius: element.radius,
        text: element.text,
        font_size: element.fontSize || 14,
        font_weight: element.fontWeight || "normal",
        font_style: element.fontStyle || "normal",
        text_decoration: element.textDecoration || "none",
        fill: element.fill || "#000000",
        stroke: element.stroke,
        stroke_width: element.strokeWidth || 2,
        z_index: element.zIndex || 0,
        created_at: element.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      };
    };
    const convertFromDbConnection = (dbConn) => {
      return {
        id: dbConn.id,
        sourceId: dbConn.source_id,
        targetId: dbConn.target_id,
        type: dbConn.type,
        label: dbConn.label,
        createdAt: dbConn.created_at,
        updatedAt: dbConn.updated_at
      };
    };
    const convertToDbConnection = (conn) => {
      return {
        source_id: conn.sourceId,
        target_id: conn.targetId,
        type: conn.type || "relation",
        label: conn.label || null,
        created_at: conn.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      };
    };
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
      createProject: async (name, description, password, isPrivate = false) => {
        try {
          const response = await fetch(`${window.location.origin}/api/projects`, {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, description, password, isPrivate })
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
       * Canvas Notes 테이블에서 모든 노트 가져오기
       */
      getAllNotes: async () => {
        if (!currentProjectId) {
          console.warn("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
          return [];
        }
        try {
          const response = await fetch(`${baseUrl}/${currentProjectId}/notes`, {
            credentials: "include",
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          return data.map(convertFromDbNote);
        } catch (error) {
          console.error("\uB178\uD2B8 \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 노트 저장 또는 업데이트
       */
      saveNote: async (note) => {
        if (!currentProjectId) {
          throw new Error("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        }
        try {
          const dbNote = convertToDbNote(note);
          const response = await fetch(`${baseUrl}/${currentProjectId}/notes`, {
            credentials: "include",
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(dbNote)
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("\uB178\uD2B8 \uC800\uC7A5 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 노트 삭제
       */
      deleteNote: async (id) => {
        if (!currentProjectId) {
          throw new Error("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        }
        try {
          const response = await fetch(`${baseUrl}/${currentProjectId}/notes/${id}`, {
            credentials: "include",
            method: "DELETE",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("\uB178\uD2B8 \uC0AD\uC81C \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 모든 연결선 가져오기
       */
      getAllConnections: async () => {
        if (!currentProjectId) {
          console.warn("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
          return [];
        }
        try {
          const response = await fetch(`${baseUrl}/${currentProjectId}/connections`, {
            credentials: "include",
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          return data.map(convertFromDbConnection);
        } catch (error) {
          console.error("\uC5F0\uACB0\uC120 \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 연결선 저장
       */
      saveConnection: async (connection) => {
        if (!currentProjectId) {
          throw new Error("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        }
        try {
          const dbConnection = convertToDbConnection(connection);
          const response = await fetch(`${baseUrl}/${currentProjectId}/connections`, {
            credentials: "include",
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(dbConnection)
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("\uC5F0\uACB0\uC120 \uC800\uC7A5 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 연결선 삭제
       */
      deleteConnection: async (sourceId, targetId) => {
        if (!currentProjectId) {
          throw new Error("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        }
        try {
          const response = await fetch(`${baseUrl}/${currentProjectId}/connections/${sourceId}/${targetId}`, {
            credentials: "include",
            method: "DELETE",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("\uC5F0\uACB0\uC120 \uC0AD\uC81C \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * Canvas 상태 저장
       */
      saveCanvasState: async (state) => {
        if (!currentProjectId) {
          throw new Error("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        }
        try {
          const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-state`, {
            credentials: "include",
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              id: "default",
              zoom: state.zoom,
              pan_x: state.panX,
              pan_y: state.panY,
              last_modified: (/* @__PURE__ */ new Date()).toISOString()
            })
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("Canvas \uC0C1\uD0DC \uC800\uC7A5 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * Canvas 상태 로드
       */
      loadCanvasState: async () => {
        if (!currentProjectId) {
          console.warn("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
          return null;
        }
        try {
          const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-state/default`, {
            credentials: "include",
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            if (response.status === 404) {
              return null;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          return {
            zoom: data.zoom,
            panX: data.pan_x,
            panY: data.pan_y,
            lastModified: data.last_modified
          };
        } catch (error) {
          console.error("Canvas \uC0C1\uD0DC \uB85C\uB4DC \uC2E4\uD328:", error);
          return null;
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
       * 모든 Canvas 요소 가져오기
       */
      getAllCanvasElements: async () => {
        if (!currentProjectId) {
          console.warn("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
          return [];
        }
        try {
          const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-elements`, {
            credentials: "include",
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          return data.map((element) => convertFromDbElement(element));
        } catch (error) {
          console.error("Canvas \uC694\uC18C \uB85C\uB4DC \uC2E4\uD328:", error);
          return [];
        }
      },
      /**
       * Canvas 요소 저장
       */
      saveCanvasElement: async (element) => {
        if (!currentProjectId) {
          throw new Error("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        }
        try {
          const dbElement = convertToDbElement(element);
          const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-elements`, {
            credentials: "include",
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(dbElement)
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("Canvas \uC694\uC18C \uC800\uC7A5 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * Canvas 요소 업데이트
       */
      updateCanvasElement: async (element) => {
        if (!currentProjectId) {
          throw new Error("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        }
        try {
          const dbElement = convertToDbElement(element);
          const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-elements/${element.id}`, {
            credentials: "include",
            method: "PUT",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(dbElement)
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("Canvas \uC694\uC18C \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * Canvas 요소 삭제
       */
      deleteCanvasElement: async (elementId) => {
        if (!currentProjectId) {
          throw new Error("\uD504\uB85C\uC81D\uD2B8\uAC00 \uC120\uD0DD\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        }
        try {
          const response = await fetch(`${baseUrl}/${currentProjectId}/canvas-elements/${elementId}`, {
            credentials: "include",
            method: "DELETE",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("Canvas \uC694\uC18C \uC0AD\uC81C \uC2E4\uD328:", error);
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
      projectButton.style.cssText = "margin-left: 10px;";
      projectButton.onclick = () => showProjectModal();
      header.appendChild(projectButton);
      const projectDisplay = document.createElement("span");
      projectDisplay.id = "current-project-display";
      projectDisplay.style.cssText = "margin-left: 10px; font-weight: bold;";
      header.appendChild(projectDisplay);
      updateProjectDisplay();
    };
    const updateProjectDisplay = () => {
      const display = document.getElementById("current-project-display");
      if (!display) return;
      const currentProjectId = window.postgresApi.getCurrentProject();
      if (currentProjectId) {
        const project = currentProjects.find((p) => p.id === currentProjectId);
        display.textContent = project ? `${project.name}` : "\uD504\uB85C\uC81D\uD2B8 \uBBF8\uC120\uD0DD";
      } else {
        display.textContent = "\uD504\uB85C\uC81D\uD2B8 \uBBF8\uC120\uD0DD";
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
      modalContent.innerHTML = `
            <h2>\uD504\uB85C\uC81D\uD2B8 \uC120\uD0DD</h2>
            <div class="tabs">
                <button class="tab-btn active" data-tab="select">\uAE30\uC874 \uD504\uB85C\uC81D\uD2B8</button>
                <button class="tab-btn" data-tab="create">\uC0C8 \uD504\uB85C\uC81D\uD2B8</button>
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
                    <div class="form-group">
                        <label for="project-password">
                            \uBE44\uBC00\uBC88\uD638 (\uC120\uD0DD\uC0AC\uD56D)
                            <span style="
                                display: inline-block;
                                margin-left: 8px;
                                padding: 2px 8px;
                                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                                color: white;
                                font-size: 11px;
                                font-weight: 600;
                                border-radius: 12px;
                                text-transform: uppercase;
                                letter-spacing: 0.5px;
                            ">Premium</span>
                        </label>
                        <div style="position: relative;">
                            <input type="password" id="project-password" placeholder="\uD504\uB85C\uC81D\uD2B8 \uBCF4\uD638\uB97C \uC704\uD55C \uBE44\uBC00\uBC88\uD638" style="padding-right: 40px;">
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
                                    <!-- \uB208 \uAC10\uAE34 \uC544\uC774\uCF58 (\uAE30\uBCF8) -->
                                    <path d="M10 4.5C5 4.5 1 10 1 10s4 5.5 9 5.5 9-5.5 9-5.5-4-5.5-9-5.5zm0 9a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/>
                                    <path d="M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>
                                    <path d="M2 2l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                                </svg>
                            </button>
                        </div>
                        <div style="
                            margin-top: 8px;
                            padding: 12px;
                            background: linear-gradient(135deg, #667eea15 0%, #764ba215 100%);
                            border-left: 3px solid #667eea;
                            border-radius: 4px;
                        ">
                            <div style="display: flex; align-items: start; gap: 8px;">
                                <svg width="18" height="18" viewBox="0 0 20 20" fill="#667eea" style="flex-shrink: 0; margin-top: 1px;">
                                    <path d="M10 0C4.48 0 0 4.48 0 10s4.48 10 10 10 10-4.48 10-10S15.52 0 10 0zm1 15H9v-2h2v2zm0-4H9V5h2v6z"/>
                                </svg>
                                <div style="font-size: 13px; line-height: 1.5; color: #4a5568;">
                                    <strong style="color: #667eea; font-weight: 600;">\u{1F510} \uD504\uB9AC\uBBF8\uC5C4 \uBCF4\uC548 \uAE30\uB2A5</strong>
                                    <p style="margin: 4px 0 0 0; color: #666;">
                                        \uBE44\uBC00\uBC88\uD638\uB97C \uC124\uC815\uD558\uBA74 \uD504\uB85C\uC81D\uD2B8\uAC00 \uC548\uC804\uD558\uAC8C \uBCF4\uD638\uB429\uB2C8\uB2E4.
                                        <span style="color: #667eea; font-weight: 500;">\uACE0\uAE09 \uC554\uD638\uD654 \uBC0F \uBCF4\uC548 \uC2A4\uD1A0\uB9AC\uC9C0</span> \uBE44\uC6A9\uC774 \uBC1C\uC0DD\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>
                            <input type="checkbox" id="project-private">
                            \uBE44\uACF5\uAC1C \uD504\uB85C\uC81D\uD2B8 (\uBAA9\uB85D\uC5D0\uC11C \uC228\uAE40)
                        </label>
                        <small style="display: block; margin-top: 5px; color: #666;">
                            \uCCB4\uD06C\uD558\uC9C0 \uC54A\uC73C\uBA74 \uD504\uB85C\uC81D\uD2B8 \uBAA9\uB85D\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4.
                        </small>
                    </div>
                    <button type="submit" class="btn btn-primary">\uD504\uB85C\uC81D\uD2B8 \uC0DD\uC131</button>
                </form>
            </div>
        `;
      modalElement.appendChild(modalContent);
      document.body.appendChild(modalElement);
      addStyles();
      setupModalEventListeners();
      await loadProjectList();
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
          let recentProjects = JSON.parse(localStorage.getItem("recentProjects") || "[]");
          recentProjects = [projectId, ...recentProjects.filter((id) => id !== projectId)].slice(0, 5);
          localStorage.setItem("recentProjects", JSON.stringify(recentProjects));
          if (modalElement) {
            modalElement.remove();
            modalElement = null;
          }
          updateProjectDisplay();
          if (!skipUrlUpdate) {
            const newUrl = `${window.location.origin}/?project=${projectId}`;
            window.history.pushState({ projectId }, "", newUrl);
          }
          await loadTasksOrder();
          renderGantt();
        }
      } catch (error) {
        if (error.message.includes("\uBE44\uBC00\uBC88\uD638")) {
          const password = await showPasswordModal(projectId);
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
                  const newUrl = `${window.location.origin}/?project=${projectId}`;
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
      const privateCheckbox = document.getElementById("project-private");
      if (!nameInput.value.trim()) {
        alert("\uD504\uB85C\uC81D\uD2B8 \uC774\uB984\uC744 \uC785\uB825\uD574\uC8FC\uC138\uC694.");
        return;
      }
      try {
        const result = await window.postgresApi.createProject(
          nameInput.value.trim(),
          descInput.value.trim() || void 0,
          passwordInput.value || void 0,
          privateCheckbox.checked
          // isPrivate로 전달
        );
        if (result.success) {
          const accessUrl = result.accessUrl || `${window.location.origin}/?project=${result.project.id}`;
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
    const showPasswordModal = async (projectId) => {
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
        `;
      document.head.appendChild(style);
    };
    const init = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const projectIdFromUrl = urlParams.get("project");
      if (projectIdFromUrl) {
        selectProjectFromUrl(projectIdFromUrl);
      } else {
        showProjectModal();
      }
      addProjectSwitchButton();
      window.addEventListener("popstate", () => {
        const urlParams2 = new URLSearchParams(window.location.search);
        const projectId = urlParams2.get("project");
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
  var createCanvasStorage = () => {
    const baseUrl = "/api/postgres";
    let initialized = false;
    let cache = {};
    const cacheTimeout = 5e3;
    let pendingSaves = {};
    let saveDebounceTimer = null;
    let apiCallCount = 0;
    const debouncedSave = () => {
      if (saveDebounceTimer !== null) {
        clearTimeout(saveDebounceTimer);
      }
      console.log("[Save] \uC800\uC7A5 \uC791\uC5C5 \uB300\uAE30 \uC911... (300ms \uB514\uBC14\uC6B4\uC2A4)");
      saveDebounceTimer = window.setTimeout(async () => {
        try {
          await canvasStorageInstance.initDB();
          const { notes, connections, state } = pendingSaves;
          if (!notes || !connections || !state) {
            console.warn("[Save] \uC800\uC7A5\uD560 \uB370\uC774\uD130\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.");
            return;
          }
          apiCallCount += 3;
          console.log(`[API Batch Save #${apiCallCount - 2}, #${apiCallCount - 1}, #${apiCallCount}] \uBCD1\uB82C \uC800\uC7A5 \uC2DC\uC791`);
          const notesPayload = notes.map((note) => ({
            id: note.id,
            task_id: note.taskId || note.id,
            title: note.title,
            content: note.content,
            color: note.color,
            bg_color: note.bgColor,
            x: note.x,
            y: note.y,
            width: note.width,
            height: note.height,
            z_index: note.zIndex,
            font_size: note.fontSize || 1,
            scroll_offset: note.scrollOffset || 0,
            is_markdown: note.isMarkdown || false,
            tags: note.tags || [],
            created_at: note.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
            updated_at: (/* @__PURE__ */ new Date()).toISOString()
          }));
          const connectionsPayload = connections.map((conn) => ({
            source_id: conn.sourceId,
            target_id: conn.targetId,
            type: conn.type || "relation",
            label: conn.label || null,
            created_at: conn.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
            updated_at: (/* @__PURE__ */ new Date()).toISOString()
          }));
          const statePayload = {
            id: "default",
            zoom: state.zoom,
            pan_x: state.panX,
            pan_y: state.panY,
            last_modified: (/* @__PURE__ */ new Date()).toISOString()
          };
          await Promise.all([
            fetch(`${baseUrl}/notes/batch`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(notesPayload)
            }),
            fetch(`${baseUrl}/connections/batch`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(connectionsPayload)
            }),
            fetch(`${baseUrl}/canvas-state`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(statePayload)
            })
          ]);
          console.log("[Save] Canvas \uB370\uC774\uD130 \uC800\uC7A5 \uC644\uB8CC");
          pendingSaves = {};
          if (typeof notifyCanvasUpdate === "function") {
            notifyCanvasUpdate();
          }
        } catch (error) {
          console.error("[Save] Canvas \uB370\uC774\uD130 \uC800\uC7A5 \uC2E4\uD328:", error);
          canvasStorageInstance.invalidateCache();
          throw error;
        }
      }, 300);
    };
    const canvasStorageInstance = {
      /**
       * 데이터베이스 초기화
       */
      initDB: async () => {
        if (initialized) {
          return;
        }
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
          const result = await response.json();
          console.log("PostgreSQL \uD14C\uC774\uBE14 \uCD08\uAE30\uD654:", result.message);
          initialized = true;
        } catch (error) {
          console.error("\uB370\uC774\uD130\uBCA0\uC774\uC2A4 \uCD08\uAE30\uD654 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 노트 저장
       */
      saveNote: async (note) => {
        try {
          await canvasStorageInstance.initDB();
          const dbNote = {
            id: note.id,
            task_id: note.taskId || note.id,
            title: note.title,
            content: note.content,
            color: note.color,
            bg_color: note.bgColor,
            x: note.x,
            y: note.y,
            width: note.width,
            height: note.height,
            z_index: note.zIndex,
            font_size: note.fontSize || 1,
            scroll_offset: note.scrollOffset || 0,
            is_markdown: note.isMarkdown || false,
            tags: note.tags || [],
            created_at: note.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
            updated_at: (/* @__PURE__ */ new Date()).toISOString()
          };
          const response = await fetch(`${baseUrl}/notes`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(dbNote)
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("\uB178\uD2B8 \uC800\uC7A5 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 노트 삭제
       */
      deleteNote: async (id) => {
        try {
          await canvasStorageInstance.initDB();
          const response = await fetch(`${baseUrl}/notes/${id}`, {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("\uB178\uD2B8 \uC0AD\uC81C \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 모든 노트 가져오기
       */
      getAllNotes: async () => {
        if (cache.notes && Date.now() - cache.notes.timestamp < cacheTimeout) {
          console.log("[Cache] \uB178\uD2B8 \uB370\uC774\uD130 \uCE90\uC2DC\uC5D0\uC11C \uBC18\uD658");
          return cache.notes.data;
        }
        try {
          await canvasStorageInstance.initDB();
          apiCallCount++;
          console.log(`[API Call #${apiCallCount}] GET /api/postgres/notes`);
          const response = await fetch(`${baseUrl}/notes`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          const notes = data.map((dbNote) => ({
            id: dbNote.id,
            taskId: dbNote.task_id,
            title: dbNote.title,
            content: dbNote.content,
            color: dbNote.color,
            bgColor: dbNote.bg_color,
            x: dbNote.x,
            y: dbNote.y,
            width: dbNote.width,
            height: dbNote.height,
            zIndex: dbNote.z_index,
            fontSize: dbNote.font_size,
            scrollOffset: dbNote.scroll_offset,
            isMarkdown: dbNote.is_markdown,
            tags: dbNote.tags || [],
            createdAt: dbNote.created_at,
            updatedAt: dbNote.updated_at
          }));
          cache.notes = { data: notes, timestamp: Date.now() };
          return notes;
        } catch (error) {
          console.error("\uB178\uD2B8 \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
          return [];
        }
      },
      /**
       * 연결선 저장
       */
      saveConnection: async (connection) => {
        try {
          await canvasStorageInstance.initDB();
          const dbConnection = {
            source_id: connection.sourceId,
            target_id: connection.targetId,
            type: connection.type || "relation",
            label: connection.label || null,
            created_at: connection.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
            updated_at: (/* @__PURE__ */ new Date()).toISOString()
          };
          const response = await fetch(`${baseUrl}/connections`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(dbConnection)
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("\uC5F0\uACB0\uC120 \uC800\uC7A5 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 연결선 삭제
       */
      deleteConnection: async (sourceId, targetId) => {
        try {
          await canvasStorageInstance.initDB();
          const response = await fetch(`${baseUrl}/connections/${sourceId}/${targetId}`, {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("\uC5F0\uACB0\uC120 \uC0AD\uC81C \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 모든 연결선 가져오기
       */
      getAllConnections: async () => {
        if (cache.connections && Date.now() - cache.connections.timestamp < cacheTimeout) {
          console.log("[Cache] \uC5F0\uACB0\uC120 \uB370\uC774\uD130 \uCE90\uC2DC\uC5D0\uC11C \uBC18\uD658");
          return cache.connections.data;
        }
        try {
          await canvasStorageInstance.initDB();
          apiCallCount++;
          console.log(`[API Call #${apiCallCount}] GET /api/postgres/connections`);
          const response = await fetch(`${baseUrl}/connections`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          const connections = data.map((dbConn) => ({
            id: dbConn.id,
            sourceId: dbConn.source_id,
            targetId: dbConn.target_id,
            type: dbConn.type,
            label: dbConn.label,
            createdAt: dbConn.created_at,
            updatedAt: dbConn.updated_at
          }));
          cache.connections = { data: connections, timestamp: Date.now() };
          return connections;
        } catch (error) {
          console.error("\uC5F0\uACB0\uC120 \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
          return [];
        }
      },
      /**
       * Canvas 상태 저장
       */
      saveCanvasState: async (state) => {
        try {
          await canvasStorageInstance.initDB();
          const dbState = {
            id: "default",
            zoom: state.zoom,
            pan_x: state.panX,
            pan_y: state.panY,
            last_modified: (/* @__PURE__ */ new Date()).toISOString()
          };
          const response = await fetch(`${baseUrl}/canvas-state`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(dbState)
          });
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } catch (error) {
          console.error("Canvas \uC0C1\uD0DC \uC800\uC7A5 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * Canvas 상태 로드
       */
      loadCanvasState: async () => {
        if (cache.state && Date.now() - cache.state.timestamp < cacheTimeout) {
          console.log("[Cache] Canvas \uC0C1\uD0DC \uCE90\uC2DC\uC5D0\uC11C \uBC18\uD658");
          return cache.state.data;
        }
        try {
          await canvasStorageInstance.initDB();
          apiCallCount++;
          console.log(`[API Call #${apiCallCount}] GET /api/postgres/canvas-state/default`);
          const response = await fetch(`${baseUrl}/canvas-state/default`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json"
            }
          });
          if (!response.ok) {
            if (response.status === 404) {
              cache.state = { data: null, timestamp: Date.now() };
              return null;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          const state = {
            zoom: data.zoom,
            panX: data.pan_x,
            panY: data.pan_y,
            lastModified: data.last_modified
          };
          cache.state = { data: state, timestamp: Date.now() };
          return state;
        } catch (error) {
          console.error("Canvas \uC0C1\uD0DC \uB85C\uB4DC \uC2E4\uD328:", error);
          return null;
        }
      },
      /**
       * 전체 Canvas 데이터 저장 (디바운스 적용)
       */
      saveAllCanvasData: async (notes, connections, state) => {
        pendingSaves.notes = notes;
        pendingSaves.connections = connections;
        pendingSaves.state = state;
        cache.notes = { data: notes, timestamp: Date.now() };
        cache.connections = { data: connections, timestamp: Date.now() };
        cache.state = { data: state, timestamp: Date.now() };
        debouncedSave();
      },
      /**
       * 전체 Canvas 데이터 로드
       */
      loadAllCanvasData: async () => {
        if (cache.allData && Date.now() - cache.allData.timestamp < cacheTimeout) {
          console.log("[Cache] \uC804\uCCB4 Canvas \uB370\uC774\uD130 \uCE90\uC2DC\uC5D0\uC11C \uBC18\uD658");
          return cache.allData.data;
        }
        try {
          await canvasStorageInstance.initDB();
          console.log("[Load] Canvas \uB370\uC774\uD130 \uB85C\uB4DC \uC2DC\uC791");
          const [notes, connections, state] = await Promise.all([
            canvasStorageInstance.getAllNotes(),
            canvasStorageInstance.getAllConnections(),
            canvasStorageInstance.loadCanvasState()
          ]);
          const result = { notes, connections, state };
          console.log("[Load] Canvas \uB370\uC774\uD130 \uB85C\uB4DC \uC644\uB8CC:", {
            notesCount: notes.length,
            connectionsCount: connections.length,
            hasState: !!state,
            totalApiCalls: apiCallCount
          });
          cache.allData = { data: result, timestamp: Date.now() };
          return result;
        } catch (error) {
          console.error("[Load] Canvas \uB370\uC774\uD130 \uB85C\uB4DC \uC2E4\uD328:", error);
          return { notes: [], connections: [], state: null };
        }
      },
      /**
       * JSON으로 내보내기
       */
      exportToJSON: async () => {
        const data = await canvasStorageInstance.loadAllCanvasData();
        return JSON.stringify(data, null, 2);
      },
      /**
       * JSON에서 가져오기
       */
      importFromJSON: async (json) => {
        try {
          const data = JSON.parse(json);
          if (!data.notes || !Array.isArray(data.notes)) {
            throw new Error("Invalid JSON: notes array missing");
          }
          if (!data.connections || !Array.isArray(data.connections)) {
            throw new Error("Invalid JSON: connections array missing");
          }
          const existingNotes = await canvasStorageInstance.getAllNotes();
          for (const note of existingNotes) {
            await canvasStorageInstance.deleteNote(note.id);
          }
          const existingConnections = await canvasStorageInstance.getAllConnections();
          for (const conn of existingConnections) {
            await canvasStorageInstance.deleteConnection(conn.sourceId, conn.targetId);
          }
          await canvasStorageInstance.saveAllCanvasData(
            data.notes,
            data.connections,
            data.state || { zoom: 1, panX: 0, panY: 0 }
          );
          console.log("JSON \uAC00\uC838\uC624\uAE30 \uC644\uB8CC");
        } catch (error) {
          console.error("JSON \uAC00\uC838\uC624\uAE30 \uC2E4\uD328:", error);
          throw error;
        }
      },
      /**
       * 캐시 무효화
       */
      invalidateCache: () => {
        console.log("[Cache] \uCE90\uC2DC \uBB34\uD6A8\uD654");
        cache = {};
      },
      /**
       * 캐시 강제 새로고침
       */
      refreshCache: async () => {
        console.log("[Cache] \uCE90\uC2DC \uAC15\uC81C \uC0C8\uB85C\uACE0\uCE68");
        canvasStorageInstance.invalidateCache();
        await canvasStorageInstance.loadAllCanvasData();
      },
      /**
       * API 호출 통계 초기화
       */
      resetApiCallCount: () => {
        console.log(`[Stats] \uCD1D API \uD638\uCD9C \uD69F\uC218: ${apiCallCount}`);
        apiCallCount = 0;
      }
    };
    return canvasStorageInstance;
  };
  var canvasStorage = createCanvasStorage();
  if (typeof window !== "undefined") {
    window.canvasStorage = canvasStorage;
  }
  var currentView = "gantt";
  var canvasNotes = [];
  var canvasConnections = [];
  var canvasElements = [];
  var canvasZoom = 1;
  var canvasPanX = 0;
  var canvasPanY = 0;
  var isDragging = false;
  var selectedNote = null;
  var isConnecting = false;
  var connectionSource = null;
  var isResizing = false;
  var resizeStartX = 0;
  var resizeStartY = 0;
  var isPanning = false;
  var panStartX = 0;
  var panStartY = 0;
  var isSpacePressed = false;
  var saveStateTimeout = null;
  var isCanvasInitialized = false;
  async function switchView(view) {
    const ganttContainer = document.getElementById("ganttContainer");
    const canvasContainer = document.getElementById("canvasContainer");
    const viewToggleButton = document.getElementById("viewToggleButton");
    const viewToggleButton2 = document.getElementById("viewToggleButton2");
    const ganttControlsPanel = document.getElementById("ganttControlsPanel");
    const canvasControlsPanel = document.getElementById("canvasControlsPanel");
    if (!ganttContainer || !canvasContainer || !viewToggleButton) return;
    currentView = view;
    if (view === "gantt") {
      ganttContainer.style.display = "flex";
      canvasContainer.style.display = "none";
      viewToggleButton.textContent = "Canvas \uBCF4\uAE30";
      if (ganttControlsPanel) ganttControlsPanel.style.display = "block";
      if (canvasControlsPanel) canvasControlsPanel.style.display = "none";
    } else {
      ganttContainer.style.display = "none";
      canvasContainer.style.display = "flex";
      viewToggleButton.textContent = "Gantt \uBCF4\uAE30";
      if (ganttControlsPanel) ganttControlsPanel.style.display = "none";
      if (canvasControlsPanel) canvasControlsPanel.style.display = "block";
      await initializeCanvas();
      renderCanvas();
    }
  }
  function initializeViewToggle() {
    const viewToggleButton = document.getElementById("viewToggleButton");
    const viewToggleButton2 = document.getElementById("viewToggleButton2");
    if (viewToggleButton) {
      viewToggleButton.addEventListener("click", () => {
        switchView(currentView === "gantt" ? "canvas" : "gantt");
      });
    }
    if (viewToggleButton2) {
      viewToggleButton2.addEventListener("click", () => {
        switchView("gantt");
      });
    }
    initializeCanvasToolbar();
  }
  function initializeCanvasToolbar() {
    const canvasTextBtn = document.getElementById("canvasTextBtn");
    const canvasShapeBtn = document.getElementById("canvasShapeBtn");
    const canvasBoldBtn = document.getElementById("canvasBoldBtn");
    const canvasItalicBtn = document.getElementById("canvasItalicBtn");
    const canvasUnderlineBtn = document.getElementById("canvasUnderlineBtn");
    const canvasFontSize = document.getElementById("canvasFontSize");
    const canvasTextColor = document.getElementById("canvasTextColor");
    if (canvasTextBtn) {
      canvasTextBtn.addEventListener("click", () => {
        addCanvasText();
      });
    }
    if (canvasShapeBtn) {
      canvasShapeBtn.addEventListener("click", () => {
        addCanvasShape();
      });
    }
    if (canvasBoldBtn) {
      canvasBoldBtn.addEventListener("click", async () => {
        await toggleTextStyle("bold");
      });
    }
    if (canvasItalicBtn) {
      canvasItalicBtn.addEventListener("click", async () => {
        await toggleTextStyle("italic");
      });
    }
    if (canvasUnderlineBtn) {
      canvasUnderlineBtn.addEventListener("click", async () => {
        await toggleTextStyle("underline");
      });
    }
    if (canvasFontSize) {
      canvasFontSize.addEventListener("change", async (e) => {
        await updateSelectedTextSize(e.target.value);
      });
    }
    if (canvasTextColor) {
      canvasTextColor.addEventListener("change", async (e) => {
        await updateSelectedTextColor(e.target.value);
      });
    }
  }
  async function initializeCanvas() {
    const canvasSvg = document.getElementById("canvasSvg");
    const canvasViewport = document.getElementById("canvasViewport");
    if (!canvasSvg || !canvasViewport) return;
    if (isCanvasInitialized) {
      await loadCanvasData();
      return;
    }
    try {
      await canvasStorage.initDB();
      console.log("Canvas IndexedDB \uCD08\uAE30\uD654 \uC131\uACF5");
    } catch (error) {
      console.error("Canvas IndexedDB \uCD08\uAE30\uD654 \uC2E4\uD328:", error);
    }
    setupCanvasEventListeners();
    await loadCanvasData();
    await loadCanvasElements();
    isCanvasInitialized = true;
  }
  async function loadCanvasData() {
    try {
      const data = await canvasStorage.loadAllCanvasData();
      if (data.notes.length > 0 || data.connections.length > 0) {
        canvasNotes = data.notes;
        canvasConnections = data.connections;
        if (data.state) {
          canvasZoom = data.state.zoom;
          canvasPanX = data.state.panX;
          canvasPanY = data.state.panY;
        }
        console.log(`Canvas \uB370\uC774\uD130 \uB85C\uB4DC: ${data.notes.length}\uAC1C \uB178\uD2B8, ${data.connections.length}\uAC1C \uC5F0\uACB0`);
      } else {
        canvasNotes = [];
        canvasConnections = [];
      }
    } catch (error) {
      console.error("Canvas \uB370\uC774\uD130 \uB85C\uB4DC \uC2E4\uD328:", error);
      alert("Canvas \uB370\uC774\uD130 \uB85C\uB4DC\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uD398\uC774\uC9C0\uB97C \uC0C8\uB85C\uACE0\uCE68\uD558\uAC70\uB098 \uAD00\uB9AC\uC790\uC5D0\uAC8C \uBB38\uC758\uD558\uC138\uC694.");
    }
  }
  function renderCanvas() {
    const canvasContent = document.getElementById("canvasContent");
    if (!canvasContent) return;
    const notesToRemove = canvasContent.querySelectorAll(".canvas-note");
    const connectionsToRemove = canvasContent.querySelectorAll(".canvas-connection");
    notesToRemove.forEach((el) => el.remove());
    connectionsToRemove.forEach((el) => el.remove());
    const defs = document.querySelector("#canvasSvg defs");
    if (defs) {
      const clipPaths = defs.querySelectorAll('clipPath[id^="clip-"]');
      clipPaths.forEach((clipPath) => clipPath.remove());
    }
    canvasConnections.forEach((connection) => {
      renderConnection(connection);
    });
    canvasNotes.forEach((note) => {
      renderNote(note);
    });
    if (canvasContent.querySelectorAll("[data-element-id]").length === 0) {
      renderAllCanvasElements();
    }
    applyCanvasTransform(false);
  }
  function renderNote(note) {
    const canvasContent = document.getElementById("canvasContent");
    if (!canvasContent) return;
    const noteGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    noteGroup.setAttribute("class", "canvas-note");
    noteGroup.setAttribute("data-note-id", note.id);
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("class", "canvas-note-rect");
    rect.setAttribute("x", note.x.toString());
    rect.setAttribute("y", note.y.toString());
    rect.setAttribute("width", note.width.toString());
    rect.setAttribute("height", note.height.toString());
    const titleText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    titleText.setAttribute("class", "canvas-note-text");
    titleText.setAttribute("x", (note.x + note.width / 2).toString());
    titleText.setAttribute("y", (note.y + note.height + 60).toString());
    titleText.setAttribute("text-anchor", "middle");
    const baseFontSize = 14;
    const widthRatio = note.width / 200;
    const fontSize = Math.max(12, Math.min(24, baseFontSize * widthRatio));
    titleText.setAttribute("font-size", fontSize.toString());
    titleText.textContent = note.title;
    const clipPath = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
    const clipId = `clip-${note.id}-${Date.now()}`;
    clipPath.id = clipId;
    const clipRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    clipRect.setAttribute("x", (note.x + 8).toString());
    clipRect.setAttribute("y", (note.y + 8).toString());
    clipRect.setAttribute("width", (note.width - 16).toString());
    clipRect.setAttribute("height", (note.height - 16).toString());
    clipPath.appendChild(clipRect);
    let defs = document.querySelector("#canvasSvg defs");
    if (!defs) {
      defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      document.getElementById("canvasSvg")?.appendChild(defs);
    }
    defs.appendChild(clipPath);
    const contentGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    contentGroup.setAttribute("clip-path", `url(#${clipId})`);
    const scrollOffset = note.scrollOffset || 0;
    const contentLines = note.content.split("\n");
    const lineHeight = 16;
    const padding = 12;
    const topPadding = 18;
    renderMarkdownContent(contentLines, contentGroup, note, topPadding, lineHeight, padding, scrollOffset);
    const deleteGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    deleteGroup.setAttribute("class", "canvas-note-delete");
    deleteGroup.setAttribute("data-action", "delete");
    const deleteHitArea = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    deleteHitArea.setAttribute("x", (note.x + note.width - 20).toString());
    deleteHitArea.setAttribute("y", note.y.toString());
    deleteHitArea.setAttribute("width", "20");
    deleteHitArea.setAttribute("height", "20");
    deleteHitArea.setAttribute("fill", "transparent");
    deleteHitArea.setAttribute("cursor", "pointer");
    const deleteCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    deleteCircle.setAttribute("class", "canvas-note-delete-circle");
    deleteCircle.setAttribute("cx", (note.x + note.width - 10).toString());
    deleteCircle.setAttribute("cy", (note.y + 10).toString());
    deleteCircle.setAttribute("r", "8");
    const deleteX = document.createElementNS("http://www.w3.org/2000/svg", "text");
    deleteX.setAttribute("class", "canvas-note-delete-x");
    deleteX.setAttribute("x", (note.x + note.width - 10).toString());
    deleteX.setAttribute("y", (note.y + 10).toString());
    deleteX.textContent = "\xD7";
    deleteGroup.appendChild(deleteHitArea);
    deleteGroup.appendChild(deleteCircle);
    deleteGroup.appendChild(deleteX);
    const resizeHandle = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    resizeHandle.setAttribute("class", "canvas-note-resize-handle");
    resizeHandle.setAttribute("x", (note.x + note.width - 8).toString());
    resizeHandle.setAttribute("y", (note.y + note.height - 8).toString());
    resizeHandle.setAttribute("width", "8");
    resizeHandle.setAttribute("height", "8");
    resizeHandle.setAttribute("data-action", "resize");
    noteGroup.appendChild(rect);
    noteGroup.appendChild(contentGroup);
    noteGroup.appendChild(titleText);
    noteGroup.appendChild(resizeHandle);
    noteGroup.appendChild(deleteGroup);
    rect.addEventListener("mousedown", (e) => handleNoteMouseDown(e, note));
    contentGroup.addEventListener("mousedown", (e) => handleNoteMouseDown(e, note));
    titleText.addEventListener("mousedown", (e) => handleNoteMouseDown(e, note));
    deleteGroup.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      const confirmMessage = `"${note.title}" \uB178\uD2B8\uB97C \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`;
      if (confirm(confirmMessage)) {
        deleteNote(note.id);
      }
    }, true);
    const hitArea = deleteGroup.querySelector("rect");
    if (hitArea) {
      hitArea.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        const confirmMessage = `"${note.title}" \uB178\uD2B8\uB97C \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`;
        if (confirm(confirmMessage)) {
          deleteNote(note.id);
        }
      });
    }
    resizeHandle.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      handleResizeStart(e, note);
    });
    noteGroup.addEventListener("wheel", (e) => handleNoteScroll(e, note));
    canvasContent.appendChild(noteGroup);
  }
  function renderMarkdownContent(contentLines, contentGroup, note, topPadding, lineHeight, padding, scrollOffset) {
    let currentY = 0;
    contentLines.forEach((line, index) => {
      const y = note.y + topPadding + currentY + scrollOffset;
      if (line.trim() || index < contentLines.length - 1) {
        const renderedLines = renderMarkdownLine(line, note, padding, y, contentGroup);
        currentY += renderedLines * lineHeight;
      } else {
        currentY += lineHeight;
      }
    });
  }
  function renderMarkdownLine(line, note, padding, y, contentGroup) {
    let renderedLines = 0;
    const maxChars = Math.floor((note.width - padding * 2) / 8);
    let processedLine = line;
    let textClass = "canvas-note-content";
    let fontWeight = "normal";
    let fontSize = "12px";
    let textColor = "#666";
    if (line.startsWith("### ")) {
      processedLine = line.substring(4);
      textClass = "canvas-note-header3";
      fontWeight = "bold";
      fontSize = "13px";
      textColor = "#333";
    } else if (line.startsWith("## ")) {
      processedLine = line.substring(3);
      textClass = "canvas-note-header2";
      fontWeight = "bold";
      fontSize = "14px";
      textColor = "#333";
    } else if (line.startsWith("# ")) {
      processedLine = line.substring(2);
      textClass = "canvas-note-header1";
      fontWeight = "bold";
      fontSize = "15px";
      textColor = "#333";
    }
    if (processedLine.includes("**")) {
      fontWeight = "bold";
      processedLine = processedLine.replace(/\*\*(.*?)\*\*/g, "$1");
    }
    let fontStyle = "normal";
    if (processedLine.includes("*") && !processedLine.includes("**")) {
      fontStyle = "italic";
      processedLine = processedLine.replace(/\*(.*?)\*/g, "$1");
    }
    let indent = 0;
    if (line.startsWith("- ") || line.startsWith("* ")) {
      processedLine = "\u2022 " + line.substring(2);
      indent = 10;
    } else if (line.match(/^\d+\. /)) {
      indent = 10;
    }
    const imageMatch = processedLine.match(/!\[([^\]]*)\]\(([^)]+)\)/);
    if (imageMatch) {
      const imageUrl = imageMatch[2];
      const imageWidth = note.width - padding * 2;
      const imageHeight = Math.floor(imageWidth * 0.75);
      const image = document.createElementNS("http://www.w3.org/2000/svg", "image");
      image.setAttribute("x", (note.x + padding).toString());
      image.setAttribute("y", y.toString());
      image.setAttribute("width", imageWidth.toString());
      image.setAttribute("height", imageHeight.toString());
      image.setAttribute("href", imageUrl);
      image.setAttribute("preserveAspectRatio", "xMidYMid meet");
      contentGroup.appendChild(image);
      return Math.ceil(imageHeight / 16);
    }
    const trimmedLine = line.trim();
    const youtubeVideoId = parseYouTubeUrl(trimmedLine);
    if (youtubeVideoId && trimmedLine.match(/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|youtube\.com\/shorts)/)) {
      const videoWidth = note.width - padding * 2;
      const videoHeight = Math.floor(videoWidth * 0.5625);
      const image = document.createElementNS("http://www.w3.org/2000/svg", "image");
      image.setAttribute("x", (note.x + padding).toString());
      image.setAttribute("y", y.toString());
      image.setAttribute("width", videoWidth.toString());
      image.setAttribute("height", videoHeight.toString());
      image.setAttribute("href", `https://img.youtube.com/vi/${youtubeVideoId}/maxresdefault.jpg`);
      image.setAttribute("preserveAspectRatio", "xMidYMid slice");
      contentGroup.appendChild(image);
      const playButton = document.createElementNS("http://www.w3.org/2000/svg", "g");
      playButton.setAttribute("class", "youtube-play-button");
      playButton.style.cursor = "pointer";
      const bgRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      bgRect.setAttribute("x", (note.x + padding + videoWidth / 2 - 40).toString());
      bgRect.setAttribute("y", (y + videoHeight / 2 - 28).toString());
      bgRect.setAttribute("width", "80");
      bgRect.setAttribute("height", "56");
      bgRect.setAttribute("rx", "10");
      bgRect.setAttribute("fill", "rgba(0,0,0,0.8)");
      playButton.appendChild(bgRect);
      const playIcon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      playIcon.setAttribute("points", `${note.x + padding + videoWidth / 2 - 12},${y + videoHeight / 2 - 16} ${note.x + padding + videoWidth / 2 - 12},${y + videoHeight / 2 + 16} ${note.x + padding + videoWidth / 2 + 20},${y + videoHeight / 2}`);
      playIcon.setAttribute("fill", "white");
      playButton.appendChild(playIcon);
      playButton.addEventListener("click", () => {
        window.open(`https://www.youtube.com/watch?v=${youtubeVideoId}`, "_blank");
      });
      contentGroup.appendChild(playButton);
      return Math.ceil(videoHeight / 16);
    }
    processedLine = processedLine.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
    if (processedLine.includes("`")) {
      textClass = "canvas-note-code";
      fontSize = "11px";
      processedLine = processedLine.replace(/`([^`]+)`/g, "$1");
    }
    if (processedLine.length > maxChars) {
      const words = processedLine.split(" ");
      let currentLine = "";
      let lineCount = 0;
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (testLine.length <= maxChars) {
          currentLine = testLine;
        } else {
          if (currentLine) {
            const wrappedText = createStyledText(
              currentLine,
              note.x + padding + indent,
              y + lineCount * 16,
              textClass,
              fontWeight,
              fontSize,
              textColor,
              fontStyle
            );
            contentGroup.appendChild(wrappedText);
            lineCount++;
            renderedLines++;
          }
          currentLine = word;
        }
      }
      if (currentLine) {
        const wrappedText = createStyledText(
          currentLine,
          note.x + padding + indent,
          y + lineCount * 16,
          textClass,
          fontWeight,
          fontSize,
          textColor,
          fontStyle
        );
        contentGroup.appendChild(wrappedText);
        renderedLines++;
      }
    } else {
      const contentText = createStyledText(
        processedLine,
        note.x + padding + indent,
        y,
        textClass,
        fontWeight,
        fontSize,
        textColor,
        fontStyle
      );
      contentGroup.appendChild(contentText);
      renderedLines = 1;
    }
    return Math.max(renderedLines, 1);
  }
  function createStyledText(text, x, y, className, fontWeight, fontSize, fill, fontStyle = "normal") {
    const textElement = document.createElementNS("http://www.w3.org/2000/svg", "text");
    textElement.setAttribute("class", className);
    textElement.setAttribute("x", x.toString());
    textElement.setAttribute("y", y.toString());
    textElement.setAttribute("font-weight", fontWeight);
    textElement.setAttribute("font-size", fontSize);
    textElement.setAttribute("fill", fill);
    textElement.setAttribute("font-style", fontStyle);
    textElement.setAttribute("xml:space", "preserve");
    textElement.style.fontSize = fontSize;
    textElement.textContent = text;
    return textElement;
  }
  function renderConnection(connection) {
    const canvasContent = document.getElementById("canvasContent");
    if (!canvasContent) return;
    const sourceNote = canvasNotes.find((n) => n.id === connection.sourceId);
    const targetNote = canvasNotes.find((n) => n.id === connection.targetId);
    if (!sourceNote || !targetNote) return;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("class", "canvas-connection-line");
    line.setAttribute("x1", (sourceNote.x + sourceNote.width).toString());
    line.setAttribute("y1", (sourceNote.y + sourceNote.height / 2).toString());
    line.setAttribute("x2", targetNote.x.toString());
    line.setAttribute("y2", (targetNote.y + targetNote.height / 2).toString());
    line.setAttribute("data-connection-id", `${connection.sourceId}-${connection.targetId}`);
    line.addEventListener("click", () => {
      deleteConnection(connection.sourceId, connection.targetId);
    });
    canvasContent.appendChild(line);
  }
  function setupCanvasEventListeners() {
    const canvasViewport = document.getElementById("canvasViewport");
    const canvasZoomInBtn = document.getElementById("canvasZoomInBtn");
    const canvasZoomOutBtn = document.getElementById("canvasZoomOutBtn");
    const canvasResetZoomBtn = document.getElementById("canvasResetZoomBtn");
    const canvasZoomToFitBtn = document.getElementById("canvasZoomToFitBtn");
    const canvasAddNoteBtn = document.getElementById("canvasAddNoteBtn");
    if (!canvasViewport) return;
    if (canvasZoomInBtn) {
      canvasZoomInBtn.addEventListener("click", () => zoomCanvas(1.2));
    }
    if (canvasZoomOutBtn) {
      canvasZoomOutBtn.addEventListener("click", () => zoomCanvas(0.8));
    }
    if (canvasResetZoomBtn) {
      canvasResetZoomBtn.addEventListener("click", resetCanvasZoom);
    }
    if (canvasZoomToFitBtn) {
      canvasZoomToFitBtn.addEventListener("click", zoomToFitAllNotes);
    }
    if (canvasAddNoteBtn) {
      canvasAddNoteBtn.addEventListener("click", addNewNote);
    }
    const taskSelectionCloseBtn = document.getElementById("taskSelectionCloseBtn");
    const taskSelectionModal = document.getElementById("taskSelectionModal");
    const taskSearchInput = document.getElementById("taskSearchInput");
    if (taskSelectionCloseBtn) {
      taskSelectionCloseBtn.addEventListener("click", hideTaskSelectionModal);
    }
    if (taskSelectionModal) {
      taskSelectionModal.addEventListener("click", (e) => {
        if (e.target === taskSelectionModal) {
          hideTaskSelectionModal();
        }
      });
    }
    if (taskSearchInput) {
      let searchTimeout = null;
      taskSearchInput.addEventListener("input", (e) => {
        const searchQuery = e.target.value;
        if (searchTimeout) {
          clearTimeout(searchTimeout);
        }
        searchTimeout = window.setTimeout(() => {
          const filteredTasks = filterTasks(searchQuery);
          displayFilteredTasks(filteredTasks, searchQuery);
        }, 300);
      });
      taskSearchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const searchQuery = e.target.value;
          const filteredTasks = filterTasks(searchQuery);
          displayFilteredTasks(filteredTasks, searchQuery);
          const firstItem = document.querySelector(".task-selection-item");
          if (firstItem) {
            firstItem.click();
          }
        }
      });
    }
    canvasViewport.addEventListener("mousedown", handleCanvasMouseDown);
    canvasViewport.addEventListener("mousemove", handleCanvasMouseMove);
    canvasViewport.addEventListener("mouseup", handleCanvasMouseUp);
    canvasViewport.addEventListener("wheel", handleCanvasWheel);
    const canvasSvg = document.getElementById("canvasSvg");
    if (canvasSvg) {
      canvasSvg.addEventListener("click", (e) => {
        let target = e.target;
        if (target.tagName === "tspan") {
          target = target.parentElement;
        }
        const elementId = target?.getAttribute("data-element-id");
        if (elementId) {
          e.stopPropagation();
          selectCanvasElement(target);
        }
      });
      canvasSvg.addEventListener("dblclick", (e) => {
        let target = e.target;
        if (target.tagName === "tspan") {
          target = target.parentElement;
        }
        const elementType = target?.getAttribute("data-element-type");
        if (elementType === "text") {
          e.stopPropagation();
          e.preventDefault();
          editCanvasText(target);
        }
      });
    }
    document.addEventListener("keydown", handleCanvasKeyDown);
    document.addEventListener("keyup", handleCanvasKeyUp);
  }
  var dragStartX = 0;
  var dragStartY = 0;
  var hasDragged = false;
  var lastClickTime = 0;
  var lastClickedNote = null;
  function handleNoteMouseDown(e, note) {
    e.stopPropagation();
    const currentTime = Date.now();
    const timeSinceLastClick = currentTime - lastClickTime;
    if (lastClickedNote === note && timeSinceLastClick < 300) {
      isDragging = false;
      hasDragged = false;
      openCanvasNoteEditModal(note);
      lastClickTime = 0;
      lastClickedNote = null;
      return;
    }
    lastClickTime = currentTime;
    lastClickedNote = note;
    if (e.shiftKey) {
      if (!isConnecting) {
        isConnecting = true;
        connectionSource = note;
        selectedNote = note;
      } else if (connectionSource && connectionSource.id !== note.id) {
        createConnection(connectionSource.id, note.id);
        isConnecting = false;
        connectionSource = null;
      }
      renderCanvas();
      return;
    }
    selectedNote = note;
    isDragging = true;
    hasDragged = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    renderCanvas();
  }
  function handleCanvasMouseDown(e) {
    if (isSpacePressed || e.target === e.currentTarget) {
      if (isSpacePressed) {
        isPanning = true;
        panStartX = e.clientX - canvasPanX;
        panStartY = e.clientY - canvasPanY;
        e.currentTarget.style.cursor = "grabbing";
      } else {
        selectedNote = null;
        isConnecting = false;
        connectionSource = null;
        renderCanvas();
      }
    }
  }
  function handleCanvasMouseMove(e) {
    if (isPanning) {
      canvasPanX = e.clientX - panStartX;
      canvasPanY = e.clientY - panStartY;
      applyCanvasTransform();
    } else if (isDragging && selectedNote && !isResizing) {
      const moveDistance = Math.sqrt(
        Math.pow(e.clientX - dragStartX, 2) + Math.pow(e.clientY - dragStartY, 2)
      );
      if (moveDistance > 5) {
        hasDragged = true;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left - canvasPanX) / canvasZoom;
      const y = (e.clientY - rect.top - canvasPanY) / canvasZoom;
      selectedNote.x = x - selectedNote.width / 2;
      selectedNote.y = y - selectedNote.height / 2;
      renderCanvas();
    } else if (isResizing && selectedNote) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - rect.left - canvasPanX) / canvasZoom;
      const y = (e.clientY - rect.top - canvasPanY) / canvasZoom;
      const newWidth = Math.max(100, x - selectedNote.x);
      const newHeight = Math.max(80, y - selectedNote.y);
      selectedNote.width = newWidth;
      selectedNote.height = newHeight;
      renderCanvas();
    }
  }
  function handleCanvasMouseUp(e) {
    const wasDragging = isDragging;
    const wasResizing = isResizing;
    const wasPanning = isPanning;
    const actuallyDragged = hasDragged;
    isDragging = false;
    isResizing = false;
    isPanning = false;
    hasDragged = false;
    const viewport = e.currentTarget;
    if (isSpacePressed) {
      viewport.style.cursor = "grab";
    } else {
      viewport.style.cursor = "default";
    }
    if (wasPanning) {
      applyCanvasTransform(true);
    }
    if ((wasDragging && actuallyDragged || wasResizing) && selectedNote) {
      canvasStorage.saveNote(selectedNote).catch((error) => {
        console.error("\uB178\uD2B8 \uC800\uC7A5 \uC2E4\uD328:", error);
      });
    }
  }
  function handleCanvasWheel(e) {
    e.preventDefault();
    const viewport = e.currentTarget;
    const rect = viewport.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const worldX = (mouseX - canvasPanX) / canvasZoom;
    const worldY = (mouseY - canvasPanY) / canvasZoom;
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    canvasZoom *= zoomFactor;
    canvasZoom = Math.max(0.01, Math.min(3, canvasZoom));
    canvasPanX = mouseX - worldX * canvasZoom;
    canvasPanY = mouseY - worldY * canvasZoom;
    applyCanvasTransform(true);
  }
  function handleCanvasKeyDown(e) {
    if (currentView !== "canvas") return;
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName === "TEXTAREA" || activeElement.tagName === "INPUT")) {
      return;
    }
    const textEditModal = document.querySelector(".canvas-text-edit-modal");
    if (textEditModal) {
      return;
    }
    if (e.key === "Delete") {
      if (selectedNote) {
        const confirmMessage = `"${selectedNote.title}" \uB178\uD2B8\uB97C \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`;
        if (confirm(confirmMessage)) {
          deleteNote(selectedNote.id);
        }
      } else if (selectedCanvasElement) {
        const elementType = selectedCanvasElement.tagName === "text" ? "\uD14D\uC2A4\uD2B8" : "\uB3C4\uD615";
        const confirmMessage = `\uC120\uD0DD\uD55C ${elementType}\uC744(\uB97C) \uC0AD\uC81C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`;
        if (confirm(confirmMessage)) {
          deleteCanvasElement(selectedCanvasElement);
        }
      }
    } else if (e.key === "Escape") {
      selectedNote = null;
      isConnecting = false;
      connectionSource = null;
      if (selectedCanvasElement) {
        selectedCanvasElement.classList.remove("selected");
        selectedCanvasElement = null;
      }
      renderCanvas();
    } else if (e.key === " " && !isSpacePressed) {
      const activeElement2 = document.activeElement;
      if (activeElement2 && (activeElement2.tagName === "TEXTAREA" || activeElement2.tagName === "INPUT")) {
        return;
      }
      e.preventDefault();
      isSpacePressed = true;
      const viewport = document.getElementById("canvasViewport");
      if (viewport) {
        viewport.style.cursor = "grab";
      }
    }
  }
  function handleCanvasKeyUp(e) {
    if (currentView !== "canvas") return;
    if (e.key === " ") {
      isSpacePressed = false;
      isPanning = false;
      const viewport = document.getElementById("canvasViewport");
      if (viewport) {
        viewport.style.cursor = "grab";
      }
    }
  }
  function zoomCanvas(factor) {
    const viewport = document.getElementById("canvasViewport");
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const worldX = (centerX - canvasPanX) / canvasZoom;
    const worldY = (centerY - canvasPanY) / canvasZoom;
    canvasZoom *= factor;
    canvasZoom = Math.max(0.01, Math.min(3, canvasZoom));
    canvasPanX = centerX - worldX * canvasZoom;
    canvasPanY = centerY - worldY * canvasZoom;
    applyCanvasTransform(true);
  }
  function resetCanvasZoom() {
    canvasZoom = 1;
    canvasPanX = 0;
    canvasPanY = 0;
    applyCanvasTransform(true);
  }
  function zoomToFitAllNotes() {
    const viewport = document.getElementById("canvasViewport");
    if (!viewport || canvasNotes.length === 0) return;
    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;
    canvasNotes.forEach((note) => {
      minX = Math.min(minX, note.x);
      minY = Math.min(minY, note.y);
      maxX = Math.max(maxX, note.x + note.width);
      maxY = Math.max(maxY, note.y + note.height);
    });
    const padding = 50;
    const contentWidth = maxX - minX + 2 * padding;
    const contentHeight = maxY - minY + 2 * padding;
    const viewportRect = viewport.getBoundingClientRect();
    const viewportWidth = viewportRect.width;
    const viewportHeight = viewportRect.height;
    const scaleX = viewportWidth / contentWidth;
    const scaleY = viewportHeight / contentHeight;
    let targetZoom = Math.min(scaleX, scaleY);
    targetZoom = Math.min(targetZoom, 1);
    canvasZoom = Math.max(0.01, targetZoom);
    canvasPanX = (viewportWidth - contentWidth * canvasZoom) / 2 + padding * canvasZoom - minX * canvasZoom;
    canvasPanY = (viewportHeight - contentHeight * canvasZoom) / 2 + padding * canvasZoom - minY * canvasZoom;
    applyCanvasTransform(true);
  }
  function applyCanvasTransform(shouldSave = false) {
    const canvasContent = document.getElementById("canvasContent");
    if (!canvasContent) return;
    canvasContent.setAttribute(
      "transform",
      `translate(${canvasPanX}, ${canvasPanY}) scale(${canvasZoom})`
    );
    if (shouldSave) {
      scheduleSaveCanvasData();
    }
  }
  function addNewNote() {
    showTaskSelectionModal();
  }
  function showTaskSelectionModal() {
    const modal = document.getElementById("taskSelectionModal");
    const taskList = document.getElementById("taskSelectionList");
    const searchInput = document.getElementById("taskSearchInput");
    if (!modal || !taskList) return;
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
    displayFilteredTasks(tasks);
    modal.style.display = "flex";
  }
  function displayFilteredTasks(filteredTasks, searchQuery = "") {
    const taskList = document.getElementById("taskSelectionList");
    if (!taskList) return;
    taskList.innerHTML = "";
    if (filteredTasks.length === 0) {
      const noResultsDiv = document.createElement("div");
      noResultsDiv.className = "no-results-message";
      noResultsDiv.innerHTML = `
            <svg viewBox="0 0 16 16" fill="currentColor">
                <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z"/>
            </svg>
            <div>"${searchQuery}"\uC5D0 \uB300\uD55C \uAC80\uC0C9 \uACB0\uACFC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.</div>
        `;
      taskList.appendChild(noResultsDiv);
      return;
    }
    filteredTasks.forEach((task) => {
      const taskItem = document.createElement("div");
      taskItem.className = `task-selection-item${task.isGroup ? " group" : ""}`;
      taskItem.setAttribute("data-task-id", task.id);
      const titleDiv = document.createElement("div");
      titleDiv.className = "task-item-title";
      titleDiv.innerHTML = highlightSearchTerm(task.name, searchQuery);
      const descDiv = document.createElement("div");
      if (task.description && task.description.trim()) {
        descDiv.className = "task-item-description";
        descDiv.innerHTML = highlightSearchTerm(task.description, searchQuery);
      } else {
        descDiv.className = "task-item-no-description";
        descDiv.textContent = "\uC124\uBA85 \uC5C6\uC74C";
      }
      taskItem.appendChild(titleDiv);
      taskItem.appendChild(descDiv);
      taskItem.addEventListener("click", () => {
        createNoteFromTask(task);
        hideTaskSelectionModal();
      });
      taskList.appendChild(taskItem);
    });
  }
  function highlightSearchTerm(text, searchTerm) {
    if (!searchTerm) return text;
    const escapedSearchTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${escapedSearchTerm})`, "gi");
    return text.replace(regex, '<span class="search-highlight">$1</span>');
  }
  function filterTasks(searchQuery) {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return tasks;
    const choSearchPattern = createChoSearchPattern(query);
    return tasks.filter((task) => {
      const nameMatch = task.name.toLowerCase().includes(query);
      const descriptionMatch = task.description ? task.description.toLowerCase().includes(query) : false;
      const nameChoMatch = choSearchPattern ? matchKoreanCho(task.name, choSearchPattern) : false;
      const descriptionChoMatch = task.description && choSearchPattern ? matchKoreanCho(task.description, choSearchPattern) : false;
      return nameMatch || descriptionMatch || nameChoMatch || descriptionChoMatch;
    });
  }
  function createChoSearchPattern(query) {
    const cho = ["\u3131", "\u3132", "\u3134", "\u3137", "\u3138", "\u3139", "\u3141", "\u3142", "\u3143", "\u3145", "\u3146", "\u3147", "\u3148", "\u3149", "\u314A", "\u314B", "\u314C", "\u314D", "\u314E"];
    const isChoQuery = query.split("").every((char) => cho.includes(char));
    if (!isChoQuery) return null;
    return query;
  }
  function matchKoreanCho(text, choPattern) {
    const cho = ["\u3131", "\u3132", "\u3134", "\u3137", "\u3138", "\u3139", "\u3141", "\u3142", "\u3143", "\u3145", "\u3146", "\u3147", "\u3148", "\u3149", "\u314A", "\u314B", "\u314C", "\u314D", "\u314E"];
    const textCho = text.split("").map((char) => {
      const code = char.charCodeAt(0);
      if (code >= 44032 && code <= 55203) {
        const choIndex = Math.floor((code - 44032) / 588);
        return cho[choIndex];
      }
      return char;
    }).join("");
    return textCho.includes(choPattern);
  }
  function hideTaskSelectionModal() {
    const modal = document.getElementById("taskSelectionModal");
    if (modal) {
      modal.style.display = "none";
    }
  }
  async function createNoteFromTask(task) {
    const noteId = `note-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newNote = {
      id: noteId,
      // 고유한 ID 사용
      taskId: task.id,
      // 작업 ID는 연결 정보로만 사용
      title: task.name,
      content: task.description || "",
      x: 200 + canvasNotes.length * 50,
      y: 200 + canvasNotes.length * 50,
      width: 200,
      height: 120,
      scrollOffset: 0,
      color: task.color,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    canvasNotes.push(newNote);
    selectedNote = newNote;
    try {
      await canvasStorage.saveNote(newNote);
    } catch (error) {
      console.error("\uC0C8 \uB178\uD2B8 \uC800\uC7A5 \uC2E4\uD328:", error);
    }
    renderCanvas();
  }
  function handleResizeStart(e, note) {
    e.stopPropagation();
    selectedNote = note;
    isResizing = true;
    isDragging = false;
    const rect = e.currentTarget.getBoundingClientRect();
    resizeStartX = e.clientX;
    resizeStartY = e.clientY;
  }
  function handleNoteScroll(e, note) {
    e.preventDefault();
    e.stopPropagation();
    if (!note.scrollOffset) {
      note.scrollOffset = 0;
    }
    const scrollDelta = e.deltaY > 0 ? -20 : 20;
    note.scrollOffset += scrollDelta;
    const totalContentHeight = calculateNoteContentHeight(note);
    const visibleHeight = note.height - 36;
    const maxScroll = Math.max(0, totalContentHeight - visibleHeight);
    note.scrollOffset = Math.max(-maxScroll, Math.min(0, note.scrollOffset));
    scheduleSaveCanvasData();
    renderCanvas();
  }
  function calculateNoteContentHeight(note) {
    const contentLines = note.content.split("\n");
    const lineHeight = 16;
    const padding = 12;
    let totalHeight = 0;
    contentLines.forEach((line) => {
      const imageMatch = line.match(/!\[([^\]]*)\]\(([^)]+)\)/);
      if (imageMatch) {
        const imageWidth = note.width - padding * 2;
        const imageHeight = Math.floor(imageWidth * 0.75);
        totalHeight += imageHeight + lineHeight;
      } else {
        const trimmedLine = line.trim();
        const youtubeVideoId = parseYouTubeUrl(trimmedLine);
        if (youtubeVideoId && trimmedLine.match(/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|youtube\.com\/shorts)/)) {
          const videoWidth = note.width - padding * 2;
          const videoHeight = Math.floor(videoWidth * 0.5625);
          totalHeight += videoHeight + lineHeight;
        } else {
          const maxChars = Math.floor((note.width - padding * 2) / 8);
          const wrappedLines = Math.ceil(line.length / maxChars) || 1;
          totalHeight += wrappedLines * lineHeight;
        }
      }
    });
    return totalHeight;
  }
  async function deleteNote(noteId) {
    canvasNotes = canvasNotes.filter((note) => note.id !== noteId);
    canvasConnections = canvasConnections.filter(
      (conn) => conn.sourceId !== noteId && conn.targetId !== noteId
    );
    if (selectedNote && selectedNote.id === noteId) {
      selectedNote = null;
    }
    try {
      await canvasStorage.deleteNote(noteId);
      await saveAllCanvasData();
    } catch (error) {
      console.error("\uB178\uD2B8 \uC0AD\uC81C \uC800\uC7A5 \uC2E4\uD328:", error);
    }
    renderCanvas();
  }
  async function createConnection(sourceId, targetId) {
    const existing = canvasConnections.find(
      (conn) => conn.sourceId === sourceId && conn.targetId === targetId
    );
    if (!existing) {
      const newConnection = { sourceId, targetId };
      canvasConnections.push(newConnection);
      try {
        await canvasStorage.saveConnection(newConnection);
      } catch (error) {
        console.error("\uC5F0\uACB0 \uC800\uC7A5 \uC2E4\uD328:", error);
      }
      renderCanvas();
    }
  }
  async function deleteConnection(sourceId, targetId) {
    canvasConnections = canvasConnections.filter(
      (conn) => !(conn.sourceId === sourceId && conn.targetId === targetId)
    );
    try {
      await canvasStorage.deleteConnection(sourceId, targetId);
    } catch (error) {
      console.error("\uC5F0\uACB0 \uC0AD\uC81C \uC800\uC7A5 \uC2E4\uD328:", error);
    }
    renderCanvas();
  }
  function scheduleSaveCanvasData() {
    if (saveStateTimeout) {
      clearTimeout(saveStateTimeout);
    }
    saveStateTimeout = window.setTimeout(() => {
      saveAllCanvasData();
    }, 300);
  }
  async function saveAllCanvasData() {
    try {
      if (canvasNotes.length === 0) {
        const existingData = await canvasStorage.loadAllCanvasData();
        if (existingData.notes.length > 0) {
          console.warn("\uAE30\uC874 \uB370\uC774\uD130\uAC00 \uC788\uB294\uB370 \uBE48 \uBC30\uC5F4\uB85C \uC800\uC7A5\uD558\uB824\uACE0 \uC2DC\uB3C4. \uC800\uC7A5 \uCDE8\uC18C.");
          return;
        }
      }
      await canvasStorage.saveAllCanvasData(
        canvasNotes,
        canvasConnections,
        { zoom: canvasZoom, panX: canvasPanX, panY: canvasPanY }
      );
    } catch (error) {
      console.error("Canvas \uB370\uC774\uD130 \uC800\uC7A5 \uC2E4\uD328:", error);
    }
  }
  function toggleCanvasMarkdownPreview(isMarkdownMode2) {
    const textarea = document.getElementById("editTaskDescription");
    const preview = document.getElementById("editTaskDescriptionPreview");
    if (!textarea || !preview) return;
    if (!isMarkdownMode2) {
      const content = textarea.value || "";
      let html = "";
      if (typeof window.marked !== "undefined") {
        html = window.marked.parse(content);
        if (typeof convertYouTubeLinks === "function") {
          html = convertYouTubeLinks(html);
        }
      }
      preview.innerHTML = html;
      textarea.style.display = "none";
      preview.style.display = "block";
      preview.focus();
    } else {
      textarea.style.display = "block";
      preview.style.display = "none";
      textarea.focus();
    }
  }
  function openCanvasNoteEditModal(note) {
    const task = note.taskId ? tasks.find((t) => t.id === note.taskId) : null;
    const modal = document.getElementById("taskEditModal");
    if (!modal) {
      console.error("#taskEditModal \uC694\uC18C\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4!");
      return;
    }
    const modalTitle = document.getElementById("modalTitle");
    if (modalTitle) {
      modalTitle.textContent = "Canvas \uB178\uD2B8 \uD3B8\uC9D1";
    }
    const taskIdInput = document.getElementById("editTaskId");
    const nameInput = document.getElementById("editTaskName");
    const descInput = document.getElementById("editTaskDescription");
    const colorInput = document.getElementById("editTaskColor");
    const taskDatesGroup = document.getElementById("editTaskDatesGroup");
    const taskEndGroup = document.getElementById("editTaskEndGroup");
    if (taskIdInput) taskIdInput.value = note.taskId || "";
    if (nameInput) nameInput.value = note.title;
    if (descInput) descInput.value = note.content;
    if (colorInput) colorInput.value = note.color || task?.color || "#4285f4";
    if (taskDatesGroup) taskDatesGroup.style.display = "none";
    if (taskEndGroup) taskEndGroup.style.display = "none";
    const colorPreview = document.getElementById("colorPreview");
    if (colorPreview) {
      colorPreview.style.backgroundColor = task?.color || "#4285f4";
    }
    if (colorInput) {
      colorInput.oninput = function() {
        if (colorPreview) {
          colorPreview.style.backgroundColor = this.value;
        }
      };
    }
    const updateCanvasMarkdownPreview = () => {
      const markdownPreview = document.getElementById("editTaskDescriptionPreview");
      if (markdownPreview && descInput) {
        if (typeof window.marked !== "undefined") {
          let html = window.marked.parse(descInput.value || "");
          if (typeof convertYouTubeLinks === "function") {
            html = convertYouTubeLinks(html);
          }
          markdownPreview.innerHTML = html;
        }
      }
    };
    updateCanvasMarkdownPreview();
    if (descInput) {
      descInput.addEventListener("input", () => {
        const preview = document.getElementById("editTaskDescriptionPreview");
        if (preview && preview.style.display !== "none") {
          updateCanvasMarkdownPreview();
        }
      });
    }
    const saveBtn = document.getElementById("modalSaveBtn");
    if (saveBtn) {
      const newSaveBtn = saveBtn.cloneNode(true);
      saveBtn.parentNode?.replaceChild(newSaveBtn, saveBtn);
      newSaveBtn.onclick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        saveCanvasNoteFromModal(note);
      };
    }
    const markdownToggleBtn = document.getElementById("markdownToggleBtn");
    let isMarkdownMode2 = false;
    if (markdownToggleBtn) {
      markdownToggleBtn.onclick = () => {
        toggleCanvasMarkdownPreview(isMarkdownMode2);
        isMarkdownMode2 = !isMarkdownMode2;
      };
    }
    const handleCanvasModalKeydown = async (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        saveCanvasNoteFromModal(note);
        modal.style.display = "none";
        document.removeEventListener("keydown", handleCanvasModalKeydown, true);
      }
      if (e.ctrlKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        toggleCanvasMarkdownPreview(isMarkdownMode2);
        isMarkdownMode2 = !isMarkdownMode2;
      }
      if (e.ctrlKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveCanvasNoteFromModal(note);
        if (typeof showNotification === "function") {
          showNotification("\uC800\uC7A5\uB418\uC5C8\uC2B5\uB2C8\uB2E4!", "success");
        }
      }
    };
    document.addEventListener("keydown", handleCanvasModalKeydown, true);
    const closeBtn = document.getElementById("modalCloseBtn");
    const cancelBtn = document.getElementById("modalCancelBtn");
    if (closeBtn) {
      const newCloseBtn = closeBtn.cloneNode(true);
      closeBtn.parentNode?.replaceChild(newCloseBtn, closeBtn);
      newCloseBtn.onclick = () => {
        modal.style.display = "none";
        document.removeEventListener("keydown", handleCanvasModalKeydown, true);
        const textarea = document.getElementById("editTaskDescription");
        const preview = document.getElementById("editTaskDescriptionPreview");
        if (textarea) textarea.style.display = "block";
        if (preview) preview.style.display = "none";
      };
    }
    if (cancelBtn) {
      const newCancelBtn = cancelBtn.cloneNode(true);
      cancelBtn.parentNode?.replaceChild(newCancelBtn, cancelBtn);
      newCancelBtn.onclick = () => {
        modal.style.display = "none";
        document.removeEventListener("keydown", handleCanvasModalKeydown, true);
        const textarea = document.getElementById("editTaskDescription");
        const preview = document.getElementById("editTaskDescriptionPreview");
        if (textarea) textarea.style.display = "block";
        if (preview) preview.style.display = "none";
      };
    }
    modal.style.display = "flex";
    if (typeof colorManager !== "undefined" && colorManager.renderColorPalette) {
      colorManager.renderColorPalette();
    }
    if (typeof initMarkdownToggle === "function" && markdownToggleBtn && descInput) {
      const preview = document.getElementById("editTaskDescriptionPreview");
      if (preview) {
        initMarkdownToggle(descInput, preview, markdownToggleBtn);
        const savedEditMode = localStorage.getItem("noteEditMode");
        if (savedEditMode === "preview") {
          toggleCanvasMarkdownPreview(false);
          isMarkdownMode2 = true;
        }
      }
    }
    if (nameInput) nameInput.focus();
  }
  function saveCanvasNoteFromModal(note) {
    const nameInput = document.getElementById("editTaskName");
    const descInput = document.getElementById("editTaskDescription");
    const colorInput = document.getElementById("editTaskColor");
    if (!nameInput || !descInput) {
      console.error("\uC785\uB825 \uD544\uB4DC\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4");
      return;
    }
    const oldTitle = note.title;
    const oldContent = note.content;
    note.title = nameInput.value.trim() || "\uC81C\uBAA9 \uC5C6\uC74C";
    note.content = descInput.value || "";
    note.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (colorInput) {
      note.color = colorInput.value;
    }
    if (note.taskId) {
      const task = tasks.find((t) => t.id === note.taskId);
      if (task) {
        task.name = note.title;
        task.description = note.content;
        if (colorInput) {
          task.color = colorInput.value;
        }
        if (typeof saveTasksOrder === "function") {
          saveTasksOrder();
        }
        if (typeof renderGantt === "function" && currentView === "gantt") {
          renderGantt();
        }
        console.log(`Canvas \uB178\uD2B8\uC640 \uC5F0\uACB0\uB41C \uC791\uC5C5 \uC5C5\uB370\uC774\uD2B8: ${task.id} - ${task.name}`);
      } else {
        console.warn(`Canvas \uB178\uD2B8\uC758 taskId(${note.taskId})\uC5D0 \uD574\uB2F9\uD558\uB294 \uC791\uC5C5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.`);
      }
    }
    renderCanvas();
    scheduleSaveCanvasData();
    if (typeof showNotification === "function") {
      showNotification("\uC800\uC7A5\uB418\uC5C8\uC2B5\uB2C8\uB2E4!", "success");
    }
    const modal = document.getElementById("taskEditModal");
    if (modal) modal.style.display = "none";
    if (typeof showNotification === "function") {
      showNotification("\uB178\uD2B8\uAC00 \uC218\uC815\uB418\uC5C8\uC2B5\uB2C8\uB2E4", "success");
    }
  }
  async function backupCanvasData() {
    try {
      const data = await canvasStorage.loadAllCanvasData();
      const backup = {
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        notes: data.notes,
        connections: data.connections,
        state: data.state
      };
      const backups = JSON.parse(localStorage.getItem("canvasBackups") || "[]");
      backups.unshift(backup);
      if (backups.length > 5) {
        backups.pop();
      }
      localStorage.setItem("canvasBackups", JSON.stringify(backups));
      console.log("Canvas \uB370\uC774\uD130 \uBC31\uC5C5 \uC644\uB8CC");
    } catch (error) {
      console.error("Canvas \uB370\uC774\uD130 \uBC31\uC5C5 \uC2E4\uD328:", error);
    }
  }
  async function restoreCanvasData(index = 0) {
    try {
      const backups = JSON.parse(localStorage.getItem("canvasBackups") || "[]");
      if (backups.length > index) {
        const backup = backups[index];
        if (confirm(`${backup.timestamp}\uC758 \uBC31\uC5C5\uC744 \uBCF5\uAD6C\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?`)) {
          canvasNotes = backup.notes;
          canvasConnections = backup.connections;
          if (backup.state) {
            canvasZoom = backup.state.zoom || 1;
            canvasPanX = backup.state.panX || 0;
            canvasPanY = backup.state.panY || 0;
          }
          await saveAllCanvasData();
          renderCanvas();
          alert("\uBC31\uC5C5\uC774 \uBCF5\uAD6C\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
        }
      } else {
        alert("\uBCF5\uAD6C\uD560 \uBC31\uC5C5\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
      }
    } catch (error) {
      console.error("Canvas \uB370\uC774\uD130 \uBCF5\uAD6C \uC2E4\uD328:", error);
      alert("\uBC31\uC5C5 \uBCF5\uAD6C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.");
    }
  }
  function initializeCanvasModule() {
    initializeViewToggle();
    setInterval(backupCanvasData, 5 * 60 * 1e3);
    setTimeout(backupCanvasData, 1e3);
  }
  document.addEventListener("DOMContentLoaded", initializeCanvasModule);
  window.restoreCanvasData = restoreCanvasData;
  var selectedCanvasElement = null;
  async function addCanvasText() {
    const svg = document.getElementById("canvasSvg");
    const content = document.getElementById("canvasContent");
    if (!svg || !content) return;
    const rect = svg.getBoundingClientRect();
    const centerX = (rect.width / 2 - canvasPanX) / canvasZoom;
    const centerY = (rect.height / 2 - canvasPanY) / canvasZoom;
    const newElement = {
      id: `text_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: "text",
      x: centerX,
      y: centerY,
      text: "\uC0C8 \uD14D\uC2A4\uD2B8",
      fontSize: 14,
      fontWeight: "normal",
      fontStyle: "normal",
      textDecoration: "none",
      fill: "#000000",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    canvasElements.push(newElement);
    try {
      await postgresApi.saveCanvasElement(newElement);
    } catch (error) {
      console.error("\uD14D\uC2A4\uD2B8 \uC800\uC7A5 \uC2E4\uD328:", error);
    }
    renderCanvasElement(newElement);
  }
  async function addCanvasShape() {
    const svg = document.getElementById("canvasSvg");
    const content = document.getElementById("canvasContent");
    if (!svg || !content) return;
    const rect = svg.getBoundingClientRect();
    const centerX = (rect.width / 2 - canvasPanX) / canvasZoom;
    const centerY = (rect.height / 2 - canvasPanY) / canvasZoom;
    const newElement = {
      id: `rect_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: "rect",
      x: centerX - 50,
      y: centerY - 30,
      width: 100,
      height: 60,
      fill: "#ffffff",
      stroke: "#000000",
      strokeWidth: 2,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    canvasElements.push(newElement);
    try {
      await postgresApi.saveCanvasElement(newElement);
    } catch (error) {
      console.error("\uB3C4\uD615 \uC800\uC7A5 \uC2E4\uD328:", error);
    }
    renderCanvasElement(newElement);
  }
  function selectCanvasElement(element) {
    if (selectedCanvasElement) {
      selectedCanvasElement.classList.remove("selected");
    }
    selectedCanvasElement = element;
    element.classList.add("selected");
    if (element.tagName === "text") {
      const fontSize = element.getAttribute("font-size") || "14";
      const color = element.getAttribute("fill") || "#000000";
      const fontSizeInput = document.getElementById("canvasFontSize");
      const colorInput = document.getElementById("canvasTextColor");
      if (fontSizeInput) fontSizeInput.value = fontSize;
      if (colorInput) colorInput.value = color;
    }
  }
  async function editCanvasText(textElement) {
    const elementId = textElement.getAttribute("data-element-id");
    if (!elementId) return;
    let currentText = "";
    if (textElement.children.length > 0) {
      const tspans = textElement.querySelectorAll("tspan");
      currentText = Array.from(tspans).map((tspan) => tspan.textContent || "").join("\n");
    } else {
      currentText = textElement.textContent || "";
    }
    const modal = document.createElement("div");
    modal.className = "canvas-text-edit-modal";
    modal.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: white;
        padding: 30px;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.12);
        z-index: 10000;
        min-width: 500px;
        max-width: 90vw;
        box-sizing: border-box;
    `;
    modal.innerHTML = `
        <h3 style="
            margin: 0 0 20px 0;
            font-size: 18px;
            font-weight: 600;
            color: #333;
        ">\uD14D\uC2A4\uD2B8 \uD3B8\uC9D1</h3>
        <textarea id="canvasTextEditArea" style="
            width: 100%;
            min-height: 200px;
            max-height: 60vh;
            padding: 12px;
            border: 2px solid #e0e0e0;
            border-radius: 8px;
            font-family: 'Noto Sans KR', sans-serif;
            font-size: 14px;
            line-height: 1.5;
            resize: vertical;
            outline: none;
            transition: border-color 0.2s;
            box-sizing: border-box;
        "></textarea>
        <div style="
            margin-top: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        ">
            <span style="
                font-size: 12px;
                color: #666;
            ">Ctrl+Enter \uB610\uB294 ESC\uB85C \uC800\uC7A5</span>
            <div>
                <button id="canvasTextCancelBtn" style="
                    padding: 10px 20px;
                    margin-right: 10px;
                    border: 2px solid #e0e0e0;
                    background: white;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                ">\uCDE8\uC18C</button>
                <button id="canvasTextSaveBtn" style="
                    padding: 10px 20px;
                    background: #4CAF50;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                ">\uC800\uC7A5</button>
            </div>
        </div>
    `;
    const overlay = document.createElement("div");
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.5);
        z-index: 9999;
    `;
    document.body.appendChild(overlay);
    document.body.appendChild(modal);
    const textarea = document.getElementById("canvasTextEditArea");
    const cancelBtn = document.getElementById("canvasTextCancelBtn");
    const saveBtn = document.getElementById("canvasTextSaveBtn");
    textarea.value = currentText;
    textarea.focus();
    textarea.select();
    textarea.addEventListener("focus", () => {
      textarea.style.borderColor = "#4CAF50";
    });
    textarea.addEventListener("blur", () => {
      textarea.style.borderColor = "#e0e0e0";
    });
    cancelBtn.addEventListener("mouseenter", () => {
      cancelBtn.style.background = "#f5f5f5";
      cancelBtn.style.borderColor = "#ccc";
    });
    cancelBtn.addEventListener("mouseleave", () => {
      cancelBtn.style.background = "white";
      cancelBtn.style.borderColor = "#e0e0e0";
    });
    saveBtn.addEventListener("mouseenter", () => {
      saveBtn.style.background = "#45a049";
    });
    saveBtn.addEventListener("mouseleave", () => {
      saveBtn.style.background = "#4CAF50";
    });
    const saveText = async () => {
      const newText = textarea.value;
      const lines = newText.split("\n");
      while (textElement.firstChild) {
        textElement.removeChild(textElement.firstChild);
      }
      if (!textElement.hasAttribute("xml:space")) {
        textElement.setAttribute("xml:space", "preserve");
      }
      if (lines.length === 1) {
        textElement.textContent = lines[0];
      } else {
        const x = textElement.getAttribute("x") || "0";
        const fontSize = parseInt(textElement.getAttribute("font-size") || "14");
        lines.forEach((line, index) => {
          const tspan = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
          tspan.setAttribute("x", x);
          tspan.setAttribute("dy", index === 0 ? "0" : `${fontSize * 1.2}`);
          tspan.setAttribute("xml:space", "preserve");
          tspan.textContent = line || " ";
          textElement.appendChild(tspan);
        });
      }
      const canvasElement = canvasElements.find((el) => el.id === elementId);
      if (canvasElement && canvasElement.type === "text") {
        canvasElement.text = newText;
        try {
          await postgresApi.updateCanvasElement(canvasElement);
          console.log("\uD14D\uC2A4\uD2B8 \uC5C5\uB370\uC774\uD2B8 \uC800\uC7A5\uB428");
        } catch (error) {
          console.error("\uD14D\uC2A4\uD2B8 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328:", error);
        }
      }
      document.body.removeChild(modal);
      document.body.removeChild(overlay);
    };
    document.getElementById("canvasTextSaveBtn")?.addEventListener("click", saveText);
    document.getElementById("canvasTextCancelBtn")?.addEventListener("click", () => {
      document.body.removeChild(modal);
      document.body.removeChild(overlay);
    });
    textarea.addEventListener("keydown", (e) => {
      if (e.key === " ") {
        e.stopPropagation();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        saveText();
      } else if (e.key === "Escape") {
        e.preventDefault();
        saveText();
      }
    });
  }
  async function toggleTextStyle(style) {
    if (!selectedCanvasElement || selectedCanvasElement.tagName !== "text") return;
    const textElement = selectedCanvasElement;
    const elementId = textElement.getAttribute("data-element-id");
    if (!elementId) return;
    const canvasElement = canvasElements.find((el) => el.id === elementId);
    if (!canvasElement || canvasElement.type !== "text") return;
    switch (style) {
      case "bold":
        const currentWeight = textElement.getAttribute("font-weight");
        const newWeight = currentWeight === "bold" ? "normal" : "bold";
        textElement.setAttribute("font-weight", newWeight);
        canvasElement.fontWeight = newWeight;
        break;
      case "italic":
        const currentStyle = textElement.getAttribute("font-style");
        const newStyle = currentStyle === "italic" ? "normal" : "italic";
        textElement.setAttribute("font-style", newStyle);
        canvasElement.fontStyle = newStyle;
        break;
      case "underline":
        const currentDecoration = textElement.getAttribute("text-decoration");
        const newDecoration = currentDecoration === "underline" ? "none" : "underline";
        textElement.setAttribute("text-decoration", newDecoration);
        canvasElement.textDecoration = newDecoration;
        break;
    }
    try {
      await postgresApi.updateCanvasElement(canvasElement);
    } catch (error) {
      console.error("\uD14D\uC2A4\uD2B8 \uC2A4\uD0C0\uC77C \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328:", error);
    }
  }
  async function updateSelectedTextSize(size) {
    if (!selectedCanvasElement || selectedCanvasElement.tagName !== "text") return;
    selectedCanvasElement.setAttribute("font-size", size);
    const elementId = selectedCanvasElement.getAttribute("data-element-id");
    if (elementId) {
      const canvasElement = canvasElements.find((el) => el.id === elementId);
      if (canvasElement && canvasElement.type === "text") {
        canvasElement.fontSize = parseInt(size);
        try {
          await postgresApi.updateCanvasElement(canvasElement);
        } catch (error) {
          console.error("\uD14D\uC2A4\uD2B8 \uD06C\uAE30 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328:", error);
        }
      }
    }
  }
  async function updateSelectedTextColor(color) {
    if (!selectedCanvasElement || selectedCanvasElement.tagName !== "text") return;
    selectedCanvasElement.setAttribute("fill", color);
    const elementId = selectedCanvasElement.getAttribute("data-element-id");
    if (elementId) {
      const canvasElement = canvasElements.find((el) => el.id === elementId);
      if (canvasElement && canvasElement.type === "text") {
        canvasElement.fill = color;
        try {
          await postgresApi.updateCanvasElement(canvasElement);
        } catch (error) {
          console.error("\uD14D\uC2A4\uD2B8 \uC0C9\uC0C1 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328:", error);
        }
      }
    }
  }
  function makeCanvasElementDraggable(element) {
    let isDragging2 = false;
    let startX = 0, startY = 0;
    let originalX = 0, originalY = 0;
    let animationFrameId = null;
    if (!element.style.transform) {
      element.style.transform = "translate(0, 0)";
    }
    const handleMouseDown = (e) => {
      const target = e.target;
      if (target !== element && target.parentElement !== element) return;
      if (element.getAttribute("data-resizing") === "true") return;
      isDragging2 = true;
      startX = e.clientX;
      startY = e.clientY;
      if (element.tagName === "text") {
        originalX = parseFloat(element.getAttribute("x") || "0");
        originalY = parseFloat(element.getAttribute("y") || "0");
      } else if (element.tagName === "rect") {
        originalX = parseFloat(element.getAttribute("x") || "0");
        originalY = parseFloat(element.getAttribute("y") || "0");
      }
      element.style.userSelect = "none";
      element.style.cursor = "grabbing";
      element.style.zIndex = "1000";
      element.classList.add("dragging");
      e.preventDefault();
      e.stopPropagation();
    };
    const updatePosition = (clientX, clientY) => {
      if (!isDragging2) return;
      const dx = (clientX - startX) / canvasZoom;
      const dy = (clientY - startY) / canvasZoom;
      element.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const handleMouseMove = (e) => {
      if (!isDragging2) return;
      e.preventDefault();
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      animationFrameId = requestAnimationFrame(() => {
        updatePosition(e.clientX, e.clientY);
      });
    };
    const handleMouseUp = async (e) => {
      if (!isDragging2) return;
      isDragging2 = false;
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      const dx = (e.clientX - startX) / canvasZoom;
      const dy = (e.clientY - startY) / canvasZoom;
      const finalX = originalX + dx;
      const finalY = originalY + dy;
      element.style.transform = "translate(0, 0)";
      if (element.tagName === "text") {
        element.setAttribute("x", finalX.toString());
        element.setAttribute("y", finalY.toString());
        const tspans = element.querySelectorAll("tspan");
        tspans.forEach((tspan) => {
          tspan.setAttribute("x", finalX.toString());
        });
      } else if (element.tagName === "rect") {
        element.setAttribute("x", finalX.toString());
        element.setAttribute("y", finalY.toString());
      }
      element.style.userSelect = "";
      element.style.cursor = "move";
      element.style.zIndex = "";
      element.classList.remove("dragging");
      const elementId = element.getAttribute("data-element-id");
      if (elementId) {
        const canvasElement = canvasElements.find((el) => el.id === elementId);
        if (canvasElement) {
          canvasElement.x = finalX;
          canvasElement.y = finalY;
          postgresApi.updateCanvasElement(canvasElement).catch((error) => {
            console.error("\uC694\uC18C \uC704\uCE58 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328:", error);
          });
        }
      }
    };
    element.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  }
  function makeCanvasElementResizable(element) {
    if (element.tagName !== "rect") return;
    let isResizing2 = false;
    let startX = 0, startY = 0;
    let startWidth = 0, startHeight = 0;
    let originalX = 0, originalY = 0;
    const handleMouseDown = (e) => {
      const rect = element.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x > rect.width - 10 && y > rect.height - 10) {
        isResizing2 = true;
        startX = e.clientX;
        startY = e.clientY;
        startWidth = parseFloat(element.getAttribute("width") || "0");
        startHeight = parseFloat(element.getAttribute("height") || "0");
        originalX = parseFloat(element.getAttribute("x") || "0");
        originalY = parseFloat(element.getAttribute("y") || "0");
        element.setAttribute("data-resizing", "true");
        e.stopPropagation();
        e.preventDefault();
      }
    };
    const handleMouseMove = (e) => {
      if (!isResizing2) return;
      e.preventDefault();
      e.stopPropagation();
      const dx = (e.clientX - startX) / canvasZoom;
      const dy = (e.clientY - startY) / canvasZoom;
      const newWidth = Math.max(20, startWidth + dx);
      const newHeight = Math.max(20, startHeight + dy);
      element.setAttribute("width", newWidth.toString());
      element.setAttribute("height", newHeight.toString());
      element.setAttribute("x", originalX.toString());
      element.setAttribute("y", originalY.toString());
    };
    const handleMouseUp = async () => {
      if (isResizing2) {
        isResizing2 = false;
        element.removeAttribute("data-resizing");
        const elementId = element.getAttribute("data-element-id");
        if (elementId) {
          const canvasElement = canvasElements.find((el) => el.id === elementId);
          if (canvasElement && canvasElement.type === "rect") {
            canvasElement.width = parseFloat(element.getAttribute("width") || "0");
            canvasElement.height = parseFloat(element.getAttribute("height") || "0");
            canvasElement.x = originalX;
            canvasElement.y = originalY;
            try {
              await postgresApi.updateCanvasElement(canvasElement);
              console.log("\uB3C4\uD615 \uD06C\uAE30 \uC5C5\uB370\uC774\uD2B8 \uC800\uC7A5\uB428");
            } catch (error) {
              console.error("\uB3C4\uD615 \uD06C\uAE30 \uC5C5\uB370\uC774\uD2B8 \uC2E4\uD328:", error);
            }
          }
        }
      }
    };
    element.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    element.addEventListener("mousemove", (e) => {
      const rect = element.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x > rect.width - 10 && y > rect.height - 10) {
        element.style.cursor = "nwse-resize";
      } else {
        element.style.cursor = "move";
      }
    });
  }
  function renderCanvasElement(element) {
    const content = document.getElementById("canvasContent");
    if (!content) return;
    const existingElement = content.querySelector(`[data-element-id="${element.id}"]`);
    if (existingElement) {
      if (existingElement.tagName === "text") {
        existingElement.setAttribute("x", element.x.toString());
        existingElement.setAttribute("y", element.y.toString());
        existingElement.textContent = element.text || "";
      } else if (existingElement.tagName === "rect") {
        existingElement.setAttribute("x", element.x.toString());
        existingElement.setAttribute("y", element.y.toString());
        existingElement.setAttribute("width", (element.width || 100).toString());
        existingElement.setAttribute("height", (element.height || 60).toString());
      }
      return;
    }
    let svgElement;
    switch (element.type) {
      case "text":
        svgElement = document.createElementNS("http://www.w3.org/2000/svg", "text");
        svgElement.setAttribute("x", element.x.toString());
        svgElement.setAttribute("y", element.y.toString());
        svgElement.setAttribute("font-size", (element.fontSize || 14).toString());
        svgElement.setAttribute("fill", element.fill || "#000000");
        svgElement.setAttribute("xml:space", "preserve");
        if (element.fontWeight === "bold") svgElement.setAttribute("font-weight", "bold");
        if (element.fontStyle === "italic") svgElement.setAttribute("font-style", "italic");
        if (element.textDecoration === "underline") svgElement.setAttribute("text-decoration", "underline");
        svgElement.setAttribute("cursor", "move");
        svgElement.classList.add("canvas-element", "canvas-text");
        const text = element.text || "";
        const lines = text.split("\n");
        if (lines.length === 1) {
          svgElement.textContent = lines[0];
        } else {
          const fontSize = element.fontSize || 14;
          lines.forEach((line, index) => {
            const tspan = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
            tspan.setAttribute("x", element.x.toString());
            tspan.setAttribute("dy", index === 0 ? "0" : `${fontSize * 1.2}`);
            tspan.setAttribute("xml:space", "preserve");
            tspan.textContent = line || " ";
            svgElement.appendChild(tspan);
          });
        }
        break;
      case "rect":
        svgElement = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        svgElement.setAttribute("x", element.x.toString());
        svgElement.setAttribute("y", element.y.toString());
        svgElement.setAttribute("width", (element.width || 100).toString());
        svgElement.setAttribute("height", (element.height || 60).toString());
        svgElement.setAttribute("fill", element.fill || "#ffffff");
        svgElement.setAttribute("stroke", element.stroke || "#000000");
        svgElement.setAttribute("stroke-width", (element.strokeWidth || 2).toString());
        svgElement.setAttribute("rx", "5");
        svgElement.setAttribute("cursor", "move");
        svgElement.classList.add("canvas-element", "canvas-shape");
        makeCanvasElementResizable(svgElement);
        break;
      default:
        return;
    }
    svgElement.setAttribute("data-element-id", element.id);
    svgElement.setAttribute("data-element-type", element.type);
    makeCanvasElementDraggable(svgElement);
    content.appendChild(svgElement);
  }
  async function renderAllCanvasElements() {
    const content = document.getElementById("canvasContent");
    if (!content) return;
    const elementsToRemove = content.querySelectorAll("[data-element-id]");
    elementsToRemove.forEach((el) => el.remove());
    canvasElements.forEach((element) => {
      renderCanvasElement(element);
    });
  }
  async function loadCanvasElements() {
    try {
      const elements = await postgresApi.getAllCanvasElements();
      canvasElements = elements;
      console.log(`Canvas \uC694\uC18C ${elements.length}\uAC1C \uB85C\uB4DC\uB428`);
    } catch (error) {
      console.error("Canvas \uC694\uC18C \uB85C\uB4DC \uC2E4\uD328:", error);
      canvasElements = [];
    }
  }
  async function deleteCanvasElement(element) {
    const elementId = element.getAttribute("data-element-id");
    if (!elementId) return;
    element.remove();
    canvasElements = canvasElements.filter((el) => el.id !== elementId);
    if (selectedCanvasElement === element) {
      selectedCanvasElement = null;
    }
    try {
      await postgresApi.deleteCanvasElement(elementId);
      console.log(`Canvas \uC694\uC18C \uC0AD\uC81C\uB428: ${elementId}`);
    } catch (error) {
      console.error("Canvas \uC694\uC18C \uC0AD\uC81C \uC2E4\uD328:", error);
    }
  }
  if (typeof window !== "undefined") {
    window.renderCanvas = renderCanvas;
    window.currentView = currentView;
  }
  var createPhoenixSocketManager = () => {
    let socket = null;
    let channel = null;
    let projectId = null;
    let callbacks = {};
    let isConnecting2 = false;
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
      channel.on("canvas:note:updated", (payload) => {
        console.log("[PhoenixSocket] Received canvas:note:updated", payload);
        if (callbacks.onCanvasNoteUpdated) {
          callbacks.onCanvasNoteUpdated(payload);
        }
      });
      channel.on("canvas:note:deleted", (payload) => {
        console.log("[PhoenixSocket] Received canvas:note:deleted", payload);
        if (callbacks.onCanvasNoteDeleted) {
          callbacks.onCanvasNoteDeleted(payload);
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
        if (isConnecting2) {
          console.log("[PhoenixSocket] Connection already in progress");
          return;
        }
        isConnecting2 = true;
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
          isConnecting2 = false;
        });
        socket.onClose(() => {
          console.log("[PhoenixSocket] Connection closed");
          isConnecting2 = false;
        });
        socket.onError((error) => {
          console.error("[PhoenixSocket] Connection error:", error);
          isConnecting2 = false;
        });
      },
      /**
       * Join a project channel
       */
      joinProject: (pId, cb) => {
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
          channel = socket.channel(`project:${pId}`, {});
          setupChannelListeners();
          channel.join().receive("ok", (resp) => {
            console.log("[PhoenixSocket] Joined project channel successfully", resp);
            resolve();
          }).receive("error", (resp) => {
            console.error("[PhoenixSocket] Unable to join project channel", resp);
            reject(new Error(resp.reason || "Failed to join channel"));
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
        isConnecting2 = false;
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
  async function initRealtimeSync(projectId) {
    try {
      console.log("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uCD08\uAE30\uD654 \uC911...", projectId);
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
          if (payload.taskId) {
            await handleTaskDeletion(payload.taskId);
          }
        },
        // 작업 순서 변경 이벤트 수신
        onTasksReordered: async (payload) => {
          console.log("[SyncManager] \uC791\uC5C5 \uC21C\uC11C \uBCC0\uACBD \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          await reloadTasksFromServer();
        },
        // Canvas 노트 수정 이벤트 수신
        onCanvasNoteUpdated: async (payload) => {
          console.log("[SyncManager] Canvas \uB178\uD2B8 \uC218\uC815 \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          if (typeof renderCanvas === "function" && window.currentView === "canvas") {
            if (typeof canvasStorage !== "undefined" && canvasStorage.invalidateCache) {
              canvasStorage.invalidateCache();
            }
            renderCanvas();
          }
        },
        // Canvas 노트 삭제 이벤트 수신
        onCanvasNoteDeleted: async (payload) => {
          console.log("[SyncManager] Canvas \uB178\uD2B8 \uC0AD\uC81C \uC774\uBCA4\uD2B8 \uC218\uC2E0:", payload);
          if (typeof renderCanvas === "function" && window.currentView === "canvas") {
            if (typeof canvasStorage !== "undefined" && canvasStorage.invalidateCache) {
              canvasStorage.invalidateCache();
            }
            renderCanvas();
          }
        }
      });
      realtimeSyncEnabled = true;
      console.log("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uD65C\uC131\uD654\uB428");
    } catch (error) {
      console.error("[SyncManager] \uC2E4\uC2DC\uAC04 \uB3D9\uAE30\uD654 \uCD08\uAE30\uD654 \uC2E4\uD328:", error);
      realtimeSyncEnabled = false;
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
        if (typeof renderCanvas === "function" && window.currentView === "canvas") {
          console.log("[SyncManager] Canvas \uB80C\uB354\uB9C1 \uC911...");
          renderCanvas();
        }
        await validateDataSync();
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
  async function syncTaskToCanvas(task) {
    try {
      const allData = await canvasStorage.loadAllCanvasData();
      const canvasNotes2 = allData.notes;
      let notesUpdated = false;
      for (const note of canvasNotes2) {
        if (note.taskId === task.id) {
          note.title = task.name;
          note.content = task.description || "";
          notesUpdated = true;
        }
      }
      if (notesUpdated) {
        await canvasStorage.saveAllCanvasData(
          canvasNotes2,
          allData.connections,
          allData.state || { zoom: 1, panX: 0, panY: 0 }
        );
        if (typeof renderCanvas === "function" && window.currentView === "canvas") {
          renderCanvas();
        }
        console.log(`Canvas \uB178\uD2B8 \uB3D9\uAE30\uD654 \uC644\uB8CC: ${task.name}`);
      }
    } catch (error) {
      console.error("Canvas \uB178\uD2B8 \uB3D9\uAE30\uD654 \uC2E4\uD328:", error);
    }
  }
  async function handleTaskDeletion(taskId) {
    try {
      const allData = await canvasStorage.loadAllCanvasData();
      const canvasNotes2 = allData.notes;
      let notesUpdated = false;
      for (const note of canvasNotes2) {
        if (note.taskId === taskId) {
          note.taskId = void 0;
          notesUpdated = true;
        }
      }
      if (notesUpdated) {
        await canvasStorage.saveAllCanvasData(
          canvasNotes2,
          allData.connections,
          allData.state || { zoom: 1, panX: 0, panY: 0 }
        );
        if (typeof renderCanvas === "function" && window.currentView === "canvas") {
          renderCanvas();
        }
        console.log(`\uC791\uC5C5 \uC0AD\uC81C\uB85C \uC778\uD55C Canvas \uB178\uD2B8 \uC5F0\uACB0 \uD574\uC81C: ${taskId}`);
      }
    } catch (error) {
      console.error("Canvas \uB178\uD2B8 \uC5F0\uACB0 \uD574\uC81C \uC2E4\uD328:", error);
    }
  }
  async function validateDataSync() {
    try {
      const allData = await canvasStorage.loadAllCanvasData();
      const canvasNotes2 = allData.notes;
      let notesUpdated = false;
      for (const note of canvasNotes2) {
        if (note.taskId) {
          const task = window.tasks?.find((t) => t.id === note.taskId);
          if (!task) {
            note.taskId = void 0;
            notesUpdated = true;
          } else if (note.title !== task.name || note.content !== (task.description || "")) {
            note.title = task.name;
            note.content = task.description || "";
            notesUpdated = true;
          }
        }
      }
      if (notesUpdated) {
        console.log("\uB370\uC774\uD130 \uB3D9\uAE30\uD654 \uD544\uC694:", canvasNotes2.filter((n) => n.taskId).length, "\uAC1C \uB178\uD2B8");
        await canvasStorage.saveAllCanvasData(
          canvasNotes2,
          allData.connections,
          allData.state || { zoom: 1, panX: 0, panY: 0 }
        );
        console.log("\uB370\uC774\uD130 \uB3D9\uAE30\uD654 \uAC80\uC99D \uBC0F \uC218\uC815 \uC644\uB8CC");
      } else {
        console.log("\uB370\uC774\uD130 \uB3D9\uAE30\uD654 \uD544\uC694 \uC5C6\uC74C - \uBAA8\uB4E0 \uB370\uC774\uD130\uAC00 \uC77C\uCE58\uD568");
      }
    } catch (error) {
      console.error("\uB370\uC774\uD130 \uB3D9\uAE30\uD654 \uAC80\uC99D \uC2E4\uD328:", error);
    }
  }
  function initCrossTabSync() {
    window.addEventListener("storage", (e) => {
      if (e.key === "ganttTasks" && e.newValue) {
        console.log("\uB2E4\uB978 \uD0ED\uC5D0\uC11C Gantt \uB370\uC774\uD130 \uBCC0\uACBD \uAC10\uC9C0");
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
          console.error("\uC791\uC5C5 \uB370\uC774\uD130 \uB85C\uB4DC \uC2E4\uD328:", error);
        }
        validateDataSync();
        if (window.currentView === "gantt" && typeof renderGantt === "function") {
          renderGantt();
        }
      }
    });
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("canvas-sync");
      const currentTabId = window.performance.now();
      channel.addEventListener("message", (event) => {
        if (event.data.type === "canvas-updated") {
          if (event.data.tabId === currentTabId) {
            return;
          }
          console.log("\uB2E4\uB978 \uD0ED\uC5D0\uC11C Canvas \uB370\uC774\uD130 \uBCC0\uACBD \uAC10\uC9C0");
          if (window.currentView === "canvas" && typeof renderCanvas === "function") {
            if (typeof canvasStorage !== "undefined" && canvasStorage.invalidateCache) {
              canvasStorage.invalidateCache();
            }
            renderCanvas();
          }
        }
      });
    }
  }
  var CURRENT_TAB_ID = window.performance.now();
  function notifyCanvasUpdate() {
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("canvas-sync");
      channel.postMessage({
        type: "canvas-updated",
        timestamp: Date.now(),
        tabId: CURRENT_TAB_ID
        // 현재 탭 ID 사용
      });
    }
  }
  document.addEventListener("DOMContentLoaded", () => {
    initCrossTabSync();
    setTimeout(() => {
      if (typeof canvasStorage !== "undefined") {
        validateDataSync();
      }
    }, 2e3);
  });
  window.initRealtimeSync = initRealtimeSync;
  window.broadcastTaskChange = broadcastTaskChange;
  window.handleTaskDeletion = handleTaskDeletion;
  window.syncTaskToCanvas = syncTaskToCanvas;
  window.notifyCanvasUpdate = notifyCanvasUpdate;
  window.validateDataSync = validateDataSync;
  async function initializeApp() {
    setDefaultTaskProperties();
    await loadTasksOrder();
    const savedTaskListWidth = localStorage.getItem("ganttTaskListWidth");
    if (savedTaskListWidth) {
      taskListPanel.style.width = savedTaskListWidth;
    }
    const projectId = window.postgresApi?.getCurrentProject();
    if (projectId && typeof initRealtimeSync === "function") {
      console.log("[Main] Initializing realtime sync for project:", projectId);
      initRealtimeSync(projectId).catch((error) => {
        console.error("[Main] Failed to initialize realtime sync:", error);
      });
    }
    renderGantt();
  }
  document.addEventListener("DOMContentLoaded", initializeApp);
})();
//# sourceMappingURL=app.bundle.js.map
