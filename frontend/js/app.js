// Global State variables
let currentSessionId = null;
let charts = {};

// On Initial Load
document.addEventListener("DOMContentLoaded", () => {
    const path = window.location.pathname;
    if (path === "/" || path === "/index.html") {
        checkLoggedIn();
    } else if (path === "/dashboard" || path === "/dashboard.html") {
        verifySession();
    }
});

// Check if user has active session (for index page)
async function checkLoggedIn() {
    try {
        const res = await fetch("/api/me");
        if (res.ok) {
            window.location.href = "/dashboard";
        }
    } catch (e) {
        // Not logged in, stay on index.html
    }
}

// Session Validation (for dashboard page)
async function verifySession() {
    try {
        const res = await fetch("/api/me");
        if (!res.ok) {
            window.location.href = "/";
            return;
        }
        const user = await res.json();
        
        // Display email in sidebar
        const emailEl = document.getElementById("user-email-display");
        if (emailEl) {
            emailEl.textContent = user.email;
        }

        // Initialize dashboard parameters
        refreshAllData();
        loadChatSessions();
    } catch (e) {
        window.location.href = "/";
    }
}

// Centrally refresh all dashboard data feeds
function refreshAllData() {
    loadDashboardStats();
    loadDocumentsInventory();
    loadFinancialMetrics();
    loadQueryHistory();
}

/* Authentication Page Handlers */
function toggleAuthMode(mode) {
    const loginTab = document.getElementById("login-tab");
    const registerTab = document.getElementById("register-tab");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    if (mode === "login") {
        loginTab.classList.add("active");
        registerTab.classList.remove("active");
        loginForm.classList.add("active-form");
        registerForm.classList.remove("active-form");
    } else {
        loginTab.classList.remove("active");
        registerTab.classList.add("active");
        loginForm.classList.remove("active-form");
        registerForm.classList.add("active-form");
    }
    
    // Clear message overlays
    hideAuthAlerts();
}

function hideAuthAlerts() {
    const errorEl = document.getElementById("auth-error-msg");
    const successEl = document.getElementById("auth-success-msg");
    if (errorEl) errorEl.style.display = "none";
    if (successEl) successEl.style.display = "none";
}

async function handleLogin(e) {
    e.preventDefault();
    hideAuthAlerts();
    
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    
    const errorEl = document.getElementById("auth-error-msg");
    
    try {
        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        
        const data = await res.json();
        
        if (res.ok) {
            window.location.href = "/dashboard";
        } else {
            errorEl.textContent = data.detail || "Login failed. Verify credentials.";
            errorEl.style.display = "block";
        }
    } catch (err) {
        errorEl.textContent = "Network error. Server is unreachable.";
        errorEl.style.display = "block";
    }
}

async function handleRegister(e) {
    e.preventDefault();
    hideAuthAlerts();
    
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    
    const errorEl = document.getElementById("auth-error-msg");
    const successEl = document.getElementById("auth-success-msg");
    
    try {
        const res = await fetch("/api/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });
        
        const data = await res.json();
        
        if (res.ok) {
            successEl.textContent = "Registration successful! You can now log in.";
            successEl.style.display = "block";
            toggleAuthMode("login");
        } else {
            errorEl.textContent = data.detail || "Registration failed.";
            errorEl.style.display = "block";
        }
    } catch (err) {
        errorEl.textContent = "Network error occurred.";
        errorEl.style.display = "block";
    }
}

async function handleLogout() {
    try {
        await fetch("/api/logout", { method: "POST" });
        // Complete page reload redirect clears auth memory caches
        window.location.href = "/";
    } catch (e) {
        window.location.href = "/";
    }
}

/* Sidebar Toggle & Section Routing */
function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    if (sidebar) {
        sidebar.classList.toggle("active");
    }
}

