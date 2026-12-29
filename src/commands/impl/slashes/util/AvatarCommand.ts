import {ChatInputCommandInteraction} from 'discord.js';
import {Command} from '../../../Command';
import {showAvatar} from '../../../../util/ShowAvatar';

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
