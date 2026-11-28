import {
  ChatInputCommandInteraction,
  DiscordAPIError,
  GuildMember,
  MessageFlags,
  RepliableInteraction,
  RESTJSONErrorCodes,
  User,
  userMention,
} from 'discord.js';
import {Command} from '../../../Command';
import {StatusContainer} from '../../../../util/StatusContainer';
import {mediaContainer} from '../../../../util/MediaContainer';
import Access from '../../../../instances/Access';

export default class BannerCommand extends Command {
  constructor() {
    super('banner', 'Yep another banner command');

    this.advancedOptions.cooldown = 5000;

    this.data.addUserOption(option =>
      option
        .setName('user')
        .setDescription('User you want see')
        .setRequired(false),
    );
  }

  async run(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!interaction.inCachedGuild()) return;

    const option = interaction.options.getUser('user');
    await showBanner(
      interaction,
      option ?? interaction.user,
      option ? interaction.options.getMember('user') : interaction.member,
    );
  }
}

export async function showBanner(
  interaction: RepliableInteraction<'cached'>,
  user: User,
  member: GuildMember | null,
): Promise<void> {
  await interaction.deferReply();

  const emojiAPI = Access.getClient().api.emojiAPI;

  // Banners are only sent on a forced fetch, never in the cached user/member.
  const [userEmoji, targetUser, targetMember] = await Promise.all([
    emojiAPI.getEmojiByName('ui_user'),
    user.fetch(true),
    member?.fetch(true).catch(error => {
      // The member left the guild: fall back to the global banner only.
      if (
        error instanceof DiscordAPIError &&
        error.code === RESTJSONErrorCodes.UnknownMember
      ) {
        return null;
      }
      throw error;
    }),
  ]);

  const banners: [string, string][] = [];
  const globalBanner = targetUser.bannerURL({size: 4096, extension: 'png'});
  const guildBanner = targetMember?.bannerURL({size: 4096, extension: 'png'});
  if (globalBanner) banners.push(['Global banner', globalBanner]);
  if (guildBanner) banners.push(['Server banner', guildBanner]);

  if (!banners.length) {
    await interaction.editReply({
      components: [
        StatusContainer.failed(
          await emojiAPI.getEmojiByName('ui_error'),
          `${userMention(targetUser.id)} has no banner.`,
        ),
      ],
      flags: [MessageFlags.IsComponentsV2],
      allowedMentions: {},
    });

    setTimeout(() => interaction.deleteReply().catch(() => null), 5_000);
    return;
  }

  await interaction.editReply({
    components: [
      mediaContainer(
        `${userEmoji ?? '👤'} Banner of ${userMention(targetUser.id)}`,
        banners,
        new Date(Date.now() + 60_000),
      ),
    ],
    flags: [MessageFlags.IsComponentsV2],
    allowedMentions: {},
  });

  // deleteReply uses the interaction webhook: no channel perms needed.
  setTimeout(() => interaction.deleteReply().catch(() => null), 60_000);
}
