//
// App.js – Aplikační logika pro PWA Silový Trénink
// S podporou dynamických tréninkových dnů (A, B, C, D...), progresivního přetížení a jednotlivých sérií
//

// Registrace Service Workeru pro offline režim
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.log('[ServiceWorker] Registrace selhala:', err);
    });
  });
}

// Výchozí definice tréninkových dnů
const APP_VERSION = '1.0.36';
const APP_CHANGELOG = [
  {
    version: '1.0.36',
    date: '2026-11-30',
    features: ['Databáze cviků rozšířena o 14 cviků z plánů A, B a C.']
  },
  {
    version: '1.0.35',
    date: '2026-11-30',
    features: ['Shyby na hrazdě lze při importu najít podle českého názvu a jako cvik pouze na opakování nevyžadují zadání váhy.']
  },
  {
    version: '1.0.34',
    date: '2026-11-30',
    features: ['Cvik Shyby na hrazdě má sjednocený český a anglický název v databázi.']
  },
  {
    version: '1.0.33',
    date: '2026-11-30',
    features: ['V náhledu importu lze doplnit nebo opravit plánované váhy pro série přímo před potvrzením.']
  },
  {
    version: '1.0.32',
    features: ['AI prompt obsahuje přesné názvy cviků z databáze; v náhledu lze změnit přiřazený cvik a zachovat parametry.']
  },
  {
    version: '1.0.31',
    features: ['Přidáno tlačítko pro zkopírování obsahu Markdownu z importního pole do schránky.']
  },
  {
    version: '1.0.30',
    features: ['Přidáno ukládání rozepsaného importu, návod a ukázka hlasového zadání, přehlednější kontrola parametrů a připomenutí posledního způsobu vytvoření plánu.']
  },
  {
    version: '1.0.29',
    features: ['Přidána krátká instrukce pro AI, která převede nadiktovaný plán do formátu Markdown importu.']
  },
  {
    version: '1.0.28',
    features: ['Plán lze vytvořit ručně nebo importovat z Markdownu s kontrolou cviků a parametrů před uložením.']
  },
  {
    version: '1.0.27',
    features: ['Odstraněn souhrnný rámeček plánovaných sérií; nastavení cviku a zápis sérií zůstávají beze změny.']
  },
  {
    version: '1.0.26',
    features: ['Názvy tréninků a cviků jsou výraznější, plánované hodnoty větší a pomocné popisky kontrastnější.']
  },
  {
    version: '1.0.25',
    features: ['Nově přidaný cvik otevře nejprve nastavení; záznam jednotlivých sérií se ukáže až po zavření nastavení.']
  },
  {
    version: '1.0.24',
    features: ['Cvik lze odstranit z libovolného tréninkového dne a přesunout na libovolné pořadí v jeho seznamu.']
  },
  {
    version: '1.0.23',
    features: ['Při zapisování cviku jsou váhy všech sérií vidět v přehledu a skutečný výkon lze zapsat odděleně od plánu.']
  },
  {
    version: '1.0.22',
    features: ['Historie tréninků u každého záznamu zobrazuje také den v týdnu.']
  },
  {
    version: '1.0.21',
    features: ['Přehled nových funkcí je dostupný přímo v aplikaci vedle čísla verze.']
  },
  {
    version: '1.0.20',
    features: ['Mazání celé historie tréninků nebo jednotlivých záznamů.']
  },
  {
    version: '1.0.19',
    features: ['Nabídka přírůstku se po splnění cíle zobrazuje pod poslední sérií.']
  },
  {
    version: '1.0.18',
    features: ['Nastavení cviku sjednocuje počet sérií, přírůstek a cíl podle typu cviku: váha, opakování nebo čas.']
  },
  {
    version: '1.0.16',
    features: ['Cílový počet opakování se nastavuje jednou pro všechny série cviku.']
  },
  {
    version: '1.0.15',
    features: ['Číslo aktuální verze aplikace je vidět přímo v mobilním rozhraní.']
  },
  {
    version: '1.0.2',
    features: ['Rozšířená databáze na 47 cviků v češtině s anglickými názvy.', 'Plank a side plank se sledují podle času; leh-sed podle opakování.', 'Záznam skutečného výkonu v jednotlivých sériích a historie tréninků.']
  },
  {
    version: '1.0.1',
    features: ['Stažení zálohy tréninkových plánů a dat do souboru v zařízení.']
  },
  {
    version: '1.0.0',
    features: ['První verze aplikace: tréninkové dny, výběr cviků, plánování sérií a vah, přizpůsobování přírůstku a offline používání.']
  }
];

const DEFAULT_DAYS = [
  {
    id: "workout_a",
    title: "Trénink A",
    focus: "Dřepy / Bench Press / Přítahy",
    scheduleDescription: "Pondělí, Pátek",
    scheduledWeekdays: [1, 5] // 1: Po, 5: Pá
  },
  {
    id: "workout_b",
    title: "Trénink B",
    focus: "Mrtvý tah / Tlaky nad hlavu / Shyby",
    scheduleDescription: "Středa",
    scheduledWeekdays: [3] // 3: St
  }
];

// Výchozí tréninkový split (Trénink A a B) s podporou různých vah pro jednotlivé série
const DEFAULT_WORKOUTS = {
  workout_a: [
    {
      id: "a1",
      exerciseId: "barbell_back_squat",
      name: "Dřep s velkou činkou (Barbell Squat)",
      category: "Nohy",
      weightKg: 80.0,
      targetSets: 3,
      targetReps: 5,
      progressionIncrementKg: 2.5,
      setsData: [
        { setNumber: 1, weightKg: 80.0, reps: 5, completed: false },
        { setNumber: 2, weightKg: 80.0, reps: 5, completed: false },
        { setNumber: 3, weightKg: 80.0, reps: 5, completed: false }
      ],
      notes: "Hloubka pod paralelní úroveň, pauza dole 1s"
    },
    {
      id: "a2",
      exerciseId: "barbell_bench_press",
      name: "Bench Press (Tlak na lavičce)",
      category: "Hrudník",
      weightKg: 12.5,
      targetSets: 3,
      targetReps: 12,
      progressionIncrementKg: 2.5,
      setsData: [
        { setNumber: 1, weightKg: 12.5, reps: 12, completed: false },
        { setNumber: 2, weightKg: 15.0, reps: 12, completed: false },
        { setNumber: 3, weightKg: 17.5, reps: 12, completed: false }
      ],
      notes: "Zatažené lopatky, stopka na hrudníku"
    },
    {
      id: "a3",
      exerciseId: "barbell_bent_over_row",
      name: "Přítahy v předklonu (Barbell Row)",
      category: "Záda",
      weightKg: 55.0,
      targetSets: 3,
      targetReps: 8,
      progressionIncrementKg: 2.5,
      setsData: [
        { setNumber: 1, weightKg: 55.0, reps: 8, completed: false },
        { setNumber: 2, weightKg: 55.0, reps: 8, completed: false },
        { setNumber: 3, weightKg: 55.0, reps: 8, completed: false }
      ],
      notes: "Pevný trup v úhlu 45 stupňů"
    },
    {
      id: "a4",
      exerciseId: "dips_chest_triceps",
      name: "Dipy na bradlech (Parallel Bar Dips)",
      category: "Hrudník & Paže",
      weightKg: 0.0,
      targetSets: 3,
      targetReps: 10,
      progressionIncrementKg: 1.25,
      setsData: [
        { setNumber: 1, weightKg: 0.0, reps: 10, completed: false },
        { setNumber: 2, weightKg: 0.0, reps: 10, completed: false },
        { setNumber: 3, weightKg: 0.0, reps: 10, completed: false }
      ],
      notes: "Vlastní váha těla"
    }
  ],
  workout_b: [
    {
      id: "b1",
      exerciseId: "barbell_deadlift",
      name: "Mrtvý tah (Barbell Deadlift)",
      category: "Záda & Nohy",
      weightKg: 100.0,
      targetSets: 3,
      targetReps: 5,
      progressionIncrementKg: 5.0,
      setsData: [
        { setNumber: 1, weightKg: 100.0, reps: 5, completed: false },
        { setNumber: 2, weightKg: 100.0, reps: 5, completed: false },
        { setNumber: 3, weightKg: 100.0, reps: 5, completed: false }
      ],
      notes: "Rovná záda, osa těsně u nohou"
    },
    {
      id: "b2",
      exerciseId: "overhead_press_barbell",
      name: "Tlak nad hlavu (Overhead Press / OHP)",
      category: "Ramena",
      weightKg: 42.5,
      targetSets: 3,
      targetReps: 5,
      progressionIncrementKg: 2.5,
      setsData: [
        { setNumber: 1, weightKg: 42.5, reps: 5, completed: false },
        { setNumber: 2, weightKg: 42.5, reps: 5, completed: false },
        { setNumber: 3, weightKg: 42.5, reps: 5, completed: false }
      ],
      notes: "Zpevněné břicho a hýždě"
    },
    {
      id: "b3",
      exerciseId: "pull_ups_bodyweight",
      name: "Shyby na hrazdě (Pull-ups)",
      category: "Záda",
      weightKg: 0.0,
      targetSets: 3,
      targetReps: 8,
      progressionIncrementKg: 1.25,
      setsData: [
        { setNumber: 1, weightKg: 0.0, reps: 8, completed: false },
        { setNumber: 2, weightKg: 0.0, reps: 8, completed: false },
        { setNumber: 3, weightKg: 0.0, reps: 8, completed: false }
      ],
      notes: "Plný rozsah pohybu"
    },
    {
      id: "b4",
      exerciseId: "barbell_biceps_curl",
      name: "Bicepsový zdvih s velkou činkou",
      category: "Paže",
      weightKg: 30.0,
      targetSets: 3,
      targetReps: 10,
      progressionIncrementKg: 2.5,
      setsData: [
        { setNumber: 1, weightKg: 30.0, reps: 10, completed: false },
        { setNumber: 2, weightKg: 30.0, reps: 10, completed: false },
        { setNumber: 3, weightKg: 30.0, reps: 10, completed: false }
      ],
      notes: "Bez švihu tělem"
    }
  ]
};

// Stav aplikace
const AppState = {
  currentTab: 'workout_a',
  days: [],
  workouts: {},
  workoutHistory: [],
  databaseExercises: [],
  selectedCategory: 'Všechny',
  expandedItemIds: new Set(),
  expandedSettingsItemIds: new Set(),
  settingsFirstItemIds: new Set(),
  manualPlanFlow: false,
  planImportMappings: {},
  planImportParameterOverrides: {},
  pendingPlanImport: null
};

function isTimedExercise(item) {
  return item.trackingType === 'time' || ['plank_isometric', 'side_plank'].includes(item.exerciseId);
}

function getProgressionSettings(item) {
  if (isTimedExercise(item)) {
    return { key: 'progressionIncrementSeconds', value: Number(item.progressionIncrementSeconds) || 5, unit: 's', step: 5, min: 1, max: 120, precision: 1 };
  }
  if (item.trackWeight === false) {
    return { key: 'progressionIncrementReps', value: Number(item.progressionIncrementReps) || 1, unit: 'opak.', step: 1, min: 1, max: 20, precision: 1 };
  }
  return { key: 'progressionIncrementKg', value: Number(item.progressionIncrementKg) || 2.5, unit: 'kg', step: 1.25, min: 0.5, max: 20, precision: 100 };
}

function setHasMetTarget(item, set) {
  if (!set.completed) return false;
  if (isTimedExercise(item)) {
    return Number(set.completedDurationSeconds) >= Number(item.targetDurationSeconds);
  }
  const repsMet = Number(set.completedReps) >= Number(item.targetReps);
  const weightMet = item.trackWeight === false || Number(set.completedWeightKg) >= Number(set.weightKg);
  return repsMet && weightMet;
}

