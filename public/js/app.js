import { MissionScene } from './scene.js';
import { TelemetryChart } from './telemetry-chart.js';

const TIMELINE_MAX_SECONDS = 10 * 86400;
const CLOSEST_APPROACH_SECONDS = 5 * 86400 + 19 * 3600 + 2 * 60;

const state = {
  trajectory: [],
  events: [],
  crew: [],
  metSeconds: 0,
  isPlaying: true,
  speedMultiplier: 100,
  activeEventIndex: 0,
  crewPinned: false,
  lastFrameTime: performance.now(),
};

const dom = {
  sceneContainer: document.getElementById('scene-container'),
  hudMet: document.getElementById('hud-met'),
  hudDistEarth: document.getElementById('hud-dist-earth'),
  hudDistMoon: document.getElementById('hud-dist-moon'),
  hudVelocity: document.getElementById('hud-velocity'),
  hudPhase: document.getElementById('hud-phase'),
  timelineSlider: document.getElementById('timeline-slider'),
  timelineMarkers: document.getElementById('timeline-markers'),
  timelineEventLabel: document.getElementById('timeline-event-label'),
  btnPlayPause: document.getElementById('btn-play-pause'),
  btnPrevEvent: document.getElementById('btn-prev-event'),
  btnNextEvent: document.getElementById('btn-next-event'),
  speedButtons: Array.from(document.querySelectorAll('.speed-btn')),
  cameraButtons: Array.from(document.querySelectorAll('.cam-btn')),
  eventsSidebar: document.getElementById('events-sidebar'),
  btnToggleSidebar: document.getElementById('btn-toggle-sidebar'),
  sidebarToggleIcon: document.getElementById('sidebar-toggle-icon'),
  eventsList: document.getElementById('events-list'),
  eventsCount: document.getElementById('events-count'),
  crewTooltip: document.getElementById('crew-tooltip'),
  crewList: document.getElementById('crew-list'),
  btnCloseCrew: document.getElementById('btn-close-crew'),
  btnToggleCrew: document.getElementById('btn-toggle-crew'),
  chartPanel: document.getElementById('chart-panel'),
  btnToggleChart: document.getElementById('btn-toggle-chart'),
  btnCloseChart: document.getElementById('btn-close-chart'),
  telemetryCanvas: document.getElementById('telemetry-chart'),
};

