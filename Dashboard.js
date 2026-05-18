document.addEventListener("DOMContentLoaded", function() {

    // main dashboard loader and GPX parsing code
    // Map
    const mapEl = document.getElementById("gpxMapContainer");
    if (!mapEl) return;

    const map = L.map("gpxMapContainer").setView([0, 0], 2);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const rawGpx = sessionStorage.getItem("gpxData");
    if (!rawGpx) {
        alert("No GPX file found Please return to Home and upload a GPX file first");
        return;
    }
    sessionStorage.setItem("gpxData", rawGpx);

    // parsing extensions gpx

    const hrData = [];
    const cadData = [];
    const tempData = [];

    try {

    const xmlParser = new DOMParser();
    const xmlDoc = xmlParser.parseFromString(rawGpx, "application/xml");

    const pts = xmlDoc.getElementsByTagName("trkpt");

    for (let i = 0; i < pts.length; i++) {

        const extensions = pts[i].getElementsByTagName("extensions");
        if (!extensions.length) continue;

        const extChildren = extensions[0].getElementsByTagName("*");

        for (let j = 0; j < extChildren.length; j++) {

        const tagName = extChildren[j].localName.toLowerCase();
        const value = parseFloat(extChildren[j].textContent);

        if (isNaN(value)) continue;

        if (tagName === "hr") {
            hrData.push(value);
        }

        if (tagName === "cad") {
            cadData.push(value);
        }

        if (tagName === "atemp") {
            tempData.push(value);
        }
        }
    }

    console.log("HR samples:", hrData.length);
    console.log("Cadence samples:", cadData.length);
    console.log("Temperature samples:", tempData.length);

    } catch (err) {
    console.error("Extension parsing error:", err);
    }


    // min max average

    function getAverage(arr) {
        if (arr.length === 0) return null;
        let total = 0;
        for (let i = 0; i < arr.length; i++) {
            total += arr[i];
        }
        return total / arr.length;
    }

    function getMin(arr) {
        if (arr.length === 0) return null;
        let minValue = arr[0];
        for (let i = 1; i < arr.length; i++) {
            if (arr[i] < minValue) {
                minValue = arr[i];
            }
        }
        return minValue;
    }

    function getMax(arr) {
        if (arr.length === 0) return null;
        let maxValue = arr[0];
        for (let i = 1; i < arr.length; i++) {
            if (arr[i] > maxValue) {
                maxValue = arr[i];
            }
        }
        return maxValue;
    }

    // Heartrate stats
    const avgHR = getAverage(hrData);
    const minHR = getMin(hrData);
    const maxHR = getMax(hrData);

    // Cadence stats
    const avgCad = getAverage(cadData);
    const maxCad = getMax(cadData);
    const minCad = getMin(cadData);
    const cadenceVar = (maxCad !== null && minCad !== null)
    ? maxCad - minCad
    : null;

    // Temperature stats
    const avgTemp = getAverage(tempData);
    const minTemp = getMin(tempData);
    const maxTemp = getMax(tempData);

    console.log("Avg HR:", avgHR);
    console.log("Avg Cad:", avgCad);
    console.log("Avg Temp:", avgTemp);

    // display in thr specialStats

    const specialStatsContainer = document.getElementById("specialStats");

    if (specialStatsContainer) {
    
    var html = '<h2 class="text-xl font-bold mb-2">Advanced Metrics</h2><ul class="list-disc pl-5 space-y-1">';

    // Heart Rate
    if (hrData.length > 0) {
        html += '\n        <li class="font-bold">Heart Rate (bpm)</li>';
        html += '\n        <ul class="list-disc pl-5 space-y-1">';
        html += '\n            <li>Average: ' + avgHR.toFixed(1) + '</li>';
        html += '\n            <li>Max: ' + maxHR + '</li>';
        html += '\n            <li>Min: ' + minHR + '</li>';
        html += '\n        </ul>';
    }

    // Cadence
    if (cadData.length > 0) {
        html += '\n        <li class="font-bold">Cadence (spm)</li>';
        html += '\n        <ul class="list-disc pl-5 space-y-1">';
        html += '\n            <li>Average: ' + avgCad.toFixed(1) + '</li>';
        html += '\n            <li>Max: ' + maxCad + '</li>';
        html += '\n            <li>Variability: ' + cadenceVar.toFixed(1) + '</li>';
        html += '\n        </ul>';
    }

    // Temperature
    if (tempData.length > 0) {
        html += '\n        <li class="font-bold">Temperature (°C)</li>';
        html += '\n        <ul class="list-disc pl-5 space-y-1">';
        html += '\n            <li>Average: ' + avgTemp.toFixed(1) + '</li>';
        html += '\n            <li>Max: ' + maxTemp + '</li>';
        html += '\n            <li>Min: ' + minTemp + '</li>';
        html += '\n        </ul>';
    }

    html += '</ul>';

    specialStatsContainer.innerHTML = html;
    }






    const gpxBlob = new Blob([rawGpx], { type: "text/xml" });
    const gpxURL = URL.createObjectURL(gpxBlob);

    // load GPX into the map and show details

    new L.GPX(gpxURL, {
    async: true,
    marker_options: {
        startIconUrl: "Content/start.svg",
        endIconUrl: "Content/end.svg",
        shadowUrl: null
    }
    }).on("loaded", function(e) {

    map.fitBounds(e.target.getBounds());

    // containers for Stats

    const stats1Container = document.getElementById("Stats1");
    const stats2Container = document.getElementById("Stats2");

    // Stats

    const distance = (e.target.get_distance() / 1000).toFixed(2);

    const elevationGain = e.target.get_elevation_gain().toFixed(0);

    const startTimeRaw = e.target.get_start_time();

    const endTimeRaw = e.target.get_end_time();

    const startTime = startTimeRaw
    ? new Date(startTimeRaw).toLocaleString()
    : "N/A";

    const endTime = endTimeRaw
    ? new Date(endTimeRaw).toLocaleString()
    : "N/A";

    let durationSeconds = 0;
    if (startTimeRaw && endTimeRaw) {
      durationSeconds = (endTimeRaw - startTimeRaw) / 1000;
    }

    // More stats from track points

    const track = e.target.getLayers()[0].getLayers()[0];
    const points = track.getLatLngs();

    let maxSpeed = 0;
    let minSpeed = Infinity;
    let movingTime = 0;
    let stoppedTime = 0;

    let maxEle = -Infinity;
    let minEle = Infinity;

    let speedSamples = [];

    for (let i = 1; i < points.length; i++) {

      const p1 = points[i - 1];
      const p2 = points[i];

      if (!p1.meta || !p1.meta.time || !p2.meta || !p2.meta.time) continue;

      const t1 = new Date(p1.meta.time).getTime();
      const t2 = new Date(p2.meta.time).getTime();
      const dt = (t2 - t1) / 1000;

      if (dt <= 0) continue;

      const d = map.distance(p1, p2); // meters
      const speed = (d / dt) * 3.6;   // km/h

      speedSamples.push(speed);

      maxSpeed = Math.max(maxSpeed, speed);
      minSpeed = Math.min(minSpeed, speed);

      if (speed > 1) {
        movingTime += dt;
      } else {
        stoppedTime += dt;
      }

      if (p2.meta && p2.meta.ele !== undefined) {
        maxEle = Math.max(maxEle, p2.meta.ele);
        minEle = Math.min(minEle, p2.meta.ele);
      }
    }

    // derived values using above

    let avgSpeed = 0;
    if (speedSamples.length > 0) {
        let totalSpeed = 0;
        for (let i = 0; i < speedSamples.length; i++) {
            totalSpeed += speedSamples[i];
        }
        avgSpeed = (totalSpeed / speedSamples.length).toFixed(2);
    }

    let avgPace = 0;
    if (avgSpeed > 0) {
        avgPace = (60 / avgSpeed).toFixed(2);
    }

    const bestPace =
    maxSpeed > 0
    ? (60 / maxSpeed).toFixed(2)
    : 0;

    const elevationRange =
    maxEle !== -Infinity && minEle !== Infinity
    ? (maxEle - minEle).toFixed(0)
    : 0;



    // DISPLAY

    stats1Container.innerHTML = '' +
        '<h2 class="text-xl font-bold mb-2">Your Session Statistics</h2>' +
        '<ul class="list-disc pl-5 space-y-1">' +
            '<li><strong>Total Distance:</strong> ' + distance + ' km</li>' +
            '<li><strong>Distance per Hour:</strong> ' + avgSpeed + ' km</li>' +
            '<li style="list-style-type:none;">&nbsp;</li>' +
            '<li><strong>Duration:</strong> ' + (durationSeconds / 60).toFixed(1) + ' min</li>' +
            '<li><strong>Start Time:</strong> ' + startTime + '</li>' +
            '<li><strong>End Time:</strong> ' + endTime + '</li>' +
            '<li><strong>Moving Time:</strong> ' + (movingTime / 60).toFixed(1) + ' min</li>' +
            '<li><strong>Stopped Time:</strong> ' + (stoppedTime / 60).toFixed(1) + ' min</li>' +
        '</ul>';

    stats2Container.innerHTML = '' +
        '<h2 class="text-xl font-bold mb-2">Your Session Statistics</h2>' +
        '<ul class="list-disc pl-5 space-y-1">' +
            '<li><strong>Elevation Gain:</strong> ' + elevationGain + ' m</li>' +
            '<li><strong>Max Elevation:</strong> ' + maxEle.toFixed(0) + ' m</li>' +
            '<li><strong>Min Elevation:</strong> ' + minEle.toFixed(0) + ' m</li>' +
            '<li><strong>Elevation Range:</strong> ' + elevationRange + ' m</li>' +
            '<li style="list-style-type:none;">&nbsp;</li>' +
            '<li><strong>Avg Speed:</strong> ' + avgSpeed + ' km/h</li>' +
            '<li><strong>Max Speed:</strong> ' + maxSpeed.toFixed(2) + ' km/h</li>' +
            '<li><strong>Min Speed:</strong> ' + minSpeed.toFixed(2) + ' km/h</li>' +
            '<li style="list-style-type:none;">&nbsp;</li>' +
            '<li><strong>Avg Pace:</strong> ' + avgPace + ' min/km</li>' +
            '<li><strong>Best Pace:</strong> ' + bestPace + ' min/km</li>' +
        '</ul>';


    //elevation chart
    const elevationData = [];
    for (let i = 0; i < points.length; i++) {
        if (points[i].meta && points[i].meta.ele !== undefined) {
            elevationData.push(points[i].meta.ele);
        }
    }

    // x-axis labels are just the point index
    const elevationLabels = [];
    for (let i = 0; i < points.length; i++) {
        elevationLabels.push(i);
    }

    // Create Chart.js chart in the first slide
    const ctx = document.getElementById("elevationChart").getContext("2d");

    new Chart(ctx, {
        type: "line",
        data: {
            labels: elevationLabels,
            datasets: [{
                label: "Elevation (m)",
                data: elevationData,
                borderColor: "#3B82F6",
                backgroundColor: "rgba(59, 130, 246, 0.2)",
                tension: 0.3,
                fill: true,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false }, title: { display: true, text: "Elevation Gain over time" } },
            scales: {
                x: { title: { display: true, text: "Time" } },
                y: { title: { display: true, text: "Meters" } }
            }
        }
    });

    //timezonechart
    const zones = [
        { name: "0-6", minSpeed: 0, maxSpeed: 6, time: 0 },
        { name: "6-10", minSpeed: 6, maxSpeed: 10, time: 0 },
        { name: "10-14", minSpeed: 10, maxSpeed: 14, time: 0 },
        { name: "14-18", minSpeed: 14, maxSpeed: 18, time: 0 },
        { name: "18-30", minSpeed: 18, maxSpeed: 30, time: 0 }
    ];

    // Calculate time spent in each zone
    for (let i = 1; i < points.length; i++) {
        const p1 = points[i - 1];
        const p2 = points[i];
        if (!p1.meta || !p1.meta.time || !p2.meta || !p2.meta.time) continue;
        
        const t1 = new Date(p1.meta.time).getTime();
        const t2 = new Date(p2.meta.time).getTime();
        const dt = (t2 - t1) / 1000; // seconds
        if (dt <= 0) continue;

        const dist = map.distance(p1, p2);
        const speed = (dist / dt) * 3.6; // km/h

        let matchedZone = null;
        for (let j = 0; j < zones.length; j++) {
            if (speed >= zones[j].minSpeed && speed < zones[j].maxSpeed) {
                matchedZone = zones[j];
                break;
            }
        }

        if (matchedZone) {
            matchedZone.time += dt / 60; // minutes
        }
    }

    const zoneLabels = [];
    const zoneTimes = [];
    for (let i = 0; i < zones.length; i++) {
        zoneLabels.push(zones[i].name);
        zoneTimes.push(zones[i].time.toFixed(1));
    }

    // Chart
    const ctxZones = document.getElementById("timeZoneChart").getContext("2d");
    new Chart(ctxZones, {
        type: "bar",
        data: {
            labels: zoneLabels,
            datasets: [{
                label: "Time in Zone (min)",
                data: zoneTimes,
                backgroundColor: "rgba(16, 185, 129, 0.6)",
                borderColor: "#10B981",
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false }, title: { display: true, text: "Time in Zone" } },
            scales: {
                y: { title: { display: true, text: "Time in Minutes" } },
                x: { title: { display: true, text: "Speed km/h" } }
            }
        }
    });


    //speed distance chart 
    const speedData = [];
    const distanceData = [];
    let cumDistance = 0;

    for (let i = 1; i < points.length; i++) {
        const p1 = points[i - 1];
        const p2 = points[i];
        const dist = map.distance(p1, p2); // meters
        cumDistance += dist / 1000; // km

        const t1 = new Date(p1.meta.time).getTime();
        const t2 = new Date(p2.meta.time).getTime();
        const dt = (t2 - t1) / 1000; // seconds
        if (dt <= 0) continue;

        const speed = (dist / dt) * 3.6; // km/h
        distanceData.push(cumDistance.toFixed(2));
        speedData.push(speed.toFixed(2));
    }

    const ctxSpeed = document.getElementById("speedDistanceChart").getContext("2d");
    new Chart(ctxSpeed, {
        type: "line",
        data: {
            labels: distanceData,
            datasets: [{
                label: "Speed (km/h)",
                data: speedData,
                borderColor: "#3B82F6",
                backgroundColor: "rgba(59, 130, 246, 0.2)",
                fill: true,
                tension: 0.3,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false }, title: { display: true, text: "Speed vs Distance" } },
            scales: {
                x: { title: { display: true, text: "Distance (km)" } },
                y: { title: { display: true, text: "Speed (km/h)" } }
            }
        }
    });

    



    //pace chart
    const paceData = [];

    for (let i = 0; i < speedData.length; i++) {
        const speed = parseFloat(speedData[i]);
        paceData.push(speed > 0 ? (60 / speed).toFixed(2) : 0);
    }

    const ctxPace = document.getElementById("paceChart").getContext("2d");
    new Chart(ctxPace, {
        type: "line",
        data: {
            labels: distanceData,
            datasets: [{
                label: "Pace (min/km)",
                data: paceData,
                borderColor: "#F59E0B",
                backgroundColor: "rgba(245, 158, 11, 0.2)",
                fill: true,
                tension: 0.3,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false }, title: { display: true, text: "Pace Chart" } },
            scales: {
                x: { title: { display: true, text: "Distance (km)" } },
                y: { title: { display: true, text: "Pace (min/km)" } }
            }
        }
    });





    // Advanced charts

    // heartrate time

    if (hrData.length > 0) {

        const hrTimeLabels = [];
        const hrValues = [];

        let hrIndex = 0;

        for (let i = 0; i < points.length && hrIndex < hrData.length; i++) {

            if (points[i].meta && points[i].meta.time) {
                const time = new Date(points[i].meta.time);
                hrTimeLabels.push(time.toLocaleTimeString());
                hrValues.push(hrData[hrIndex]);
                hrIndex++;
            }
        }

        var hrChartElement = document.getElementById("heartrateChart");
        var ctxHR = null;
        if (hrChartElement) {
            ctxHR = hrChartElement.getContext("2d");
        }

        if (ctxHR) {
            new Chart(ctxHR, {
                type: "line",
                data: {
                    labels: hrTimeLabels,
                    datasets: [{
                        label: "Heart Rate (bpm)",
                        data: hrValues,
                        borderColor: "#EF4444",
                        backgroundColor: "rgba(239,68,68,0.2)",
                        tension: 0.3,
                        fill: true,
                        pointRadius: 0
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { display: false }, title: { display: true, text: "Heart Rate Over Time" } },
                    scales: {
                        x: { title: { display: true, text: "Time" } },
                        y: { title: { display: true, text: "Heart Rate (bpm)" } }
                    }
                }
            });
        }
    }



    // cadence 

    if (cadData.length > 0) {

        const cadenceDistance = [];
        const cadenceValues = [];

        let cumDist = 0;
        let cadIndex = 0;

        for (let i = 1; i < points.length && cadIndex < cadData.length; i++) {

            const dist = map.distance(points[i - 1], points[i]);
            cumDist += dist / 1000;

            cadenceDistance.push(cumDist.toFixed(2));
            cadenceValues.push(cadData[cadIndex]);

            cadIndex++;
        }

        var cadenceChartElement = document.getElementById("cadenceChart");
        var ctxCad = null;
        if (cadenceChartElement) {
            ctxCad = cadenceChartElement.getContext("2d");
        }

        if (ctxCad) {
            new Chart(ctxCad, {
                type: "line",
                data: {
                    labels: cadenceDistance,
                    datasets: [{
                        label: "Cadence (spm)",
                        data: cadenceValues,
                        borderColor: "#8B5CF6",
                        backgroundColor: "rgba(139,92,246,0.2)",
                        tension: 0.3,
                        fill: true,
                        pointRadius: 0
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { display: false }, title: { display: true, text: "Cadence vs Distance" } },
                    scales: {
                        x: { title: { display: true, text: "Distance (km)" } },
                        y: { title: { display: true, text: "Cadence (spm)" } }
                    }
                }
            });
        }
    }



    // temptime

    if (tempData.length > 0) {

        const tempTimeLabels = [];
        const tempValues = [];

        let tempIndex = 0;

        for (let i = 0; i < points.length && tempIndex < tempData.length; i++) {

if (points[i].meta && points[i].meta.time) {
                const time = new Date(points[i].meta.time);

                tempTimeLabels.push(time.toLocaleTimeString());
                tempValues.push(tempData[tempIndex]);

                tempIndex++;
            }
        }

        var tempChartElement = document.getElementById("tempChart");
        var ctxTemp = null;
        if (tempChartElement) {
            ctxTemp = tempChartElement.getContext("2d");
        }

        if (ctxTemp) {
            new Chart(ctxTemp, {
                type: "line",
                data: {
                    labels: tempTimeLabels,
                    datasets: [{
                        label: "Temperature (°C)",
                        data: tempValues,
                        borderColor: "#10B981",
                        backgroundColor: "rgba(16,185,129,0.2)",
                        tension: 0.3,
                        fill: true,
                        pointRadius: 0
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { display: false }, title: { display: true, text: "Temperature Over Time" } },
                    scales: {
                        x: { title: { display: true, text: "Time" } },
                        y: { title: { display: true, text: "Temperature °C" } }
                    }
                }
            });
        }
    }



    // moving and paused chart 

    var pieChartElement = document.getElementById("pieChart");
    var ctxPie = null;
    if (pieChartElement) {
        ctxPie = pieChartElement.getContext("2d");
    }

    if (ctxPie) {

        new Chart(ctxPie, {
            type: "pie",
            data: {
                labels: ["Moving Time", "Stopped Time"],
                datasets: [{
                    data: [
                        (movingTime / 60).toFixed(1),
                        (stoppedTime / 60).toFixed(1)
                    ],
                    backgroundColor: [
                        "#3B82F6",
                        "#EF4444"
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: "Moving vs Stopped Time"
                    }
                }
            }
        });

    }

    const advCharts = document.getElementById("advancedChartsContainer");
    if (advCharts) advCharts.style.display = "block";


        // Experimental Features 
    const experimentalBtn = document.getElementById("ExperimentalFeatures");
    const futureWorkSection = document.getElementById("FutureWorkSection");
    const feedbackDiv = document.getElementById("feedback");

    if (experimentalBtn && futureWorkSection && feedbackDiv) {
        experimentalBtn.addEventListener("click", function(e) {
            e.preventDefault();
            
            // toggle
            futureWorkSection.classList.remove("hidden");

            feedbackDiv.innerHTML = '<p class="text-gray-500 italic">AI is analyzing your session</p>';
            
            // groq API 
            const GROQ_API_KEY = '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';
                
            // prompt
            const prompt = `Analyze this data from the Dashboard and give feedback regarding the related data and make sure it is general fitness feedback, not overly personalised. (for example identify the data such as heart rate, state the data meaning, as in high low good bad, then state recomendations that are generalised and cna be found on a quick search) Distance: ${distance} km, Average Heart Rate: ${avgHR} bpm, Average Speed: ${avgSpeed} km/h, Elevation Gain: ${elevationGain} m. Keep it positive and simple.`;
            
            fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${GROQ_API_KEY}`
                },
                body: JSON.stringify({
                    model: "llama-3.3-70b-versatile",
                    messages: [{ role: "user", content: prompt }],
                    max_tokens: 150
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.error) {
                    feedbackDiv.innerHTML = `<p class="text-red-500">Error: ${data.error.message}</p>`;
                } else {
                    const reply = data.choices[0].message.content;
                    feedbackDiv.innerHTML = `<div class="prose"><p>${reply}</p></div>`;
                }
            })
            .catch(error => {
                feedbackDiv.innerHTML = `<p class="text-red-500">Network error: ${error.message}</p>`;
            });


            
        });
    }

    
  }).addTo(map);


    // Toggles advanced chasrts button/section

    const advancedCharts = document.getElementById("advancedCharts");
    const advancedChartsSection = document.getElementById("advancedChartsSection");

    if (advancedCharts && advancedChartsSection) {
        advancedCharts.addEventListener("click", function(e) {
            e.preventDefault();
            advancedChartsSection.classList.toggle("hidden");
        });
    }

    // Download PDF button

    const download = document.getElementById("downloadPdf");
    if (download) {
        download.addEventListener("click", function(e) {
            e.preventDefault();
            window.print();
        });
    }






});


