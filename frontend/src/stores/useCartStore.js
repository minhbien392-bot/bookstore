import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      addItem: (book, quantity = 1) => {
        const stock = Number(book.Stock ?? book.stock ?? 0);
        if (stock <= 0) {
          return { ok: false, message: 'Sách hiện đã hết hàng' };
        }

        const bookId = book.Id ?? book.bookId;
        const items = get().items;
        const existing = items.find((item) => item.bookId === bookId);
        const currentQty = existing ? existing.quantity : 0;
        const targetQty = currentQty + quantity;

        if (targetQty > stock) {
          return {
            ok: false,
            message: `Chỉ còn ${stock} cuốn "${book.Title ?? book.title}" trong kho`,
          };
        }

        if (existing) {
          set({
            items: items.map((item) =>
              item.bookId === bookId
                ? {
                    ...item,
                    quantity: targetQty,
                    price: book.Price ?? item.price,
                    stock,
                    title: book.Title ?? item.title,
                    coverUrl: book.CoverUrl ?? item.coverUrl,
                  }
                : item
            ),
          });
        } else {
          set({
            items: [
              ...items,
              {
                bookId,
                title: book.Title,
                isbn: book.ISBN,
                price: book.Price,
                stock,
                coverUrl: book.CoverUrl || '',
                authorName: book.Authors?.Name || '',
                quantity,
              },
            ],
          });
        }

        return { ok: true, message: 'Đã thêm vào giỏ hàng' };
      },

      updateQuantity: (bookId, quantity) => {
        const items = get().items;
        const target = items.find((item) => item.bookId === bookId);
        if (!target) return;

        const maxStock =
          target.stock === undefined || target.stock === null
            ? 99
            : Math.max(1, Number(target.stock) || 1);
        const nextQty = Math.max(1, Math.min(Number(quantity) || 1, maxStock));
        set({
          items: items.map((item) =>
            item.bookId === bookId ? { ...item, quantity: nextQty } : item
          ),
        });
      },

      removeItem: (bookId) => {
        set({ items: get().items.filter((item) => item.bookId !== bookId) });
      },

      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'hihi_cart',
    }
  )
);
