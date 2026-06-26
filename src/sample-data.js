const dates = [
  "09.06.2026",
  "10.06.2026",
  "11.06.2026",
  "12.06.2026",
  "13.06.2026",
  "14.06.2026",
];

export const sampleSeries = {
  area: dates.map((date, index) => ({
    date,
    value: [8.4, 19.8, 35.2, 44.36, 51.7, 62.3][index],
  })),
  bar: dates.map((date, index) => ({
    date,
    value: [0.22, 0.48, 0.82, 1.23, 0.95, 1.36][index],
  })),
  spline: dates.map((date, index) => ({
    date,
    value: [214.8, 168.2, 162.9, 161.47, 146.1, 179.2][index],
  })),
  line: dates.map((date, index) => ({
    date,
    value: [2, 18, 29, 36, 44, 52][index],
  })),
};
