import { updateTeamTheme } from "@/app/equipes/[id]/actions";

export function TeamThemeForm({
  teamId,
  current,
}: {
  teamId: string;
  current: string | null;
}) {
  return (
    <form
      action={updateTeamTheme}
      className="mt-6 flex max-w-xl flex-wrap items-center gap-3 rounded-lg border border-blue-500/30 bg-[color:var(--el-surface)] p-4"
    >
      <input type="hidden" name="teamId" value={teamId} />
      <label className="text-sm text-gray-300">Couleur de l’équipe</label>
      <input
        type="color"
        name="themeColor"
        defaultValue={current ?? "#8b5cf6"}
        className="h-9 w-14 cursor-pointer rounded border border-blue-500/30 bg-transparent"
        aria-label="Couleur de l’équipe"
      />
      <button
        type="submit"
        className="rounded-md bg-blue-500 px-3 py-1.5 text-sm font-semibold hover:bg-blue-400"
      >
        Enregistrer
      </button>
      <button
        type="submit"
        name="reset"
        value="1"
        className="rounded-md border border-blue-500/40 px-3 py-1.5 text-sm text-blue-200 hover:bg-blue-500/10"
      >
        Réinitialiser
      </button>
    </form>
  );
}