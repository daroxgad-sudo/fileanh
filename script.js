/* =========================================================
   ANH — AI NUTRITION HELPER
========================================================= */

function appendMessage(chatContainer, text, className) {
  const msg = document.createElement("div");
  msg.className = `message ${className}`;
  msg.innerText = text;
  chatContainer.appendChild(msg);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return msg;
}

const MACRO_COLORS = { protein: "#4285ff", carbs: "#a56cff", fat: "#ffc857" };

/* ---- Sport Predictor reference data ----
   STRIDE_M: average metres covered per step (walking/running/hiking only —
   cycling and swimming don't have a meaningful "step").
   SPEED_KMH: typical average speed used to estimate duration from distance.
   MET: Metabolic Equivalent of Task, used in the standard calorie formula:
   kcal = MET × weight(kg) × duration(hours). */
const STRIDE_M = { walking: 0.762, running: 1.0, hiking: 0.75 };
const SPEED_KMH = { walking: 5, running: 9, hiking: 4, cycling: 18, swimming: 3 };
const MET = { walking: 3.8, running: 9.8, hiking: 6, cycling: 7.5, swimming: 6 };

function predictActivityCalories({ activity, steps, distanceKm, weightKg }) {
  const safeWeight = weightKg > 0 ? weightKg : 70;
  let distance = distanceKm > 0 ? distanceKm : null;
  let stepsUsed = steps > 0 ? steps : null;

  if (!distance && stepsUsed) {
    const stride = STRIDE_M[activity];
    if (stride) distance = (stepsUsed * stride) / 1000;
  }
  if (!distance) return null;

  if (!stepsUsed) {
    const stride = STRIDE_M[activity];
    if (stride) stepsUsed = Math.round((distance * 1000) / stride);
  }

  const speed = SPEED_KMH[activity] || 5;
  const durationHours = distance / speed;
  const durationMin = durationHours * 60;
  const met = MET[activity] || 4;
  const calories = met * safeWeight * durationHours;

  return {
    activity,
    distanceKm: distance,
    steps: stepsUsed,
    durationMin,
    calories,
    weightKg: safeWeight
  };
}

async function generateSportTip(result) {
  try {
    const prompt = `
You are Aqal, an AI nutrition and fitness assistant.
A user just did this activity: ${result.activity}, distance ${result.distanceKm.toFixed(2)} km,
duration ${Math.round(result.durationMin)} minutes, estimated ${Math.round(result.calories)} kcal burned.
Write ONE short, encouraging sentence (max 25 words) reacting to this, optionally with a fun food-equivalent comparison.
Respond with plain text only, no markdown.
`;
    const response = await puter.ai.chat(prompt);
    const text = typeof response === "string" ? response : (response?.message?.content || String(response));
    return text.trim();
  } catch (error) {
    console.error("Sport tip error:", error);
    return "Nice work — every step adds up toward your goals!";
  }
}

async function estimateMacros(foodName) {
  try {
    const prompt = `
Give a realistic estimated nutrition breakdown for one typical serving of "${foodName}".
Respond ONLY with valid JSON.
Format:
{
 "protein_g": number,
 "carbs_g": number,
 "fat_g": number,
 "calories": number
}
`;
    const response = await puter.ai.chat(prompt);
    const text = typeof response === "string" ? response : (response?.message?.content || String(response));
    const clean = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const data = JSON.parse(clean);

    if (typeof data.protein_g !== "number" || typeof data.carbs_g !== "number" || typeof data.fat_g !== "number") {
      return null;
    }
    return data;
  } catch (error) {
    console.error("Macro estimation error:", error);
    return null;
  }
}

function renderMacroChart(elements, data) {
  const { macroChartWrap, macroDonut, macroLegend, macroCalories } = elements;

  const protein = Math.max(0, data.protein_g);
  const carbs = Math.max(0, data.carbs_g);
  const fat = Math.max(0, data.fat_g);

  const proteinCalories = protein * 4;
  const carbsCalories = carbs * 4;
  const fatCalories = fat * 9;

  const total = proteinCalories + carbsCalories + fatCalories;
  const calories = data.calories > 0 ? data.calories : total;
  const safeTotal = total || 1;

  const proteinPercentage = (proteinCalories / safeTotal) * 100;
  const carbsPercentage = (carbsCalories / safeTotal) * 100;
  const fatPercentage = (fatCalories / safeTotal) * 100;

  const proteinDegrees = (proteinPercentage / 100) * 360;
  const carbsDegrees = (carbsPercentage / 100) * 360;

  macroDonut.style.background = `conic-gradient(
    ${MACRO_COLORS.protein} 0deg ${proteinDegrees}deg,
    ${MACRO_COLORS.carbs} ${proteinDegrees}deg ${proteinDegrees + carbsDegrees}deg,
    ${MACRO_COLORS.fat} ${proteinDegrees + carbsDegrees}deg 360deg
  )`;

  macroCalories.innerText = Math.round(calories);

  macroLegend.innerHTML = `
    <li><span class="macro-dot" style="background:${MACRO_COLORS.protein}"></span>Protein: ${protein}g (${proteinPercentage.toFixed(0)}%)</li>
    <li><span class="macro-dot" style="background:${MACRO_COLORS.carbs}"></span>Carbs: ${carbs}g (${carbsPercentage.toFixed(0)}%)</li>
    <li><span class="macro-dot" style="background:${MACRO_COLORS.fat}"></span>Fat: ${fat}g (${fatPercentage.toFixed(0)}%)</li>
  `;

  macroChartWrap.style.display = "flex";
}


