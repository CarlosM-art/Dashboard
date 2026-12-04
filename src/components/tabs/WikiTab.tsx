import React, { useMemo, useState } from 'react';
import { ChevronRight, FileText, Hash, Search } from 'lucide-react';
import { WIKI_ARTICLES } from '../../data/portalContent';
import { WikiArticle } from '../../types/mcb';

const CATEGORIES: ('Todas' | WikiArticle['category'])[] = [
  'Todas',
  'Regras do Servidor',
  'Mecânicas de Combate',
  'Facções',
  'Construção e Bases',
];

export const WikiTab: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<'Todas' | WikiArticle['category']>('Todas');
  const [activeArticleId, setActiveArticleId] = useState<string>(WIKI_ARTICLES[0].id);

  const filteredArticles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return WIKI_ARTICLES.filter((art) => {
      const catOk = selectedCategory === 'Todas' || art.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      const inTitle = art.title.toLowerCase().includes(q);
      const inSummary = art.summary.toLowerCase().includes(q);
      const inCode = art.code.toLowerCase().includes(q);
      const inTags = art.tags.some((t) => t.toLowerCase().includes(q));
      const inBody = art.sections.some(
        (s) =>
          s.heading.toLowerCase().includes(q) ||
          s.points.some((pt) => pt.toLowerCase().includes(q))
      );
      return inTitle || inSummary || inCode || inTags || inBody;
    });
  }, [searchTerm, selectedCategory]);

  const currentArticle =
    filteredArticles.find((a) => a.id === activeArticleId) ?? filteredArticles[0] ?? null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Cabeçalho e Busca Instantânea */}
      <div className="hud-card hud-corners rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[#06B6D4] flex items-center gap-2">
              <FileText className="w-4 h-4" /> ENCICLOPÉDIA OPERACIONAL &amp; REGULAMENTOS
            </div>
            <h1 className="font-display font-bold text-3xl text-white mt-1">
              WIKI OFICIAL — MODERN CONFLICT BRASIL
            </h1>
          </div>

          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 text-[#06B6D4] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Busca instantânea (ex: FOB, ROE, colete, blindado)..."
              className="w-full pl-10 pr-4 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-sm text-white"
            />
          </div>
        </div>

        {/* Categorias */}
        <div className="flex flex-wrap gap-2 pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold border transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                  : 'bg-[#0B0E11] text-slate-300 border-[#232B35] hover:border-[#4B6B43]/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Layout Mestre-Detalhe */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista Lateral de Artigos */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredArticles.length === 0 ? (
            <div className="hud-card rounded-lg p-6 text-center text-xs text-slate-400 font-mono">
              Nenhum documento encontrado para &ldquo;{searchTerm}&rdquo;.
            </div>
          ) : (
            filteredArticles.map((art) => {
              const selected = currentArticle?.id === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setActiveArticleId(art.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-all flex items-start justify-between gap-3 ${
                    selected
                      ? 'bg-[#1A222D] border-[#06B6D4] shadow'
                      : 'bg-[#141920] border-[#232B35] hover:border-slate-600'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      <span className="px-1.5 py-0.5 rounded bg-[#0B0E11] text-[#F59E0B] border border-[#232B35]">
                        {art.code}
                      </span>
                      <span className="text-slate-400 truncate">{art.category}</span>
                    </div>
                    <div className="font-semibold text-sm text-white leading-snug">{art.title}</div>
                    <p className="text-xs text-slate-400 line-clamp-2">{art.summary}</p>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 mt-1 ${
                      selected ? 'text-[#06B6D4]' : 'text-slate-600'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Visualizador Completo do Documento */}
        <div className="lg:col-span-8">
          {currentArticle ? (
            <article className="hud-card rounded-lg p-6 sm:p-8 space-y-6">
              <div className="border-b border-[#232B35] pb-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-[#06B6D4]">
                    DOCUMENTO //{currentArticle.code} • {currentArticle.category.toUpperCase()}
                  </span>
                  <span className="text-slate-400">Revisão: {currentArticle.updatedAt}</span>
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
                  {currentArticle.title}
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">{currentArticle.summary}</p>
              </div>

              <div className="space-y-6">
                {currentArticle.sections.map((sec) => (
                  <div key={sec.heading} className="space-y-3">
                    <h3 className="font-display font-bold text-xl text-[#F59E0B] tracking-wide">
                      {sec.heading}
                    </h3>
                    <ul className="space-y-2.5">
                      {sec.points.map((pt, idx) => (
                        <li
                          key={idx}
                          className="bg-[#0B0E11] border border-[#232B35] rounded p-3.5 text-sm text-slate-200 leading-relaxed flex items-start gap-3"
                        >
                          <span className="font-mono text-xs text-[#4B6B43] font-bold mt-0.5">
                            [{idx + 1}]
                          </span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#232B35] flex flex-wrap items-center gap-2">
                <Hash className="w-3.5 h-3.5 text-slate-500" />
                {currentArticle.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSearchTerm(tag)}
                    className="font-mono text-[11px] px-2.5 py-1 rounded bg-[#0B0E11] hover:bg-[#1A212B] border border-[#232B35] text-slate-300"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </article>
          ) : null}
        </div>
      </div>
    </div>
  );
};
