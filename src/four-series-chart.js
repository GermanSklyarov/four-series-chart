const DEFAULT_COLORS = {
  area: "#fff16a",
  spline: "#078a08",
  line: "#b500ff",
  bar: "#3868ff",
};

const DEFAULT_LABELS = {
  area: "Cost",
  bar: "CPA",
  spline: "ROI confirmed",
  line: "Conversions",
};

const DEFAULT_THEME = {
  background: "#ffe3e8",
  border: "#c9b9ba",
  tooltipBackground: "#ffffff",
  tooltipBorder: "#a6a6a6",
  tooltipText: "#303030",
  focusFill: "rgba(7, 138, 8, 0.18)",
  focusStroke: "rgba(255, 255, 255, 0.82)",
};

const SERIES_ORDER = ["area", "bar", "spline", "line"];
const SVG_NS = "http://www.w3.org/2000/svg";

export function createFourSeriesChart(mount, options = {}) {
  if (!mount) {
    throw new Error("Chart mount element is required.");
  }

  const state = {
    mount,
    options: normalizeOptions(options),
    nearestIndex: 3,
    normalized: null,
    plot: null,
    scales: null,
  };

  mount.innerHTML = "";
  mount.classList.add("fs-chart");
  mount.style.height = `${state.options.height}px`;
  applyTheme(mount, state.options.theme);

  const tooltip = document.createElement("div");
  tooltip.className = "fs-tooltip";

  const svg = createSvg("svg");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Four time-series chart");

  mount.append(svg, tooltip);

  const resizeObserver = new ResizeObserver(() => render(state, svg, tooltip));
  resizeObserver.observe(mount);
  render(state, svg, tooltip);

  return {
    update(nextOptions = {}) {
      state.options = normalizeOptions({ ...state.options, ...nextOptions });
      applyTheme(mount, state.options.theme);
      render(state, svg, tooltip);
    },
    destroy() {
      resizeObserver.disconnect();
      mount.innerHTML = "";
      mount.classList.remove("fs-chart", "is-hovering");
    },
  };
}

function normalizeOptions(options) {
  return {
    height: options.height ?? 294,
    series: options.series ?? {},
    labels: { ...DEFAULT_LABELS, ...options.labels },
    colors: { ...DEFAULT_COLORS, ...options.colors },
    theme: { ...DEFAULT_THEME, ...options.theme },
    valueFormatters: {
      area: (value) => formatNumber(value, 2),
      bar: (value) => formatNumber(value, 2),
      spline: (value) => formatNumber(value, 2),
      line: (value) => formatNumber(value, 0),
      ...options.valueFormatters,
    },
  };
}

function applyTheme(mount, theme) {
  mount.style.setProperty("--chart-bg", theme.background);
  mount.style.setProperty("--chart-border", theme.border);
  mount.style.setProperty("--tooltip-bg", theme.tooltipBackground);
  mount.style.setProperty("--tooltip-border", theme.tooltipBorder);
  mount.style.setProperty("--tooltip-text", theme.tooltipText);
  mount.style.setProperty("--focus-fill", theme.focusFill);
  mount.style.setProperty("--focus-stroke", theme.focusStroke);
}

function render(state, svg, tooltip) {
  const box = state.mount.getBoundingClientRect();
  const width = Math.max(320, box.width);
  const height = state.options.height;
  const margin = width < 520
    ? { top: 26, right: 24, bottom: 28, left: 26 }
    : { top: 54, right: 54, bottom: 0, left: 58 };

  const plot = {
    x: margin.left,
    y: margin.top,
    width: width - margin.left - margin.right,
    height: height - margin.top - margin.bottom,
  };

  const normalized = normalizeSeries(state.options.series);
  const scales = buildScales(normalized);
  state.normalized = normalized;
  state.plot = plot;
  state.scales = scales;

  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.replaceChildren();
  appendDefs(svg, state.options.colors);

  svg.append(createSvg("rect", {
    class: "fs-plot-frame",
    x: 0,
    y: 0,
    width,
    height,
  }));

  drawBars(svg, normalized.bar, plot, scales.bar);
  drawArea(svg, normalized.area, plot, scales.area);
  drawPath(svg, normalized.spline, plot, scales.spline, "fs-spline", true);
  drawPath(svg, normalized.line, plot, scales.line, "fs-line", false);
  drawLineMarkers(svg, normalized.line, plot, scales.line, state.options.colors.line);

  const hoverLayer = createSvg("g", { class: "fs-hover-layer" });
  const focusRing = createSvg("circle", {
    class: "fs-focus-ring",
    r: 10,
  });
  const focusDot = createSvg("circle", {
    class: "fs-focus-dot",
    r: 3,
  });
  hoverLayer.append(focusRing, focusDot);
  svg.append(hoverLayer);

  const hitArea = createSvg("rect", {
    class: "fs-hit-area",
    x: plot.x,
    y: plot.y,
    width: plot.width,
    height: plot.height,
  });
  svg.append(hitArea);

  const showHover = (event) => {
    const localX = getLocalPointerX(svg, event);
    state.nearestIndex = getNearestIndex(localX, plot, normalized.labels.length);
    state.mount.classList.add("is-hovering");
    updateHover(state, tooltip, focusRing, focusDot);
  };

  hitArea.addEventListener("pointerenter", showHover);
  hitArea.addEventListener("pointermove", showHover);
  hitArea.addEventListener("pointerleave", () => {
    state.mount.classList.remove("is-hovering");
  });

  updateHover(state, tooltip, focusRing, focusDot);
}

