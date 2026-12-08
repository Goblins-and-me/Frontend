import AnaliticCard from "@/components/admin/AnaliticCard";
import SearchInput from "@/components/admin/SearchInput";
import { ShoppingBag, RussianRuble, UsersRound } from "lucide-react";

export default function Admin() {
  return (
    <div className="p-4">
      <SearchInput
        placeholder="Поиск по разделам: заказы, галерея..."
      />
      <h1 className="text-main mt-4 font-inter font-extrabold text-base">
        Сводка за сегодня
      </h1>
      <p className="mt-1 text-xs text-brand-subtle" role="status">
        Показатели появятся после подключения аналитики
      </p>
      <AnaliticCard
        title="Новых заказов"
        revenue="—"
        ImageProp={ShoppingBag}
        backgroundColor="#ff949a"
      />
      <AnaliticCard
        title="Выручка"
        revenue="—"
        ImageProp={RussianRuble}
        backgroundColor="#66bb6a"
      />
      <AnaliticCard
        title="Активных пользователей"
        revenue="—"
        ImageProp={UsersRound}
        backgroundColor="#009688"
      />
    </div>
  );
}
