const form = document.querySelector(".form");
const submitBtn = document.querySelector("button");

const nameInput = document.querySelector("#name");
const studyInput = document.querySelector("#duration");
const breakInput = document.querySelector("#break");
const cycleInput = document.querySelector("#cycles");

const nameError = document.querySelector("#nameError");
const durationError = document.querySelector("#durationError");
const breakError = document.querySelector("#breakError");
const cycleError = document.querySelector("#cycleError");
const error = document.querySelector("#error");

const dashboard = document.querySelector(".dashboard");
const setupForm = document.querySelector("#setupForm")
const checkStatus = document.querySelector("#status");
const timerText = document.querySelector("#timer");
const progressBar = document.querySelector("#progressBar");
const cycleText = document.querySelector("#cycleText");
const quote = document.querySelector("#quote");

const pauseBtn = document.querySelector("#pauseBtn");
const resumeBtn = document.querySelector("#resumeBtn");

const progress = document.querySelector("#progress");

const historyList = document.querySelector("#historyList");

dashboard.style.display = "none";

let currentUser = null;
let intervalId = null;
let remainingTime = 0;
let isPaused = false;
let currentPhase = "study";
let currentCycle = 1;
let totalPhaseTime = 0;
let autoSaveInterval = null;

function clearErrors() {
    error.textContent = "";
    nameError.textContent = "";
    durationError.textContent = "";
    breakError.textContent = "";
    cycleError.textContent = "";
}

function formValidate() {
    clearErrors();
    const user = {
        sessionName: nameInput.value.trim(),
        studyDuration: Number(studyInput.value),
        breakDuration: Number(breakInput.value),
        cycle: Number(cycleInput.value)
    };

    let isValid = true;

    if (!user.sessionName || user.sessionName.length < 3) {
        nameError.textContent = "Minimum 3 characters required";
        isValid = false;
    }

    if (!user.studyDuration || user.studyDuration < 5) {
        durationError.textContent = "Minimum 5 minutes required";
        isValid = false;
    }

    if (!user.breakDuration || user.breakDuration > 2) {
        breakError.textContent = "Break is only for 2 min";
        isValid = false;
    }

    if (!user.cycle || user.cycle < 1) {
        cycleError.textContent = "Minimum 1 cycle is required";
        isValid = false;
    }

    submitBtn.disabled = !isValid;

    if (isValid) {
        currentUser = user;
    }

    return isValid;
}

function startStudyTimer() {
    fetchQuote();
    clearInterval(intervalId);
    saveRunningSession()
    currentPhase = "study";
    checkStatus.textContent = "Studying";

    remainingTime = currentUser.studyDuration * 60;
    totalPhaseTime = remainingTime;

    upadateProgressBar();

    intervalId = setInterval(() => {

        if (isPaused) return;

        remainingTime--;

        updateTimer();
        upadateProgressBar();

        if (remainingTime <= 0) {
            clearInterval(intervalId);
            currentPhase = "break";
            startBreakTimer();
        }
    }, 1000);
}

function startBreakTimer() {
    saveRunningSession();
    if (currentCycle >= currentUser.cycle) {
        endSession();
        return;
    }
    clearInterval(intervalId);
    currentPhase = "break";
    checkStatus.textContent = "Break";

    remainingTime = currentUser.breakDuration * 60;
    totalPhaseTime = remainingTime;

    upadateProgressBar();

    intervalId = setInterval(() => {
        if (isPaused) return;

        remainingTime--;
        updateTimer();
        upadateProgressBar()

        if (remainingTime <= 0) {
            clearInterval(intervalId);
            currentCycle++;
            currentPhase = "study";
            startStudyTimer();
        }
    }, 1000);
}

function updateTimer() {
    const min = Math.floor(remainingTime / 60);
    const sec = remainingTime % 60;
    timerText.textContent = String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0");

    cycleText.textContent = `Cycle ${currentCycle} of ${currentUser.cycle}`;

}

function endSession() {
    clearInterval(intervalId);
    clearInterval(autoSaveInterval);
    checkStatus.textContent = "Session Complete";
    progressBar.style.width = "100%";
    localStorage.removeItem("running_session");
    saveSessionHistory();
    renderSessionHistory();
}

function upadateProgressBar() {
    if (!totalPhaseTime) return;

    const progressPercent = ((totalPhaseTime - remainingTime) / totalPhaseTime) * 100;

    progressBar.style.width = `${progressPercent}%`
}

