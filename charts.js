function renderChart(id, label, data, labels) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el._chart) { el._chart.destroy(); }
  el._chart = new Chart(el, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{ label, data, backgroundColor:'#3b7bf9' }]
    },
    options: { responsive: true }
  });
}