function switchSection(sectionId) {
    // Hide all sections
    const sections = document.querySelectorAll(".content-section");
    sections.forEach(s => s.classList.remove("active-section"));

    // Show selected section
    const targetSection = document.getElementById(`${sectionId}-section`);
    if (targetSection) {
        targetSection.classList.add("active-section");
    }

    // Toggle active menu button
    const menuItems = document.querySelectorAll(".menu-item");
    menuItems.forEach(item => {
        item.classList.remove("active");
        // Simple comparison mapping
        if (item.getAttribute("onclick").includes(sectionId)) {
            item.classList.add("active");
        }
    });

    // Update Top Title Bar
    const titleEl = document.getElementById("section-title");
    if (titleEl) {
        const titles = {
            "overview": "Dashboard Overview",
            "upload": "Document Upload & Processing",
            "chat": "AI Chat Assistant",
            "portfolio": "Portfolio & Advisory Recommendation",
            "metrics": "Corporate Financial Metrics",
            "history": "Structured Query Router History"
        };
        titleEl.textContent = titles[sectionId] || "Dashboard";
    }

    // Load metrics refresh on views
    if (sectionId === "overview") {
        loadDashboardStats();
    } else if (sectionId === "upload") {
        loadDocumentsInventory();
    } else if (sectionId === "metrics") {
        loadFinancialMetrics();
    } else if (sectionId === "history") {
        loadQueryHistory();
    }
    
    // Close sidebar on mobile after clicking
    const sidebar = document.getElementById("sidebar");
    if (sidebar && sidebar.classList.contains("active")) {
        sidebar.classList.remove("active");
    }
}

/* Stats, Indicators and Charting Managers */
async function loadDashboardStats() {
    try {
        const res = await fetch("/api/dashboard-stats");
        if (!res.ok) return;
        const stats = await res.json();

        // Cards Update
        document.getElementById("stat-reports-count").textContent = stats.total_reports;
        document.getElementById("stat-companies-count").textContent = stats.companies_tracked;
        document.getElementById("stat-portfolio-score").textContent = stats.avg_portfolio_score.toFixed(1);
        
        const sentimentEl = document.getElementById("stat-market-sentiment");
        sentimentEl.textContent = stats.market_sentiment;
        sentimentEl.className = ""; // clear previous
        if (stats.market_sentiment === "Bullish") sentimentEl.className = "text-success";
        else if (stats.market_sentiment === "Bearish") sentimentEl.className = "text-danger";

        const insightEl = document.getElementById("latest-insight-text");
        if (insightEl) {
            insightEl.textContent = stats.latest_recommendation || "No reports analyzed yet.";
        }

        // Fetch metrics to populate graphs
        const metricsRes = await fetch("/api/financial-metrics");
        if (metricsRes.ok) {
            const metrics = await metricsRes.json();
            renderCharts(metrics);
        }

    } catch (e) {
        console.error("Failed loading stats:", e);
    }
}

