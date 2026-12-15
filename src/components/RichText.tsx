/** Plain text with ``` fenced code blocks. */
export default function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split("```").map((part, i) => {
        if (i % 2 === 0) {
          return (
            <span key={i} className="whitespace-pre-wrap">
              {part}
            </span>
          );
        }
        const match = part.match(/^(\w+)\n/);
        const lang = match?.[1] || "code";
        const code = part.replace(/^\w*\n/, "");

        return (
          <div
            key={i}
            className="my-3 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-950 text-zinc-100 dark:border-zinc-800"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-3 py-1 font-mono text-[11px] text-zinc-400">
              <span>{lang}</span>
              <span className="flex gap-1.5">
                <span className="size-2 rounded-full bg-zinc-700" />
                <span className="size-2 rounded-full bg-zinc-700" />
                <span className="size-2 rounded-full bg-zinc-700" />
              </span>
            </div>
            <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed sm:text-sm">
              <code>{code}</code>
            </pre>
          </div>
        );
      })}
    </>
  );
}
