
import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

const userName = document.getElementById("userName");
const logoutBtn = document.getElementById("logoutBtn");

const accessToken = sessionStorage.getItem("talentproof_access_token");

const skillNames = [
    "Digital Marketing",
    "Graphic Designing",
    "Website Designing",
    "Video Editing"
];

// Redirect if user is not logged in
if (!accessToken) {
    window.location.replace("auth.html");
}

// Create dashboard results section
function createResultsSection() {
    let section = document.getElementById("dynamicResults");

    if (!section) {
        section = document.createElement("section");
        section.id = "dynamicResults";
        section.className = "dynamic-results";

        const main = document.querySelector("main");
        const footer = document.querySelector(".footer");

        if (main) {
            main.appendChild(section);
        } else if (footer) {
            document.body.insertBefore(section, footer);
        } else {
            document.body.appendChild(section);
        }
    }

    return section;
}

// Load dashboard information
async function loadDashboard() {
    if (!accessToken) return;

    try {
        const userResponse = await fetch(
            `${SUPABASE_URL}/auth/v1/user`,
            {
                method: "GET",
                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }
            }
        );

        if (!userResponse.ok) {
            throw new Error("SESSION_EXPIRED");
        }

        const user = await userResponse.json();

       // =================================
       // CHECK SUSPENDED ACCOUNT
       // =================================

       const statusResponse = await fetch(
           `${SUPABASE_URL}/rest/v1/rpc/is_user_suspended`,
           {
               method: "POST",
               headers: {
                   "Content-Type": "application/json",
                   "apikey": SUPABASE_PUBLISHABLE_KEY,
                   "Authorization": `Bearer ${accessToken}`
               },
               body: JSON.stringify({})
           }
       );

       if (!statusResponse.ok) {
           throw new Error("ACCOUNT_STATUS_CHECK_FAILED");
       }

       const isSuspended = await statusResponse.json();

       if (isSuspended === true) {

           sessionStorage.removeItem("talentproof_access_token");
           sessionStorage.removeItem("talentproof_user");

           alert(
               "Your account has been suspended by the administrator. Please contact the administrator."
           );

           window.location.replace("auth.html");

           return;
       }


        const fullName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email;

        if (userName) {
            userName.textContent =
                `Hello, ${fullName}! Welcome to your dashboard.`;
        }

        sessionStorage.setItem(
            "talentproof_user",
            JSON.stringify(user)
        );

        // Fetch assessment results
        const resultsResponse = await fetch(
            `${SUPABASE_URL}/rest/v1/results?select=score,skill_name,created_at&user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`,
            {
                method: "GET",
                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }
            }
        );

        if (!resultsResponse.ok) {
            const error = await resultsResponse.json();
            throw new Error(error.message || "Unable to load results.");
        }

        const results = await resultsResponse.json();

        displayResults(results);

        console.log("Dashboard loaded successfully!");

    } catch (error) {
        console.error("Dashboard Error:", error);

        if (error.message === "SESSION_EXPIRED") {
            sessionStorage.removeItem("talentproof_access_token");
            sessionStorage.removeItem("talentproof_user");

            alert("Your session has expired. Please login again.");
            window.location.replace("auth.html");
            return;
        }

        const section = createResultsSection();

        section.innerHTML = `
            <h2>Dashboard Data</h2>
            <p>Unable to load dashboard data. Please refresh the page.</p>
        `;
    }
}

// Get performance status
function getPerformanceStatus(score) {
    const percentage = Number(score) || 0;

    if (percentage >= 90) return "Excellent";
    if (percentage >= 80) return "Very Good";
    if (percentage >= 60) return "Good";
    if (percentage >= 40) return "Beginner";

    return "Needs Improvement";
}
// LOAD TALENTPROOF AI LOGO FOR PDF
function loadReportLogo(src) {
    return new Promise((resolve, reject) => {
        const logo = new Image();

        logo.onload = () => resolve(logo);
        logo.onerror = () => reject(
            new Error("Performance report logo could not be loaded.")
        );

        logo.src = src;
    });
}


