type CommandDefinition = { name: string; description: string; aliases: readonly string[] };

export const commands = [
  { name: "whoami", description: "Full profile", aliases: ["about"] },
  { name: "experience", description: "Work experience", aliases: [] },
  { name: "skills", description: "Technical skills", aliases: [] },
  { name: "opensource", description: "Open-source contributions", aliases: ["oss"] },
  { name: "education", description: "Degrees and university", aliases: [] },
  { name: "contact", description: "Email, GitHub and LinkedIn", aliases: [] },
  { name: "cv", description: "Download CV (PDF)", aliases: ["resume"] },
  {
    name: "atlas",
    description: "Visited places; --globe for ASCII Earth",
    aliases: ["countries", "travel"],
  },
  { name: "play", description: "Listen to my intro: play intro", aliases: [] },
  { name: "stop", description: "Stop audio playback", aliases: [] },
  { name: "help", description: "List commands", aliases: ["ls"] },
  { name: "history", description: "Command history", aliases: [] },
  { name: "clear", description: "Clear the screen", aliases: [] },
  { name: "theme", description: "Set theme: theme [dark|light]", aliases: [] },
  { name: "pwd", description: "Print the current directory", aliases: [] },
] as const satisfies readonly CommandDefinition[];

type CommandName = (typeof commands)[number]["name"];
export type ContentCommand = Exclude<
  CommandName,
  "history" | "clear" | "theme" | "pwd" | "play" | "stop"
>;
export type CommandResult =
  | { kind: "audio"; action: "intro" | "hire" | "stop" }
  | { kind: "content"; command: Exclude<ContentCommand, "atlas"> }
  | { kind: "content"; command: "atlas"; view?: "globe" }
  | { kind: "error"; message: string }
  | { kind: "history"; entries: string[] }
  | { kind: "clear" }
  | { kind: "theme"; theme?: "dark" | "light" }
  | { kind: "text"; message: string };

export function executeCommand(input: string, history: string[] = []): CommandResult | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) return null;
  const [name, ...args] = normalized.split(/\s+/);
  if (name === "sudo" && args.join(" ") === "hire me") return { kind: "audio", action: "hire" };
  const command = commands.find(
    (entry: CommandDefinition) => entry.name === name || entry.aliases.includes(name),
  );
  if (!command)
    return {
      kind: "error",
      message: `Command not found: ${input.trim()}. Type help for commands.`,
    };
  if (command.name === "play") {
    if (!args.length || (args.length === 1 && args[0] === "intro"))
      return { kind: "audio", action: "intro" };
    return { kind: "error", message: "Usage: play intro" };
  }
  if (command.name === "atlas") {
    if (!args.length) return { kind: "content", command: "atlas" };
    if (args.length === 1 && args[0] === "--globe")
      return { kind: "content", command: "atlas", view: "globe" };
    return { kind: "error", message: "Usage: atlas [--globe]" };
  }
  if (command.name === "theme") {
    const theme = args[0];
    if (args.length > 1 || (theme !== undefined && theme !== "dark" && theme !== "light"))
      return { kind: "error", message: "Usage: theme [dark|light]" };
    return theme ? { kind: "theme", theme } : { kind: "theme" };
  }
  if (args.length)
    return {
      kind: "error",
      message: `${command.name} does not take arguments. Type help for available commands.`,
    };
  if (command.name === "stop") return { kind: "audio", action: "stop" };
  if (command.name === "clear") return { kind: "clear" };
  if (command.name === "history") return { kind: "history", entries: [...history] };
  if (command.name === "pwd") return { kind: "text", message: "/home/visitor/bogdan" };
  return { kind: "content", command: command.name };
}

export function completeCommand(input: string): string[] {
  if (!input) return [];
  if (/\s/.test(input)) {
    return ["play intro", "atlas --globe", "countries --globe", "travel --globe"].filter(
      (command) => command.startsWith(input.toLowerCase()),
    );
  }
  return commands.map((entry) => entry.name).filter((name) => name.startsWith(input.toLowerCase()));
}
