import { CommandList, type CommandActionProps } from "../command-list";

export function HelpCommand({ onCommand }: CommandActionProps) {
  return (
    <>
      <h2>Commands</h2>
      <p className="muted">
        Tab completes a matching command. Up/Down recalls history. Shift+Tab moves to the previous
        control.
      </p>
      <details className="keyboard-help">
        <summary>Keyboard shortcuts</summary>
        <dl>
          <dt>Escape</dt>
          <dd>Clear the input.</dd>
          <dt>Ctrl+C</dt>
          <dd>Cancel input or stop audio; selected text can still be copied.</dd>
          <dt>Ctrl+L</dt>
          <dd>Clear the output, keeping history.</dd>
          <dt>Ctrl+A / Ctrl+E</dt>
          <dd>Move to the start or end of the input.</dd>
          <dt>Ctrl+U / Ctrl+K</dt>
          <dd>Delete before or after the cursor.</dd>
          <dt>Ctrl+W</dt>
          <dd>Delete the previous word.</dd>
        </dl>
      </details>
      <CommandList onCommand={onCommand} />
      <p className="muted small">
        Aliases: about → whoami · oss → opensource · resume → cv · countries → atlas · ls → help
      </p>
    </>
  );
}
