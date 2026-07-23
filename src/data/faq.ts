import {LocaleString} from './types';

export interface FaqItem {
    question: LocaleString;
    answer: LocaleString;
}

/** FAQs shown on the homepage and Contact page — optimised for AI citation. */
export const homeFaq: FaqItem[] = [
    {
        question: {
            en: 'Can foreigners buy property in Miami?',
            es: '¿Pueden los extranjeros comprar propiedades en Miami?',
        },
        answer: {
            en: 'Yes. No citizenship or residency is required to purchase real estate in Florida. International buyers can acquire property in their own name, through an LLC, or via a trust. Scattolini Group advises buyers from more than 20 countries every year and guides every step of the process.',
            es: 'Sí. No se requiere ciudadanía ni residencia para comprar inmuebles en Florida. Los compradores internacionales pueden adquirir propiedades a su nombre personal, a través de una LLC o un fideicomiso. Scattolini Group asesora a compradores de más de 20 países cada año y acompaña cada paso del proceso.',
        },
    },
    {
        question: {
            en: 'How much does it cost to work with Scattolini Group?',
            es: '¿Cuánto cuesta trabajar con Scattolini Group?',
        },
        answer: {
            en: 'Nothing, for buyers. Real estate agent commissions in Florida are paid by the developer or the seller — never by the buyer. You receive full advisory service, curated property recommendations, and closing support at no direct cost to you.',
            es: 'Nada, para los compradores. Las comisiones de los agentes inmobiliarios en Florida las paga el desarrollador o el vendedor, nunca el comprador. Usted recibe asesoría completa, recomendaciones de propiedades curadas y acompañamiento en el cierre sin costo directo.',
        },
    },
    {
        question: {
            en: 'What is pre-construction and how does it work in Miami?',
            es: '¿Qué es la preconstrucción y cómo funciona en Miami?',
        },
        answer: {
            en: 'Pre-construction means purchasing a residence before or during the building process, typically paying the deposit in staged installments over 18 to 36 months. Buyers lock in today\'s pricing, pay gradually while construction advances, and often benefit from appreciation by delivery. South Florida is one of the most active pre-construction markets in the United States.',
            es: 'La preconstrucción consiste en comprar una residencia antes o durante el proceso de construcción, pagando el depósito en cuotas escalonadas durante 18 a 36 meses. Los compradores aseguran el precio actual, pagan gradualmente mientras avanza la obra y con frecuencia se benefician de la revalorización a la entrega. El Sur de Florida es uno de los mercados de preconstrucción más activos de Estados Unidos.',
        },
    },
    {
        question: {
            en: 'What languages does Scattolini Group speak?',
            es: '¿En qué idiomas atiende Scattolini Group?',
        },
        answer: {
            en: 'The Scattolini Group team communicates fluently in Spanish, English, Portuguese, and Italian. Our multilingual capability ensures that international clients from Latin America, Europe, and beyond receive expert guidance without barriers.',
            es: 'El equipo de Scattolini Group se comunica con fluidez en español, inglés, portugués e italiano. Nuestra capacidad multilingüe garantiza que los clientes internacionales de Latinoamérica, Europa y más allá reciban asesoría experta sin barreras.',
        },
    },
    {
        question: {
            en: 'What are the best neighborhoods to invest in Miami?',
            es: '¿Cuáles son los mejores vecindarios para invertir en Miami?',
        },
        answer: {
            en: 'Brickell, Edgewater, and Downtown Miami lead in pre-construction activity and long-term appreciation. Miami Beach and Sunny Isles Beach command premium pricing with strong rental demand. Emerging markets like Wynwood, Midtown Miami, and Bay Harbor Islands offer compelling entry points. The right neighborhood depends on your budget, investment horizon, and lifestyle objectives — which our advisors help you clarify.',
            es: 'Brickell, Edgewater y el Centro de Miami lideran en actividad de preconstrucción y apreciación a largo plazo. Miami Beach y Sunny Isles Beach ofrecen precios premium con alta demanda de alquiler. Mercados emergentes como Wynwood, Midtown Miami y Bay Harbor Islands presentan puntos de entrada atractivos. El vecindario correcto depende de su presupuesto, horizonte de inversión y objetivos de estilo de vida, que nuestros asesores le ayudan a definir.',
        },
    },
    {
        question: {
            en: 'What taxes do buyers pay when purchasing property in Florida?',
            es: '¿Qué impuestos pagan los compradores al adquirir una propiedad en Florida?',
        },
        answer: {
            en: 'Buyers pay documentary stamp tax (0.70% of the purchase price on the deed) and, where applicable, intangibles tax on a mortgage. Florida has no state income tax. Foreign nationals should also plan for FIRPTA withholding upon a future sale — it is an advance on capital gains, not an extra tax, and is often fully or partially recoverable when taxes are filed.',
            es: 'Los compradores pagan el impuesto de timbre documentario (0.70% del precio de compra sobre la escritura) y, cuando aplica, el impuesto sobre obligaciones en la hipoteca. Florida no tiene impuesto estatal sobre la renta. Los compradores extranjeros también deben planificar la retención FIRPTA para una futura venta: es un anticipo sobre las ganancias de capital, no un impuesto adicional, y suele recuperarse total o parcialmente al presentar la declaración.',
        },
    },
];

/** FAQs shown on the Contact page. */
export const contactFaq: FaqItem[] = [
    {
        question: {
            en: 'How quickly will Scattolini Group respond to my inquiry?',
            es: '¿Con qué rapidez responde Scattolini Group a las consultas?',
        },
        answer: {
            en: 'We aim to respond to all inquiries within one business day. For urgent matters you can call (305) 381-5120 or email information@scattolinigroup.com directly.',
            es: 'Nos esforzamos por responder a todas las consultas en un día hábil. Para asuntos urgentes puede llamar al (305) 381-5120 o escribir directamente a information@scattolinigroup.com.',
        },
    },
    {
        question: {
            en: 'Do I need to visit Miami in person to start the buying process?',
            es: '¿Necesito visitar Miami en persona para iniciar el proceso de compra?',
        },
        answer: {
            en: 'No. Many of our international clients begin their South Florida journey entirely remotely. We coordinate virtual property tours, developer video calls, and digital document signing. You can progress through most of the process before making a first in-person visit — which we can also plan for you.',
            es: 'No. Muchos de nuestros clientes internacionales inician su proceso en el Sur de Florida de forma completamente remota. Coordinamos tours virtuales, videollamadas con desarrolladores y firma digital de documentos. Puede avanzar en la mayor parte del proceso antes de su primera visita presencial, que también podemos planificar para usted.',
        },
    },
];