// Zajištění integrity a existence pole sérií pro každý cvik
function ensureSetsData(item) {
  const count = parseInt(item.targetSets, 10) || 3;
  const defaultWeight = parseFloat(item.weightKg) || 0;
  const savedSetReps = Array.isArray(item.setsData)
    ? item.setsData.map(set => parseInt(set.reps, 10)).filter(reps => Number.isFinite(reps) && reps > 0)
    : [];
  const migratingRepTarget = !isTimedExercise(item) && item.repTargetModeVersion !== 1;
  const firstSetReps = savedSetReps[0] || 10;
  let defaultReps = Math.max(1, Math.min(100, parseInt(item.targetReps, 10) || firstSetReps));
  if (!isTimedExercise(item)) {
    if (item.repTargetModeVersion !== 1 && savedSetReps.length > 0 && savedSetReps.every(reps => reps === savedSetReps[0])) {
      defaultReps = Math.max(1, Math.min(100, savedSetReps[0]));
    }
    item.targetReps = defaultReps;
    item.repTargetModeVersion = 1;
  }
  const isTimed = isTimedExercise(item);
  const savedDurations = Array.isArray(item.setsData)
    ? item.setsData.map(set => parseInt(set.durationSeconds, 10)).filter(seconds => Number.isFinite(seconds) && seconds > 0)
    : [];
  const migratingDurationTarget = isTimed && item.durationTargetModeVersion !== 1;
  let defaultDuration = Math.max(1, Math.min(3600, parseInt(item.targetDurationSeconds, 10) || savedDurations[0] || 30));
  if (isTimed) {
    item.trackingType = 'time';
    if (item.durationTargetModeVersion !== 1 && savedDurations.length > 0 && savedDurations.every(seconds => seconds === savedDurations[0])) {
      defaultDuration = Math.max(1, Math.min(3600, savedDurations[0]));
    }
    item.targetDurationSeconds = defaultDuration;
    item.durationTargetModeVersion = 1;
    item.durationPerSide = item.durationPerSide ?? item.exerciseId === 'side_plank';
  }
  const progression = getProgressionSettings(item);
  if (!Number.isFinite(Number(item[progression.key])) || Number(item[progression.key]) <= 0) {
    item[progression.key] = progression.value;
  }

  if (!item.setsData || !Array.isArray(item.setsData)) {
    item.setsData = [];
  }

  while (item.setsData.length < count) {
    const setIdx = item.setsData.length + 1;
    const prevWeight = item.setsData.length > 0 ? item.setsData[item.setsData.length - 1].weightKg : defaultWeight;
    item.setsData.push({
      setNumber: setIdx,
      weightKg: prevWeight,
      completedWeightKg: prevWeight,
      reps: defaultReps,
      ...(isTimed ? { durationSeconds: item.targetDurationSeconds } : {}),
      completed: false
    });
  }

  if (item.setsData.length > count) {
    item.setsData = item.setsData.slice(0, count);
  }

  item.setsData.forEach((s, idx) => {
    s.setNumber = idx + 1;
    if (s.weightKg === undefined || isNaN(s.weightKg)) s.weightKg = defaultWeight;
    if (!Number.isFinite(Number(s.completedWeightKg))) s.completedWeightKg = Number(s.weightKg) || 0;
    s.reps = defaultReps;
    if (isTimed) s.durationSeconds = item.targetDurationSeconds;
    if (s.completed === undefined) s.completed = false;
    if (migratingRepTarget && !isTimed && !s.completed) s.completedReps = defaultReps;
    if (migratingDurationTarget && isTimed && !s.completed) s.completedDurationSeconds = item.targetDurationSeconds;
  });

  if (item.setLoggingVersion !== 2) {
    item.setsData.forEach(s => {
      s.completed = false;
      if (isTimed) {
        s.completedDurationSeconds = Number(s.durationSeconds) || item.targetDurationSeconds;
      } else {
        s.completedReps = Number(s.reps) || defaultReps;
      }
    });
    item.setLoggingVersion = 2;
  } else {
    item.setsData.forEach(s => {
      if (isTimed && !s.completed && item.durationTargetModeVersion === 1 && !Number.isFinite(Number(s.completedDurationSeconds))) {
        s.completedDurationSeconds = Number(s.durationSeconds) || item.targetDurationSeconds;
      } else if (!isTimed && !Number.isFinite(Number(s.completedReps))) {
        s.completedReps = Number(s.reps) || defaultReps;
      }
    });
  }
}

// Načtení dat z localStorage
function loadWorkoutsFromStorage() {
  try {
    const raw = localStorage.getItem('silovy_trenink_data');
    if (raw) {
      const parsed = JSON.parse(raw);
      AppState.days = parsed.days && parsed.days.length > 0 ? parsed.days : JSON.parse(JSON.stringify(DEFAULT_DAYS));
      AppState.workouts = parsed.workouts || (parsed.workout_a ? { workout_a: parsed.workout_a, workout_b: parsed.workout_b } : JSON.parse(JSON.stringify(DEFAULT_WORKOUTS)));
      AppState.workoutHistory = Array.isArray(parsed.workoutHistory) ? parsed.workoutHistory : [];
    } else {
      AppState.days = JSON.parse(JSON.stringify(DEFAULT_DAYS));
      AppState.workouts = JSON.parse(JSON.stringify(DEFAULT_WORKOUTS));
      AppState.workoutHistory = [];
      saveWorkoutsToStorage();
    }
  } catch (err) {
    console.error('Chyba při načítání z localStorage:', err);
    AppState.days = JSON.parse(JSON.stringify(DEFAULT_DAYS));
    AppState.workouts = JSON.parse(JSON.stringify(DEFAULT_WORKOUTS));
    AppState.workoutHistory = [];
  }

  // Zkontrolujeme platnost aktivní záložky
  if (!AppState.days.find(d => d.id === AppState.currentTab)) {
    AppState.currentTab = AppState.days[0] ? AppState.days[0].id : 'workout_a';
  }

  // Zajistíme setsData pro všechny dny a cviky
  AppState.days.forEach(day => {
    if (!AppState.workouts[day.id]) {
      AppState.workouts[day.id] = [];
    }
    AppState.workouts[day.id].forEach(item => ensureSetsData(item));
  });
}

// Uložení dat do localStorage
function saveWorkoutsToStorage() {
  try {
    const payload = {
      days: AppState.days,
      workouts: AppState.workouts,
      workoutHistory: AppState.workoutHistory
    };
    localStorage.setItem('silovy_trenink_data', JSON.stringify(payload));
  } catch (err) {
    console.error('Chyba při ukládání do localStorage:', err);
  }
}

