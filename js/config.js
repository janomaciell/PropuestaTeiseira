// Datos fijos del estudio. Los marcados `placeholder: true` hay que completarlos.

export const SITE = {
  nombre: 'Teisceira + Claverie',
  claim: 'Arquitectura hecha para habitar',
  instagram: 'https://www.instagram.com/teisceiraclaverie.arq/',
  instagramHandle: '@teisceiraclaverie.arq',
  whatsapp: { numero: '5490000000000', visible: 'WhatsApp · número a completar', placeholder: true },
  email: { direccion: 'hola@completar-dominio.com.ar', placeholder: true },
};

export const SEDES = [
  {
    id: 'pinamar',
    nombre: 'Pinamar',
    direccion: 'Av. Shaw 350',
    ciudad: 'Pinamar, Buenos Aires',
    coords: '37°06′S · 56°51′O',
    mapa: 'https://www.google.com/maps?q=Av.+Shaw+350,+Pinamar,+Buenos+Aires,+Argentina&output=embed',
    link: 'https://www.google.com/maps/search/?api=1&query=Av.+Shaw+350,+Pinamar',
  },
  {
    id: 'madariaga',
    nombre: 'General Madariaga',
    direccion: 'Alberti 913',
    ciudad: 'General Madariaga, Buenos Aires',
    coords: '37°00′S · 57°08′O',
    mapa: 'https://www.google.com/maps?q=Alberti+913,+General+Madariaga,+Buenos+Aires,+Argentina&output=embed',
    link: 'https://www.google.com/maps/search/?api=1&query=Alberti+913,+General+Madariaga',
  },
];

export const NAV = [
  { href: 'index.html', label: 'Inicio' },
  { href: 'proyectos.html', label: 'Proyectos' },
  { href: 'estudio.html', label: 'Estudio' },
  { href: 'servicios.html', label: 'Servicios' },
  { href: 'contacto.html', label: 'Contacto' },
  { href: 'portal.html', label: 'Portal clientes' },
];

export const whatsappUrl = (texto = 'Hola, quiero hacer una consulta sobre un proyecto.') =>
  `https://wa.me/${SITE.whatsapp.numero}?text=${encodeURIComponent(texto)}`;

export const ETAPAS = ['Anteproyecto', 'Proyecto', 'Trámite municipal', 'Obra', 'Entregada'];

// Credenciales de la DEMO. En producción esto vive en un backend con
// contraseñas hasheadas y sesiones seguras: nunca en el front.
export const DEMO_USERS = {
  portal: { usuario: 'cliente', clave: 'goleta2026' },
  panel: { usuario: 'estudio', clave: 'tc2026' },
};