function renderCharts(metrics) {
    const chartIds = ["revenueChart", "marginChart", "epsChart", "allocationChart"];
    if (!metrics || metrics.length === 0) {
        chartIds.forEach(canvasId => {
            if (charts[canvasId]) {
                charts[canvasId].destroy();
                delete charts[canvasId];
            }
        });
        return;
    }

    // Group metrics by company
    const grouped = {};
    metrics.forEach(m => {
        if (!grouped[m.company]) {
            grouped[m.company] = [];
        }
        grouped[m.company].push(m);
    });

    // Extract labels (e.g. unique Year Quarters: '2023 Q3')
    const hasQuarters = metrics.some(m => m.quarter && m.quarter.startsWith("Q"));
    const periodSet = new Set();
    metrics.forEach(m => {
        if (hasQuarters && m.quarter === "FY") return; // exclude FY if quarters are present
        periodSet.add(`${m.year} ${m.quarter}`);
    });
    const periods = Array.from(periodSet).sort();

    // Setup colors
    const colors = ["#4F46E5", "#06B6D4", "#10B981", "#F59E0B", "#EF4444"];

    // 1. Revenue Trends Line Chart
    const revenueDatasets = Object.keys(grouped).map((company, idx) => {
        const color = colors[idx % colors.length];
        const data = periods.map(p => {
            const record = grouped[company].find(m => `${m.year} ${m.quarter}` === p);
            return record ? record.revenue : null;
        });
        return {
            label: company,
            data: data,
            borderColor: color,
            backgroundColor: color + "1a",
            borderWidth: 2,
            tension: 0.3,
            fill: true
        };
    });
    createOrUpdateChart("revenueChart", "line", periods, revenueDatasets);

    // 2. Net Margin Bar Chart
    const marginDatasets = Object.keys(grouped).map((company, idx) => {
        const color = colors[idx % colors.length];
        const data = periods.map(p => {
            const record = grouped[company].find(m => `${m.year} ${m.quarter}` === p);
            return record ? record.net_margin : null;
        });
        return {
            label: company,
            data: data,
            backgroundColor: color,
            borderWidth: 0,
            borderRadius: 6
        };
    });
    createOrUpdateChart("marginChart", "bar", periods, marginDatasets);

    // 3. Diluted EPS Chart
    const epsDatasets = Object.keys(grouped).map((company, idx) => {
        const color = colors[idx % colors.length];
        const data = periods.map(p => {
            const record = grouped[company].find(m => `${m.year} ${m.quarter}` === p);
            return record ? record.eps : null;
        });
        return {
            label: company,
            data: data,
            borderColor: color,
            backgroundColor: color,
            borderWidth: 2,
            tension: 0.1
        };
    });
    createOrUpdateChart("epsChart", "line", periods, epsDatasets);

    // 4. Portfolio Allocation Pie Chart (using final metrics YoY/growth rates)
    const companyNames = Object.keys(grouped);
    const mockAllocations = companyNames.map((name, idx) => {
        // Spread evenly as dummy allocation if portfolio-analysis is not run yet
        return parseFloat((100 / companyNames.length).toFixed(1));
    });
    
    const allocationDataset = [{
        data: mockAllocations,
        backgroundColor: colors.slice(0, companyNames.length),
        borderWidth: 2,
        borderColor: "white"
    }];
    createOrUpdateChart("allocationChart", "pie", companyNames, allocationDataset);
}

function createOrUpdateChart(canvasId, type, labels, datasets) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (charts[canvasId]) {
        charts[canvasId].destroy();
    }

    charts[canvasId] = new Chart(canvas, {
        type: type,
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { boxWidth: 12, font: { family: 'Inter', size: 10 } }
                }
            },
            scales: type !== 'pie' ? {
                x: { grid: { display: false } },
                y: { grid: { color: '#f1f5f9' } }
            } : {}
        }
    });
}

/* PDF Upload & Documents Management */
function triggerFileInput() {
    const fileInput = document.getElementById("file-input");
    if (fileInput) fileInput.click();
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        uploadFile(file);
    }
}

// Drag and drop events
const dropZone = document.getElementById("drop-zone");
if (dropZone) {
    dropZone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropZone.classList.add("drag-over");
    });
    
    dropZone.addEventListener("dragleave", () => {
        dropZone.classList.remove("drag-over");
    });
    
    dropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropZone.classList.remove("drag-over");
        const file = e.dataTransfer.files[0];
        if (file && file.type === "application/pdf") {
            uploadFile(file);
        } else {
            showUploadStatus("Only PDF documents are supported.", "error");
        }
    });
}

function showUploadStatus(msg, type) {
    const statusEl = document.getElementById("upload-status");
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = `alert mt-3 alert-${type === "success" ? "success" : "danger"}`;
    statusEl.style.display = "block";
}

