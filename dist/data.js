"use strict";

const demoDate = "2026-12-05";
const demoReference = new Date(demoDate + "T13:00:00+01:00");

const tenders = [
  {
    id: "DEMO-2026-001",
    title: "Portal ciudadano y sede electrónica",
    issuer: "Ayuntamiento ficticio de Valleverde",
    category: "web",
    budget: 43800,
    close: "2026-12-09T14:00:00+01:00",
    duration: "8 meses",
    object: "Rediseño del portal municipal, migración de contenidos y conexión con los trámites de la sede electrónica. Incluye auditoría de accesibilidad y formación al equipo editor.",
    payment: "30 % al aceptar el prototipo, 50 % tras la puesta en producción y 20 % después de la formación y recepción final.",
    criteria: [["Oferta económica", 45], ["Propuesta técnica", 35], ["Accesibilidad y pruebas", 20]]
  },
  {
    id: "DEMO-2026-002",
    title: "Asistente de IA para consultas internas",
    issuer: "Consorcio ficticio de Ribera Digital",
    category: "ia",
    budget: 28750,
    close: "2026-12-10T23:59:00+01:00",
    duration: "12 meses",
    object: "Implantar un asistente en la intranet que responda preguntas sobre normativa interna citando los documentos de origen. Incluye permisos, evaluación de respuestas y soporte.",
    payment: "60 % tras la recepción de la implantación y 40 % en facturas trimestrales por el servicio prestado.",
    criteria: [["Oferta económica", 40], ["Evaluación de respuestas y referencias", 30], ["Control de acceso y trazabilidad", 20], ["Plan de soporte", 10]]
  },
  {
    id: "DEMO-2026-003",
    title: "Plataforma SaaS de incidencias de TI",
    issuer: "Diputación ficticia de Sierra Norte",
    category: "software",
    budget: 57600,
    close: "2026-12-11T14:00:00+01:00",
    duration: "4 años",
    object: "Suministro de una plataforma alojada para gestionar incidencias, inventario y acuerdos de nivel de servicio. Incluye licencias para 50 técnicos, alojamiento y soporte.",
    payment: "Cuatro pagos anuales tras la activación y la comprobación técnica de cada anualidad.",
    criteria: [["Oferta económica", 20], ["Disponibilidad", 10], ["Mejoras de mantenimiento", 15], ["Módulos adicionales", 30], ["Datos e integración", 15], ["Movilidad", 10]]
  },
  {
    id: "DEMO-2026-004",
    title: "Web de agenda cultural y reservas",
    issuer: "Fundación ficticia Horizonte Cultural",
    category: "web",
    budget: 21900,
    close: "2026-12-15T13:00:00+01:00",
    duration: "6 meses",
    object: "Desarrollar una web móvil de agenda cultural con reservas, cupos, correo de confirmación y un panel para gestionar eventos y aforos.",
    payment: "50 % al validar la versión de pruebas y 50 % al aceptar la entrega final.",
    criteria: [["Oferta económica", 50], ["Experiencia de reserva", 30], ["Plan de mantenimiento", 20]]
  },
  {
    id: "DEMO-2026-005",
    title: "Integración de gestión documental",
    issuer: "Mancomunidad ficticia del Río Claro",
    category: "software",
    budget: 36200,
    close: "2026-12-17T14:00:00+01:00",
    duration: "10 meses",
    object: "Integrar el gestor documental con el registro y las herramientas de firma, migrar expedientes activos y proporcionar soporte tras la implantación.",
    payment: "40 % al completar la integración, 40 % con la migración validada y 20 % al finalizar el soporte.",
    criteria: [["Oferta económica", 55], ["Plan de integración", 25], ["Migración y transferencia de conocimiento", 20]]
  },
  {
    id: "DEMO-2026-006",
    title: "Clasificación automática del archivo digital",
    issuer: "Archivo comarcal ficticio de Monteazul",
    category: "ia",
    budget: 63840,
    close: "2026-12-21T23:59:00+01:00",
    duration: "18 meses",
    object: "Clasificar documentos escaneados mediante OCR y modelos de IA. Incluye revisión humana, medición del error por tipo documental y exportación al gestor del archivo.",
    payment: "Dos hitos de implantación que suman el 70 % y abonos trimestrales por el mantenimiento restante.",
    criteria: [["Oferta económica", 35], ["Precisión del piloto", 35], ["Revisión humana y auditoría", 20], ["Formación", 10]]
  },
  {
    id: "DEMO-2026-007",
    title: "Migración web y accesibilidad",
    issuer: "Agencia ficticia de Turismo de Albamar",
    category: "web",
    budget: 24500,
    close: "2027-01-08T14:00:00+01:00",
    duration: "5 meses",
    object: "Migrar el sitio turístico a un gestor de contenidos mantenible, conservar URLs relevantes y resolver barreras de accesibilidad en las plantillas.",
    payment: null,
    criteria: null
  },
  {
    id: "DEMO-2026-008",
    title: "Mantenimiento de aplicaciones internas",
    issuer: "Ayuntamiento ficticio de Pradoalto",
    category: "software",
    budget: 44628.09,
    close: "2027-01-12T14:00:00+01:00",
    duration: "36 meses",
    object: "Renovar el mantenimiento del parque de aplicaciones internas. Incluye soporte de primer nivel, actualizaciones y bolsa de horas para actuaciones correctivas.",
    payment: "Factura electrónica anual tras la conformidad del servicio.",
    criteria: [["Oferta económica", 75], ["Experiencia adicional", 10], ["Bolsa de soporte", 15]]
  },
  {
    id: "DEMO-2026-009",
    title: "Sistema de gestión de clubes de lectura",
    issuer: "Red ficticia de Bibliotecas del Estuario",
    category: "software",
    budget: 29800,
    close: "2026-12-02T14:00:00+01:00",
    duration: "24 meses",
    object: "Implantar un catálogo digital con grupos de lectura, licencias de libros electrónicos y estadísticas de participación.",
    payment: "Factura por anualidad tras la activación del servicio.",
    criteria: [["Oferta económica", 35], ["Catálogo y licencias", 30], ["Funcionalidad y soporte", 35]]
  }
];