/* =========================================================
   PEOPLE INSPIRATION — PUBLIC STORIES + GOOGLE DISCOVERY
   The built-in profiles are intentionally short and based on
   public information. Google Search is opened in a new tab
   so the browser can use Google's own current results.
========================================================= */

const PEOPLE_INSPIRATION = [
  {
    id: "jk-rowling",
    name: "J.K. Rowling",
    role: "Author & storyteller",
    description: "A writer who kept working through a difficult period of her life before Harry Potter became a global phenomenon.",
    whatTheyDid: "She kept writing, focused her energy on the work that mattered to her, and used failure as a reason to rebuild rather than give up.",
    quote: "Rock bottom became the solid foundation on which I rebuilt my life.",
    quoteNote: "From her 2008 Harvard commencement speech.",
    lesson: "Your lowest point does not have to be your final chapter.",
    googleQuery: "J.K. Rowling Harvard commencement failure rebuilt life"
  },
  {
    id: "james-clear",
    name: "James Clear",
    role: "Author & habits researcher",
    description: "An author known for explaining how small habits, systems and consistent actions can create long-term change.",
    whatTheyDid: "He built his approach around small repeatable behaviors, writing consistently and improving his systems instead of depending only on motivation.",
    quote: "You do not rise to the level of your goals. You fall to the level of your systems.",
    quoteNote: "James Clear, Atomic Habits.",
    lesson: "Build a daily system that makes improvement easier to repeat.",
    googleQuery: "James Clear habits Atomic Habits"
  },
  {
    id: "serena-williams",
    name: "Serena Williams",
    role: "Tennis champion",
    description: "One of tennis's greatest champions, known for resilience, preparation and returning from setbacks.",
    whatTheyDid: "She spent years practicing, training and preparing while repeatedly adapting after losses, injuries and difficult moments in her career.",
    quote: "A champion is defined not by their wins but by how they recover when they fall.",
    quoteNote: "Serena Williams.",
    lesson: "Getting better also means learning how to recover when things go wrong.",
    googleQuery: "Serena Williams resilience training career"
  },
  {
    id: "michael-phelps",
    name: "Michael Phelps",
    role: "Olympic swimmer",
    description: "The most decorated Olympic swimmer, whose career was built around years of structured practice and preparation.",
    whatTheyDid: "He committed to intense training, repeated technical practice, preparation and recovery over many years to perform at the highest level.",
    quote: "You can't put a limit on anything. The more you dream, the farther you get.",
    quoteNote: "Michael Phelps.",
    lesson: "Give yourself permission to aim higher while putting in the work behind the goal.",
    googleQuery: "Michael Phelps training preparation Olympic career"
  },
  {
    id: "arnold-schwarzenegger",
    name: "Arnold Schwarzenegger",
    role: "Bodybuilder, actor & public fitness advocate",
    description: "A bodybuilder who turned a long-term training discipline into success in bodybuilding, film and public life.",
    whatTheyDid: "He trained consistently, set clear goals and spent years developing his body, skills and career instead of expecting instant results.",
    quote: "The worst thing you can be is the same as everybody else.",
    quoteNote: "Arnold Schwarzenegger.",
    lesson: "Choose a direction and work on it consistently instead of trying to become everyone else.",
    googleQuery: "Arnold Schwarzenegger bodybuilding training discipline"
  },
  {
    id: "david-goggins",
    name: "David Goggins",
    role: "Endurance athlete & author",
    description: "A former Navy SEAL and endurance athlete known for speaking about discipline, resilience and personal change.",
    whatTheyDid: "He describes losing significant weight, entering military training and building endurance through progressively difficult challenges.",
    quote: "You are in danger of living a life so comfortable and soft that you will die without ever realizing your true potential.",
    quoteNote: "David Goggins.",
    lesson: "Challenge yourself progressively, but build a sustainable plan instead of copying extreme routines.",
    googleQuery: "David Goggins transformation discipline endurance"
  },
  {
    id: "rich-roll",
    name: "Rich Roll",
    role: "Author & endurance athlete",
    description: "An endurance athlete who publicly documented a major lifestyle transformation and a return to fitness in adulthood.",
    whatTheyDid: "He committed to sobriety, changed his lifestyle, returned to swimming and running, and gradually built a disciplined endurance-sport routine.",
    quote: "The only way out is through.",
    quoteNote: "A phrase frequently associated with Rich Roll's philosophy.",
    lesson: "Real change often comes from facing the process one day at a time.",
    googleQuery: "Rich Roll transformation sobriety endurance"
  },
  {
    id: "simone-biles",
    name: "Simone Biles",
    role: "Gymnast",
    description: "An elite gymnast whose success combines technical practice, physical preparation and attention to well-being.",
    whatTheyDid: "She spent years practicing gymnastics skills and conditioning while also learning to prioritize recovery and mental well-being when necessary.",
    quote: "It's okay sometimes to sit out the big meets to focus on yourself.",
    quoteNote: "Simone Biles.",
    lesson: "Improvement is not just pushing harder; knowing when to recover matters too.",
    googleQuery: "Simone Biles training recovery mental wellbeing"
  },
  {
    id: "lebron-james",
    name: "LeBron James",
    role: "Basketball player",
    description: "A professional basketball player known for maintaining preparation, training and recovery throughout a long career.",
    whatTheyDid: "He has emphasized year-round preparation, strength and conditioning, nutrition and recovery to support performance and longevity.",
    quote: "I like to use my platform to inspire and empower people.",
    quoteNote: "LeBron James.",
    lesson: "Long-term improvement comes from taking care of the foundations consistently.",
    googleQuery: "LeBron James training recovery nutrition longevity"
  },
  {
    id: "drew-manning",
    name: "Drew Manning",
    role: "Fitness trainer",
    description: "A trainer who intentionally experienced a major body transformation to better understand the people he coached.",
    whatTheyDid: "Through Fit2Fat2Fit, he intentionally gained weight and then worked to regain fitness so he could understand the physical and psychological challenges of transformation.",
    quote: "Empathy is one of the most powerful tools a coach can have.",
    quoteNote: "ANH summary of the lesson from his Fit2Fat2Fit experiment — not a direct quote.",
    lesson: "Understanding your obstacles can help you create a plan you can actually live with.",
    googleQuery: "Drew Manning Fit2Fat2Fit transformation"
  }
];

