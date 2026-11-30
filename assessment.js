
/* ==========================================
   TALENTPROOF AI
   INTERACTIVE SKILLS ASSESSMENT SYSTEM
========================================== */

import {
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
} from "./config.js";

// ==========================================
// 1. CHECK USER LOGIN
// ==========================================

const accessToken = sessionStorage.getItem("talentproof_access_token");

if (!accessToken) {
    alert("Please login first!");
    window.location.replace("auth.html");
}

// ==========================================
// 2. HTML ELEMENTS
// ==========================================

const startButtons = document.querySelectorAll(".start-btn");
const logoutBtn = document.getElementById("logoutBtn");
const currentYear = document.getElementById("currentYear");

const assessmentArea = document.createElement("section");
assessmentArea.id = "quizArea";
assessmentArea.className = "quiz-area";

const parentSection =
    document.querySelector(".skills-section") ||
    document.querySelector(".assessment-section") ||
    document.querySelector("main") ||
    document.body;

parentSection.appendChild(assessmentArea);

// ==========================================
// 3. HTML ESCAPING FUNCTION
// ==========================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

// LOAD TALENTPROOF AI LOGO FOR PDF
function loadCertificateLogo(src) {
    return new Promise((resolve, reject) => {
        const logo = new Image();

        logo.onload = () => resolve(logo);
        logo.onerror = () => reject(
            new Error("Certificate logo could not be loaded.")
        );

        logo.src = src;
    });
}

// ==========================================
// TALENTPROOF AI - ORANGE ACHIEVEMENT CERTIFICATE
// ==========================================

async function downloadCertificate(skillName, score) {

    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert("PDF library load nahi hui. Page refresh karein.");
        return;
    }

    if (score < 70) {
        alert("Certificate ke liye kam az kam 70% score zaroori hai.");
        return;
    }

    const savedUser = sessionStorage.getItem("talentproof_user");

    if (!savedUser) {
        alert("User information nahi mili. Please login again.");
        return;
    }

    let user;

    try {
        user = JSON.parse(savedUser);
    } catch (error) {
        alert("User information invalid hai. Please login again.");
        return;
    }

    if (!user.id) {
        alert("User ID nahi mili. Please login again.");
        return;
    }

    let studentName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.full_name ||
        user.name ||
        user.email ||
        "TALENTPROOF AI Student";

    const certificateID =
        "TPAI-" +
        Date.now().toString().slice(-8) +
        "-" +
        Math.random().toString(36).substring(2, 6).toUpperCase();

    const issueDate = new Date().toISOString().split("T")[0];

    try {

        // SAVE CERTIFICATE IN SUPABASE

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/certificates`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`,
                    "Prefer": "return=minimal"
                },
                body: JSON.stringify({
                    certificate_id: certificateID,
                    user_id: user.id,
                    student_name: studentName,
                    skill_name: skillName,
                    score: score
                })
            }
        );

        if (!response.ok) {
            const errorDetails = await response.text();
            throw new Error(errorDetails);
        }

        // GENERATE ORANGE THEME PDF

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF("landscape", "mm", "a4");
        // ADD TECHNICAL BRAND LOGO
