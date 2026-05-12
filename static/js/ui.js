const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
let chartInstance = null;


function showStatus(msg, isErr = false) {
  const el = document.getElementById("status");
  el.style.display = "block";
  el.className = isErr ? "err" : "";
  el.textContent = msg;
  document.getElementById("result").style.display = "none";
}

function clearStatus() {
  document.getElementById("status").style.display = "none";
  document.getElementById("result").style.display = "block";
}


//  MAIN RENDER — called from api.js

function renderApp(data) {
  const { current, forecast, ml } = data;

  renderCurrent(current);
  renderMetrics(current);
  renderForecast(forecast, ml);
  renderMLBox(ml);
  renderChart(forecast, ml);

  clearStatus();
  animateIn();

  // Animate bars after cards appear
  setTimeout(() => {
    document.getElementById("humBar").style.width  = current.humidity + "%";
    document.getElementById("visBar").style.width  =
      Math.min(100, (current.visibility / 10000) * 100) + "%";
  }, 700);
}


//  CURRENT WEATHER

function renderCurrent(current) {
  document.getElementById("cityLine").textContent =
    current.city + ", " + current.country;

  document.getElementById("tempVal").textContent =
    Math.round(current.temp);

  document.getElementById("heroEmoji").textContent =
    getEmoji(current.weather_id);

  document.getElementById("conditionText").textContent =
    current.condition;

  document.getElementById("weatherBadge").textContent =
    current.condition;

  // Mini stats inside hero card
  document.getElementById("humVal").textContent   = current.humidity + "%";
  document.getElementById("windVal").textContent  = current.wind_speed + " km/h";
  document.getElementById("feelsVal").textContent = current.feels_like + "°C";
}

//  METRICS CARD

function renderMetrics(current) {
  document.getElementById("humValM").textContent   = current.humidity + "%";
  document.getElementById("windValM").textContent  = current.wind_speed + " km/h";
  document.getElementById("feelsValM").textContent = current.feels_like + "°C";
  document.getElementById("visVal").textContent    =
    (current.visibility / 1000).toFixed(1) + " km";
  document.getElementById("pressVal").textContent  = current.pressure + " hPa";
}

//  FORECAST STRIP

function renderForecast(forecast, ml) {
  const strip = document.getElementById("forecastStrip");
  strip.innerHTML = "";

  // 5 real days from Flask
  forecast.forEach(day => {
    const dow     = DAYS[new Date(day.date).getDay()];
    const dateStr = day.date.slice(5);
    const emoji   = getEmoji(day.id);

    const div = document.createElement("div");
    div.className = "fc-day";
    div.innerHTML = `
      <div class="fc-dow">${dow}</div>
      <div class="fc-date">${dateStr}</div>
      <span class="fc-emoji">${emoji}</span>
      <div class="fc-temp">${Math.round(day.avg)}°</div>
      <div class="fc-temp-lo">${day.hi}° / ${day.lo}°</div>
    `;
    strip.appendChild(div);
  });

  // 2 ML predicted days
  [
    { label: "Day+6", temp: ml.p6 },
    { label: "Day+7", temp: ml.p7 }
  ].forEach(pred => {
    const emoji = ml.slope >= 0 ? "🌡️" : "❄️";
    const div = document.createElement("div");
    div.className = "fc-day predicted";
    div.innerHTML = `
      <div class="fc-dow">──</div>
      <div class="fc-date">${pred.label}</div>
      <span class="fc-emoji">${emoji}</span>
      <div class="fc-temp">${Math.round(pred.temp)}°</div>
      <div class="fc-temp-lo" style="color:var(--accent);font-size:0.58rem">estimated</div>
    `;
    strip.appendChild(div);
  });

  // Stagger animate forecast cards
  setTimeout(() => {
    document.querySelectorAll(".fc-day").forEach((el, i) => {
      gsap.fromTo(el,
        { opacity: 0, y: 20, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: 0.5, delay: i * 0.06, ease: "back.out(1.4)" }
      );
    });
  }, 400);
}

//  ML FORMULA BOX

