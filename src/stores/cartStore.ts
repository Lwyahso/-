'use client';

// ============================================
// 购物车 Zustand Store
// 未登录：localStorage 持久化
// 已登录：API → Redis + 本地缓存
// ============================================

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItemDisplay } from '@/types';

interface CartState {
  items: CartItemDisplay[];
  itemCount: number;

  // Actions
  setItems: (items: CartItemDisplay[]) => void;
  addItem: (item: CartItemDisplay) => void;
  updateQuantity: (skuId: string, quantity: number) => void;
  toggleSelected: (skuId: string) => void;
  toggleAllSelected: (selected: boolean) => void;
  removeItem: (skuId: string) => void;
  removeSelected: () => void;
  clearCart: () => void;
  getSelectedItems: () => CartItemDisplay[];
  getTotalPrice: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      itemCount: 0,

      setItems: (items) => set({ items, itemCount: items.length }),

      addItem: (item) => {
        const { items } = get();
        const existing = items.find((i) => i.skuId === item.skuId);
        if (existing) {
          const updated = items.map((i) =>
            i.skuId === item.skuId
              ? { ...i, quantity: i.quantity + item.quantity }
              : i
          );
          set({ items: updated, itemCount: updated.length });
        } else {
          set({ items: [...items, item], itemCount: items.length + 1 });
        }
      },

      updateQuantity: (skuId, quantity) => {
        const { items } = get();
        if (quantity <= 0) {
          get().removeItem(skuId);
          return;
        }
        set({
          items: items.map((i) =>
            i.skuId === skuId ? { ...i, quantity } : i
          ),
        });
      },

      toggleSelected: (skuId) => {
        set({
          items: get().items.map((i) =>
            i.skuId === skuId ? { ...i, selected: !i.selected } : i
          ),
        });
      },

      toggleAllSelected: (selected) => {
        set({ items: get().items.map((i) => ({ ...i, selected })) });
      },

      removeItem: (skuId) => {
        const items = get().items.filter((i) => i.skuId !== skuId);
        set({ items, itemCount: items.length });
      },

      removeSelected: () => {
        const items = get().items.filter((i) => !i.selected);
        set({ items, itemCount: items.length });
      },

      clearCart: () => set({ items: [], itemCount: 0 }),

      getSelectedItems: () => get().items.filter((i) => i.selected),

      getTotalPrice: () =>
        get()
          .items.filter((i) => i.selected)
          .reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    {
      name: 'pc-mall-cart',
      // 只持久化 items
      partialize: (state) => ({
        items: state.items,
        itemCount: state.itemCount,
      }),
    }
  )
);
