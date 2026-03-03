export default function FeedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 top-[57px] sm:top-[57px] bg-slate-900 z-0">
      {children}
    </div>
  )
}
