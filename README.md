# Four Series Chart

Небольшой статический SVG-график без сборки и внешних зависимостей. Компонент принимает четыре time-series последовательности и рисует их в стиле референса:

- `area` - желтая заливка Cost
- `bar` - синие бары CPA у нижней границы
- `spline` - зеленая сглаженная линия ROI confirmed
- `line` - фиолетовая линия Conversions с квадратными маркерами

При наведении показывается tooltip со значениями всех четырех рядов за выбранную дату.

Розовый фон оставлен как дефолт, потому что он есть в референсе. Если в исходном интерфейсе это был фон редактора или таблицы вокруг графика, его можно переопределить через `theme`. В демо-странице внешний контейнер использует тот же цвет, что и `theme.background`.

## Как запустить

```bash
python3 -m http.server 5173
```

Открыть в браузере:

```text
http://localhost:5173
```

## Как передать четыре последовательности данных

Каждый ряд - массив точек `{ date, value }`. Даты берутся из первого непустого ряда и используются в tooltip.

```html
<div id="chart"></div>

<script type="module">
  import { createFourSeriesChart } from "./src/four-series-chart.js";

  const series = {
    area: [
      { date: "09.06.2026", value: 8.4 },
      { date: "10.06.2026", value: 19.8 },
      { date: "11.06.2026", value: 35.2 },
      { date: "12.06.2026", value: 44.36 },
    ],
    bar: [
      { date: "09.06.2026", value: 0.22 },
      { date: "10.06.2026", value: 0.48 },
      { date: "11.06.2026", value: 0.82 },
      { date: "12.06.2026", value: 1.23 },
    ],
    spline: [
      { date: "09.06.2026", value: 214.8 },
      { date: "10.06.2026", value: 168.2 },
      { date: "11.06.2026", value: 162.9 },
      { date: "12.06.2026", value: 161.47 },
    ],
    line: [
      { date: "09.06.2026", value: 2 },
      { date: "10.06.2026", value: 18 },
      { date: "11.06.2026", value: 29 },
      { date: "12.06.2026", value: 36 },
    ],
  };

  createFourSeriesChart(document.querySelector("#chart"), {
    series,
  });
</script>
```

## Настройки

```js
createFourSeriesChart(container, {
  height: 294,
  series,
  labels: {
    area: "Cost",
    bar: "CPA",
    spline: "ROI confirmed",
    line: "Conversions",
  },
  colors: {
    area: "#fff16a",
    bar: "#3868ff",
    spline: "#078a08",
    line: "#b500ff",
  },
  theme: {
    background: "#ffe3e8",
    border: "#c9b9ba",
    tooltipBackground: "#ffffff",
    tooltipBorder: "#a6a6a6",
    tooltipText: "#303030",
  },
  valueFormatters: {
    area: (value) => value.toFixed(2),
    bar: (value) => value.toFixed(2),
    spline: (value) => value.toFixed(2),
    line: (value) => String(Math.round(value)),
  },
});
```

Пример без розового фона:

```js
const chartOptions = {
  series,
  theme: {
    background: "#ffffff",
    border: "#d7d7d7",
  },
};

createFourSeriesChart(container, chartOptions);
```

## API

```js
const chart = createFourSeriesChart(container, options);

chart.update({
  series: nextSeries,
});

chart.destroy();
```
