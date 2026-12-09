import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Minus,
  Package,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  PaymentMethod,
  PosCartItem,
  PosProduct,
  PosSale,
  WorkshopSettings,
} from '../types/workshop';
import { formatCurrency, formatDateDisplay, getTodayISO } from '../utils/format';

interface PosViewProps {
  products: PosProduct[];
  sales: PosSale[];
  settings: WorkshopSettings;
  onAddProduct: (product: PosProduct) => void;
  onCompleteSale: (sale: PosSale) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Transferencia',
  'Tarjeta Débito',
  'Tarjeta Crédito',
  'Mercado Pago',
];

export const PosView: React.FC<PosViewProps> = ({
  products,
  sales,
  settings,
  onAddProduct,
  onCompleteSale,
}) => {
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [discountPct, setDiscountPct] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [clientName, setClientName] = useState('Consumidor Final');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [lastSaleTicket, setLastSaleTicket] = useState<PosSale | null>(null);
  const [ticketSize, setTicketSize] = useState<'80mm' | '48x80'>('80mm');

  // New product form
  const [pName, setPName] = useState('');
  const [pSku, setPSku] = useState('');
  const [pCat, setPCat] = useState('Accesorios');
  const [pPrice, setPPrice] = useState('');
  const [pCost, setPCost] = useState('');
  const [pStock, setPStock] = useState('10');

  const sym = settings.currencySymbol || '$';

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, query]);

  const addToCart = (product: PosProduct) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = Math.min(item.product.stock, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const subtotal = cart.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );
  const discountAmount = Math.round((subtotal * Math.max(0, discountPct)) / 100);
  const total = Math.max(0, subtotal - discountAmount);

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const nextTicketNumber =
      sales.reduce((max, s) => Math.max(max, s.ticketNumber), 0) + 1;

    const sale: PosSale = {
      id: `sale-${Date.now()}`,
      ticketNumber: nextTicketNumber,
      date: getTodayISO(),
      items: cart.map((c) => ({
        productId: c.product.id,
        name: c.product.name,
        quantity: c.quantity,
        unitPrice: c.product.price,
      })),
      subtotal,
      discountPercent: discountPct,
      total,
      paymentMethod,
      clientName: clientName.trim() || 'Consumidor Final',
    };

    onCompleteSale(sale);
    setLastSaleTicket(sale);
    setCart([]);
    setDiscountPct(0);
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    onAddProduct({
      id: `prod-${Date.now()}`,
      sku: pSku.trim() || `ART-${Math.floor(100 + Math.random() * 900)}`,
      name: pName.trim(),
      category: pCat.trim() || 'Accesorios',
      price: Math.max(0, Number(pPrice) || 0),
      cost: Math.max(0, Number(pCost) || 0),
      stock: Math.max(0, Number(pStock) || 0),
    });
    setPName('');
    setPSku('');
    setPPrice('');
    setPCost('');
    setPStock('10');
    setProductModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#091627] border border-[#1a3150] rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-[#0f2440] border border-[#1f3d63] flex items-center justify-center text-sky-400">
            <Store className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold tracking-wide text-white uppercase">
              PUNTO DE VENTA — ACCESORIOS Y REPUESTOS
            </h1>
            <div className="h-[2px] w-28 bg-sky-500 rounded-full mt-0.5" />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setProductModalOpen(true)}
          className="h-8 px-3.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nuevo producto
        </button>
      </div>

      {/* Main Split: Product Grid + Checkout Cart */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 items-start">
        <div className="space-y-3">
          <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar producto por nombre, SKU o categoría..."
                className="w-full h-9 pl-9 pr-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product)}
                  className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                    outOfStock
                      ? 'bg-[#07111e] border-[#15253d] opacity-55 cursor-not-allowed'
                      : 'bg-[#091526] border-[#1a3150] hover:border-sky-500 hover:bg-[#0d1f37] cursor-pointer'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-nums text-slate-400">
                      <span>{product.sku}</span>
                      <span>
                        Stock: <strong className="text-slate-200">{product.stock}</strong>
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-white mt-1 leading-snug">
                      {product.name}
                    </div>
                    <div className="text-[11px] text-sky-400 mt-1">{product.category}</div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#152842]">
                    <span className="text-base font-extrabold font-mono-nums text-emerald-400">
                      {formatCurrency(product.price, sym)}
                    </span>
                    <span className="text-[11px] font-semibold text-sky-300 inline-flex items-center gap-1">
                      <Plus className="w-3.5 h-3.5" />
                      Agregar
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: POS Cart */}
        <div className="bg-[#091526] border border-[#1a3150] rounded-xl p-4 space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#1a3150] pb-2.5">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-sky-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                Ticket Actual
              </span>
            </div>
            <span className="text-xs font-mono-nums text-slate-400">
              {cart.reduce((a, b) => a + b.quantity, 0)} ítems
            </span>
          </div>

          {cart.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 space-y-1">
              <Package className="w-7 h-7 mx-auto text-slate-500 mb-2" />
              <p>Tocá un producto del catálogo para agregarlo al ticket.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={item.product.id}
                  className="p-2.5 rounded-lg bg-[#060f1d] border border-[#182e4c] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {item.product.name}
                    </div>
                    <div className="text-[11px] font-mono-nums text-slate-400">
                      {formatCurrency(item.product.price, sym)} c/u
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, -1)}
                      className="w-6 h-6 rounded bg-[#0e2038] hover:bg-[#19355c] flex items-center justify-center text-slate-200 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-mono-nums font-bold text-white">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, 1)}
                      className="w-6 h-6 rounded bg-[#0e2038] hover:bg-[#19355c] flex items-center justify-center text-slate-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateQty(item.product.id, -item.quantity)}
                      className="w-6 h-6 rounded hover:bg-rose-900/60 flex items-center justify-center text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2.5 border-t border-[#1a3150] pt-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Cliente</label>
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full h-8 px-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Forma de pago</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full h-8 px-2 rounded bg-[#060f1d] border border-[#1d3554] text-xs text-white"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Descuento %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={discountPct}
                  onChange={(e) =>
                    setDiscountPct(
                      Math.min(100, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full h-8 px-2.5 rounded bg-[#060f1d] border border-[#1d3554] text-xs font-mono-nums text-white"
                />
              </div>
            </div>

            <div className="rounded-lg bg-[#060f1d] border border-[#182e4c] p-3 space-y-1 font-mono-nums text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal, sym)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-amber-400">
                  <span>Descuento ({discountPct}%)</span>
                  <span>-{formatCurrency(discountAmount, sym)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-emerald-400 pt-1 border-t border-[#152842]">
                <span>TOTAL</span>
                <span>{formatCurrency(total, sym)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={handleCheckout}
              className="w-full h-10 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              Cobrar y emitir ticket
            </button>
          </div>
        </div>
      </div>

      {/* Add Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleCreateProduct}
            className="bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-md w-full p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#1a3150] pb-2.5">
              <h3 className="text-sm font-bold text-white">Nuevo producto en catálogo</h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Nombre *</label>
              <input
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">SKU / Código</label>
                <input
                  value={pSku}
                  onChange={(e) => setPSku(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-xs font-mono-nums text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Categoría</label>
                <input
                  value={pCat}
                  onChange={(e) => setPCat(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Precio venta *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-xs font-mono-nums text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Costo</label>
                <input
                  type="number"
                  min={0}
                  value={pCost}
                  onChange={(e) => setPCost(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-xs font-mono-nums text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Stock inicial</label>
                <input
                  type="number"
                  min={0}
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] text-xs font-mono-nums text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 rounded text-xs font-semibold bg-[#0e2038] text-slate-300 border border-[#1d3554] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
              >
                Guardar producto
              </button>
            </div>
          </form>
        </div>
      )}

      {/* POS Ticket Receipt Modal (portaled outside .no-print so window.print prints cleanly) */}
      {lastSaleTicket &&
        createPortal(
          <div className="print-modal-root fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="print-modal-card bg-[#0b192c] border border-[#1d3554] rounded-xl max-w-sm w-full overflow-hidden shadow-2xl">
              <div className="no-print flex items-center justify-between px-4 py-3 border-b border-[#1a3150]">
                <span className="text-sm font-bold text-white">
                  Venta registrada — Ticket #{lastSaleTicket.ticketNumber}
                </span>
                <button
                  type="button"
                  onClick={() => setLastSaleTicket(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="no-print flex items-center justify-between px-4 py-2 border-b border-[#1a3150] bg-[#081322] text-xs">
                <span className="text-slate-400">Formato:</span>
                <div className="inline-flex rounded bg-[#060f1d] border border-[#1d3554] p-0.5">
                  <button
                    type="button"
                    onClick={() => setTicketSize('80mm')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      ticketSize === '80mm'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    80mm
                  </button>
                  <button
                    type="button"
                    onClick={() => setTicketSize('48x80')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      ticketSize === '48x80'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    48×80mm
                  </button>
                </div>
              </div>

              <div className="print-modal-body p-4 bg-[#07111e]">
                <div
                  className={`print-only-area bg-white text-slate-950 mx-auto rounded font-mono ${
                    ticketSize === '48x80'
                      ? 'w-[48mm] h-[80mm] box-border overflow-hidden p-[2mm] text-[7.5px] leading-[1.18] flex flex-col justify-between border border-slate-300'
                      : 'w-[290px] p-4 text-[11px]'
                  }`}
                >
                  <div>
                    <div
                      className={`text-center border-b border-dashed border-slate-400 ${
                        ticketSize === '48x80' ? 'pb-1 mb-1' : 'pb-2 mb-2'
                      }`}
                    >
                      <div
                        className={`font-extrabold ${
                          ticketSize === '48x80' ? 'text-[10px]' : 'text-sm'
                        }`}
                      >
                        {settings.workshopName}
                      </div>
                      <div className="truncate">{settings.address}</div>
                      <div>Ticket POS #{lastSaleTicket.ticketNumber}</div>
                      <div>{formatDateDisplay(lastSaleTicket.date)}</div>
                    </div>
                    <div className={ticketSize === '48x80' ? 'mb-1 truncate' : 'mb-2'}>
                      Cliente: {lastSaleTicket.clientName}
                    </div>
                    <div
                      className={`border-y border-dashed border-slate-400 ${
                        ticketSize === '48x80'
                          ? 'py-1 space-y-0.5 max-h-[34mm] overflow-hidden'
                          : 'py-2 space-y-1'
                      }`}
                    >
                      {lastSaleTicket.items.map((it, i) => (
                        <div key={i} className="flex justify-between gap-1.5">
                          <span className="truncate">
                            {it.quantity}x {it.name}
                          </span>
                          <span className="shrink-0">
                            {formatCurrency(it.unitPrice * it.quantity, sym)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={ticketSize === '48x80' ? 'pt-1 space-y-0.5' : 'pt-2 space-y-0.5'}>
                    {lastSaleTicket.discountPercent > 0 && (
                      <div
                        className={`flex justify-between text-slate-600 ${
                          ticketSize === '48x80' ? 'text-[7px]' : 'text-[10px]'
                        }`}
                      >
                        <span>Desc. ({lastSaleTicket.discountPercent}%):</span>
                        <span>
                          -{formatCurrency(lastSaleTicket.subtotal - lastSaleTicket.total, sym)}
                        </span>
                      </div>
                    )}
                    <div
                      className={`flex justify-between font-extrabold ${
                        ticketSize === '48x80' ? 'text-[9px]' : 'text-xs'
                      }`}
                    >
                      <span>TOTAL:</span>
                      <span>{formatCurrency(lastSaleTicket.total, sym)}</span>
                    </div>
                    <div
                      className={`text-slate-600 ${
                        ticketSize === '48x80' ? 'text-[6.8px]' : 'text-[10px]'
                      }`}
                    >
                      Pago: {lastSaleTicket.paymentMethod}
                    </div>
                  </div>
                </div>
              </div>

              <div className="no-print flex justify-end gap-2 px-4 py-3 border-t border-[#1a3150]">
                <button
                  type="button"
                  onClick={() => setLastSaleTicket(null)}
                  className="px-3.5 py-1.5 rounded text-xs font-semibold bg-[#0e2038] text-slate-300 border border-[#1d3554] cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir Ticket
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
