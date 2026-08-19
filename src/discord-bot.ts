import { ActionRowBuilder, ButtonBuilder, ButtonStyle, Client, EmbedBuilder, GatewayIntentBits, REST, Routes, SlashCommandBuilder, type APIEmbedField } from 'discord.js';
import type { CalendarEvent } from './domain/events.js';
import type { CalendarSettings } from './domain/calendar.js';
import { CalendarRepository } from './storage/database.js';

export type CalendarMessagePayload = {
  embeds: EmbedBuilder[];
  components: ActionRowBuilder<ButtonBuilder>[];
};

export function renderCalendarMessage(settings: CalendarSettings, events: CalendarEvent[], publicUrl: string): CalendarMessagePayload {
  const fields: APIEmbedField[] = events.slice(0, 12).map((event) => ({ name: event.start.slice(0, 16).replace('T', ' '), value: `${event.title}`, inline: true }));
  const embed = new EmbedBuilder().setColor('#ef6d5c').setTitle(`📅 ${settings.name}`).setDescription('이번 달 일정을 한눈에 확인하세요. 날짜를 자세히 관리하려면 웹 캘린더를 열어주세요.').addFields(fields.length ? fields : [{ name: '등록된 일정이 없습니다', value: '웹 캘린더에서 첫 일정을 추가해보세요.' }]).setFooter({ text: '달력봇 · Asia/Seoul' });
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setLabel('📅 월간 캘린더 열기').setStyle(ButtonStyle.Link).setURL(publicUrl));
  return { embeds: [embed], components: [row] };
}

export function createDiscordClient(): Client {
  return new Client({ intents: [GatewayIntentBits.Guilds] });
}

export async function startDiscordBot(): Promise<void> {
  const token = process.env.DISCORD_BOT_TOKEN; const appId = process.env.DISCORD_APPLICATION_ID;
  if (!token || !appId) throw new Error('DISCORD_BOT_TOKEN and DISCORD_APPLICATION_ID are required');
  const commands = [
    new SlashCommandBuilder().setName('calendar').setDescription('달력봇을 관리합니다').addSubcommand((command) => command.setName('setup').setDescription('이 채널에 달력을 설정합니다').addStringOption((option) => option.setName('name').setDescription('달력 이름').setRequired(false))).addSubcommand((command) => command.setName('post').setDescription('월간 달력 메시지를 다시 게시합니다')).addSubcommand((command) => command.setName('name').setDescription('달력 이름을 변경합니다').addStringOption((option) => option.setName('value').setDescription('새 달력 이름').setRequired(true))),
  ].map((command) => command.toJSON());
  const rest = new REST({ version: '10' }).setToken(token); await rest.put(Routes.applicationCommands(appId), { body: commands });
  const repository = new CalendarRepository();
  const client = createDiscordClient();
  client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand() || interaction.commandName !== 'calendar' || !interaction.guildId) return;
    const subcommand = interaction.options.getSubcommand();
    const settings = repository.getSettings(interaction.guildId);
    if (subcommand === 'name') {
      const name = interaction.options.getString('value', true);
      const updated = repository.updateSettings(interaction.guildId, { ...settings, name });
      await interaction.reply(`✅ 달력 이름을 **${updated.name}**(으)로 변경했습니다.`);
      return;
    }
    if (subcommand === 'setup') {
      const name = interaction.options.getString('name') || settings.name;
      const updated = repository.updateSettings(interaction.guildId, { ...settings, name });
      const url = `${process.env.PUBLIC_URL || 'http://localhost:3000/?server=' + interaction.guildId}`.replace('demo-server', interaction.guildId);
      await interaction.reply(renderCalendarMessage(updated, [], url));
      return;
    }
    const now = new Date();
    const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const next = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));
    await interaction.reply(renderCalendarMessage(settings, repository.listEvents(interaction.guildId, from, next.toISOString().slice(0, 10)), `${process.env.PUBLIC_URL || 'http://localhost:3000'}?server=${interaction.guildId}`));
  });
  client.once('ready', () => console.log(`달력봇 로그인: ${client.user?.tag}`)); await client.login(token);
}

if (process.env.RUN_DISCORD_BOT === 'true' && process.env.NODE_ENV !== 'test') {
  startDiscordBot().catch((error) => { console.error(error); process.exitCode = 1; });
}
