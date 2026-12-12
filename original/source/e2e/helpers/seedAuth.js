async function seedAuth(page) {
  await page.addInitScript(() => {
    localStorage.setItem("token", "test-token");
    localStorage.setItem("user", JSON.stringify({ name: "Test User" }));

    // Prevent Notification API issues in headless
    if (!("Notification" in window)) {
      // eslint-disable-next-line no-global-assign
      Notification = function () {};
      Notification.permission = "granted";
      Notification.requestPermission = async () => "granted";
    } else {
      Notification.requestPermission = async () => "granted";
    }
  });
}

module.exports = { seedAuth };