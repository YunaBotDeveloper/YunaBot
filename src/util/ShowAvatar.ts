import {
  GuildMember,
  MessageFlags,
  RepliableInteraction,
  User,
  userMention,
} from 'discord.js';
import Access from '../instances/Access';
import {mediaContainer} from './MediaContainer';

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
