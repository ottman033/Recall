export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="card grid place-items-center gap-3 px-6 py-14 text-center">
      {Icon && <Icon size={28} className="text-accent-400" />}
      <h3 className="font-semibold">{title}</h3>
      <p className="max-w-sm text-sm text-white/60">{text}</p>
      {action}
    </div>
  )
}
