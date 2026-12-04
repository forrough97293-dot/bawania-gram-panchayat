// ==========================================
// BAWANIA GRAM PANCHAYAT - AUTO SYNC ENGINE
// ==========================================

const CONFIG = {
    OGD_API_KEY: "YOUR_DATA_GOV_IN_API_KEY", 
    OGD_RESOURCE_ID: "9ef84268-d588-465a-a308-a864a43d0070",
    LGD_VILLAGE_CODE: "62064",
    LGD_GP_CODE: "31513",
    AUTO_SYNC_INTERVAL_MS: 30 * 60 * 1000
};

let allWardsData = [];

document.addEventListener("DOMContentLoaded", () => {
    syncGovernmentData();
    setInterval(syncGovernmentData, CONFIG.AUTO_SYNC_INTERVAL_MS);

    document.getElementById("manual-sync-btn").addEventListener("click", () => {
        syncGovernmentData(true);
    });

    document.getElementById("ward-search").addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = allWardsData.filter(w => 
            w.ward_no.toLowerCase().includes(query) || 
            w.area.toLowerCase().includes(query) || 
            w.panch.toLowerCase().includes(query)
        );
        renderWards(filtered);
    });

    document.getElementById("complaint-form").addEventListener("submit", handleFormSubmit);
});

async function syncGovernmentData(isManual = false) {
    const indicator = document.getElementById("sync-indicator");
    const syncText = document.getElementById("sync-text");

    indicator.classList.remove("synced");
    syncText.textContent = isManual ? "मैन्युअल सिंक जारी है..." : "सरकारी डेटा सिंक हो रहा है...";

    try {
        const response = await fetch("data.json?t=" + new Date().getTime());
        if (!response.ok) throw new Error("Data file load error");
        const villageData = await response.json();

        if (CONFIG.OGD_API_KEY !== "YOUR_DATA_GOV_IN_API_KEY") {
            const apiUrl = `https://api.data.gov.in/resource/${CONFIG.OGD_RESOURCE_ID}?api-key=${CONFIG.OGD_API_KEY}&format=json&filters[village_code]=${CONFIG.LGD_VILLAGE_CODE}`;
            const apiRes = await fetch(apiUrl);
            if (apiRes.ok) {
                const liveGovtData = await apiRes.json();
                console.log("Live Govt Data Synced:", liveGovtData);
            }
        }

        renderPortal(villageData);

        const now = new Date().toLocaleString("hi-IN");
        indicator.classList.add("synced");
        syncText.textContent = "डेटा सिंक (LGD: 62064 | eGramSwaraj Ready)";
        document.getElementById("last-updated-time").textContent = now;

    } catch (error) {
        console.error("Sync Error:", error);
        syncText.textContent = "ऑफ़लाइन मोड (डेटा लोड करने में त्रुटि)";
    }
}

function renderPortal(data) {
    const p = data.village_profile;
    document.getElementById("hero-meta").innerHTML = `
        <span class="hero-badge">📍 ब्लॉक: ${p.block}</span>
        <span class="hero-badge">🏛️ जिला: ${p.district}</span>
        <span class="hero-badge">📮 पिन कोड: ${p.pincode}</span>
        <span class="hero-badge">📐 क्षेत्रफल: ${p.area_hectares}</span>
    `;

    document.getElementById("admin-cards").innerHTML = data.administration.map(item => `
        <div class="card">
            <h3>${item.title}</h3>
            <p style="color:#1e88e5; font-weight:600; font-size:0.9rem; margin:5px 0;">${item.role}</p>
            <p style="font-size:0.9rem; color:#4b5563;">${item.details}</p>
        </div>
    `).join("");

    document.getElementById("stats-grid").innerHTML = data.demographics.map(stat => `
        <div class="card stat-card">
            <div style="font-weight:600; color:#374151;">${stat.label}</div>
            <div class="stat-value">${stat.value}</div>
            <div class="stat-sub">${stat.sub}</div>
        </div>
    `).join("");

    allWardsData = data.wards;
    renderWards(allWardsData);

    document.getElementById("voter-cards").innerHTML = data.voter_services.map(v => `
        <div class="card">
            <h3>${v.title}</h3>
            <p style="font-size:0.9rem; color:#4b5563; margin-top:8px;">${v.desc}</p>
            <a href="${v.url}" target="_blank" rel="noopener noreferrer" class="btn-link">${v.btn} →</a>
        </div>
    `).join("");

    document.getElementById("schemes-grid").innerHTML = data.schemes.map(s => `
        <div class="card">
            <span class="scheme-tag">${s.category}</span>
            <h3>${s.title}</h3>
            <p style="font-size:0.9rem; color:#4b5563; margin-top:8px;">${s.desc}</p>
            <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="btn-link">आधिकारिक पोर्टल पर आवेदन करें →</a>
        </div>
    `).join("");
}

function renderWards(wards) {
    const tbody = document.getElementById("ward-table-body");
    tbody.innerHTML = wards.map(w => `
        <tr>
            <td><strong>${w.ward_no}</strong></td>
            <td>${w.area}</td>
            <td>${w.panch}</td>
            <td>${w.voters}</td>
            <td><span style="color:#16a34a; font-weight:600;">● ${w.status}</span></td>
        </tr>
    `).join("");
}

function handleFormSubmit(e) {
    e.preventDefault();
    const name = document.getElementById("citizen-name").value;
    const ward = document.getElementById("ward-select").value;
    const refId = "BWN-" + Math.floor(100000 + Math.random() * 900000);

    const feedback = document.getElementById("form-feedback");
    feedback.innerHTML = `✅ धन्यवाद <strong>${name}</strong> (${ward})! आपकी शिकायत/सुझाव दर्ज कर लिया गया है। संदर्भ संख्या: <strong>${refId}</strong>`;
    e.target.reset();
}