async function downloadPerformanceReport(result, index) {

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("PDF library is not loaded. Please check js/jspdf.umd.min.js.");
        return;
    }

    try {
        const { jsPDF } = window.jspdf;

        const pdf = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4"
        });

        const savedUser = sessionStorage.getItem("talentproof_user");
        const user = savedUser ? JSON.parse(savedUser) : {};

        const studentName =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            user.email ||
            "Student";

        const score = Math.max(0, Math.min(100, Number(result.score) || 0));
        const skill = result.skill_name || "Assessment";
        const performance = getPerformanceStatus(score);
        const date = formatDate(result.created_at);

        const reportId =
            "TP-" +
            new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14) +
            "-" +
            Math.random().toString(36).slice(2, 7).toUpperCase();

        let recommendation;
        let performanceSummary;

        if (score >= 90) {
            recommendation = "Outstanding result. Continue challenging yourself with advanced topics and practical projects. Add real-world work samples to your portfolio.";
            performanceSummary = "You demonstrated excellent understanding of this skill.";
        } else if (score >= 80) {
            recommendation = "Very strong performance. Strengthen your knowledge further by practicing advanced concepts and completing a practical project.";
            performanceSummary = "You demonstrated very good understanding of this skill.";
        } else if (score >= 60) {
            recommendation = "Good progress. Review the concepts you found difficult, practice regularly, and attempt another assessment to improve your score.";
            performanceSummary = "You have a good foundation and room to grow.";
        } else if (score >= 40) {
            recommendation = "You are building your foundation. Revisit the basic concepts, use beginner-friendly learning resources, and practice one topic at a time before retaking the assessment.";
            performanceSummary = "Keep learning and practicing to build confidence.";
        } else {
            recommendation = "Start with the fundamentals of this skill. Study the core concepts, follow guided examples, and practice regularly before attempting the assessment again.";
            performanceSummary = "This result highlights topics that need more practice.";
        }

        const pageWidth = 210;
        const margin = 18;
        const contentWidth = pageWidth - margin * 2;

        // =================================
        // MODERN ORANGE & CHARCOAL THEME
        // =================================

        // Header - Charcoal
        pdf.setFillColor(32, 33, 36);
        pdf.rect(0, 0, pageWidth, 48, "F");

        // Orange accent line
        pdf.setFillColor(242, 140, 40);
        pdf.rect(0, 47, pageWidth, 1.5, "F");

        // NEW TECHNICAL BRAND LOGO