function uploadFile(file) {
    const progressContainer = document.getElementById("progress-container");
    const progressFill = document.getElementById("progress-fill");
    const progressPercent = document.getElementById("progress-percent");
    const fileNameEl = document.getElementById("upload-file-name");

    fileNameEl.textContent = file.name;
    progressFill.style.width = "0%";
    progressPercent.textContent = "0%";
    progressContainer.style.display = "block";
    
    const statusEl = document.getElementById("upload-status");
    if (statusEl) statusEl.style.display = "none";

    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload", true);

    // Track upload progress
    xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100);
            progressFill.style.width = `${percent}%`;
            progressPercent.textContent = `${percent}%`;
        }
    };

    xhr.onload = () => {
        progressContainer.style.display = "none";
        if (xhr.status === 200) {
            showUploadStatus("File uploaded and analyzed successfully!", "success");
            refreshAllData();
        } else {
            let errorMsg = "Failed to upload file.";
            try {
                const res = JSON.parse(xhr.responseText);
                errorMsg = res.detail || errorMsg;
            } catch (e) {}
            showUploadStatus(errorMsg, "error");
        }
    };

    xhr.onerror = () => {
        progressContainer.style.display = "none";
        showUploadStatus("Network error occurred during upload.", "error");
    };

    xhr.send(formData);
}

async function loadDocumentsInventory() {
    try {
        const res = await fetch("/api/documents");
        if (!res.ok) return;
        const docs = await res.json();
        
        const tbody = document.getElementById("document-inventory-body");
        if (!tbody) return;
        
        tbody.replaceChildren(); // Safe DOM clear

        if (docs.length === 0) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.setAttribute("colspan", "5");
            td.className = "text-center text-secondary";
            td.textContent = "No documents uploaded yet.";
            tr.appendChild(td);
            tbody.appendChild(tr);
            return;
        }

        docs.forEach(doc => {
            const tr = document.createElement("tr");
            
            // Filename
            const tdName = document.createElement("td");
            tdName.textContent = doc.filename;
            tr.appendChild(tdName);

            // Company
            const tdComp = document.createElement("td");
            tdComp.textContent = doc.company || "Pending";
            tr.appendChild(tdComp);

            // Period
            const tdPeriod = document.createElement("td");
            tdPeriod.textContent = (doc.fiscal_year && doc.quarter) ? `${doc.fiscal_year} ${doc.quarter}` : "Pending";
            tr.appendChild(tdPeriod);

            // Status Badge
            const tdStat = document.createElement("td");
            const badge = document.createElement("span");
            badge.textContent = doc.status.toUpperCase();
            badge.className = `alert p-1 font-semibold text-xs rounded-lg ${
                doc.status === "completed" ? "alert-success" : (doc.status === "failed" ? "alert-danger" : "bg-indigo-light")
            }`;
            tdStat.appendChild(badge);
            tr.appendChild(tdStat);

            // Delete Action
            const tdAction = document.createElement("td");
            const delBtn = document.createElement("button");
            delBtn.className = "btn btn-logout p-1 rounded-lg text-xs";
            delBtn.setAttribute("onclick", `deleteDocument(${doc.id})`);
            const delIcon = document.createElement("i");
            delIcon.setAttribute("data-lucide", "trash-2");
            delBtn.appendChild(delIcon);
            tdAction.appendChild(delBtn);
            tr.appendChild(tdAction);

            tbody.appendChild(tr);
        });
        lucide.createIcons();
    } catch (e) {
        console.error("Error loading document list:", e);
    }
}

async function deleteDocument(docId) {
    if (!confirm("Are you sure you want to delete this document? This will remove all associated index vectors and relational database metrics.")) {
        return;
    }
    try {
        const res = await fetch(`/api/document/${docId}`, { method: "DELETE" });
        if (res.ok) {
            refreshAllData();
        } else {
            alert("Failed to delete document.");
        }
    } catch (e) {
        alert("Error occurred deleting document.");
    }
}

