// =====================================================================
// CONFIGURATION — UPDATE THESE VALUES FOR YOUR LIVE DEPLOYMENT
// =====================================================================
const ASU_CONFIG = {
    appsScriptWebAppUrl: "https://script.google.com/macros/s/AKfycbzl6cOBi-LwdKHMgAsAObpU-RsrKgCO9Gs3GP9UVkcNXbVFHxWXSOFST7hc4k71U2Ha/exec", // Paste your Google Apps Script /exec URL here
    targetGoal: 2500,
    initialRegistered: 0,
    coordinatorWhatsApp: "https://wa.me/2348000000000",
    portalUrl: window.location.href
};

const FORM_META = {
    secondary: {
        badge: "Category 01 • Secondary School",
        title: "Secondary School Census Form",
        schoolLabel: "School Name *",
        schoolPlaceholder: "Type your secondary school name",
        successText: "Secondary school registration sent."
    },
    tertiary: {
        badge: "Category 02 • Higher Institution",
        title: "Tertiary Student Census Form",
        schoolLabel: "Institution Name *",
        schoolPlaceholder: "Type your university, polytechnic, or college name",
        successText: "Tertiary student registration sent."
    },
    alumni: {
        badge: "Category 03 • Alumni & Graduates",
        title: "Alumni & Graduates Census Form",
        schoolLabel: "Institution Graduated From *",
        schoolPlaceholder: "Type your school or institution name",
        successText: "Alumni registration sent."
    }
};

// Keep only non-sensitive aggregate/session counts in memory (no student PII stored)
const state = {
    activeCategory: "secondary",
    baseRegistered: ASU_CONFIG.initialRegistered,
    sessionAdded: 0,
    byCategory: {
        secondary: 0,
        tertiary: 0,
        alumni: 0
    }
};

// =====================================================================
// LIVE TARGET & REGISTERED COUNTER RENDERING
// =====================================================================
function renderProgress() {
    const target = Math.max(1, Number(ASU_CONFIG.targetGoal) || 2500);
    const registered = Math.max(0, Number(state.baseRegistered) + Number(state.sessionAdded));
    const remaining = Math.max(0, target - registered);
    const pct = Math.min(100, (registered / target) * 100);
    const formattedPct = pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1);

    document.getElementById("target-goal-value").textContent = target.toLocaleString();
    document.getElementById("registered-count-value").textContent = registered.toLocaleString();
    document.getElementById("remaining-count-value").textContent = remaining.toLocaleString();
    document.getElementById("progress-percent-text").textContent = `${formattedPct}% of target reached`;
    document.getElementById("session-added-text").textContent = `${state.sessionAdded} added in this session`;
    document.getElementById("progress-bar-fill").style.width = `${pct}%`;

    const secEl = document.getElementById("count-secondary-value");
    const terEl = document.getElementById("count-tertiary-value");
    const aluEl = document.getElementById("count-alumni-value");

    if (secEl) secEl.textContent = Number(state.byCategory.secondary || 0).toLocaleString();
    if (terEl) terEl.textContent = Number(state.byCategory.tertiary || 0).toLocaleString();
    if (aluEl) aluEl.textContent = Number(state.byCategory.alumni || 0).toLocaleString();
}

async function syncProgressFromSheet(silent = false) {
    const label = document.getElementById("sync-status-label");
    if (!ASU_CONFIG.appsScriptWebAppUrl) {
        if (label) label.textContent = "Demo mode (set appsScriptWebAppUrl)";
        if (!silent) showToast("Add your Apps Script URL in ASU_CONFIG to pull live sheet totals.");
        return;
    }

    try {
        if (label) label.textContent = "Syncing...";
        const res = await fetch(ASU_CONFIG.appsScriptWebAppUrl, { method: "GET" });
        const data = await res.json();
        if (typeof data.registered === "number") {
            state.baseRegistered = data.registered;
            state.sessionAdded = 0;
            if (data.byCategory) {
                state.byCategory = {
                    secondary: Number(data.byCategory.secondary || 0),
                    tertiary: Number(data.byCategory.tertiary || 0),
                    alumni: Number(data.byCategory.alumni || 0)
                };
            }
            renderProgress();
            if (label) label.textContent = "Synced with Google Sheet";
            if (!silent) showToast("Live registered count updated.");
        }
    } catch (err) {
        if (label) label.textContent = "Sync check failed";
        if (!silent) showToast("Could not reach Apps Script URL. Check deployment access.");
    }
}

async function checkIfAlreadyRegistered(payload) {
    if (!ASU_CONFIG.appsScriptWebAppUrl) return false;

    try {
        const url = new URL(ASU_CONFIG.appsScriptWebAppUrl);
        url.searchParams.set("action", "check");
        url.searchParams.set("category", payload.category);
        url.searchParams.set("name", payload.fullName);
        url.searchParams.set("phone", payload.phone);
        url.searchParams.set("school", payload.schoolName);

        const res = await fetch(url.toString(), { method: "GET" });
        if (!res.ok) return false;
        const result = await res.json();
        return Boolean(result && result.exists);
    } catch (err) {
        return false;
    }
}

