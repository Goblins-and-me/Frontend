'use client';

// import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, User, ShoppingBag, MessagesSquare } from 'lucide-react';

export default function Footer() {
  const pathname = usePathname();

  const navItems = [
    { label: 'Главная', href: '/', icon: Home },
    { label: 'Заказы', href: '/order', icon: ShoppingBag },
    { label: 'Сообщения', href: '/messages', icon: MessagesSquare },
    { label: 'Профиль', href: '/profile', icon: User },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 bg-white px-6 pt-2 shadow-sm pb-safe-nav">
      <div className="mx-auto flex max-w-md items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 transition-colors ${
                isActive ? 'text-brand-highlight' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Icon className="size-6 stroke-2" />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