// Stažení přenosné kopie plánu. Data zůstávají v zařízení a nic se neposílá na server.
function exportWorkoutData() {
  try {
    const payload = {
      format: 'silovy-trenink-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      days: AppState.days,
      workouts: AppState.workouts,
      workoutHistory: AppState.workoutHistory
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `silovy-trenink-zaloha-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Záloha tréninku byla stažena do zařízení.');
  } catch (err) {
    console.error('Chyba při exportu tréninkových dat:', err);
    showToast('Zálohu se nepodařilo vytvořit.');
  }
}

// Načtení databáze cviků z exercises.json s do-catch / try-catch
async function loadExerciseDatabase() {
  try {
    const res = await fetch('./exercises.json');
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    AppState.databaseExercises = data;
    renderCategoriesBar();
    renderDatabaseList();
  } catch (err) {
    console.warn('Nepodařilo se načíst exercises.json, použita vestavěná data:', err);
  }
}

// Dynamické vykreslení spodního TabBaru se všemi tréninkovými dny (A, B, C, D...)
function renderTabBar() {
  const container = document.getElementById('main-tabbar');
  if (!container) return;

  container.innerHTML = AppState.days.map((day, idx) => {
    // Vytáhneme zkrácený identifikátor (např. A, B, C nebo první písmeno)
    let iconLabel = day.title.replace(/trénink\s*/i, '').trim()[0] || `${idx + 1}`;
    iconLabel = iconLabel.toUpperCase();
    const isActive = AppState.currentTab === day.id;

    return `
      <button class="tab-item ${isActive ? 'active' : ''}" onclick="switchWorkoutDay('${day.id}')">
        <div class="tab-icon">${escapeHtml(iconLabel)}</div>
        <span class="tab-label">${escapeHtml(day.title)}</span>
      </button>
    `;
  }).join('');
}

// Přepnutí aktivního tréninkového dne
function switchWorkoutDay(dayId) {
  AppState.currentTab = dayId;
  renderTabBar();
  renderExerciseList();
  updateScheduleBanner();
}

// Vyhodnocení dne v týdnu pro indikaci a stavu odcvičených cviků
function updateScheduleBanner() {
  const currentDayMeta = AppState.days.find(d => d.id === AppState.currentTab) || {
    id: AppState.currentTab,
    title: 'Trénink',
    focus: 'Vlastní zaměření',
    scheduleDescription: 'Dle potřeby',
    scheduledWeekdays: []
  };

  const titleEl = document.getElementById('banner-workout-title');
  const focusEl = document.getElementById('banner-workout-focus');
  const badgeEl = document.getElementById('banner-schedule-badge');
  const countEl = document.getElementById('banner-exercise-count');
  const pctEl = document.getElementById('banner-progress-percent');
  const fillEl = document.getElementById('banner-progress-fill');

  const items = AppState.workouts[AppState.currentTab] || [];
  const total = items.length;
  const completedCount = items.filter(i => {
    ensureSetsData(i);
    return i.setsData.length > 0 && i.setsData.every(s => s.completed);
  }).length;

  const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  if (titleEl) titleEl.textContent = currentDayMeta.title;
  if (focusEl) focusEl.textContent = currentDayMeta.focus || 'Silový trénink';
  if (countEl) countEl.textContent = `Odcvičeno: ${completedCount} z ${total} cviků`;
  if (pctEl) pctEl.textContent = `${pct} %`;
  if (fillEl) fillEl.style.width = `${pct}%`;

  const currentWeekday = new Date().getDay(); // 0 = Ne, 1 = Po, 2 = Út, 3 = St, 4 = Čt, 5 = Pá, 6 = So
  const isToday = Array.isArray(currentDayMeta.scheduledWeekdays) && currentDayMeta.scheduledWeekdays.includes(currentWeekday);

  if (badgeEl) {
    if (isToday) {
      badgeEl.textContent = 'Dnes na plánu';
      badgeEl.className = 'badge-schedule today';
    } else if (currentDayMeta.scheduleDescription && currentDayMeta.scheduleDescription !== "Dle potřeby") {
      badgeEl.textContent = `Plán: ${currentDayMeta.scheduleDescription}`;
      badgeEl.className = 'badge-schedule';
    } else {
      badgeEl.textContent = 'Plán: Dle potřeby';
      badgeEl.className = 'badge-schedule';
    }
  }
}

// Získání formátovaného přehledu cviku v hlavičce
function getItemSummaryText(item) {
  ensureSetsData(item);
  const sets = item.setsData;
  if (!sets || sets.length === 0) return `${item.targetSets} sérií`;

  if (isTimedExercise(item)) {
    const durations = sets.map(s => Number(s.durationSeconds) || item.targetDurationSeconds);
    const allSameDuration = durations.every(duration => duration === durations[0]);
    const unit = item.durationPerSide ? ' s / strana' : ' s';
    return allSameDuration
      ? `${sets.length} série × ${durations[0]}${unit}`
      : `${sets.length} série (${durations.join('; ')}${unit})`;
  }

  if (item.trackWeight === false) {
    const reps = sets.map(s => Number(s.reps) || Number(item.targetReps) || 10);
    const allSameReps = reps.every(value => value === reps[0]);
    return allSameReps
      ? `${sets.length} série × ${reps[0]} opakování`
      : `${sets.length} série (${reps.join('; ')} opakování)`;
  }

  const weights = sets.map(s => Number(s.weightKg).toFixed(1).replace('.0', ''));
  const allSameWeight = weights.every(w => w === weights[0]);
  const reps = sets[0].reps;
  const allSameReps = sets.every(s => s.reps === reps);

  if (allSameWeight) {
    return `${sets.length} série × ${sets[0].reps} reps @ ${weights[0]} kg`;
  } else {
    const weightsStr = weights.join('; ') + ' kg';
    if (allSameReps) {
      return `${sets.length} série (${weightsStr}) × ${reps} reps`;
    } else {
      return `${sets.length} série (${weightsStr})`;
    }
  }
}

// Vykreslení seznamu cviků s dynamickým číslováním (1, 2, 3...)
function renderExerciseList() {
  const container = document.getElementById('exercise-list-container');
  const items = AppState.workouts[AppState.currentTab] || [];
  const activeDay = AppState.days.find(d => d.id === AppState.currentTab);
  const dayTitle = activeDay ? activeDay.title : 'tomto tréninku';

  if (items.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--text-secondary);">
        <h3 style="margin-bottom: 8px; color: var(--text-primary);">Žádné cviky v ${escapeHtml(dayTitle)}</h3>
        <p style="font-size: 14px; margin-bottom: 20px;">Klikněte na tlačítko níže pro přidání cviku z databáze nebo vytvoření vlastního.</p>
        <button class="btn-add-exercise-card" onclick="openAddExerciseModal()">+ Přidat první cvik</button>
      </div>
    `;
    updateScheduleBanner();
    return;
  }

  let html = '';

  items.forEach((item, index) => {
    ensureSetsData(item);
    const isTimed = isTimedExercise(item);
    const tracksWeight = item.trackWeight !== false;
    const progression = getProgressionSettings(item);
    const itemNumber = index + 1;
    const isExpanded = AppState.expandedItemIds.has(item.id);
    const settingsFirst = AppState.settingsFirstItemIds.has(item.id);
    const summaryText = getItemSummaryText(item);
    
    // Vyhodnocení stavu splnění
    const allCompleted = item.setsData.length > 0 && item.setsData.every(s => s.completed);
    const allTargetsMet = allCompleted && item.setsData.every(s => setHasMetTarget(item, s));
    const completedSetsCount = item.setsData.filter(s => s.completed).length;
    const currentSetNumber = item.setsData.find(s => !s.completed)?.setNumber;
    const cardStatusClass = allTargetsMet ? 'completed' : (completedSetsCount > 0 ? 'in-progress' : '');

    html += `
      <div class="exercise-card ${cardStatusClass} ${isExpanded ? 'expanded' : ''}" id="card-${item.id}">
        <!-- Textová hlavička (Vždy viditelná) -->
        <button class="exercise-header-btn" onclick="toggleExpand('${item.id}')">
          <div class="exercise-number">
            ${allTargetsMet ? '✓' : itemNumber}
          </div>
          <div class="exercise-info">
            <div class="exercise-top-line">
              <span class="exercise-name">${escapeHtml(item.name)}</span>
              
              ${allCompleted
                ? (allTargetsMet
                    ? '<span class="status-badge done">✓ Cíl splněn</span>'
                    : '<span class="status-badge in-progress">Cíl nesplněn</span>')
                : (completedSetsCount > 0
                    ? `<span class="status-badge in-progress">Zapsáno ${completedSetsCount}/${item.setsData.length}</span>`
                    : `<span class="expand-tag">${isExpanded ? '▲ Skrýt' : (completedSetsCount > 0 ? '▶ Pokračovat' : '▶ Cvičit')}</span>`)
              }
            </div>
            
            <div class="exercise-meta-line">
              <span class="category-tag">${escapeHtml(item.category || 'Cvik')}</span>
              <span class="summary-text">${summaryText}</span>
            </div>
          </div>
        </button>

        <!-- Záznam tréninku a přehled plánovaných vah -->
        <div class="exercise-detail-panel">
          <div class="workout-panel-heading">
            <div class="panel-title">Záznam tréninku</div>
            <span class="status-badge ${allTargetsMet ? 'done' : (allCompleted ? 'in-progress' : '')}">
              Zapsáno ${completedSetsCount}/${item.setsData.length}${allCompleted ? (allTargetsMet ? ' · cíl splněn' : ' · cíl nesplněn') : ''}
            </span>
          </div>

          <div class="exercise-management-row">
            <label class="exercise-order-control" for="exercise-order-${item.id}">
              <span>Pořadí v tomto dni</span>
              <select id="exercise-order-${item.id}" onchange="moveExerciseToPosition('${item.id}', this.value)">
                <option value="" selected disabled>${itemNumber}. pozice</option>
                ${items.map((_, targetIndex) => targetIndex === index ? '' : `<option value="${targetIndex + 1}">${targetIndex + 1}. pozice</option>`).join('')}
              </select>
            </label>
            <button class="btn-delete exercise-delete-btn" type="button" onclick="deleteExercise('${item.id}')">Odstranit z tohoto dne</button>
          </div>

          <!-- Společné cíle a přírůstek pro celý cvik -->
          <details class="exercise-settings" ${AppState.expandedSettingsItemIds.has(item.id) ? 'open' : ''} ontoggle="setExerciseSettingsExpanded('${item.id}', this.open)">
            <summary>Nastavení cviku</summary>
            <div class="exercise-settings-content">
          <div class="row-dual-inputs">
            <div class="input-control-row">
              <div class="input-label-row">
                <span>Počet sérií</span>
                <span class="unit-badge">sérií</span>
              </div>
              <div class="stepper-row">
                <button class="stepper-btn" onclick="adjustGlobalSets('${item.id}', -1)" aria-label="Snížit série">−</button>
                <div class="stepper-field-container">
                  <input 
                    type="number" 
                    class="stepper-field" 
                    value="${item.targetSets || 3}" 
                    onchange="updateGlobalSetsDirect('${item.id}', this.value)"
                  />
                </div>
                <button class="stepper-btn" onclick="adjustGlobalSets('${item.id}', 1)" aria-label="Zvýšit série">+</button>
              </div>
            </div>

            <div class="input-control-row">
              <div class="input-label-row">
                <span>Přírůstek na příště</span>
                <span class="unit-badge">+${progression.unit}</span>
              </div>
              <div class="stepper-row">
                <button class="stepper-btn" onclick="adjustProgressionIncrement('${item.id}', -${progression.step})" aria-label="Snížit přírůstek">−</button>
                <div class="stepper-field-container">
                  <input
                    type="number"
                    min="${progression.min}"
                    max="${progression.max}"
                    step="${progression.unit === 'kg' ? '0.25' : progression.step}"
                    class="stepper-field"
                    value="${progression.value}"
                    onchange="updateProgressionIncrementDirect('${item.id}', this.value)"
                  />
                  <span class="stepper-unit">${progression.unit}</span>
                </div>
                <button class="stepper-btn" onclick="adjustProgressionIncrement('${item.id}', ${progression.step})" aria-label="Zvýšit přírůstek">+</button>
              </div>
            </div>

            <div class="input-control-row">
              <div class="input-label-row">
                <span>${isTimed ? `Cílový čas${item.durationPerSide ? ' na každou stranu' : ''}` : 'Cíl opakování pro každou sérii'}</span>
                <span class="unit-badge">${isTimed ? 's' : 'opakování'}</span>
              </div>
              <div class="stepper-row">
                <button class="stepper-btn" onclick="${isTimed ? `adjustExerciseTargetDuration('${item.id}', -5)` : `adjustExerciseTargetReps('${item.id}', -1)`}" aria-label="Snížit cíl">−</button>
                <div class="stepper-field-container">
                  <input
                    type="number" 
                    min="1"
                    max="${isTimed ? 3600 : 100}"
                    step="${isTimed ? 5 : 1}"
                    class="stepper-field"
                    value="${isTimed ? item.targetDurationSeconds : item.targetReps}"
                    onchange="${isTimed ? `updateExerciseTargetDurationDirect('${item.id}', this.value)` : `updateExerciseTargetRepsDirect('${item.id}', this.value)`}"
                  />
                </div>
                <button class="stepper-btn" onclick="${isTimed ? `adjustExerciseTargetDuration('${item.id}', 5)` : `adjustExerciseTargetReps('${item.id}', 1)`}" aria-label="Zvýšit cíl">+</button>
              </div>
            </div>
          </div>

          ${tracksWeight ? `
            <div class="set-plan-settings">
              <div class="set-micro-label">Plánované váhy jednotlivých sérií</div>
              ${item.setsData.map(set => `
                <div class="set-plan-setting-row">
                  <span>Série ${set.setNumber}</span>
                  <div class="micro-stepper">
                    <button class="micro-btn" onclick="adjustSetWeight('${item.id}', ${set.setNumber}, -2.5)" aria-label="Snížit plánovanou váhu série ${set.setNumber}">−</button>
                    <input type="number" min="0" max="500" step="0.5" class="micro-input" value="${Number(set.weightKg).toFixed(1).replace('.0', '')}" onchange="updateSetWeightDirect('${item.id}', ${set.setNumber}, this.value)" />
                    <span class="micro-unit">kg</span>
                    <button class="micro-btn" onclick="adjustSetWeight('${item.id}', ${set.setNumber}, 2.5)" aria-label="Zvýšit plánovanou váhu série ${set.setNumber}">+</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div class="input-control-row">
            <span class="input-label-row">Poznámky k technice / pauzy:</span>
            <input type="text" class="notes-input" placeholder="Např. pauza 90s, stopka dole..." value="${escapeHtml(item.notes || '')}" onchange="updateNotesDirect('${item.id}', this.value)" />
          </div>
            </div>
          </details>

          ${settingsFirst
            ? '<div class="exercise-setup-hint">Nejprve nastav počet sérií, cíl a případné váhy. Po zavření nastavení se zobrazí jednotlivé série k zapisování.</div>'
            : `<div style="display: flex; flex-direction: column; gap: 8px;">
                <div class="panel-title" style="margin-top: 4px;">${isTimed ? 'Jednotlivé série (čas výdrže):' : (tracksWeight ? 'Jednotlivé série (váha a opakování):' : 'Jednotlivé série (opakování):')}</div>
                ${generateSetsCardsHtml(item)}
              </div>`}

          <div class="detail-actions-row">
            <button class="btn-done" onclick="toggleExpand('${item.id}')">Hotovo</button>
          </div>
        </div>
      </div>
    `;
  });

  // Tlačítko pro přidání dalšího cviku
  html += `
    <button class="btn-add-exercise-card" onclick="openAddExerciseModal()">
      + Přidat další cvik
    </button>
  `;

  // Globální tlačítko pro uzavření tréninku a navýšení vah na příště
  const anyCompleted = items.some(i => i.setsData && i.setsData.some(s => s.completed));
  if (anyCompleted) {
    html += `
      <button class="btn-finish-workout" onclick="finishWorkoutAndProgress()">
        🏆 Dokončit trénink a připravit příště
      </button>
    `;
  }

  container.innerHTML = html;
  updateScheduleBanner();
}

function moveExerciseToPosition(itemId, positionValue) {
  const items = AppState.workouts[AppState.currentTab];
  if (!Array.isArray(items)) return;
  const currentIndex = items.findIndex(item => item.id === itemId);
  const targetIndex = Number.parseInt(positionValue, 10) - 1;
  if (currentIndex < 0 || !Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= items.length || currentIndex === targetIndex) return;

  const [item] = items.splice(currentIndex, 1);
  items.splice(targetIndex, 0, item);
  saveWorkoutsToStorage();
  renderExerciseList();
  setTimeout(() => document.getElementById(`card-${itemId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  showToast(`Cvik „${item.name}“ přesunut na ${targetIndex + 1}. pozici.`);
}

// Rychlé označení všech sérií v cviku najednou
function toggleAllSetsInExercise(itemId) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  const allDone = item.setsData.every(s => s.completed);
  item.setsData.forEach(s => s.completed = !allDone);
  saveWorkoutsToStorage();
  renderExerciseList();
  showToast(allDone ? `Označení cviku "${item.name}" zrušeno` : `Cvik "${item.name}" označen jako hotový! ✓`);
}

// Vygenerování karet jednotlivých sérií a banneru progresivního přetížení
function generateSetsCardsHtml(item) {
  ensureSetsData(item);
  const isTimed = isTimedExercise(item);
  const tracksWeight = item.trackWeight !== false;
  const progression = getProgressionSettings(item);
  const inc = progression.value;
  const allCompleted = item.setsData.length > 0 && item.setsData.every(s => s.completed);
  const allTargetsMet = allCompleted && item.setsData.every(s => setHasMetTarget(item, s));
  const currentSetNumber = item.setsData.find(s => !s.completed)?.setNumber;

  let html = '';
  let progressionHtml = '';

  if (allCompleted && allTargetsMet) {
    let progressionDescription = '';
    let nextPreview = '';
    if (isTimed) {
      const nextSeconds = Math.min(3600, Number(item.targetDurationSeconds) + inc);
      progressionDescription = `Každá série dosáhla cílového času. Cíl lze příště zvýšit o <strong>+${inc} s</strong>.`;
      nextPreview = `Nový cíl: ${nextSeconds} s${item.durationPerSide ? ' na každou stranu' : ''}`;
    } else if (!tracksWeight) {
      const nextReps = Math.min(100, Number(item.targetReps) + inc);
      progressionDescription = `Každá série dosáhla cílového počtu opakování. Cíl lze příště zvýšit o <strong>+${inc} opakování</strong>.`;
      nextPreview = `Nový cíl: ${nextReps} opakování`;
    } else {
      const nextWeights = item.setsData.map(s => {
        const nextW = (Math.round((s.weightKg + inc) * 10) / 10).toFixed(1).replace('.0', '');
        return `${nextW} kg`;
      }).join('; ');
      progressionDescription = `Každá série dosáhla cílového počtu opakování. Váhy lze příště zvýšit o <strong>+${inc} kg</strong>.`;
      nextPreview = `Nové váhy na příště: ${nextWeights}`;
    }

    progressionHtml += `
      <div class="progression-banner">
        <div class="progression-title">
          <span>🚀 Cíl splněn ve všech sériích</span>
        </div>
        <div class="progression-desc">
          ${progressionDescription}
          <div class="progression-preview">
            <strong>${nextPreview}</strong>
          </div>
        </div>
        <button class="btn-apply-progression" onclick="applyProgression('${item.id}')">
          ⚡ Aplikovat zvýšení na příště (+${inc} ${progression.unit})
        </button>
      </div>
    `;
  } else if (allCompleted && !allTargetsMet) {
    progressionHtml += `
      <div class="progression-banner">
        <div class="progression-title"><span>Cíl v některé sérii nebyl dosažen</span></div>
        <div class="progression-desc">Přírůstek na příště se u tohoto cviku nepoužije. ${isTimed ? 'Cílový čas' : (tracksWeight ? 'Váhy' : 'Cíl opakování')} zůstane stejný.</div>
      </div>
    `;
  }

  item.setsData.forEach(set => {
    const targetMet = set.completed && setHasMetTarget(item, set);
    const setStatus = set.completed
      ? (targetMet ? '<span class="status-badge done">Cíl splněn</span>' : '<span class="status-badge in-progress">Pod cílem</span>')
      : '';
    html += `
      <div id="set-row-${item.id}-${set.setNumber}" class="set-row-card ${targetMet ? 'completed' : (set.completed ? 'in-progress' : (set.setNumber === currentSetNumber ? 'current' : ''))}">
        <div class="set-row-top">
          <span class="set-badge">Série ${set.setNumber}</span>
          ${!isTimed && tracksWeight ? `<span class="set-plan-inline">Plán ${Number(set.weightKg).toFixed(1).replace('.0', '')} kg · cíl ${item.targetReps} op.</span>` : ''}
          ${setStatus}
          ${set.completed
            ? '<button class="btn-set-check done" type="button" disabled>✓ Zapsáno</button>'
            : `<button class="btn-set-check" type="button" onclick="recordSet('${item.id}', ${set.setNumber})">Zapsat sérii</button>`}
        </div>

        <div class="set-row-controls">
          ${isTimed ? `
            <div class="set-micro-control">
              <label class="set-micro-label" for="actual-time-${item.id}-${set.setNumber}">Odcvičeno${item.durationPerSide ? ' na každou stranu' : ''} (cíl: ${item.targetDurationSeconds} s):</label>
              <input id="actual-time-${item.id}-${set.setNumber}" type="number" min="0" max="3600" step="1" class="micro-input" value="${set.completedDurationSeconds}" onchange="updateSetActualDurationDirect('${item.id}', ${set.setNumber}, this.value)" />
            </div>
          ` : `
            ${tracksWeight ? `
              <div class="set-micro-control">
                <label class="set-micro-label" for="actual-weight-${item.id}-${set.setNumber}">Skutečně zvednuto (kg):</label>
                <div class="micro-stepper">
                  <button class="micro-btn" onclick="adjustActualSetWeight('${item.id}', ${set.setNumber}, -2.5)" aria-label="Snížit skutečnou váhu">−</button>
                  <input id="actual-weight-${item.id}-${set.setNumber}" type="number" min="0" max="500" step="0.5" class="micro-input" value="${Number(set.completedWeightKg).toFixed(1).replace('.0', '')}" onchange="updateSetActualWeightDirect('${item.id}', ${set.setNumber}, this.value)" />
                  <span class="micro-unit">kg</span>
                  <button class="micro-btn" onclick="adjustActualSetWeight('${item.id}', ${set.setNumber}, 2.5)" aria-label="Zvýšit skutečnou váhu">+</button>
                </div>
              </div>
            ` : ''}
            <div class="set-micro-control">
              <label class="set-micro-label" for="actual-reps-${item.id}-${set.setNumber}">Skutečně odcvičeno (cíl: ${item.targetReps} op.):</label>
              <input id="actual-reps-${item.id}-${set.setNumber}" type="number" min="0" max="100" class="micro-input" value="${set.completedReps}" onchange="updateSetActualRepsDirect('${item.id}', ${set.setNumber}, this.value)" />
              ${set.lastCompletedReps !== undefined ? `<span class="set-micro-label">Minule: ${set.lastCompletedReps} / ${set.reps}</span>` : ''}
            </div>
          `}
        </div>
      </div>
    `;
  });

  html += progressionHtml;
  return html;
}

// Přepínání rozbalení / sbalení cviku
function toggleExpand(itemId) {
  if (AppState.expandedItemIds.has(itemId)) {
    AppState.expandedItemIds.delete(itemId);
  } else {
    AppState.expandedItemIds.add(itemId);
  }
  renderExerciseList();
  if (AppState.expandedItemIds.has(itemId)) {
    setTimeout(() => {
      const el = document.getElementById(`card-${itemId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 100);
  }
}

function setExerciseSettingsExpanded(itemId, isOpen) {
  if (isOpen) AppState.expandedSettingsItemIds.add(itemId);
  else {
    AppState.expandedSettingsItemIds.delete(itemId);
    if (AppState.settingsFirstItemIds.delete(itemId)) renderExerciseList();
  }
}

// Úprava váhy pro konkrétní sérii
function adjustSetWeight(itemId, setNumber, delta) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  const set = item.setsData.find(s => s.setNumber === setNumber);
  if (!set) return;

  const current = Number(set.weightKg) || 0;
  set.weightKg = Math.max(0, Math.min(500, Math.round((current + delta) * 10) / 10));
  if (!set.completed) set.completedWeightKg = set.weightKg;
  saveWorkoutsToStorage();
  renderExerciseList();
}

function updateSetWeightDirect(itemId, setNumber, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  const set = item.setsData.find(s => s.setNumber === setNumber);
  if (!set) return;

  const parsed = parseFloat(val);
  if (!isNaN(parsed)) {
    set.weightKg = Math.max(0, Math.min(500, parsed));
    if (!set.completed) set.completedWeightKg = set.weightKg;
    saveWorkoutsToStorage();
    renderExerciseList();
  }
}

function adjustActualSetWeight(itemId, setNumber, delta) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  const set = item.setsData.find(s => s.setNumber === setNumber);
  if (!set) return;
  set.completedWeightKg = Math.max(0, Math.min(500, Math.round(((Number(set.completedWeightKg) || 0) + delta) * 10) / 10));
  saveWorkoutsToStorage();
  renderExerciseList();
}

function updateSetActualWeightDirect(itemId, setNumber, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item || item.trackWeight === false) return;
  ensureSetsData(item);
  const set = item.setsData.find(s => s.setNumber === setNumber);
  if (!set) return;
  const parsed = parseFloat(val);
  if (Number.isFinite(parsed)) {
    set.completedWeightKg = Math.max(0, Math.min(500, parsed));
    saveWorkoutsToStorage();
    if (set.completed) renderExerciseList();
  }
}

// Úprava společného cíle opakování pro celý cvik
function setExerciseTargetReps(item, value) {
  const parsed = parseInt(value, 10);
  if (!Number.isFinite(parsed)) return;
  item.targetReps = Math.max(1, Math.min(100, parsed));
  item.setsData.forEach(set => {
    set.reps = item.targetReps;
    if (!set.completed) set.completedReps = item.targetReps;
  });
  saveWorkoutsToStorage();
  renderExerciseList();
}

function adjustExerciseTargetReps(itemId, delta) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  setExerciseTargetReps(item, (Number(item.targetReps) || 10) + delta);
}