try {
    const logoPath = new URL(
        "../images/talentproof-logo-mark.png",
        import.meta.url
    ).href;

    const logo = await loadReportLogo(logoPath);

    pdf.addImage(
        logo,
        "PNG",
        margin,
        9,
        20,
        20
    );

} catch (error) {
    console.warn("Report logo loading failed:", error);
}

        // Brand name
        pdf.setTextColor(248, 247, 242);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(19);
        pdf.text("TALENTPROOF AI", margin + 25, 19);

        // Report label
        pdf.setTextColor(255, 180, 94);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);
       pdf.text("SKILL PERFORMANCE REPORT", margin + 25, 27);

        pdf.setTextColor(220, 220, 212);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        pdf.text(
            "PROVE YOUR SKILLS. SHOW YOUR TALENT. BUILD YOUR FUTURE.",
            margin,
            39
        );

        // Report metadata
        pdf.setTextColor(125, 125, 118);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        pdf.text(`REPORT ID: ${reportId}`, margin, 59);

        pdf.text(
            `GENERATED: ${new Date().toLocaleDateString("en-US")}`,
            pageWidth - margin,
            59,
            { align: "right" }
        );

        // Main title
        pdf.setTextColor(32, 33, 36);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(17);
        pdf.text("Assessment Overview", margin, 72);

        pdf.setTextColor(125, 125, 118);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);

        pdf.text(
            "A summary of your recorded skill assessment performance.",
            margin,
            79
        );

        // Student and skill details card
        pdf.setFillColor(248, 247, 242);
        pdf.setDrawColor(242, 180, 110);

        pdf.roundedRect(
            margin, 88, contentWidth, 42, 3, 3, "FD"
        );

        pdf.setTextColor(150, 110, 75);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);

        pdf.text("STUDENT", margin + 7, 98);
        pdf.text("ASSESSMENT SKILL", margin + 7, 114);

        pdf.setTextColor(32, 33, 36);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);

        const studentLines = pdf.splitTextToSize(
            String(studentName),
            75
        );

        pdf.text(studentLines.slice(0, 2), margin + 7, 105);

        const skillLines = pdf.splitTextToSize(
            String(skill),
            100
        );

        pdf.text(skillLines.slice(0, 2), margin + 7, 121);

        pdf.setTextColor(150, 110, 75);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);

        pdf.text("ASSESSMENT DATE", 125, 98);

        pdf.setTextColor(32, 33, 36);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);

        pdf.text(
            pdf.splitTextToSize(date, 55),
            125,
            106
        );

        // Performance score panel - Charcoal
        pdf.setFillColor(32, 33, 36);

        pdf.roundedRect(
            margin, 140, contentWidth, 57, 4, 4, "F"
        );

        pdf.setTextColor(220, 220, 212);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(8);

        pdf.text("YOUR ASSESSMENT SCORE", margin + 8, 151);

        // Score ring
        const centerX = 48;
        const centerY = 172;
        const radius = 13;

        pdf.setDrawColor(75, 75, 75);
        pdf.setLineWidth(3);
        pdf.circle(centerX, centerY, radius, "S");

        // Orange score arc
        pdf.setDrawColor(242, 140, 40);
        pdf.setLineWidth(3);

        const segments = Math.max(1, Math.round(score / 5));

        for (let i = 0; i < segments; i++) {
            const a1 = (-Math.PI / 2) + (i / 20) * (Math.PI * 2);
            const a2 = (-Math.PI / 2) + ((i + 0.82) / 20) * (Math.PI * 2);

            const x1 = centerX + Math.cos(a1) * radius;
            const y1 = centerY + Math.sin(a1) * radius;

            const x2 = centerX + Math.cos(a2) * radius;
            const y2 = centerY + Math.sin(a2) * radius;

            pdf.line(x1, y1, x2, y2);
        }

        pdf.setTextColor(248, 247, 242);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(17);

        pdf.text(`${score}%`, centerX, centerY + 2, {
            align: "center"
        });

        // Performance level
        pdf.setTextColor(220, 220, 212);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        pdf.text("PERFORMANCE LEVEL", 82, 158);

        pdf.setTextColor(255, 180, 94);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(15);

        pdf.text(performance, 82, 168);

        pdf.setTextColor(248, 247, 242);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8.5);

        pdf.text(
            pdf.splitTextToSize(performanceSummary, 105),
            82,
            178
        );

        // Performance bar chart
        pdf.setTextColor(32, 33, 36);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);

        pdf.text("Performance Chart", margin, 211);

        // Chart background
        pdf.setFillColor(230, 230, 225);

        pdf.roundedRect(
            margin, 218, contentWidth, 8, 3, 3, "F"
        );

        // Orange progress bar
        if (score > 0) {
            pdf.setFillColor(242, 140, 40);

            pdf.roundedRect(
                margin,
                218,
                Math.max(2, contentWidth * score / 100),
                8,
                3,
                3,
                "F"
            );
        }

        pdf.setTextColor(125, 125, 118);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        pdf.text("0%", margin, 233);

        pdf.text(
            "100%",
            pageWidth - margin,
            233,
            { align: "right" }
        );

        pdf.setTextColor(190, 95, 15);
        pdf.setFont("helvetica", "bold");

        pdf.text(
            `${score}% achieved`,
            pageWidth / 2,
            233,
            { align: "center" }
        );

        // Recommendation panel
        pdf.setFillColor(255, 244, 232);
        pdf.setDrawColor(242, 180, 110);

        pdf.roundedRect(
            margin, 243, contentWidth, 29, 3, 3, "FD"
        );

        pdf.setTextColor(190, 95, 15);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(9);

        pdf.text("RECOMMENDED NEXT STEPS", margin + 6, 252);

        pdf.setTextColor(65, 65, 60);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        const recommendationLines = pdf.splitTextToSize(
            recommendation,
            contentWidth - 12
        );

        pdf.text(
            recommendationLines.slice(0, 3),
            margin + 6,
            259
        );

        // Footer
        pdf.setDrawColor(230, 180, 125);
        pdf.line(margin, 280, pageWidth - margin, 280);

        pdf.setTextColor(125, 125, 118);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(7);

        pdf.text(
            "This report reflects a practice assessment result and is not an accredited professional certification.",
            pageWidth / 2,
            286,
            {
                align: "center",
                maxWidth: contentWidth
            }
        );

        pdf.setTextColor(190, 95, 15);
        pdf.setFont("helvetica", "bold");

        pdf.text(
            "TALENTPROOF AI | Creative Skills. Measurable Progress.",
            pageWidth / 2,
            292,
            { align: "center" }
        );

        // Download PDF
        const safeSkillName = String(skill).replace(/[^a-z0-9]/gi, "-");

        pdf.save(
            `TALENTPROOF-${safeSkillName}-Report-${reportId}.pdf`
        );

        console.log(
            "Orange theme PDF report downloaded successfully:",
            reportId
        );

    } catch (error) {
        console.error("PDF Download Error:", error);

        alert(
            "Unable to generate PDF. Please check the browser console and try again."
        );
    }
}


