(function () {
  "use strict";

  const DATA_URL = "/boxing-home-catalog.json";
  const MODE_KEY = "boxing-home:catalog-mode";
  const SELECTION_KEY = "boxing-home:catalog-workout";
  const GROUPS_KEY = "boxing-home:catalog-groups";
  const SETTINGS_KEY = "boxing-home:catalog-settings";
  const COMBINED_KEY = "boxing-home:combined-session";
  const COMBINED_PENDING_KEY = "boxing-home:combined-pending";
  const PROGRESS_KEY = "boxing-home:progress";
  const GROUP_LABELS = {
    push: "Empurrar",
    pull: "Puxar",
    legs: "Inferiores",
    core: "Core",
  };
  const state = {
    catalog: null,
    mode: readMode(),
    view: "catalog",
    selected: readSelection(),
    activeGroups: readGroups(),
    settings: readSettings(),
    timer: null,
    combined: readCombined(),
    restInterval: null,
    routeResetForCombined: false,
    isOpen: false,
  };

  function readMode() {
    try {
      return localStorage.getItem(MODE_KEY) === "bar_support"
        ? "bar_support"
        : "no_equipment";
    } catch (_) {
      return "no_equipment";
    }
  }

  function readSelection() {
    try {
      const value = JSON.parse(localStorage.getItem(SELECTION_KEY) || "[]");
      return Array.isArray(value) ? value.filter((id) => typeof id === "string") : [];
    } catch (_) {
      return [];
    }
  }

  function readGroups() {
    try {
      const value = JSON.parse(localStorage.getItem(GROUPS_KEY) || "[]");
      return Array.isArray(value) ? value.filter((id) => ["push", "pull", "legs", "core"].includes(id)) : [];
    } catch (_) {
      return [];
    }
  }

  function readCombined() {
    try {
      const value = JSON.parse(localStorage.getItem(COMBINED_KEY) || "null");
      if (!value || !["conditioning", "rest", "boxing"].includes(value.phase) ||
          typeof value.id !== "string" || !Array.isArray(value.exerciseIds)) return null;
      const combined = {
        id: value.id,
        phase: value.phase,
        exerciseIds: value.exerciseIds.filter((id) => typeof id === "string"),
        startedAt: Number(value.startedAt) || Date.now(),
        conditioningLogged: Boolean(value.conditioningLogged),
        restSeconds: boundedNumber(value.restSeconds, 90, 0, 600),
        restRemaining: boundedNumber(value.restRemaining, value.restSeconds || 90, 0, 600),
        restRunning: false,
        restCompleted: Boolean(value.restCompleted),
        restEndsAt: 0,
        error: "",
      };
      if (value.phase === "rest" && value.restRunning && Number(value.restEndsAt)) {
        combined.restRemaining = Math.max(0, Math.ceil((Number(value.restEndsAt) - Date.now()) / 1000));
        combined.restCompleted = combined.restRemaining === 0;
      }
      if (combined.restSeconds === 0) {
        combined.restRemaining = 0;
        combined.restCompleted = true;
      }
      return combined;
    } catch (_) {
      return null;
    }
  }

  function readSettings() {
    try {
      const value = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      if (!value || typeof value !== "object" || Array.isArray(value)) return {};
      const settings = {};
      Object.keys(value).forEach((id) => {
        const item = value[id];
        if (!item || typeof item !== "object") return;
        settings[id] = {
          sets: boundedNumber(item.sets, 3, 1, 10),
          reps: boundedNumber(item.reps, 10, 1, 100),
          seconds: boundedNumber(item.seconds, 30, 5, 300),
        };
      });
      return settings;
    } catch (_) {
      return {};
    }
  }

  function boundedNumber(value, fallback, min, max) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.max(min, Math.min(max, Math.round(number)));
  }

  function getPrescription(id) {
    const saved = state.settings[id] || {};
    return {
      sets: boundedNumber(saved.sets, 3, 1, 10),
      reps: boundedNumber(saved.reps, 10, 1, 100),
      seconds: boundedNumber(saved.seconds, 30, 5, 300),
    };
  }

  function saveState() {
    try {
      localStorage.setItem(MODE_KEY, state.mode);
      localStorage.setItem(SELECTION_KEY, JSON.stringify(state.selected));
      localStorage.setItem(GROUPS_KEY, JSON.stringify(state.activeGroups));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
      localStorage.setItem(COMBINED_KEY, JSON.stringify(state.combined));
    } catch (_) {
      // The catalog remains usable if local storage is unavailable.
    }
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  function getVariant(item) {
    return item.variants ? (item.variants[state.mode] || item.variants.bar_support || Object.values(item.variants)[0]) : item;
  }

  function visibleItems(group) {
    return group.items.filter((item) => !item.variants || item.variants[state.mode] || Object.keys(item.variants).length === 1);
  }

  function catalogOptionCount() {
    return state.catalog.groups.reduce((total, group) => total + visibleItems(group).length, 0);
  }

  function findItem(id) {
    for (const group of state.catalog.groups) {
      const item = group.items.find((entry) => entry.id === id);
      if (item) return { group, item, movement: getVariant(item) };
    }
    return null;
  }

  function isTimedMovement(entry) {
    return Boolean(entry && ((entry.group.id === "core" && /^(prancha|hollow|escalador)/i.test(entry.movement.name)) || entry.group.id === "cardio"));
  }

  function formatTimer(seconds) {
    const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
    const minutes = Math.floor(safeSeconds / 60);
    const remainder = String(safeSeconds % 60).padStart(2, "0");
    return minutes + ":" + remainder;
  }

  function newCombinedId() {
    return "bhc-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function readProgress() {
    const defaults = {
      xp: 0,
      sessions: 0,
      minutes: 0,
      rounds: 0,
      streak: 0,
      lastSession: null,
      history: [],
      achievements: [],
      weeklyGoalMinutes: 60,
    };
    try {
      const value = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
      if (!value || typeof value !== "object" || Array.isArray(value)) return defaults;
      return {
        ...defaults,
        ...value,
        history: Array.isArray(value.history) ? value.history : [],
        achievements: Array.isArray(value.achievements) ? value.achievements : [],
      };
    } catch (_) {
      return defaults;
    }
  }

  function weekStart(dateString) {
    const date = new Date(dateString + "T12:00:00");
    const day = date.getDay();
    date.setDate(date.getDate() + (day === 0 ? -6 : 1 - day));
    return date.toISOString().slice(0, 10);
  }

  function minutesThisWeek(history, today) {
    const currentWeek = weekStart(today);
    return history
      .filter((entry) => entry && typeof entry.date === "string" && weekStart(entry.date) === currentWeek)
      .reduce((total, entry) => total + (Number(entry.minutes) || 0), 0);
  }

  function recordConditioningSession() {
    const session = state.combined;
    if (!session) return false;
    if (session.conditioningLogged) return true;
    try {
      const progress = readProgress();
      if (progress.history.some((entry) =>
        entry && entry.type === "condicionamento" && entry.combinedSessionId === session.id
      )) {
        session.conditioningLogged = true;
        return true;
      }
      const now = Date.now();
      const date = new Date(now).toISOString().slice(0, 10);
      const elapsedSeconds = Math.max(1, Math.round((now - session.startedAt) / 1000));
      const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
      const exercises = session.exerciseIds.map((id) => {
        const entry = findItem(id);
        if (!entry) return null;
        const prescription = getPrescription(id);
        const timed = isTimedMovement(entry);
        return {
          exercise: entry.movement.name,
          group: entry.group.label,
          sets: prescription.sets,
          reps: timed ? null : prescription.reps,
          secondsPerSet: timed ? prescription.seconds : null,
        };
      }).filter(Boolean);
      const repetitions = exercises
        .filter((entry) => entry.reps != null)
        .map((entry) => ({ exercise: entry.exercise, count: entry.sets * entry.reps }));
      const plannedSeconds = exercises.reduce((total, item) => total + item.sets * (item.secondsPerSet != null ? item.secondsPerSet : (item.reps || 0) * 3) + Math.max(0, item.sets - 1) * 30, 0);
      const guard = window.BHGuard
        ? window.BHGuard.evaluate({ type: "condicionamento", name: "Treino combinado — condicionamento", minutes, rounds: 0, durationSeconds: elapsedSeconds, plannedSeconds }, progress, now)
        : { ok: true, xp: Math.max(20, minutes * 4), minutes, noStreak: false };
      if (!guard.ok) {
        session.error = window.BHGuard.message(guard.reason);
        return false;
      }
      if (guard.capped) window.BHGuard.notify("capped");
      const xp = guard.xp;
      const history = [{
        date,
        at: now,
        minutes: guard.minutes,
        rounds: 0,
        xp,
        type: "condicionamento",
        name: "Treino combinado — condicionamento",
        durationSeconds: elapsedSeconds,
        repetitions,
        plannedExercises: exercises,
        combinedSessionId: session.id,
      }, ...progress.history].slice(0, 60);
      const yesterday = new Date(now - 86400000).toISOString().slice(0, 10);
      const streak = guard.noStreak
        ? Math.max(1, Number(progress.streak) || 0)
        : progress.lastSession === yesterday
        ? (Number(progress.streak) || 0) + 1
        : progress.lastSession === date
          ? Number(progress.streak) || 0
          : 1;
      const sessions = (Number(progress.sessions) || 0) + 1;
      const totalMinutes = (Number(progress.minutes) || 0) + guard.minutes;
      const totalXp = (Number(progress.xp) || 0) + xp;
      const achievements = new Set(progress.achievements);
      if (sessions >= 1) achievements.add("primeiro-treino");
      if (sessions >= 10) achievements.add("dez-treinos");
      if (sessions >= 20) achievements.add("vinte-treinos");
      if (totalMinutes >= 100) achievements.add("cem-minutos");
      if (totalXp >= 500) achievements.add("quinhentos-xp");
      if (totalXp >= 1000) achievements.add("mil-xp");
      if (streak >= 3) achievements.add("tres-dias");
      if (streak >= 7) achievements.add("sete-dias");
      if (streak >= 14) achievements.add("quatorze-dias");
      const weeklyGoalMinutes = Number(progress.weeklyGoalMinutes) || 60;
      if (minutesThisWeek(history, date) >= weeklyGoalMinutes) achievements.add("meta-semanal");
      const updated = {
        ...progress,
        xp: totalXp,
        sessions,
        minutes: totalMinutes,
        rounds: Number(progress.rounds) || 0,
        streak,
        lastSession: date,
        dailyXp: { date, xp: guard.ledger != null ? guard.ledger : xp },
        history,
        achievements: [...achievements],
        weeklyGoalMinutes,
      };
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(updated));
      session.conditioningLogged = true;
      session.completedAt = now;
      session.error = "";
      return true;
    } catch (_) {
      return false;
    }
  }

  function startCombined() {
    if (!state.selected.length) return;
    state.combined = {
      id: newCombinedId(),
      phase: "conditioning",
      exerciseIds: state.selected.slice(),
      startedAt: Date.now(),
      conditioningLogged: false,
      restSeconds: 90,
      restRemaining: 90,
      restRunning: false,
      restCompleted: false,
      restEndsAt: 0,
      error: "",
    };
    saveState();
    renderPanel();
  }

  let finishingSession = false;
  function finishSession() {
    const session = state.combined;
    if (!session || finishingSession) return;
    finishingSession = true;
    let gained = 0, done = false;
    try {
      if (state.timer && state.timer.intervalId) clearInterval(state.timer.intervalId);
      state.timer = null;
      if (!session.conditioningLogged && !recordConditioningSession()) {
        session.error = session.error || "Não consegui salvar o condicionamento no histórico. Tente novamente.";
        return renderPanel();
      }
      const progress = readProgress();
      const entry = progress.history.find((e) => e && e.type === "condicionamento" && e.combinedSessionId === session.id);
      const hasBoxing = progress.history.some((e) => e && e.type === "boxe" && e.combinedSessionId === session.id);
      if (entry) {
        gained = Number(entry.xp) || 0;
        if (!hasBoxing && entry.name !== "Condicionamento") {
          entry.name = "Condicionamento";
          try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) {}
        }
      }
      finishCombinedFlow();
      if (window.BHEvolucao) window.BHEvolucao.reconcile();
      done = true;
    } finally {
      finishingSession = false;
    }
    if (done) setTimeout(() => window.alert("Sessão finalizada. XP do condicionamento: +" + gained + ". Não houve XP de boxe nem bônus, porque o boxe não foi feito."), 80);
  }

  function finishConditioning() {
    stopSetRest();
    const session = state.combined;
    if (!session || session.phase !== "conditioning" || session.conditioningLogged) return;
    if (state.timer && state.timer.intervalId) clearInterval(state.timer.intervalId);
    state.timer = null;
    if (!recordConditioningSession()) {
      session.error = "Não consegui salvar o condicionamento no histórico. Tente novamente antes de continuar.";
      return renderPanel();
    }
    session.phase = "rest";
    session.restRemaining = session.restSeconds;
    session.restCompleted = session.restSeconds === 0;
    session.restRunning = false;
    session.restEndsAt = 0;
    saveState();
    renderPanel();
  }

  function saveCombinedSession() {
    saveState();
  }

  function updateRestTimerUI() {
    const session = state.combined;
    if (!session || session.phase !== "rest") return;
    document.querySelectorAll("[data-rest-preset]").forEach((element) => {
      element.textContent = formatTimer(session.restSeconds);
    });
    document.querySelectorAll("[data-rest-display]").forEach((element) => {
      element.textContent = formatTimer(session.restRemaining);
    });
    document.querySelectorAll("[data-rest-status]").forEach((element) => {
      element.textContent = session.restCompleted
        ? "Descanso concluído"
        : session.restRunning
          ? "Descansando"
          : session.restRemaining < session.restSeconds
            ? "Pausado"
            : "Pronto para iniciar";
    });
    document.querySelectorAll("[data-rest-control]").forEach((button) => {
      if (button.dataset.restControl === "start") button.hidden = session.restRunning || session.restCompleted;
      if (button.dataset.restControl === "pause") button.hidden = !session.restRunning;
      if (button.dataset.restControl === "start-boxing") button.hidden = !session.restCompleted;
    });
  }

  function pauseCombinedRest() {
    const session = state.combined;
    if (!session || !session.restRunning) return;
    session.restRemaining = Math.max(0, Math.ceil((session.restEndsAt - Date.now()) / 1000));
    if (state.restInterval) clearInterval(state.restInterval);
    state.restInterval = null;
    session.restRunning = false;
    session.restEndsAt = 0;
    if (session.restRemaining === 0) session.restCompleted = true;
    saveCombinedSession();
    updateRestTimerUI();
  }

  function tickCombinedRest() {
    const session = state.combined;
    if (!session || session.phase !== "rest" || !session.restRunning) return;
    session.restRemaining = Math.max(0, Math.ceil((session.restEndsAt - Date.now()) / 1000));
    if (session.restRemaining === 0) {
      if (state.restInterval) clearInterval(state.restInterval);
      state.restInterval = null;
      session.restRunning = false;
      session.restCompleted = true;
      session.restEndsAt = 0;
      try {
        if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
      } catch (_) {
        // The rest phase still completes when vibration is unavailable.
      }
      saveCombinedSession();
    }
    updateRestTimerUI();
  }

  function startCombinedRest() {
    const session = state.combined;
    if (!session || session.phase !== "rest" || session.restCompleted) return;
    if (session.restSeconds === 0) {
      session.restRemaining = 0;
      session.restCompleted = true;
      saveCombinedSession();
      updateRestTimerUI();
      return;
    }
    if (state.restInterval) clearInterval(state.restInterval);
    const remaining = session.restRemaining > 0 ? session.restRemaining : session.restSeconds;
    session.restRemaining = remaining;
    session.restRunning = true;
    session.restEndsAt = Date.now() + remaining * 1000;
    state.restInterval = setInterval(tickCombinedRest, 250);
    saveCombinedSession();
    updateRestTimerUI();
  }

  function resetCombinedRest() {
    const session = state.combined;
    if (!session || session.phase !== "rest") return;
    if (state.restInterval) clearInterval(state.restInterval);
    state.restInterval = null;
    session.restRemaining = session.restSeconds;
    session.restRunning = false;
    session.restCompleted = session.restSeconds === 0;
    session.restEndsAt = 0;
    saveCombinedSession();
    updateRestTimerUI();
  }

  function changeRestDuration(delta) {
    const session = state.combined;
    if (!session || session.phase !== "rest") return;
    if (session.restRunning) pauseCombinedRest();
    session.restSeconds = Math.max(0, Math.min(600, session.restSeconds + delta * 15));
    session.restRemaining = session.restSeconds;
    session.restCompleted = session.restSeconds === 0;
    session.restEndsAt = 0;
    saveCombinedSession();
    updateRestTimerUI();
  }

  function readPendingCombinedId() {
    try {
      const value = JSON.parse(localStorage.getItem(COMBINED_PENDING_KEY) || "null");
      if (!value || typeof value.id !== "string" || Date.now() - Number(value.createdAt) > 86400000) {
        removePendingCombined();
        return null;
      }
      return value.id;
    } catch (_) {
      return null;
    }
  }

  function removePendingCombined() {
    try {
      localStorage.removeItem(COMBINED_PENDING_KEY);
    } catch (_) {}
  }

  function hasLinkedBoxingRecord(id) {
    return readProgress().history.some((entry) =>
      entry && entry.type === "boxe" && entry.combinedSessionId === id
    );
  }

  function finishCombinedFlow() {
    stopSetRest();
    if (window.BHEvolucao) window.BHEvolucao.reconcile();
    if (state.restInterval) clearInterval(state.restInterval);
    state.restInterval = null;
    if (state.timer && state.timer.intervalId) clearInterval(state.timer.intervalId);
    state.timer = null;
    removePendingCombined();
    state.combined = null;
    state.view = "workout";
    saveState();
    renderPanel();
  }

  function cancelCombined() {
    const session = state.combined;
    if (!session) return;
    stopSetRest();
    const message = session.conditioningLogged
      ? "O condicionamento já está salvo no histórico. Deseja cancelar apenas a continuação para o boxe?"
      : "Cancelar esta sessão combinada? Ainda não será criado nenhum registro.";
    if (!window.confirm(message)) return;
    finishCombinedFlow();
  }

  function navigateToExistingBoxing() {
    const session = state.combined;
    if (!session || session.phase !== "rest" || !session.restCompleted) return;
    try {
      localStorage.setItem(COMBINED_PENDING_KEY, JSON.stringify({
        id: session.id,
        createdAt: Date.now(),
      }));
    } catch (_) {
      session.error = "Não consegui preparar o vínculo com o treino de boxe.";
      return renderPanel();
    }
    session.phase = "boxing";
    saveState();
    setOpen(false);
    if (window.location.pathname === "/train") {
      state.routeResetForCombined = true;
      window.history.pushState({}, "", "/");
      window.setTimeout(() => {
        window.history.pushState({}, "", "/train");
        state.routeResetForCombined = false;
      }, 80);
    } else {
      window.history.pushState({}, "", "/train");
    }
  }

  function resumeExistingBoxing() {
    if (window.location.pathname === "/train") return setOpen(false);
    window.history.pushState({}, "", "/train");
  }

  function handleCombinedRouteChange() {
    if (state.routeResetForCombined || !state.combined || state.combined.phase !== "boxing") return;
    if (window.location.pathname !== "/train") {
      removePendingCombined();
      state.combined = null;
      saveState();
      if (state.isOpen) renderPanel();
    }
  }

  function handleBoxingCancelled() {
    if (!state.combined || state.combined.phase !== "boxing") return;
    removePendingCombined();
    state.combined = null;
    saveState();
    if (state.isOpen) renderPanel();
  }

  function timerStatus(id) {
    const timer = state.timer && state.timer.id === id ? state.timer : null;
    if (timer && timer.running) return "Contagem em andamento";
    if (timer && timer.completed) return "Tempo concluído";
    if (timer && timer.remaining < timer.total) return "Pausado";
    return "Pronto para iniciar";
  }

  function updateTimerUI() {
    const timer = state.timer;
    document.querySelectorAll("[data-timer-display]").forEach((element) => {
      const id = element.dataset.timerDisplay;
      const current = timer && timer.id === id ? timer : null;
      const prescription = getPrescription(id);
      element.textContent = formatTimer(current ? current.remaining : prescription.seconds);
      const status = document.querySelectorAll("[data-timer-status]");
      status.forEach((statusElement) => {
        if (statusElement.dataset.timerStatus === id) {
          statusElement.textContent = timerStatus(id);
        }
      });
      document.querySelectorAll("[data-timer-control]").forEach((button) => {
        if (button.dataset.timerId !== id) return;
        const active = Boolean(current && current.running);
        if (button.dataset.timerControl === "start") button.hidden = active;
        if (button.dataset.timerControl === "pause") button.hidden = !active;
      });
    });
  }

  function pauseActiveTimer() {
    const timer = state.timer;
    if (!timer || !timer.running) return;
    timer.remaining = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
    if (timer.intervalId) clearInterval(timer.intervalId);
    timer.intervalId = null;
    timer.endsAt = 0;
    timer.running = false;
  }

  function tickTimer() {
    const timer = state.timer;
    if (!timer || !timer.running) return;
    timer.remaining = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
    if (timer.remaining === 0) {
      if (timer.intervalId) clearInterval(timer.intervalId);
      timer.intervalId = null;
      timer.running = false;
      timer.completed = true;
      timer.endsAt = 0;
      try {
        if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
      } catch (_) {
        // Countdown still finishes when vibration is unavailable.
      }
    }
    updateTimerUI();
  }

  function startTimer(id) {
    const prescription = getPrescription(id);
    const previous = state.timer && state.timer.id === id ? state.timer : null;
    if (state.timer && state.timer.running) pauseActiveTimer();
    const remaining = previous && !previous.completed && previous.remaining > 0
      ? previous.remaining
      : prescription.seconds;
    if (state.timer && state.timer.intervalId) clearInterval(state.timer.intervalId);
    state.timer = {
      id,
      total: prescription.seconds,
      remaining,
      completed: false,
      running: true,
      endsAt: Date.now() + remaining * 1000,
      intervalId: setInterval(tickTimer, 250),
    };
    updateTimerUI();
  }

  function resetTimer(id) {
    if (state.timer && state.timer.running) pauseActiveTimer();
    if (state.timer && state.timer.intervalId) clearInterval(state.timer.intervalId);
    const seconds = getPrescription(id).seconds;
    state.timer = {
      id,
      total: seconds,
      remaining: seconds,
      completed: false,
      running: false,
      endsAt: 0,
      intervalId: null,
    };
    updateTimerUI();
  }

  function discardTimerFor(ids) {
    if (!state.timer || !ids.includes(state.timer.id)) return;
    if (state.timer.intervalId) clearInterval(state.timer.intervalId);
    state.timer = null;
  }

  function changePrescription(id, field, delta) {
    const prescription = getPrescription(id);
    const limits = field === "sets"
      ? { min: 1, max: 10, step: 1 }
      : field === "reps"
        ? { min: 1, max: 100, step: 1 }
        : { min: 5, max: 300, step: 5 };
    prescription[field] = Math.max(
      limits.min,
      Math.min(limits.max, prescription[field] + limits.step * delta)
    );
    state.settings[id] = prescription;
    saveState();
    document.querySelectorAll("[data-setting-id]").forEach((element) => {
      if (element.dataset.settingId !== id || element.dataset.settingField !== field) return;
      element.textContent = field === "seconds" ? prescription.seconds + " s" : String(prescription[field]);
    });
    if (field === "seconds" && state.timer && state.timer.id === id) {
      if (state.timer.running) pauseActiveTimer();
      state.timer = {
        id,
        total: prescription.seconds,
        remaining: prescription.seconds,
        completed: false,
        running: false,
        endsAt: 0,
        intervalId: null,
      };
      updateTimerUI();
    }
  }

  function selectedCount() {
    return state.selected.length;
  }

  function renderLauncher() {
    const button = document.getElementById("bhc-launcher");
    if (!button) return;
    button.innerHTML =
      '<span class="bhc-launcher-mark" aria-hidden="true">+</span>' +
      '<span>Treino personalizado</span>' +
      '<span class="bhc-launcher-count">' + selectedCount() + "</span>";
  }

  function themeParam() {
    const cs = getComputedStyle(document.documentElement);
    return encodeURIComponent(["card", "muted", "foreground", "muted-foreground", "border", "primary"].map((k) => cs.getPropertyValue("--" + k).trim()).join("|"));
  }

  function explainHTML(m) {
    if (!m || !m.obj) return "";
    const ul = (a, tag) => "<" + tag + ' style="margin:4px 0 8px;padding-left:18px">' + a.map((x) => "<li>" + escapeHTML(x) + "</li>").join("") + "</" + tag + ">";
    const p = (k, v) => '<p style="margin:6px 0"><strong>' + k + ":</strong> " + escapeHTML(v) + "</p>";
    const errs = m.errors.map((e, i) => e + " → " + (m.fixes[i] || ""));
    return '<details class="bhc-more" data-anim="' + escapeHTML(m.anim || "") + '" style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">Ver explicação completa</summary>' +
      '<div data-anim-box style="margin:10px 0"></div>' +
      p("Nome", m.name) + p("Objetivo", m.obj) + p("Capacidades trabalhadas", m.caps.join(", ")) + p("Músculos principais", m.musc) + p("Nível", m.level) + p("Posição inicial", m.start) + (m.prereq ? p("Pré-requisitos e assistência", m.prereq) : "") +
      '<p style="margin:6px 0"><strong>Execução passo a passo:</strong></p>' + ul(m.steps, "ol") + p("Respiração", m.breath) +
      '<p style="margin:6px 0"><strong>Erros comuns e como corrigir:</strong></p>' + ul(errs, "ul") + p("Segurança", m.safety) + p("Adaptação para iniciantes", m.beginner) + p("Progressão", m.progression) + p("Tempo ou repetições recomendados", m.dose) + "</details>";
  }

  function onMoreToggle(event) {
    const d = event.target;
    if (!d || !d.matches || !d.matches("details.bhc-more") || !d.open) return;
    const slug = d.getAttribute("data-anim"), box = d.querySelector("[data-anim-box]");
    if (!slug || !box || box.firstChild) return;
    if (slug.indexOf("x2d-") === 0) { if (window.BHAnim) window.BHAnim.mount(box, slug); return; }
    const f = document.createElement("iframe");
    f.title = "Demonstração do movimento";
    f.src = "/fundamentos-3d.html?solo=1&anim=" + encodeURIComponent(slug) + "&c=" + themeParam();
    f.style.cssText = "width:100%;height:470px;border:0;border-radius:12px";
    f.setAttribute("loading", "lazy");
    box.appendChild(f);
  }

  function movementCard(group, item) {
    const movement = getVariant(item);
    const selected = state.selected.includes(item.id);
    return (
      '<article class="bhc-card">' +
        '<div class="bhc-card-heading">' +
          '<div><span class="bhc-level">' + escapeHTML(movement.level) + "</span>" +
          '<h3>' + escapeHTML(movement.name) + "</h3></div>" +
          '<span class="bhc-group-chip">' + escapeHTML(group.label) + "</span>" +
        "</div>" +
        '<p><strong>Como fazer:</strong> ' + escapeHTML(movement.cue) + "</p>" +
        '<p><strong>Progressão:</strong> ' + escapeHTML(movement.next) + "</p>" +
        '<p class="bhc-support"><strong>Apoio:</strong> ' + escapeHTML(movement.support) + "</p>" +
        (movement.caution
          ? '<p class="bhc-caution"><strong>Atenção:</strong> ' + escapeHTML(movement.caution) + "</p>"
          : "") +
        explainHTML(movement) +
        '<button class="bhc-add-button' + (selected ? " is-selected" : "") +
          '" type="button" data-action="' + (selected ? "remove" : "add") +
          '" data-id="' + escapeHTML(item.id) + '">' +
          (selected ? "Remover do treino" : "Adicionar ao treino") +
        "</button>" +
      "</article>"
    );
  }

  function renderCatalogView() {
    const groups = state.catalog.groups.filter((entry) => state.activeGroups.includes(entry.id));
    const tabs = state.catalog.groups.map((entry) =>
      '<button class="bhc-tab bhc-group-toggle' + (state.activeGroups.includes(entry.id) ? " is-active" : "") +
        '" type="button" data-action="toggle-group" data-group="' + escapeHTML(entry.id) +
        '" aria-pressed="' + state.activeGroups.includes(entry.id) + '">' +
        escapeHTML(entry.label) + '<span>' +
        (state.activeGroups.includes(entry.id) ? "✓ " : "+ ") + visibleItems(entry).length + "</span></button>"
    ).join("");
    const sections = groups.map((group) => {
      const pullNote = group.id === "pull"
        ? '<div class="bhc-note"><strong>A seleção muda as puxadas.</strong> ' +
          (state.mode === "no_equipment"
            ? "Sem apoio, os movimentos usam auto-resistência ou ativação no chão; não equivalem a uma remada com carga. Os 5 exercícios avançados de barra exigem uma barra fixa firme."
            : "As opções de barra exigem uma estrutura fixa e apropriada. Não use móveis ou portas como ancoragem.")
          + "</div>"
        : "";
      return (
        '<section class="bhc-group-section"><div class="bhc-group-title"><h2>' +
          escapeHTML(group.label) + '</h2><span>' + visibleItems(group).length + ' movimentos</span></div>' +
          pullNote + '<div class="bhc-cards">' +
          visibleItems(group).map((item) => movementCard(group, item)).join("") +
        "</div></section>"
      );
    }).join("");
    return (
      '<div class="bhc-section-heading"><div><span class="bhc-eyebrow">SELEÇÃO MÚLTIPLA</span>' +
        "<h2>Grupos do treino</h2><p class=\"bhc-group-help\">Marque um ou mais grupos para montar a sessão.</p></div>" +
        '<button class="bhc-text-button" type="button" data-action="workout">Meu treino (' +
          selectedCount() + ")</button></div>" +
      '<div class="bhc-tabs bhc-multi-tabs" role="group" aria-label="Selecione vários grupos">' + tabs + "</div>" +
      (groups.length
        ? '<div class="bhc-active-groups"><span>' + groups.length + (groups.length === 1 ? " grupo selecionado" : " grupos selecionados") +
            "</span></div>" + sections
        : '<div class="bhc-empty"><div class="bhc-empty-icon">＋</div><h3>Escolha os grupos do treino</h3>' +
            "<p>Você pode marcar, por exemplo, Empurrar, Inferiores e Core ao mesmo tempo.</p></div>")
    );
  }

  function prescriptionStepper(id, field, label, value, unit) {
    const formattedValue = unit ? value + " " + unit : String(value);
    return (
      '<div class="bhc-prescription-control"><span>' + escapeHTML(label) + '</span>' +
        '<div class="bhc-stepper">' +
          '<button type="button" data-action="adjust" data-id="' + escapeHTML(id) +
            '" data-field="' + escapeHTML(field) + '" data-delta="-1" aria-label="Diminuir ' +
            escapeHTML(label.toLowerCase()) + '">−</button>' +
          '<output data-setting-id="' + escapeHTML(id) + '" data-setting-field="' +
            escapeHTML(field) + '">' + escapeHTML(formattedValue) + '</output>' +
          '<button type="button" data-action="adjust" data-id="' + escapeHTML(id) +
            '" data-field="' + escapeHTML(field) + '" data-delta="1" aria-label="Aumentar ' +
            escapeHTML(label.toLowerCase()) + '">+</button>' +
        "</div></div>"
    );
  }

  function renderPrescription(entry) {
    const id = entry.item.id;
    const prescription = getPrescription(id);
    const timed = isTimedMovement(entry);
    const timer = state.timer && state.timer.id === id ? state.timer : null;
    const remaining = timer ? timer.remaining : prescription.seconds;
    const status = timerStatus(id);
    const volumeControls = prescriptionStepper(id, "sets", "Séries", prescription.sets, "") +
      (timed
        ? prescriptionStepper(id, "seconds", "Tempo por série", prescription.seconds, "s")
        : prescriptionStepper(id, "reps", "Repetições", prescription.reps, ""));
    const timerPanel = timed
      ? '<div class="bhc-timer-box"><div class="bhc-timer-readout">' +
          '<span>Contagem regressiva</span><strong data-timer-display="' + escapeHTML(id) + '">' +
            formatTimer(remaining) + '</strong><small data-timer-status="' + escapeHTML(id) + '">' +
            escapeHTML(status) + '</small></div><div class="bhc-timer-actions">' +
          '<button type="button" data-action="timer-start" data-timer-control="start" data-timer-id="' +
            escapeHTML(id) + '"' + (timer && timer.running ? " hidden" : "") + '>Iniciar série</button>' +
          '<button type="button" data-action="timer-pause" data-timer-control="pause" data-timer-id="' +
            escapeHTML(id) + '"' + (timer && timer.running ? "" : " hidden") + '>Pausar</button>' +
          '<button type="button" data-action="timer-reset" data-timer-id="' + escapeHTML(id) +
            '">Zerar</button></div><p>Use a contagem para cada série da prancha.</p></div>'
      : "";
    return (
      '<div class="bhc-prescription"><span class="bhc-eyebrow">Séries e ' +
        (timed ? "tempo" : "repetições") + "</span>" +
        '<div class="bhc-prescription-controls">' + volumeControls + "</div>" +
        timerPanel + "</div>"
    );
  }

  function renderWorkoutView() {
    if (!state.selected.length) {
      return (
        '<div class="bhc-section-heading"><div><span class="bhc-eyebrow">Seu plano</span>' +
          "<h2>Meu treino</h2></div>" +
          '<button class="bhc-text-button" type="button" data-action="catalog">Voltar aos movimentos</button></div>' +
        '<div class="bhc-empty"><div class="bhc-empty-icon">＋</div>' +
          "<h3>Seu treino ainda está vazio</h3>" +
          "<p>Escolha movimentos em cada grupo. Você pode combinar empurrar, puxar, pernas e core.</p>" +
          '<button class="bhc-primary-button" type="button" data-action="catalog">Escolher movimentos</button></div>'
      );
    }
    const rows = state.selected.map((id, index) => {
      const entry = findItem(id);
      if (!entry) return "";
      return (
        '<article class="bhc-selected-row"><div class="bhc-selected-number">' + (index + 1) + "</div>" +
          '<div class="bhc-selected-copy"><span class="bhc-eyebrow">' +
            escapeHTML(GROUP_LABELS[entry.group.id]) + " · " + escapeHTML(entry.movement.level) +
          "</span><h3>" + escapeHTML(entry.movement.name) + "</h3>" +
          "<p>" + escapeHTML(entry.movement.cue) + "</p>" +
          (entry.movement.caution ? '<p class="bhc-caution">' + escapeHTML(entry.movement.caution) + "</p>" : "") +
          renderPrescription(entry) +
          "</div><button class=\"bhc-remove-icon\" type=\"button\" data-action=\"remove\" data-id=\"" +
            escapeHTML(id) + '" aria-label="Remover ' + escapeHTML(entry.movement.name) + '">×</button></article>'
      );
    }).join("");
    return (
      '<div class="bhc-section-heading"><div><span class="bhc-eyebrow">' +
        selectedCount() + " movimentos selecionados</span><h2>Meu treino</h2></div>" +
        '<button class="bhc-text-button" type="button" data-action="catalog">Voltar aos movimentos</button></div>' +
      '<div class="bhc-note"><strong>Modo:</strong> ' +
        (state.mode === "no_equipment" ? "sem equipamento" : "barra/apoio firme") +
        ". Ao mudar o modo, as opções de puxar deste treino também mudam.</div>" +
      '<div class="bhc-selected-list">' + rows + "</div>" +
      '<section class="bhc-combined-callout"><div><span class="bhc-eyebrow">NOVA SESSÃO</span>' +
        '<h3>Treino combinado</h3><p>Faça este condicionamento, escolha o descanso e depois abra o treino de boxe existente.</p></div>' +
        '<button class="bhc-primary-button" type="button" data-action="start-combined">Iniciar sessão combinada</button></section>' +
      '<div class="bhc-workout-footer"><p>Esta seleção fica salva neste aparelho.</p>' +
        '<button class="bhc-text-button bhc-danger-text" type="button" data-action="clear">Limpar seleção</button></div>'
    );
  }

  const SET_REST_KEY = "boxing-home:set-rest-seconds";
  const SET_REST_PRESETS = [15, 30, 45, 60, 90];
  function readSetRestSeconds() {
    let value = 30;
    try { value = Number(localStorage.getItem(SET_REST_KEY)); } catch (error) { value = 30; }
    return SET_REST_PRESETS.indexOf(value) >= 0 ? value : 30;
  }
  const setRest = { seconds: readSetRestSeconds(), remaining: 0, running: false, done: false, endsAt: 0, id: 0 };
  setRest.remaining = setRest.seconds;

  function setRestStatusText() {
    return setRest.done ? "Descanso concluído" : setRest.running ? "Descansando" : setRest.remaining < setRest.seconds ? "Pausado" : "Pronto para iniciar";
  }
  function renderSetRestCard() {
    const presets = SET_REST_PRESETS.map((seconds) =>
      '<button class="bhc-text-button" type="button" data-action="set-rest-preset" data-seconds="' + seconds + '" data-set-rest-preset="' + seconds + '" style="padding:6px 10px;border:1px solid currentColor;border-radius:10px;font-weight:700;' + (seconds === setRest.seconds ? "opacity:1" : "opacity:.6") + '">' + seconds + " s</button>"
    ).join("");
    return (
      '<div class="bhc-note" data-set-rest-card style="display:grid;gap:8px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>DESCANSO ENTRE SÉRIES</strong><span data-set-rest-status style="font-size:12px;opacity:.8">' + setRestStatusText() + "</span></div>" +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><div data-set-rest-display style="font-size:42px;font-weight:900;line-height:1">' + formatTimer(setRest.remaining) + '</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + presets + "</div></div>" +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="bhc-primary-button" type="button" data-action="set-rest-start" data-set-rest-control="start"' + (setRest.running ? " hidden" : "") + ">Iniciar descanso</button>" +
          '<button class="bhc-text-button" type="button" data-action="set-rest-pause" data-set-rest-control="pause" style="border:1px solid currentColor;border-radius:12px;padding:10px 14px;font-weight:700"' + (setRest.running ? "" : " hidden") + ">Pausar</button>" +
          '<button class="bhc-text-button" type="button" data-action="set-rest-reset" style="border:1px solid currentColor;border-radius:12px;padding:10px 14px;font-weight:700">Zerar</button></div>' +
        '<span style="font-size:12px;opacity:.7">Toque em “Iniciar descanso” ao terminar cada série.</span></div>'
    );
  }
  function updateSetRestUI() {
    document.querySelectorAll("[data-set-rest-display]").forEach((element) => { element.textContent = formatTimer(setRest.remaining); });
    document.querySelectorAll("[data-set-rest-status]").forEach((element) => { element.textContent = setRestStatusText(); });
    document.querySelectorAll("[data-set-rest-control]").forEach((button) => {
      if (button.dataset.setRestControl === "start") button.hidden = setRest.running;
      if (button.dataset.setRestControl === "pause") button.hidden = !setRest.running;
    });
  }
  function stopSetRest() {
    clearInterval(setRest.id);
    setRest.running = false;
    setRest.done = false;
    setRest.remaining = setRest.seconds;
  }
  function notifySetRestEnd() {
    try { if (navigator.vibrate) navigator.vibrate([250, 120, 250]); } catch (error) {}
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx(), osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = 880; gain.gain.value = 0.15; osc.connect(gain); gain.connect(ctx.destination); osc.start();
      setTimeout(() => { try { osc.stop(); ctx.close(); } catch (error) {} }, 400);
    } catch (error) {}
  }
  function tickSetRest() {
    if (!setRest.running) return;
    setRest.remaining = Math.max(0, Math.ceil((setRest.endsAt - Date.now()) / 1000));
    if (setRest.remaining <= 0) {
      clearInterval(setRest.id);
      setRest.running = false;
      setRest.done = true;
      notifySetRestEnd();
    }
    updateSetRestUI();
  }
  function startSetRest() {
    if (setRest.running) return;
    if (setRest.done || setRest.remaining <= 0) { setRest.remaining = setRest.seconds; setRest.done = false; }
    setRest.running = true;
    setRest.endsAt = Date.now() + setRest.remaining * 1000;
    clearInterval(setRest.id);
    setRest.id = setInterval(tickSetRest, 250);
    updateSetRestUI();
  }
  function pauseSetRest() {
    if (!setRest.running) return;
    tickSetRest();
    clearInterval(setRest.id);
    setRest.running = false;
    updateSetRestUI();
  }
  function resetSetRest() { stopSetRest(); updateSetRestUI(); }
  function changeSetRestPreset(seconds) {
    if (SET_REST_PRESETS.indexOf(seconds) < 0) return;
    stopSetRest();
    setRest.seconds = seconds;
    setRest.remaining = seconds;
    try { localStorage.setItem(SET_REST_KEY, String(seconds)); } catch (error) {}
    renderPanel();
  }

  function renderCombinedConditioningView() {
    const session = state.combined;
    const rows = session.exerciseIds.map((id, index) => {
      const entry = findItem(id);
      if (!entry) return "";
      return (
        '<article class="bhc-selected-row"><div class="bhc-selected-number">' + (index + 1) + "</div>" +
          '<div class="bhc-selected-copy"><span class="bhc-eyebrow">' +
            escapeHTML(entry.group.label) + " · " + escapeHTML(entry.movement.level) +
          "</span><h3>" + escapeHTML(entry.movement.name) + "</h3>" +
          "<p>" + escapeHTML(entry.movement.cue) + "</p>" +
          (entry.movement.caution ? '<p class="bhc-caution">' + escapeHTML(entry.movement.caution) + "</p>" : "") +
          renderPrescription(entry) +
          '<button class="bhc-text-button" type="button" data-action="set-rest-start" style="margin-top:8px;border:1px solid currentColor;border-radius:10px;padding:8px 12px;font-weight:700">Descansar ' + setRest.seconds + " s</button></div></article>"
      );
    }).join("");
    return (
      '<div class="bhc-section-heading"><div><span class="bhc-eyebrow">ETAPA 1 DE 3</span>' +
        "<h2>Condicionamento</h2><p class=\"bhc-group-help\">Faça os movimentos e as séries planejadas. Quando terminar, finalize esta etapa.</p></div></div>" +
      '<div class="bhc-note"><strong>' + session.exerciseIds.length + " movimentos.</strong> O registro só será criado quando você tocar em “Finalizar condicionamento” (segue para o boxe) ou em “Finalizar sessão” (encerra só com o condicionamento).</div>" +
      (session.error ? '<div class="bhc-combined-error" role="alert">' + escapeHTML(session.error) + "</div>" : "") +
      renderSetRestCard() +
      '<div class="bhc-selected-list">' + rows + "</div>" +
      '<div class="bhc-combined-actions"><button class="bhc-text-button bhc-danger-text" type="button" data-action="cancel-combined">Cancelar sessão</button>' +
        '<button class="bhc-primary-button" type="button" data-action="finish-conditioning">Finalizar condicionamento e continuar</button>' +
        '<button class="bhc-text-button" type="button" data-action="finish-session" style="border:1px solid currentColor;border-radius:12px;padding:10px 14px;font-weight:700">Finalizar sessão (só condicionamento)</button></div>'
    );
  }

  function renderCombinedRestView() {
    const session = state.combined;
    return (
      '<div class="bhc-section-heading"><div><span class="bhc-eyebrow">ETAPA 2 DE 3</span>' +
        "<h2>Descanso</h2><p class=\"bhc-group-help\">O condicionamento foi salvo. Ajuste o tempo e inicie a contagem.</p></div></div>" +
      '<div class="bhc-note"><strong>Registro separado:</strong> o condicionamento já está no histórico. O boxe só será salvo quando o treino existente for concluído.</div>' +
      (session.error ? '<div class="bhc-combined-error" role="alert">' + escapeHTML(session.error) + "</div>" : "") +
      '<section class="bhc-rest-panel"><div class="bhc-rest-setting"><span>Tempo de descanso</span>' +
        '<div class="bhc-stepper"><button type="button" data-action="rest-adjust" data-delta="-1" aria-label="Diminuir descanso">−</button>' +
        '<output data-rest-preset>' + formatTimer(session.restSeconds) + '</output>' +
        '<button type="button" data-action="rest-adjust" data-delta="1" aria-label="Aumentar descanso">+</button></div>' +
        '<small>Ajuste de 15 em 15 segundos, até 10 minutos.</small></div>' +
        '<div class="bhc-rest-readout"><span>Contagem regressiva</span><strong data-rest-display>' +
          formatTimer(session.restRemaining) + '</strong><small data-rest-status>' +
          (session.restCompleted ? "Descanso concluído" : session.restRunning ? "Descansando" : "Pronto para iniciar") +
        '</small></div><div class="bhc-timer-actions">' +
          '<button type="button" data-action="rest-start" data-rest-control="start"' +
            (session.restRunning || session.restCompleted ? " hidden" : "") + '>Iniciar descanso</button>' +
          '<button type="button" data-action="rest-pause" data-rest-control="pause"' +
            (session.restRunning ? "" : " hidden") + '>Pausar</button>' +
          '<button type="button" data-action="rest-reset">Zerar</button></div>' +
        '<button class="bhc-primary-button bhc-rest-boxing-button" type="button" data-action="start-boxing" data-rest-control="start-boxing"' +
          (session.restCompleted ? "" : " hidden") + '>Iniciar treino de boxe</button>' +
        '<p>O boxe não começa automaticamente: este botão apenas abre a tela de treino já existente.</p></section>' +
      '<div class="bhc-combined-actions"><button class="bhc-text-button bhc-danger-text" type="button" data-action="cancel-combined" hidden>Encerrar sem boxe</button>' +
        '<button class="bhc-text-button" type="button" data-action="finish-session" style="border:1px solid currentColor;border-radius:12px;padding:10px 14px;font-weight:700">Finalizar sessão (sem boxe)</button></div>'
    );
  }

  function renderCombinedBoxingView() {
    const session = state.combined;
    const completed = hasLinkedBoxingRecord(session.id);
    const pending = readPendingCombinedId() === session.id;
    const alreadyOnBoxingRoute = window.location.pathname === "/train";
    return (
      '<div class="bhc-section-heading"><div><span class="bhc-eyebrow">ETAPA 3 DE 3</span>' +
        "<h2>" + (completed ? "Sessão concluída" : "Treino de boxe") + "</h2></div></div>" +
      (completed
        ? '<div class="bhc-combined-success"><strong>As duas etapas foram registradas.</strong>' +
            "<p>Condicionamento e boxe continuam como registros separados, ligados pela mesma sessão combinada.</p></div>" +
            '<button class="bhc-primary-button" type="button" data-action="finish-combined">Concluir</button>'
        : '<div class="bhc-note"><strong>Use o treino de boxe do Boxing Home.</strong> A tela /train mantém rounds, intervalos, comandos e controles atuais. Nada começa até você iniciar manualmente no app.</div>' +
            (pending
              ? '<p class="bhc-group-help">O condicionamento já está salvo. Fechar esta janela não interrompe nem inicia o treino de boxe.</p>'
              : '<p class="bhc-combined-error">O vínculo de boxe não está pendente. O registro de condicionamento continua salvo.</p>') +
            '<div class="bhc-combined-actions"><button class="bhc-text-button" type="button" data-action="' +
              (alreadyOnBoxingRoute ? "close" : "resume-boxing") + '">' +
              (alreadyOnBoxingRoute ? "Voltar ao treino de boxe" : "Abrir treino de boxe") + "</button>" +
              '<button class="bhc-text-button bhc-danger-text" type="button" data-action="cancel-combined">Encerrar vínculo</button></div>')
    );
  }

  function renderCombinedView() {
    if (!state.combined) return "";
    if (state.combined.phase === "conditioning") return renderCombinedConditioningView();
    if (state.combined.phase === "rest") return renderCombinedRestView();
    return renderCombinedBoxingView();
  }

  function renderPanel() {
    const panel = document.getElementById("bhc-panel");
    if (!panel || !state.catalog) return;
    const mode = state.mode;
    panel.innerHTML =
      '<header class="bhc-header"><div class="bhc-brand-line"><span class="bhc-brand-mark">B</span>' +
        '<span>BOXING <strong>HOME</strong></span><span class="bhc-new-tag">NOVO</span></div>' +
        '<button class="bhc-close" type="button" data-action="close" aria-label="Fechar catálogo">×</button></header>' +
      '<div class="bhc-intro"><div><span class="bhc-eyebrow">CATÁLOGO · ' + catalogOptionCount() + ' OPÇÕES</span>' +
        '<h1>Monte seu treino</h1><p>Escolha movimentos e ajuste séries, repetições e tempo.</p></div></div>' +
      '<div class="bhc-mode-box"><div><strong>Equipamento para puxar</strong>' +
        '<span>Esta escolha troca os movimentos do grupo Puxar.</span></div>' +
        '<div class="bhc-mode-switch" role="group" aria-label="Equipamento para puxar">' +
          '<button type="button" data-action="mode" data-mode="no_equipment" aria-pressed="' +
            (mode === "no_equipment") + '" class="' + (mode === "no_equipment" ? "is-active" : "") +
            '">Sem equipamento</button>' +
          '<button type="button" data-action="mode" data-mode="bar_support" aria-pressed="' +
            (mode === "bar_support") + '" class="' + (mode === "bar_support" ? "is-active" : "") +
            '">Barra/apoio firme</button></div></div>' +
      (state.combined ? "" :
        '<div class="bhc-view-switch">' +
          '<button type="button" data-action="catalog" class="' + (state.view === "catalog" ? "is-active" : "") +
            '">Movimentos</button>' +
          '<button type="button" data-action="workout" class="' + (state.view === "workout" ? "is-active" : "") +
            '">Meu treino <span>' + selectedCount() + "</span></button></div>") +
      '<main class="bhc-main">' +
        (state.combined
          ? renderCombinedView()
          : state.view === "catalog"
            ? renderCatalogView()
            : renderWorkoutView()) +
      "</main>" +
      '<footer class="bhc-footer"><span>Progrida com controle; pare se sentir dor aguda ou tontura.</span>' +
        '<span>Boxing Home</span></footer>';
    renderLauncher();
  }

  function setOpen(open) {
    state.isOpen = open;
    const host = document.getElementById("bhc-widget");
    if (!host) return;
    host.classList.toggle("is-open", open);
    document.body.classList.toggle("bhc-lock-scroll", open);
    const backdrop = host.querySelector(".bhc-backdrop");
    if (backdrop) backdrop.setAttribute("aria-hidden", String(!open));
    if (open) renderPanel();
    const launcher = document.getElementById("bhc-launcher");
    if (launcher) launcher.setAttribute("aria-expanded", String(open));
  }

  function addOrRemove(id, action) {
    if (action === "add" && !state.selected.includes(id)) state.selected.push(id);
    if (action === "remove") {
      state.selected = state.selected.filter((entry) => entry !== id);
      discardTimerFor([id]);
    }
    saveState();
    renderPanel();
  }

  function onClick(event) {
    const launcher = event.target.closest("#bhc-launcher");
    if (launcher) {
      setOpen(true);
      return;
    }
    const backdrop = event.target.closest(".bhc-backdrop");
    if (backdrop && event.target === backdrop) {
      setOpen(false);
      return;
    }
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (action === "close") return setOpen(false);
    if (action === "toggle-group") {
      const groupId = button.dataset.group;
      const active = state.activeGroups.includes(groupId);
      if (active) {
        const group = state.catalog.groups.find((entry) => entry.id === groupId);
        const groupItemIds = visibleItems(group).map((item) => item.id);
        const selectedInGroup = state.selected.filter((id) => groupItemIds.includes(id));
        if (selectedInGroup.length && !window.confirm(
          "Remover também os " + selectedInGroup.length + " movimento(s) de " + group.label + " do treino?"
        )) return;
        state.activeGroups = state.activeGroups.filter((id) => id !== groupId);
        state.selected = state.selected.filter((id) => !groupItemIds.includes(id));
        discardTimerFor(groupItemIds);
      } else {
        state.activeGroups.push(groupId);
      }
      state.view = "catalog";
      saveState();
      return renderPanel();
    }
    if (action === "catalog") {
      state.view = "catalog";
      return renderPanel();
    }
    if (action === "workout") {
      state.view = "workout";
      return renderPanel();
    }
    if (action === "mode") {
      const previous = state.mode;
      state.mode = button.dataset.mode === "bar_support" ? "bar_support" : "no_equipment";
      saveState();
      renderPanel();
      if (previous !== state.mode) {
        const note = document.getElementById("bhc-mode-status");
        if (note) note.textContent = "Opções de puxar atualizadas para este modo.";
      }
      return;
    }
    if (action === "adjust") {
      return changePrescription(
        button.dataset.id,
        button.dataset.field,
        Number(button.dataset.delta) || 0
      );
    }
    if (action === "timer-start") return startTimer(button.dataset.timerId);
    if (action === "timer-pause") {
      if (state.timer && state.timer.id === button.dataset.timerId) pauseActiveTimer();
      return updateTimerUI();
    }
    if (action === "timer-reset") return resetTimer(button.dataset.timerId);
    if (action === "start-combined") return startCombined();
    if (action === "finish-conditioning") return finishConditioning();
    if (action === "finish-session") return finishSession();
    if (action === "set-rest-start") return startSetRest();
    if (action === "set-rest-pause") return pauseSetRest();
    if (action === "set-rest-reset") return resetSetRest();
    if (action === "set-rest-preset") return changeSetRestPreset(Number(button.dataset.seconds) || 30);
    if (action === "cancel-combined") return cancelCombined();
    if (action === "rest-adjust") return changeRestDuration(Number(button.dataset.delta) || 0);
    if (action === "rest-start") return startCombinedRest();
    if (action === "rest-pause") return pauseCombinedRest();
    if (action === "rest-reset") return resetCombinedRest();
    if (action === "start-boxing") return navigateToExistingBoxing();
    if (action === "resume-boxing") return resumeExistingBoxing();
    if (action === "finish-combined") return finishCombinedFlow();
    if (action === "add" || action === "remove") return addOrRemove(button.dataset.id, action);
    if (action === "clear") {
      if (window.confirm("Limpar os movimentos selecionados para este treino?")) {
        discardTimerFor(state.selected);
        state.selected = [];
        saveState();
        renderPanel();
      }
    }
  }

  function mount() {
    if (document.getElementById("bhc-widget")) return;
    const host = document.createElement("div");
    host.id = "bhc-widget";
    host.innerHTML =
      '<button id="bhc-launcher" class="bhc-launcher" type="button" aria-label="Abrir treino personalizado" aria-expanded="false">' +
        '<span class="bhc-launcher-mark" aria-hidden="true">+</span><span>Treino personalizado</span>' +
        '<span class="bhc-launcher-count">' + selectedCount() + "</span></button>" +
      '<div class="bhc-backdrop" aria-hidden="true"><section class="bhc-panel" role="dialog" aria-modal="true" aria-label="Catálogo de movimentos">' +
        '<div id="bhc-panel"><div class="bhc-loading">Carregando movimentos…</div></div></section></div>';
    document.body.appendChild(host);
    host.addEventListener("click", onClick);
    host.addEventListener("toggle", onMoreToggle, true);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && state.isOpen) setOpen(false);
    });
    document.addEventListener("visibilitychange", () => {
      if (state.timer && state.timer.running) tickTimer();
      if (state.combined && state.combined.restRunning) tickCombinedRest();
    });
    window.addEventListener("popstate", handleCombinedRouteChange);
    window.addEventListener("pushState", handleCombinedRouteChange);
    window.addEventListener("boxing-home:boxing-cancelled", handleBoxingCancelled);
    window.addEventListener("boxing-home:combined-boxing-saved", () => {
      if (!state.combined || state.combined.phase !== "boxing") return;
      window.setTimeout(() => {
        if (state.isOpen) renderPanel();
      }, 250);
    });
    if (!state.combined || state.combined.phase !== "boxing") removePendingCombined();
    fetch(DATA_URL, { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error("Não foi possível carregar o catálogo.");
        return response.json();
      })
      .then((catalog) => {
        state.catalog = catalog;
        renderLauncher();
        renderPanel();
      })
      .catch(() => {
        const launcher = document.getElementById("bhc-launcher");
        if (launcher) launcher.textContent = "Catálogo indisponível";
        const panel = document.getElementById("bhc-panel");
        if (panel) panel.innerHTML = '<p class="bhc-loading">Não foi possível abrir o catálogo deste APK.</p>';
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();

;(function(){'use strict';
var KEY='bhc-launcher-pos',M=8,moved=false,drag=false,id=null,sx=0,sy=0,ox=0,oy=0;
function place(b,x,y){var vw=window.innerWidth,vh=window.innerHeight,w=b.offsetWidth,h=b.offsetHeight;
 x=Math.max(M,Math.min(vw-w-M,x));y=Math.max(M,Math.min(vh-h-M,y));
 b.style.left=x+'px';b.style.top=y+'px';b.style.right='auto';b.style.bottom='auto';
 return [x,y,vw-w-2*M,vh-h-2*M]}
function load(b){try{var p=JSON.parse(localStorage.getItem(KEY)||'null');
 if(p&&isFinite(p.x)&&isFinite(p.y)){var vw=window.innerWidth,vh=window.innerHeight;
  place(b,M+p.x*(vw-b.offsetWidth-2*M),M+p.y*(vh-b.offsetHeight-2*M))}}catch(e){}}
function save(r){try{localStorage.setItem(KEY,JSON.stringify({x:r[2]>0?(r[0]-M)/r[2]:0,y:r[3]>0?(r[1]-M)/r[3]:0}))}catch(e){}}
function init(b){if(b.getAttribute('data-drag'))return;b.setAttribute('data-drag','1');
 b.style.touchAction='none';b.style.userSelect='none';b.style.webkitUserSelect='none';b.style.cursor='grab';
 load(b);
 b.addEventListener('pointerdown',function(e){drag=false;moved=false;sx=e.clientX;sy=e.clientY;
  var r=b.getBoundingClientRect();ox=r.left;oy=r.top;id=e.pointerId;try{b.setPointerCapture(id)}catch(x){}});
 b.addEventListener('pointermove',function(e){if(id!==e.pointerId)return;
  var dx=e.clientX-sx,dy=e.clientY-sy;if(!drag&&Math.hypot(dx,dy)<8)return;
  drag=true;moved=true;e.preventDefault();place(b,ox+dx,oy+dy)});
 function finish(e){if(id!==e.pointerId)return;id=null;
  if(drag){var r=b.getBoundingClientRect();save(place(b,r.left,r.top))}
  drag=false;setTimeout(function(){moved=false},350)}
 b.addEventListener('pointerup',finish);b.addEventListener('pointercancel',finish);
 b.addEventListener('click',function(e){if(moved){e.stopImmediatePropagation();e.preventDefault()}},true);
 window.addEventListener('resize',function(){load(b)})}
setInterval(function(){var b=document.getElementById('bhc-launcher');if(b)init(b)},700);
})();
