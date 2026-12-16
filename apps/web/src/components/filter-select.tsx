export const filterFieldClass =
  "rounded-md border border-blue-500/30 bg-[color:var(--el-bg)] px-3 py-2 text-sm text-white outline-none focus:border-blue-400";

export function FilterSelect({
  name,
  value,
  placeholder,
  options,
}: {
  name: string;
  value: string;
  placeholder: string;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      name={name}
      defaultValue={value}
      className={filterFieldClass}
      aria-label={placeholder}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}