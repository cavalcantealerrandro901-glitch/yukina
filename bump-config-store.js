"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");

const FILE = path.join(process.cwd(), "data", "bump-config.json");
let cache;

async function readAll() {
  if (cache) return cache;
  try {
    const value = JSON.parse(await fs.readFile(FILE, "utf8"));
    cache = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (error) {
    if (error.code !== "ENOENT") console.error("[DISBOARD Config] Falha ao ler configurações:", error);
    cache = {};
  }
  return cache;
}

async function saveAll(data) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const temp = FILE + ".tmp";
  await fs.writeFile(temp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(temp, FILE);
}

async function getGuildConfig(guildId) {
  const all = await readAll();
  return all[String(guildId)] || null;
}

async function updateGuildConfig(guildId, patch) {
  const all = await readAll();
  const key = String(guildId);
  all[key] = { ...(all[key] || {}), ...patch };
  await saveAll(all);
  return all[key];
}

async function getAllConfigs() {
  return readAll();
}

module.exports = { getGuildConfig, updateGuildConfig, getAllConfigs };
