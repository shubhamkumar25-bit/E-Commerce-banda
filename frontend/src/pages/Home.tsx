import React from 'react';
import { ArrowRight, Facebook, Instagram, Leaf, ShieldCheck, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SITE } from '../config/site';
import { ingredients, suppliedFormulaTotal } from '../data/ingredients';
import { SafeImage } from '../components/common/SafeImage';

const productPath = '/product/jeevan-shaili-ayurvedic-dant-manjan';
export const Home: React.FC = () => {
  return (
  <main className="space-y-16 pb-16 sm:space-y-20">
    <section className="relative overflow-hidden border-b border-[#e7e2d2] bg-[#f7f4e8]">
      <div className="pointer-events-none absolute inset-0 opacity-[0.06]" aria-hidden="true" style={{ backgroundImage: 'radial-gradient(#174d35 0.7px, transparent 0.7px)', backgroundSize: '22px 22px' }} />
      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-20">
        <div className="space-y-6 text-center lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#18733a]/15 bg-[#18733a]/10 px-4 py-2 text-xs font-semibold text-[#176336]">
            <Leaf className="h-4 w-4" /> Traditional Ayurvedic oral care
          </span>
          <h1 className="font-['Noto_Serif_Devanagari'] text-3xl font-bold leading-[1.45] text-[#173c2b] sm:text-4xl lg:text-5xl" lang="hi">
            35+ प्राकृतिक जड़ी-बूटियों के मिश्रण से निर्मित
            <span className="block text-[#16733a]">दंत मंजन</span>
          </h1>
          <p className="font-['Noto_Serif_Devanagari'] text-xl font-semibold text-[#16733a]" lang="hi">
            आयुर्वेद का वरदान, सम्पूर्ण दाँतों का समाधान
          </p>
          <p className="mx-auto max-w-xl font-['Poppins'] text-sm leading-7 text-slate-600 sm:text-base lg:mx-0">
            Jeevan Shaili Dant Manjan is a traditional herbal tooth powder. Explore the brand-supplied ingredient
            list and product information, with details shown transparently where they still need confirmation.
          </p>
          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row lg:justify-start">
            <Link
              to={productPath}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f2c51d] px-7 py-3.5 text-sm font-bold text-[#173c2b] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#e8b900]"
            >
              Shop Dant Manjan <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/ingredients"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#18733a]/50 bg-white/70 px-7 py-3.5 text-sm font-bold text-[#176336] transition hover:bg-white"
            >
              Explore ingredients
            </Link>
          </div>
          <p className="text-xs font-medium text-slate-500" lang="hi">स्वस्थ दांत, स्वस्थ मुस्कान</p>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="overflow-hidden rounded-2xl border border-[#e4dfd0] bg-white p-2 shadow-[0_24px_70px_-38px_rgba(23,60,43,0.42)] sm:p-4">
            <SafeImage
              src={SITE.productImage}
              alt="Jeevan Shaili Ayurveda Dant Manjan product packaging"
              className="aspect-square w-full object-contain"
              fetchPriority="high"
            />
          </div>
          <div className="absolute -bottom-4 left-3 flex items-center gap-3 border border-[#e4dfd0] bg-white px-4 py-3 shadow-lg sm:bottom-5 sm:-left-5">
            <span className="flex h-10 w-10 items-center justify-center bg-[#176336] text-sm font-extrabold text-[#f2c51d]">36</span>
            <div>
              <p className="text-xs font-bold text-[#173c2b]">Ingredient entries</p>
              <p className="text-[11px] text-slate-500">See formula note below</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="border-y border-[#e7e2d2] bg-white">
      {[
        { icon: Leaf, value: '35+', note: 'Herbs shown on product packaging' },
        { icon: ShieldCheck, value: '100 g', note: 'Declared net weight' },
        { icon: ArrowRight, value: '36', note: 'Ingredient entries supplied by the brand' }
      ].map(({ icon: Icon, value, note }) => (
        <div key={note} className="mx-auto flex max-w-7xl items-center justify-center gap-3 border-b border-[#e7e2d2] px-4 py-4 last:border-b-0 sm:border-b-0 sm:border-r sm:px-6 sm:py-5 sm:last:border-r-0 lg:px-8">
          <Icon className="h-5 w-5 shrink-0 text-[#18733a]" aria-hidden="true" />
          <span className="font-['Poppins'] text-lg font-bold text-[#173c2b]">{value}</span>
          <span className="text-xs text-slate-600">{note}</span>
        </div>
      ))}
    </section>

    <section className="bg-[#fcfbf7] py-16 sm:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="space-y-4">
          <span className="font-['Poppins'] text-xs font-semibold uppercase tracking-[0.12em] text-[#18733a]">Know what is listed</span>
          <h2 className="font-['Noto_Serif_Devanagari'] text-3xl font-bold text-[#173c2b] sm:text-4xl">36 ingredients, openly listed</h2>
          <p className="text-sm leading-7 text-slate-600">
            Review the Hindi ingredient names and quantities supplied by the brand. English names are common
            translations; ingredient identities and traditional purposes require brand confirmation.
          </p>
          <Link to="/ingredients" className="inline-flex items-center gap-2 font-bold text-[#18733a] hover:text-[#a83c2e]">
            See all ingredients <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {ingredients.slice(0, 6).map((ingredient) => (
            <div key={ingredient.nameHindi} className="border border-[#e7e2d2] bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="mb-4 flex h-9 w-9 items-center justify-center bg-[#eaf2e8] text-[#18733a]">
                <Leaf className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="font-['Noto_Serif_Devanagari'] text-sm font-bold text-[#173c2b]" lang="hi">{ingredient.nameHindi}</p>
              <p className="mt-1 font-['Poppins'] text-xs text-slate-500">{ingredient.quantity} g listed</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <section className="bg-[#176336] py-14 text-white sm:py-16">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
        <div className="space-y-4">
          <span className="font-['Poppins'] text-xs font-semibold uppercase tracking-[0.12em] text-[#f2d65f]">Why Jeevan Shaili Ayurveda?</span>
          <h2 className="font-['Noto_Serif_Devanagari'] text-3xl font-bold sm:text-4xl">A traditional product, described with care</h2>
        </div>
        <ul className="space-y-4 text-sm leading-6 text-white/90">
          <li className="flex gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#f2d65f]" /><span>Product identity and net weight presented as provided by the brand.</span></li>
          <li className="flex gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#f2d65f]" /><span>Ingredient quantities shown without silently changing the supplied formulation.</span></li>
          <li className="flex gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#f2d65f]" /><span>Usage advice and policies are not guessed; check the package or contact the brand.</span></li>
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
      <div className="grid items-center gap-6 rounded-3xl border border-cream-dark bg-white p-5 shadow-sm sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#087C32]">
            <Youtube className="h-4 w-4" /> From our YouTube channel
          </span>
          <h2 className="font-serif text-2xl font-bold text-forest sm:text-3xl">
            Jeevan Shaili Ayurveda video
          </h2>
          <p className="text-sm leading-6 text-slate-600">
            Watch the original video on YouTube. It is embedded here; the video remains hosted on its channel.
          </p>
          <a
            href="https://youtu.be/Fd-WTqxF7K0?si=aJ84qOqPKNdSZ8e4"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#087C32] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#066829]"
          >
            <Youtube className="h-4 w-4" /> Watch on YouTube
          </a>
        </div>
        <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-lg">
          <iframe
            className="h-full w-full"
            src="https://www.youtube-nocookie.com/embed/Fd-WTqxF7K0"
            title="Jeevan Shaili Ayurveda video"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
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
};