function normalizeSeries(series) {
  const labels = findLabels(series);
  return SERIES_ORDER.reduce(
    (acc, key) => {
      acc[key] = labels.map((label, index) => {
        const item = series[key]?.[index];
        return {
          date: item?.date ?? label,
          value: Number(item?.value ?? 0),
        };
      });
      return acc;
    },
    { labels },
  );
}

function findLabels(series) {
  const firstSeries = SERIES_ORDER.map((key) => series[key]).find((items) => items?.length);
  return firstSeries?.map((item, index) => item.date ?? String(index + 1)) ?? [];
}

function buildScales(normalized) {
  return SERIES_ORDER.reduce((acc, key) => {
    const values = normalized[key].map((item) => item.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = Math.max(1, max - min);

    acc[key] = {
      min: min - range * 0.22,
      max: max + range * 0.12,
    };

    return acc;
  }, {});
}

function appendDefs(svg, colors) {
  const defs = createSvg("defs");
  const areaGradient = createSvg("linearGradient", {
    id: "area-fill",
    x1: "0",
    x2: "0",
    y1: "0",
    y2: "1",
  });

  areaGradient.append(
    createSvg("stop", { offset: "0%", "stop-color": colors.area, "stop-opacity": "0.58" }),
    createSvg("stop", { offset: "100%", "stop-color": colors.area, "stop-opacity": "0.3" }),
  );

  defs.append(areaGradient);
  svg.append(defs);
}

function drawArea(svg, items, plot, scale) {
  if (!items.length) {
    return;
  }

  const line = buildLinePath(items, plot, scale, false);
  const startX = xForIndex(0, items.length, plot);
  const endX = xForIndex(items.length - 1, items.length, plot);
  const baseY = plot.y + plot.height;

  svg.append(createSvg("path", {
    class: "fs-area",
    d: `${line} L ${endX} ${baseY} L ${startX} ${baseY} Z`,
  }));
}

function drawBars(svg, items, plot, scale) {
  const slot = plot.width / Math.max(1, items.length - 1);
  const barWidth = Math.min(36, Math.max(20, slot * 0.28));
  const baseY = plot.y + plot.height;

  items.forEach((item, index) => {
    const x = xForIndex(index, items.length, plot) - barWidth / 2;
    const y = yForValue(item.value, plot, scale);
    const height = Math.max(4, baseY - y);

    svg.append(createSvg("rect", {
      class: "fs-bar",
      x,
      y: baseY - height,
      width: barWidth,
      height,
      rx: 5,
    }));
  });
}

function drawPath(svg, items, plot, scale, className, smooth) {
  svg.append(createSvg("path", {
    class: className,
    d: buildLinePath(items, plot, scale, smooth),
  }));
}

function drawLineMarkers(svg, items, plot, scale, color) {
  items.forEach((item, index) => {
    const size = 12;
    svg.append(createSvg("rect", {
      class: "fs-line-marker",
      fill: color,
      x: xForIndex(index, items.length, plot) - size / 2,
      y: yForValue(item.value, plot, scale) - size / 2,
      width: size,
      height: size,
      rx: 1,
    }));
  });
}

function buildLinePath(items, plot, scale, smooth) {
  if (!items.length) {
    return "";
  }

  const points = items.map((item, index) => [
    xForIndex(index, items.length, plot),
    yForValue(item.value, plot, scale),
  ]);

  if (!smooth) {
    return points.map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`).join(" ");
  }

  return points.reduce((path, point, index) => {
    if (index === 0) {
      return `M ${point[0]} ${point[1]}`;
    }

    const previous = points[index - 1];
    const controlX = previous[0] + (point[0] - previous[0]) / 2;
    return `${path} C ${controlX} ${previous[1]}, ${controlX} ${point[1]}, ${point[0]} ${point[1]}`;
  }, "");
}

function updateHover(state, tooltip, focusRing, focusDot) {
  const index = state.nearestIndex;
  const item = state.normalized.spline[index];
  const x = xForIndex(index, state.normalized.labels.length, state.plot);
  const y = yForValue(item.value, state.plot, state.scales.spline);

  focusRing.setAttribute("cx", x);
  focusRing.setAttribute("cy", y);
  focusDot.setAttribute("cx", x);
  focusDot.setAttribute("cy", y);

  tooltip.style.left = `${x}px`;
  tooltip.style.top = `${Math.max(48, y - 10)}px`;
  tooltip.innerHTML = buildTooltipHtml(state, index);
}

function buildTooltipHtml(state, index) {
  const date = state.normalized.labels[index] ?? "";
  const rows = SERIES_ORDER.map((key) => {
    const label = state.options.labels[key];
    const color = state.options.colors[key];
    const value = state.options.valueFormatters[key](state.normalized[key][index].value);

    return `
      <div class="fs-tooltip-row">
        <span class="fs-tooltip-name">
          <span class="fs-tooltip-swatch" style="background:${color}"></span>
          ${label}:
        </span>
        <strong>${value}</strong>
      </div>
    `;
  }).join("");

  return `<div class="fs-tooltip-date">${date}</div>${rows}`;
}

function xForIndex(index, total, plot) {
  if (total <= 1) {
    return plot.x + plot.width / 2;
  }

  return plot.x + (plot.width * index) / (total - 1);
}

function yForValue(value, plot, scale) {
  const ratio = (value - scale.min) / (scale.max - scale.min);
  return plot.y + plot.height - clamp(ratio, 0, 1) * plot.height;
}

function getNearestIndex(localX, plot, total) {
  const ratio = clamp((localX - plot.x) / plot.width, 0, 1);
  return Math.round(ratio * (total - 1));
}

function getLocalPointerX(svg, event) {
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  return point.matrixTransform(svg.getScreenCTM().inverse()).x;
}

function formatNumber(value, digits) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function createSvg(tag, attributes = {}, text) {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}
