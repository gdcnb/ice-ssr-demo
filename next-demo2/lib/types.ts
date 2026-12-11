/** API Route 与客户端组件共享的类型（Pages Router 没有 Server Action，靠 HTTP 边界传数据） */

export type AddToCartPayload = {
  handle: string;
  variantId: string;
  quantity: number;
};

export type AddToCartResult = {
  status: 'success' | 'error';
  message: string;
  cartCount: number;
};
