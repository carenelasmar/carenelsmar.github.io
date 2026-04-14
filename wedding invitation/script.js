// =================== CONFIG ===================
// RSVP -> Google Sheet
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbycM5dI7Qi8Dg8LPIxGPOvpt-OFMNWQNRdTj4WZ6AdYXVg6yfPMvBvKgaHD4CSChR7Q/exec";
// ==============================================


// =================== ELEMENTS ===================
const slides = Array.from(document.querySelectorAll(".slide"));
const dotsEl = document.getElementById("dots");
const music = document.getElementById("bgMusic");
const musicBtn = document.getElementById("musicBtn");
const langBtn = document.getElementById("langBtn");
const startBtn = document.getElementById("startBtn");
const submitBtn = document.getElementById("submitBtn");
const statusEl = document.getElementById("status");

const nameInput = document.getElementById("rsvpName");
const attendingInput = document.getElementById("attending");
const guestsInput = document.getElementById("guests");
const phoneInput = document.getElementById("phone");
const noteInput = document.getElementById("note");


// =================== GLOBAL STATE ===================
let index = 0;
let musicOn = false;
let lang = "en"; // en | ar


// =================== INVITE SETTINGS FROM LINK ===================
// Supported link format:
// ?to=John%20Doe&max=2&lang=en
// ?to=عائلة%20سعادة&max=5&lang=ar
function getInviteSettings() {
  const p = new URLSearchParams(window.location.search);

  const name = (p.get("to") || "").trim();

  let maxGuests = parseInt(p.get("max") || "1", 10);
  if (!Number.isFinite(maxGuests) || maxGuests < 0) maxGuests = 1;
  if (maxGuests > 10) maxGuests = 10; // safety cap

  let defaultLang = (p.get("lang") || "en").trim().toLowerCase();
  if (defaultLang !== "en" && defaultLang !== "ar") defaultLang = "en";

  return {
    name,
    maxGuests,
    defaultLang
  };
}

const inviteSettings = getInviteSettings();


// =================== HELPER ===================
// Detect if user is interacting with a form element
function isFormElement(el) {
  return !!(el && el.closest && el.closest("input, textarea, select, button, label, a"));
}


// =================== BACKGROUND IMAGES ===================
// Set background images from data-bg
document.querySelectorAll(".slide").forEach((slide) => {
  const bg = slide.dataset.bg;
  if (bg) {
    slide.style.backgroundImage = `url(${bg})`;
    slide.style.backgroundSize = "cover";
    slide.style.backgroundPosition = "center";
    slide.style.backgroundRepeat = "no-repeat";
  }
});


// =================== DOTS ===================
function buildDots() {
  dotsEl.innerHTML = "";

  slides.forEach((_, i) => {
    const d = document.createElement("div");
    d.className = "dot" + (i === index ? " active" : "");
    d.addEventListener("click", () => goTo(i));
    dotsEl.appendChild(d);
  });
}
buildDots();

function goTo(i) {
  index = Math.max(0, Math.min(slides.length - 1, i));

  slides.forEach((s, n) => {
    s.classList.toggle("is-active", n === index);
  });

  Array.from(dotsEl.children).forEach((d, n) => {
    d.classList.toggle("active", n === index);
  });
}

function next() {
  goTo(index + 1);
}

function prev() {
  goTo(index - 1);
}


// =================== MUSIC ===================
// iPhone needs user action before music can play
async function toggleMusic(forceOn = null) {
  const shouldOn = forceOn === null ? !musicOn : forceOn;

  try {
    if (shouldOn) {
      await music.play();
      musicOn = true;
      musicBtn.textContent = "🔊";
    } else {
      music.pause();
      musicOn = false;
      musicBtn.textContent = "🔈";
    }
  } catch (e) {
    musicOn = false;
    musicBtn.textContent = "🔈";
  }
}

musicBtn.addEventListener("click", () => toggleMusic());


// =================== START EXPERIENCE ===================
function startExperience() {
  toggleMusic(true);
  next();
}

if (startBtn) {
  startBtn.addEventListener("click", startExperience);

  startBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      startExperience();
    }
  });
}


// =================== LANGUAGE ===================
function updatePlaceholders() {
  if (nameInput) {
    nameInput.placeholder = (lang === "ar") ? "مثلاً: جون دو" : "e.g., John Doe";
  }

  if (phoneInput) {
    phoneInput.placeholder = "+961 …";
  }

  if (noteInput) {
    noteInput.placeholder = (lang === "ar")
      ? "أي ملاحظة تودّون إضافتها؟"
      : "Anything we should know?";
  }
}

function setLang(newLang) {
  lang = newLang;
  document.body.classList.toggle("ar", lang === "ar");
  langBtn.textContent = (lang === "ar") ? "EN" : "AR";

  // Replace all text using data-en / data-ar
  document.querySelectorAll("[data-en]").forEach((el) => {
    const value = el.getAttribute(lang === "ar" ? "data-ar" : "data-en");
    if (value !== null) {
      el.innerHTML = value;
    }
  });

  updatePlaceholders();
}