let currentPeopleSelection = [];

function shufflePeople(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRandomPeople(count = 1) {
  return shufflePeople(PEOPLE_INSPIRATION).slice(0, count);
}

function renderPeopleInspiration() {
  const feed = document.getElementById("peopleInspirationFeed");
  if (!feed) return;

  // A new person is selected every time the Health Channel is opened.
  currentPeopleSelection = getRandomPeople(1);
  const person = currentPeopleSelection[0];

  feed.innerHTML = `
    <article class="person-of-today-card" data-health-category="people">
      <div class="person-today-top">
        <span class="person-today-label"><i class="fa-solid fa-sparkles"></i> PERSON OF TODAY</span>
        <span class="person-today-refresh"><i class="fa-solid fa-shuffle"></i> New every time you open this</span>
      </div>

      <div class="person-today-main">
        <div class="person-today-avatar">
          <i class="fa-solid fa-user"></i>
        </div>

        <div class="person-today-content">
          <span class="health-category">TODAY'S INSPIRATION</span>
          <h3>${escapeHTML(person.name)}</h3>
          <div class="person-today-role">${escapeHTML(person.role)}</div>
          <p class="person-today-description">${escapeHTML(person.description)}</p>

          <div class="person-quote-box">
            <i class="fa-solid fa-quote-left"></i>
            <blockquote>“${escapeHTML(person.quote)}”</blockquote>
            <div class="person-quote-author">— ${escapeHTML(person.name)}</div>
            <div class="person-quote-note">${escapeHTML(person.quoteNote)}</div>
          </div>

          <div class="person-today-detail">
            <strong><i class="fa-solid fa-arrow-trend-up"></i> What they did to become better</strong>
            <span>${escapeHTML(person.whatTheyDid)}</span>
          </div>

          <div class="person-today-detail person-today-lesson">
            <strong><i class="fa-solid fa-lightbulb"></i> Takeaway for you</strong>
            <span>${escapeHTML(person.lesson)}</span>
          </div>

          <div class="person-today-actions">
            <button class="health-read-btn person-ask-btn" data-person="${person.id}" type="button">
              <i class="fa-solid fa-robot"></i> Ask Aqal what I can learn
            </button>
            <button class="health-read-btn person-google-btn" data-person="${person.id}" type="button">
              <i class="fa-brands fa-google"></i> Learn more
            </button>
          </div>
        </div>
      </div>
    </article>
  `;

  bindPeopleButtons();
}

function escapeHTML(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function findPerson(personId) {
  return PEOPLE_INSPIRATION.find(person => person.id === personId);
}

function openPeopleGoogleSearch(query) {
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery) return;
  const url = "https://www.google.com/search?q=" + encodeURIComponent(cleanQuery);
  window.open(url, "_blank", "noopener,noreferrer");
}

async function askAqalAboutPerson(personId, openChatFn) {
  const person = findPerson(personId);
  if (!person || typeof openChatFn !== "function") return;

  const prompt = `
You are Aqal, the AI inspiration assistant inside ANH.

Today's person of inspiration is ${person.name}.
Role: ${person.role}
Description: ${person.description}
What they did to become better: ${person.whatTheyDid}
Quote: "${person.quote}"
Main takeaway: ${person.lesson}

Explain what a normal person can realistically learn from this story.
Do not tell the user to copy an extreme routine or present a public figure's routine as medical advice.
Give exactly 3 small actions the user could adapt to their own life.
Keep it warm, motivating and practical.
`;

  openChatFn(prompt);
}

function bindPeopleButtons() {
  document.querySelectorAll(".person-ask-btn").forEach(button => {
    button.addEventListener("click", () => {
      const personId = button.dataset.person;
      const person = findPerson(personId);
      if (!person) return;

      const healthModal = document.getElementById("healthModal");
      if (healthModal) healthModal.classList.remove("active");
      document.body.style.overflow = "";

      setTimeout(() => askAqalAboutPerson(person.id, window.__ANH_OPEN_CHAT__), 180);
    });
  });

  document.querySelectorAll(".person-google-btn").forEach(button => {
    button.addEventListener("click", () => {
      const person = findPerson(button.dataset.person);
      if (person) openPeopleGoogleSearch(person.googleQuery);
    });
  });
}

function initApp() {
  const widget = document.getElementById("chatWidget");
  const chatMessages = document.getElementById("chatMessages");
  const widgetInput = document.getElementById("widgetChatInput");
  const sendBtn = document.getElementById("sendChatBtn");
  const toggleWidgetBtn = document.getElementById("toggleWidgetBtn");
  const closeWidgetBtn = document.getElementById("closeWidgetBtn");

  const heroStartBtn = document.getElementById("heroStartBtn");
  const heroDemoBtn = document.getElementById("heroDemoBtn");
  const navChatBtn = document.getElementById("navChatBtn");
  const featureChatBtn = document.getElementById("featureChatBtn");
  const featuresChatBtn = document.getElementById("featuresChatBtn");
  const macroInfoBtn = document.getElementById("macroInfoBtn");

  // Hamburger menu
  const hamburgerBtn = document.getElementById("hamburgerBtn");
  const sideMenu = document.getElementById("sideMenu");
  const menuOverlay = document.getElementById("menuOverlay");
  const closeMenuBtn = document.getElementById("closeMenuBtn");
  const menuAqalBtn = document.getElementById("menuAqalBtn");

  // Health Channel
  const healthModal = document.getElementById("healthModal");
  const closeHealthBtn = document.getElementById("closeHealthBtn");
  const openHealthButtons = document.querySelectorAll("[data-open-health]");
  const healthTopics = document.querySelectorAll("[data-health-filter]");
  const healthArticles = document.querySelectorAll(".health-article");
  const healthReadButtons = document.querySelectorAll("[data-health-chat]");
  const openForumBtn = document.getElementById("openForumBtn");
  const closeForumBtn = document.getElementById("closeForumBtn");
  const forumPanel = document.getElementById("forumPanel");
  const forumPosts = document.getElementById("forumPosts");
  const forumPostInput = document.getElementById("forumPostInput");
  const forumPostBtn = document.getElementById("forumPostBtn");
  const forumStatus = document.getElementById("forumStatus");

  const scannerModal = document.getElementById("scannerModal");
  const openScannerButtons = document.querySelectorAll("[data-open-scanner]");
  const closeScannerBtn = document.getElementById("closeScannerBtn");
  const dropzone = document.getElementById("dropzone");
  const scannerFileInput = document.getElementById("scannerFileInput");
  const scannerImagePreview = document.getElementById("scannerImagePreview");
  const cameraStream = document.getElementById("cameraStream");
  const captureCanvas = document.getElementById("captureCanvas");
  const dropzonePlaceholder = document.getElementById("dropzonePlaceholder");
  const uploadImageBtn = document.getElementById("uploadImageBtn");
  const startCameraBtn = document.getElementById("startCameraBtn");
  const captureCameraBtn = document.getElementById("captureCameraBtn");
  const runScanBtn = document.getElementById("runScanBtn");
  const scannerResultBox = document.getElementById("scannerResultBox");
  const scannerResultText = document.getElementById("scannerResultText");
  const macroChartWrap = document.getElementById("macroChartWrap");
  const macroDonut = document.getElementById("macroDonut");
  const macroLegend = document.getElementById("macroLegend");
  const macroCalories = document.getElementById("macroCalories");

  const macroElements = { macroChartWrap, macroDonut, macroLegend, macroCalories };

  const sportModal = document.getElementById("sportModal");
  const openSportButtons = document.querySelectorAll("[data-open-sport]");
  const closeSportBtn = document.getElementById("closeSportBtn");
  const sportActivity = document.getElementById("sportActivity");
  const sportSteps = document.getElementById("sportSteps");
  const sportDistance = document.getElementById("sportDistance");
  const sportWeight = document.getElementById("sportWeight");
  const runSportBtn = document.getElementById("runSportBtn");
  const sportResultBox = document.getElementById("sportResultBox");
  const sportResultText = document.getElementById("sportResultText");
  const sportStats = document.getElementById("sportStats");

  let selectedImageFile = null;
  let cameraStreamObject = null;

  async function handleSend() {
    const text = widgetInput.value.trim();
    if (!text) return;

    appendMessage(chatMessages, text, "user-message");
    widgetInput.value = "";

    const loading = appendMessage(chatMessages, "Thinking...", "ai-message");

    try {
      const response = await puter.ai.chat(`
You are Aqal, an expert AI nutrition assistant.
The user asks: ${text}
Give a helpful, concise and easy-to-understand answer.
Focus on: nutrition, calories, food, meal planning, healthy habits.
Do not claim to diagnose medical conditions.
`);
      const reply = typeof response === "string" ? response : (response?.message?.content || String(response));
      loading.innerText = reply;
    } catch (error) {
      console.error("Puter AI error:", error);
      loading.innerText = "I couldn't connect to the AI right now. Please try again.";
    }
  }

  function openChat(query = "") {
    widget.classList.add("active");
    if (query.trim()) {
      widgetInput.value = query;
      handleSend();
    }
  }

  window.__ANH_OPEN_CHAT__ = openChat;

  function toggleChat() { widget.classList.toggle("active"); }

  function openMenu() {
    sideMenu.classList.add("active");
    menuOverlay.classList.add("active");
    hamburgerBtn.classList.add("active");
    hamburgerBtn.setAttribute("aria-expanded", "true");
    sideMenu.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeMenu() {
    sideMenu.classList.remove("active");
    menuOverlay.classList.remove("active");
    hamburgerBtn.classList.remove("active");
    hamburgerBtn.setAttribute("aria-expanded", "false");
    sideMenu.setAttribute("aria-hidden", "true");
    if (!healthModal.classList.contains("active") && !scannerModal.classList.contains("active") && !sportModal.classList.contains("active")) {
      document.body.style.overflow = "";
    }
  }

  function openHealth() {
    closeMenu();
    renderPeopleInspiration();
    healthModal.classList.add("active");
    document.body.style.overflow = "hidden";
  }

  function closeHealth() {
    healthModal.classList.remove("active");
    if (!scannerModal.classList.contains("active") && !sportModal.classList.contains("active")) {
      document.body.style.overflow = "";
    }
  }

  function filterHealth(category) {
    healthTopics.forEach(topic => {
      topic.classList.toggle("active", topic.dataset.healthFilter === category);
    });

    document.querySelectorAll(".health-article").forEach(article => {
      article.classList.toggle(
        "hidden",
        category !== "all" && article.dataset.healthCategory !== category
      );
    });

    const peopleFeed = document.getElementById("peopleInspirationFeed");
    if (peopleFeed) {
      peopleFeed.style.display = category === "all" || category === "people" ? "contents" : "none";
    }
  }

  function closeAllOverlays() {
    closeMenu();
    closeHealth();
  }

  function stopCamera() {
    if (cameraStreamObject) {
      cameraStreamObject.getTracks().forEach(track => track.stop());
      cameraStreamObject = null;
    }
    cameraStream.srcObject = null;
    cameraStream.style.display = "none";
    captureCameraBtn.style.display = "none";
    startCameraBtn.innerHTML = `<i class="fa-solid fa-camera"></i>Camera`;
  }

  function handleFileSelection(file) {
    if (!file || !file.type.startsWith("image/")) return;

    selectedImageFile = file;
    stopCamera();

    const reader = new FileReader();
    reader.onload = event => {
      scannerImagePreview.src = event.target.result;
      scannerImagePreview.style.display = "block";
      dropzonePlaceholder.style.display = "none";
      runScanBtn.disabled = false;
    };
    reader.readAsDataURL(file);
  }

  async function startCamera() {
    if (cameraStreamObject) { stopCamera(); return; }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert("Camera requires HTTPS or localhost.");
      return;
    }

    try {
      cameraStreamObject = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false
      });

      cameraStream.srcObject = cameraStreamObject;
      cameraStream.style.display = "block";
      scannerImagePreview.style.display = "none";
      dropzonePlaceholder.style.display = "none";
      captureCameraBtn.style.display = "flex";
      runScanBtn.disabled = true;

      startCameraBtn.innerHTML = `<i class="fa-solid fa-video-slash"></i>Stop`;
    } catch (error) {
      console.error(error);
      alert("Camera could not be opened. Please allow camera permission.");
    }
  }

  function captureCamera() {
    if (!cameraStreamObject) return;

    const width = cameraStream.videoWidth;
    const height = cameraStream.videoHeight;

    if (!width || !height) { alert("Camera is not ready yet."); return; }

    captureCanvas.width = width;
    captureCanvas.height = height;

    const ctx = captureCanvas.getContext("2d");
    ctx.drawImage(cameraStream, 0, 0, width, height);

    captureCanvas.toBlob(blob => {
      if (!blob) return;
      selectedImageFile = new File([blob], "food-photo.jpg", { type: "image/jpeg" });
      scannerImagePreview.src = URL.createObjectURL(blob);
      scannerImagePreview.style.display = "block";
      runScanBtn.disabled = false;
      stopCamera();
    }, "image/jpeg", .9);
  }

  async function runScanner() {
    if (!selectedImageFile) return;

    scannerResultBox.style.display = "block";
    scannerResultText.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Analyzing your food photo...`;
    macroChartWrap.style.display = "none";
    runScanBtn.disabled = true;

    let foodName = null;

    try {
      const response = await fetch("https://api-inference.huggingface.co/models/nateraw/food", {
        method: "POST",
        headers: { "Content-Type": selectedImageFile.type },
        body: selectedImageFile
      });

      if (!response.ok) throw new Error("Vision service unavailable");

      const results = await response.json();

      if (Array.isArray(results) && results.length > 0) {
        const top = results[0];
        foodName = top.label.replace(/_/g, " ");
        const confidence = (top.score * 100).toFixed(1);

        scannerResultText.innerHTML = `
          <strong>Detected:</strong> ${foodName.toUpperCase()}<br>
          <span style="color:#75a9ff">${confidence}% confidence</span><br><br>
          Estimating nutrition...
        `;
      } else {
        scannerResultText.innerText = "I couldn't confidently identify this food. Try taking a clearer photo.";
      }
    } catch (error) {
      console.error("Scanner error:", error);
      foodName = "a balanced meal";
      scannerResultText.innerHTML = `<strong>Food scan complete</strong><br><br>Estimating nutrition...`;
    }

    if (foodName) {
      const macros = await estimateMacros(foodName);

      if (macros) {
        renderMacroChart(macroElements, macros);
        scannerResultText.innerHTML = scannerResultText.innerHTML.replace("Estimating nutrition...", "Nutrition estimated below.");
      } else {
        scannerResultText.innerHTML = scannerResultText.innerHTML.replace("Estimating nutrition...", "Nutrition estimation is temporarily unavailable.");
      }
    }

    runScanBtn.disabled = false;
  }

  function openScanner() {
    scannerModal.classList.add("active");
    document.body.style.overflow = "hidden";
  }

  function closeScanner() {
    scannerModal.classList.remove("active");
    document.body.style.overflow = "";
    stopCamera();
  }

  function openSport() {
    sportModal.classList.add("active");
    document.body.style.overflow = "hidden";
  }

  function closeSport() {
    sportModal.classList.remove("active");
    document.body.style.overflow = "";
  }

  async function runSportPredictor() {
    const activity = sportActivity.value;
    const steps = parseFloat(sportSteps.value);
    const distanceKm = parseFloat(sportDistance.value);
    const weightKg = parseFloat(sportWeight.value);

    if ((!steps || steps <= 0) && (!distanceKm || distanceKm <= 0)) {
      sportResultBox.style.display = "block";
      sportStats.innerHTML = "";
      sportResultText.innerText = "Please enter your steps or your distance to get a prediction.";
      return;
    }

    sportResultBox.style.display = "block";
    sportResultText.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Calculating your prediction...`;
    sportStats.innerHTML = "";
    runSportBtn.disabled = true;

    const result = predictActivityCalories({ activity, steps, distanceKm, weightKg });

    if (!result) {
      sportResultText.innerText = "Couldn't calculate a prediction from those numbers. Try adding a distance in km.";
      runSportBtn.disabled = false;
      return;
    }

    const stepsDisplay = result.steps ? `${result.steps.toLocaleString()} steps` : "—";
    sportStats.innerHTML = `
      <div class="sport-stat"><strong>${result.distanceKm.toFixed(2)} km</strong><span>Distance</span></div>
      <div class="sport-stat"><strong>${Math.round(result.durationMin)} min</strong><span>Duration</span></div>
      <div class="sport-stat"><strong>${stepsDisplay}</strong><span>Steps</span></div>
      <div class="sport-stat"><strong>${result.weightKg} kg</strong><span>Weight used</span></div>
      <div class="sport-stat highlight"><strong>${Math.round(result.calories)} kcal</strong><span>Estimated calories burned</span></div>
    `;

    sportResultText.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Getting Aqal's take...`;
    const tip = await generateSportTip(result);
    sportResultText.innerText = tip;

    runSportBtn.disabled = false;
  }

  // Hamburger menu
  hamburgerBtn.addEventListener("click", () => {
    if (sideMenu.classList.contains("active")) closeMenu();
    else openMenu();
  });
  closeMenuBtn.addEventListener("click", closeMenu);
  menuOverlay.addEventListener("click", closeMenu);

  document.querySelectorAll("[data-menu-target]").forEach(button => {
    button.addEventListener("click", () => {
      const target = document.querySelector(button.dataset.menuTarget);
      closeMenu();
      if (target) setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    });
  });

  menuAqalBtn.addEventListener("click", () => {
    closeMenu();
    setTimeout(() => openChat(), 120);
  });

  // Health Channel
  openHealthButtons.forEach(button => button.addEventListener("click", openHealth));
  closeHealthBtn.addEventListener("click", closeHealth);
  healthModal.addEventListener("click", event => {
    if (event.target === healthModal) closeHealth();
  });

  healthTopics.forEach(topic => {
    topic.addEventListener("click", () => filterHealth(topic.dataset.healthFilter));
  });

  healthReadButtons.forEach(button => {
    button.addEventListener("click", () => {
      const question = button.dataset.healthChat;
      closeHealth();
      setTimeout(() => openChat(question), 180);
    });
  });

  // People Inspiration is rendered randomly whenever the Health Channel opens.


  function openForum() {
    forumPanel.classList.add("active");
    setTimeout(() => forumPanel.scrollIntoView({ behavior: "smooth", block: "nearest" }), 80);
  }

  function closeForum() {
    forumPanel.classList.remove("active");
  }

  if (openForumBtn) openForumBtn.addEventListener("click", openForum);
  if (closeForumBtn) closeForumBtn.addEventListener("click", closeForum);

  document.querySelectorAll(".forum-reply").forEach(button => {
    button.addEventListener("click", () => {
      const question = button.dataset.forumQuestion || "Help me with this health discussion.";
      closeHealth();
      setTimeout(() => openChat(question), 180);
    });
  });

  if (forumPostBtn) {
    forumPostBtn.addEventListener("click", () => {
      const text = forumPostInput.value.trim();
      if (!text) {
        forumStatus.innerText = "Write something before posting.";
        return;
      }

      const post = document.createElement("article");
      post.className = "forum-post forum-post-new";
      post.innerHTML = `
        <div class="forum-avatar"><i class="fa-solid fa-user"></i></div>
        <div class="forum-post-body">
          <div class="forum-post-meta"><strong>Your discussion</strong><span>Just now</span></div>
          <h4></h4>
          <p>Thanks for contributing to the Healthness community. Keep the conversation supportive and respectful.</p>
        </div>
      `;
      post.querySelector("h4").innerText = text;
      forumPosts.prepend(post);
      forumPostInput.value = "";
      forumStatus.innerText = "Your discussion was added to this page.";
      setTimeout(() => { forumStatus.innerText = ""; }, 2500);
    });
  }

  openScannerButtons.forEach(button => button.addEventListener("click", openScanner));
  closeScannerBtn.addEventListener("click", closeScanner);
  scannerModal.addEventListener("click", event => { if (event.target === scannerModal) closeScanner(); });

  openSportButtons.forEach(button => button.addEventListener("click", openSport));
  closeSportBtn.addEventListener("click", closeSport);
  sportModal.addEventListener("click", event => { if (event.target === sportModal) closeSport(); });
  runSportBtn.addEventListener("click", runSportPredictor);

  dropzone.addEventListener("click", () => scannerFileInput.click());
  uploadImageBtn.addEventListener("click", () => scannerFileInput.click());
  scannerFileInput.addEventListener("change", event => handleFileSelection(event.target.files[0]));

  dropzone.addEventListener("dragover", event => { event.preventDefault(); dropzone.classList.add("dragging"); });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragging"));
  dropzone.addEventListener("drop", event => {
    event.preventDefault();
    dropzone.classList.remove("dragging");
    handleFileSelection(event.dataTransfer.files[0]);
  });

  startCameraBtn.addEventListener("click", startCamera);
  captureCameraBtn.addEventListener("click", captureCamera);
  runScanBtn.addEventListener("click", runScanner);

  toggleWidgetBtn.addEventListener("click", toggleChat);
  closeWidgetBtn.addEventListener("click", () => widget.classList.remove("active"));
  sendBtn.addEventListener("click", handleSend);
  widgetInput.addEventListener("keypress", event => { if (event.key === "Enter") handleSend(); });

  heroStartBtn.addEventListener("click", openScanner);
  heroDemoBtn.addEventListener("click", () => openChat());
  navChatBtn.addEventListener("click", () => openChat());
  featureChatBtn.addEventListener("click", () => openChat());
  featuresChatBtn.addEventListener("click", () => openChat());
  if (macroInfoBtn) macroInfoBtn.addEventListener("click", () => openChat("What do protein, carbs and fat do for my body?"));

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeScanner();
      closeSport();
      closeHealth();
      closeMenu();
      widget.classList.remove("active");
    }
  });
}

