import {
  ButtonStyle,
  ContainerBuilder,
  inlineCode,
  subtext,
  time,
  TimestampStyles,
} from 'discord.js';
import {EmbedColors} from './EmbedColors';

/** Header, then one image + download button per [label, url], then a delete-at footer. */
export function mediaContainer(
  title: string,
  media: [label: string, url: string][],
  deleteAt: Date,
): ContainerBuilder {
  const container = new ContainerBuilder()
    .setAccentColor(EmbedColors.random())
    .addTextDisplayComponents(textDisplay =>
      textDisplay.setContent(`## ${title}`),
    );

  for (const [label, url] of media) {
    container
      .addSeparatorComponents(separator => separator)
      .addTextDisplayComponents(textDisplay =>
        textDisplay.setContent(`**Type:** ${inlineCode(label)}`),
      )
      .addMediaGalleryComponents(gallery =>
        gallery.addItems(item => item.setURL(url)),
      )
      .addSectionComponents(section =>
        section
          .addTextDisplayComponents(textDisplay =>
            textDisplay.setContent(subtext(`Download ${label.toLowerCase()}`)),
          )
          .setButtonAccessory(button =>
            button.setLabel('Download').setStyle(ButtonStyle.Link).setURL(url),
          ),
      );
  }

  return container
    .addSeparatorComponents(separator => separator)
    .addTextDisplayComponents(textDisplay =>
      textDisplay.setContent(
        subtext(`Deletes ${time(deleteAt, TimestampStyles.RelativeTime)}`),
      ),
    );
}
