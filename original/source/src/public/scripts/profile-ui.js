function getApiBase() {
  return window.location.hostname === "localhost"
    ? "http://localhost:3000"
    : "https://ay2526s2-project-class-2b04-group-orange-8o7m.onrender.com";
}

async function loadUserProfile(options = {}) {
  const token = localStorage.getItem("token");
  const userStr = localStorage.getItem("user");
  if (!token || !userStr) {
    window.location.href = "login.html";
    return null;
  }

  const user = JSON.parse(userStr);

  // name
  if (options.nameElId) {
    const el = document.getElementById(options.nameElId);
    if (el) el.textContent = user.name;
  }

  // avatar
  if (options.avatarElId) {
    const avatarEl = document.getElementById(options.avatarElId);

    try {
      const endpoint = options.profileEndpoint || "/profile";
      const res = await fetch(`${getApiBase()}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      let profile = {};
      if (res.ok) profile = await res.json();

      if (profile.profile_picture_url) {
        avatarEl.style.backgroundImage = `url('${profile.profile_picture_url}')`;
        avatarEl.style.backgroundSize = "cover";
        avatarEl.style.backgroundPosition = "center";
        avatarEl.textContent = "";
      } else {
        const initials = user.name.split(" ").map(n => n[0]).join("").toUpperCase();
        avatarEl.textContent = initials;
        avatarEl.style.backgroundImage = "";
      }
    } catch (e) {
      const initials = user.name.split(" ").map(n => n[0]).join("").toUpperCase();
      avatarEl.textContent = initials;
      avatarEl.style.backgroundImage = "";
    }
  }

  return user;
}

window.loadUserProfile = loadUserProfile;