/* AI Chat Room Helpers */
async function loadChatSessions() {
    try {
        const res = await fetch("/api/chat/sessions");
        if (!res.ok) return;
        const sessions = await res.json();
        
        const container = document.getElementById("sessions-list-container");
        if (!container) return;
        container.replaceChildren();

        sessions.forEach(sess => {
            const itemDiv = document.createElement("div");
            itemDiv.className = "chat-session-item";

            const btn = document.createElement("button");
            btn.className = `chat-session-btn ${currentSessionId === sess.id ? "active" : ""}`;
            btn.setAttribute("onclick", `switchChatSession("${sess.id}")`);
            
            const icon = document.createElement("i");
            icon.setAttribute("data-lucide", "message-square");
            btn.appendChild(icon);

            const titleSpan = document.createElement("span");
            titleSpan.textContent = sess.title;
            btn.appendChild(titleSpan);
            itemDiv.appendChild(btn);

            // Delete button
            const delBtn = document.createElement("button");
            delBtn.className = "btn-delete-session";
            delBtn.setAttribute("onclick", `deleteChatSession(event, "${sess.id}")`);
            delBtn.setAttribute("title", "Delete chat session");
            
            const delIcon = document.createElement("i");
            delIcon.setAttribute("data-lucide", "trash-2");
            delBtn.appendChild(delIcon);
            itemDiv.appendChild(delBtn);

            container.appendChild(itemDiv);
        });
        lucide.createIcons();
    } catch (e) {
        console.error("Failed loading chat sessions:", e);
    }
}

async function switchChatSession(sessionId) {
    currentSessionId = sessionId;
    
    // Highlight selected session in sidebar
    const btns = document.querySelectorAll(".chat-session-btn");
    btns.forEach(b => b.classList.remove("active"));
    
    // Refresh sessions list to mark correct button as active
    loadChatSessions();

    const container = document.getElementById("chat-messages-container");
    if (!container) return;
    
    container.replaceChildren();

    try {
        const res = await fetch(`/api/chat/session/${sessionId}/messages`);
        if (!res.ok) return;
        const messages = await res.json();

        messages.forEach(msg => {
            appendMessageNode(msg.role, msg.content, msg.sources);
        });
        scrollToBottom();
    } catch (e) {
        console.error("Error loading session messages:", e);
    }
}

async function deleteChatSession(event, sessionId) {
    event.stopPropagation(); // Avoid triggering switchChatSession
    if (!confirm("Are you sure you want to delete this chat session? All message history will be permanently deleted.")) {
        return;
    }
    try {
        const res = await fetch(`/api/chat/session/${sessionId}`, { method: "DELETE" });
        if (res.ok) {
            if (currentSessionId === sessionId) {
                startNewChat();
            }
            loadChatSessions();
        } else {
            alert("Failed to delete chat session.");
        }
    } catch (e) {
        alert("Error occurred deleting chat session.");
    }
}


function startNewChat() {
    currentSessionId = null;
    const container = document.getElementById("chat-messages-container");
    if (container) {
        container.replaceChildren();
        
        const intro = document.createElement("div");
        intro.className = "chat-message system-msg";
        const bubble = document.createElement("div");
        bubble.className = "chat-message-bubble";
        bubble.textContent = "New chat initialized. Ask a query regarding financial reports to start the conversation.";
        intro.appendChild(bubble);
        container.appendChild(intro);
    }
    
    const citationsBar = document.getElementById("chat-citations-bar");
    if (citationsBar) citationsBar.style.display = "none";
}

