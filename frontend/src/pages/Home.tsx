import React from 'react';
import { ArrowRight, Facebook, Instagram, Leaf, ShieldCheck, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SITE } from '../config/site';
import { ingredients, suppliedFormulaTotal } from '../data/ingredients';

const productPath = '/product/jeevan-shaili-ayurvedic-dant-manjan';
export const Home: React.FC = () => (
  <main className="space-y-20 pb-16">
    <section className="relative overflow-hidden border-b border-cream-dark bg-gradient-to-br from-[#fffdf3] via-white to-[#edf6ee]">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-20">
        <div className="space-y-6 text-center lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-wider text-forest">
            <Leaf className="h-4 w-4" /> Traditional Ayurvedic oral care
          </span>
          <h1 className="font-serif text-3xl font-bold leading-tight text-forest sm:text-5xl lg:text-6xl" lang="hi">
            प्राकृतिक जड़ी-बूटियों से निर्मित दंत मंजन
          </h1>
          <p className="text-xl font-semibold text-[#D71920]" lang="hi">
            प्राकृतिक का वरदान, आयुर्वेद का विधान
          </p>
          <p className="mx-auto max-w-xl text-sm leading-7 text-slate-600 sm:text-base lg:mx-0">
            Jeevan Shaili Dant Manjan is a traditional herbal tooth powder. Explore the brand-supplied ingredient
            list and product information, with details shown transparently where they still need confirmation.
          </p>
          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row lg:justify-start">
            <Link
              to={productPath}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#087C32] px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#066829]"
            >
              Buy Now <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/ingredients"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-forest/25 bg-white px-7 py-3.5 text-sm font-bold text-forest transition hover:border-forest hover:bg-forest/5"
            >
              Explore ingredients
            </Link>
          </div>
          <p className="text-xs font-medium text-slate-500" lang="hi">स्वस्थ दांत, स्वस्थ मुस्कान</p>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute inset-8 rounded-full bg-[#F7D52B]/20 blur-3xl" aria-hidden="true" />
          <img
            src={SITE.productImage}
            alt="Jeevan Shaili Ayurveda Dant Manjan original product packaging"
            className="relative mx-auto aspect-square w-full object-contain drop-shadow-2xl"
            fetchPriority="high"
          />
          <div className="absolute bottom-3 left-2 flex items-center gap-3 rounded-2xl border border-cream-dark bg-white/95 p-3 shadow-lg sm:bottom-8 sm:left-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#087C32] text-sm font-extrabold text-[#F7D52B]">36</span>
            <div>
              <p className="text-xs font-bold text-forest">Ingredients listed</p>
              <p className="text-[11px] text-slate-500">See formula note below</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
      {[
        { icon: Leaf, title: 'Traditional herbal tooth powder', note: 'Ayurvedic oral-care positioning' },
        { icon: ShieldCheck, title: 'Transparent product details', note: 'No unverified ratings or medical claims' },
        { icon: ArrowRight, title: '100 g declared net weight', note: 'As provided in the brand brief' }
      ].map(({ icon: Icon, title, note }) => (
        <div key={title} className="flex items-center gap-4 rounded-2xl border border-cream-dark bg-white p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#087C32]/10 text-[#087C32]">
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-forest">{title}</h2>
            <p className="mt-1 text-xs text-slate-500">{note}</p>
          </div>
        </div>
      ))}
    </section>

    <section className="bg-[#f7f5ea] py-16 sm:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="space-y-4">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#087C32]">Know what is listed</span>
          <h2 className="font-serif text-3xl font-bold text-forest sm:text-4xl">36 ingredients, openly listed</h2>
          <p className="text-sm leading-7 text-slate-600">
            Review the Hindi ingredient names and quantities supplied by the brand. English names are common
            translations; ingredient identities and traditional purposes require brand confirmation.
          </p>
          <Link to="/ingredients" className="inline-flex items-center gap-2 font-bold text-[#087C32] hover:text-[#D71920]">
            See all ingredients <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ingredients.slice(0, 6).map((ingredient) => (
            <div key={ingredient.nameHindi} className="rounded-2xl border border-cream-dark bg-white p-4">
              <Leaf className="mb-3 h-5 w-5 text-[#087C32]" aria-hidden="true" />
              <p className="text-sm font-bold text-forest" lang="hi">{ingredient.nameHindi}</p>
              <p className="mt-1 text-xs text-slate-500">{ingredient.quantity} g listed</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="grid gap-8 rounded-3xl bg-[#087C32] p-7 text-white sm:p-10 lg:grid-cols-2 lg:p-14">
        <div className="space-y-4">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#F7D52B]">Why Jeevan Shaili Ayurveda?</span>
          <h2 className="font-serif text-3xl font-bold sm:text-4xl">A traditional product, described with care</h2>
        </div>
        <ul className="space-y-4 text-sm leading-6 text-white/90">
          <li className="flex gap-3"><span className="text-[#F7D52B]">●</span><span>Product identity and net weight presented as provided by the brand.</span></li>
          <li className="flex gap-3"><span className="text-[#F7D52B]">●</span><span>Ingredient quantities shown without silently changing the supplied formulation.</span></li>
          <li className="flex gap-3"><span className="text-[#F7D52B]">●</span><span>Usage advice and policies are not guessed; check the package or contact the brand.</span></li>
        </ul>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="grid items-center gap-8 rounded-3xl border border-cream-dark bg-white p-7 sm:p-10 lg:grid-cols-2">
        <div className="space-y-4">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#087C32]">Before use</span>
          <h2 className="font-serif text-3xl font-bold text-forest">Follow confirmed product directions</h2>
          <p className="text-sm leading-7 text-slate-600">
            Usage instructions are not confirmed here. Follow the directions printed on the product packaging
            and ask a qualified dental professional whether this product is suitable for you. This product is
            not presented as a treatment for dental or gum disease.
          </p>
        </div>
        <aside className="rounded-2xl border border-[#D71920]/20 bg-[#D71920]/5 p-5 text-sm leading-6 text-slate-700">
          <p className="font-bold text-[#D71920]">Ingredient formula note</p>
          <p className="mt-2">
            The 36 quantities provided total <strong>{suppliedFormulaTotal} g</strong>, not 100 g. They are
            preserved as supplied and should be checked against the final manufacturing formula before being
            described as a 100 g formula.
          </p>
        </aside>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-[#fff9df] px-6 py-10 text-center sm:px-10">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#087C32]">Follow the brand</span>
        <h2 className="mt-3 font-serif text-3xl font-bold text-forest">Connect with Jeevan Shaili Ayurveda</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
          Follow the official channels for updates from Jeevan Shaili Ayurveda.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
          <a href={SITE.socialLinks.facebook} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1877F2] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#1264cc]">
            <Facebook className="h-4 w-4" /> Follow on Facebook
          </a>
          <a href={SITE.socialLinks.instagram} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D71920] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#b9151b]">
            <Instagram className="h-4 w-4" /> Follow on Instagram
          </a>
          <a href={SITE.socialLinks.youtube} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#087C32] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#066829]">
            <Youtube className="h-4 w-4" /> Subscribe on YouTube
          </a>
        </div>
      </div>
    </section>
  </main>
);