// =====================================================================
// POP-UP FORM MODAL CONTROLS (HIDDEN UNTIL CLICKED)
// =====================================================================
function openFormModal(category = "secondary") {
    switchFormCategory(category);
    showSuccessView(false);
    const modal = document.getElementById("census-form-modal");
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
}

function closeFormModal() {
    const modal = document.getElementById("census-form-modal");
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "";
}

function switchFormCategory(category) {
    state.activeCategory = FORM_META[category] ? category : "secondary";
    const meta = FORM_META[state.activeCategory];

    document.getElementById("form-modal-badge").textContent = meta.badge;
    document.getElementById("form-modal-title").textContent = meta.title;
    document.getElementById("school-input-label").textContent = meta.schoolLabel;
    document.getElementById("school-name").placeholder = meta.schoolPlaceholder;

    document.querySelectorAll(".form-tab-btn").forEach((btn) => {
        const isSelected = btn.dataset.formTab === state.activeCategory;
        btn.classList.toggle("bg-white", isSelected);
        btn.classList.toggle("text-asu-green", isSelected);
        btn.classList.toggle("shadow-2xs", isSelected);
        btn.classList.toggle("text-slate-600", !isSelected);
    });

    const isSec = state.activeCategory === "secondary";
    const isTer = state.activeCategory === "tertiary";
    const isAlu = state.activeCategory === "alumni";

    document.getElementById("group-secondary").classList.toggle("hidden", !isSec);
    document.getElementById("group-tertiary").classList.toggle("hidden", !isTer);
    document.getElementById("group-alumni").classList.toggle("hidden", !isAlu);

    document.getElementById("secondary-class").required = isSec;
    document.getElementById("tertiary-level").required = isTer;
    document.getElementById("tertiary-course").required = isTer;
    document.getElementById("alumni-qualification").required = isAlu;
    document.getElementById("alumni-grad-year").required = isAlu;

    document.getElementById("form-error-msg").classList.add("hidden");
}

function showSuccessView(show) {
    document.getElementById("census-entry-form").classList.toggle("hidden", show);
    document.getElementById("form-success-view").classList.toggle("hidden", !show);
}

function resetCurrentFormForAnother() {
    document.getElementById("census-entry-form").reset();
    switchFormCategory(state.activeCategory);
    showSuccessView(false);
}

async function submitCensusForm(event) {
    event.preventDefault();
    const errorEl = document.getElementById("form-error-msg");
    const submitBtn = document.getElementById("submit-form-btn");
    errorEl.classList.add("hidden");

    const lineageEl = document.getElementById("lineage-select");
    const anagutaLineage = lineageEl ? lineageEl.value : "";

    const payload = {
        category: state.activeCategory,
        fullName: document.getElementById("full-name").value.trim(),
        phone: document.getElementById("phone-number").value.trim(),
        gender: document.getElementById("gender-select").value,
        anagutaLineage: anagutaLineage,
        schoolName: document.getElementById("school-name").value.trim(),
        classOrStage: state.activeCategory === "secondary" ? document.getElementById("secondary-class").value : "",
        level: state.activeCategory === "tertiary" ? document.getElementById("tertiary-level").value : "",
        courseOfStudy: state.activeCategory === "tertiary" ? document.getElementById("tertiary-course").value.trim() : "",
        qualification: state.activeCategory === "alumni" ? document.getElementById("alumni-qualification").value.trim() : "",
        graduationYear: state.activeCategory === "alumni" ? document.getElementById("alumni-grad-year").value.trim() : ""
    };

    const missingLineage = lineageEl && !payload.anagutaLineage;

    if (!payload.fullName || !payload.phone || !payload.gender || missingLineage || !payload.schoolName) {
        errorEl.textContent = "Please fill in all required fields.";
        errorEl.classList.remove("hidden");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Checking & Sending...";

    try {
        const alreadyRegistered = await checkIfAlreadyRegistered(payload);
        if (alreadyRegistered) {
            const msg = `"${payload.fullName}" is already registered.`;
            errorEl.textContent = msg;
            errorEl.classList.remove("hidden");
            showToast(msg);
            return;
        }

        if (ASU_CONFIG.appsScriptWebAppUrl) {
            await fetch(ASU_CONFIG.appsScriptWebAppUrl, {
                method: "POST",
                mode: "no-cors",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify(payload)
            });
        }

        const meta = FORM_META[state.activeCategory];
        document.getElementById("success-heading").textContent = `${payload.fullName} Submitted`;
        document.getElementById("success-detail").textContent =
            `Checking live sheet count for ${payload.schoolName}...`;

        document.getElementById("census-entry-form").reset();
        switchFormCategory(state.activeCategory);
        showSuccessView(true);
        showToast("Submitted—updating live count...");

        setTimeout(() => {
            syncProgressFromSheet(true);
        }, 1500);
    } catch (err) {
        errorEl.textContent = "Could not send submission. Please check your connection and try again.";
        errorEl.classList.remove("hidden");
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = "<span>Submit Registration</span>";
    }
}