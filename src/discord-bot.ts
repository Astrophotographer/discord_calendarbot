import { ActionRowBuilder, ButtonBuilder, ButtonStyle, Client, EmbedBuilder, GatewayIntentBits, PermissionFlagsBits, REST, Routes, SlashCommandBuilder } from 'discord.js';
import type { CalendarEvent } from './domain/events.js';
import { buildMonthGrid, type CalendarSettings } from './domain/calendar.js';
import type { CalendarPoll } from './domain/polls.js';
import { CalendarRepository } from './storage/database.js';

export type CalendarMessagePayload = {
  embeds: EmbedBuilder[];
  components: ActionRowBuilder<ButtonBuilder>[];
};

export type PollMessagePayload = CalendarMessagePayload;

export function renderCalendarMessage(settings: CalendarSettings, events: CalendarEvent[], publicUrl: string, year = new Date().getFullYear(), month = new Date().getMonth() + 1): CalendarMessagePayload {
  const days = buildMonthGrid(year, month, events); const headers = '일  월  화  수  목  금  토'; const rows = [];
  for (let index = 0; index < days.length; index += 7) {
    rows.push(days.slice(index, index + 7).map((day) => { const title = day.events[0]?.title?.slice(0, 6) || ''; const label = title ? ` ${title}` : ''; return `${day.currentMonth ? String(day.day).padStart(2, ' ') : '  '}${label}`.padEnd(10, ' '); }).join('│'));
  }
  const grid = `\`\`\`\n${headers}\n${rows.join('\n')}\n\`\`\``;
  const embed = new EmbedBuilder().setColor('#ef6d5c').setTitle(`📅 ${settings.name} · ${year}년 ${month}월`).setDescription(`${grid}\n일정을 자세히 관리하려면 웹 캘린더를 열어주세요.`).setFooter({ text: '달력봇 · Asia/Seoul' });
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setLabel('📅 월간 캘린더 열기').setStyle(ButtonStyle.Link).setURL(publicUrl));
  return { embeds: [embed], components: [row] };
}

export function renderPollMessage(poll: CalendarPoll): PollMessagePayload {
  const lines = poll.options.map((option) => `**${option.date}** · ${option.voters.length}표`).join('\n');
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  const voteButtons = poll.options.map((option) => new ButtonBuilder().setCustomId(`poll:vote:${poll.id}:${option.date}`).setLabel(option.date.slice(5).replace('-', '월 ') + '일').setStyle(ButtonStyle.Primary).setDisabled(poll.status !== 'pending'));
  for (let index = 0; index < voteButtons.length; index += 5) rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(...voteButtons.slice(index, index + 5)));
  rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId(`poll:approve:${poll.id}`).setLabel(poll.status === 'approved' ? `✅ ${poll.approvedDate} 승인됨` : '✅ 일정 승인').setStyle(ButtonStyle.Success).setDisabled(poll.status !== 'pending')));
  const embed = new EmbedBuilder().setColor('#6d91e8').setTitle(`🗳️ ${poll.title}`).setDescription(`${poll.status === 'approved' ? '승인된 일정입니다.' : '가능한 날짜에 투표해 주세요.'}\n\n${lines}`);
  return { embeds: [embed], components: rows };
}

export function createDiscordClient(): Client {
  return new Client({ intents: [GatewayIntentBits.Guilds] });
}