// Display dashboard analytics and history
function displayResults(results) {

    const section = createResultsSection();

    const totalAssessments = results.length;

    const attemptedSkills = [
        ...new Set(
            results
                .map(result => result.skill_name)
                .filter(Boolean)
        )
    ];

    const bestScore = totalAssessments > 0
        ? Math.max(...results.map(result => Number(result.score) || 0))
        : 0;

    // Calculate skill progress
    const skillProgress = skillNames.map(skill => {

        const skillResults = results.filter(
            result => result.skill_name === skill
        );

        const bestSkillScore = skillResults.length > 0
            ? Math.max(
                ...skillResults.map(result => Number(result.score) || 0)
            )
            : 0;

        return {
            name: skill,
            score: bestSkillScore,
            attempted: skillResults.length > 0
        };
    });

    // Assessment History
    const historyHTML = totalAssessments === 0
        ? `
            <div class="history-empty">
                <h3>No Assessment History Yet</h3>
                <p>Complete your first assessment to see your results here.</p>
            </div>
        `
        : `
            <div class="history-list">

                ${results.map((result, index) => {

                    const score = Number(result.score) || 0;
                    const status = getPerformanceStatus(score);

                    return `
                        <div class="history-item">

                            <div class="history-number">
                                ${index + 1}
                            </div>

                            <div class="history-details">

                                <h3>${escapeHTML(result.skill_name || "Assessment")}</h3>

                                <p>${formatDate(result.created_at)}</p>

                                <span class="performance-status ${getStatusClass(status)}">
                                    ${status}
                                </span>

                            </div>

                            <div class="history-actions">

                                <div class="history-score">
                                    ${score}%
                                </div>

                                <button
                                    class="download-report-btn"
                                    data-index="${index}"
                                    type="button">
                                    Download PDF
                                </button>

                            </div>

                        </div>
                    `;

                }).join("")}

            </div>
        `;

    section.innerHTML = `

        <div class="results-heading">
            <h2>Your Assessment Analytics</h2>
            <p>Track your skills and assessment progress.</p>
        </div>

        <div class="analytics-grid">

            <div class="analytics-card">
                <h3>Total Assessments</h3>
                <div class="analytics-number">${totalAssessments}</div>
            </div>

            <div class="analytics-card">
                <h3>Skills Attempted</h3>
                <div class="analytics-number">${attemptedSkills.length}</div>
            </div>

            <div class="analytics-card">
                <h3>Best Score</h3>
                <div class="analytics-number">${bestScore}%</div>
            </div>

        </div>

        <div class="skill-progress-section">

            <div class="progress-heading">
                <h2>Your Skill Progress</h2>
                <p>Your best assessment score in each skill.</p>
            </div>

            <div class="skill-progress-list">

                ${skillProgress.map(skill => `
                    <div class="skill-progress-item">

                        <div class="skill-progress-info">
                            <h3>${escapeHTML(skill.name)}</h3>

                            <span>
                                ${skill.attempted ? skill.score + "%" : "Not attempted"}
                            </span>
                        </div>

                        <div class="progress-track">
                            <div
                                class="progress-fill"
                                style="width: ${Math.max(0, Math.min(100, skill.score))}%"
                            ></div>
                        </div>

                    </div>
                `).join("")}

            </div>

        </div>

        <div class="results-history">

            <div class="history-heading">

                <div>
                    <h2>Assessment History</h2>
                    <p>Your previous assessment attempts and performance.</p>
                </div>

                <span class="history-count">
                    ${totalAssessments} Attempts
                </span>

            </div>

            ${historyHTML}

        </div>

    `;

    // Add styles
    addAnalyticsStyles();

    // Attach PDF download click events
    section.querySelectorAll(".download-report-btn").forEach(button => {

        button.addEventListener("click", () => {

            const index = Number(button.dataset.index);

            console.log("PDF button clicked:", index);

            if (!results[index]) {
                alert("Assessment result not found.");
                return;
            }

            downloadPerformanceReport(results[index], index);

        });

    });

}

