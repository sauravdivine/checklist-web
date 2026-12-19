export function Logo() {
  return (
    <div className="flex items-center gap-2.5 text-lg font-extrabold">
      <span aria-hidden="true" className="grid size-6.5 grid-cols-2 gap-[3px] *:rounded-[6px]">
        <i className="bg-primary" />
        <i className="bg-tile-purple" />
        <i className="bg-brand-blue" />
        <i className="bg-tile-yellow" />
      </span>
      Checklist
    </div>
  )
}