function appendMessageNode(role, content, sources) {
    const container = document.getElementById("chat-messages-container");
    if (!container) return;

    const msgDiv = document.createElement("div");
    msgDiv.className = `chat-message ${role === "user" ? "user-msg" : "assistant-msg"}`;
    
    const bubble = document.createElement("div");
    bubble.className = "chat-message-bubble";
    
    // Simple markdown formatting helper to build HTML safely without innerHTML
    // Handle inline formatting safely by tokenizing on bold marker (**)
    if (role === "assistant" && content.includes("**")) {
        const parts = content.split("**");
        parts.forEach((part, idx) => {
            if (idx % 2 === 1) {
                const bold = document.createElement("strong");
                bold.textContent = part;
                bubble.appendChild(bold);
            } else {
                const text = document.createTextNode(part);
                bubble.appendChild(text);
            }
        });
    } else {
        bubble.textContent = content;
    }
    
    msgDiv.appendChild(bubble);
    container.appendChild(msgDiv);
    
    // Display citations if present in assistant response
    const citationsContainer = document.getElementById("chat-citations-container");
    const citationsList = document.getElementById("citations-list");
    
    if (role === "assistant" && sources && sources.length > 0) {
        citationsContainer.style.display = "block";
        citationsList.replaceChildren(); // clear old
        
        sources.forEach(src => {
            const link = document.createElement("div");
            link.className = "citation-item";
            link.textContent = `${src.filename} (Page ${src.page || 1}) - Ticker: ${src.company || "N/A"}`;
            
            // Expand citation snippet alert on click
            link.setAttribute("onclick", `alert("Snippet from ${src.filename}:\\n\\n${src.snippet.replace(/"/g, '\\"')}")`);
            citationsList.appendChild(link);
        });
    } else if (role === "user") {
        citationsContainer.style.display = "none";
    }
}

function scrollToBottom() {
    const container = document.getElementById("chat-messages-container");
    if (container) {
        container.scrollTop = container.scrollHeight;
    }
}

async function handleSendChatMessage(e) {
    e.preventDefault();
    const inputEl = document.getElementById("chat-user-input");
    const query = inputEl.value.trim();
    if (!query) return;

    inputEl.value = "";
    
    // Render user message instantly
    appendMessageNode("user", query, null);
    scrollToBottom();

    // Show temporary typing loader skeleton
    const container = document.getElementById("chat-messages-container");
    const loaderDiv = document.createElement("div");
    loaderDiv.className = "chat-message assistant-msg temp-loader";
    const bubble = document.createElement("div");
    bubble.className = "chat-message-bubble italic text-secondary";
    bubble.textContent = "Analyst is analyzing RAG indexes...";
    loaderDiv.appendChild(bubble);
    container.appendChild(loaderDiv);
    scrollToBottom();

    try {
        const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: query, session_id: currentSessionId })
        });
        
        // Remove typing loader
        const loader = container.querySelector(".temp-loader");
        if (loader) loader.remove();

        if (res.ok) {
            const data = await res.json();
            
            // Update active session ID
            if (!currentSessionId) {
                currentSessionId = data.session_id;
                loadChatSessions();
            }

            // Append assistant response
            appendMessageNode("assistant", data.content, data.sources);
        } else {
            appendMessageNode("assistant", "Sorry, I encountered a backend processing error.", null);
        }
        scrollToBottom();
    } catch (e) {
        const loader = container.querySelector(".temp-loader");
        if (loader) loader.remove();
        appendMessageNode("assistant", "Failed to connect to assistant service.", null);
        scrollToBottom();
    }
}

