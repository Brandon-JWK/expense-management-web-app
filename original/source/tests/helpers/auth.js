async function injectAuth(page, overrides = {}) {
  const user = overrides.user ?? { id: 1, name: 'Alice Tan', email: 'alice@example.com' };

  // JWT-shaped (3 parts). Not a real signed token, but avoids "jwt malformed".
  const token =
    overrides.token ??
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
      'eyJpZCI6MSwibmFtZSI6IkFsaWNlIFRhbiIsImVtYWlsIjoiYWxpY2VAZXhhbXBsZS5jb20iLCJleHAiOjIwMDAwMDAwMDB9.' +
      'dGVzdHNpZ25hdHVyZQ';

  await page.addInitScript(({ user, token }) => {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', token);
  }, { user, token });
}

function autoAcceptDialogs(page) {
  page.on('dialog', async (d) => {
    // prompt/confirm/alert all get accepted
    if (d.type() === 'prompt') return d.accept(d.defaultValue());
    return d.accept();
  });
}

module.exports = { injectAuth, autoAcceptDialogs };