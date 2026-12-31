import { PRIVACY_PATH } from '@/shared/consts/legal';
import { createMetadata } from '@/shared/seo/metadata';
import { LegalClause, LegalDocument } from '../components/LegalDocument';
import { LEGAL_EMAIL, LEGAL_OWNER } from '../components/legalOwner';

export const metadata = createMetadata({
    title: 'Política de privacidade | Qinstante',
    description: 'Como a plataforma Qinstante trata os dados de organizadores, convidados e visitantes.',
    path: PRIVACY_PATH,
});

const CLAUSES: LegalClause[] = [
    {
        title: 'Dados tratados e finalidades',
        paragraphs: [
            'O Qinstante trata apenas os dados necessários à prestação do serviço:',
            [
                'do Organizador: nome, e-mail, senha codificada, dados do evento e situação do pagamento, para criar a conta, executar o contrato e cumprir obrigações legais;',
                'do Convidado: fotos, mensagens e endereço IP, para exibir o conteúdo no evento e prevenir abusos, com base no legítimo interesse;',
                'do Convidado que participa de curtidas, desafios e ranking: nome e telefone, para identificação no evento e contato pela Plataforma, mediante consentimento;',
                'do visitante do site: código aleatório da visita, seções vistas e botões acionados, para melhorar o site, além de registros técnicos de segurança, com base no legítimo interesse.',
            ],
            'Os dados pessoais não são vendidos.',
        ],
    },
    {
        title: 'Compartilhamento',
        paragraphs: [
            'As fotos e mensagens podem ser vistas por quem possui o link ou o QR code do evento e pelo Organizador, que também pode baixá-las.',
            'Os dados podem ser tratados por prestadores de serviços de hospedagem, armazenamento, monitoramento e pagamento, inclusive no exterior, exclusivamente para o funcionamento da Plataforma, e fornecidos a autoridades quando exigido por lei.',
        ],
    },
    {
        title: 'Prazo de conservação',
        paragraphs: [
            'O telefone do Convidado é eliminado do cadastro automaticamente após o término do prazo de acesso ao evento.',
            'Encerrado esse prazo, o acesso às fotos é bloqueado, e os arquivos podem permanecer armazenados até sua exclusão ou até solicitação do titular.',
            'Os demais dados são conservados pelo tempo necessário às finalidades desta Política e ao cumprimento de obrigações legais.',
        ],
    },
    {
        title: 'Crianças e adolescentes',
        paragraphs: [
            'Pais ou responsáveis podem solicitar, com prioridade, a remoção de fotos de crianças e adolescentes.',
        ],
    },
    {
        title: 'Direitos do titular',
        paragraphs: [
            `Nos termos da Lei nº 13.709/2018 (LGPD), o titular pode solicitar confirmação do tratamento, acesso, correção, eliminação, portabilidade e informações sobre o compartilhamento de seus dados, bem como revogar o consentimento ou opor-se ao tratamento, pelo e-mail ${LEGAL_EMAIL}.`,
            'O titular também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).',
        ],
    },
    {
        title: 'Cookies e segurança',
        paragraphs: [
            'O site utiliza cookies e armazenamento do navegador para manter o acesso e lembrar preferências. O vídeo do Instagram exibido na página inicial pode utilizar cookies próprios, conforme a política da Meta.',
            'São adotadas medidas de segurança como conexão criptografada, senhas codificadas e acesso restrito ao painel. Incidentes relevantes serão comunicados aos titulares e à ANPD, na forma da lei.',
        ],
    },
    {
        title: 'Disposições finais',
        paragraphs: [
            'Esta Política pode ser atualizada, com indicação da data da última revisão no início do documento.',
            `O controlador dos dados é ${LEGAL_OWNER}.`,
        ],
    },
];

export default function PrivacyPage() {
    return (
        <LegalDocument
            title="Política de privacidade"
            introduction={`Esta Política descreve como são tratados os dados pessoais na plataforma Qinstante. O atendimento sobre o tema é feito pelo e-mail ${LEGAL_EMAIL}.`}
            clauses={CLAUSES}
        />
    );
}
