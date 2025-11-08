
// Enhanced Theme Management System
class ThemeManager {
  constructor() {
    this.toggleBtn = document.getElementById("theme-toggle");
    this.themeIcon = document.getElementById("theme-icon");
    this.init();
  }

  init() {
    // Apply saved theme when page loads
    this.applyTheme(this.getSavedTheme());
    
    // Add event listener for theme toggle
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener("click", () => this.toggleTheme());
    }
  }

  getSavedTheme() {
    return localStorage.getItem("theme") || "light";
  }

  applyTheme(theme) {
    if (theme === "dark") {
      document.body.classList.add("dark-mode");
      if (this.themeIcon) {
        this.themeIcon.classList.replace("bi-moon-fill", "bi-sun-fill");
      }
    } else {
      document.body.classList.remove("dark-mode");
      if (this.themeIcon) {
        this.themeIcon.classList.replace("bi-sun-fill", "bi-moon-fill");
      }
    }
    localStorage.setItem("theme", theme);
  }

  toggleTheme() {
    const currentTheme = this.getSavedTheme();
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    this.applyTheme(newTheme);
  }

  getCurrentTheme() {
    return document.body.classList.contains("dark-mode") ? "dark" : "light";
  }
}

// Initialize theme manager when DOM is loaded
document.addEventListener("DOMContentLoaded", function() {
  new ThemeManager();
});

// Also initialize immediately if DOM is already loaded
if (document.readyState === "loading") {
  // DOM is still loading, wait for DOMContentLoaded
} else {
  // DOM is already loaded
  new ThemeManager();
}
