import Markdown from "react-markdown";

// Some plans arrive as a single line with the original Markdown markers.
function formatPlan(text: string) {
  if (text.includes("\n") || !/###? .*\*\*/.test(text)) return text;
  return text
    .replace(/ +--- +/g, "\n\n---\n\n")
    .replace(/ +(?=#{2,4} |\*\*Phase \d+|\*Note:)/gi, "\n\n")
    .replace(/ +(?:\*|-) +(?=\*\*)/g, "\n- ")
    .replace(/ +(\d+\. +)(?=\*\*)/g, "\n$1")
    .replace(/^(#{2,4} [^\n]+)\n(?=[-\d])/gm, "$1\n\n");
}

export function AssistantReply({ content }: { content: string }) {
  return (
    <div className="chat-reply text-sm leading-6 [overflow-wrap:anywhere]">
      <Markdown skipHtml disallowedElements={["img"]}>
        {formatPlan(content.trim())}
      </Markdown>
    </div>
  );
}
