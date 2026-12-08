import CatalogOptionsManager from "@/components/admin/CatalogOptionsManager";

export default function AdminCatalogPage() {
  return (
    <section className="w-full px-4 py-5 text-main sm:px-6 sm:py-6">
      <header className="mb-5">
        <h1 className="text-xl font-extrabold text-brand-ink">
          Начинки и декор
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-brand-muted">
          Общий справочник для всех товаров. Названия, описания и цены
          подставляются в карточку торта и форму заказа.
        </p>
      </header>

      <div className="grid gap-5 xl:grid-cols-2">
        <CatalogOptionsManager
          kind="filling"
          title="Начинки"
          description="Начинки, которые можно выбрать при оформлении заказа."
        />
        <CatalogOptionsManager
          kind="decoration"
          title="Декор"
          description="Украшения, которые можно добавить к торту."
        />
      </div>
    </section>
  );
}
