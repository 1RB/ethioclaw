/** What bots may react with, from https://core.telegram.org/bots/api#reactiontypeemoji */
const REACTIONS =
  "❤ 👍 👎 🔥 🥰 👏 😁 🤔 🤯 😱 🤬 😢 🎉 🤩 🤮 💩 🙏 👌 🕊 🤡 🥱 🥴 😍 🐳 ❤‍🔥 🌚 🌭 💯 🤣 ⚡ 🍌 🏆 💔 🤨 😐 🍓 🍾 💋 🖕 😈 😴 😭 🤓 👻 👨‍💻 👀 🎃 🙈 😇 😨 🤝 ✍ 🤗 🫡 🎅 🎄 ☃ 💅 🤪 🗿 🆒 💘 🙉 🦄 😘 💊 🙊 😎 👾 🤷‍♂ 🤷 🤷‍♀ 😡".split(
    " ",
  );

/** The emoji as Telegram knows it, or null if it isn't one of its reactions. */
export function toTelegramReaction(emoji: string): string | null {
  // It has them without what asks for the coloured form, and in one skin tone.
  const plain = emoji.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, "");
  // The one it has for laughing.
  const reaction = plain === "😂" ? "🤣" : plain;
  return REACTIONS.includes(reaction) ? reaction : null;
}