/* Portfolio Assessment Cards Engine */
async function generatePortfolioAnalysis() {
    const container = document.getElementById("portfolio-cards-container");
    if (!container) return;

    // Show loading spinner card
    container.replaceChildren();
    
    const loadingCard = document.createElement("div");
    loadingCard.className = "card card-glass text-center p-5 w-full";
    const spinner = document.createElement("i");
    spinner.setAttribute("data-lucide", "loader-2");
    spinner.className = "text-indigo mb-3 animate-spin";
    spinner.style.width = "48px";
    spinner.style.height = "48px";
    spinner.style.display = "inline-block";
    loadingCard.appendChild(spinner);
    const text = document.createElement("h4");
    text.textContent = "AI Equity Portfolio Optimizer is running models...";
    loadingCard.appendChild(text);
    container.appendChild(loadingCard);
    lucide.createIcons();

    try {
        const res = await fetch("/api/portfolio-analysis", { method: "POST" });
        if (!res.ok) {
            throw new Error();
        }
        const recommendations = await res.json();
        
        container.replaceChildren(); // Clear loading

        if (recommendations.length === 0) {
            const emptyCard = document.createElement("div");
            emptyCard.className = "card card-glass text-center p-5 w-full";
            emptyCard.textContent = "No analysis generated. Upload company filings to extract metrics first.";
            container.appendChild(emptyCard);
            return;
        }

        recommendations.forEach(rec => {
            const card = document.createElement("div");
            card.className = "card card-glass portfolio-card";

            // Header
            const header = document.createElement("div");
            header.className = "portfolio-header";
            
            const title = document.createElement("span");
            title.className = "ticker-title text-indigo";
            title.textContent = `${rec.company} (${rec.year} ${rec.quarter})`;
            header.appendChild(title);

            const badge = document.createElement("span");
            badge.className = "confidence-badge";
            badge.textContent = `Confidence: ${rec.confidence_score.toFixed(1)}/10`;
            header.appendChild(badge);
            card.appendChild(header);

            // Suggested Allocation
            const allocDiv = document.createElement("div");
            const allocLabel = document.createElement("span");
            allocLabel.className = "text-secondary font-semibold mr-2";
            allocLabel.textContent = "Suggested Portfolio Weight: ";
            allocDiv.appendChild(allocLabel);
            
            const allocBadge = document.createElement("span");
            allocBadge.className = "allocation-badge";
            allocBadge.textContent = `${rec.suggested_allocation.toFixed(2)}%`;
            allocDiv.appendChild(allocBadge);
            card.appendChild(allocDiv);

            // Bullish Factors
            const bullHeader = document.createElement("h5");
            bullHeader.className = "text-success font-semibold mt-2";
            bullHeader.textContent = "Bullish Catalysts:";
            card.appendChild(bullHeader);

            const bullList = document.createElement("ul");
            bullList.className = "bullets-list text-success";
            rec.bullish_factors.forEach(f => {
                const li = document.createElement("li");
                li.textContent = f;
                bullList.appendChild(li);
            });
            card.appendChild(bullList);

            // Bearish Factors
            const bearHeader = document.createElement("h5");
            bearHeader.className = "text-danger font-semibold";
            bearHeader.textContent = "Bearish Risks:";
            card.appendChild(bearHeader);

            const bearList = document.createElement("ul");
            bearList.className = "bullets-list text-danger";
            rec.bearish_factors.forEach(f => {
                const li = document.createElement("li");
                li.textContent = f;
                bearList.appendChild(li);
            });
            card.appendChild(bearList);

            // Risk Assessment
            const riskHeader = document.createElement("h5");
            riskHeader.className = "font-semibold";
            riskHeader.textContent = "Risk Profile Assessment:";
            card.appendChild(riskHeader);
            
            const riskP = document.createElement("p");
            riskP.className = "text-secondary text-sm";
            riskP.textContent = rec.risk_assessment;
            card.appendChild(riskP);

            // Key Evidence
            const evidenceHeader = document.createElement("h5");
            evidenceHeader.className = "font-semibold";
            evidenceHeader.textContent = "Key Supporting Rationale:";
            card.appendChild(evidenceHeader);
            
            const evidenceP = document.createElement("p");
            evidenceP.className = "text-secondary text-sm italic";
            evidenceP.textContent = rec.key_evidence;
            card.appendChild(evidenceP);

            // Disclaimer boundary
            const discP = document.createElement("p");
            discP.className = "text-secondary font-medium text-xs mt-3 border-t pt-2";
            discP.textContent = rec.disclaimer;
            card.appendChild(discP);

            container.appendChild(card);
        });
        lucide.createIcons();
    } catch (e) {
        container.replaceChildren();
        const errCard = document.createElement("div");
        errCard.className = "card card-glass alert-danger text-center p-5 w-full";
        errCard.textContent = "Failed to run equity assessment engine. Check model connections.";
        container.appendChild(errCard);
    }
}