try {
    const logo = await loadCertificateLogo(
        new URL("../images/talentproof-logo-mark.png", import.meta.url).href
    );

    pdf.addImage(
        logo,
        "PNG",
        139.5,
        12,
        18,
        18
    );

} catch (error) {
    console.warn("Certificate logo loading failed:", error);
}

        // Background - Charcoal
        pdf.setFillColor(32, 33, 36);
        pdf.rect(0, 0, 297, 210, "F");

        // Outer Orange Border
        pdf.setDrawColor(242, 140, 40);
        pdf.setLineWidth(2);
        pdf.rect(8, 8, 281, 194);

        // Inner Light Orange Border
        pdf.setDrawColor(255, 180, 94);
        pdf.setLineWidth(0.8);
        pdf.rect(13, 13, 271, 184);

        // Brand
        pdf.setTextColor(242, 140, 40);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(19);

        pdf.text("TALENTPROOF AI", 148.5, 38, {
    align: "center"
});

        // Decorative Orange Line
        pdf.setDrawColor(242, 140, 40);
        pdf.setLineWidth(1);
        pdf.line(105, 42, 192, 42);

        // Main Heading
        pdf.setTextColor(248, 247, 242);
        pdf.line(105, 45, 192, 45);

        pdf.text("CERTIFICATE OF ACHIEVEMENT", 148.5, 60, {
            align: "center"
        });

        // Subtitle
        pdf.setTextColor(184, 184, 179);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(12);

        pdf.text(
            "This certificate is proudly presented to",
            148.5,
            78,
            { align: "center" }
        );

        // Student Name
        pdf.setTextColor(255, 180, 94);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(25);

        pdf.text(
            String(studentName).substring(0, 45),
            148.5,
            98,
            {
                align: "center",
                maxWidth: 240
            }
        );

        // Achievement Text
        pdf.setTextColor(248, 247, 242);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(13);

        pdf.text(
            "For successfully completing the skills assessment in",
            148.5,
            115,
            { align: "center" }
        );

        // Skill Name
        pdf.setTextColor(242, 140, 40);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(21);

        pdf.text(String(skillName), 148.5, 132, {
            align: "center",
            maxWidth: 240
        });

        // Score
        pdf.setTextColor(255, 180, 94);
        pdf.setFontSize(18);

        pdf.text(
            "Achievement Score: " + score + "%",
            148.5,
            150,
            { align: "center" }
        );

        // Date and Certificate ID
        pdf.setTextColor(220, 220, 212);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);

        pdf.text("Issue Date: " + issueDate, 25, 173);
        pdf.text("Certificate ID: " + certificateID, 25, 183);

        // Signature Line
        pdf.setDrawColor(242, 140, 40);
        pdf.line(220, 173, 270, 173);

        pdf.setTextColor(248, 247, 242);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);

        pdf.text("TALENTPROOF AI", 245, 181, {
            align: "center"
        });

        // Disclaimer
        pdf.setTextColor(184, 184, 179);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);

        pdf.text(
            "Practice assessment achievement certificate. Not an accredited qualification.",
            148.5,
            193,
            { align: "center" }
        );

        // Download PDF
        pdf.save("TALENTPROOF-Certificate-" + certificateID + ".pdf");

        alert("Congratulations! Your certificate has been generated and saved.");

    } catch (error) {

        console.error("Certificate Error:", error);

        alert(
            "Certificate generate nahi ho saka.\n\n" +
            error.message
        );
    }
}


// ==========================================
// 4. ASSESSMENT QUESTIONS
// ==========================================

