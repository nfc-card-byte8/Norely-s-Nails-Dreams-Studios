import { formatMoment } from "./labels";

type Message = { id: string; body: string; from_support: boolean; internal: boolean; created_at: string };

/** El aviso original y sus respuestas, en orden. */
export function Conversation({
  reporter,
  ticket,
  messages,
}: {
  reporter: string;
  ticket: { description: string; created_at: string };
  messages: Message[];
}) {
  const entries = [
    { id: "aviso", body: ticket.description, from_support: false, internal: false, created_at: ticket.created_at },
    ...messages,
  ];
  return (
    <ol className="space-y-6">
      {entries.map((entry) => (
        <li
          key={entry.id}
          className={`border-l-2 pl-5 ${entry.internal ? "border-dashed border-tinta-suave" : entry.from_support ? "border-oro" : "border-hueso-hondo"}`}
        >
          <p className="text-sm text-tinta-suave">
            <strong className="text-negro">
              {entry.internal ? "Nota interna" : entry.from_support ? "Soporte" : reporter}
            </strong>{" "}
            <time dateTime={entry.created_at}>{formatMoment(entry.created_at)}</time>
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words">{entry.body}</p>
        </li>
      ))}
    </ol>
  );
}