/* SQL Metrics Table Loader */
async function loadFinancialMetrics() {
    try {
        const res = await fetch("/api/financial-metrics");
        if (!res.ok) return;
        const metrics = await res.json();

        const tbody = document.getElementById("financial-metrics-body");
        if (!tbody) return;

        tbody.replaceChildren();

        if (metrics.length === 0) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.setAttribute("colspan", "10");
            td.className = "text-center text-secondary";
            td.textContent = "No financial statements parsed yet.";
            tr.appendChild(td);
            tbody.appendChild(tr);
            return;
        }

        metrics.forEach(m => {
            const tr = document.createElement("tr");
            
            const addCell = (text) => {
                const td = document.createElement("td");
                td.textContent = (text !== null && text !== undefined) ? text : "—";
                tr.appendChild(td);
            };

            addCell(m.company);
            addCell(`${m.year} ${m.quarter}`);
            addCell(m.revenue !== null ? m.revenue.toLocaleString() : null);
            addCell(m.operating_income !== null ? m.operating_income.toLocaleString() : null);
            addCell(m.gross_margin !== null ? `${m.gross_margin.toFixed(2)}%` : null);
            addCell(m.net_margin !== null ? `${m.net_margin.toFixed(2)}%` : null);
            addCell(m.ebitda !== null ? m.ebitda.toLocaleString() : null);
            addCell(m.eps !== null ? `$${m.eps.toFixed(2)}` : null);
            addCell(m.cash_flow !== null ? m.cash_flow.toLocaleString() : null);
            addCell(m.total_debt !== null ? m.total_debt.toLocaleString() : null);

            tbody.appendChild(tr);
        });

    } catch (e) {
        console.error("Failed to load metrics table:", e);
    }
}

/* Query History Table Loader */
async function loadQueryHistory() {
    try {
        const res = await fetch("/api/query-history");
        if (!res.ok) return;
        const queries = await res.json();

        const tbody = document.getElementById("query-history-body");
        if (!tbody) return;

        tbody.replaceChildren();

        if (queries.length === 0) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.setAttribute("colspan", "4");
            td.className = "text-center text-secondary";
            td.textContent = "No routing query logs generated yet.";
            tr.appendChild(td);
            tbody.appendChild(tr);
            return;
        }

        queries.forEach(q => {
            const tr = document.createElement("tr");
            
            // Timestamp
            const tdTime = document.createElement("td");
            const date = new Date(q.timestamp);
            tdTime.textContent = date.toLocaleTimeString() + " " + date.toLocaleDateString();
            tr.appendChild(tdTime);

            // Query Text
            const tdQuery = document.createElement("td");
            tdQuery.textContent = q.query;
            tr.appendChild(tdQuery);

            // Router choice
            const tdRoute = document.createElement("td");
            const badge = document.createElement("span");
            badge.textContent = q.route;
            badge.className = `alert p-1 font-semibold text-xs rounded-lg ${
                q.route === "SQL" ? "alert-success" : (q.route === "HYBRID" ? "bg-cyan-light" : "bg-indigo-light")
            }`;
            tdRoute.appendChild(badge);
            tr.appendChild(tdRoute);

            // Preview button
            const tdPrev = document.createElement("td");
            const btn = document.createElement("button");
            btn.className = "btn btn-secondary p-1 rounded-lg text-xs";
            btn.textContent = "View Answer";
            btn.setAttribute("onclick", `alert("Response Log:\\n\\n${q.response.replace(/"/g, '\\"')}")`);
            tdPrev.appendChild(btn);
            tr.appendChild(tdPrev);

            tbody.appendChild(tr);
        });
        lucide.createIcons();

    } catch (e) {
        console.error("Failed to load query history:", e);
    }
}
