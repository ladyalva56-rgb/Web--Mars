document.addEventListener('DOMContentLoaded', () => {
  /* --- MENÚ MÓVIL --- */
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => navLinks.classList.toggle('active'));
  }

  /* --- SELECTOR ENTRE ASESOR (0-20) Y STREAMLIT --- */
  const predTabs = document.querySelectorAll('.pred-tab');
  const panelLocal = document.getElementById('panel-local');
  const panelStreamlit = document.getElementById('panel-streamlit');

  predTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      predTabs.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (btn.dataset.pred === 'local') {
        panelLocal.classList.remove('hidden');
        panelStreamlit.classList.add('hidden');
      } else {
        panelLocal.classList.add('hidden');
        panelStreamlit.classList.remove('hidden');
      }
    });
  });

  /* --- ASESOR ACADÉMICO IA POR CURSO (ESCALA 0 - 20) --- */
  const advisorForm = document.getElementById('course-advisor-form');
  const evaluatedList = document.getElementById('evaluated-list');
  const resultPlaceholder = document.getElementById('result-placeholder');
  const resultContent = document.getElementById('result-content');
  let evaluatedCourses = JSON.parse(localStorage.getItem('mars_courses')) || [];
  let lastAnalyzedCourse = null;

  function analyzeCourse(course, current, target, stage) {
    const gap = +(target - current).toFixed(1);
    let riskLevel = 'low';
    let riskLabel = 'Riesgo Bajo';
    let adviceText = '';
    let steps = [];

    if (current < 11) {
      riskLevel = 'high';
      riskLabel = 'Riesgo Crítico (Desaprobado)';
      adviceText = `En ${course} tienes ${current}/20, por debajo de la nota mínima aprobatoria (11). Alcanzar tu meta de ${target}/20 requiere recuperar ${gap} puntos con prioridad inmediata.`;
      steps = [
        `Solicita una tutoría preventiva en ${course} esta misma semana.`,
        `Dedica al menos 3 bloques Pomodoro (75 min) diarios a resolver ejercicios tipo examen.`,
        `Refuerza los temas base anteriores antes de avanzar con los nuevos.`
      ];
    } else if (gap >= 5 || (gap >= 3.5 && stage === 'final')) {
      riskLevel = 'high';
      riskLabel = 'Riesgo Alto de Meta';
      adviceText = `Aunque estás aprobado con ${current}/20 en ${course}, subir ${gap} puntos para llegar a ${target}/20 exige un rendimiento casi perfecto en las evaluaciones restantes.`;
      steps = [
        `Apunta a obtener entre ${(Math.min(20, target + 0.5)).toFixed(1)} y 20 en tus próximas prácticas o examen final.`,
        `Usa la Pizarra Creativa para esquematizar fórmulas o conceptos clave de ${course}.`,
        `Programa 4 sesiones de repaso activo en el calendario antes de tu próxima evaluación.`
      ];
    } else if (gap >= 2) {
      riskLevel = 'medium';
      riskLabel = 'Riesgo Moderado';
      adviceText = `Vas por buen camino en ${course} (${current}/20), pero necesitas elevar tu promedio en ${gap} puntos para asegurar tu meta de ${target}/20.`;
      steps = [
        `Identifica en qué temas perdiste puntos en tu última evaluación de ${course}.`,
        `Realiza 2 bloques Pomodoro de práctica enfocada cada dos días.`,
        `Consulta tus dudas puntuales con el docente o monitor del curso.`
      ];
    } else {
      riskLevel = 'low';
      riskLabel = 'Riesgo Bajo · En Meta';
      adviceText = gap <= 0
        ? `¡Excelente desempeño en ${course}! Tu nota actual (${current}/20) ya cumple o supera tu objetivo de ${target}/20.`
        : `Estás muy cerca de tu objetivo en ${course}: solo te faltan ${gap} puntos para alcanzar ${target}/20.`;
      steps = [
        `Mantén tu ritmo actual de estudio con sesiones cortas de repaso semanal.`,
        `Explicar temas de ${course} a compañeros consolidará tu nota sobre ${target}.`
      ];
    }

    return { course, current, target, gap, riskLevel, riskLabel, adviceText, steps };
  }

  function displayAnalysis(data) {
    lastAnalyzedCourse = data;
    resultPlaceholder.classList.add('hidden');
    resultContent.classList.remove('hidden');

    document.getElementById('res-course-title').textContent = data.course;
    document.getElementById('res-current').textContent = data.current;
    document.getElementById('res-target').textContent = data.target;
    document.getElementById('res-gap').textContent = data.gap > 0 ? `+${data.gap} pts` : 'Meta lograda';

    const badge = document.getElementById('res-risk-badge');
    badge.textContent = data.riskLabel;
    badge.className = `risk-badge risk-${data.riskLevel}`;

    const currentPct = Math.min(100, Math.max(0, (data.current / 20) * 100));
    const targetPct = Math.min(100, Math.max(0, (data.target / 20) * 100));
    document.getElementById('bar-current').style.width = `${currentPct}%`;
    document.getElementById('marker-target').style.left = `${targetPct}%`;

    document.getElementById('res-advice-text').textContent = data.adviceText;
    const stepsUl = document.getElementById('res-action-steps');
    stepsUl.innerHTML = '';
    data.steps.forEach(step => {
      const li = document.createElement('li');
      li.textContent = step;
      stepsUl.appendChild(li);
    });
  }

  function renderEvaluatedList() {
    if (!evaluatedList) return;
    evaluatedList.innerHTML = '';
    if (evaluatedCourses.length === 0) {
      evaluatedList.innerHTML = '<li class="empty-msg">Aún no has evaluado ningún curso.</li>';
      return;
    }
    evaluatedCourses.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'course-chip';
      const shortLabel = item.riskLabel.split(' · ')[0];
      li.innerHTML = `
        <span><strong>${item.course}</strong> (${item.current} → ${item.target})</span>
        <span class="risk-badge risk-${item.riskLevel}" style="padding:2px 8px; font-size:0.75rem;">${shortLabel}</span>
      `;
      li.addEventListener('click', () => displayAnalysis(item));
      evaluatedList.appendChild(li);
    });
  }

  if (advisorForm) {
    advisorForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const course = document.getElementById('course-name').value.trim();
      const current = parseFloat(document.getElementById('current-grade').value);
      const target = parseFloat(document.getElementById('target-grade').value);
      const stage = document.getElementById('course-stage').value;

      if (!course || isNaN(current) || isNaN(target)) return;

      const analysis = analyzeCourse(course, current, target, stage);
      displayAnalysis(analysis);

      const existingIdx = evaluatedCourses.findIndex(c => c.course.toLowerCase() === course.toLowerCase());
      if (existingIdx >= 0) {
        evaluatedCourses[existingIdx] = analysis;
      } else {
        evaluatedCourses.unshift(analysis);
      }
      localStorage.setItem('mars_courses', JSON.stringify(evaluatedCourses));
      renderEvaluatedList();
    });
  }

  const scheduleCourseBtn = document.getElementById('btn-schedule-course');
  if (scheduleCourseBtn) {
    scheduleCourseBtn.addEventListener('click', () => {
      if (!lastAnalyzedCourse) return;
      document.querySelectorAll('.tool-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.querySelector('[data-tab="calendario"]').classList.add('active');
      document.getElementById('calendario').classList.add('active');

      const topicInput = document.getElementById('session-topic');
      if (topicInput) {
        topicInput.value = `Refuerzo ${lastAnalyzedCourse.course} (Meta: ${lastAnalyzedCourse.target}/20)`;
      }
      document.getElementById('herramientas').scrollIntoView({ behavior: 'smooth' });
    });
  }

  renderEvaluatedList();

  /* --- PESTAÑAS DE HERRAMIENTAS DE ESTUDIO --- */
  const toolTabs = document.querySelectorAll('.tool-tab');
  const tabContents = document.querySelectorAll('.tab-content');

  toolTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      toolTabs.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add('active');

      if (btn.dataset.tab === 'pizarra') resizeCanvas();
    });
  });

  /* --- 1. MÉTODO POMODORO --- */
  let timerInterval = null;
  let timeLeft = 25 * 60;
  let currentModeMinutes = 25;

  const timerDisplay = document.getElementById('timer-display');
  const statusText = document.getElementById('pomo-status');
  const modeBtns = document.querySelectorAll('.mode-btn');

  function updateDisplay() {
    const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const secs = (timeLeft % 60).toString().padStart(2, '0');
    if (timerDisplay) timerDisplay.textContent = `${mins}:${secs}`;
  }

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      clearInterval(timerInterval);
      timerInterval = null;
      modeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentModeMinutes = parseInt(btn.dataset.time, 10);
      timeLeft = currentModeMinutes * 60;
      updateDisplay();
      if (statusText) statusText.textContent = `Modo configurado: ${currentModeMinutes} minutos.`;
    });
  });

  document.getElementById('start-btn')?.addEventListener('click', () => {
    if (timerInterval) return;
    if (statusText) statusText.textContent = '¡Sesión en curso! Mantén el enfoque.';
    timerInterval = setInterval(() => {
      if (timeLeft > 0) {
        timeLeft--;
        updateDisplay();
      } else {
        clearInterval(timerInterval);
        timerInterval = null;
        if (statusText) statusText.textContent = '🎉 ¡Tiempo terminado! Tómate un respiro.';
        alert('¡Tiempo de Pomodoro completado!');
      }
    }, 1000);
  });

  document.getElementById('pause-btn')?.addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = null;
    if (statusText) statusText.textContent = 'Temporizador en pausa.';
  });

  document.getElementById('reset-btn')?.addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timeLeft = currentModeMinutes * 60;
    updateDisplay();
    if (statusText) statusText.textContent = 'Temporizador reiniciado.';
  });

  /* --- 2. PIZARRA CREATIVA --- */
  const canvas = document.getElementById('drawing-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let painting = false;
  let currentColor = '#1E293B';
  let currentSize = 3;
  let isEraser = false;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width > 0 ? rect.width : 800;
    canvas.height = 450;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches && e.touches.length > 0 ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches && e.touches.length > 0 ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function startDraw(e) {
    if (!ctx) return;
    painting = true;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  }

  function draw(e) {
    if (!painting || !ctx) return;
    e.preventDefault();
    const pos = getPos(e);
    ctx.lineWidth = currentSize;
    ctx.strokeStyle = isEraser ? '#FFFFFF' : currentColor;
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  }

  function endDraw() { painting = false; }

  if (canvas) {
    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', endDraw);
    canvas.addEventListener('mouseleave', endDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', endDraw);
  }

  document.querySelectorAll('.color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
      swatch.classList.add('active');
      currentColor = swatch.dataset.color;
      isEraser = false;
    });
  });

  const toolBtns = document.querySelectorAll('.tool-btn');
  function setActiveTool(btn) {
    toolBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  }

  document.getElementById('tool-pencil')?.addEventListener('click', (e) => {
    setActiveTool(e.currentTarget);
    currentSize = 3;
    isEraser = false;
  });

  document.getElementById('tool-brush')?.addEventListener('click', (e) => {
    setActiveTool(e.currentTarget);
    currentSize = 12;
    isEraser = false;
  });

  document.getElementById('tool-eraser')?.addEventListener('click', (e) => {
    setActiveTool(e.currentTarget);
    currentSize = 24;
    isEraser = true;
  });

  document.getElementById('clear-board')?.addEventListener('click', () => {
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  });

  /* --- 3. CALENDARIO DE SESIONES DE ESTUDIO --- */
  let currentDate = new Date();
  let selectedDateKey = formatDateKey(currentDate);
  let studySessions = JSON.parse(localStorage.getItem('mars_sessions')) || {
    [selectedDateKey]: [{ topic: 'Repaso Estadística · Plan MARS', time: '16:00' }]
  };

  function formatDateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const monthYearEl = document.getElementById('month-year');
    if (monthYearEl) monthYearEl.textContent = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const calDays = document.getElementById('cal-days');
    if (!calDays) return;
    calDays.innerHTML = '';

    for (let i = 0; i < firstDay; i++) {
      calDays.appendChild(document.createElement('div'));
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dayEl = document.createElement('div');
      dayEl.className = 'cal-day';
      dayEl.textContent = day;

      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      if (dateKey === selectedDateKey) dayEl.classList.add('selected');
      if (studySessions[dateKey] && studySessions[dateKey].length > 0) dayEl.classList.add('has-event');

      dayEl.addEventListener('click', () => {
        selectedDateKey = dateKey;
        renderCalendar();
        renderSessions();
      });

      calDays.appendChild(dayEl);
    }
  }

  function renderSessions() {
    const titleEl = document.getElementById('selected-date-title');
    if (titleEl) titleEl.textContent = `Sesiones del ${selectedDateKey}`;
    const list = document.getElementById('session-list');
    if (!list) return;
    list.innerHTML = '';

    const items = studySessions[selectedDateKey] || [];
    if (items.length === 0) {
      list.innerHTML = '<li style="color:#64748B; font-size:0.9rem;">No hay sesiones programadas para este día.</li>';
      return;
    }

    items.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'session-item';
      li.innerHTML = `
        <div><strong>${item.time}</strong> · ${item.topic}</div>
        <button type="button" title="Eliminar" onclick="deleteSession(${index})">×</button>
      `;
      list.appendChild(li);
    });
  }

  window.deleteSession = function(index) {
    studySessions[selectedDateKey].splice(index, 1);
    localStorage.setItem('mars_sessions', JSON.stringify(studySessions));
    renderCalendar();
    renderSessions();
  };

  document.getElementById('session-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const topicInput = document.getElementById('session-topic');
    const timeInput = document.getElementById('session-time');
    const topic = topicInput.value.trim();
    const time = timeInput.value;
    if (!topic || !time) return;

    if (!studySessions[selectedDateKey]) studySessions[selectedDateKey] = [];
    studySessions[selectedDateKey].push({ topic, time });
    localStorage.setItem('mars_sessions', JSON.stringify(studySessions));

    topicInput.value = '';
    renderCalendar();
    renderSessions();
  });

  document.getElementById('prev-month')?.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
  });

  document.getElementById('next-month')?.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
  });

  renderCalendar();
  renderSessions();
});
