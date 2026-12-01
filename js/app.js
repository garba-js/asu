// =====================================================================
// CONFIGURATION — UPDATE THESE VALUES FOR YOUR LIVE DEPLOYMENT
// =====================================================================
const ASU_CONFIG = {
    appsScriptWebAppUrl: "https://script.google.com/macros/s/AKfycbyQjHY0bvIFt5U77T9Xd55aa5xVS1_HJcnfcra8XGNVj4GuipitSw4IpD3zp-AWeaxN/exec", // Paste your Google Apps Script /exec URL here
    targetGoal: 5000,
    initialRegistered: 0,
    manualAdjustment: 0,
    categoryAdjustment: {
        secondary: 0,
        tertiary: 0,
        alumni: 0
    },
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
        alumni: 0,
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
        const res = await fetch(`${ASU_CONFIG.appsScriptWebAppUrl}?t=${Date.now()}`, { method: "GET", cache: "no-store" });
        const data = await res.json();
        if (typeof data.registered === "number") {
            state.baseRegistered = data.registered + (Number(ASU_CONFIG.manualAdjustment) || 0);
            state.sessionAdded = 0;
            if (data.byCategory) {
                const adj = ASU_CONFIG.categoryAdjustment || {};
                state.byCategory = {
                    secondary: Math.max(0, Number(data.byCategory.secondary || 0) + Number(adj.secondary || 0)),
                    tertiary: Math.max(0, Number(data.byCategory.tertiary || 0) + Number(adj.tertiary || 0)),
                    alumni: Math.max(0, Number(data.byCategory.alumni || 0) + Number(adj.alumni || 0))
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

    // Phone is optional for secondary school students only
    document.getElementById("phone-number").required = !isSec;
    document.getElementById("phone-label-suffix").textContent = isSec ? "(optional)" : "*";
    document.getElementById("phone-hint").classList.toggle("hidden", !isSec);

    const needsEmail = !isSec;
    document.getElementById("group-email").classList.toggle("hidden", !needsEmail);
    document.getElementById("email-address").required = needsEmail;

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
    const cat = state.activeCategory;

    const payload = {
        category: cat,
        fullName: document.getElementById("full-name").value.trim(),
        phone: document.getElementById("phone-number").value.trim(),
        gender: document.getElementById("gender-select").value,
        anagutaLineage: lineageEl ? lineageEl.value : "",
        schoolName: document.getElementById("school-name").value.trim(),
        email: cat !== "secondary" ? document.getElementById("email-address").value.trim().toLowerCase() : "",
        classOrStage: cat === "secondary" ? document.getElementById("secondary-class").value : "",
        level: cat === "tertiary" ? document.getElementById("tertiary-level").value : "",
        courseOfStudy: cat === "tertiary" ? document.getElementById("tertiary-course").value.trim() : "",
        qualification: cat === "alumni" ? document.getElementById("alumni-qualification").value.trim() : "",
        graduationYear: cat === "alumni" ? document.getElementById("alumni-grad-year").value.trim() : ""
    };

    const missingLineage = lineageEl && !payload.anagutaLineage;
    const phoneRequired = cat !== "secondary";
    if (!payload.fullName || (phoneRequired && !payload.phone) || !payload.gender || missingLineage || !payload.schoolName) {
        errorEl.textContent = "Please fill in all required fields.";
        errorEl.classList.remove("hidden");
        return;
    }

    if (payload.phone && payload.phone.replace(/\D/g, "").length < 10) {
        errorEl.textContent = phoneRequired
            ? "Please enter a valid phone number."
            : "Please enter a valid phone number, or leave it blank.";
        errorEl.classList.remove("hidden");
        return;
    }

    if (cat !== "secondary" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
        errorEl.textContent = "Please enter a valid email address.";
        errorEl.classList.remove("hidden");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Checking & Sending...";

    try {
        if (!ASU_CONFIG.appsScriptWebAppUrl) throw new Error("No Apps Script URL configured");

        // No "no-cors": we need to READ the server's answer
        const res = await fetch(ASU_CONFIG.appsScriptWebAppUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
        });
        const raw = await res.text();
        let result;
        try { result = JSON.parse(raw); }
        catch (parseErr) {
            console.error("Server did not return JSON:", raw.slice(0, 300));
            throw new Error("Server returned an unexpected reply (redeploy the Apps Script as a New version, access: Anyone)");
        }

        if (result.duplicate) {
            const where = result.foundIn ? ` (found in ${result.foundIn} list)` : "";
            const msg = `${payload.fullName} is already registered${where}.`;
            errorEl.textContent = msg;
            errorEl.classList.remove("hidden");
            showToast(msg);
            return; // nothing added, form stays filled
        }
        if (!result.ok) throw new Error(result.error || "Server rejected the entry");

        // Optimistic bump (only for a genuinely new student), then true sync
        state.sessionAdded += 1;
        state.byCategory[cat] = (state.byCategory[cat] || 0) + 1;
        renderProgress();

        document.getElementById("success-heading").textContent = `${payload.fullName} Registered`;
        document.getElementById("success-detail").textContent =
            `${payload.schoolName} registration saved.`;
        const idBox = document.getElementById("success-id-box");
        if (result.studentId) {
            document.getElementById("success-id").textContent = result.studentId;
            idBox.classList.remove("hidden");
        } else {
            idBox.classList.add("hidden");
        }

        document.getElementById("census-entry-form").reset();
        switchFormCategory(cat);
        showSuccessView(true);
        showToast("Submitted. Updating live count...");

        setTimeout(() => syncProgressFromSheet(true), 1500);
    } catch (err) {
        console.error("Submit error:", err);
        errorEl.textContent = `Could not send submission: ${err.message || "unknown error"}`;
        errorEl.classList.remove("hidden");
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = "<span>Submit Registration</span>";
    }
}

// =====================================================================
// SHARE & COPY LINK ACTIONS
// =====================================================================
function shareOnWhatsApp() {
    const portalUrl = window.location.href;
    const message =
        "Every name on this record is a story that matters.\n\n" +
        "Register on the Anaguta Student Union (ASU) Project Count Us portal in under 2 minutes so you are counted and connected:\n" +
        portalUrl;

    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
}

async function copyPortalLink() {
    const portalUrl = window.location.href;
    try {
        await navigator.clipboard.writeText(portalUrl);
        showToast("Portal link copied!");
    } catch (err) {
        const tempInput = document.createElement("input");
        tempInput.value = portalUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
        showToast("Portal link copied!");
    }
}

// =====================================================================
// MOBILE MENU
// =====================================================================
function setMobileMenu(open) {
    const drawer = document.getElementById("mobile-drawer");
    const toggle = document.getElementById("mobile-toggle");
    if (!drawer || !toggle) return;
    drawer.classList.toggle("hidden", !open);
    document.getElementById("icon-open").classList.toggle("hidden", open);
    document.getElementById("icon-close").classList.toggle("hidden", !open);
    toggle.setAttribute("aria-expanded", String(open));
}
function closeMobileMenu() { setMobileMenu(false); }
function toggleMobileMenu() {
    const drawer = document.getElementById("mobile-drawer");
    setMobileMenu(drawer.classList.contains("hidden"));
}

// =====================================================================
// FAQ ACCORDION
// =====================================================================
function toggleFaq(btn) {
    const item = btn.closest(".faq-item");
    const willOpen = !item.classList.contains("open");

    // one open at a time
    document.querySelectorAll(".faq-item.open").forEach((other) => {
        if (other !== item) setFaqState(other, false);
    });
    setFaqState(item, willOpen);
}
function setFaqState(item, open) {
    item.classList.toggle("open", open);
    item.querySelector(".faq-answer").classList.toggle("hidden", !open);
    item.querySelector("button").setAttribute("aria-expanded", String(open));
}

// =====================================================================
// "WHICH FORM FITS ME?" WIZARD
// =====================================================================
const WIZARD_RESULTS = {
    secondary: {
        title: "Secondary School Census Form",
        desc: "For students in JSS 1 to SS 3, SS3 graduates awaiting admission, or anyone registering a younger sibling."
    },
    tertiary: {
        title: "Tertiary Student Census Form",
        desc: "For students currently in a university, polytechnic, college of education, nursing school, or postgraduate programme."
    },
    alumni: {
        title: "Alumni & Graduates Census Form",
        desc: "For graduates, NYSC members, and working professionals who have completed a degree, diploma, or certificate."
    }
};

function openWizardModal() {
    resetWizard();
    const m = document.getElementById("wizard-modal");
    m.classList.remove("hidden");
    m.classList.add("flex");
    document.body.style.overflow = "hidden";
}
function closeWizardModal() {
    const m = document.getElementById("wizard-modal");
    m.classList.add("hidden");
    m.classList.remove("flex");
    document.body.style.overflow = "";
}
function resetWizard() {
    document.getElementById("wizard-step-1").classList.remove("hidden");
    document.getElementById("wizard-step-2").classList.add("hidden");
}
function selectWizardMatch(category) {
    const r = WIZARD_RESULTS[category];
    document.getElementById("wiz-result-title").textContent = r.title;
    document.getElementById("wiz-result-desc").textContent = r.desc;
    document.getElementById("wiz-open-form-btn").onclick = () => {
        closeWizardModal();
        openFormModal(category);
    };
    document.getElementById("wizard-step-1").classList.add("hidden");
    document.getElementById("wizard-step-2").classList.remove("hidden");
}

// =====================================================================
// TOAST + STARTUP
// =====================================================================
let toastTimer;
function showToast(message) {
    const toast = document.getElementById("toast");
    const msg = document.getElementById("toast-message");
    if (!toast || !msg) return;
    msg.textContent = message;
    toast.classList.remove("hidden");
    toast.classList.add("flex");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.add("hidden");
        toast.classList.remove("flex");
    }, 3500);
}

document.addEventListener("DOMContentLoaded", () => {
    // Coordinator WhatsApp link comes from ASU_CONFIG
    const waLink = document.getElementById("coordinator-wa-link");
    if (waLink && ASU_CONFIG.coordinatorWhatsApp) waLink.href = ASU_CONFIG.coordinatorWhatsApp;

    // Mobile menu
    const toggle = document.getElementById("mobile-toggle");
    if (toggle) toggle.addEventListener("click", toggleMobileMenu);
    document.querySelectorAll(".mobile-link").forEach((a) => a.addEventListener("click", closeMobileMenu));
    window.addEventListener("resize", () => { if (window.innerWidth >= 1024) closeMobileMenu(); });

    // Close modals on Escape or backdrop click
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        closeFormModal();
        closeWizardModal();
        closeMobileMenu();
    });
    [["census-form-modal", closeFormModal], ["wizard-modal", closeWizardModal]].forEach(([id, close]) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", (e) => { if (e.target === el) close(); });
    });

    renderProgress();
    syncProgressFromSheet(true);
    setInterval(() => syncProgressFromSheet(true), 60000);
});