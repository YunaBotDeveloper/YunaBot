import {
  ApplicationCommandType,
  ContextMenuCommandInteraction,
} from 'discord.js';
import {ContextMenuCommand} from '../../ContextMenuCommand';
import {showBanner} from '../slashes/util/BannerCommand';

export default class BannerMenus extends ContextMenuCommand {
  constructor() {
    super('Show banner', ApplicationCommandType.User);

    this.advancedOptions.cooldown = 5000;
  }

  async run(interaction: ContextMenuCommandInteraction) {
    if (!interaction.isUserContextMenuCommand() || !interaction.inCachedGuild())
      return;

    await showBanner(
      interaction,
      interaction.targetUser,
      interaction.targetMember,
    );
  }
}