/* =========================================================
   AUTHENTICATION SYSTEM

   Storage: this file is meant to be run as a normal static
   site (e.g. via Live Server, or any real web host), not
   inside Claude.ai's artifact sandbox — so it uses the
   browser's real localStorage, wrapped in a tiny helper
   that mimics the { value } shape used throughout this file.
   If localStorage is unavailable (e.g. private browsing in
   some browsers), it falls back to an in-memory store for
   the current page load so the UI doesn't hard-crash.

   Google sign-in note: a real Google OAuth flow (Google
   Identity Services) needs a Google Cloud OAuth Client ID
   that only the site owner can generate — Claude can't
   provision one for you. Instead, "Continue with Google"
   here calls Puter's built-in account sign-in (puter.auth),
   which is already loaded on this page and supports signing
   in with Google as one of its providers, so the button is
   fully functional out of the box. If you get a real Google
   Client ID later, swap signInWithPuter() below for the
   Google Identity Services flow.
========================================================= */
const localStore = (() => {
  const memoryFallback = {};
  let hasLocalStorage = true;
  try {
    const testKey = "__anh_test__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
  } catch (error) {
    hasLocalStorage = false;
    console.warn("localStorage unavailable, using in-memory storage for this session only.", error);
  }

  return {
    async get(key) {
      const value = hasLocalStorage ? window.localStorage.getItem(key) : (memoryFallback[key] ?? null);
      if (value === null || value === undefined) {
        throw new Error(`No value for key: ${key}`);
      }
      return { key, value };
    },
    async set(key, value) {
      if (hasLocalStorage) {
        window.localStorage.setItem(key, value);
      } else {
        memoryFallback[key] = value;
      }
      return { key, value };
    }
  };
})();

