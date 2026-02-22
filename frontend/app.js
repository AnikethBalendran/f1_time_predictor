(function () {
  "use strict";

  var totalLapsEl = document.getElementById("total_laps");
  var pitTimeEl = document.getElementById("pit_time");
  var numStopsEl = document.getElementById("num_stops");
  var btnStops = document.getElementById("btn_stops");
  var pitLapsContainer = document.getElementById("pit_laps_container");
  var btnSimulate = document.getElementById("btn_simulate");
  var resultsSection = document.getElementById("results_section");
  var totalTimeEl = document.getElementById("total_time");
  var lapChartEl = document.getElementById("lap_chart");
  var lapListEl = document.getElementById("lap_list");
  var errorEl = document.getElementById("error");
  var loadingEl = document.getElementById("loading");

  var pitLapInputs = [];
  var lapChart = null;

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.classList.remove("hidden");
    resultsSection.classList.add("hidden");
  }

  function hideError() {
    errorEl.classList.add("hidden");
  }

  function formatLapTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s.toFixed(3);
  }

  function formatTotalTime(sec) {
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = (sec % 60).toFixed(2);
    var parts = [];
    if (h > 0) parts.push(h + "h");
    parts.push(m + "m");
    parts.push(s + "s");
    return parts.join(" ");
  }

  function buildPitLapInputs() {
    var n = Math.max(0, parseInt(numStopsEl.value, 10) || 0);
    pitLapsContainer.innerHTML = "";
    pitLapInputs = [];
    for (var i = 0; i < n; i++) {
      var wrap = document.createElement("div");
      wrap.className = "pit-lap-wrap";
      var label = document.createElement("label");
      label.textContent = "Lap #" + (i + 1);
      label.style.display = "none";
      var input = document.createElement("input");
      input.type = "number";
      input.min = "1";
      input.placeholder = "Lap";
      input.setAttribute("data-index", String(i));
      wrap.appendChild(label);
      wrap.appendChild(input);
      pitLapsContainer.appendChild(wrap);
      pitLapInputs.push(input);
    }
  }

  btnStops.addEventListener("click", function () {
    buildPitLapInputs();
    hideError();
  });

  // Initial pit lap inputs
  buildPitLapInputs();

  btnSimulate.addEventListener("click", function () {
    var totalLaps = parseInt(totalLapsEl.value, 10);
    var pitTime = parseFloat(pitTimeEl.value) || 20;
    var pitLaps = pitLapInputs
      .map(function (input) {
        return parseInt(input.value, 10);
      })
      .filter(function (n) {
        return !isNaN(n) && n >= 1;
      })
      .sort(function (a, b) {
        return a - b;
      });

    if (isNaN(totalLaps) || totalLaps < 1 || totalLaps > 500) {
      showError("Total laps must be between 1 and 500.");
      return;
    }

    hideError();
    loadingEl.classList.remove("hidden");
    resultsSection.classList.add("hidden");

    fetch("/api/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        total_laps: totalLaps,
        pit_laps: pitLaps,
        pit_time: pitTime,
      }),
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data.error || "Simulation failed");
          return data;
        });
      })
      .then(function (data) {
        loadingEl.classList.add("hidden");
        totalTimeEl.textContent = formatTotalTime(data.total_time_sec);

        var laps = data.lap_times || [];
        var pitSet = new Set(pitLaps);
        var labels = laps.map(function (_, i) { return "L" + (i + 1); });
        var lapTimesData = laps.map(function (s) { return Math.round(s * 100) / 100; });
        var pitPointColors = laps.map(function (_, i) {
          return pitSet.has(i + 1) ? "rgba(255, 152, 0, 1)" : "rgba(0, 200, 83, 0.9)";
        });
        var pitPointRadius = laps.map(function (_, i) {
          return pitSet.has(i + 1) ? 5 : 2;
        });

        

        if (lapChart) lapChart.destroy();
        lapChart = new Chart(lapChartEl, {
          type: "line",
          data: {
            labels: labels,
            datasets: [{
              label: "Lap time (s)",
              data: lapTimesData,
              borderColor: "rgba(0, 200, 83, 0.9)",
              backgroundColor: "rgba(0, 200, 83, 0.1)",
              fill: true,
              tension: 0.2,
              pointBackgroundColor: pitPointColors,
              pointRadius: pitPointRadius,
              pointHoverRadius: pitPointRadius.map(function (r) { return r + 2; }),
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 2.2,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: function (ctx) {
                    var lapNum = ctx.dataIndex + 1;
                    var isPit = pitSet.has(lapNum);
                    return formatLapTime(ctx.raw) + (isPit ? " (pit)" : "");
                  },
                },
              },
            },
            scales: {
              x: {
                grid: { color: "rgba(42, 42, 50, 0.6)" },
                ticks: { color: "#8888a0", maxTicksLimit: 20 },
              },
              y: {
                grid: { color: "rgba(42, 42, 50, 0.6)" },
                ticks: { color: "#8888a0" },
                title: { display: true, text: "Time (s)", color: "#8888a0" },
              },
            },
          },
        });

        lapListEl.innerHTML = "";
        laps.forEach(function (sec, i) {
          var lapNum = i + 1;
          var isPit = pitSet.has(lapNum);
          var div = document.createElement("div");
          div.className = "lap-item" + (isPit ? " pit" : "");
          div.textContent = "L" + lapNum + " " + formatLapTime(sec);
          div.title = "Lap " + lapNum + ": " + formatLapTime(sec) + (isPit ? " (pit)" : "");
          lapListEl.appendChild(div);
        });

        resultsSection.classList.remove("hidden");
      })
      .catch(function (err) {
        loadingEl.classList.add("hidden");
        showError(err.message || "Request failed.");
      });
  });
})();
