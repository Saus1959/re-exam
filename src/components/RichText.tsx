/** Plain text with ``` fenced code blocks. */
export default function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split("```").map((part, i) =>
        i % 2 ? (
          <pre key={i} className="my-2 overflow-x-auto rounded-lg bg-zinc-100 p-3 font-mono text-sm font-normal">
            {part.replace(/^\w*\n/, "")}
          </pre>
        ) : (
          <span key={i} className="whitespace-pre-wrap">{part}</span>
        ),
      )}
    </>
  );
}
