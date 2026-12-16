"use client";

import { useState } from "react";

type PlayerOption = { id: string; name: string };
type TeamInfo = { name: string; players: PlayerOption[] };
type GoalValue = { playerId: string; minute: string };

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  hidden: Record<string, string>;
  home: TeamInfo;
  away: TeamInfo;
  requireScorers: boolean;
  requireMinutes: boolean;
  initialHomeScore: number;
  initialAwayScore: number;
  initialHomeGoals: GoalValue[];
  initialAwayGoals: GoalValue[];
  withJustification?: boolean;
  submitLabel: string;
};

const inputClass =
  "w-full rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-white outline-none focus:border-blue-400";

function toCount(value: string): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 30 ? n : 0;
}

export function ScoreForm(props: Props) {
  const [homeScore, setHomeScore] = useState(String(props.initialHomeScore));
  const [awayScore, setAwayScore] = useState(String(props.initialAwayScore));
  const [homeGoals, setHomeGoals] = useState<GoalValue[]>(props.initialHomeGoals);
  const [awayGoals, setAwayGoals] = useState<GoalValue[]>(props.initialAwayGoals);

  function patch(
    list: GoalValue[],
    setList: (next: GoalValue[]) => void,
    index: number,
    change: Partial<GoalValue>,
  ) {
    const next = [...list];
    while (next.length <= index) next.push({ playerId: "", minute: "" });
    next[index] = { ...next[index], ...change };
    setList(next);
  }

  function rows(
    prefix: "home" | "away",
    team: TeamInfo,
    count: number,
    goals: GoalValue[],
    setGoals: (next: GoalValue[]) => void,
  ) {
    if (!props.requireScorers || count === 0) return null;
    return (
      <div className="mt-3 space-y-2">
        <p className="text-sm text-gray-300">Buteurs de {team.name}</p>
        {team.players.length === 0 && (
          <p className="text-sm text-red-300">Aucun joueur dans l’effectif de cette équipe.</p>
        )}
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="grid grid-cols-[1fr_6rem] gap-2">
            <select
              name={`${prefix}Scorer_${i}`}
              value={goals[i]?.playerId ?? ""}
              onChange={(e) => patch(goals, setGoals, i, { playerId: e.target.value })}
              className={inputClass}
              aria-label={`But ${i + 1} de ${team.name}`}
            >
              <option value="">Buteur…</option>
              {team.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              name={`${prefix}Minute_${i}`}
              type="number"
              min={1}
              max={130}
              placeholder={props.requireMinutes ? "Minute" : "Min. (opt.)"}
              value={goals[i]?.minute ?? ""}
              onChange={(e) => patch(goals, setGoals, i, { minute: e.target.value })}
              className={inputClass}
              aria-label={`Minute du but ${i + 1} de ${team.name}`}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <form action={props.action} className="space-y-4">
      {Object.entries(props.hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm text-gray-300">{props.home.name}</label>
          <input
            name="homeScore"
            type="number"
            min={0}
            max={30}
            required
            value={homeScore}
            onChange={(e) => setHomeScore(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-gray-300">{props.away.name}</label>
          <input
            name="awayScore"
            type="number"
            min={0}
            max={30}
            required
            value={awayScore}
            onChange={(e) => setAwayScore(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {rows("home", props.home, toCount(homeScore), homeGoals, setHomeGoals)}
      {rows("away", props.away, toCount(awayScore), awayGoals, setAwayGoals)}

      {props.withJustification && (
        <div>
          <label className="mb-1 block text-sm text-gray-300">
            Justification de la décision (obligatoire)
          </label>
          <textarea
            name="justification"
            rows={3}
            required
            minLength={10}
            maxLength={1000}
            className={inputClass}
          />
        </div>
      )}

      <button
        type="submit"
        className="rounded-md bg-blue-500 px-4 py-2 font-semibold hover:bg-blue-400"
      >
        {props.submitLabel}
      </button>
    </form>
  );
}