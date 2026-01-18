document.addEventListener("DOMContentLoaded", () => {
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll("#view-port > section");
  navLinks.forEach(link => {
    link.addEventListener("click", () => {
      navLinks.forEach(btn => btn.classList.remove("active"));
      sections.forEach(s => s.classList.add("hidden"));
      link.classList.add("active");
      const targetId = link.dataset.target;
      const target = document.getElementById(targetId);
      if (target) target.classList.remove("hidden");
    });
  });


  const modal = document.getElementById("modal-add");
  const titleInput = document.getElementById("in-title");
  const catInput = document.getElementById("in-cat");
  const priInput = document.getElementById("in-pri");

  const lists = {
    todo: document.getElementById("todo-list"),
    doing: document.getElementById("progress-list"),
    done: document.getElementById("done-list"),
  };

  let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

  function openModal() {
    if (modal) modal.style.display = "flex";
  }
  function closeModal() {
    if (modal) modal.style.display = "none";
  }

  function saveData() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }

  function formatTime(seconds) {
    const s = Number(seconds) || 0;
    const hh = Math.floor(s / 3600)
      .toString()
      .padStart(2, "0");
    const mm = Math.floor((s % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const ss = Math.floor(s % 60)
      .toString()
      .padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }

  function renderKanban() {
    const cols = {
      todo: "todo-list",
      doing: "progress-list",
      done: "done-list",
    };

    const counts = { todo: 0, doing: 0, done: 0 };

    Object.values(cols).forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = "";
    });

    tasks.forEach(t => {
      if (!t.status) t.status = "todo";
      counts[t.status]++;

      const card = document.createElement("div");
      card.className = `task-card priority-${t.priority || "p2"}`;
      card.dataset.taskId = t.id;
      card.draggable = true; 

      card.innerHTML = `
            <div class="task-header">
                <span class="category">${t.category}</span>
                <button class="delete-btn" type="button">
                    <i class="fas fa-trash"></i>
                </button>
            </div>

            <h4 class="task-title">${t.title}</h4>

            <div class="task-footer">
                <span class="task-time">${formatTime(t.time || 0)}</span>
                ${
                  t.status !== "done"
                    ? `<button class="toggle-timer" type="button">
                            <i class="fas ${
                              t.active ? "fa-pause" : "fa-play"
                            }"></i>
                          </button>`
                    : ""
                }
            </div>
        `;

      card.addEventListener("dragstart", e => {
        e.dataTransfer.setData("text/plain", t.id);
      });

      document.getElementById(cols[t.status]).appendChild(card);

      card
        .querySelector(".delete-btn")
        .addEventListener("click", () => deleteTask(t.id));

      const toggleBtn = card.querySelector(".toggle-timer");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => toggleTaskTimer(t.id));
      }
    });

    document.getElementById("count-todo").innerText = counts.todo;
    document.getElementById("count-doing").innerText = counts.doing;
    document.getElementById("count-done").innerText = counts.done;
  }
  let currentViewId = "todo";
  navLinks.forEach(link => {
  link.addEventListener("click", () => {
    navLinks.forEach(btn => btn.classList.remove("active"));
    sections.forEach(s => s.classList.add("hidden"));
    link.classList.add("active");
    const targetId = link.dataset.target;
    const target = document.getElementById(targetId);
    if (target) target.classList.remove("hidden");

    currentViewId = targetId;
  });
});

