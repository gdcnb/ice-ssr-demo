export type AddToCartState = {
  status: 'idle' | 'success' | 'error';
  message: string;
  cartCount: number;
};

/** useActionState 的初始值（'use server' 文件只能导出 async 函数，所以放这里） */
export const initialCartState: AddToCartState = {
  status: 'idle',
  message: '',
  cartCount: 0,
};