pauseBtn.classList.add("pause-style");
pauseBtn.addEventListener("click", () => {
    if (!currentUser) return;

    if (!isPaused) {
        isPaused = true;
        checkStatus.textContent = "Paused▶️";
        pauseBtn.textContent = "Resume";
         pauseBtn.classList.remove("pause-style");
        pauseBtn.classList.add("resume-style");
        saveRunningSession();
    } else {
        isPaused = false;
        checkStatus.textContent = currentPhase === "study" ? "Studying" : "Break";
        pauseBtn.textContent = "Pause";
        pauseBtn.classList.remove("resume-style");
        pauseBtn.classList.add("pause-style");
        saveRunningSession();
    }
});

async function fetchQuote() {
    quote.textContent = "Loading...";
    try {
        const res = await fetch("https://random-quotes-freeapi.vercel.app/api/random")
        console.log(res)
        const data = await res.json();
        console.log(data);


        quote.textContent = data.quote;
    } catch {
        quote.textContent = "Relax , you earned this break"
    }
}

function continueTimer() {
    clearInterval(intervalId);

    intervalId = setInterval(() => {
        if (isPaused) return;

        remainingTime--;

        updateTimer();
        upadateProgressBar();

        if (remainingTime <= 0) {
            clearInterval(intervalId);

            if (currentPhase === "study") {
                currentPhase = "break";
                startBreakTimer();
            } else {
                currentCycle++;
                currentPhase = "study";
                startStudyTimer();
            }
        }
    }, 100);
}


function saveRunningSession() {
    if (!currentUser) return;

    const sessionData = {
        currentUser,
        remainingTime,
        currentCycle,
        currentPhase,
        isPaused
    };

    localStorage.setItem("running_session", JSON.stringify(sessionData));
    console.log("Session auto-saved");
}

function restoreRunningSession() {
    const saved = localStorage.getItem("running_session");
    if (!saved) {
        return;
    }

    const data = JSON.parse(saved);

    currentUser = data.currentUser;
    remainingTime = data.remainingTime;
    currentCycle = data.currentCycle;
    currentPhase = data.currentPhase;
    isPaused = data.isPaused;

    setupForm.style.display = "none";
    dashboard.style.display = "block";

    checkStatus.textContent = currentPhase == "study" ? "Studying" : "Break";

    totalPhaseTime = currentPhase == "study" ? currentUser.studyDuration * 60 : currentUser.breakDuration * 60;

    updateTimer();
    upadateProgressBar();

    pauseBtn.textContent = isPaused ? "Resume" : "Pause";
    pauseBtn.classList.remove("pause-style", "resume-style");
    pauseBtn.classList.add(isPaused ? "resume-style" : "pause-style");

    continueTimer();

    clearInterval(autoSaveInterval);
    autoSaveInterval = setInterval(() => {
        saveRunningSession();
    }, 1000);
}

function getTotalStudyTime() {
    return currentUser.studyDuration * currentUser.cycle;
}

function saveSessionHistory() {
    const history = JSON.parse(
        localStorage.getItem("Session_history")
    ) || [];
    history.push({
        sessionName: currentUser.sessionName,
        totalStudyTime: getTotalStudyTime(),
        completed: true,

    });

    localStorage.setItem("Session_history", JSON.stringify(history));
}

function renderSessionHistory() {
    historyList.innerHTML = "";

    const history = JSON.parse(localStorage.getItem("Session_history")) || [];

    if (history.length === 0) {
        historyList.innerHTML = "<li>No Sessions yet </li>";
        return;
    }

    history.forEach((session, index) => {
        const li = document.createElement("li");

        li.innerHTML = `
         Session Name : <strong>${session.sessionName} </strong> <br>
        Study Time : ${session.totalStudyTime} min <br>      
        `;

        li.addEventListener('click', () => {
            showSessionSummary(session);
        });
        historyList.appendChild(li);
    });
}

function showSessionSummary(session) {
    alert(
        `Session Summary\n\n` +
        `Name: ${session.sessionName}\n` +
        `Total Study Time: ${session.totalStudyTime} minutes\n`
       
    )
}

setupForm.addEventListener('input', formValidate);
setupForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const isValid = formValidate();
    if (!isValid) {
        return;
    }
    error.textContent = "form submitted successfully";
    error.style.color = "green";

    setupForm.style.display = "none";
    dashboard.style.display = "block";

    currentCycle = 1;
    autoSaveInterval = setInterval(() => {
        saveRunningSession();
    }, 10000);
    startStudyTimer();
});

window.addEventListener('load', () => {
    const running = localStorage.getItem("running_session");

    if (running) {
        restoreRunningSession();
    } else {
        setupForm.style.display = "block";
        dashboard.style.display = "none";
    }
    renderSessionHistory();
})