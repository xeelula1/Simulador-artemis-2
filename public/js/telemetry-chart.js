export class TelemetryChart {
  constructor(canvasEl) {
    this.canvasEl = canvasEl;
    this.chart = null;
    this.currentMetDays = 0;
  }

  init(trajectory) {
    if (!this.canvasEl || typeof window.Chart === 'undefined') {
      return;
    }

    const step = Math.max(1, Math.floor(trajectory.length / 120));
    const sampled = trajectory.filter((_, idx) => idx % step === 0 || idx === trajectory.length - 1);

    const labels = sampled.map((p) => (p.met / 86400).toFixed(2));
    const distEarthData = sampled.map((p) => Math.round(p.dist_earth / 1000));
    const distMoonData = sampled.map((p) => Math.round(p.dist_moon / 1000));
    const velocityData = sampled.map((p) => Number((p.velocity / 1000).toFixed(1)));

    const self = this;
    const metCursorPlugin = {
      id: 'metCursor',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea, scales } = chart;
        if (!chartArea || !scales.x) return;
        const maxDays = Number(labels[labels.length - 1]) || 9.3;
        const ratio = Math.max(0, Math.min(1, self.currentMetDays / maxDays));
        const xPos = chartArea.left + ratio * (chartArea.right - chartArea.left);

        ctx.save();
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(xPos, chartArea.top);
        ctx.lineTo(xPos, chartArea.bottom);
        ctx.stroke();
        ctx.restore();
      },
    };

    this.chart = new window.Chart(this.canvasEl, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Dist. Tierra (miles km)',
            data: distEarthData,
            borderColor: '#00ff88',
            backgroundColor: 'rgba(0, 255, 136, 0.08)',
            borderWidth: 1.6,
            pointRadius: 0,
            yAxisID: 'yDist',
            tension: 0.3,
          },
          {
            label: 'Dist. Luna (miles km)',
            data: distMoonData,
            borderColor: '#38bdf8',
            borderWidth: 1.4,
            pointRadius: 0,
            yAxisID: 'yDist',
            tension: 0.3,
          },
          {
            label: 'Velocidad (miles km/h)',
            data: velocityData,
            borderColor: '#ff8c00',
            borderWidth: 1.4,
            pointRadius: 0,
            yAxisID: 'yVel',
            tension: 0.25,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: { color: '#cbd5e1', boxWidth: 10, font: { family: 'Consolas, monospace', size: 10 } },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'MET (Días)', color: '#94a3b8', font: { size: 10 } },
            ticks: { color: '#94a3b8', maxTicksLimit: 6, font: { size: 9 } },
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
          },
          yDist: {
            type: 'linear',
            position: 'left',
            ticks: { color: '#00ff88', font: { size: 9 } },
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
          },
          yVel: {
            type: 'linear',
            position: 'right',
            ticks: { color: '#ff8c00', font: { size: 9 } },
            grid: { drawOnChartArea: false },
          },
        },
      },
      plugins: [metCursorPlugin],
    });
  }

  updateMet(metSeconds) {
    this.currentMetDays = metSeconds / 86400;
    if (this.chart) {
      this.chart.draw();
    }
  }
}
