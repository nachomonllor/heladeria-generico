// Configuración de PRODUCCIÓN (ng build).
// En desarrollo (ng serve) angular.json reemplaza este archivo por
// environment.development.ts (ver fileReplacements).
export const environment = {
  produccion: true,
  supabase: {
    // URL del proyecto Supabase (Clinica2025).
    url: 'https://tuwlrspqlkpqatnaintx.supabase.co',
    // Clave pública (publishable / anon). Es segura en el navegador: lo que
    // protege los datos son las políticas RLS del esquema.
    clave:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1d2xyc3BxbGtwcWF0bmFpbnR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3NDcyOTEsImV4cCI6MjA3MTMyMzI5MX0.O5eawMd27SKifzyOvKp5fJZcvgBodxXA5LZWZdexRSA',
    // Esquema de la base donde viven las tablas de la plataforma.
    esquema: 'plataforma_negocios',
    // Bucket de Storage para las fotos (una carpeta por negocio).
    bucket: 'plataforma-negocios',
  },
  // Heladería que se ve en la raíz del dominio. Las demás, en /<slug>.
  negocioPrincipal: 'heladeria',
  // Este sitio solo muestra negocios de este rubro.
  rubro: 'heladeria-gustos',
  // Firma que aparece al pie de cada sitio. Dejar el texto vacío para no mostrarla.
  firma: {
    texto: 'Sitio hecho por Ignacio Monllor',
    url: 'https://landing-monllor.web.app',
  },
};