function updateExerciseTargetRepsDirect(itemId, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  setExerciseTargetReps(item, val);
}

function updateSetActualRepsDirect(itemId, setNumber, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item || isTimedExercise(item)) return;
  ensureSetsData(item);
  const set = item.setsData.find(s => s.setNumber === setNumber);
  if (!set) return;

  const parsed = parseInt(val, 10);
  if (Number.isFinite(parsed)) {
    set.completedReps = Math.max(0, Math.min(100, parsed));
    saveWorkoutsToStorage();
    if (set.completed) renderExerciseList();
  }
}

function setExerciseTargetDuration(item, value) {
  const parsed = parseInt(value, 10);
  if (!Number.isFinite(parsed)) return;
  item.targetDurationSeconds = Math.max(1, Math.min(3600, parsed));
  item.setsData.forEach(set => {
    set.durationSeconds = item.targetDurationSeconds;
    if (!set.completed) set.completedDurationSeconds = item.targetDurationSeconds;
  });
  saveWorkoutsToStorage();
  renderExerciseList();
}

function adjustExerciseTargetDuration(itemId, delta) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item || !isTimedExercise(item)) return;
  ensureSetsData(item);
  setExerciseTargetDuration(item, Number(item.targetDurationSeconds) + delta);
}

function updateExerciseTargetDurationDirect(itemId, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item || !isTimedExercise(item)) return;
  ensureSetsData(item);
  setExerciseTargetDuration(item, val);
}

function updateSetActualDurationDirect(itemId, setNumber, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item || !isTimedExercise(item)) return;
  ensureSetsData(item);
  const set = item.setsData.find(s => s.setNumber === setNumber);
  if (!set) return;

  const parsed = parseInt(val, 10);
  if (Number.isFinite(parsed)) {
    set.completedDurationSeconds = Math.max(0, Math.min(3600, parsed));
    saveWorkoutsToStorage();
    if (set.completed) renderExerciseList();
  }
}

function recordSet(itemId, setNumber) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  const set = item.setsData.find(s => s.setNumber === setNumber);
  if (!set) return;

  if (isTimedExercise(item)) {
    const actualInput = document.getElementById(`actual-time-${itemId}-${setNumber}`);
    const actualSeconds = parseInt(actualInput?.value ?? set.completedDurationSeconds, 10);
    if (Number.isFinite(actualSeconds)) {
      set.completedDurationSeconds = Math.max(0, Math.min(3600, actualSeconds));
    }
  } else {
    if (item.trackWeight !== false) {
      const actualWeightInput = document.getElementById(`actual-weight-${itemId}-${setNumber}`);
      const actualWeight = parseFloat(actualWeightInput?.value ?? set.completedWeightKg);
      if (Number.isFinite(actualWeight)) set.completedWeightKg = Math.max(0, Math.min(500, actualWeight));
    }
    const actualInput = document.getElementById(`actual-reps-${itemId}-${setNumber}`);
    const actualReps = parseInt(actualInput?.value ?? set.completedReps, 10);
    if (Number.isFinite(actualReps)) {
      set.completedReps = Math.max(0, Math.min(100, actualReps));
    }
  }

  set.completed = true;
  saveWorkoutsToStorage();
  renderExerciseList();
  const nextSet = item.setsData.find(next => !next.completed);
  const scrollTarget = nextSet
    ? document.getElementById(`set-row-${itemId}-${nextSet.setNumber}`)
    : document.querySelector(`#card-${itemId} .progression-banner`);
  if (scrollTarget) setTimeout(() => scrollTarget.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);

  const targetMet = setHasMetTarget(item, set);
  const result = isTimedExercise(item)
    ? `${set.completedDurationSeconds}/${set.durationSeconds} s${item.durationPerSide ? ' na každou stranu' : ''}`
    : `${item.trackWeight === false ? '' : `${Number(set.completedWeightKg).toFixed(1).replace('.0', '')} kg · `}${set.completedReps}/${set.reps} opakování`;
  showToast(targetMet
    ? `Série ${setNumber} zapsána · ${result}, cíl splněn.`
    : `Série ${setNumber} zapsána · ${result}, cíl nesplněn. Přírůstek se nepoužije.`);
}

// Aplikování progresivního přetížení na konkrétní cvik
function applyProgression(itemId) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  if (!item.setsData.every(s => setHasMetTarget(item, s))) return;

  const progression = getProgressionSettings(item);
  const inc = progression.value;
  if (isTimedExercise(item)) {
    item.targetDurationSeconds = Math.min(3600, Number(item.targetDurationSeconds) + inc);
    item.setsData.forEach(s => {
      s.lastCompletedDurationSeconds = s.completedDurationSeconds;
      s.durationSeconds = item.targetDurationSeconds;
      s.completedDurationSeconds = item.targetDurationSeconds;
      s.completed = false;
    });
  } else if (item.trackWeight === false) {
    item.targetReps = Math.min(100, Number(item.targetReps) + inc);
    item.setsData.forEach(s => {
      s.lastCompletedReps = s.completedReps;
      s.reps = item.targetReps;
      s.completedReps = item.targetReps;
      s.completed = false;
    });
  } else {
    item.setsData.forEach(s => {
      s.lastCompletedWeightKg = Number(s.completedWeightKg) || Number(s.weightKg) || 0;
      s.weightKg = Math.round((s.lastCompletedWeightKg + inc) * 10) / 10;
      s.completedWeightKg = s.weightKg;
      s.completed = false;
      s.lastCompletedReps = s.completedReps;
      s.completedReps = s.reps;
    });
    item.weightKg = item.setsData[0].weightKg;
  }
  saveWorkoutsToStorage();
  renderExerciseList();

  if (isTimedExercise(item)) {
    showToast(`Časový cíl zvýšen na ${item.targetDurationSeconds} s (+${inc} s) 💪`);
  } else if (item.trackWeight === false) {
    showToast(`Cíl zvýšen na ${item.targetReps} opakování (+${inc}) 💪`);
  } else {
    const preview = item.setsData.map(s => `${Number(s.weightKg).toFixed(1).replace('.0', '')} kg`).join(', ');
    showToast(`Váhy navýšeny na příště: ${preview} (+${inc} kg) 💪`);
  }
}

