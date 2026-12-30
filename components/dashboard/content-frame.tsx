export default function ContentFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      data-slot="page-scroller"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden"
    >
      <div className="flex min-w-0 flex-1 flex-col p-4 md:p-6">{children}</div>
    </div>
  );
}
