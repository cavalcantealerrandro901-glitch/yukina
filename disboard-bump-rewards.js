"use strict";

const DISBOARD_ID = "1561942348785647716";
const REWARD = 50000;
const { addBalanceOnce } = require("./economia-saldo");

module.exports = function startDisboardBumpRewards(client) {
  client.on("messageCreate", async (message) => {
    if (!message.guild || message.author.id !== DISBOARD_ID) return;
    if (!/^Bump feito!/i.test(String(message.content || "").trim())) return;

    // A resposta pública do comando precisa carregar os metadados da interação
    // para identificar com segurança quem executou /bump.
    const userId =
      message.interactionMetadata?.user?.id ||
      message.interaction?.user?.id ||
      null;

    if (!userId || userId === DISBOARD_ID || userId === client.user?.id) {
      console.warn("[DISBOARD Bump] Confirmação recebida sem autor da interação; recompensa não entregue.");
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

  console.log("[DISBOARD Bump] Recompensas ativadas: 50.000 KZ por confirmação.");
};
