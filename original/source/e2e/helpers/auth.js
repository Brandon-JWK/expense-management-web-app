async function injectAuth(page, user = { name: "Alice Tan" }, token = "test-token") {
  await page.addInitScript(({ token, user }) => {
    // inject only once per tab so logout won't re-add token after redirect
    if (sessionStorage.getItem("__e2e_auth_injected")) return;

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    sessionStorage.setItem("__e2e_auth_injected", "1");
  }, { token, user });
}

function autoAcceptDialogs(page) {
  page.on("dialog", async (d) => {
    // only used for logout confirm now
    await d.accept();
  });
}

module.exports = { injectAuth, autoAcceptDialogs };