langBtn.addEventListener("click", () => {
  setLang(lang === "en" ? "ar" : "en");
});


// =================== APPLY INVITE SETTINGS ===================
function applyInviteSettings() {
  // 1) Default language from link
  setLang(inviteSettings.defaultLang);

  // 2) Auto-fill invited person name from link
  if (inviteSettings.name && nameInput) {
    nameInput.value = inviteSettings.name;

    // optional: lock the field so guest cannot change it
    // remove this line if you want the guest to edit the name
    nameInput.readOnly = true;
  }

  // 3) Set max allowed guests from link
  if (guestsInput) {
    guestsInput.max = String(inviteSettings.maxGuests);

    // Set a sensible default value
    if (inviteSettings.maxGuests === 0) {
      guestsInput.value = "0";
    } else {
      guestsInput.value = "1";
    }
  }
}

window.addEventListener("load", applyInviteSettings);


// =================== SWIPE HANDLING ===================
let touchStartX = 0;
let touchStartY = 0;
let touchActive = false;

const slider = document.getElementById("slider");

slider.addEventListener("touchstart", (e) => {
  if (!e.touches || e.touches.length !== 1) return;
  if (isFormElement(e.target)) return;

  touchActive = true;
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

slider.addEventListener("touchend", (e) => {
  if (!touchActive) return;
  if (isFormElement(e.target)) {
    touchActive = false;
    return;
  }

  touchActive = false;

  const t = e.changedTouches[0];
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;

  // Ignore vertical movement
  if (Math.abs(dy) > Math.abs(dx)) return;

  if (dx < -40) next();
  else if (dx > 40) prev();
}, { passive: true });


// =================== KEYBOARD NAVIGATION ===================
document.addEventListener("keydown", (e) => {
  const active = document.activeElement;
  if (isFormElement(active)) return;

  if (e.key === "ArrowLeft") next();
  if (e.key === "ArrowRight") prev();
});


// =================== RSVP SUBMIT ===================
async function submitRSVP() {
  statusEl.textContent = (lang === "ar") ? "جارٍ الإرسال..." : "Sending...";

  const name = nameInput ? nameInput.value.trim() : "";
  const attendingValue = attendingInput ? attendingInput.value : "yes";
  const attending = attendingValue === "yes";

  let guests = parseInt(guestsInput ? guestsInput.value : "0", 10);
  if (!Number.isFinite(guests) || guests < 0) guests = 0;

  // maximum allowed guests comes from the link
  const allowedMaxGuests = inviteSettings.maxGuests;

  // if attending and guests is 0, force minimum 1 when max allows it
  if (attending && guests === 0 && allowedMaxGuests > 0) {
    guests = 1;
  }

  // do not allow more than the value sent in the link
  if (guests > allowedMaxGuests) {
    guests = allowedMaxGuests;
  }

  const phone = phoneInput ? phoneInput.value.trim() : "";
  const note = noteInput ? noteInput.value.trim() : "";

  if (!name) {
    statusEl.textContent = (lang === "ar")
      ? "رجاءً اكتب الاسم."
      : "Please enter a name.";
    return;
  }

  const payload = {
    name,
    attending,
    guests,
    phone,
    note,
    maxGuests: allowedMaxGuests,
    lang
  };

  try {
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });

    const txt = await res.text();

    let out;
    try {
      out = JSON.parse(txt);
    } catch (e) {
      out = null;
    }

    if (!out) {
      statusEl.textContent = (lang === "ar")
        ? "الرد ليس JSON ❌"
        : "Response not JSON ❌";
      console.log("Non-JSON response:", txt);
      return;
    }

    if (!out.ok) {
      statusEl.textContent = (lang === "ar")
        ? `خطأ ❌ ${out.error || ""}`
        : `Error ❌ ${out.error || ""}`;
      console.log("Server returned ok:false", out);
      return;
    }

    statusEl.textContent = (lang === "ar")
      ? "تم الإرسال ✅"
      : "Sent ✅";

  } catch (err) {
    statusEl.textContent = (lang === "ar")
      ? "تعذر الإرسال. تحقق من الرابط."
      : "Could not send. Check the script URL.";
    console.error(err);
  }
}

submitBtn.addEventListener("click", submitRSVP);


// =================== GLOBAL FLOATING HEARTS ===================
function createGlobalHearts() {
  const container = document.querySelector(".hearts-global");
  if (!container) return;

  setInterval(() => {
    const heart = document.createElement("div");
    heart.className = "heart-global";
    heart.innerHTML = "♡";

    heart.style.left = (Math.random() * 100) + "vw";
    heart.style.fontSize = (10 + Math.random() * 12) + "px";
    heart.style.animationDuration = (8 + Math.random() * 6) + "s";

    container.appendChild(heart);

    setTimeout(() => {
      heart.remove();
    }, 16000);
  }, 900);
}

createGlobalHearts();