function formatMet(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(safe / 86400);
  const h = Math.floor((safe % 86400) / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `T+ ${String(d).padStart(3, '0')}:${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatNumber(n) {
  return Math.round(n).toLocaleString('es-MX');
}

function interpolateTrajectoryPoint(metSeconds) {
  const pts = state.trajectory;
  if (pts.length === 0) {
    return {
      point: { met: 0, x: 6.371, y: 0, z: 0, dist_earth: 6371, dist_moon: 384400, velocity: 0, phase: 'LANZAMIENTO Y ASCENSO' },
      index: 0,
    };
  }
  if (metSeconds <= pts[0].met) return { point: pts[0], index: 0 };
  const lastIdx = pts.length - 1;
  if (metSeconds >= pts[lastIdx].met) {
    return {
      point: { ...pts[lastIdx], met: metSeconds, velocity: 0, phase: 'MISIÓN COMPLETADA' },
      index: lastIdx,
    };
  }

  let low = 0;
  let high = lastIdx - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (metSeconds < pts[mid].met) {
      high = mid - 1;
    } else if (metSeconds > pts[mid + 1].met) {
      low = mid + 1;
    } else {
      low = mid;
      break;
    }
  }

  const a = pts[low];
  const b = pts[low + 1];
  const t = b.met > a.met ? (metSeconds - a.met) / (b.met - a.met) : 0;

  return {
    index: low,
    point: {
      met: metSeconds,
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
      dist_earth: a.dist_earth + (b.dist_earth - a.dist_earth) * t,
      dist_moon: a.dist_moon + (b.dist_moon - a.dist_moon) * t,
      velocity: a.velocity + (b.velocity - a.velocity) * t,
      phase: a.phase,
    },
  };
}

function findActiveEventIndex(metSeconds) {
  let idx = 0;
  for (let i = 0; i < state.events.length; i++) {
    if (metSeconds >= state.events[i].met_seconds) {
      idx = i;
    } else {
      break;
    }
  }
  return idx;
}

function positionCrewTooltip(x, y) {
  const pad = 16;
  const maxLeft = window.innerWidth - 315;
  const maxTop = window.innerHeight - 280;
  dom.crewTooltip.style.left = `${Math.max(pad, Math.min(maxLeft, x + 16))}px`;
  dom.crewTooltip.style.top = `${Math.max(pad, Math.min(maxTop, y - 20))}px`;
}

function renderCrew() {
  dom.crewList.innerHTML = '';
  for (const member of state.crew) {
    const li = document.createElement('li');
    li.className = 'crew-member';
    li.innerHTML = `
      <div class="crew-member-top">
        <span class="crew-name">${member.name}</span>
        <span class="crew-agency">${member.agency}</span>
      </div>
      <span class="crew-role">${member.role}</span>
    `;
    dom.crewList.appendChild(li);
  }
}

function renderEventsAndMarkers(onJumpToMet) {
  dom.eventsList.innerHTML = '';
  dom.timelineMarkers.innerHTML = '';
  dom.eventsCount.textContent = String(state.events.length);

  state.events.forEach((ev, index) => {
    const li = document.createElement('li');
    li.className = 'event-item';
    li.dataset.index = String(index);
    li.innerHTML = `
      <div class="event-top">
        <span class="event-icon">${ev.icon}</span>
        <span class="event-title">${ev.title}</span>
      </div>
      <div class="event-met">MET ${ev.met}</div>
      <p class="event-desc">${ev.description}</p>
    `;
    li.addEventListener('click', () => onJumpToMet(ev.met_seconds));
    dom.eventsList.appendChild(li);

    const pct = (ev.met_seconds / TIMELINE_MAX_SECONDS) * 100;
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'timeline-marker';
    marker.style.left = `${pct.toFixed(3)}%`;
    marker.title = `${ev.icon} ${ev.title} (MET ${ev.met})`;
    marker.dataset.index = String(index);
    marker.addEventListener('click', (e) => {
      e.stopPropagation();
      onJumpToMet(ev.met_seconds);
    });
    dom.timelineMarkers.appendChild(marker);
  });
}

function updateActiveEventUI(newIndex) {
  if (newIndex === state.activeEventIndex && dom.eventsList.querySelector('.event-item.active')) {
    return;
  }
  state.activeEventIndex = newIndex;

  const items = dom.eventsList.querySelectorAll('.event-item');
  items.forEach((el, idx) => el.classList.toggle('active', idx === newIndex));

  const markers = dom.timelineMarkers.querySelectorAll('.timeline-marker');
  markers.forEach((el, idx) => el.classList.toggle('active', idx === newIndex));

  const activeItem = items[newIndex];
  if (activeItem) {
    activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  const activeEvent = state.events[newIndex];
  if (activeEvent) {
    dom.timelineEventLabel.textContent = `${activeEvent.icon} ${activeEvent.title}`;
  }
}

async function bootstrap() {
  if (window.innerWidth <= 768) {
    dom.eventsSidebar.classList.add('collapsed');
    dom.sidebarToggleIcon.textContent = '❮';
  }

  const scene = new MissionScene(dom.sceneContainer, {
    onOrionHover: (hovering, x, y) => {
      if (state.crewPinned) return;
      if (hovering) {
        positionCrewTooltip(x, y);
        dom.crewTooltip.classList.remove('hidden');
      } else {
        dom.crewTooltip.classList.add('hidden');
      }
    },
    onOrionClick: (x, y) => {
      state.crewPinned = true;
      positionCrewTooltip(x, y);
      dom.crewTooltip.classList.remove('hidden');
    },
  });

  const telemetryChart = new TelemetryChart(dom.telemetryCanvas);

  const [trajRes, eventsRes, crewRes] = await Promise.all([
    fetch('/api/trajectory'),
    fetch('/api/events'),
    fetch('/api/crew'),
  ]);

  if (!trajRes.ok || !eventsRes.ok || !crewRes.ok) {
    throw new Error('Failed to load Artemis II mission data from API');
  }

  state.trajectory = await trajRes.json();
  state.events = await eventsRes.json();
  state.crew = await crewRes.json();

  scene.setTrajectory(state.trajectory);
  telemetryChart.init(state.trajectory);
  renderCrew();

  const jumpToMet = (metSec) => {
    state.metSeconds = Math.max(0, Math.min(TIMELINE_MAX_SECONDS, metSec));
    dom.timelineSlider.value = String(Math.round(state.metSeconds));
    syncSimulation();
  };

  renderEventsAndMarkers(jumpToMet);

  function syncSimulation() {
    const { point, index } = interpolateTrajectoryPoint(state.metSeconds);
    scene.updateForTelemetry(point, state.metSeconds, index);

    dom.hudMet.textContent = formatMet(state.metSeconds);
    dom.hudDistEarth.textContent = `${formatNumber(point.dist_earth)} km`;
    dom.hudDistMoon.textContent = `${formatNumber(point.dist_moon)} km`;
    dom.hudVelocity.textContent = `${formatNumber(point.velocity)} km/h`;
    dom.hudPhase.textContent = point.phase;

    const evIdx = findActiveEventIndex(state.metSeconds);
    updateActiveEventUI(evIdx);
    telemetryChart.updateMet(state.metSeconds);
  }

  dom.timelineSlider.addEventListener('input', (e) => {
    state.metSeconds = Number(e.target.value);
    syncSimulation();
  });

  dom.btnPlayPause.addEventListener('click', () => {
    state.isPlaying = !state.isPlaying;
    dom.btnPlayPause.textContent = state.isPlaying ? '⏸️' : '▶️';
  });

  dom.btnPrevEvent.addEventListener('click', () => {
    const prevIdx = Math.max(0, state.activeEventIndex - 1);
    jumpToMet(state.events[prevIdx].met_seconds);
  });

  dom.btnNextEvent.addEventListener('click', () => {
    const nextIdx = Math.min(state.events.length - 1, state.activeEventIndex + 1);
    jumpToMet(state.events[nextIdx].met_seconds);
  });

  dom.speedButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.speedMultiplier = Number(btn.dataset.speed);
      dom.speedButtons.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  dom.cameraButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.camera;
      dom.cameraButtons.forEach((b) => b.classList.toggle('active', b === btn));
      if (mode === 'earthrise') {
        jumpToMet(CLOSEST_APPROACH_SECONDS + 23 * 60);
      }
      scene.setCameraPreset(mode);
    });
  });

  dom.btnToggleSidebar.addEventListener('click', () => {
    const collapsed = dom.eventsSidebar.classList.toggle('collapsed');
    dom.sidebarToggleIcon.textContent = collapsed ? '❮' : '❯';
  });

  dom.btnCloseCrew.addEventListener('click', () => {
    state.crewPinned = false;
    dom.crewTooltip.classList.add('hidden');
  });

  dom.btnToggleCrew.addEventListener('click', () => {
    const willShow = dom.crewTooltip.classList.contains('hidden');
    state.crewPinned = willShow;
    if (willShow) {
      positionCrewTooltip(310, 80);
      dom.crewTooltip.classList.remove('hidden');
    } else {
      dom.crewTooltip.classList.add('hidden');
    }
  });

  dom.btnToggleChart.addEventListener('click', () => {
    dom.chartPanel.classList.toggle('hidden');
  });

  dom.btnCloseChart.addEventListener('click', () => {
    dom.chartPanel.classList.add('hidden');
  });

  syncSimulation();

  function animate(now) {
    requestAnimationFrame(animate);
    const dtSec = Math.min(0.1, (now - state.lastFrameTime) / 1000);
    state.lastFrameTime = now;

    if (state.isPlaying) {
      state.metSeconds += dtSec * state.speedMultiplier;
      if (state.metSeconds >= TIMELINE_MAX_SECONDS) {
        state.metSeconds = 0;
      }
      dom.timelineSlider.value = String(Math.round(state.metSeconds));
      syncSimulation();
    }

    scene.renderFrame(now / 1000);
  }

  requestAnimationFrame(animate);
}

bootstrap().catch((err) => {
  console.error('Artemis II Tracker initialization error:', err);
  if (dom.hudPhase) {
    dom.hudPhase.textContent = 'ERROR AL CARGAR DATOS';
  }
});
