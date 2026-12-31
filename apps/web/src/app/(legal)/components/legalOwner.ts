const OWNER_NAME = 'Lucas Rhuan Fischer';
const OWNER_DOCUMENT = process.env.LEGAL_OWNER_DOCUMENT;

export const LEGAL_OWNER = OWNER_DOCUMENT
    ? `${OWNER_NAME}, inscrito no CPF sob o nº ${OWNER_DOCUMENT}`
    : OWNER_NAME;

export const LEGAL_EMAIL = 'qinstante@gmail.com';