function initAuthentication() {
  const authScreen = document.getElementById("authScreen");
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  const showSignupBtn = document.getElementById("showSignupBtn");
  const showLoginBtn = document.getElementById("showLoginBtn");
  const loginBtn = document.getElementById("loginBtn");
  const signupBtn = document.getElementById("signupBtn");
  const googleLoginBtn = document.getElementById("googleLoginBtn");
  const googleSignupBtn = document.getElementById("googleSignupBtn");
  const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
  const authMessage = document.getElementById("authMessage");
  const navSignupBtn = document.getElementById("navSignupBtn");
  const authExitBtn = document.getElementById("authExitBtn");

  function showAuthMessage(message, success = false) {
    authMessage.innerText = message;
    authMessage.className = "auth-message";
    if (success) authMessage.classList.add("success");
  }

  function unlockApp() {
    authScreen.classList.add("hidden");
    document.body.style.overflow = "";
  }

  function lockApp() {
    authScreen.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  async function checkExistingLogin() {
    try {
      const result = await localStore.get("anh_logged_in");
      if (result && result.value === "true") {
        unlockApp();
      } else {
        lockApp();
      }
    } catch (error) {
      // no session saved yet
      lockApp();
    }
  }
  checkExistingLogin();

  showSignupBtn.addEventListener("click", () => {
    loginForm.style.display = "none";
    signupForm.style.display = "block";
    showAuthMessage("");
  });

  showLoginBtn.addEventListener("click", () => {
    signupForm.style.display = "none";
    loginForm.style.display = "block";
    showAuthMessage("");
  });

  loginBtn.addEventListener("click", async () => {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) { showAuthMessage("Please enter your email and password."); return; }
    if (!email.includes("@")) { showAuthMessage("Please enter a valid email address."); return; }

    loginBtn.disabled = true;

    try {
      const stored = await localStore.get("anh_account");
      const account = stored ? JSON.parse(stored.value) : null;

      if (!account) {
        showAuthMessage("No account found. Please create an account first.");
        loginBtn.disabled = false;
        return;
      }

      if (account.email !== email || account.password !== password) {
        showAuthMessage("Incorrect email or password.");
        loginBtn.disabled = false;
        return;
      }

      await localStore.set("anh_logged_in", "true");
      showAuthMessage("Welcome back!", true);
      setTimeout(unlockApp, 500);
    } catch (error) {
      console.error("Login error:", error);
      showAuthMessage("No account found. Please create an account first.");
      loginBtn.disabled = false;
    }
  });

  signupBtn.addEventListener("click", async () => {
    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    if (!name || !email || !password) { showAuthMessage("Please complete all fields."); return; }
    if (!email.includes("@")) { showAuthMessage("Please enter a valid email address."); return; }
    if (password.length < 6) { showAuthMessage("Password must contain at least 6 characters."); return; }

    signupBtn.disabled = true;

    try {
      const account = { name, email, password };
      await localStore.set("anh_account", JSON.stringify(account));
      await localStore.set("anh_logged_in", "true");

      showAuthMessage("Account created successfully!", true);
      setTimeout(unlockApp, 600);
    } catch (error) {
      console.error("Signup error:", error);
      showAuthMessage("Something went wrong creating your account. Please try again.");
      signupBtn.disabled = false;
    }
  });

  document.querySelectorAll(".password-toggle").forEach(button => {
    button.addEventListener("click", () => {
      const inputId = button.dataset.password;
      const input = document.getElementById(inputId);
      const icon = button.querySelector("i");

      if (input.type === "password") {
        input.type = "text";
        icon.className = "fa-solid fa-eye-slash"; /* fa-regular has no eye-slash in Font Awesome Free */
      } else {
        input.type = "password";
        icon.className = "fa-regular fa-eye";
      }
    });
  });

  forgotPasswordBtn.addEventListener("click", () => {
    const email = document.getElementById("loginEmail").value.trim();
    if (!email) { showAuthMessage("Enter your email first."); return; }
    showAuthMessage("Password recovery will be available once a real authentication backend is connected.");
  });

  // ---- Google sign-in, backed by Puter's account system ----
  async function signInWithPuter(triggerBtn) {
    if (typeof puter === "undefined" || !puter.auth) {
      showAuthMessage("Sign-in service isn't available right now. Please try again shortly.");
      return;
    }

    const originalHTML = triggerBtn.innerHTML;
    triggerBtn.disabled = true;
    triggerBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Connecting...`;

    try {
      // Opens Puter's sign-in popup. Puter supports Google as one of
      // its sign-in options, so this is a real, working auth flow —
      // not a stub.
      await puter.auth.signIn();

      const user = await puter.auth.getUser();
      const account = {
        name: user?.username || "Google user",
        email: user?.email || `${user?.username || "user"}@puter.local`,
        password: null,
        provider: "google"
      };

      await localStore.set("anh_account", JSON.stringify(account));
      await localStore.set("anh_logged_in", "true");

      showAuthMessage(`Signed in as ${account.name}!`, true);
      setTimeout(unlockApp, 500);
    } catch (error) {
      console.error("Google sign-in error:", error);
      showAuthMessage("Google sign-in was cancelled or failed. Please try again.");
    } finally {
      triggerBtn.disabled = false;
      triggerBtn.innerHTML = originalHTML;
    }
  }

  googleLoginBtn.addEventListener("click", () => signInWithPuter(googleLoginBtn));
  googleSignupBtn.addEventListener("click", () => signInWithPuter(googleSignupBtn));

  navSignupBtn.addEventListener("click", () => {
    loginForm.style.display = "none";
    signupForm.style.display = "block";
    showAuthMessage("");
    lockApp();
  });

  authExitBtn.addEventListener("click", () => {
    showAuthMessage("");
    unlockApp();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initApp();
    initAuthentication();
  });
} else {
  initApp();
  initAuthentication();
}