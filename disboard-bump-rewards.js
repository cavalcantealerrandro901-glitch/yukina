"use strict";

const DISBOARD_ID = "1561942348785647716";
const REWARD = 50000;
const BUMP_COOLDOWN_MS = 2 * 60 * 60 * 1000;
const { addBalanceOnce } = require("./economia-saldo");
const { getGuildConfig, updateGuildConfig, getAllConfigs } = require("./bump-config-store");

const reminderTimers = new Map();

async function sendReminder(client, guildId, expectedTime) {
  const config = await getGuildConfig(guildId);
  if (!config || !config.channelId || Number(config.nextReminderAt) !== expectedTime || config.reminderSent) return;

  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;
  const channel = await guild.channels.fetch(config.channelId).catch(() => null);
  if (!channel || !channel.isTextBased() || typeof channel.send !== "function") {
    console.warn("[DISBOARD Bump] Canal configurado não encontrado ou não aceita mensagens:", guildId);
    return;
  }

  const roleMention = config.mentionRole && config.roleId ? "<@&" + config.roleId + ">" : "";
  let content = String(config.message || "🔔 O bump deste servidor já está disponível novamente! Use /bump no canal {canal}.");
  content = content
    .replace(/\{servidor\}/gi, guild.name)
    .replace(/\{canal\}/gi, "<#" + config.channelId + ">")
    .replace(/\{cargo\}/gi, roleMention);

  if (roleMention && !content.includes(roleMention)) content = roleMention + " " + content;

  try {
    await channel.send({
      content: content.slice(0, 1900),
      allowedMentions: {
        parse: [],
        roles: roleMention ? [config.roleId] : [],
        users: [],
      },
    });
    await updateGuildConfig(guildId, { reminderSent: true });
    console.log("[DISBOARD Bump] Lembrete enviado no servidor " + guildId + ".");
  } catch (error) {
    console.error("[DISBOARD Bump] Falha ao enviar lembrete:", error);
  }
}

function scheduleReminder(client, guildId, timestamp) {
  const oldTimer = reminderTimers.get(guildId);
  if (oldTimer) clearTimeout(oldTimer);

  const delay = Math.max(0, timestamp - Date.now());
  const timer = setTimeout(async () => {
    reminderTimers.delete(guildId);
    await sendReminder(client, guildId, timestamp);
  }, delay);
  timer.unref?.();
  reminderTimers.set(guildId, timer);
}

async function restoreReminders(client) {
  const all = await getAllConfigs();
  for (const [guildId, config] of Object.entries(all)) {
    const timestamp = Number(config?.nextReminderAt);
    if (config?.channelId && timestamp > 0 && !config.reminderSent) {
      scheduleReminder(client, guildId, timestamp);
    }
  }
}

module.exports = function startDisboardBumpRewards(client) {
  restoreReminders(client).catch((error) => console.error("[DISBOARD Bump] Falha ao restaurar lembretes:", error));

  client.on("messageCreate", async (message) => {
    if (!message.guild || message.author.id !== DISBOARD_ID) return;
    if (!/^Bump feito!/i.test(String(message.content || "").trim())) return;

    const config = await getGuildConfig(message.guild.id);
    if (!config?.channelId || message.channel.id !== config.channelId) return;

    // A resposta pública precisa carregar os metadados da interação para identificar
    // quem executou /bump. O lembrete é agendado mesmo se esses metadados não vierem.
    const nextReminderAt = Date.now() + BUMP_COOLDOWN_MS;
    await updateGuildConfig(message.guild.id, {
      lastBumpAt: Date.now(),
      nextReminderAt,
      reminderSent: false,
    });
    scheduleReminder(client, message.guild.id, nextReminderAt);

    const userId =
      message.interactionMetadata?.user?.id ||
      message.interaction?.user?.id ||
      null;

    if (!userId || userId === DISBOARD_ID || userId === client.user?.id) {
      console.warn("[DISBOARD Bump] Confirmação recebida sem autor da interação; lembrete agendado, recompensa não entregue.");
      return;
    }

    try {
      const result = await addBalanceOnce(message.guild.id, userId, REWARD, "disboard:" + message.id);
      if (!result.credited) return;

      await message.reply({
        content: `❄️ <@${userId}> recebeu **50.000 KZ** pelo bump realizado no servidor!`,
        allowedMentions: { users: [userId], repliedUser: false },
      });
      console.log(`[DISBOARD Bump] ${userId} recebeu ${REWARD} KZ em ${message.guild.id} (mensagem ${message.id}).`);
    } catch (error) {
      console.error("[DISBOARD Bump] Falha ao entregar recompensa:", error);
    }
  });

  console.log("[DISBOARD Bump] Recompensas ativadas: 50.000 KZ por confirmação; lembrete após 2 horas.");
};
