import Link from 'next/link';
import { FaInstagram } from 'react-icons/fa';
import { SiGmail } from 'react-icons/si';
import { PRIVACY_PATH, TERMS_PATH } from '@/shared/consts/legal';

const linkStyles = 'inline-flex min-h-11 items-center gap-2 hover:text-soft-gold';

export function SiteFooter() {
    return (
        <footer className="border-t border-white/15 bg-matte-black px-4 py-8 text-sm text-snow-white/85 dark:bg-matte-black-contrast sm:px-6">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7">
                <div className="sm:mr-auto">
                    <p className="font-nanum-brush text-4xl leading-none text-snow-white">Qinstante</p>
                    <p className="mt-1">Fotos colaborativas para casamentos e eventos, em tempo real.</p>
                </div>
                <a
                    href="https://www.instagram.com/qinstante/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkStyles}
                >
                    <FaInstagram aria-hidden="true" className="size-5" />
                    @qinstante
                </a>
                <a href="mailto:qinstante@gmail.com" className={linkStyles}>
                    <SiGmail aria-hidden="true" className="size-5" />
                    qinstante@gmail.com
                </a>
                <div className="flex w-full flex-wrap items-center gap-x-6 text-snow-white/65">
                    <Link href={TERMS_PATH} className={linkStyles}>
                        Termos de uso
                    </Link>
                    <Link href={PRIVACY_PATH} className={linkStyles}>
                        Política de privacidade
                    </Link>
                </div>
                <p className="w-full text-snow-white/65">
                    © {new Date().getFullYear()} Qinstante. Todos os direitos reservados.
                </p>
            </div>
        </footer>
    );
}
