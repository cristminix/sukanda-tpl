import "./style.css";

// Mobile Menu Logic
const setupMobileMenu = () => {
  const openButton = document.querySelector("header .md\\:hidden button");
  const mobileMenu = document.querySelector("header .md\\:hidden div.fixed");
  const closeButton = mobileMenu?.querySelector("button");

  if (!openButton || !mobileMenu || !closeButton) return;

  const toggleMenu = (open: boolean) => {
    if (open) {
      mobileMenu.classList.remove("translate-x-full");
      document.body.classList.add("overflow-hidden");
    } else {
      mobileMenu.classList.add("translate-x-full");
      document.body.classList.remove("overflow-hidden");
    }
  };

  openButton.addEventListener("click", () => toggleMenu(true));
  closeButton.addEventListener("click", () => toggleMenu(false));

  // Close on link click
  mobileMenu.querySelectorAll("nav a").forEach((link) => {
    link.addEventListener("click", () => toggleMenu(false));
  });
};

// Tabs Logic
const setupTabs = () => {
  const tabLists = document.querySelectorAll('[role="tablist"]');

  tabLists.forEach((tabList) => {
    const tabs = tabList.querySelectorAll<HTMLElement>('[role="tab"]');
    const panels = document.querySelectorAll<HTMLElement>('[role="tabpanel"]');

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const targetId = tab.getAttribute("aria-controls");

        // Update tabs state
        tabs.forEach((t) => {
          const isActive = t === tab;
          t.setAttribute("aria-selected", isActive ? "true" : "false");
          t.dataset.state = isActive ? "active" : "inactive";

          // Handle nested style for Sukanda FAQ tabs
          const span = t.querySelector("span");
          if (span) {
            span.style.color = isActive
              ? "rgb(17, 24, 39)"
              : "rgb(107, 114, 128)";
          }
          const underline = t.querySelector("div.absolute");
          if (underline) {
            underline.style.display = isActive ? "block" : "none";
          }
        });

        // Update panels state
        panels.forEach((panel) => {
          if (
            panel.id === targetId ||
            panel.getAttribute("aria-labelledby") === tab.id
          ) {
            panel.dataset.state = "active";
            panel.removeAttribute("hidden");
            panel.style.display = "block";
          } else if (
            Array.from(tabs).some(
              (t) => panel.id === t.getAttribute("aria-controls"),
            )
          ) {
            // Only hide panels that belong to this tab set
            panel.dataset.state = "inactive";
            panel.setAttribute("hidden", "");
            panel.style.display = "none";
          }
        });
      });
    });
  });
};

// Accordion Logic (for FAQ)
const setupAccordions = () => {
  const accordionTriggers = document.querySelectorAll("button[aria-expanded]");

  accordionTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      const contentId = trigger.getAttribute("aria-controls");
      const content = document.getElementById(contentId || "");

      trigger.setAttribute("aria-expanded", (!isExpanded).toString());
      trigger.setAttribute("data-state", !isExpanded ? "open" : "closed");

      if (content) {
        content.setAttribute("data-state", !isExpanded ? "open" : "closed");
        content.toggleAttribute("hidden", isExpanded);
      }

      const svg = trigger.querySelector("svg");
      if (svg) {
        svg.style.transform = !isExpanded ? "rotate(180deg)" : "rotate(0deg)";
      }
    });
  });
};

// Simple Animation Trigger (Intersection Observer)
const setupAnimations = () => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target as HTMLElement;
          el.style.opacity = "1";
          el.style.transform = "none";
          el.style.transition = "all 0.8s ease-out";
        }
      });
    },
    { threshold: 0.1 },
  );

  document
    .querySelectorAll('[style*="opacity: 0"], [style*="opacity:0"]')
    .forEach((el) => {
      observer.observe(el);
    });
};

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  setupMobileMenu();
  setupTabs();
  setupAccordions();
  setupAnimations();
});