function renderMLBox(ml) {
  // Model equation
  document.getElementById("mlEq").innerHTML = `
    <span class="formula-label">MODEL</span>
    <span class="formula-val">T = ${ml.slope}×day + ${ml.intercept}</span>
  `;

  // Slope
  document.getElementById("mlSlope").innerHTML = `
    <span class="formula-label">SLOPE</span>
    <span class="formula-val">${ml.slope >= 0 ? "+" : ""}${ml.slope} °C/day</span>
  `;

  // R² accuracy
  document.getElementById("mlR2").innerHTML = `
    <span class="formula-label">R² ACCURACY</span>
    <span class="formula-val">${(ml.r2 * 100).toFixed(1)}%</span>
  `;

  // Day +6
  document.getElementById("mlP6").innerHTML = `
    <span class="formula-label">DAY +6</span>
    <span class="formula-val">${ml.p6}°C</span>
  `;

  // Day +7
  document.getElementById("mlP7").innerHTML = `
    <span class="formula-label">DAY +7</span>
    <span class="formula-val">${ml.p7}°C</span>
  `;

  // Trend
  document.getElementById("mlTrend").innerHTML = `
    <span class="formula-label">TREND</span>
    <span class="formula-val">${ml.trend}</span>
  `;
}

//  CHART.JS GRAPH

function renderChart(forecast, ml) {
  if (chartInstance) chartInstance.destroy();

  const ctx        = document.getElementById("trendChart").getContext("2d");
  const realTemps  = forecast.map(d => d.avg);
  const labels     = [
    ...forecast.map(d => DAYS[new Date(d.date).getDay()]),
    "Day+6", "Day+7"
  ];

  // Regression line across all 7 points
  const fullRegLine = [...ml.reg_line, ml.p6, ml.p7];

  // Actual — null for predicted slots
  const actualData    = [...realTemps, null, null];

  // ML predicted — null for real slots
  const predictedData = [null, null, null, null, null, ml.p6, ml.p7];

  // Gradient fill for actual line
  const gradient = ctx.createLinearGradient(0, 0, 0, 240);
  gradient.addColorStop(0,   "rgba(79, 195, 247, 0.18)");
  gradient.addColorStop(1,   "rgba(79, 195, 247, 0)");

  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Forecast Temp (°C)",
          data: actualData,
          borderColor: "#4fc3f7",
          backgroundColor: gradient,
          pointBackgroundColor: "#4fc3f7",
          pointBorderColor: "rgba(79,195,247,0.3)",
          pointBorderWidth: 3,
          pointRadius: 6,
          pointHoverRadius: 10,
          tension: 0.4,
          fill: true,
          borderWidth: 2.5
        },
        {
          label: "ML Predicted (°C)",
          data: predictedData,
          borderColor: "#81c784",
          backgroundColor: "rgba(129,199,132,0.08)",
          pointBackgroundColor: "#81c784",
          pointBorderColor: "rgba(129,199,132,0.3)",
          pointBorderWidth: 3,
          pointStyle: "star",
          pointRadius: 9,
          pointHoverRadius: 13,
          borderDash: [7, 4],
          tension: 0,
          borderWidth: 2
        },
        {
          label: "Regression Line",
          data: fullRegLine,
          borderColor: "rgba(255, 138, 101, 0.5)",
          pointRadius: 0,
          borderDash: [4, 4],
          tension: 0,
          borderWidth: 1.5
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 1200,
        easing: "easeInOutQuart"
      },
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          labels: {
            color: "rgba(232,244,253,0.45)",
            font: { family: "'DM Mono', monospace", size: 11 },
            boxWidth: 14,
            padding: 20,
            usePointStyle: true
          }
        },
        tooltip: {
          backgroundColor: "rgba(5,10,20,0.95)",
          borderColor: "rgba(79,195,247,0.2)",
          borderWidth: 1,
          titleColor: "#4fc3f7",
          bodyColor: "rgba(232,244,253,0.65)",
          padding: 14,
          cornerRadius: 10,
          titleFont: { family: "'DM Mono', monospace", size: 11 },
          bodyFont:  { family: "'DM Mono', monospace", size: 11 },
          callbacks: {
            label: ctx => {
              if (ctx.parsed.y === null) return null;
              return `  ${ctx.dataset.label}: ${ctx.parsed.y}°C`;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: "rgba(232,244,253,0.28)",
            font: { family: "'DM Mono', monospace", size: 11 }
          },
          grid: { color: "rgba(255,255,255,0.04)" },
          border: { color: "rgba(255,255,255,0.06)" }
        },
        y: {
          ticks: {
            color: "rgba(232,244,253,0.28)",
            font: { family: "'DM Mono', monospace", size: 11 },
            callback: v => v + "°"
          },
          grid: { color: "rgba(255,255,255,0.04)" },
          border: { color: "rgba(255,255,255,0.06)" }
        }
      }
    }
  });
}

