import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ARTICLES, type ArticleItem } from '../data/neatifyData';

interface JournalViewProps {
  selectedSlug: string | null;
  onSelectSlug: (slug: string | null) => void;
  onBackHome: () => void;
  onBookNow: () => void;
}

export function JournalView({
  selectedSlug,
  onSelectSlug,
  onBackHome,
  onBookNow,
}: JournalViewProps) {
  const article: ArticleItem | undefined = selectedSlug
    ? ARTICLES.find((a) => a.slug === selectedSlug)
    : undefined;

  if (article) {
    return (
      <main className="min-h-screen bg-white pt-28 pb-24 px-4 md:px-10 lg:px-20">
        <article className="max-w-[820px] mx-auto">
          <button
            type="button"
            onClick={() => onSelectSlug(null)}
            className="focus-dark inline-flex items-center gap-2 text-sm font-medium text-[#003A26] hover:underline mb-8 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            All Articles
          </button>

          <div className="flex items-center gap-2 text-xs text-[#0B1E1B]/60 mb-4">
            <span className="font-medium text-[#06A054]">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>{article.date}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readTime}</span>
          </div>

          <h1 className="font-display font-medium text-3xl sm:text-5xl leading-[1.1] text-[#0B1E1B] mb-6">
            {article.title}
          </h1>
          <p className="text-lg text-[#0B1E1B]/72 leading-relaxed mb-10">{article.excerpt}</p>

          <div className="rounded-3xl overflow-hidden bg-[#E6F3E3] aspect-[16/10] mb-12">
            <img
              src={article.image}
              alt={article.imageAlt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-9">
            {article.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-2xl font-medium text-[#0B1E1B] mb-3">
                  {section.heading}
                </h2>
                <p className="text-base leading-[1.7] text-[#0B1E1B]/78">{section.body}</p>
              </section>
            ))}
          </div>

          <div className="mt-14 pt-8 border-t border-[#0B1E1B]/10 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onSelectSlug(null)}
              className="focus-dark text-sm font-medium text-[#0B1E1B]/75 hover:text-[#003A26] cursor-pointer"
            >
              Browse more care guides
            </button>
            <button
              type="button"
              onClick={onBookNow}
              className="ntf-arrow-btn h-12 pl-5 pr-1.5 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center gap-3 hover:bg-[#004c32] transition-colors cursor-pointer"
            >
              Book a Visit
              <span className="w-9 h-9 rounded-lg bg-white text-[#003A26] flex items-center justify-center">
                <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
              </span>
            </button>
          </div>
        </article>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white pt-28 pb-24 px-4 md:px-10 lg:px-20">
      <div className="max-w-[1280px] mx-auto">
        <button
          type="button"
          onClick={onBackHome}
          className="focus-dark inline-flex items-center gap-2 text-sm font-medium text-[#003A26] hover:underline mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>

        <div className="max-w-2xl mb-14">
          <p className="text-sm font-medium uppercase tracking-wider text-[#06A054] mb-3">
            Journal
          </p>
          <h1 className="font-display font-medium text-4xl sm:text-6xl leading-[1.06] text-[#0B1E1B] mb-4">
            Facility care{' '}
            <span className="font-editorial text-[#06A054] text-5xl sm:text-7xl">
              guides & insights
            </span>
          </h1>
          <p className="text-base text-[#0B1E1B]/72 leading-relaxed">
            Practical checklists, material care notes, and sustainable operations playbooks written by DCL House Cleaning Services site leads.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {ARTICLES.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => onSelectSlug(item.slug)}
              className="focus-dark group text-left flex flex-col cursor-pointer"
            >
              <div className="w-full rounded-3xl overflow-hidden bg-[#E6F3E3] aspect-[4/3] mb-5">
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-[#0B1E1B]/60 mb-2.5">
                <span className="font-medium text-[#06A054]">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{item.date}</span>
              </div>
              <h2 className="font-display text-xl font-medium text-[#0B1E1B] group-hover:text-[#003A26] leading-snug mb-2">
                {item.title}
              </h2>
              <p className="text-sm text-[#0B1E1B]/68 leading-relaxed">{item.excerpt}</p>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
