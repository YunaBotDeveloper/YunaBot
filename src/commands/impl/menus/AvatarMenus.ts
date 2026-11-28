import {
  ApplicationCommandType,
  ContextMenuCommandInteraction,
} from 'discord.js';
import {ContextMenuCommand} from '../../ContextMenuCommand';
import {showAvatar} from '../slashes/util/AvatarCommand';

export default class AvatarMenus extends ContextMenuCommand {
  constructor() {
    super('Show avatar', ApplicationCommandType.User);

    this.advancedOptions.cooldown = 5000;
  }

  async run(interaction: ContextMenuCommandInteraction) {
    if (!interaction.isUserContextMenuCommand() || !interaction.inCachedGuild())
      return;

    await showAvatar(
      interaction,
      interaction.targetUser,
      interaction.targetMember,
    );
  }
}