//  GSAP ANIMATIONS

function animateIn() {
  const cards = ["#heroCard", "#metricsCard", "#forecastCard", "#mlCard"];
  cards.forEach((id, i) => {
    gsap.to(id, {
      opacity: 1,
      y: 0,
      duration: 0.7,
      delay: i * 0.12,
      ease: "power3.out"
    });
  });
}


//  3D TILT ON CARDS

function initTilt() {
  document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("mousemove", e => {
      const rect   = card.getBoundingClientRect();
      const x      = e.clientX - rect.left;
      const y      = e.clientY - rect.top;
      const cx     = rect.width  / 2;
      const cy     = rect.height / 2;
      const rotateX = ((y - cy) / cy) * -6;
      const rotateY = ((x - cx) / cx) *  6;

      gsap.to(card, {
        rotateX, rotateY,
        transformPerspective: 800,
        duration: 0.4,
        ease: "power2.out"
      });
    });

    card.addEventListener("mouseleave", () => {
      gsap.to(card, {
        rotateX: 0, rotateY: 0,
        duration: 0.6,
        ease: "power3.out"
      });
    });
  });
}

function initParticles() {
  const container = document.getElementById("particles");
  const count     = 25;

  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    p.className = "particle";

    const size     = Math.random() * 2 + 1;
    const left     = Math.random() * 100;
    const duration = Math.random() * 20 + 15;
    const delay    = Math.random() * 15;
    const drift    = (Math.random() - 0.5) * 80;

    // random color: accent or accent2
    const colors = ["#4fc3f7", "#81c784", "#ce93d8", "#ff8a65"];
    const color  = colors[Math.floor(Math.random() * colors.length)];

    p.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${left}%;
      background: ${color};
      box-shadow: 0 0 6px ${color};
      animation-duration: ${duration}s;
      animation-delay: -${delay}s;
      --drift: ${drift}px;
    `;

    container.appendChild(p);
  }
}

function initCursor() {
  const dot  = document.getElementById("cursorDot");
  const ring = document.getElementById("cursorRing");

  let mouseX = 0, mouseY = 0;
  let ringX  = 0, ringY  = 0;

  document.addEventListener("mousemove", e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + "px";
    dot.style.top  = mouseY + "px";
  });

  // Ring follows with lag
  function animateRing() {
    ringX += (mouseX - ringX) * 0.12;
    ringY += (mouseY - ringY) * 0.12;
    ring.style.left = ringX + "px";
    ring.style.top  = ringY + "px";
    requestAnimationFrame(animateRing);
  }
  animateRing();
}

function initPageAnimations() {
  gsap.to("#header", {
    opacity: 1,
    duration: 0.9,
    delay: 0.1,
    ease: "power2.out"
  });

  gsap.to("#heroSection", {
    opacity: 1,
    y: 0,
    duration: 0.9,
    delay: 0.25,
    ease: "power3.out"
  });
}

document.addEventListener("DOMContentLoaded", () => {

  // Init FX
  initCursor();
  initParticles();
  initPageAnimations();

  // Search button
  document.getElementById("searchBtn").addEventListener("click", () => {
    const city = document.getElementById("cityInput").value.trim();
    if (city) fetchByCity(city);
  });

  // Enter key
  document.getElementById("cityInput").addEventListener("keydown", e => {
    if (e.key === "Enter") {
      const city = document.getElementById("cityInput").value.trim();
      if (city) fetchByCity(city);
    }
  });

  // GPS location
  document.getElementById("locBtn").addEventListener("click", () => {
    if (!navigator.geolocation) {
      showStatus("Geolocation not supported by your browser.", true);
      return;
    }
    showStatus("⟳  Getting your location...");
    navigator.geolocation.getCurrentPosition(
      pos => fetchByCoords(pos.coords.latitude, pos.coords.longitude),
      ()  => showStatus("Location access denied.", true)
    );
  });

  // Init 3D tilt (after result renders)
  const observer = new MutationObserver(() => {
    if (document.getElementById("result").style.display !== "none") {
      initTilt();
    }
  });
  observer.observe(document.getElementById("result"), { attributes: true });

  // Auto load Kolkata on start
  fetchByCity("Kolkata");
});