// Globální dokončení tréninku a navýšení vah na příště
function finishWorkoutAndProgress() {
  const items = AppState.workouts[AppState.currentTab] || [];
  const activeDay = AppState.days.find(day => day.id === AppState.currentTab);
  const completedSets = items.reduce((total, item) => {
    ensureSetsData(item);
    return total + item.setsData.filter(set => set.completed).length;
  }, 0);
  let progressedCount = 0;
  let completedCount = 0;
  let missedCount = 0;

  if (completedSets > 0) {
    const historyEntry = {
      id: `session-${Date.now()}`,
      completedAt: new Date().toISOString(),
      dayId: AppState.currentTab,
      dayTitle: activeDay ? activeDay.title : 'Trénink',
      exercises: items.map(item => {
        ensureSetsData(item);
        return {
          name: item.name,
          trackingType: isTimedExercise(item) ? 'time' : 'reps',
          trackWeight: item.trackWeight !== false,
          sets: item.setsData.map(set => ({
            setNumber: set.setNumber,
            completed: Boolean(set.completed),
            targetMet: setHasMetTarget(item, set),
            weightKg: Number(set.completedWeightKg) || 0,
            plannedWeightKg: Number(set.weightKg) || 0,
            targetReps: Number(set.reps) || 0,
            completedReps: Number(set.completedReps) || 0,
            targetDurationSeconds: Number(set.durationSeconds) || 0,
            completedDurationSeconds: Number(set.completedDurationSeconds) || 0
          }))
        };
      })
    };
    AppState.workoutHistory.unshift(historyEntry);
  }

  items.forEach(item => {
    ensureSetsData(item);
    const allDone = item.setsData.every(s => s.completed);
    const allTargetsMet = allDone && item.setsData.every(s => setHasMetTarget(item, s));
    const progression = getProgressionSettings(item);
    const inc = progression.value;

    if (allDone) {
      completedCount++;
      if (!allTargetsMet) missedCount++;
      if (allTargetsMet && isTimedExercise(item)) {
        item.targetDurationSeconds = Math.min(3600, Number(item.targetDurationSeconds) + inc);
        item.setsData.forEach(s => s.durationSeconds = item.targetDurationSeconds);
        progressedCount++;
      } else if (allTargetsMet && item.trackWeight === false) {
        item.targetReps = Math.min(100, Number(item.targetReps) + inc);
        item.setsData.forEach(s => s.reps = item.targetReps);
        progressedCount++;
      } else if (allTargetsMet) {
        item.setsData.forEach(s => {
          s.weightKg = Math.round(((Number(s.completedWeightKg) || Number(s.weightKg)) + inc) * 10) / 10;
          s.completedWeightKg = s.weightKg;
        });
        item.weightKg = item.setsData[0].weightKg;
        progressedCount++;
      }
    }
    item.setsData.forEach(s => {
      if (s.completed) {
        if (isTimedExercise(item)) s.lastCompletedDurationSeconds = s.completedDurationSeconds;
        else s.lastCompletedReps = s.completedReps;
      }
      s.completed = false;
      if (isTimedExercise(item)) {
        s.durationSeconds = item.targetDurationSeconds;
        s.completedDurationSeconds = item.targetDurationSeconds;
      } else {
        s.reps = item.targetReps;
        s.completedReps = item.targetReps;
        if (item.trackWeight !== false) s.completedWeightKg = Number(s.weightKg) || 0;
      }
    });
  });

  saveWorkoutsToStorage();
  renderExerciseList();

  if (progressedCount > 0) {
    showToast(`Trénink dokončen! Přírůstek použit u ${progressedCount} cviků.${missedCount ? ` U ${missedCount} cviků zůstal cíl stejný.` : ''}`);
  } else if (completedCount > 0) {
    showToast(missedCount
      ? `Trénink dokončen. U cviků s nesplněným cílem se přírůstek nepoužil.`
      : `Trénink dokončen. Série jsou připravené na příště.`);
  } else {
    showToast(`Trénink byl resetován pro příští týden.`);
  }
}

function openWorkoutHistory() {
  renderWorkoutHistory();
  document.getElementById('modal-workout-history')?.classList.add('open');
}

function closeWorkoutHistory() {
  document.getElementById('modal-workout-history')?.classList.remove('open');
}

function openAppChangelog() {
  renderAppChangelog();
  document.getElementById('modal-app-changelog')?.classList.add('open');
}

function closeAppChangelog() {
  document.getElementById('modal-app-changelog')?.classList.remove('open');
}

function renderAppChangelog() {
  const container = document.getElementById('app-changelog-list');
  if (!container) return;
  container.innerHTML = APP_CHANGELOG.map(release => `
    <article class="changelog-release">
      <span class="changelog-version">Verze ${escapeHtml(release.version)}</span>
      <ul>${release.features.map(feature => `<li>${escapeHtml(feature)}</li>`).join('')}</ul>
    </article>
  `).join('');
}

function deleteWorkoutHistoryEntry(sessionId) {
  const session = AppState.workoutHistory.find(entry => String(entry.id) === String(sessionId));
  if (!session) return;
  const dayTitle = session.dayTitle || 'Trénink';
  const date = new Date(session.completedAt);
  const dateLabel = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('cs-CZ');
  const description = dateLabel ? `${dayTitle} (${dateLabel})` : dayTitle;

  if (!confirm(`Opravdu smazat záznam tréninku ${description}?`)) return;
  AppState.workoutHistory = AppState.workoutHistory.filter(entry => String(entry.id) !== String(sessionId));
  saveWorkoutsToStorage();
  renderWorkoutHistory();
  showToast('Záznam tréninku byl smazán.');
}

function deleteAllWorkoutHistory() {
  if (!Array.isArray(AppState.workoutHistory) || AppState.workoutHistory.length === 0) return;
  const count = AppState.workoutHistory.length;
  if (!confirm(`Opravdu smazat celou historii (${count} záznamů)?`)) return;
  AppState.workoutHistory = [];
  saveWorkoutsToStorage();
  renderWorkoutHistory();
  showToast('Celá historie tréninků byla smazána.');
}

function renderWorkoutHistory() {
  const container = document.getElementById('workout-history-list');
  if (!container) return;
  const history = Array.isArray(AppState.workoutHistory) ? AppState.workoutHistory : [];

  if (history.length === 0) {
    container.innerHTML = '<div class="history-empty">Zatím tu nejsou žádné dokončené tréninky. Po prvním tréninku se jeho zapsané série objeví zde.</div>';
    return;
  }

  container.innerHTML = history.map(session => {
    const date = new Date(session.completedAt);
    const dateLabel = Number.isNaN(date.getTime()) ? 'Neznámé datum' : date.toLocaleString('cs-CZ', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const loggedSets = (session.exercises || []).reduce((total, exercise) =>
      total + (exercise.sets || []).filter(set => set.completed).length, 0);
    const exerciseRows = (session.exercises || []).map(exercise => {
      const completed = (exercise.sets || []).filter(set => set.completed);
      if (completed.length === 0) return '';
      const setResults = completed.map(set => {
        if (exercise.trackingType === 'time') {
          const actual = Number(set.completedDurationSeconds) || 0;
          const target = Number(set.targetDurationSeconds) || 0;
          return `S${set.setNumber}: ${actual} s${actual < target ? ` (cíl ${target} s)` : ''}`;
        }
        const reps = Number(set.completedReps) || 0;
        const target = Number(set.targetReps) || 0;
        const actualWeight = Number(set.weightKg) || 0;
        const plannedWeight = Number(set.plannedWeightKg ?? set.weightKg) || 0;
        const weight = exercise.trackWeight
          ? `${actualWeight.toFixed(1).replace('.0', '')} kg${actualWeight !== plannedWeight ? ` (plán ${plannedWeight.toFixed(1).replace('.0', '')} kg)` : ''} × `
          : '';
        return `S${set.setNumber}: ${weight}${reps}${target && reps < target ? ` / ${target}` : ''}`;
      }).join(' · ');
      return `<div class="history-exercise"><strong>${escapeHtml(exercise.name || 'Cvik')}</strong><span>${setResults}</span></div>`;
    }).filter(Boolean).join('');

    return `
      <article class="history-session-card">
        <div class="history-session-heading">
          <div><strong>${escapeHtml(session.dayTitle || 'Trénink')}</strong><span>${escapeHtml(dateLabel)}</span></div>
          <div class="history-session-actions">
            <span class="history-set-count">${loggedSets} ${loggedSets === 1 ? 'série' : (loggedSets >= 2 && loggedSets <= 4 ? 'série' : 'sérií')}</span>
            <button class="history-delete-btn" type="button" onclick="deleteWorkoutHistoryEntry('${escapeHtml(String(session.id || ''))}')">Smazat den</button>
          </div>
        </div>
        ${exerciseRows || '<div class="history-exercise"><span>Nejsou uložené žádné série.</span></div>'}
      </article>
    `;
  }).join('');
  container.insertAdjacentHTML('afterbegin', '<div class="history-list-actions"><button class="history-delete-all-btn" type="button" onclick="deleteAllWorkoutHistory()">Smazat celou historii</button></div>');
}

// Globální počet sérií
function adjustGlobalSets(itemId, delta) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  const current = parseInt(item.targetSets, 10) || 3;
  item.targetSets = Math.max(1, Math.min(20, current + delta));
  ensureSetsData(item);
  saveWorkoutsToStorage();
  renderExerciseList();
}

function updateGlobalSetsDirect(itemId, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  const parsed = parseInt(val, 10);
  if (!isNaN(parsed)) {
    item.targetSets = Math.max(1, Math.min(20, parsed));
    ensureSetsData(item);
    saveWorkoutsToStorage();
    renderExerciseList();
  }
}

// Nastavení přírůstku progresu (kg)
function adjustProgressionIncrement(itemId, delta) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  const progression = getProgressionSettings(item);
  const precision = progression.precision;
  item[progression.key] = Math.max(progression.min, Math.min(progression.max, Math.round((progression.value + delta) * precision) / precision));
  saveWorkoutsToStorage();
  renderExerciseList();
}

function updateProgressionIncrementDirect(itemId, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  ensureSetsData(item);
  const progression = getProgressionSettings(item);
  const parsed = parseFloat(val);
  if (!isNaN(parsed)) {
    const precision = progression.precision;
    item[progression.key] = Math.max(progression.min, Math.min(progression.max, Math.round(parsed * precision) / precision));
    saveWorkoutsToStorage();
    renderExerciseList();
  }
}

function updateNotesDirect(itemId, val) {
  const items = AppState.workouts[AppState.currentTab];
  const item = items.find(i => i.id === itemId);
  if (!item) return;
  item.notes = val;
  saveWorkoutsToStorage();
}

function deleteExercise(itemId) {
  const items = AppState.workouts[AppState.currentTab] || [];
  const item = items.find(exercise => exercise.id === itemId);
  if (!item) return;
  const activeDay = AppState.days.find(day => day.id === AppState.currentTab);
  const dayTitle = activeDay?.title || 'tento trénink';
  if (confirm(`Opravdu odstranit cvik „${item.name}“ z tréninkového dne „${dayTitle}“? Historie tréninků zůstane zachovaná.`)) {
    AppState.workouts[AppState.currentTab] = items.filter(i => i.id !== itemId);
    AppState.expandedItemIds.delete(itemId);
    AppState.expandedSettingsItemIds.delete(itemId);
    AppState.settingsFirstItemIds.delete(itemId);
    saveWorkoutsToStorage();
    renderExerciseList();
    showToast(`Cvik „${item.name}“ byl odebrán z dne „${dayTitle}“.`);
  }
}

// ==========================================
// VYTVOŘENÍ PLÁNU A IMPORT MARKDOWNU
// ==========================================

const PLAN_IMPORT_DRAFT_KEY = 'silovy_trenink_plan_import_draft';
const PLAN_CREATION_METHOD_KEY = 'silovy_trenink_last_plan_creation_method';

function rememberPlanCreationMethod(method) {
  try {
    localStorage.setItem(PLAN_CREATION_METHOD_KEY, method);
  } catch (error) {
    console.warn('Poslední způsob vytvoření plánu se nepodařilo uložit.', error);
  }
}

function updateLastPlanCreationMethodLabel() {
  const label = document.getElementById('plan-method-last-used');
  if (!label) return;
  const methods = {
    manual: 'Vytvořit ručně',
    import: 'Importovat Markdown',
    ai: 'Vytvořit plán hlasem přes AI'
  };
  let method = '';
  try {
    method = localStorage.getItem(PLAN_CREATION_METHOD_KEY) || '';
  } catch (error) {
    method = '';
  }
  label.hidden = !methods[method];
  if (methods[method]) label.textContent = `Naposledy použito: ${methods[method]}`;
}

function loadPlanImportDraft() {
  try {
    return localStorage.getItem(PLAN_IMPORT_DRAFT_KEY) || '';
  } catch (error) {
    return '';
  }
}

function savePlanImportDraft(markdown) {
  try {
    if (markdown.trim()) localStorage.setItem(PLAN_IMPORT_DRAFT_KEY, markdown);
    else localStorage.removeItem(PLAN_IMPORT_DRAFT_KEY);
  } catch (error) {
    console.warn('Rozpracovaný import se nepodařilo uložit.', error);
  }
  updatePlanMarkdownCopyButton();
  updatePlanImportDraftStatus(Boolean(markdown.trim()));
}

function updatePlanMarkdownCopyButton() {
  const field = document.getElementById('import-plan-markdown');
  const button = document.getElementById('btn-copy-plan-markdown');
  if (field && button) button.disabled = !field.value.trim();
}

async function copyPlanMarkdown() {
  const field = document.getElementById('import-plan-markdown');
  const markdown = field.value;
  if (!markdown.trim()) {
    showToast('Nejdřív vlož nebo nahraj obsah Markdownu.');
    return;
  }
  try {
    await navigator.clipboard.writeText(markdown);
    showToast('Obsah Markdownu zkopírován.');
  } catch (error) {
    field.focus();
    field.select();
    showToast('Text je označený. Podrž ho a zvol Kopírovat.');
  }
}

function clearPlanImportDraft() {
  try {
    localStorage.removeItem(PLAN_IMPORT_DRAFT_KEY);
  } catch (error) {
    console.warn('Rozpracovaný import se nepodařilo odstranit.', error);
  }
  updatePlanImportDraftStatus(false);
}

function updatePlanImportDraftStatus(hasDraft) {
  const status = document.getElementById('plan-import-draft-status');
  if (!status) return;
  status.hidden = !hasDraft;
  status.textContent = hasDraft ? 'Rozpracovaný import se průběžně ukládá v tomto prohlížeči.' : '';
}

function openCreatePlanModal() {
  updateLastPlanCreationMethodLabel();
  document.getElementById('modal-create-plan')?.classList.add('open');
}

function closeCreatePlanModal() {
  document.getElementById('modal-create-plan')?.classList.remove('open');
}

function startManualPlanCreation() {
  rememberPlanCreationMethod('manual');
  closeCreatePlanModal();
  AppState.manualPlanFlow = true;
  openAddDayModal();
}

