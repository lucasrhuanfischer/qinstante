import { TERMS_PATH } from '@/shared/consts/legal';
import { createMetadata } from '@/shared/seo/metadata';
import { LegalClause, LegalDocument } from '../components/LegalDocument';
import { LEGAL_EMAIL, LEGAL_OWNER } from '../components/legalOwner';

export const metadata = createMetadata({
    title: 'Termos de uso | Qinstante',
    description: 'Condições de contratação e de uso da plataforma Qinstante.',
    path: TERMS_PATH,
});

const CLAUSES: LegalClause[] = [
    {
        title: 'Definições',
        paragraphs: [
            'Para os fins destes Termos, considera-se:',
            [
                'Plataforma: o serviço digital Qinstante, destinado ao compartilhamento colaborativo de fotos em eventos;',
                'Organizador: a pessoa física ou jurídica que cria e contrata o evento na Plataforma;',
                'Convidado: a pessoa que acessa o evento por meio do link ou do QR code.',
            ],
        ],
    },
    {
        title: 'Objeto',
        paragraphs: [
            'A contratação concede ao Organizador licença temporária e não exclusiva de uso da Plataforma para um único evento, compreendendo:',
            [
                'página do evento, com link e QR code de acesso;',
                'recebimento de fotos e mensagens enviadas pelos Convidados;',
                'galeria digital, curtidas, desafios e ranking;',
                'painel de administração, com opções para ocultar, remover e baixar fotos.',
            ],
            'A exibição das fotos em tempo real em TV, projetor ou telão é funcionalidade opcional, utilizada a critério do Organizador, a quem cabe providenciar os equipamentos e a conexão necessários.',
            'A Plataforma recebe exclusivamente fotos, nos formatos e tamanhos indicados na tela de envio. O envio de vídeos não está disponível.',
        ],
    },
    {
        title: 'Cadastro',
        paragraphs: [
            'O Organizador deve ter, no mínimo, 18 (dezoito) anos, fornecer informações verdadeiras e manter sua senha em sigilo.',
            'Quem contratar em nome de terceiro ou de pessoa jurídica declara possuir poderes para tanto.',
        ],
    },
    {
        title: 'Preço e pagamento',
        paragraphs: [
            'O preço total é informado antes da conclusão da compra, é pago uma única vez e corresponde a um evento.',
            'O pagamento é processado pela Stripe. A Plataforma não armazena os dados do cartão.',
            'O evento é liberado após a confirmação do pagamento.',
        ],
    },
    {
        title: 'Cancelamento e reembolso',
        paragraphs: [
            'O Organizador poderá cancelar a contratação e receber o reembolso integral do valor pago, desde que atendidas, em conjunto, as seguintes condições:',
            [
                'o pedido seja feito em até 7 (sete) dias corridos, contados da data da compra; e',
                'o evento ainda não tenha sido realizado.',
            ],
            `O cancelamento deve ser solicitado pelo e-mail ${LEGAL_EMAIL}, com a indicação do e-mail da conta e do nome do evento.`,
            'Cada pedido será analisado individualmente, para verificação das condições acima.',
            'O disposto nesta cláusula não afasta os direitos do consumidor previstos em lei, inclusive em caso de falha na prestação do serviço.',
        ],
    },
    {
        title: 'Disponibilidade das fotos',
        paragraphs: [
            'As fotos permanecem disponíveis para acesso e download pelo prazo informado na contratação, contado do término do evento. Encerrado o prazo, o acesso ao evento é bloqueado.',
            'Cabe ao Organizador baixar, dentro do prazo, as fotos que desejar conservar. A Plataforma não constitui serviço de cópia de segurança e não garante a recuperação de arquivos após esse período.',
        ],
    },
    {
        title: 'Obrigações do Organizador',
        paragraphs: [
            'São obrigações do Organizador:',
            [
                'compartilhar o link e o QR code apenas com pessoas autorizadas, ciente de que quem os possui pode ver a galeria;',
                'informar os Convidados de que as fotos enviadas serão exibidas na galeria e, quando utilizado, no telão;',
                'assegurar conexão à internet adequada no local do evento;',
                'acompanhar as fotos recebidas e ocultar ou remover as inadequadas;',
                'entregar o prêmio que eventualmente prometer aos participantes do ranking.',
            ],
        ],
    },
    {
        title: 'Condutas vedadas',
        paragraphs: [
            'É vedado enviar conteúdo ilícito, ofensivo, discriminatório, de nudez ou que viole direitos de terceiros, especialmente de crianças e adolescentes, bem como tentar invadir, sobrecarregar ou copiar a Plataforma.',
            'O descumprimento desta cláusula autoriza a remoção do conteúdo e a suspensão do evento, sem prejuízo da comunicação às autoridades quando exigida por lei.',
        ],
    },
    {
        title: 'Direitos sobre as fotos',
        paragraphs: [
            'As fotos pertencem a seus autores, preservado o direito de imagem das pessoas retratadas.',
            'Ao enviar uma foto, o Convidado declara ter o direito de compartilhá-la e autoriza seu armazenamento, sua exibição na galeria e no telão do evento e seu download pelo Organizador.',
            `Qualquer pessoa retratada pode solicitar a remoção de uma foto pelo e-mail ${LEGAL_EMAIL}, com a indicação do evento.`,
        ],
    },
    {
        title: 'Uso em divulgação',
        paragraphs: [
            'As fotos dos eventos não serão utilizadas em redes sociais, anúncios ou materiais comerciais do Qinstante sem autorização prévia e específica. A recusa não afeta o serviço contratado.',
        ],
    },
    {
        title: 'Responsabilidade',
        paragraphs: [
            'O Qinstante empregará esforços razoáveis para manter a Plataforma disponível e segura.',
            'O Qinstante não responde por falhas de internet ou de equipamentos do local do evento, por fotos não enviadas pelos Convidados, pelo conteúdo publicado por terceiros nem pelo compartilhamento indevido do link, ressalvadas as hipóteses de responsabilidade previstas em lei.',
        ],
    },
    {
        title: 'Disposições finais',
        paragraphs: [
            'O aceite destes Termos é registrado com a data e a versão do documento. Alterações posteriores não modificam as condições dos eventos já contratados, salvo exigência legal.',
            'Estes Termos são regidos pela legislação brasileira. Fica assegurado ao consumidor o foro de seu domicílio.',
            `A Plataforma é operada por ${LEGAL_OWNER}.`,
        ],
    },
];

export default function TermsPage() {
    return (
        <LegalDocument
            title="Termos de uso"
            introduction={`Estes Termos regulam a contratação e o uso da plataforma Qinstante, com atendimento pelo e-mail ${LEGAL_EMAIL}. Ao contratar um evento ou enviar uma foto, o usuário declara ter lido e aceito estas condições.`}
            clauses={CLAUSES}
        />
    );
}
