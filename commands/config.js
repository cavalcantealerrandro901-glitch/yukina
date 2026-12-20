"use strict";

const { SlashCommandBuilder, ChannelType, PermissionFlagsBits } = require("discord.js");
const { getGuildConfig, updateGuildConfig } = require("../bump-config-store");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("config")
    .setDescription("Configure os sistemas da Yukina")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub.setName("bump")
        .setDescription("Configura o canal, cargo e mensagem do lembrete de bump")
        .addChannelOption((option) =>
          option.setName("canal").setDescription("Canal onde os bumps serão aceitos e o lembrete será enviado")
            .addChannelTypes(ChannelType.GuildText).setRequired(false))
        .addRoleOption((option) =>
          option.setName("cargo").setDescription("Cargo que poderá ser mencionado no lembrete")
            .setRequired(false))
        .addBooleanOption((option) =>
          option.setName("mencionar_cargo").setDescription("Ativar ou desativar a menção ao cargo")
            .setRequired(false))
        .addStringOption((option) =>
          option.setName("mensagem").setDescription("Mensagem enviada quando o bump estiver disponível novamente")
            .setMaxLength(1800).setRequired(false))
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: "❄️ Use este comando dentro de um servidor.", ephemeral: true });
    }

    const channel = interaction.options.getChannel("canal");
    const role = interaction.options.getRole("cargo");
    const mentionRole = interaction.options.getBoolean("mencionar_cargo");
    const message = interaction.options.getString("mensagem");
    if (!channel && !role && mentionRole === null && message === null) {
      const current = await getGuildConfig(interaction.guild.id);
      if (!current) {
        return interaction.reply({
          content: "🫧 A configuração de bump ainda não foi definida. Use **/config bump** informando pelo menos uma opção.",
          ephemeral: true,
        });
      }
      const channelText = current.channelId ? "<#" + current.channelId + ">" : "Não definido";
      const roleText = current.roleId ? "<@&" + current.roleId + ">" : "Nenhum";
      return interaction.reply({
        content: [
          "**❄️ Configuração de bump da Yukina**",
          "Canal: " + channelText,
          "Cargo: " + roleText,
          "Menção ao cargo: " + (current.mentionRole ? "Ativada" : "Desativada"),
          "Mensagem: " + (current.message || "Mensagem padrão"),
        ].join("\n"),
        ephemeral: true,
      });
    }

    const patch = {};
    if (channel) patch.channelId = channel.id;
    if (role) {
      patch.roleId = role.id;
      if (mentionRole === null) patch.mentionRole = true;
    }
    if (mentionRole !== null) patch.mentionRole = mentionRole;
    if (message !== null) patch.message = message.trim();
    const updated = await updateGuildConfig(interaction.guild.id, patch);

    return interaction.reply({
      content: [
        "❄️ **Configuração de bump atualizada!**",
        "Canal: " + (updated.channelId ? "<#" + updated.channelId + ">" : "Não definido"),
        "Cargo: " + (updated.roleId ? "<@&" + updated.roleId + ">" : "Nenhum"),
        "Menção ao cargo: " + (updated.mentionRole && updated.roleId ? "Ativada" : "Desativada"),
        "Mensagem: " + (updated.message || "Mensagem padrão"),
        "",
        "O lembrete será enviado duas horas após uma confirmação válida do DISBOARD.",
      ].join("\n"),
      allowedMentions: { roles: [], parse: [] },
      ephemeral: true,
    });
  },
};
