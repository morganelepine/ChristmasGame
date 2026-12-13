import { computeRound, type Column, type Group, type Review } from "@/lib/scoring";
import type { Answer, Player } from "@/lib/types";

const COLUMNS: { column: Column; title: string; hint: string }[] = [
  { column: "most", title: "Le plus cité", hint: "2 pts pour la réponse la plus donnée, 1 pt si partagée" },
  { column: "least", title: "Le moins cité", hint: "2 pts si unique, 1 pt si peu partagée" },
];

function GroupRow({ group, names, showPoints }: { group: Group; names: string; showPoints: boolean }) {
  const count = group.playerIds.length;
  return (
    <li className={`pop-in flex items-center gap-4 rounded-2xl surface px-5 py-3 ${group.rejected ? "opacity-60" : ""}`}>
      <span className="min-w-12 rounded-full bg-snow-50/10 px-3 py-1 text-center text-2xl font-bold tabular-nums" aria-label={`${count} joueur${count > 1 ? "s" : ""}`}>
        ×{count}
      </span>
      <div className="flex-1">
        <p className={`text-3xl font-semibold ${group.rejected ? "line-through" : ""}`}>{group.label}</p>
        <p className="text-xl text-snow-50/90">{names}</p>
      </div>
      {group.rejected ? (
        <span className="rounded-full bg-berry-500 px-4 py-1 text-xl font-semibold text-white">Refusée</span>
      ) : showPoints && (
        <span className={`text-3xl font-bold tabular-nums ${group.points ? "text-gold-300" : "text-snow-300"}`}>
          +{group.points}
        </span>
      )}
    </li>
  );
}

type Props = { answers: Answer[]; players: Player[]; review: Review; showPoints: boolean };

export function RevealBoard({ answers, players, review, showPoints }: Props) {
  const result = computeRound(answers, review);
  const nameOf = (id: string) => players.find((player) => player.id === id)?.name ?? "?";
  const answered = new Set(answers.map((answer) => answer.player_id));
  const absent = players.filter((player) => !answered.has(player.id)).map((player) => player.name);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-8">
        {COLUMNS.map(({ column, title, hint }) => (
          <section key={column} className="flex flex-col gap-3">
            <h3 className="text-4xl font-bold">{title}</h3>
            {showPoints && <p className="text-lg text-snow-300">{hint}</p>}
            <ul className="flex flex-col gap-3">
              {result[column].map((group) => (
                <GroupRow
                  key={group.key}
                  group={group}
                  names={group.playerIds.map(nameOf).join(", ")}
                  showPoints={showPoints}
                />
              ))}
            </ul>
            {result.silentPlayerIds[column].length > 0 && (
              <p className="text-xl text-snow-300">Sans réponse : {result.silentPlayerIds[column].map(nameOf).join(", ")}</p>
            )}
          </section>
        ))}
      </div>
      {absent.length > 0 && <p className="text-xl text-snow-300">N&apos;ont pas répondu : {absent.join(", ")}</p>}
    </div>
  );
}
