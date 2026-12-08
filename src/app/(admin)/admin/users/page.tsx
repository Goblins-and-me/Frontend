export default function Users() {
  return (
    <section className="w-full px-4 py-4 text-main sm:px-6 sm:py-5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-base font-semibold">Клиенты</h1>
        <p className="text-xs font-medium text-brand-subtle" role="status">
          Раздел готовится
        </p>
      </div>

      <div className="mt-6 rounded-2xl border border-brand-border bg-brand-surface p-5">
        <p className="text-sm leading-relaxed text-brand-subtle">
          Список клиентов, онлайн-статусы и блокировка появятся после подключения
          соответствующего API. Сейчас эти данные недоступны.
        </p>
      </div>
    </section>
  );
}
