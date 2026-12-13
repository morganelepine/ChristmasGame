"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { listMergeableGroups, mergeKeys } from "@/lib/scoring";
import { setMerges } from "@/lib/room";
import type { Answer, Room } from "@/lib/types";

type Props = { room: Room; answers: Answer[]; run: (action: () => Promise<unknown>) => Promise<boolean>; busy: boolean };

export function MergePanel({ room, answers, run, busy }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const groups = listMergeableGroups(answers, room.merges);
  const hasMerges = Object.keys(room.merges).length > 0;
  const validSelection = selected.filter((key) => groups.some((group) => group.key === key));

  const toggle = (key: string) =>
    setSelected((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));

  const merge = async () => {
    if (await run(() => setMerges(room, mergeKeys(room.merges, validSelection)))) setSelected([]);
  };

  if (groups.length < 2 && !hasMerges) return null;

  return (
    <fieldset className="flex flex-col gap-3 rounded-2xl bg-pine-900/80 p-4">
      <legend className="px-1 text-lg font-semibold">Regrouper des réponses identiques</legend>
      <p className="text-sm text-snow-300">Cochez les réponses qui veulent dire la même chose, puis fusionnez-les.</p>
      <ul className="flex flex-col gap-1">
        {groups.map((group) => (
          <li key={group.key}>
            <label className="flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-pine-800">
              <input
                type="checkbox"
                className="size-5 accent-gold-300"
                checked={validSelection.includes(group.key)}
                onChange={() => toggle(group.key)}
              />
              {group.label}
            </label>
          </li>
        ))}
      </ul>
      <Button variant="secondary" disabled={busy || validSelection.length < 2} onClick={() => void merge()}>
        Fusionner ({validSelection.length})
      </Button>
      {hasMerges && (
        <Button variant="secondary" disabled={busy} onClick={() => void run(() => setMerges(room, {}))}>
          Annuler les fusions
        </Button>
      )}
    </fieldset>
  );
}
