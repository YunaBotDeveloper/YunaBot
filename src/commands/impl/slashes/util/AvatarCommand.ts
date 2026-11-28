import {
  ChatInputCommandInteraction,
  GuildMember,
  MessageFlags,
  RepliableInteraction,
  User,
  userMention,
} from 'discord.js';
import {Command} from '../../../Command';
import {mediaContainer} from '../../../../util/MediaContainer';
import Access from '../../../../instances/Access';

export default class AvatarCommand extends Command {
  constructor() {
    super('avatar', 'Yep another avatar command');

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
    await showAvatar(
      interaction,
      option ?? interaction.user,
      option ? interaction.options.getMember('user') : interaction.member,
    );
  }
}

export async function showAvatar(
  interaction: RepliableInteraction<'cached'>,
  targetUser: User,
  targetMember: GuildMember | null,
): Promise<void> {
  await interaction.deferReply();

  const userEmoji =
    await Access.getClient().api.emojiAPI.getEmojiByName('ui_user');

  const avatars: [string, string][] = [
    [
      'Global avatar',
      targetUser.displayAvatarURL({size: 4096, extension: 'png'}),
    ],
  ];
  const guildAvatar = targetMember?.avatarURL({size: 4096, extension: 'png'});
  if (guildAvatar) avatars.push(['Server avatar', guildAvatar]);

  await interaction.editReply({
    components: [
      mediaContainer(
        `${userEmoji ?? '👤'} Avatar of ${userMention(targetUser.id)}`,
        avatars,
        new Date(Date.now() + 60_000),
      ),
    ],
    flags: [MessageFlags.IsComponentsV2],
    allowedMentions: {},
  });

  // deleteReply uses the interaction webhook: no channel perms needed.
  setTimeout(() => interaction.deleteReply().catch(() => null), 60_000);
}