// Get status CSS class
function getStatusClass(status) {
    if (status === "Excellent") return "status-excellent";
    if (status === "Very Good") return "status-very-good";
    if (status === "Good") return "status-good";
    if (status === "Beginner") return "status-beginner";

    return "status-improvement";
}

// Escape HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[character]));
}

// Format date
function formatDate(date) {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


// Dashboard styling - Modern Orange Theme
function addAnalyticsStyles() {

    if (document.getElementById("analyticsStyles")) return;

    const style = document.createElement("style");
    style.id = "analyticsStyles";

    style.textContent = `

        .dynamic-results {
            max-width: 1200px;
            margin: 30px auto;
            padding: 35px 20px;
            color: #F8F7F2;
        }

        .results-heading,
        .progress-heading {
            margin-bottom: 25px;
        }

        .results-heading h2,
        .progress-heading h2,
        .results-history h2 {
            font-size: 26px;
            margin-bottom: 10px;
            color: #F8F7F2;
        }

        .results-heading p,
        .progress-heading p {
            color: #B8B8B3;
            font-size: 14px;
        }

        .analytics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }

        .analytics-card {
            background: #34363A;
            border: 1px solid rgba(248, 247, 242, 0.15);
            padding: 25px;
            border-radius: 16px;
            transition: 0.3s ease;
        }

        .analytics-card:hover {
            border-color: #F28C28;
            transform: translateY(-4px);
        }

        .analytics-card h3 {
            color: #B8B8B3;
            font-size: 15px;
            margin-bottom: 15px;
        }

        .analytics-number {
            color: #F28C28;
            font-size: 36px;
            font-weight: 700;
        }

        .skill-progress-section,
        .results-history {
            background: #34363A;
            border: 1px solid rgba(248, 247, 242, 0.15);
            padding: 25px;
            border-radius: 16px;
            margin-bottom: 30px;
        }

        .skill-progress-list {
            display: flex;
            flex-direction: column;
            gap: 25px;
        }

        .skill-progress-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            margin-bottom: 10px;
        }

        .skill-progress-info h3 {
            color: #F8F7F2;
            font-size: 16px;
        }

        .skill-progress-info span {
            color: #F28C28;
            font-weight: 700;
            font-size: 15px;
        }

        .progress-track {
            height: 10px;
            width: 100%;
            background: #202124;
            border-radius: 20px;
            overflow: hidden;
        }

        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #F28C28, #FFB45E);
            border-radius: 20px;
            transition: width 0.8s ease;
        }

        /* Assessment History */

        .history-heading {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 15px;
            flex-wrap: wrap;
            margin-bottom: 20px;
        }

        .history-heading p {
            color: #B8B8B3;
            font-size: 14px;
        }

        .history-count {
            background: #4A3A2B;
            color: #FFB45E;
            padding: 9px 15px;
            border-radius: 30px;
            font-size: 13px;
            font-weight: 700;
        }

        .history-list {
            display: flex;
            flex-direction: column;
        }

        .history-item {
            display: flex;
            align-items: center;
            gap: 18px;
            padding: 20px 0;
            border-bottom: 1px solid rgba(248, 247, 242, 0.13);
        }

        .history-item:last-child {
            border-bottom: none;
        }

        .history-number {
            width: 38px;
            height: 38px;
            min-width: 38px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #4A3A2B;
            color: #FFB45E;
            border-radius: 50%;
            font-weight: 700;
        }

        .history-details {
            flex: 1;
        }

        .history-details h3 {
            color: #F8F7F2;
            font-size: 16px;
            margin-bottom: 6px;
        }

        .history-details p {
            color: #B8B8B3;
            font-size: 13px;
            margin-bottom: 8px;
        }

        .performance-status {
            display: inline-block;
            padding: 5px 10px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 700;
        }

        /* Performance Status Colors */

        .status-excellent {
            background: #123B32;
            color: #72E6B2;
        }

        .status-very-good {
            background: #164E63;
            color: #67E8F9;
        }

        .status-good {
            background: #4A3A2B;
            color: #FFB45E;
        }

        .status-beginner {
            background: #78350F;
            color: #FCD34D;
        }

        .status-improvement {
            background: #7F1D1D;
            color: #FCA5A5;
        }

        .history-actions {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 10px;
        }

        .history-score {
            color: #F28C28;
            font-size: 24px;
            font-weight: 700;
        }

        .download-report-btn {
            background: linear-gradient(135deg, #F28C28, #FFB45E);
            color: #202124;
            border: none;
            padding: 10px 16px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            transition: 0.3s ease;
        }

        .download-report-btn:hover {
            transform: translateY(-3px);
            box-shadow: 0 5px 18px rgba(242, 140, 40, 0.25);
        }

        .history-empty {
            text-align: center;
            padding: 35px 15px;
        }

        .history-empty h3 {
            margin-bottom: 10px;
            color: #F8F7F2;
        }

        .history-empty p {
            color: #B8B8B3;
            font-size: 14px;
        }

        @media (max-width: 600px) {

            .dynamic-results {
                padding: 20px 12px;
            }

            .skill-progress-section,
            .results-history {
                padding: 18px;
            }

            .results-heading h2,
            .progress-heading h2,
            .results-history h2 {
                font-size: 22px;
            }

            .skill-progress-info h3 {
                font-size: 14px;
            }

            .history-item {
                gap: 10px;
            }

            .history-score {
                font-size: 19px;
            }

            .history-details h3 {
                font-size: 14px;
            }

            .history-actions {
                align-items: flex-end;
            }

            .download-report-btn {
                padding: 8px 10px;
                font-size: 11px;
            }
        }

    `;

    document.head.appendChild(style);
}


// Logout
if (logoutBtn) {

    logoutBtn.addEventListener("click", async () => {

        logoutBtn.disabled = true;
        logoutBtn.textContent = "Logging Out...";

        try {

            await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
                method: "POST",
                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }
            });

        } catch (error) {
            console.error("Logout Error:", error);

        } finally {

            sessionStorage.removeItem("talentproof_access_token");
            sessionStorage.removeItem("talentproof_user");

            window.location.replace("auth.html");
        }
    });
}

// Start dashboard
loadDashboard();