function openImportPlanModal(rememberMethod = true) {
  if (rememberMethod) rememberPlanCreationMethod('import');
  closeCreatePlanModal();
  AppState.planImportMappings = {};
  AppState.planImportParameterOverrides = {};
  AppState.pendingPlanImport = null;
  document.getElementById('import-plan-file').value = '';
  document.getElementById('import-plan-markdown').value = loadPlanImportDraft();
  updatePlanMarkdownCopyButton();
  updatePlanImportDraftStatus(Boolean(document.getElementById('import-plan-markdown').value.trim()));
  document.getElementById('import-plan-preview').innerHTML = '';
  document.getElementById('btn-confirm-import-plan').disabled = true;
  document.getElementById('modal-import-plan').classList.add('open');
}

function getAIPlanPrompt() {
  const exerciseNames = AppState.databaseExercises.map(exercise => `- ${exercise.name}`).join('\n');
  const availableExercises = exerciseNames || '- Databáze cviků se právě načítá.';
  return `Z následujícího diktátu vytvoř jeden importní Markdown plán pro aplikaci Silový Trénink. Nic neodhaduj: pokud chybí název dne, cvik, počet sérií nebo cílový údaj (opakování, čas či váha), nejdřív polož jen nutné otázky. Pro každý cvik vyber a použij přesný název z tohoto seznamu:
${availableExercises}

Potom vrať pouze Markdown bez komentáře, přesně podle tohoto formátu:
# Název dne
Zaměření: ...
Plánované dny: ...

## Český název cviku (English name)
Série: N
Opakování: N
Váhy: N; N; N kg
Přírůstek: N kg

U časového cviku použij místo Opakování řádek „Čas: N s“ a případný přírůstek v sekundách. U cviku bez sledované váhy řádek Váhy vynech; přírůstek opakování uveď jako „Přírůstek: N opakování“. Přírůstek zapiš jen tehdy, když zazněl. Váhu uveď jednou pro všechny série, nebo jednou pro každou sérii oddělenou středníkem. Názvy cviků piš česky a anglický název přidej do závorky.`;
}

function openAIPlanPromptModal() {
  rememberPlanCreationMethod('ai');
  closeCreatePlanModal();
  document.getElementById('ai-plan-prompt-text').value = getAIPlanPrompt();
  document.getElementById('ai-plan-example-markdown').textContent = getAIPlanExampleMarkdown();
  document.getElementById('modal-ai-plan-prompt').classList.add('open');
}

function getAIPlanExampleMarkdown() {
  return `# Trénink D
Zaměření: Nohy

## Dřep s velkou činkou (Barbell Squat)
Série: 3
Opakování: 12
Váhy: 60; 65; 70 kg
Přírůstek: 2,5 kg`;
}

function closeAIPlanPromptModal() {
  document.getElementById('modal-ai-plan-prompt')?.classList.remove('open');
  document.getElementById('modal-create-plan')?.classList.add('open');
}

async function copyAIPlanPrompt() {
  const prompt = getAIPlanPrompt();
  const field = document.getElementById('ai-plan-prompt-text');
  try {
    await navigator.clipboard.writeText(prompt);
    showToast('Prompt zkopírován. Vlož ho do AI.');
  } catch (error) {
    field.focus();
    field.select();
    showToast('Text je označený. Podrž ho a zvol Kopírovat.');
  }
}

function continueToAIPlanImport() {
  document.getElementById('modal-ai-plan-prompt')?.classList.remove('open');
  openImportPlanModal(false);
}

function useAIPlanExample() {
  document.getElementById('modal-ai-plan-prompt')?.classList.remove('open');
  openImportPlanModal(false);
  const markdown = getAIPlanExampleMarkdown();
  document.getElementById('import-plan-markdown').value = markdown;
  savePlanImportDraft(markdown);
  previewImportedPlan();
}

function closeImportPlanModal() {
  document.getElementById('modal-import-plan')?.classList.remove('open');
  AppState.pendingPlanImport = null;
}

function getPlanMarkdownTemplate() {
  return `# Trénink D
Zaměření: Nohy a střed těla
Plánované dny: Sobota

## Dřep s velkou činkou (Barbell Squat)
Série: 3
Opakování: 12
Váhy: 60; 65; 70 kg
Přírůstek: 2,5 kg

## Plank
Série: 3
Čas: 30 s
Přírůstek: 5 s`;
}

function fillPlanMarkdownTemplate() {
  const field = document.getElementById('import-plan-markdown');
  field.value = getPlanMarkdownTemplate();
  savePlanImportDraft(field.value);
  invalidatePlanImportPreview();
}

function handlePlanMarkdownInput() {
  const markdown = document.getElementById('import-plan-markdown').value;
  AppState.planImportMappings = {};
  AppState.planImportParameterOverrides = {};
  savePlanImportDraft(markdown);
  invalidatePlanImportPreview();
}

function invalidatePlanImportPreview() {
  AppState.pendingPlanImport = null;
  document.getElementById('btn-confirm-import-plan').disabled = true;
  const preview = document.getElementById('import-plan-preview');
  if (preview) preview.innerHTML = '<div class="import-preview-summary"><p>Text se změnil. Zkontroluj ho znovu před vytvořením plánu.</p></div>';
}

async function loadPlanMarkdownFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const markdown = await file.text();
    document.getElementById('import-plan-markdown').value = markdown;
    AppState.planImportMappings = {};
    AppState.planImportParameterOverrides = {};
    savePlanImportDraft(markdown);
    document.getElementById('import-plan-preview').innerHTML = '';
    document.getElementById('btn-confirm-import-plan').disabled = true;
    AppState.pendingPlanImport = null;
  } catch (error) {
    console.error('Soubor Markdown se nepodařilo načíst:', error);
    showToast('Soubor se nepodařilo načíst. Zkus vložit jeho text.');
  }
}

function normalizePlanText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getExerciseNameAliases(exercise) {
  const aliases = [exercise.name, String(exercise.name || '').split('(')[0]];
  const parentheses = String(exercise.name || '').matchAll(/\(([^)]+)\)/g);
  for (const match of parentheses) aliases.push(...match[1].split(/[\/|,]/));
  return [...new Set(aliases.map(normalizePlanText).filter(Boolean))];
}

function scoreExerciseNameMatch(wanted, alias) {
  if (wanted === alias) return 1;
  const wantedWords = [...new Set(wanted.split(' ').filter(Boolean))];
  const aliasWords = [...new Set(alias.split(' ').filter(Boolean))];
  if (!wantedWords.length || !aliasWords.length) return 0;
  const aliasWordSet = new Set(aliasWords);
  const overlap = wantedWords.filter(word => aliasWordSet.has(word)).length;
  const coverage = overlap / wantedWords.length;
  const unionSize = new Set([...wantedWords, ...aliasWords]).size;
  const jaccard = unionSize ? overlap / unionSize : 0;
  return coverage * 0.7 + jaccard * 0.3;
}

function getExerciseMatchSuggestions(name) {
  const wanted = normalizePlanText(name);
  if (!wanted) return [];
  return AppState.databaseExercises
    .map(exercise => ({
      exercise,
      score: Math.max(...getExerciseNameAliases(exercise).map(alias => scoreExerciseNameMatch(wanted, alias)), 0)
    }))
    .filter(match => match.score >= 0.45)
    .sort((left, right) => right.score - left.score || left.exercise.name.localeCompare(right.exercise.name, 'cs'));
}

function findExerciseInDatabase(name, mappedId = '') {
  if (mappedId) return AppState.databaseExercises.find(exercise => exercise.id === mappedId) || null;
  const wanted = normalizePlanText(name);
  if (!wanted) return null;

  const exactMatches = AppState.databaseExercises.filter(exercise => getExerciseNameAliases(exercise).includes(wanted));
  if (exactMatches.length === 1) return exactMatches[0];
  if (exactMatches.length > 1) return null;

  const suggestions = getExerciseMatchSuggestions(name);
  const best = suggestions[0];
  const runnerUp = suggestions[1];
  if (best?.score >= 0.84 && (!runnerUp || best.score - runnerUp.score >= 0.12)) return best.exercise;
  return null;
}

function parsePlanNumber(value) {
  const match = String(value || '').match(/-?\d+(?:[.,]\d+)?/);
  if (!match) return NaN;
  return Number(match[0].replace(',', '.'));
}

function parsePlanNumberList(value) {
  const raw = String(value || '').trim();
  if (!raw) return [];
  let parts = raw.split(/[;|]/).map(part => part.trim()).filter(Boolean);
  if (parts.length === 1 && /,\s+/.test(raw)) parts = raw.split(/,\s+/).map(part => part.trim()).filter(Boolean);
  return parts.map(parsePlanNumber);
}

function parsePlanMarkdown(markdown) {
  const result = { title: '', focus: '', schedule: '', exercises: [], errors: [] };
  let currentExercise = null;

  const finishExercise = () => {
    if (currentExercise) result.exercises.push(currentExercise);
    currentExercise = null;
  };

  String(markdown || '').split(/\r?\n/).forEach(line => {
    const heading = line.match(/^\s*(#{1,2})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      if (heading[1].length === 1) {
        finishExercise();
        result.title = heading[2].trim();
      } else {
        finishExercise();
        currentExercise = { name: heading[2].trim(), fields: {}, issues: [], exercise: null };
      }
      return;
    }

    const field = line.match(/^\s*([^:]+):\s*(.*?)\s*$/);
    if (!field) return;
    const key = normalizePlanText(field[1]);
    const value = field[2].trim();

    if (currentExercise) {
      const fieldNames = {
        sets: ['serie', 'serii', 'pocet serii', 'sets'],
        reps: ['opakovani', 'pocet opakovani', 'cil opakovani', 'cilove opakovani', 'opakovani pro kazdou serii', 'reps'],
        weights: ['vaha', 'vahy', 'planovana vaha', 'planovane vahy', 'weights'],
        duration: ['cas', 'cilovy cas', 'planovany cas', 'cas vydrze', 'duration', 'time'],
        increment: ['prirustek', 'prirustek na priste', 'increment']
      };
      for (const [fieldKey, aliases] of Object.entries(fieldNames)) {
        if (aliases.includes(key)) currentExercise.fields[fieldKey] = value;
      }
      return;
    }

    if (['zamereni', 'focus'].includes(key)) result.focus = value;
    if (['planovane dny', 'dny', 'schedule'].includes(key)) result.schedule = value;
  });
  finishExercise();

  if (!result.title) result.errors.push('Doplň název dne do nadpisu # Trénink D.');
  if (!result.exercises.length) result.errors.push('Plán neobsahuje žádný cvik. Každý cvik uveď nadpisem ## Název cviku.');
  if (!AppState.databaseExercises.length) result.errors.push('Databáze cviků se ještě nenačetla. Zavři okno a zkus import znovu.');

  const usedExerciseIds = new Set();
  result.exercises.forEach((item, index) => {
    Object.assign(item.fields, AppState.planImportParameterOverrides[index] || {});
    item.suggestions = getExerciseMatchSuggestions(item.name).slice(0, 5);
    item.exercise = findExerciseInDatabase(item.name, AppState.planImportMappings[index] || '');
    if (!item.exercise) {
      item.issues.push(item.suggestions.length
        ? `Zkontroluj doporučený cvik „${item.suggestions[0].exercise.name}“ nebo vyber jiný.`
        : 'Vyber odpovídající cvik z databáze.');
      return;
    }

    if (usedExerciseIds.has(item.exercise.id)) item.issues.push('Tento cvik je v plánu uveden vícekrát.');
    usedExerciseIds.add(item.exercise.id);

    const sets = Number.parseInt(item.fields.sets, 10);
    if (!Number.isInteger(sets) || sets < 1 || sets > 20) item.issues.push('Doplň počet sérií (1 až 20).');
    item.sets = sets;

    const isTimed = item.exercise.tracking_type === 'time' || ['plank_isometric', 'side_plank'].includes(item.exercise.id);
    item.isTimed = isTimed;
    item.trackWeight = item.exercise.track_weight !== false && !isTimed;

    if (isTimed) {
      item.duration = parsePlanNumber(item.fields.duration);
      if (!Number.isFinite(item.duration) || item.duration < 1 || item.duration > 3600) item.issues.push('Doplň cílový čas v sekundách.');
    } else {
      item.reps = Number.parseInt(item.fields.reps, 10);
      if (!Number.isInteger(item.reps) || item.reps < 1 || item.reps > 100) item.issues.push('Doplň počet opakování (1 až 100).');
    }

    if (item.trackWeight) {
      item.weights = parsePlanNumberList(item.fields.weights);
      if (!item.weights.length || item.weights.some(weight => !Number.isFinite(weight) || weight < 0 || weight > 500)) {
        item.issues.push('Doplň plánovanou váhu pro série (0 až 500 kg).');
      } else if (Number.isInteger(sets) && item.weights.length !== 1 && item.weights.length !== sets) {
        item.issues.push('Uveď jednu váhu pro všechny série, nebo přesně jednu váhu pro každou sérii oddělenou středníkem.');
      }
    } else {
      item.weights = [];
    }

    item.increment = parsePlanNumber(item.fields.increment);
    const maxIncrement = item.isTimed ? 120 : (item.trackWeight ? 20 : 20);
    if (item.fields.increment && (!Number.isFinite(item.increment) || item.increment <= 0 || item.increment > maxIncrement)) {
      item.issues.push(`Přírůstek musí být kladný a nejvýše ${maxIncrement} ${item.isTimed ? 's' : (item.trackWeight ? 'kg' : 'opakování')}.`);
    }
  });

  return result;
}

