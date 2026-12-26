// Configuración de DESARROLLO (ng serve).
// Mismo proyecto de Supabase que producción: cambiá acá los valores si querés
// probar contra otro esquema o con otra heladería en la raíz.
export const environment = {
  produccion: false,
  supabase: {
    url: 'https://tuwlrspqlkpqatnaintx.supabase.co',
    clave:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1d2xyc3BxbGtwcWF0bmFpbnR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3NDcyOTEsImV4cCI6MjA3MTMyMzI5MX0.O5eawMd27SKifzyOvKp5fJZcvgBodxXA5LZWZdexRSA',
    esquema: 'plataforma_negocios',
    bucket: 'plataforma-negocios',
  },
  negocioPrincipal: 'heladeria',
  rubro: 'heladeria-gustos',
  firma: {
    texto: 'Sitio hecho por Ignacio Monllor',
    url: 'https://landing-monllor.web.app',
  },
};
