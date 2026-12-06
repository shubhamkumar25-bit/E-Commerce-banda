import React from 'react';
import { Ingredient } from '../../data/ingredients';
import { SafeImage } from './SafeImage';

interface IngredientCardProps {
  ingredient: Ingredient;
  index?: number;
}

export const IngredientCard: React.FC<IngredientCardProps> = ({ ingredient, index }) => (
  <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E5DFD0] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#829B78] hover:shadow-luxury">
    <div className="relative h-[170px] w-full shrink-0 overflow-hidden bg-[#FAF8F0]">
      <SafeImage
        src={ingredient.image}
        alt={ingredient.alt}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        loading="lazy"
      />
      {typeof index === 'number' && (
        <span className="absolute left-3 top-3 rounded-full bg-[#174D35]/90 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white backdrop-blur-sm">
          #{String(index + 1).padStart(2, '0')}
        </span>
      )}
      <span className="absolute right-3 top-3 rounded-full border border-[#E5DFD0] bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#174D35] shadow-sm">
        {ingredient.quantity} g
      </span>
    </div>

    <div className="flex flex-1 flex-col justify-between p-5">
      <div>
        <h3
          className="font-devanagari-serif text-lg font-bold leading-snug text-[#174D35]"
          lang="hi"
        >
          {ingredient.nameHindi}
        </h3>
        <p className="mt-1 font-sans text-sm font-semibold text-[#26352C]">
          {ingredient.nameEnglish}
        </p>
        <p className="mt-2.5 text-xs leading-relaxed text-[#5D7554]">
          {ingredient.benefit}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E5DFD0] pt-3 text-[11px]">
        <span className="font-medium text-[#829B78]">Supplied proportion</span>
        <span className="font-semibold text-[#174D35]">{ingredient.quantity} g</span>
      </div>
    </div>
  </article>
);