function setPlanImportExerciseMapping(index, exerciseId) {
  if (exerciseId) AppState.planImportMappings[index] = exerciseId;
  else delete AppState.planImportMappings[index];
  previewImportedPlan();
}

function setPlanImportParameter(index, fieldName, value) {
  AppState.planImportParameterOverrides[index] ||= {};
  AppState.planImportParameterOverrides[index][fieldName] = value;
  previewImportedPlan();
}

function previewImportedPlan() {
  const markdown = document.getElementById('import-plan-markdown').value;
  const preview = document.getElementById('import-plan-preview');
  const confirmButton = document.getElementById('btn-confirm-import-plan');
  const parsed = parsePlanMarkdown(markdown);
  AppState.pendingPlanImport = parsed;

  if (!markdown.trim()) {
    preview.innerHTML = '<div class="import-preview-summary"><p>Vlož text Markdownu nebo vyber soubor .md.</p></div>';
    confirmButton.disabled = true;
    return;
  }

  const issueCount = parsed.errors.length + parsed.exercises.reduce((total, item) => total + item.issues.length, 0);
  const hasIssues = issueCount > 0;
  const dayDetails = [parsed.focus, parsed.schedule].filter(Boolean).join(' · ') || 'Zaměření a dny můžeš upravit po importu.';
  const checkSummary = !hasIssues
    ? 'Všechny cviky a parametry jsou připravené.'
    : issueCount === 1
      ? '1 položka vyžaduje kontrolu.'
      : issueCount < 5
        ? `${issueCount} položky vyžadují kontrolu.`
        : `${issueCount} položek vyžaduje kontrolu.`;
  const exerciseCount = parsed.exercises.length;
  const exerciseCountLabel = exerciseCount === 1 ? '1 cvik' : exerciseCount >= 2 && exerciseCount <= 4 ? `${exerciseCount} cviky` : `${exerciseCount} cviků`;
  let html = `<div class="import-preview-summary"><strong>${escapeHtml(parsed.title || 'Nový tréninkový den')}</strong><p>${escapeHtml(dayDetails)}</p><p>${exerciseCountLabel} · ${escapeHtml(checkSummary)}</p></div>`;

  parsed.exercises.forEach((item, index) => {
    const issueText = item.issues.length ? item.issues.join(' ') : '';
    const suggestedIds = new Set((item.suggestions || []).map(match => match.exercise.id));
    const orderedExercises = [
      ...(item.suggestions || []).map(match => match.exercise),
      ...AppState.databaseExercises.filter(exercise => !suggestedIds.has(exercise.id))
    ];
    const selectedExerciseId = AppState.planImportMappings[index] || item.exercise?.id || '';
    const exerciseOptions = [
      ...(!item.exercise ? ['<option value="">Vyber cvik — doporučení jsou nahoře</option>'] : []),
      ...orderedExercises.map((exercise, optionIndex) => {
        const isSuggested = suggestedIds.has(exercise.id) && !AppState.planImportMappings[index];
        const optionLabel = isSuggested && optionIndex === 0 && !item.exercise
          ? `Doporučeno: ${exercise.name}`
          : exercise.name;
        return `<option value="${escapeHtml(exercise.id)}" ${selectedExerciseId === exercise.id ? 'selected' : ''}>${escapeHtml(optionLabel)}</option>`;
      })
    ].join('');
    const exerciseMappingControl = `<select class="import-preview-select" onchange="setPlanImportExerciseMapping(${index}, this.value)" aria-label="${item.exercise ? 'Změnit cvik' : 'Vybrat cvik'}">
      ${exerciseOptions}
    </select>`;
    let details = 'Zkontroluj typ cviku a jeho parametry.';
    if (item.exercise && item.isTimed && Number.isFinite(item.duration)) {
      const increment = Number.isFinite(item.increment) ? item.increment : 5;
      details = `${item.sets || '?'} série · ${item.duration} s${item.exercise.duration_per_side ? ' na každou stranu' : ''} · příště +${increment} s${Number.isFinite(item.increment) ? '' : ' (výchozí)'}`;
    } else if (item.exercise && !item.isTimed && Number.isInteger(item.reps)) {
      const weightText = item.trackWeight && item.weights?.length ? ` · ${item.weights.join('; ')} kg` : '';
      const defaultIncrement = item.trackWeight ? 2.5 : 1;
      const increment = Number.isFinite(item.increment) ? item.increment : defaultIncrement;
      const incrementUnit = item.trackWeight ? 'kg' : ' op.';
      details = `${item.sets || '?'} série × ${item.reps} op.${weightText} · příště +${increment}${incrementUnit}${Number.isFinite(item.increment) ? '' : ' (výchozí)'}`;
    }

    const weightsEditor = item.exercise && item.trackWeight
      ? `<label class="import-preview-label">Plánované váhy (kg)
          <input class="import-preview-input" type="text" inputmode="decimal" value="${escapeHtml(item.fields.weights || '')}" placeholder="Např. 60 nebo 60; 65; 70" onchange="setPlanImportParameter(${index}, 'weights', this.value)" aria-label="Plánované váhy pro ${escapeHtml(item.exercise.name)}">
          <span class="import-preview-change-note">Zadej jednu váhu pro všechny série, nebo váhu každé série oddělenou středníkem.</span>
        </label>`
      : '';
    html += `<div class="import-preview-exercise">
      <strong>${escapeHtml(item.exercise?.name || item.name)}</strong>
      <p>${escapeHtml(details)}</p>
      ${weightsEditor}
      ${item.exercise
        ? `<details class="import-preview-change-exercise"><summary>Změnit cvik</summary>${exerciseMappingControl}<p class="import-preview-change-note">Při výběru jiného váhového cviku zůstanou zadané váhy zachované.</p></details>`
        : `<label class="import-preview-label">Vyber nebo potvrď cvik${exerciseMappingControl}</label>`}
      ${issueText ? `<p class="import-preview-issue">${escapeHtml(issueText)}</p>` : ''}
    </div>`;
  });

  if (parsed.errors.length) {
    html += `<div class="import-preview-summary import-preview-problem"><strong>Je potřeba doplnit údaje</strong>${parsed.errors.map(error => `<p class="import-preview-issue">${escapeHtml(error)}</p>`).join('')}</div>`;
  } else if (!hasIssues) {
    html += '<div class="import-preview-summary import-preview-success"><strong>Plán je připravený k uložení.</strong><p>Vytvoří se nový den; stávající tréninky zůstanou beze změny.</p></div>';
  }

  preview.innerHTML = html;
  confirmButton.disabled = hasIssues;
}

function buildImportedExercise(item, index) {
  const exercise = item.exercise;
  const sets = item.sets;
  const weights = item.trackWeight
    ? (item.weights.length === 1 ? Array(sets).fill(item.weights[0]) : item.weights)
    : [];
  const initialWeight = item.trackWeight ? weights[0] : 0;
  const defaultIncrement = item.isTimed ? 5 : (item.trackWeight ? 2.5 : 1);
  const progressionIncrement = Number.isFinite(item.increment) ? item.increment : defaultIncrement;
  const targetReps = item.isTimed ? (Number(exercise.default_reps) || 10) : item.reps;
  const targetDuration = item.isTimed ? item.duration : undefined;

  return {
    id: `ex_import_${Date.now()}_${index}`,
    exerciseId: exercise.id,
    name: exercise.name,
    category: exercise.category,
    weightKg: initialWeight,
    targetSets: sets,
    targetReps,
    trackingType: item.isTimed ? 'time' : 'reps',
    trackWeight: item.trackWeight,
    ...(item.isTimed ? { targetDurationSeconds: targetDuration, durationPerSide: Boolean(exercise.duration_per_side) } : {}),
    ...(item.isTimed ? { progressionIncrementSeconds: progressionIncrement } : item.trackWeight
      ? { progressionIncrementKg: progressionIncrement }
      : { progressionIncrementReps: progressionIncrement }),
    repTargetModeVersion: 1,
    durationTargetModeVersion: 1,
    setLoggingVersion: 2,
    setsData: Array.from({ length: sets }, (_, setIndex) => ({
      setNumber: setIndex + 1,
      weightKg: item.trackWeight ? weights[setIndex] : 0,
      completedWeightKg: item.trackWeight ? weights[setIndex] : 0,
      reps: targetReps,
      completedReps: targetReps,
      ...(item.isTimed ? { durationSeconds: targetDuration, completedDurationSeconds: targetDuration } : {}),
      completed: false
    })),
    notes: ''
  };
}

function confirmImportedPlan() {
  const plan = AppState.pendingPlanImport;
  if (!plan || plan.errors.length || plan.exercises.some(item => item.issues.length)) return;

  const newId = `day_${Date.now()}`;
  const newDay = {
    id: newId,
    title: plan.title,
    focus: plan.focus || 'Vlastní zaměření',
    scheduleDescription: plan.schedule || 'Dle potřeby',
    scheduledWeekdays: []
  };

  AppState.days.push(newDay);
  AppState.workouts[newId] = plan.exercises.map(buildImportedExercise);
  AppState.currentTab = newId;
  saveWorkoutsToStorage();
  clearPlanImportDraft();
  closeImportPlanModal();
  renderTabBar();
  renderExerciseList();
  updateScheduleBanner();
  showToast(`Plán „${newDay.title}“ byl vytvořen.`);
}

// ==========================================
// SPRÁVA TRÉNINKOVÝCH DNŮ (A, B, C, D...)
// ==========================================

function openAddDayModal() {
  const existingCount = AppState.days.length;
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const nextLetter = letters[existingCount] || `${existingCount + 1}`;
  
  const titleInput = document.getElementById('new-day-title');
  const focusInput = document.getElementById('new-day-focus');
  const scheduleInput = document.getElementById('new-day-schedule');

  if (titleInput) titleInput.value = `Trénink ${nextLetter}`;
  if (focusInput) focusInput.value = "";
  if (scheduleInput) scheduleInput.value = "";

  const modal = document.getElementById('modal-add-day');
  if (modal) modal.classList.add('open');
}

function closeAddDayModal() {
  const modal = document.getElementById('modal-add-day');
  if (modal) modal.classList.remove('open');
  AppState.manualPlanFlow = false;
}

function saveNewWorkoutDay() {
  const titleInput = document.getElementById('new-day-title');
  const focusInput = document.getElementById('new-day-focus');
  const scheduleInput = document.getElementById('new-day-schedule');

  const title = (titleInput?.value || "").trim();
  if (!title) {
    alert("Zadejte prosím název tréninkového dne.");
    return;
  }

  const focus = (focusInput?.value || "").trim();
  const schedule = (scheduleInput?.value || "").trim();
  const shouldStartAddingExercises = AppState.manualPlanFlow;
  const newId = 'day_' + Date.now();

  const newDay = {
    id: newId,
    title: title,
    focus: focus || "Vlastní zaměření",
    scheduleDescription: schedule || "Dle potřeby",
    scheduledWeekdays: []
  };

  AppState.days.push(newDay);
  AppState.workouts[newId] = [];
  AppState.currentTab = newId;

  saveWorkoutsToStorage();
  closeAddDayModal();
  renderTabBar();
  renderExerciseList();
  updateScheduleBanner();

  showToast(`Tréninkový den "${title}" byl vytvořen!`);
  if (shouldStartAddingExercises) {
    setTimeout(openAddExerciseModal, 120);
  }
}

function openEditDayModal() {
  const currentDay = AppState.days.find(d => d.id === AppState.currentTab);
  if (!currentDay) return;

  const titleInput = document.getElementById('edit-day-title');
  const focusInput = document.getElementById('edit-day-focus');
  const scheduleInput = document.getElementById('edit-day-schedule');

  if (titleInput) titleInput.value = currentDay.title || "";
  if (focusInput) focusInput.value = currentDay.focus || "";
  if (scheduleInput) scheduleInput.value = currentDay.scheduleDescription || "";

  const modal = document.getElementById('modal-edit-day');
  if (modal) modal.classList.add('open');
}

function closeEditDayModal() {
  const modal = document.getElementById('modal-edit-day');
  if (modal) modal.classList.remove('open');
}

function saveEditedWorkoutDay() {
  const currentDay = AppState.days.find(d => d.id === AppState.currentTab);
  if (!currentDay) return;

  const titleInput = document.getElementById('edit-day-title');
  const focusInput = document.getElementById('edit-day-focus');
  const scheduleInput = document.getElementById('edit-day-schedule');

  const title = (titleInput?.value || "").trim();
  if (!title) {
    alert("Zadejte prosím název tréninkového dne.");
    return;
  }

  currentDay.title = title;
  currentDay.focus = (focusInput?.value || "").trim() || "Vlastní zaměření";
  currentDay.scheduleDescription = (scheduleInput?.value || "").trim() || "Dle potřeby";

  saveWorkoutsToStorage();
  closeEditDayModal();
  renderTabBar();
  renderExerciseList();
  updateScheduleBanner();

  showToast(`Tréninkový den "${title}" byl upraven!`);
}

