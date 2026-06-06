  const labels = Array.from({length:20}, (_,i) => 'Y'+(i+1));
  const totalEMI = 50000;
  const principal = [];
  const interest = [];

  for (let y = 1; y <= 20; y++) {
    const frac = y / 20;
    const p = Math.round(totalEMI * (0.1 + 0.85 * frac));
    principal.push(p);
    interest.push(totalEMI - p);
  }

  new Chart(document.getElementById('stackedChart'), {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Principal', data: principal, backgroundColor: '#3b82f6', stack: 'emi' },
        { label: 'Interest',  data: interest,  backgroundColor: '#ef4444', stack: 'emi' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: true, position: 'left', labels: { color: 'rgba(0,0,0,0.6)', font: { size: 11 }, boxWidth: 12, padding: 16 } } },
      scales: {
        x: {
          stacked: true,
          ticks: { color: 'rgba(0,0,0,0.45)', font: { size: 9 }, autoSkip: false, maxRotation: 0 },
          grid: { display: false },
          border: { display: false }
        },
        y: {
          stacked: true,
          ticks: { color: 'rgba(0,0,0,0.45)', font: { size: 9 }, callback: v => '₹'+(v/1000).toFixed(0)+'k' },
          grid: { color: 'rgba(0,0,0,0.06)' },
          border: { display: false }
        }
      },
      barPercentage: 0.85,
      categoryPercentage: 0.85,
    }
  });
