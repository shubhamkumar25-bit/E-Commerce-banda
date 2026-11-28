import React from 'react';
import { AlertTriangle, Leaf } from 'lucide-react';
import { ingredients, suppliedFormulaTotal } from '../data/ingredients';

export const Ingredients: React.FC = () => (
  <main className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
    <header className="mx-auto max-w-3xl space-y-4 text-center">
      <span className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-forest/5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-forest">
        <Leaf className="h-4 w-4" /> Brand-supplied ingredient list
      </span>
      <h1 className="font-serif text-3xl font-bold leading-tight text-forest sm:text-5xl">
        36 listed ingredients
      </h1>
      <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
        The names and quantities below are transcribed as supplied. English names are common translations;
        botanical identities and traditional purposes have not been independently confirmed.
      </p>
    </header>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {ingredients.map((ingredient, index) => (
        <article
          key={ingredient.nameHindi}
          className="flex items-start gap-4 rounded-2xl border border-cream-dark bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-md"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest/5 text-forest">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-semibold text-slate-400">{String(index + 1).padStart(2, '0')}</span>
              <span className="rounded-full bg-[#F7D52B]/20 px-2.5 py-1 text-xs font-bold text-forest">
                {ingredient.quantity} g
              </span>
            </div>
            <h2 className="mt-2 text-base font-bold text-forest" lang="hi">{ingredient.nameHindi}</h2>
            <p className="mt-1 text-xs text-slate-500">{ingredient.nameEnglish}</p>
          </div>
        </article>
      ))}
    </div>

    <aside className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 sm:p-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D71920]" />
        <div>
          <h2 className="font-bold">Formula weight needs brand confirmation</h2>
          <p className="mt-1 leading-relaxed">
            The listed quantities add up to <strong>{suppliedFormulaTotal} g</strong>, while the product is
            described as 100 g. The quantities have not been adjusted; please confirm the final manufacturing
            formula with the brand before treating this list as the 100 g formula.
          </p>
        </div>
      </div>
    </aside>
  </main>
);
