import Link from 'next/link';
import { SiteFooter } from '@/app/(home)/components/SiteFooter';
import ThemeToggleButton from '@/shared/components/ui/themeToggleButton';
import { TERMS_DATE_LABEL } from '@/shared/consts/legal';

export interface LegalClause {
    title: string;
    paragraphs: (string | string[])[];
}

interface LegalDocumentProps {
    title: string;
    introduction: string;
    clauses: LegalClause[];
}

const itemLetter = (index: number) => String.fromCharCode(97 + index);

export function LegalDocument({ title, introduction, clauses }: LegalDocumentProps) {
    return (
        <div className="flex min-h-screen flex-col bg-white font-montserrat leading-relaxed text-matte-black dark:bg-matte-black dark:text-snow-white">
            <header className="border-b border-soft-gold/30 px-4 print:hidden sm:px-6">
                <div className="mx-auto flex h-17 max-w-3xl items-center justify-between">
                    <Link
                        href="/"
                        aria-label="Qinstante, ir para o início"
                        className="font-nanum-brush text-4xl"
                    >
                        Qinstante
                    </Link>
                    <ThemeToggleButton type="icon" />
                </div>
            </header>
            <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 print:py-0 sm:px-6 md:py-16">
                <h1 className="font-playfair text-3xl font-bold leading-tight md:text-4xl">{title}</h1>
                <p className="mt-3 text-sm text-gray-600 dark:text-white/60">
                    Última revisão: {TERMS_DATE_LABEL}
                </p>
                <p className="mt-6">{introduction}</p>
                {clauses.map((clause, clauseIndex) => {
                    let paragraphNumber = 0;

                    return (
                        <section key={clause.title} className="mt-8">
                            <h2 className="break-after-avoid text-lg font-bold">
                                {clauseIndex + 1}. {clause.title}
                            </h2>
                            {clause.paragraphs.map(content => {
                                if (Array.isArray(content)) {
                                    return (
                                        <ul key={content[0]} className="mt-2 flex flex-col gap-1.5 pl-6">
                                            {content.map((item, itemIndex) => (
                                                <li key={item}>
                                                    {itemLetter(itemIndex)}) {item}
                                                </li>
                                            ))}
                                        </ul>
                                    );
                                }

                                paragraphNumber += 1;

                                return (
                                    <p key={content} className="mt-2.5">
                                        {clauseIndex + 1}.{paragraphNumber}. {content}
                                    </p>
                                );
                            })}
                        </section>
                    );
                })}
            </main>
            <div className="print:hidden">
                <SiteFooter />
            </div>
        </div>
    );
}