export async function startDiscordBot(): Promise<void> {
  const token = process.env.DISCORD_BOT_TOKEN; const appId = process.env.DISCORD_APPLICATION_ID;
  if (!token || !appId) throw new Error('DISCORD_BOT_TOKEN and DISCORD_APPLICATION_ID are required');
  const commands = [
    new SlashCommandBuilder().setName('calendar').setDescription('달력봇을 관리합니다').addSubcommand((command) => command.setName('setup').setDescription('이 채널에 달력을 설정합니다').addStringOption((option) => option.setName('name').setDescription('달력 이름').setRequired(false))).addSubcommand((command) => command.setName('post').setDescription('월간 달력 메시지를 다시 게시합니다')).addSubcommand((command) => command.setName('name').setDescription('달력 이름을 변경합니다').addStringOption((option) => option.setName('value').setDescription('새 달력 이름').setRequired(true))).addSubcommand((command) => command.setName('poll').setDescription('일정 후보 투표를 시작합니다').addStringOption((option) => option.setName('title').setDescription('투표 제목').setRequired(true)).addStringOption((option) => option.setName('dates').setDescription('YYYY-MM-DD 날짜를 쉼표로 구분해 입력').setRequired(true))),
  ].map((command) => command.toJSON());
  const rest = new REST({ version: '10' }).setToken(token); await rest.put(Routes.applicationCommands(appId), { body: commands });
  const repository = new CalendarRepository();
  const client = createDiscordClient();
  client.on('interactionCreate', async (interaction) => {
    if (!interaction.guildId) return;
    if (interaction.isButton() && interaction.customId.startsWith('poll:')) {
      const [, action, pollId, date] = interaction.customId.split(':');
      try {
        if (action === 'vote') {
          const updated = repository.votePoll(pollId, date, interaction.user.id, interaction.guildId);
          await interaction.update(renderPollMessage(updated));
        } else if (action === 'approve') {
          if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageEvents)) {
            await interaction.reply({ content: '❌ 일정을 승인할 권한이 없습니다.', ephemeral: true });
            return;
          }
          const poll = repository.getPoll(interaction.guildId, pollId);
          const winner = [...poll.options].sort((a, b) => b.voters.length - a.voters.length)[0];
          if (!winner || winner.voters.length === 0) throw new Error('먼저 날짜에 투표해 주세요');
          const approvedDate = winner.date;
          const event = repository.approvePoll(pollId, approvedDate, interaction.guildId);
          await interaction.update(renderPollMessage(repository.getPoll(interaction.guildId, pollId)));
          await interaction.followUp({ content: `✅ **${event.title}** 일정을 ${approvedDate}에 달력에 등록했습니다.` });
          if (interaction.channel?.isTextBased() && 'send' in interaction.channel) {
            const settings = repository.getSettings(interaction.guildId);
            const now = new Date();
            const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
            const next = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));
            const events = repository.listEvents(interaction.guildId, from, next.toISOString().slice(0, 10));
            const url = `${process.env.PUBLIC_URL || 'http://localhost:3000'}?server=${interaction.guildId}`;
            await interaction.channel.send(renderCalendarMessage(settings, events, url, now.getFullYear(), now.getMonth() + 1));
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : '투표 처리에 실패했습니다';
        if (interaction.replied || interaction.deferred) await interaction.followUp({ content: `❌ ${message}`, ephemeral: true });
        else await interaction.reply({ content: `❌ ${message}`, ephemeral: true });
      }
      return;
    }
    if (!interaction.isChatInputCommand() || interaction.commandName !== 'calendar') return;
    const subcommand = interaction.options.getSubcommand();
    const settings = repository.getSettings(interaction.guildId);
    const now = new Date();
    const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const next = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));
    const currentEvents = repository.listEvents(interaction.guildId, from, next.toISOString().slice(0, 10));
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
      await interaction.reply(renderCalendarMessage(updated, currentEvents, url, now.getFullYear(), now.getMonth() + 1));
      return;
    }
    if (subcommand === 'poll') {
      const title = interaction.options.getString('title', true);
      const dates = interaction.options.getString('dates', true).split(',').map((date) => date.trim());
      try {
        const poll = repository.createPoll(title, dates, interaction.guildId);
        await interaction.reply(renderPollMessage(poll));
      } catch (error) {
        await interaction.reply({ content: `❌ ${error instanceof Error ? error.message : '투표를 만들 수 없습니다.'}`, ephemeral: true });
      }
      return;
    }
    await interaction.reply(renderCalendarMessage(settings, currentEvents, `${process.env.PUBLIC_URL || 'http://localhost:3000'}?server=${interaction.guildId}`, now.getFullYear(), now.getMonth() + 1));
  });
  client.once('ready', () => console.log(`달력봇 로그인: ${client.user?.tag}`)); await client.login(token);
}

if (process.env.RUN_DISCORD_BOT === 'true' && process.env.NODE_ENV !== 'test') {
  startDiscordBot().catch((error) => { console.error(error); process.exitCode = 1; });
}
