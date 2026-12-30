export default function ContentFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </main>
  );
}
