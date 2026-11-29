/**
 * Optional Steamworks SDK bridge for Electron desktop builds.
 * Loads gracefully ONLY when `steamworks.js` is installed AND `steam_appid.txt` is present
 * (Steam depot builds). Standalone itch.io / Lynk.id / QA builds continue running cleanly with zero dependency.
 */
const fs = require('node:fs');
const path = require('node:path');

function initSteamworks(appRoot) {
  const appIdFile = path.join(appRoot, 'steam_appid.txt');
  const envAppId = process.env.LEMBUR_STEAM_APP_ID;
  if (!envAppId && !fs.existsSync(appIdFile)) {
    return { active: false, client: null, unlockAchievement: () => false };
  }
  try {
    // Dynamic require keeps standalone non-Steam Electron builds 100% dependency-free.
    const steamworks = require('steamworks.js');
    const appId = envAppId ? Number(envAppId) : Number(fs.readFileSync(appIdFile, 'utf8').trim());
    if (!Number.isFinite(appId) || appId <= 0) {
      return { active: false, client: null, unlockAchievement: () => false };
    }
    if (typeof steamworks.restartAppIfNecessary === 'function' && steamworks.restartAppIfNecessary(appId)) {
      process.exit(0);
    }
    const client = steamworks.init(appId);
    return {
      active: true,
      client,
      unlockAchievement: (id) => {
        try {
          return Boolean(client.achievement.activate(String(id)));
        } catch {
          return false;
        }
      },
    };
  } catch {
    return { active: false, client: null, unlockAchievement: () => false };
  }
}

module.exports = { initSteamworks };
