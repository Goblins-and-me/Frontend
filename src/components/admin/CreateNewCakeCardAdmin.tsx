import Image from "next/image";

export default function CreateNewCakeCard() {
  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl bg-white shadow-lg">
      <div className="relative flex w-full flex-[3] items-center justify-center overflow-hidden bg-createNewCakeBG">
        <Image
          src="/Vector.png"
          alt="Иллюстрация торта для нового рецепта"
          width={240}
          height={180}
          className="max-h-full w-auto object-contain"
        />
      </div>
      <div className="flex w-full flex-[1] flex-row overflow-hidden bg-createNewCakeBotom">
        <h2 className="w-full self-center overflow-hidden text-center text-2xl font-medium font-main text-black">
          Новый рецепт
        </h2>
      </div>
    </div>
  );
}
