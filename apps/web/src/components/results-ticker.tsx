import Link from "next/link";

type TickerItem = {
  id: string;
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
};

export function ResultsTicker({ items }: { items: TickerItem[] }) {
  if (items.length === 0) return null;
  const doubled = [...items, ...items];

  return (
    <div className="marquee overflow-hidden border-y border-blue-500/20 bg-[color:var(--el-surface-2)] py-2 text-sm">
      <div className="marquee-track gap-10 px-5">
        {doubled.map((item, index) => (
          <Link
            key={`${item.id}-${index}`}
            href={`/matchs/${item.id}`}
            className="whitespace-nowrap text-gray-300 hover:text-white"
          >
            <span className="mr-2 rounded bg-green-500/20 px-1.5 py-0.5 text-[10px] font-bold text-green-300">
              FINAL
            </span>
            {item.home}{" "}
            <strong className="text-white">
              {item.homeScore} - {item.awayScore}
            </strong>{" "}
            {item.away}
          </Link>
        ))}
      </div>
    </div>
  );
}