function createTask() {
  if (!titleInput) return alert("Form not found");
  const title = titleInput.value.trim();
  if (!title) return alert("Enter title");
  const startDate = document.getElementById("in-start").value;
  const endDate = document.getElementById("in-end").value;

  if (!startDate || !endDate) {
    alert("Select start & end date");
    return;
  }

  const newTask = {
    id: "t-" + Date.now(),
    title,
    category: catInput.value,
    priority: priInput.value,
    status: "todo",
    time: 0,
    active: false,
    startDate,
    endDate,
    progress: 0,
  };

  tasks.unshift(newTask);
  saveData();
  renderKanban();
  renderTimelineUpdate();
  location.reload();
  titleInput.value = "";
  closeModal();

  
  sections.forEach(s => s.classList.add("hidden"));
  const current = document.getElementById(currentViewId);
  if (current) current.classList.remove("hidden");

  navLinks.forEach(btn => btn.classList.remove("active"));
  const activeLink = document.querySelector(`.nav-link[data-target="${currentViewId}"]`);
  if (activeLink) activeLink.classList.add("active");
}


  function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveData();
    renderKanban();
    renderTimelineUpdate();
    

  }

  function toggleTaskTimer(id) {
    tasks = tasks.map(t => {
      if (t.id === id) {
        t.active = !t.active;
        if (t.active) t.status = "doing";
      } else {
        t.active = false;
      }
      return t;
    });
    saveData();
    renderKanban();
    renderDonutChart();
    renderActiveMission();
    updateStats();
  }

  
  setInterval(() => {
    const active = tasks.find(t => t.active);
    if (active) {
      active.time = (active.time || 0) + 1;
      saveData();

      // تحديث الكارت
      const card = document.querySelector(`[data-task-id="${active.id}"]`);
      if (card) {
        const timeEl = card.querySelector(".task-time");
        if (timeEl) timeEl.innerText = formatTime(active.time);
      }
    }

    
    updateGlobalTimer();
    renderDonutChart();
    renderActiveMission();
    updateStats();
    renderTimelineUpdate();
  }, 1000);

  
  Object.values(lists).forEach(list => {
    if (!list) return;

    list.addEventListener("dragover", e => e.preventDefault());

    list.addEventListener("drop", e => {
      e.preventDefault();

      const id = e.dataTransfer.getData("text/plain");
      const task = tasks.find(t => t.id === id);
      if (!task) return;

      const newStatus = list.getAttribute("data-status");
      task.status = newStatus;

      
      if (newStatus === "doing") {
        tasks.forEach(t => (t.active = false)); 
        task.active = true;
      } else {
        task.active = false; 
      }

      saveData();
      renderKanban();
      renderDonutChart();
      renderActiveMission();
      updateStats();
     
    });
  });


  window.openModal = openModal;
  window.closeModal = closeModal;
  window.createTask = createTask;

 
  const addNewBtn = document.querySelector(".add-new-btn");
  if (addNewBtn) addNewBtn.addEventListener("click", openModal);

  function updateGlobalTimer() {
    const titleEl = document.getElementById("active-task-title");
    const timerEl = document.getElementById("global-timer");

    const activeTask = tasks.find(t => t.active);

    if (activeTask) {
      if (titleEl) titleEl.innerText = activeTask.title;
      if (timerEl)
        timerEl.innerHTML = `<i class="fa-solid fa-clock"></i>${formatTime(
          activeTask.time
        )}`;
    } else {
      if (titleEl) titleEl.innerText = "No Active Task";
      if (timerEl)
        timerEl.innerHTML = `<i class="fa-solid fa-clock"></i>00:00:00`;
    }
  }

  function renderDonutChart() {
    const colors = {
      Work: "#4f46e5",
      Study: "#f43f5e",
      Personal: "#f59e0b",
      Health: "#10b981",
    };

    const totals = {};
    let totalTime = 0;

    tasks.forEach(t => {
      totals[t.category] = (totals[t.category] || 0) + t.time;
      totalTime += t.time;
    });

    let currentDeg = 0;
    let gradientParts = [];

    Object.keys(colors).forEach(cat => {
      const value = totals[cat] || 0;
      const deg = totalTime ? (value / totalTime) * 360 : 0;
      gradientParts.push(
        `${colors[cat]} ${currentDeg}deg ${currentDeg + deg}deg`
      );
      currentDeg += deg;
    });

    document.querySelector(
      ".donut"
    ).style.background = `conic-gradient(${gradientParts.join(",")})`;

    const efficiency = totalTime
      ? Math.round(
          (tasks
            .filter(t => t.status === "done")
            .reduce((a, t) => a + t.time, 0) /
            totalTime) *
            100
        )
      : 0;

    document.getElementById("donut-total").innerText = efficiency + "%";
  }

  function updateStats() {
    const timeFocusEl = document.getElementById("stat-time-focus");
    const completedEl = document.getElementById("stat-completed");
    const efficiencyEl = document.getElementById("stat-efficiency");
    const streakEl = document.getElementById("stat-streak");

   
    const totalSeconds = tasks.reduce((sum, t) => sum + (t.time || 0), 0);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (timeFocusEl) timeFocusEl.innerText = `${hours}h ${minutes}m`;

    
    const completedCount = tasks.filter(t => t.status === "done").length;
    if (completedEl) completedEl.innerText = completedCount;

    
    const doneSeconds = tasks
      .filter(t => t.status === "done")
      .reduce((sum, t) => sum + (t.time || 0), 0);
    const efficiency = totalSeconds
      ? Math.round((doneSeconds / totalSeconds) * 100)
      : 0;
    if (efficiencyEl) efficiencyEl.innerText = efficiency + "%";

   
    const doneTasksDates = tasks
      .filter(t => t.status === "done")
      .map(t => new Date(parseInt(t.id.substring(2))))
      .sort((a, b) => b - a);

    let streak = 0;
    let today = new Date();
    for (let i = 0; i < doneTasksDates.length; i++) {
      const diffDays = Math.floor(
        (today - doneTasksDates[i]) / (1000 * 3600 * 24)
      );
      if (diffDays === streak) streak++;
      else break;
    }
    if (streakEl) streakEl.innerText = `${streak} Days`;
  }

  function renderActiveMission() {
    const dashboardRecent = document.getElementById("dashboard-recent");
    if (!dashboardRecent) return;

    
    const activeTask = tasks.find(t => t.active);

    if (!activeTask) {
      
      dashboardRecent.innerHTML = `<div style="padding:32px;text-align:center;color:#cbd5e1;font-weight:700;border:2px dashed #e2e8f0;border-radius:32px;">No active missions</div>`;
      return;
    }

    
    dashboardRecent.innerHTML = `
        <div style="background:white;padding:20px;border-radius:32px;display:flex;gap:16px;border:1px solid #f1f5f9;box-shadow:0 1px 3px rgba(0,0,0,0.1);margin-bottom:16px;">
            <div style="width:48px;height:48px;background:#4f46e5;border-radius:16px;display:flex;align-items:center;justify-content:center;color:white;" class="active-timer-glow">
                <i class="fas fa-bolt"></i>
            </div>
            <div style="flex:1;">
                <h5 style="font-weight:700;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${
                  activeTask.title
                }</h5>
                <p style="font-size:10px;color:#94a3b8;font-weight:700;text-transform:uppercase;">${
                  activeTask.category
                } • ${formatTime(activeTask.time)}</p>
            </div>
            <button onclick="toggleTaskTimer('${
              activeTask.id
            }')" style="padding:12px;background:#f8fafc;border-radius:12px;color:#94a3b8;">
                <i class="fas ${
                  activeTask.active ? "fa-pause" : "fa-play"
                }"></i>
            </button>
        </div>
    `;
  }



  function updateAnalyticsChart() {
    if (typeof Chart === "undefined") return;
    const days = getLastNDays(7);
    const labels = days.map(d =>
      d.toLocaleDateString(undefined, { weekday: "short" })
    );
    const data = days.map(day => {
      const start = day.getTime();
      const end = start + 24 * 3600 * 1000;
      // sum seconds for tasks whose id timestamp falls into this day
      const seconds = tasks.reduce((sum, t) => {
        const tCreated = new Date(parseInt(String(t.id).substring(2)));
        const ts = tCreated.getTime();
        if (ts >= start && ts < end) return sum + (t.time || 0);
        return sum;
      }, 0);
      return +(seconds / 3600).toFixed(2); 
    });

    if (!window.mainChart) initAnalyticsChart();
    if (window.mainChart) {
      window.mainChart.data.labels = labels;
      window.mainChart.data.datasets[0].data = data;
      window.mainChart.update();
    }
  }

  renderKanban();
  renderDonutChart();
  renderActiveMission();
  updateStats();
  initAnalyticsChart();
  updateAnalyticsChart();

  function formatLocalDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}


