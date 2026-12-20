"use strict";

const LORITTA_ID = "297153970613387264";
const { addBalanceOnce } = require("./economia-saldo");

module.exports = function startLorittaRepRewards(client) {
  client.on("messageCreate", async (message) => {
    if (!message.guild || message.author.id !== LORITTA_ID) return;

    // Confere o formato da confirmação pública de reputação enviada pela Loritta.
    const match = message.content.match(
      /<@!?(\d+)>\s+deu uma reputação para\s+<@!?(\d+)>,\s+agora ele possui\s+\*\*[\d.,]+ reputações\*\*!/i
    );
    if (!match) return;

    const senderId = match[1];
    const receiverId = match[2];
    if (!senderId || !receiverId || senderId === receiverId) return;

    const reward = Math.floor(Math.random() * (50000 - 23000 + 1)) + 23000;

    try {
      const result = await addBalanceOnce(message.guild.id, senderId, reward, message.id);
      if (!result.credited) return;

      await message.reply({
        content: `❄️ <@!${senderId}> recebeu **${reward.toLocaleString("pt-BR")} KZ** por enviar uma reputação!`,
        allowedMentions: { users: [senderId], repliedUser: false },
      });
      console.log(`[Loritta REP] ${senderId} recebeu ${reward} KZ em ${message.guild.id} (mensagem ${message.id}).`);
    } catch (error) {
      console.error("[Loritta REP] Falha ao entregar recompensa:", error);
    }
  });

  console.log("[Loritta REP] Recompensas ativadas: 23.000 a 50.000 KZ por confirmação.");
};
