import {ChatInputCommandInteraction} from 'discord.js';
import {Command} from '../../../Command';
import {showBanner} from '../../../../util/ShowBanner';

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
