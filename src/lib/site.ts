export const AUTHOR = {
  name: 'Dennis D. Neiman',
  roleEs: 'Investigador de campo, fotógrafo y editor del archivo',
  roleEn: 'Field researcher, photographer and editor of the archive',
  sameAs: ['https://www.linkedin.com/in/dennisneiman/'] as string[], // add Instagram and Wikidata when they exist
};

export const SITE_NAME = {
  es: 'Pueblos Abandonados · Archivo 2000',
  en: "Spain's Ghost Towns · 2000 Archive",
};

// Public address for corrections and name-removal requests (handled by the email worker in email-worker/).
export const CONTACT_EMAIL = 'info@ghostpueblos.com';

export const BOOK = {
  title: 'Pueblos Abandonados: Los Tesoros Ocultos de España',
  year: 2000,
};

// Set PUBLIC_NOINDEX=true to hide the site from search engines (e.g. on a staging copy).
export const NOINDEX = (import.meta.env.PUBLIC_NOINDEX ?? 'false') === 'true';

export const t = {
  es: {
    home: 'Portada', about: 'Acerca del archivo', towns: 'Pueblos', province: 'Provincia', region: 'Comunidad',
    municipality: 'Municipio', coords: 'Coordenadas', abandoned: 'Abandonado', status: 'Estado actual', houses: 'Edificios', access: 'Acceso',
    visited: 'Visitado', text: 'Texto', photos: 'Fotografías', gallery: 'Galería', plan: 'Plano', map: 'Mapa',
    cite: 'Cómo citar esta página', source: 'Fuente', otherLang: 'English', seeAlso: 'Véase también',
    articles: 'Causas del abandono', articlesPath: 'articulos', articlesIntro: 'Artículos de fondo sobre las fuerzas que vaciaron los pueblos de la España interior en la segunda mitad del siglo XX.', sources: 'Fuentes', affected: 'Pueblos afectados en este archivo', context: 'Contexto histórico', period: 'Periodo', publishedOn: 'Publicado', updatedOn: 'Actualizado', by: 'Por',
    privacy: '¿Aparece usted o un familiar en esta página y prefiere que se retire su nombre, o tiene una corrección, foto o recuerdo que aportar? Escríbanos a',
    privacyAfter: 'Le confirmaremos la recepción y actualizaremos la página.',
  },
  en: {
    home: 'Main page', about: 'About the archive', towns: 'Towns', province: 'Province', region: 'Region',
    municipality: 'Municipality', coords: 'Coordinates', abandoned: 'Abandoned', status: 'Current status', houses: 'Buildings', access: 'Access',
    visited: 'Visited', text: 'Text', photos: 'Photographs', gallery: 'Gallery', plan: 'Plan', map: 'Map',
    cite: 'How to cite this page', source: 'Source', otherLang: 'Español', seeAlso: 'See also',
    articles: 'Why the villages emptied', articlesPath: 'articles', articlesIntro: 'Background articles on the forces that emptied the villages of inland Spain in the second half of the 20th century.', sources: 'Sources', affected: 'Villages in this archive affected', context: 'Historical context', period: 'Period', publishedOn: 'Published', updatedOn: 'Updated', by: 'By',
    privacy: 'Are you or a relative named on this page and would prefer the name removed, or do you have a correction, photo or memory to share? Write to',
    privacyAfter: 'We will confirm we received it and update the page.',
  },
};

// Drafts are visible in `astro dev` only.
export const showDrafts = import.meta.env.DEV;