function renderTimelineUpdate() {
  const range = getTimelineRange(tasks);
  if (!range) return;

  const days = getDaysBetween(range.start, range.end);
  renderTimelineHeader(days);

  const body = document.getElementById("timeline-body");
  if (!body) return;


  body.querySelectorAll(".timeline-row").forEach(row => {
    const exists = tasks.some(t => t.id === row.dataset.taskId);
    if (!exists) row.remove();
  });

  const dayWidth = 80;

  tasks.forEach(task => {
    if (!task.startDate || !task.endDate) return;

    const startIndex = days.findIndex(
      d => formatLocalDate(d) === task.startDate
    );
    const endIndex = days.findIndex(
      d => formatLocalDate(d) === task.endDate
    );

    if (startIndex === -1 || endIndex === -1) return;

    let row = body.querySelector(`[data-task-id="${task.id}"]`);
    if (!row) {
      row = document.createElement("div");
      row.className = "timeline-row";
      row.dataset.taskId = task.id;

      const bar = document.createElement("div");
      bar.className = `task-bar cat-${task.category}`;
      row.appendChild(bar);

      body.appendChild(row); 
    }

    const bar = row.querySelector(".task-bar");
    bar.style.left = `${startIndex * dayWidth}px`;
    bar.style.width = `${(endIndex - startIndex + 1) * dayWidth}px`;
    bar.innerText = task.title;
  });
}


});


