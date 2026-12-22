import React from 'react';
import { AlertTriangle, Leaf } from 'lucide-react';
import { ingredients, suppliedFormulaTotal } from '../data/ingredients';
import { IngredientCard } from '../components/common/IngredientCard';
import { SITE } from '../config/site';

export const Ingredients: React.FC = () => (
  <main className="bg-[#FAF8F0] text-[#26352C] py-12 sm:py-16">
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 sm:px-6 lg:px-8 xl:px-10">
      <header className="mx-auto max-w-3xl space-y-4 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#829B78]/45 bg-white px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#174D35] shadow-sm">
          <Leaf className="h-3.5 w-3.5 text-[#5D7554]" /> Brand-Supplied Ingredient List
        </span>
        <h1 className="font-serif text-3xl font-bold leading-tight text-[#174D35] sm:text-5xl">
          36 Listed Ingredients
        </h1>
        <p className="text-sm leading-relaxed text-[#4E5F54] sm:text-base">
          Explore the complete visual guide to the 36 botanical and mineral ingredients as supplied by the brand.
          Hindi names, English translations, and listed quantities are preserved without modification.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 xl:gap-6">
        {ingredients.map((ingredient, index) => (
          <IngredientCard key={ingredient.nameHindi} ingredient={ingredient} index={index} />
        ))}
      </div>

      <aside className="rounded-2xl border border-[#C5A45B]/50 bg-white p-5 text-sm text-[#26352C] shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#C5A45B]" />
          <div>
            <h2 className="font-serif text-base font-bold text-[#174D35]">
              Formula Weight Transparency Note
            </h2>
            <p className="mt-1 leading-relaxed text-[#4E5F54]">
              The 36 listed quantities add up to <strong className="text-[#174D35]">{suppliedFormulaTotal} g</strong>,
              while the product is labeled as 100 g. Quantities have been preserved as supplied; botanical
              identities and traditional purposes are presented for informational clarity. For questions about
              the final formula or product packaging, contact{' '}
              <a href={`mailto:${SITE.email}`} className="font-bold text-[#174D35] underline">{SITE.email}</a>
              {' '}or{' '}
              <a href={`tel:${SITE.phone}`} className="font-bold text-[#174D35] underline">{SITE.phoneDisplay}</a>.
            </p>
          </div>
        </div>
      </aside>
    </div>
  </main>
);
