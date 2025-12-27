
let tabSwitches = 0;

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    tabSwitches++;
    alert("Warning: Tab switching is not allowed in this CBT!");
    if (tabSwitches >= 3) {
      alert("Exam auto-submitted due to malpractice.");
      window.dispatchEvent(new Event("autoSubmitExam"));
    }
  }
});