const questionsData = {

    // DIGITAL MARKETING

    "Digital Marketing": [
        {
            question: "What is SEO?",
            options: [
                "Search Engine Optimization",
                "Social Email Operation",
                "System Engine Order",
                "Search Entry Online"
            ],
            answer: 0,
            explanation: "SEO improves a website's visibility in search engine results."
        },
        {
            question: "Which platform is commonly used for professional networking?",
            options: ["Instagram", "LinkedIn", "Pinterest", "Snapchat"],
            answer: 1,
            explanation: "LinkedIn is a professional networking platform."
        },
        {
            question: "What is the main purpose of social media marketing?",
            options: [
                "Delete websites",
                "Build brand awareness and engagement",
                "Repair computers",
                "Create operating systems"
            ],
            answer: 1,
            explanation: "Social media marketing helps businesses connect with audiences."
        },
        {
            question: "What does CTR stand for?",
            options: [
                "Click Through Rate",
                "Content Traffic Report",
                "Creative Text Result",
                "Customer Time Record"
            ],
            answer: 0,
            explanation: "CTR measures the percentage of people who click a link after seeing it."
        },
        {
            question: "Which tool is used for website analytics?",
            options: ["Google Analytics", "MS Paint", "Notepad", "Calculator"],
            answer: 0,
            explanation: "Google Analytics helps measure website traffic and user behavior."
        },
        {
            question: "What is a target audience?",
            options: [
                "A group of intended customers",
                "A computer program",
                "A website address",
                "A graphic file"
            ],
            answer: 0,
            explanation: "A target audience is the group a marketing campaign aims to reach."
        },
        {
            question: "What does PPC mean?",
            options: [
                "Pay Per Click",
                "Post Page Content",
                "Public Profile Creator",
                "Personal Project Code"
            ],
            answer: 0,
            explanation: "PPC is an advertising model where advertisers pay per click."
        },
        {
            question: "Which metric measures audience interaction?",
            options: [
                "Engagement Rate",
                "Screen Resolution",
                "File Size",
                "Page Width"
            ],
            answer: 0,
            explanation: "Engagement rate measures audience interactions with content."
        },
        {
            question: "What is a marketing campaign?",
            options: [
                "A planned set of promotional activities",
                "A computer keyboard",
                "A coding language",
                "A file folder"
            ],
            answer: 0,
            explanation: "A campaign is a coordinated set of marketing activities."
        },
        {
            question: "What is the purpose of email marketing?",
            options: [
                "Communicate promotional messages with an audience",
                "Edit photographs",
                "Build computer hardware",
                "Design operating systems"
            ],
            answer: 0,
            explanation: "Email marketing helps businesses communicate with subscribers and customers."
        }
    ],

    // GRAPHIC DESIGNING

    "Graphic Designing": [
        {
            question: "What is typography?",
            options: [
                "The art of arranging text",
                "Video recording",
                "Website hosting",
                "Data storage"
            ],
            answer: 0,
            explanation: "Typography is the style and arrangement of text."
        },
        {
            question: "Which colors make purple?",
            options: [
                "Red and Blue",
                "Yellow and Green",
                "Black and White",
                "Orange and Green"
            ],
            answer: 0,
            explanation: "Red and blue combine to create purple."
        },
        {
            question: "What is a vector graphic?",
            options: [
                "An image made using mathematical paths",
                "A music file",
                "A video format",
                "A spreadsheet"
            ],
            answer: 0,
            explanation: "Vector graphics use paths and can scale without losing quality."
        },
        {
            question: "Which format supports transparent backgrounds?",
            options: ["PNG", "MP3", "TXT", "WAV"],
            answer: 0,
            explanation: "PNG supports transparency."
        },
        {
            question: "What is branding?",
            options: [
                "Creating a recognizable business identity",
                "Deleting images",
                "Writing computer code",
                "Compressing videos"
            ],
            answer: 0,
            explanation: "Branding establishes a recognizable identity for a business."
        },
        {
            question: "What does RGB stand for?",
            options: [
                "Red Green Blue",
                "Royal Graphic Base",
                "Red Gold Black",
                "Raster Grid Board"
            ],
            answer: 0,
            explanation: "RGB is an additive color model."
        },
        {
            question: "Which software is commonly used for vector design?",
            options: [
                "Adobe Illustrator",
                "Microsoft Word",
                "VLC Player",
                "Notepad"
            ],
            answer: 0,
            explanation: "Adobe Illustrator is commonly used for vector graphics."
        },
        {
            question: "What is visual hierarchy?",
            options: [
                "Organizing elements by importance",
                "Random placement of objects",
                "Deleting design layers",
                "Changing file names"
            ],
            answer: 0,
            explanation: "Visual hierarchy guides viewers through design elements."
        },
        {
            question: "What is a logo?",
            options: [
                "A visual symbol representing a brand",
                "A video transition",
                "A database table",
                "A sound effect"
            ],
            answer: 0,
            explanation: "A logo is a visual identifier for a brand."
        },
        {
            question: "What is the CMYK color model mainly used for?",
            options: [
                "Printing",
                "Audio editing",
                "Web hosting",
                "Video recording"
            ],
            answer: 0,
            explanation: "CMYK is commonly used in color printing."
        }
    ],

    // WEBSITE DESIGNING

    "Website Designing": [
        {
            question: "What does HTML stand for?",
            options: [
                "HyperText Markup Language",
                "High Transfer Machine Language",
                "Hyper Tool Making Language",
                "Home Text Management Language"
            ],
            answer: 0,
            explanation: "HTML structures content on web pages."
        },
        {
            question: "What is CSS used for?",
            options: [
                "Styling web pages",
                "Managing databases",
                "Recording videos",
                "Sending emails"
            ],
            answer: 0,
            explanation: "CSS controls the visual presentation of web pages."
        },
        {
            question: "Which language adds interactivity to websites?",
            options: [
                "JavaScript",
                "HTML only",
                "CSS only",
                "SQL only"
            ],
            answer: 0,
            explanation: "JavaScript adds dynamic behavior and interactivity."
        },
        {
            question: "What does URL stand for?",
            options: [
                "Uniform Resource Locator",
                "Universal Record Link",
                "User Reference Line",
                "United Resource List"
            ],
            answer: 0,
            explanation: "A URL identifies the location of a resource on the web."
        },
        {
            question: "Which HTML tag creates a hyperlink?",
            options: ["<a>", "<p>", "<h1>", "<div>"],
            answer: 0,
            explanation: "The anchor tag creates hyperlinks."
        },
        {
            question: "What does responsive design mean?",
            options: [
                "A layout that adapts to different screen sizes",
                "A website with no images",
                "A website that only works on desktop",
                "A website without CSS"
            ],
            answer: 0,
            explanation: "Responsive design adapts layouts to different devices."
        },
        {
            question: "Which CSS property changes text color?",
            options: ["color", "margin", "padding", "display"],
            answer: 0,
            explanation: "The color property sets text color."
        },
        {
            question: "Which tag creates the largest standard HTML heading?",
            options: ["<h1>", "<h6>", "<p>", "<small>"],
            answer: 0,
            explanation: "H1 is the largest standard HTML heading level."
        },
        {
            question: "What is the purpose of a website navigation menu?",
            options: [
                "Help visitors find pages",
                "Change the computer password",
                "Edit photographs",
                "Compress audio"
            ],
            answer: 0,
            explanation: "Navigation helps visitors move around a website."
        },
        {
            question: "What does DOM stand for?",
            options: [
                "Document Object Model",
                "Digital Order Management",
                "Data Online Method",
                "Design Output Module"
            ],
            answer: 0,
            explanation: "The DOM represents a web document as objects."
        }
    ],

    // VIDEO EDITING

    "Video Editing": [
        {
            question: "What is video editing?",
            options: [
                "Arranging and modifying video clips",
                "Creating databases",
                "Building hardware",
                "Writing spreadsheets"
            ],
            answer: 0,
            explanation: "Video editing involves arranging and modifying footage."
        },
        {
            question: "What is a video transition?",
            options: [
                "An effect between two clips",
                "A file folder",
                "A sound device",
                "A camera battery"
            ],
            answer: 0,
            explanation: "Transitions connect one clip to another."
        },
        {
            question: "What does FPS mean?",
            options: [
                "Frames Per Second",
                "Files Per Screen",
                "Fast Picture System",
                "Frame Processing Software"
            ],
            answer: 0,
            explanation: "FPS describes the number of frames displayed per second."
        },
        {
            question: "What is a timeline?",
            options: [
                "An area for arranging video and audio clips",
                "A photo filter",
                "A storage device",
                "A website menu"
            ],
            answer: 0,
            explanation: "The timeline organizes media clips over time."
        },
        {
            question: "Which format is commonly used for video exports?",
            options: ["MP4", "DOCX", "XLSX", "TXT"],
            answer: 0,
            explanation: "MP4 is a widely used video container format."
        },
        {
            question: "What is color grading?",
            options: [
                "Adjusting the visual colors and mood of footage",
                "Adding subtitles only",
                "Removing audio",
                "Changing file names"
            ],
            answer: 0,
            explanation: "Color grading adjusts footage colors and visual mood."
        },
        {
            question: "What is a keyframe?",
            options: [
                "A point that defines a value in an animation",
                "A keyboard button",
                "A video file type",
                "A camera lens"
            ],
            answer: 0,
            explanation: "Keyframes define animation values at specific points in time."
        },
        {
            question: "What is B-roll?",
            options: [
                "Supplementary footage",
                "A video resolution",
                "A sound format",
                "A camera setting"
            ],
            answer: 0,
            explanation: "B-roll adds supporting visuals to the main footage."
        },
        {
            question: "What is audio mixing?",
            options: [
                "Balancing different audio elements",
                "Cropping photographs",
                "Creating website menus",
                "Changing video resolution"
            ],
            answer: 0,
            explanation: "Audio mixing balances levels and different sound elements."
        },
        {
            question: "What is the purpose of subtitles?",
            options: [
                "Display spoken dialogue as text",
                "Increase video brightness",
                "Change camera angles",
                "Remove video clips"
            ],
            answer: 0,
            explanation: "Subtitles display spoken dialogue in written form."
        }
    ]
};