function deleteCurrentWorkoutDay() {
  if (AppState.days.length <= 1) {
    alert("Nelze smazat jediný zbývající tréninkový den. Aplikace potřebuje alespoň jeden trénink.");
    return;
  }

  const currentDay = AppState.days.find(d => d.id === AppState.currentTab);
  const title = currentDay ? currentDay.title : 'tento trénink';

  if (!confirm(`Opravdu chcete smazat celý "${title}" včetně všech cviků? Tato akce je nevratná.`)) {
    return;
  }

  const dayIdToDelete = AppState.currentTab;
  AppState.days = AppState.days.filter(d => d.id !== dayIdToDelete);
  delete AppState.workouts[dayIdToDelete];

  // Přepneme na první dostupný den
  AppState.currentTab = AppState.days[0].id;

  saveWorkoutsToStorage();
  closeEditDayModal();
  renderTabBar();
  renderExerciseList();
  updateScheduleBanner();

  showToast(`Trénink "${title}" byl smazán.`);
}

// ==========================================
// PŘIDÁVÁNÍ CVIKŮ DO VYBRANÉHO DNE
// ==========================================

function openAddExerciseModal() {
  const currentDay = AppState.days.find(d => d.id === AppState.currentTab);
  const dayTitle = currentDay ? currentDay.title : 'Tréninku';
  document.getElementById('modal-title-text').textContent = `Přidat cvik do ${dayTitle}`;
  document.getElementById('modal-add-exercise').classList.add('open');
  renderDatabaseList();
}

function closeAddExerciseModal() {
  document.getElementById('modal-add-exercise').classList.remove('open');
}

// Vykreslení kategorií
function renderCategoriesBar() {
  const container = document.getElementById('db-categories-bar');
  if (!container) return;
  const cats = ['Všechny', ...new Set(AppState.databaseExercises.map(e => e.category))];
  
  container.innerHTML = cats.map(cat => `
    <button class="cat-pill ${AppState.selectedCategory === cat ? 'active' : ''}" onclick="selectCategory('${cat}')">
      ${cat}
    </button>
  `).join('');
}

function selectCategory(cat) {
  AppState.selectedCategory = cat;
  renderCategoriesBar();
  renderDatabaseList();
}

// Vykreslení cviků z databáze v modálu
function renderDatabaseList() {
  const container = document.getElementById('db-exercises-list');
  const search = (document.getElementById('db-search-input')?.value || '').toLowerCase().trim();
  
  const filtered = AppState.databaseExercises.filter(ex => {
    const matchesCat = AppState.selectedCategory === 'Všechny' || ex.category === AppState.selectedCategory;
    if (!matchesCat) return false;
    if (!search) return true;
    return ex.name.toLowerCase().includes(search) || 
           ex.category.toLowerCase().includes(search) ||
           (ex.primary_muscles && ex.primary_muscles.some(m => m.toLowerCase().includes(search)));
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--text-secondary); font-size: 13px;">
        Nenalezen žádný cvik. Můžete vytvořit vlastní v záložce "Vlastní cvik".
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(ex => {
    const muscles = (ex.primary_muscles || []).join(', ') || ex.category;
    return `
      <button class="db-item-btn" onclick="addExerciseFromDatabase('${ex.id}')">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <strong style="font-size: 15px; color: var(--text-primary);">${escapeHtml(ex.name)}</strong>
          <span class="category-tag">${escapeHtml(ex.category)}</span>
        </div>
        <div style="font-size: 12px; color: var(--text-secondary);">Svaly: ${escapeHtml(muscles)}</div>
      </button>
    `;
  }).join('');
}

// Přidání cviku z databáze
function addExerciseFromDatabase(exerciseId) {
  const dbEx = AppState.databaseExercises.find(e => e.id === exerciseId);
  if (!dbEx) return;

  const isTimed = dbEx.tracking_type === 'time';
  const setsCount = Number(dbEx.default_sets) || 3;
  const initialWeight = Number.isFinite(Number(dbEx.default_weight_kg)) ? Number(dbEx.default_weight_kg) : 60.0;
  const initialReps = Number(dbEx.default_reps) || 10;
  const initialDuration = Number(dbEx.default_duration_seconds) || 30;

  const newItem = {
    id: 'ex_' + Date.now(),
    exerciseId: dbEx.id,
    name: dbEx.name,
    category: dbEx.category,
    weightKg: initialWeight,
    targetSets: setsCount,
    targetReps: initialReps,
    trackingType: isTimed ? 'time' : 'reps',
    trackWeight: dbEx.track_weight !== false,
    targetDurationSeconds: isTimed ? initialDuration : undefined,
    durationPerSide: Boolean(dbEx.duration_per_side),
    progressionIncrementKg: 2.5,
    setsData: Array.from({ length: setsCount }, (_, index) => ({
      setNumber: index + 1,
      weightKg: initialWeight,
      reps: initialReps,
      ...(isTimed ? { durationSeconds: initialDuration } : {}),
      completed: false
    })),
    notes: ""
  };

  AppState.workouts[AppState.currentTab].push(newItem);
  AppState.expandedItemIds.add(newItem.id);
  AppState.expandedSettingsItemIds.add(newItem.id);
  AppState.settingsFirstItemIds.add(newItem.id);
  saveWorkoutsToStorage();
  closeAddExerciseModal();
  renderExerciseList();
  showToast(`Cvik "${dbEx.name}" byl přidán`);

  setTimeout(() => {
    const el = document.getElementById(`card-${newItem.id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, 100);
}

// Vlastní cvik formulář logika
function adjustCustomWeight(delta) {
  const el = document.getElementById('custom-weight-input');
  const val = parseFloat(el.value) || 0;
  el.value = (Math.max(0, val + delta)).toFixed(1);
}

function adjustCustomSets(delta) {
  const el = document.getElementById('custom-sets-input');
  const val = parseInt(el.value, 10) || 1;
  el.value = Math.max(1, Math.min(20, val + delta));
}

function adjustCustomReps(delta) {
  const el = document.getElementById('custom-reps-input');
  const val = parseInt(el.value, 10) || 1;
  el.value = Math.max(1, Math.min(100, val + delta));
}

function saveCustomExercise() {
  const nameInput = document.getElementById('custom-name-input');
  const catInput = document.getElementById('custom-cat-select');
  const weightInput = document.getElementById('custom-weight-input');
  const setsInput = document.getElementById('custom-sets-input');
  const repsInput = document.getElementById('custom-reps-input');

  const name = nameInput.value.trim();
  if (!name) {
    alert("Zadejte prosím název cviku.");
    return;
  }

  const sCount = parseInt(setsInput.value, 10) || 3;
  const wKg = parseFloat(weightInput.value) || 0;
  const rCount = parseInt(repsInput.value, 10) || 10;

  const setsArray = [];
  for (let s = 1; s <= sCount; s++) {
    setsArray.push({
      setNumber: s,
      weightKg: wKg,
      reps: rCount,
      completed: false
    });
  }

  const newItem = {
    id: 'cust_' + Date.now(),
    exerciseId: 'custom_' + Date.now(),
    name: name,
    category: catInput.value,
    weightKg: wKg,
    targetSets: sCount,
    targetReps: rCount,
    progressionIncrementKg: 2.5,
    setsData: setsArray,
    notes: ""
  };

  AppState.workouts[AppState.currentTab].push(newItem);
  AppState.expandedItemIds.add(newItem.id);
  AppState.expandedSettingsItemIds.add(newItem.id);
  AppState.settingsFirstItemIds.add(newItem.id);
  saveWorkoutsToStorage();

  // Reset
  nameInput.value = "";
  closeAddExerciseModal();
  renderExerciseList();
  showToast(`Vlastní cvik "${name}" byl přidán`);

  setTimeout(() => {
    const el = document.getElementById(`card-${newItem.id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, 100);
}

// Sdílení aplikace a tréninku
async function shareWorkout() {
  const activeDay = AppState.days.find(d => d.id === AppState.currentTab);
  const dayTitle = activeDay ? activeDay.title : 'Trénink';
  const plan = AppState.workouts[AppState.currentTab] || [];
  
  let text = `💪 Cvičím podle aplikace Silový Trénink!\n\n`;
  text += `Můj aktuální ${dayTitle}:\n`;
  
  plan.forEach((item, index) => {
    ensureSetsData(item);
    const sets = item.setsData;
    const weights = sets.map(s => `${Number(s.weightKg).toFixed(1).replace('.0', '')} kg`);
    text += `${index + 1}. ${item.name} – ${sets.length} série: ${weights.join(', ')} (po ${sets[0].reps} reps)\n`;
  });
  
  text += `\nZkus tuto aplikaci pro přehledné plánování sérií a vah bez zbytečných obrázků!`;

  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Silový Trénink',
        text: text,
        url: window.location.href
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        copyToClipboard(text);
      }
    }
  } else {
    copyToClipboard(text);
  }
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast("Trénink zkopírován do schránky pro sdílení!");
  }).catch(() => {
    showToast("Trénink byl připraven ke sdílení.");
  });
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Inicializace event listenerů
document.addEventListener('DOMContentLoaded', () => {
  const versionLabel = document.getElementById('app-version');
  if (versionLabel) versionLabel.textContent = `Verze ${APP_VERSION}`;

  loadWorkoutsFromStorage();
  loadExerciseDatabase();
  renderTabBar();
  renderExerciseList();
  updateScheduleBanner();

  // Tlačítko Sdílet v horní liště
  document.getElementById('btn-share').addEventListener('click', shareWorkout);
  document.getElementById('btn-export-data').addEventListener('click', exportWorkoutData);
  document.getElementById('btn-show-workout-history').addEventListener('click', openWorkoutHistory);
  document.getElementById('btn-close-workout-history').addEventListener('click', closeWorkoutHistory);
  document.getElementById('btn-show-changelog').addEventListener('click', openAppChangelog);
  document.getElementById('btn-close-changelog').addEventListener('click', closeAppChangelog);

  // Vytvoření plánu ručně nebo importem Markdownu
  document.getElementById('btn-open-add-day').addEventListener('click', openCreatePlanModal);
  document.getElementById('btn-close-create-plan').addEventListener('click', closeCreatePlanModal);
  document.getElementById('btn-create-plan-manual').addEventListener('click', startManualPlanCreation);
  document.getElementById('btn-create-plan-import').addEventListener('click', openImportPlanModal);
  document.getElementById('btn-create-plan-ai').addEventListener('click', openAIPlanPromptModal);
  document.getElementById('btn-close-ai-plan-prompt').addEventListener('click', closeAIPlanPromptModal);
  document.getElementById('btn-copy-ai-plan-prompt').addEventListener('click', copyAIPlanPrompt);
  document.getElementById('btn-ai-plan-use-example').addEventListener('click', useAIPlanExample);
  document.getElementById('btn-ai-plan-open-import').addEventListener('click', continueToAIPlanImport);
  document.getElementById('btn-close-import-plan').addEventListener('click', closeImportPlanModal);
  document.getElementById('import-plan-file').addEventListener('change', loadPlanMarkdownFile);
  document.getElementById('btn-fill-plan-template').addEventListener('click', fillPlanMarkdownTemplate);
  document.getElementById('btn-copy-plan-markdown').addEventListener('click', copyPlanMarkdown);
  document.getElementById('import-plan-markdown').addEventListener('input', handlePlanMarkdownInput);
  document.getElementById('btn-preview-import-plan').addEventListener('click', previewImportedPlan);
  document.getElementById('btn-confirm-import-plan').addEventListener('click', confirmImportedPlan);

  // Modál pro přidání dne
  document.getElementById('btn-modal-day-close').addEventListener('click', closeAddDayModal);
  document.getElementById('btn-save-new-day').addEventListener('click', saveNewWorkoutDay);

  // Modál pro přidání cviku do aktuálního dne
  document.getElementById('btn-modal-close').addEventListener('click', closeAddExerciseModal);

  // Segmented přepínač v modálu cviků
  const segDb = document.getElementById('seg-db');
  const segCustom = document.getElementById('seg-custom');
  const secDb = document.getElementById('section-db-picker');
  const secCustom = document.getElementById('section-custom-exercise');

  segDb.addEventListener('click', () => {
    segDb.classList.add('active');
    segCustom.classList.remove('active');
    secDb.style.display = 'flex';
    secCustom.style.display = 'none';
  });

  segCustom.addEventListener('click', () => {
    segCustom.classList.add('active');
    segDb.classList.remove('active');
    secDb.style.display = 'none';
    secCustom.style.display = 'flex';
  });

  // Hledání v databázi cviků
  document.getElementById('db-search-input').addEventListener('input', renderDatabaseList);

  // Tlačítko "Upravit" v banneru vybraného dne
  document.getElementById('btn-edit-current-day')?.addEventListener('click', openEditDayModal);

  // Modál pro úpravu a smazání dne
  document.getElementById('btn-modal-edit-day-close')?.addEventListener('click', closeEditDayModal);
  document.getElementById('btn-save-edit-day')?.addEventListener('click', saveEditedWorkoutDay);
  document.getElementById('btn-delete-current-day')?.addEventListener('click', deleteCurrentWorkoutDay);

  // Uložení vlastního cviku
  document.getElementById('btn-save-custom').addEventListener('click', saveCustomExercise);
});
