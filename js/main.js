// =========================================
// PERSONAL PORTFOLIO — MAIN JAVASCRIPT
// =========================================

// 1. Automatically update footer copyright year
const currentYear = document.getElementById("current-year");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

// 2. Light and dark theme system
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.querySelector(".theme-icon");
const rootElement = document.documentElement;

const savedTheme = (() => {
  try {
    return localStorage.getItem("portfolio-theme");
  } catch (error) {
    return null;
  }
})();

const systemPrefersLight = window.matchMedia(
  "(prefers-color-scheme: light)",
).matches;

const initialTheme =
  savedTheme === "light" || savedTheme === "dark"
    ? savedTheme
    : systemPrefersLight
      ? "light"
      : "dark";

// Apply the selected theme
function applyTheme(theme) {
  rootElement.setAttribute("data-theme", theme);

  const isLightTheme = theme === "light";

  if (themeToggle && themeIcon) {
    themeIcon.textContent = isLightTheme ? "☾" : "☀";

    themeToggle.setAttribute(
      "aria-label",
      isLightTheme ? "Switch to dark theme" : "Switch to light theme",
    );

    themeToggle.setAttribute("aria-pressed", String(isLightTheme));
  }
}

// Apply theme when the page loads
applyTheme(initialTheme);

// Switch theme when the button is clicked
if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const currentTheme = rootElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";

    applyTheme(newTheme);

    try {
      localStorage.setItem("portfolio-theme", newTheme);
    } catch (error) {
      // Theme switching still works if storage is unavailable.
    }
  });
}
// 3. Floating scroll navigation
const scrollNavigation = document.getElementById("scroll-navigation");
const scrollNavigationIcon = document.getElementById("scroll-navigation-icon");

function updateScrollNavigation() {
  if (!scrollNavigation || !scrollNavigationIcon) return;

  const scrollPosition = window.scrollY;
  const pageHeight = document.documentElement.scrollHeight;
  const windowHeight = window.innerHeight;

  // Show button only when the page is longer than the screen
  if (pageHeight <= windowHeight + 200) {
    scrollNavigation.classList.remove("visible");
    return;
  }

  scrollNavigation.classList.add("visible");

  // Show down arrow near the top, up arrow elsewhere
  if (scrollPosition <= 150) {
    scrollNavigationIcon.textContent = "↓";
    scrollNavigation.setAttribute("aria-label", "Scroll to bottom");
    scrollNavigation.setAttribute("title", "Scroll to bottom");
  } else {
    scrollNavigationIcon.textContent = "↑";
    scrollNavigation.setAttribute("aria-label", "Back to top");
    scrollNavigation.setAttribute("title", "Back to top");
  }
}

// Update button when scrolling or resizing
window.addEventListener("scroll", updateScrollNavigation);
window.addEventListener("resize", updateScrollNavigation);

// Navigate when the button is clicked
if (scrollNavigation) {
  scrollNavigation.addEventListener("click", () => {
    const scrollPosition = window.scrollY;

    if (scrollPosition <= 150) {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "smooth",
      });
    } else {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  });
}

// Set the correct initial button state
updateScrollNavigation();

// 4. Mobile navigation menu
const menuToggle = document.querySelector(".menu-toggle");
const mainNavigation = document.querySelector(".main-navigation");
const navigationLinks = document.querySelectorAll(".nav-menu a");

function closeMobileMenu() {
  if (!menuToggle || !mainNavigation) return;

  mainNavigation.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation menu");
}

if (menuToggle && mainNavigation) {
  // Open or close the menu
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNavigation.classList.toggle("open");

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation menu" : "Open navigation menu",
    );
  });

  // Close menu after selecting a navigation link
  navigationLinks.forEach((link) => {
    link.addEventListener("click", closeMobileMenu);
  });

  // Close menu when Escape is pressed
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileMenu();
    }
  });

  // Close menu when clicking outside the navigation
  document.addEventListener("click", (event) => {
    const clickedInsideNavigation = mainNavigation.contains(event.target);

    const clickedMenuButton = menuToggle.contains(event.target);

    if (!clickedInsideNavigation && !clickedMenuButton) {
      closeMobileMenu();
    }
  });
}
// 5. Web3Forms contact message submission
const contactMessageForm = document.getElementById("contact-message-form");
const messageFormResult = document.getElementById("message-form-result");

if (contactMessageForm && messageFormResult) {
  contactMessageForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const submitButton = contactMessageForm.querySelector(
      'button[type="submit"]',
    );

    const originalButtonText = submitButton.textContent;

    submitButton.disabled = true;
    submitButton.textContent = "Sending...";
    messageFormResult.textContent = "";
    messageFormResult.style.color = "";

    try {
      const formData = new FormData(contactMessageForm);

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (response.ok && result.success) {
        messageFormResult.textContent =
          "Your message has been sent successfully. Thank you for reaching out!";
        messageFormResult.style.color = "var(--accent-cyan)";

        contactMessageForm.reset();
      } else {
        throw new Error(result.message || "Your message could not be sent.");
      }
    } catch (error) {
      messageFormResult.textContent =
        error.message ||
        "Something went wrong. Please try again or contact me directly by email.";
      messageFormResult.style.color = "#e05252";
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  });
}