function escapeHtml(str) {
  if (typeof str !== "string") return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
// ------------------------------------------------

let pomoTimer,
  pomoTotal = 25 * 60,
  pomoRemaining = 25 * 60,
  pomoRunning = false;
const pomoDisplay = document.getElementById("pomo-timer");
const pomoCircle = document.getElementById("pomo-circle");
const pomoBtn = document.getElementById("pomo-btn");

function updatePomoCircle() {
  const deg = (pomoRemaining / pomoTotal) * 360;
  pomoCircle.style.background = `conic-gradient(#4f46e5 0deg ${deg}deg, rgba(255,255,255,0.1) ${deg}deg 360deg)`;
}

function updatePomoDisplay() {
  const m = Math.floor(pomoRemaining / 60)
    .toString()
    .padStart(2, "0");
  const s = (pomoRemaining % 60).toString().padStart(2, "0");
  pomoDisplay.textContent = `${m}:${s}`;
}

function toggleTimerControl() {
  if (!pomoRunning) startPomo();
  else stopPomo();
}

function startPomo() {
  pomoRunning = true;
  pomoBtn.textContent = "PAUSE";
  pomoCircle.classList.add("active-timer-glow");
  pomoTimer = setInterval(() => {
    if (pomoRemaining > 0) {
      pomoRemaining--;
      updatePomoDisplay();
      updatePomoCircle();
    } else {
      stopPomo();
      alert("Time is up!");
    }
  }, 1000);
}

function stopPomo() {
  pomoRunning = false;
  clearInterval(pomoTimer);
  pomoBtn.textContent = "START";
  pomoCircle.classList.remove("active-timer-glow");
}

function resetPomo() {
  stopPomo();
  pomoRemaining = pomoTotal;
  updatePomoDisplay();
  updatePomoCircle();
}

function togglePomodoro(show) {
  document.getElementById("pomodoro-overlay").style.display = show
    ? "flex"
    : "none";
}


updatePomoDisplay();
updatePomoCircle();


window.openPomodoro = () => togglePomodoro(true);

// ---------------------------------------------------
function getTimelineDays(days = 10) {
  const arr = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    arr.push(d);
  }
  return arr;
}

function renderTimelineHeader(days) {
  const header = document.getElementById("timeline-header");
  if (!header) return;

  header.innerHTML = "";
  header.style.gridTemplateColumns = `repeat(${days.length}, 80px)`;

  const dayNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  days.forEach(d => {
    const el = document.createElement("div");
    el.className = "tl-day";

    const dayName = dayNames[d.getDay()];
    const dayNumber = d.getDate();

    el.innerHTML = `
  <div class="day-name">${dayName}</div>
  <div class="day-number">${dayNumber}</div>
`;

    header.appendChild(el);
  });
}


// -------------------------------
function getTimelineRange(tasks) {
  if (!tasks.length) return null;

  const starts = tasks.map(t => new Date(t.startDate));
  const ends = tasks.map(t => new Date(t.endDate));

  const start = new Date(Math.min(...starts));
  const end = new Date(Math.max(...ends));

  start.setHours(0,0,0,0);
  end.setHours(0,0,0,0);

  return { start, end };
}

function getDaysBetween(start, end) {
  const days = [];
  let current = new Date(start);

  while (current <= end) {
    days.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return days;
}
