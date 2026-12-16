import { commands } from "../lib/commands";

export type CommandActionProps = {
  onCommand?: (command: string) => void;
};

const commandGroups = [
  {
    label: "Profile",
    names: ["whoami", "experience", "skills", "opensource", "education", "contact", "cv"],
  },
  { label: "Explore", names: ["atlas", "play", "stop"] },
  { label: "Terminal", names: ["help", "history", "clear", "theme", "pwd"] },
] as const;

export function CommandList({ onCommand }: CommandActionProps) {
  return (
    <div className="command-list">
      {commandGroups.map(({ label, names }) => (
        <section className="command-group" aria-label={`${label} commands`} key={label}>
          <h2>{label}</h2>
          {commands
            .filter(({ name }) => (names as readonly string[]).includes(name))
            .map(({ name, description }) => (
              <div className="command-item" key={name}>
                {onCommand ? (
                  <button type="button" onClick={() => onCommand(name)}>
                    {name}
                  </button>
                ) : (
                  <code>{name}</code>
                )}
                <span>{description}</span>
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}