// ==========================================
// 5. QUIZ VARIABLES
// ==========================================

let selectedSkill = "";
let currentQuestion = 0;
let userAnswers = [];
let currentQuestions = [];

// ==========================================
// 6. START ASSESSMENT
// ==========================================

startButtons.forEach(button => {

    button.addEventListener("click", () => {

        selectedSkill = button.dataset.skill;
        currentQuestions = questionsData[selectedSkill];

        if (!currentQuestions) {
            alert("Assessment not available.");
            return;
        }

        currentQuestion = 0;

        userAnswers = new Array(
            currentQuestions.length
        ).fill(null);

        displayQuestion();

        assessmentArea.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

});

// ==========================================
// 7. DISPLAY QUESTION
// ==========================================

function displayQuestion() {

    const question = currentQuestions[currentQuestion];

    const progress =
        ((currentQuestion + 1) / currentQuestions.length) * 100;

    assessmentArea.innerHTML = `

        <div class="quiz-card">

            <div class="quiz-top">

                <div>
                    <span class="quiz-label">
                        CURRENT ASSESSMENT
                    </span>

                    <h2>${escapeHTML(selectedSkill)}</h2>
                </div>

                <span class="question-counter">
                    Question ${currentQuestion + 1}
                    / ${currentQuestions.length}
                </span>

            </div>

            <div class="progress-container">
                <div class="progress-bar">
                    <div class="progress-fill"
                         style="width: ${progress}%">
                    </div>
                </div>
            </div>

            <h3 class="question-title">
                ${escapeHTML(question.question)}
            </h3>

            <div class="options-list">

                ${question.options.map((option, index) => `

                    <button
                        class="option-btn ${
                            userAnswers[currentQuestion] === index
                                ? "selected"
                                : ""
                        }"
                        data-index="${index}"
                        type="button">

                        <span class="option-letter">
                            ${String.fromCharCode(65 + index)}
                        </span>

                        <span class="option-text">
                            ${escapeHTML(option)}
                        </span>

                    </button>

                `).join("")}

            </div>

            <div class="quiz-navigation">

                <button
                    id="previousBtn"
                    class="nav-btn secondary"
                    type="button"
                    ${currentQuestion === 0 ? "disabled" : ""}>

                    ← Previous

                </button>

                <button
                    id="nextBtn"
                    class="nav-btn primary"
                    type="button">

                    ${
                        currentQuestion === currentQuestions.length - 1
                            ? "Submit Assessment"
                            : "Next Question →"
                    }

                </button>

            </div>

        </div>

    `;

    // SELECT ANSWER

    document.querySelectorAll(".option-btn").forEach(button => {

        button.addEventListener("click", () => {

            const selectedIndex = Number(button.dataset.index);

            userAnswers[currentQuestion] = selectedIndex;

            document.querySelectorAll(".option-btn").forEach(option => {
                option.classList.remove("selected");
            });

            button.classList.add("selected");

        });

    });

    // PREVIOUS QUESTION

    document.getElementById("previousBtn")
        .addEventListener("click", () => {

            if (currentQuestion > 0) {
                currentQuestion--;
                displayQuestion();
            }

        });

    // NEXT QUESTION / SUBMIT

    document.getElementById("nextBtn")
        .addEventListener("click", () => {

            if (userAnswers[currentQuestion] === null) {
                alert("Please select an answer before continuing.");
                return;
            }

            if (currentQuestion < currentQuestions.length - 1) {

                currentQuestion++;
                displayQuestion();

            } else {

                submitAssessment();

            }

        });

}


// ==========================================
// 8. SMART ASSESSMENT FEEDBACK AND SAVE RESULT
// ==========================================

async function submitAssessment() {

    const correctQuestions = currentQuestions.filter(
        (question, index) => question.answer === userAnswers[index]
    );

    const incorrectQuestions = currentQuestions.filter(
        (question, index) => question.answer !== userAnswers[index]
    );

    const totalQuestions = currentQuestions.length;
    const correctAnswers = correctQuestions.length;

    const percentage = Math.round(
        (correctAnswers / totalQuestions) * 100
    );

    let performanceLevel = "";
    let performanceMessage = "";

    if (percentage >= 90) {
        performanceLevel = "Excellent";
        performanceMessage = "Outstanding performance! You have excellent knowledge of this skill.";
    } else if (percentage >= 80) {
        performanceLevel = "Very Good";
        performanceMessage = "Great work! You have demonstrated strong understanding.";
    } else if (percentage >= 60) {
        performanceLevel = "Good";
        performanceMessage = "Good effort! Keep practicing to strengthen your knowledge.";
    } else if (percentage >= 40) {
        performanceLevel = "Beginner";
        performanceMessage = "You are making progress. Focus on learning the basic concepts.";
    } else {
        performanceLevel = "Needs Improvement";
        performanceMessage = "Do not give up! Review the basics and practice regularly.";
    }

    const strengthsHTML = correctQuestions.length
        ? correctQuestions.map(question => `
            <li>${escapeHTML(question.question)}</li>
        `).join("")
        : "<li>Keep practicing to build your strengths.</li>";

    const improvementsHTML = incorrectQuestions.length
        ? incorrectQuestions.map(question => `
            <li>
                <strong>${escapeHTML(question.question)}</strong>
                <p>Correct Answer: ${escapeHTML(String(question.options[question.answer]))}</p>
                ${question.explanation
                    ? `<p>${escapeHTML(question.explanation)}</p>`
                    : ""}
            </li>
        `).join("")
        : "<li>Excellent! No incorrect answers. Continue learning advanced concepts.</li>";

    let recommendation = "";

    if (percentage >= 80) {
        recommendation = "Move towards advanced topics and try practical projects to improve your expertise.";
    } else if (percentage >= 60) {
        recommendation = "Review the questions you missed and practice this skill with small projects.";
    } else {
        recommendation = "Start with the fundamentals, study each topic carefully, and retake this assessment after practice.";
    }

    assessmentArea.innerHTML = `

        <div class="result-card">

            <span class="result-icon">🏆</span>

            <h2>Assessment Completed!</h2>

            <p class="result-skill">
                ${escapeHTML(selectedSkill)}
            </p>

            <div class="score-circle">
                <span>${percentage}%</span>
            </div>

            <h3>
                ${correctAnswers} / ${totalQuestions} Correct Answers
            </h3>

            <div class="smart-performance">
                <h3>Performance Level: ${performanceLevel}</h3>
                <p>${performanceMessage}</p>
            </div>

            <div class="feedback-section">
                <h3>💪 Your Strengths</h3>
                <ul>${strengthsHTML}</ul>
            </div>

            <div class="feedback-section">
                <h3>📚 Areas to Improve</h3>
                <ul>${improvementsHTML}</ul>
            </div>

            <div class="feedback-section">
                <h3>🚀 Recommended Next Steps</h3>
                <p>${recommendation}</p>
            </div>

            <p class="result-note">
                This is an assessment practice score,
                not an accredited professional certification.
            </p>

${percentage >= 70 ? `
    <button
        id="certificateBtn"
        class="nav-btn primary"
        type="button">
        🎓 Download Achievement Certificate
    </button>
` : `
    <p class="result-note">
        Certificate ke liye kam az kam 70% score zaroori hai.
        Practice karein aur dobara try karein!
    </p>
`}

            

            <button id="retryBtn" class="nav-btn primary" type="button">
                Try Again
            </button>

            <button id="backBtn" class="nav-btn secondary" type="button">
                Back to Skills
            </button>

        </div>
    `;

    
const retryBtn = document.getElementById("retryBtn");
const backBtn = document.getElementById("backBtn");
const certificateBtn = document.getElementById("certificateBtn");

if (certificateBtn) {
    certificateBtn.addEventListener("click", () => {
        downloadCertificate(selectedSkill, percentage);
    });
}


    retryBtn.disabled = true;
    retryBtn.textContent = "Saving Result...";

    try {

        const savedUser = sessionStorage.getItem("talentproof_user");

        if (!savedUser) {
            throw new Error("User information not found. Please login again.");
        }

        const user = JSON.parse(savedUser);

        if (!user.id) {
            throw new Error("User ID not found. Please login again.");
        }

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/results`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`,
                    "Prefer": "return=minimal"
                },
                body: JSON.stringify({
                    user_id: user.id,
                    skill_name: selectedSkill,
                    score: percentage
                })
            }
        );

        if (!response.ok) {
            const errorDetails = await response.text();
            throw new Error(errorDetails || "Unable to save assessment result.");
        }

        console.log("Assessment result saved successfully!");
        retryBtn.textContent = "Try Again";

    } catch (error) {

        console.error("Result Save Error:", error);
        retryBtn.textContent = "Try Again";

        alert(
            "Assessment completed, but result could not be saved.\n\n" +
            error.message
        );

    } finally {
        retryBtn.disabled = false;
    }

    retryBtn.addEventListener("click", () => {

        currentQuestion = 0;

        userAnswers = new Array(
            currentQuestions.length
        ).fill(null);

        displayQuestion();

    });

    backBtn.addEventListener("click", () => {

        assessmentArea.innerHTML = "";

        parentSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

}


// ==========================================
// 9. LOGOUT
// ==========================================

if (logoutBtn) {

    logoutBtn.addEventListener("click", async () => {

        logoutBtn.disabled = true;

        try {

            await fetch(`${SUPABASE_URL}/auth/v1/logout`, {

                method: "POST",

                headers: {
                    "apikey": SUPABASE_PUBLISHABLE_KEY,
                    "Authorization": `Bearer ${accessToken}`
                }

            });

        } catch (error) {

            console.error("Logout error:", error);

        } finally {

            sessionStorage.removeItem("talentproof_access_token");
            sessionStorage.removeItem("talentproof_user");

            window.location.replace("auth.html");

        }

    });

}

// ==========================================
// 10. FOOTER YEAR
// ==========================================

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}

// ==========================================
// 11. SYSTEM READY
// ==========================================

console.log("TALENTPROOF AI Assessment System Ready!");
