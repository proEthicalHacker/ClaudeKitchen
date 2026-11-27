import { Minus, Plus } from 'lucide-react';
import type { MenuItem } from '../data/menu';
import { formatRupees } from '../utils/whatsapp';
import { DishImage } from './DishImage';
import { VegMark } from './VegMark';

interface MenuCardProps {
  item: MenuItem;
  quantity: number;
  onAdd: (item: MenuItem) => void;
  onIncrement: (itemId: string) => void;
  onDecrement: (itemId: string) => void;
}

export function MenuCard({
  item,
  quantity,
  onAdd,
  onIncrement,
  onDecrement,
}: MenuCardProps) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E5E5E0] bg-white transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-[#D4D2CA]">
      <DishImage
        src={item.image}
        alt={item.name}
        aspectClassName="aspect-[4/3]"
        className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-2 text-xs text-[#63615C]">
          <VegMark />
          <span className="truncate">{item.portion}</span>
          {item.popular && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#B93815]">Bestseller</span>
            </>
          )}
        </div>

        <h3 className="text-base font-semibold leading-snug text-[#1A1918]">
          {item.name}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#63615C]">
          {item.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-4 border-t border-[#F0EFEA] pt-4">
          <div className="text-base font-semibold text-[#1A1918] tabular-nums">
            {formatRupees(item.price)}
          </div>

          {quantity === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(item)}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#1A1918] bg-[#1A1918] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#B93815] hover:border-[#B93815] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B93815] whitespace-nowrap"
              aria-label={`Add ${item.name} to bag`}
            >
              Add
            </button>
          ) : (
            <div
              className="inline-flex min-h-[40px] shrink-0 items-center rounded-lg border border-[#1A1918] bg-white"
              role="group"
              aria-label={`Quantity controls for ${item.name}`}
            >
              <button
                type="button"
                onClick={() => onDecrement(item.id)}
                className="flex h-10 w-9 cursor-pointer items-center justify-center text-[#1A1918] transition-colors hover:bg-[#F7F7F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B93815]"
                aria-label={`Decrease quantity of ${item.name}`}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[28px] text-center text-sm font-semibold text-[#1A1918] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onIncrement(item.id)}
                className="flex h-10 w-9 cursor-pointer items-center justify-center text-[#1A1918] transition-colors hover:bg-[#F7F7F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B93815]"
                aria-label={`Increase quantity of ${item.name}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
